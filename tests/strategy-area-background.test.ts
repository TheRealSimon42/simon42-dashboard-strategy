// ====================================================================
// Tests: area picture as room view background (#562)
// ====================================================================
// area_picture_background_in_rooms puts the picture of an area (HA area
// settings) behind its room view. Runs the real dashboard generate() so
// the interplay with the global design background (#188, stamped in
// finalizeViews) is covered: the area picture wins in its room, takes over
// the global opacity/attachment, and rooms without a picture as well as
// all other views keep the global background. Off (default), nothing
// changes.
// ====================================================================

import { describe, expect, it, vi } from 'vitest';

import { Registry } from '../src/Registry';
import { makeHass } from './fixtures/hass';
import type { HomeAssistant } from '../src/types/homeassistant';
import type { LovelaceConfig, LovelaceViewConfig } from '../src/types/lovelace';
import type { Simon42StrategyConfig } from '../src/types/strategy';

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

const PICTURE = '/api/image/serve/4f2a9c/original';

async function generate(config: Simon42StrategyConfig): Promise<LovelaceViewConfig[]> {
  const hass = makeHass({
    areas: [
      { area_id: 'wohnzimmer', name: 'Wohnzimmer', picture: PICTURE },
      { area_id: 'kueche', name: 'Küche', picture: null },
    ],
    entities: [
      { entity_id: 'light.wohnzimmer', area_id: 'wohnzimmer', state: 'on' },
      { entity_id: 'light.kueche', area_id: 'kueche', state: 'off' },
    ],
  });
  Registry.resetForTesting();
  const strategy = elements.get('ll-strategy-simon42-dashboard') as DashboardStrategy;
  return (await strategy.generate({ show_room_views: true, ...config }, hass)).views;
}

function backgroundOf(views: LovelaceViewConfig[], path: string): LovelaceViewConfig['background'] {
  return views.find(function byPath(view) {
    return view.path === path;
  })?.background;
}

describe('area picture as room background (#562)', () => {
  it('option on → room with a picture gets it as background', async () => {
    const views = await generate({ area_picture_background_in_rooms: true });
    expect(backgroundOf(views, 'wohnzimmer')).toEqual({ image: PICTURE });
    expect(backgroundOf(views, 'kueche')).toBeUndefined();
    expect(backgroundOf(views, 'home')).toBeUndefined();
  });

  it('option on + global background → picture wins in its room with the global options, the rest keeps the global one', async () => {
    const global = { image: '/local/bg.jpg', opacity: 40, attachment: 'fixed' as const };
    const views = await generate({ area_picture_background_in_rooms: true, background: global });
    expect(backgroundOf(views, 'wohnzimmer')).toEqual({ image: PICTURE, opacity: 40, attachment: 'fixed' });
    expect(backgroundOf(views, 'kueche')).toEqual(global);
    expect(backgroundOf(views, 'home')).toEqual(global);
    expect(backgroundOf(views, 'lights')).toEqual(global);
  });

  it.each([
    ['option missing', {}],
    ['option off', { area_picture_background_in_rooms: false }],
  ])('%s → no view gets a background', async (_label, config) => {
    const views = await generate(config);
    for (const view of views) expect(view.background).toBeUndefined();
  });

  it('option off + global background → every view keeps the global background', async () => {
    const global = { image: '/local/bg.jpg' };
    const views = await generate({ background: global });
    for (const view of views) expect(view.background).toEqual(global);
  });
});
