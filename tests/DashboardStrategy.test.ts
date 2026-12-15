import { describe, expect, it, vi } from 'vitest';

import type { HomeAssistant } from '../src/types/homeassistant';
import type { LovelaceConfig } from '../src/types/lovelace';
import type { Simon42StrategyConfig } from '../src/types/strategy';
import { makeHass } from './fixtures/hass';

interface DashboardStrategy {
  generate(config: Simon42StrategyConfig, hass: HomeAssistant): Promise<LovelaceConfig>;
}

const elements = new Map<string, DashboardStrategy>();
vi.stubGlobal('HTMLElement', class {});
vi.stubGlobal('window', { location: { search: '' } });
vi.stubGlobal('customElements', {
  define(name: string, element: DashboardStrategy) {
    elements.set(name, element);
  },
  get(name: string) {
    return elements.get(name);
  },
});
await import('../src/simon42-dashboard-strategy');

describe('maintenance navigation from the unavailable alert badge', () => {
  it('generates the maintenance view without the summary tile', async () => {
    const strategy = elements.get('ll-strategy-simon42-dashboard');
    if (!strategy) throw new Error('Dashboard strategy was not registered');
    const hass = makeHass({ entities: [{ entity_id: 'sensor.offline', state: 'unavailable' }] });
    hass.config.version = '2026.4.4';
    const dashboard = await strategy.generate(
      {
        show_unavailable_alert_badge: true,
        show_maintenance_summary: false,
        view_visible_users: { maintenance: [] },
        show_light_summary: false,
        show_covers_summary: false,
        show_security_summary: false,
        show_battery_summary: false,
      },
      hass
    );

    expect(dashboard.views?.map((view) => view.path)).toContain('maintenance');
    expect(dashboard.views?.find((view) => view.path === 'maintenance')?.subview).toBe(true);
    expect(dashboard.views?.find((view) => view.path === 'maintenance')?.visible).toBe(false);
    const badge = dashboard.views?.find((view) => view.path === 'home')?.badges?.[0];
    expect(badge).toMatchObject({ type: 'custom:simon42-unavailable-alert-badge' });
    expect(badge?.visibility).toEqual([{ condition: 'user', users: [] }]);
  });
});
