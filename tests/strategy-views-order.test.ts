// ====================================================================
// Tests: views_order wired into the dashboard generate()
// ====================================================================
// tests/utils/view-order.test.ts covers the ordering helpers. This file
// runs the real dashboard strategy generate() so the wiring is covered
// too: views_order reorders the emitted tabs (overview stays first,
// unlisted views follow in default order, custom views included), and
// without views_order the tab order is the default one.
// ====================================================================

import { describe, expect, it, vi } from 'vitest';

import { Registry } from '../src/Registry';
import { makeHass } from './fixtures/hass';
import type { HomeAssistant } from '../src/types/homeassistant';
import type { LovelaceConfig } from '../src/types/lovelace';
import type { Simon42StrategyConfig } from '../src/types/strategy';

// The entry point and the view strategies define custom elements at import
// time and generate() looks the view strategies up by tag. The node test
// environment has no DOM, so back customElements with a plain Map.
const elements = new Map<string, unknown>();
vi.stubGlobal('HTMLElement', class {});
vi.stubGlobal('customElements', {
  define(name: string, ctor: unknown): void {
    elements.set(name, ctor);
  },
  get(name: string): unknown {
    return elements.get(name);
  },
});
vi.stubGlobal('window', { location: { search: '' } });
await import('../src/simon42-dashboard-strategy');

interface DashboardStrategy {
  generate(config: Simon42StrategyConfig, hass: HomeAssistant): Promise<LovelaceConfig>;
}

async function tabPaths(config: Simon42StrategyConfig): Promise<(string | undefined)[]> {
  const hass = makeHass({
    areas: [
      { area_id: 'wohnzimmer', name: 'Wohnzimmer' },
      { area_id: 'kueche', name: 'Küche' },
    ],
    entities: [{ entity_id: 'light.wohnzimmer', area_id: 'wohnzimmer', state: 'on' }],
  });
  Registry.resetForTesting();
  const strategy = elements.get('ll-strategy-simon42-dashboard') as DashboardStrategy;
  const dashboard = await strategy.generate(config, hass);
  return dashboard.views.map(function toPath(view) {
    return view.path;
  });
}

const BASE: Simon42StrategyConfig = {
  show_summary_views: true,
  show_room_views: true,
  areas_display: { order: ['wohnzimmer', 'kueche'] },
  custom_views: [
    { title: 'Garten', path: 'garten', parsed_config: { cards: [] }, after_view: 'wohnzimmer' },
    { title: 'Extra', path: 'extra', parsed_config: { cards: [] } },
  ],
};

describe('generate() with views_order', () => {
  it('keeps the default tab order without views_order', async () => {
    expect(await tabPaths(BASE)).toEqual([
      'home',
      'lights',
      'covers',
      'security',
      'batteries',
      'wohnzimmer',
      'garten',
      'kueche',
      'extra',
    ]);
  });

  it('emits the tabs in the configured order, overview first, unlisted views behind', async () => {
    const paths = await tabPaths({ ...BASE, views_order: ['kueche', 'extra', 'home', 'deleted-room', 'batteries'] });
    expect(paths).toEqual([
      'home',
      'kueche',
      'extra',
      'batteries',
      'lights',
      'covers',
      'security',
      'wohnzimmer',
      'garten',
    ]);
  });
});
