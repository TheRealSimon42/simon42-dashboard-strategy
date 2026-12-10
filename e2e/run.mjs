// End-to-end test: real Home Assistant in Docker + real browser, using the already built dist/.
// Usage: npm run build && npm run test:e2e   (layout: E2E_LAYOUT=hacs (default) | marketplace)
import { loadSettings } from './lib/settings.mjs';
import {
  assertDockerReady,
  containerLogs,
  installLikeMarketplace,
  removeContainer,
  startHomeAssistant,
} from './lib/docker.mjs';
import { HaSocket, onboard, waitFor, waitForOnboarding } from './lib/ha-api.mjs';
import { seedHomeAssistant } from './lib/fixtures.mjs';
import { checkAllViews, closeBrowser, openBrowser, sessionProblems } from './lib/browser-check.mjs';
import { checkEditor } from './lib/editor-check.mjs';
import { checkFixtures } from './lib/fixture-check.mjs';

const settings = loadSettings(process.env);
const startedAt = Date.now();
let cleanedUp = false;

function log(message) {
  const seconds = ((Date.now() - startedAt) / 1000).toFixed(0).padStart(3);
  console.log(`[e2e +${seconds}s] ${message}`);
}

function cleanup() {
  if (cleanedUp) return;
  cleanedUp = true;
  if (settings.keepContainer) {
    log(`E2E_KEEP=1: leaving container ${settings.container} running on ${settings.origin}`);
    return;
  }
  removeContainer(settings.container);
  log(`removed container ${settings.container}`);
}

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    cleanup();
    process.exit(130);
  });
}

/**
 * While it is set up, the Marketplace (HA 2026.11+) rewrites /hacsfiles resources to /local/community and decides
 * whether it keeps serving /hacsfiles. Anything the test prepares earlier depends on who is faster.
 */
async function waitForMarketplace(ws) {
  try {
    await ws.call('manifest/get', { integration: 'marketplace' });
  } catch (error) {
    if (settings.layout === 'marketplace') throw new Error(`This image has no Marketplace: ${error.message}`);
    return;
  }
  await waitFor('the Marketplace integration to be loaded', async () => {
    const entries = await ws.call('config_entries/get', { domain: 'marketplace' });
    return entries.some((entry) => entry.state === 'loaded');
  });
}

/** First install through the Marketplace: no /hacsfiles route, or the test would pass by accident. */
async function installThroughMarketplace() {
  installLikeMarketplace(settings);
  const legacyUrl = `${settings.origin}/hacsfiles/simon42-dashboard-strategy/simon42-dashboard-strategy.js`;
  const legacy = await fetch(legacyUrl);
  if (legacy.status !== 404) throw new Error(`Expected no /hacsfiles route in this layout, got HTTP ${legacy.status}`);
}

/** The built files must be reachable under the layout's URL, otherwise the test would only test an empty folder. */
async function waitForStrategyFiles() {
  try {
    await waitFor(
      `dist/ to be served at ${settings.resourceUrl}`,
      async () => (await fetch(`${settings.origin}${settings.resourceUrl}`)).ok,
      { timeoutMs: 60000 }
    );
  } catch (error) {
    throw new Error(`${error.message}. Did you run "npm run build"?`);
  }
}

/**
 * Views first (they need the seeded config unchanged), then the fixture checks (they restore the config after each
 * check), then the editor scenarios, which change it.
 */
async function runBrowser(ws, tokens) {
  log('opening views in the browser');
  const session = await openBrowser(settings, tokens);
  try {
    const views = await checkAllViews(session, settings);
    let fixtures = [];
    let editor = [];
    if (!views.fatal) {
      log('fixture checks');
      fixtures = await checkFixtures(session, settings, ws);
      log('editor scenarios');
      editor = await checkEditor(session, settings, ws);
    }
    const fatal = views.fatal ?? sessionProblems(session).at(0) ?? null;
    return {
      ...views,
      fatal,
      fixtures,
      editor,
      strategyVersion: session.strategyVersion,
      strategyIssues: session.strategyIssues,
      otherConsoleErrors: [...session.otherConsoleErrors],
    };
  } finally {
    await closeBrowser(session);
  }
}

async function main() {
  log(
    `layout=${settings.layout} resource=${settings.resourceUrl} container=${settings.container} port=${settings.port}`
  );
  assertDockerReady(settings.image);
  startHomeAssistant(settings);
  log('container started, waiting for Home Assistant');
  await waitForOnboarding(settings.origin);

  log('onboarding via API');
  const tokens = await onboard(settings.origin);
  const ws = new HaSocket(settings.origin, tokens.access_token);
  await ws.connect();
  let report;
  try {
    await waitForMarketplace(ws);
    if (settings.layout === 'marketplace') await installThroughMarketplace();
    await waitForStrategyFiles();
    const seeded = await seedHomeAssistant(ws, settings, tokens);
    log(
      `seeded ${seeded.areaCount} areas, ${seeded.entityCount} assigned entities, dashboard "${settings.dashboardPath}"`
    );
    report = await runBrowser(ws, tokens);
  } finally {
    ws.close();
  }

  console.log('');
  console.log(`Strategy version in browser: ${report.strategyVersion ?? 'not detected'}`);
  console.log(`Views checked: ${report.results.length}`);
  for (const view of report.results) {
    const flag = view.problems.length === 0 ? 'ok  ' : 'FAIL';
    const kind = view.subview ? 'subview' : 'nav';
    console.log(
      `  ${flag} ${view.path.padEnd(16)} ${String(view.title).padEnd(18)} ${kind.padEnd(8)} sections=${view.sections} cards=${view.cards}`
    );
    for (const problem of view.problems) console.log(`         - ${problem}`);
  }
  if (report.fixtures.length > 0) {
    console.log('Fixture checks:');
    for (const check of report.fixtures) {
      console.log(`  ${check.problems.length === 0 ? 'ok  ' : 'FAIL'} ${check.name}`);
      for (const problem of check.problems) console.log(`         - ${problem}`);
    }
  }
  if (report.editor.length > 0) {
    console.log('Editor scenarios:');
    for (const scenario of report.editor) {
      console.log(`  ${scenario.problems.length === 0 ? 'ok  ' : 'FAIL'} ${scenario.name}`);
      for (const problem of scenario.problems) console.log(`         - ${problem}`);
    }
  }
  if (report.strategyIssues.length > 0) {
    // Messages that only differ in the URL (one per chunk, per view) are folded into one line with a count.
    const folded = new Map();
    for (const issue of report.strategyIssues) {
      const line = `[${issue.view}] ${issue.kind}: ${issue.text
        .split('\n')[0]
        .replace(/https?:\/\/[^\s)]+/g, '<url>')
        .slice(0, 150)}`;
      folded.set(line, (folded.get(line) ?? 0) + 1);
    }
    console.log(`\nStrategy-related browser issues (${report.strategyIssues.length}, ${folded.size} distinct):`);
    for (const [line, count] of [...folded].slice(0, 12)) console.log(`  ${count > 1 ? `${count}x ` : ''}${line}`);
    if (folded.size > 12) console.log(`  ... ${folded.size - 12} more distinct`);
  }
  if (report.otherConsoleErrors.length > 0) {
    console.log(
      `\nOther console errors (not attributed to the strategy, not failing): ${report.otherConsoleErrors.length}`
    );
    for (const text of report.otherConsoleErrors.slice(0, 5)) console.log(`  ~ ${text}`);
  }
  console.log(`\nScreenshots: ${settings.screenshotDir}`);

  const failedViews = report.results.filter((view) => view.problems.length > 0);
  if (report.fatal) console.log(`\nFATAL: ${report.fatal}`);
  const failedFixtures = report.fixtures.filter((check) => check.problems.length > 0);
  const failedEditor = report.editor.filter((scenario) => scenario.problems.length > 0);
  const failed =
    Boolean(report.fatal) ||
    failedViews.length > 0 ||
    failedFixtures.length > 0 ||
    failedEditor.length > 0 ||
    report.strategyIssues.length > 0;
  if (failed) {
    console.log(
      `\nE2E FAILED (layout=${settings.layout}, browser=${settings.browser}): ${failedViews.length} view(s), ${failedFixtures.length} fixture check(s) and ${failedEditor.length} editor scenario(s) with problems, ${report.strategyIssues.length} strategy issue(s).`
    );
    return 1;
  }
  console.log(
    `\nE2E PASSED (layout=${settings.layout}, browser=${settings.browser}): ${report.results.length} views, ${report.fixtures.length} fixture checks and ${report.editor.length} editor scenarios clean.`
  );
  return 0;
}

let exitCode = 1;
try {
  exitCode = await main();
} catch (error) {
  console.error(`\nE2E ERROR: ${error instanceof Error ? error.message : String(error)}`);
  if (!cleanedUp) console.error(`--- last container log lines ---\n${containerLogs(settings.container, 25)}`);
} finally {
  cleanup();
}
log('done');
process.exit(exitCode);
