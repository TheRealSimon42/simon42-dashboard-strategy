// Opens every view the strategy generated in a real browser and collects everything that went wrong.
import { chromium, firefox, webkit } from 'playwright';
import { inspectLovelace } from './page-probe.mjs';

const STRATEGY_URL_PATTERN = /simon42-dashboard-strategy|\/hacsfiles\/|\/local\/community\//i;
const STRATEGY_TEXT_PATTERN = /simon42|ChunkLoadError|Loading chunk|strategy/i;
const EXPECTED_VIEWS = ['home', 'lights', 'covers', 'security', 'batteries', 'climate', 'maintenance', 'cameras'];
const MIN_AREA_VIEWS = 4;
const SETTLE_POLLS = 4;
const SETTLE_POLLS_EMPTY = 10; // an empty view must stay empty for longer before we believe it
// Area views that are empty on purpose (the fixture has an area without entities).
const EXPECTED_EMPTY = ['guest_room'];
const POLL_MS = 300;
const BROWSERS = new Map([
  ['chromium', chromium],
  ['firefox', firefox],
  ['webkit', webkit],
]);
const VIEW_TIMEOUT_MS = 60000;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function signature(probe) {
  return [probe.pathname, probe.viewElements, probe.sections, probe.cards, probe.errors.length].join('|');
}

/** Waits on conditions (not fixed sleeps): lovelace config ready, right route, content present, DOM stable. */
async function waitForView(page, expectedPath, viewName) {
  const deadline = Date.now() + VIEW_TIMEOUT_MS;
  let last = null;
  let stableSince = 0;
  let previous = '';
  while (Date.now() < deadline) {
    last = await page.evaluate(inspectLovelace);
    if (last.errorScreen) return { probe: last, state: 'error-screen' };
    const routed = last.pathname.startsWith(expectedPath);
    const rendered = last.configReady && routed && last.viewElements > 0;
    const hasContent = rendered && (last.sections > 0 || last.cards > 0);
    const current = signature(last);
    if (rendered && current === previous) stableSince += 1;
    else stableSince = 0;
    previous = current;
    if (stableSince >= (hasContent ? SETTLE_POLLS : SETTLE_POLLS_EMPTY)) {
      return { probe: last, state: hasContent || EXPECTED_EMPTY.includes(viewName) ? 'ready' : 'empty view' };
    }
    await sleep(POLL_MS);
  }
  return { probe: last, state: `timeout waiting for view "${viewName}"` };
}

function describeProblems(probe, state) {
  const problems = [];
  if (state === 'error-screen') problems.push(`error screen: ${probe.errorScreen}`);
  else if (state !== 'ready') problems.push(state);
  for (const error of probe.errors) problems.push(`${error.kind}: ${error.text}`);
  return problems;
}

export async function checkAllViews(settings, tokens) {
  const browserType = BROWSERS.get(settings.browser);
  if (!browserType) throw new Error(`E2E_BROWSER must be one of ${[...BROWSERS.keys()].join(', ')}`);
  const browser = await browserType.launch({ headless: !settings.headed });
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, locale: 'en-US' });
  const storedTokens = JSON.stringify({
    access_token: tokens.access_token,
    token_type: 'Bearer',
    expires_in: tokens.expires_in,
    hassUrl: settings.origin,
    clientId: tokens.clientId,
    expires: Date.now() + tokens.expires_in * 1000,
    refresh_token: tokens.refresh_token,
  });
  await context.addInitScript((value) => {
    window.localStorage.setItem('hassTokens', value);
  }, storedTokens);
  const page = await context.newPage();

  let currentView = 'startup';
  const strategyIssues = [];
  const otherConsoleErrors = new Set();
  let strategyLoaded = false;
  let strategyVersion = null;

  function record(kind, text) {
    strategyIssues.push({ view: currentView, kind, text: text.slice(0, 400) });
  }

  page.on('console', (message) => {
    const text = message.text();
    const loaded = /Simon42 Dashboard Strategy v(\S+) loaded/.exec(text);
    if (loaded) {
      strategyLoaded = true;
      strategyVersion = loaded[1];
    }
    if (message.type() !== 'error') return;
    const url = message.location().url || '';
    if (STRATEGY_URL_PATTERN.test(url) || STRATEGY_TEXT_PATTERN.test(text)) record('console.error', `${text} (${url})`);
    else otherConsoleErrors.add(text.slice(0, 200));
  });
  page.on('pageerror', (error) => {
    const text = `${error.name}: ${error.message}`;
    if (STRATEGY_TEXT_PATTERN.test(text) || STRATEGY_URL_PATTERN.test(String(error.stack))) record('pageerror', text);
    else otherConsoleErrors.add(`pageerror ${text}`.slice(0, 200));
  });
  page.on('requestfailed', (request) => {
    if (STRATEGY_URL_PATTERN.test(request.url()))
      record('request failed', `${request.url()} ${request.failure()?.errorText}`);
  });
  page.on('response', (response) => {
    if (response.status() >= 400 && STRATEGY_URL_PATTERN.test(response.url())) {
      record('http error', `HTTP ${response.status()} ${response.url()}`);
    }
  });

  const results = [];
  let fatal = null;
  try {
    const base = `${settings.origin}/${settings.dashboardPath}`;
    currentView = 'home';
    await page.goto(`${base}/home`, { waitUntil: 'domcontentloaded' });
    const first = await waitForView(page, `/${settings.dashboardPath}/home`, 'home');
    if (!first.probe || !first.probe.configReady) {
      const screenshot = `${settings.screenshotDir}/00-dashboard-failed.png`;
      await page.screenshot({ path: screenshot });
      fatal = `The strategy dashboard did not load (${first.state}${first.probe?.errorScreen ? `: ${first.probe.errorScreen}` : ''}). Screenshot: ${screenshot}`;
    } else {
      const views = first.probe.views;
      const paths = views.map((view) => view.path);
      const missing = EXPECTED_VIEWS.filter((path) => !paths.includes(path));
      const areaViews = paths.filter((path) => path && !EXPECTED_VIEWS.includes(path));
      if (missing.length > 0) {
        const shown = first.probe.errors.map((error) => error.text).join(' | ') || 'no error card';
        fatal = `Expected views missing from generated config: ${missing.join(', ')} (got: ${paths.join(', ') || 'none'}; page shows: ${shown})`;
      } else if (areaViews.length < MIN_AREA_VIEWS)
        fatal = `Expected at least ${MIN_AREA_VIEWS} area views, got ${areaViews.length}`;

      let index = 0;
      for (const view of fatal ? [] : views) {
        index += 1;
        currentView = view.path || `view-${index}`;
        const issuesBefore = strategyIssues.length;
        let outcome = first;
        if (index > 1) {
          await page.goto(`${base}/${view.path}`, { waitUntil: 'domcontentloaded' });
          outcome = await waitForView(page, `/${settings.dashboardPath}/${view.path}`, currentView);
        }
        const file = `${settings.screenshotDir}/${String(index).padStart(2, '0')}-${currentView}.png`;
        await page.screenshot({ path: file });
        const problems = describeProblems(outcome.probe, outcome.state);
        for (const issue of strategyIssues.slice(issuesBefore)) problems.push(`${issue.kind}: ${issue.text}`);
        results.push({
          path: currentView,
          title: view.title,
          subview: view.subview,
          sections: outcome.probe.sections,
          cards: outcome.probe.cards,
          problems,
        });
      }
    }
  } catch (error) {
    fatal = `Browser check crashed: ${error instanceof Error ? error.message : String(error)}`;
  } finally {
    await browser.close();
  }

  if (!strategyLoaded && !fatal)
    fatal = 'The strategy never logged its "loaded" message: the entry script did not run.';
  return {
    results,
    fatal,
    strategyVersion,
    strategyIssues,
    otherConsoleErrors: [...otherConsoleErrors],
  };
}
