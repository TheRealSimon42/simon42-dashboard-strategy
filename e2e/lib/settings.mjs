// Central settings for the E2E test. Everything is overridable by environment variables.
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..', '..');

export const LAYOUTS = ['hacs', 'marketplace'];

export function loadSettings(env) {
  const layout = env.E2E_LAYOUT || 'hacs';
  if (!LAYOUTS.includes(layout)) {
    throw new Error(`E2E_LAYOUT must be one of ${LAYOUTS.join(', ')} (got "${layout}")`);
  }
  const port = Number(env.S42_E2E_PORT || 18124);
  const strategyDir = 'simon42-dashboard-strategy';
  const entryFile = 'simon42-dashboard-strategy.js';
  const urlBase = layout === 'hacs' ? `/hacsfiles/${strategyDir}` : `/local/community/${strategyDir}`;
  return {
    layout,
    port,
    origin: `http://localhost:${port}`,
    container: env.S42_E2E_CONTAINER || 's42-e2e',
    image: env.S42_E2E_IMAGE || 'ghcr.io/home-assistant/home-assistant:stable',
    keepContainer: env.E2E_KEEP === '1',
    browser: env.E2E_BROWSER || 'chromium',
    headed: env.E2E_HEADED === '1',
    dashboardPath: 's42-e2e',
    resourceUrl: `${urlBase}/${entryFile}`,
    // Host side paths (all below the repository, which Colima/Docker Desktop can mount).
    distDir: path.resolve(env.S42_E2E_DIST || path.join(root, 'dist')),
    haConfigDir: path.join(root, 'e2e', 'ha-config'),
    screenshotDir: path.join(root, 'e2e', 'screenshots', layout),
  };
}
