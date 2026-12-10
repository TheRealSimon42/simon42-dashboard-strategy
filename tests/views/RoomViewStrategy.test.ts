// ============================================================================
// Tests — Room View Strategy: room-pin tiles
// ============================================================================
// Locks down #452 for room pins: the pin tile shows exactly what
// room_pins_show_state / room_pins_hide_last_changed say, also for scenes
// (whose state already is the activation time), and keeps the user-given
// entity name from #540.
//
// The view module only registers its strategy class via
// customElements.define (no export). We stub the DOM globals, capture the
// class from that call and import dynamically.
// ============================================================================

import { describe, it, expect, beforeAll, beforeEach } from 'vitest';

import { Registry } from '../../src/Registry';
import { makeHass, registryCallWS, type HassFixtureSpec } from '../fixtures/hass';
import { resetEntityNameCacheForTesting } from '../../src/utils/entity-names';
import type { HomeAssistant } from '../../src/types/homeassistant';
import type { LovelaceCardConfig, LovelaceViewConfig } from '../../src/types/lovelace';

interface RoomStrategy {
  generate(config: Record<string, unknown>, hass: HomeAssistant): Promise<LovelaceViewConfig>;
}

let RoomStrategy: RoomStrategy;

beforeAll(async () => {
  const defined = new Map<string, unknown>();
  (globalThis as unknown as { HTMLElement: unknown }).HTMLElement = class HTMLElement {};
  (globalThis as unknown as { customElements: unknown }).customElements = {
    define(name: string, ctor: unknown) {
      defined.set(name, ctor);
    },
    get(name: string) {
      return defined.get(name);
    },
  };
  await import('../../src/views/RoomViewStrategy');
  RoomStrategy = defined.get('ll-strategy-simon42-view-room') as RoomStrategy;
});

beforeEach(() => {
  resetEntityNameCacheForTesting();
  Registry.resetForTesting();
});

const AREA = { area_id: 'wohnzimmer', name: 'Wohnzimmer' };

function pinSpec(): HassFixtureSpec {
  return {
    areas: [AREA],
    devices: [{ id: 'dev_flur', area_id: 'wohnzimmer', name: 'S1PMG3-Flurlicht' }],
    entities: [
      {
        entity_id: 'light.s1pmg3_flurlicht',
        device_id: 'dev_flur',
        state: 'on',
        attributes: { friendly_name: 'S1PMG3-Flurlicht Flurlicht' },
        user_name: 'Flurlicht',
      },
      {
        entity_id: 'scene.goodnight',
        area_id: 'wohnzimmer',
        state: '2026-10-05T12:00:00+00:00',
        attributes: { friendly_name: 'Goodnight' },
        user_name: null,
      },
    ],
  };
}

async function pinTiles(showState: boolean, hideLastChanged: boolean): Promise<Map<string, LovelaceCardConfig>> {
  const spec = pinSpec();
  const hass = makeHass({ ...spec, callWS: registryCallWS(spec) });
  const dashboardConfig = {
    room_pin_entities: ['light.s1pmg3_flurlicht', 'scene.goodnight'],
    room_pins_show_state: showState,
    room_pins_hide_last_changed: hideLastChanged,
  };
  Registry.initialize(hass, dashboardConfig);
  const view = await RoomStrategy.generate({ area: AREA, dashboardConfig }, hass);
  const pinSection = (view.sections ?? []).find((s) =>
    (s.cards ?? []).some((c) => c.type === 'heading' && c.icon === 'mdi:pin')
  );
  const tiles = (pinSection?.cards ?? []).filter((c) => c.type === 'tile');
  return new Map(tiles.map((t) => [t.entity as string, t]));
}

describe('room pins — state display (#452)', () => {
  it.each([
    [false, false, { state_content: ['last_changed'] }, { state_content: ['state'] }],
    [true, false, { state_content: ['state', 'last_changed'] }, { state_content: ['state'] }],
    [false, true, { hide_state: true }, { hide_state: true }],
    [true, true, { state_content: ['state'] }, { hide_state: true }],
  ])(
    'show_state=%s, hide_last_changed=%s → light %o, scene %o',
    async (showState, hideLastChanged, lightOptions, sceneOptions) => {
      const tiles = await pinTiles(showState, hideLastChanged);
      const light = tiles.get('light.s1pmg3_flurlicht');
      const scene = tiles.get('scene.goodnight');

      expect(light).toMatchObject({ type: 'tile', ...lightOptions });
      expect(scene).toMatchObject({ type: 'tile', ...sceneOptions });
      // Exactly one of the two keys, never both
      expect('hide_state' in (light ?? {}) && 'state_content' in (light ?? {})).toBe(false);
      expect('hide_state' in (scene ?? {}) && 'state_content' in (scene ?? {})).toBe(false);
    }
  );

  it('keeps the user-given entity name on the pin tile (#540)', async () => {
    const tiles = await pinTiles(false, true);

    expect(tiles.get('light.s1pmg3_flurlicht')?.name).toBe('Flurlicht');
    expect(tiles.get('scene.goodnight')?.name).toBe('Goodnight');
  });
});
