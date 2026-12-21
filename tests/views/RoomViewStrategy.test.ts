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

// switches_read_only_in_rooms (#542): switch/plug tiles in room views show
// their state but neither tap, icon tap nor hold switches anything. Off
// (default) the tiles stay exactly as before — HA's tile defaults apply.
describe('room switches — read only (#542)', () => {
  function switchSpec(): HassFixtureSpec {
    return {
      areas: [AREA],
      entities: [{ entity_id: 'switch.nas', area_id: 'wohnzimmer', state: 'on', attributes: { friendly_name: 'NAS' } }],
    };
  }

  async function switchTile(extraConfig: Record<string, unknown>): Promise<LovelaceCardConfig | undefined> {
    const spec = switchSpec();
    const hass = makeHass({ ...spec, callWS: registryCallWS(spec) });
    Registry.initialize(hass, extraConfig);
    const view = await RoomStrategy.generate({ area: AREA, dashboardConfig: extraConfig }, hass);
    const cards = (view.sections ?? []).flatMap((s) => s.cards ?? []);
    return cards.find((c) => c.type === 'tile' && c.entity === 'switch.nas');
  }

  const NONE = { action: 'none' };

  it.each([
    ['under Misc', {}],
    ['in the own switches section', { show_switches_section_in_rooms: true }],
  ])('option on → tile without any action (%s)', async (_label, base) => {
    const tile = await switchTile({ ...base, switches_read_only_in_rooms: true });
    expect(tile).toMatchObject({ tap_action: NONE, icon_tap_action: NONE, hold_action: NONE });
  });

  it.each([
    ['option missing', {}],
    ['option off', { switches_read_only_in_rooms: false }],
  ])('%s → tile unchanged', async (_label, config) => {
    const tile = await switchTile(config);
    expect(tile).toEqual({
      type: 'tile',
      entity: 'switch.nas',
      name: 'NAS',
      vertical: false,
      state_content: 'last_changed',
    });
  });
});

// show_buttons_in_rooms (#535): button/input_button entities (e.g. the keys
// of an IR remote) get their own "Buttons" block in room views. A tap on
// the tile presses the button; config/diagnostic buttons (restart,
// identify, …) stay out via entity_category. Off (default) the room view
// is exactly as before.
describe('room buttons (#535)', () => {
  function buttonSpec(): HassFixtureSpec {
    return {
      areas: [AREA],
      devices: [{ id: 'dev_ir', area_id: 'wohnzimmer', name: 'IR-Fernbedienung' }],
      entities: [
        {
          entity_id: 'button.tv_power',
          device_id: 'dev_ir',
          state: 'unknown',
          attributes: { friendly_name: 'IR-Fernbedienung TV an/aus' },
        },
        {
          entity_id: 'input_button.gong',
          area_id: 'wohnzimmer',
          state: '2026-12-01T10:00:00+00:00',
          attributes: { friendly_name: 'Gong' },
        },
        {
          entity_id: 'button.ir_restart',
          device_id: 'dev_ir',
          entity_category: 'config',
          state: 'unknown',
          attributes: { friendly_name: 'IR-Fernbedienung Neustart', device_class: 'restart' },
        },
        { entity_id: 'switch.nas', area_id: 'wohnzimmer', state: 'on', attributes: { friendly_name: 'NAS' } },
      ],
    };
  }

  async function roomView(extraConfig: Record<string, unknown>): Promise<LovelaceViewConfig> {
    const spec = buttonSpec();
    const hass = makeHass({ ...spec, callWS: registryCallWS(spec) });
    Registry.initialize(hass, extraConfig);
    return RoomStrategy.generate({ area: AREA, dashboardConfig: extraConfig }, hass);
  }

  function allCards(view: LovelaceViewConfig): LovelaceCardConfig[] {
    return (view.sections ?? []).flatMap((s) => s.cards ?? []);
  }

  it('option on → own block with press-on-tap tiles, config buttons stay out', async () => {
    const view = await roomView({ show_buttons_in_rooms: true });
    const section = (view.sections ?? []).find((s) =>
      (s.cards ?? []).some((c) => c.type === 'heading' && c.icon === 'mdi:gesture-tap-button')
    );
    expect(section?.cards).toEqual([
      { type: 'heading', heading: 'Buttons', heading_style: 'title', icon: 'mdi:gesture-tap-button' },
      {
        type: 'tile',
        entity: 'button.tv_power',
        name: 'IR-Fernbedienung TV an/aus',
        vertical: false,
        state_content: 'last_changed',
        tap_action: {
          action: 'perform-action',
          perform_action: 'button.press',
          target: { entity_id: 'button.tv_power' },
        },
        hold_action: { action: 'more-info' },
      },
      {
        type: 'tile',
        entity: 'input_button.gong',
        name: 'Gong',
        vertical: false,
        state_content: 'last_changed',
        tap_action: {
          action: 'perform-action',
          perform_action: 'input_button.press',
          target: { entity_id: 'input_button.gong' },
        },
        hold_action: { action: 'more-info' },
      },
    ]);
    expect(allCards(view).some((c) => c.entity === 'button.ir_restart')).toBe(false);
  });

  it('hidden via groups_options → button left out', async () => {
    const view = await roomView({
      show_buttons_in_rooms: true,
      areas_options: { wohnzimmer: { groups_options: { buttons: { hidden: ['input_button.gong'] } } } },
    });
    const ids = allCards(view).map((c) => c.entity);
    expect(ids).toContain('button.tv_power');
    expect(ids).not.toContain('input_button.gong');
  });

  it.each([
    ['option missing', {}],
    ['option off', { show_buttons_in_rooms: false }],
  ])('%s → no button tiles, view identical to the default', async (_label, config) => {
    const view = await roomView(config);
    expect(allCards(view).some((c) => typeof c.entity === 'string' && /button\./.test(c.entity))).toBe(false);
    Registry.resetForTesting();
    resetEntityNameCacheForTesting();
    expect(view).toEqual(await roomView({}));
  });
});

// light_group_scene_chips_in_rooms (#503): a light group's scenes as chips
// on the group in room views (opt-in), and show_scenes_section_in_rooms
// (opt-out) to drop the then duplicate flat scenes block. Without either key
// the room view must be exactly what it was before: scenes block, and a
// lights card config without any scene_chips key.
describe('room scenes — chips on the light group (#503)', () => {
  function sceneSpec(): HassFixtureSpec {
    return {
      areas: [AREA],
      entities: [
        {
          entity_id: 'light.wohnzimmer',
          area_id: 'wohnzimmer',
          state: 'on',
          attributes: { friendly_name: 'Wohnzimmer', supported_color_modes: ['color_temp'] },
        },
        {
          entity_id: 'scene.wohnzimmer_entspannen',
          area_id: 'wohnzimmer',
          state: '2026-10-05T12:00:00+00:00',
          attributes: { friendly_name: 'Wohnzimmer Entspannen', entity_id: ['light.wohnzimmer'] },
        },
      ],
    };
  }

  async function roomCards(dashboardConfig: Record<string, unknown>): Promise<LovelaceCardConfig[]> {
    const spec = sceneSpec();
    const hass = makeHass({ ...spec, callWS: registryCallWS(spec) });
    Registry.initialize(hass, dashboardConfig);
    const view = await RoomStrategy.generate({ area: AREA, dashboardConfig }, hass);
    return (view.sections ?? []).flatMap((s) => s.cards ?? []);
  }

  function lightsCard(cards: LovelaceCardConfig[]): LovelaceCardConfig | undefined {
    for (const card of cards) {
      if (card.type === 'custom:simon42-lights-group-card') return card;
      const inner = (card.cards as LovelaceCardConfig[] | undefined)?.find(
        (c) => c.type === 'custom:simon42-lights-group-card'
      );
      if (inner) return inner;
    }
    return undefined;
  }

  function sceneTiles(cards: LovelaceCardConfig[]): string[] {
    return cards.filter((c) => c.type === 'tile' && String(c.entity).startsWith('scene.')).map((c) => String(c.entity));
  }

  it('without the options: scenes block stays, lights card has no scene_chips key', async () => {
    const cards = await roomCards({});
    expect(sceneTiles(cards)).toEqual(['scene.wohnzimmer_entspannen']);
    const card = lightsCard(cards);
    expect(card).toBeDefined();
    expect(card && 'scene_chips' in card).toBe(false);
  });

  it('options set to their defaults generate the identical view', async () => {
    const plain = await roomCards({});
    const defaults = await roomCards({ light_group_scene_chips_in_rooms: false, show_scenes_section_in_rooms: true });
    expect(JSON.stringify(defaults)).toBe(JSON.stringify(plain));
  });

  it('light_group_scene_chips_in_rooms hands the chips flag to the lights card and keeps the block', async () => {
    const cards = await roomCards({ light_group_scene_chips_in_rooms: true });
    expect(lightsCard(cards)?.scene_chips).toBe(true);
    expect(sceneTiles(cards)).toEqual(['scene.wohnzimmer_entspannen']);
  });

  it('show_scenes_section_in_rooms: false drops the scenes block', async () => {
    const cards = await roomCards({ light_group_scene_chips_in_rooms: true, show_scenes_section_in_rooms: false });
    expect(sceneTiles(cards)).toEqual([]);
    expect(lightsCard(cards)?.scene_chips).toBe(true);
  });
});

// show_media_volume_in_rooms (#605): opt-in volume slider tile feature on
// media players in room views — only for players that support volume_set
// (supported_features bit 4) AND report a volume_level (an Apple TV on HDMI
// advertises volume_set without a level → empty slider). The inline tile only
// renders its first feature, so playback + volume move to the bottom and that
// tile goes full width; a single feature stays inline.
describe('media volume slider in rooms (#605)', () => {
  // HA MediaPlayerEntityFeature: PAUSE 1, VOLUME_SET 4, PLAY 16384
  const PLAYBACK_AND_VOLUME = 1 | 4 | 16384;
  const PLAYBACK_ONLY = 1 | 16384;
  const VOLUME_ONLY = 4;

  function mediaSpec(): HassFixtureSpec {
    return {
      areas: [AREA],
      entities: [
        {
          entity_id: 'media_player.echo',
          area_id: 'wohnzimmer',
          state: 'playing',
          attributes: { friendly_name: 'Echo', supported_features: PLAYBACK_AND_VOLUME, volume_level: 0.4 },
        },
        {
          entity_id: 'media_player.apple_tv',
          area_id: 'wohnzimmer',
          state: 'playing',
          // volume_set advertised, but no volume_level (volume passed through via HDMI)
          attributes: { friendly_name: 'Apple TV', supported_features: PLAYBACK_AND_VOLUME },
        },
        {
          entity_id: 'media_player.radio',
          area_id: 'wohnzimmer',
          state: 'idle',
          attributes: { friendly_name: 'Radio', supported_features: PLAYBACK_ONLY },
        },
        {
          entity_id: 'media_player.box',
          area_id: 'wohnzimmer',
          state: 'on',
          attributes: { friendly_name: 'Box', supported_features: VOLUME_ONLY, volume_level: 0 },
        },
      ],
    };
  }

  async function mediaTiles(extraConfig: Record<string, unknown>): Promise<Map<string, LovelaceCardConfig>> {
    const spec = mediaSpec();
    const hass = makeHass({ ...spec, callWS: registryCallWS(spec) });
    Registry.initialize(hass, extraConfig);
    const view = await RoomStrategy.generate({ area: AREA, dashboardConfig: extraConfig }, hass);
    const tiles = new Map<string, LovelaceCardConfig>();
    const walk = (cards: LovelaceCardConfig[] | undefined): void => {
      for (const c of cards ?? []) {
        if (c.type === 'tile' && typeof c.entity === 'string' && c.entity.startsWith('media_player.')) {
          tiles.set(c.entity, c);
        }
        walk(c.cards as LovelaceCardConfig[] | undefined);
      }
    };
    for (const s of view.sections ?? []) walk(s.cards);
    return tiles;
  }

  it('off (default) → media tiles unchanged: playback inline, no volume slider', async () => {
    const tiles = await mediaTiles({});
    expect(tiles.get('media_player.echo')?.features).toEqual([{ type: 'media-player-playback' }]);
    expect(tiles.get('media_player.echo')?.features_position).toBe('inline');
    expect(tiles.get('media_player.radio')?.features).toEqual([{ type: 'media-player-playback' }]);
    expect(tiles.get('media_player.box')?.features).toBeUndefined();
    expect(tiles.get('media_player.echo')?.grid_options).toBeUndefined();
  });

  it('on → slider only with volume_set + reported level, two features go to the bottom at full width', async () => {
    const tiles = await mediaTiles({ show_media_volume_in_rooms: true });
    expect(tiles.get('media_player.echo')?.features).toEqual([
      { type: 'media-player-playback' },
      { type: 'media-player-volume-slider' },
    ]);
    expect(tiles.get('media_player.echo')?.features_position).toBe('bottom');
    expect(tiles.get('media_player.echo')?.grid_options).toEqual({ columns: 'full' });
    // volume_set without volume_level (Apple TV on HDMI) → no empty slider, unchanged
    expect(tiles.get('media_player.apple_tv')?.features).toEqual([{ type: 'media-player-playback' }]);
    expect(tiles.get('media_player.apple_tv')?.features_position).toBe('inline');
    expect(tiles.get('media_player.apple_tv')?.grid_options).toBeUndefined();
    // no volume_set → unchanged
    expect(tiles.get('media_player.radio')?.features).toEqual([{ type: 'media-player-playback' }]);
    expect(tiles.get('media_player.radio')?.features_position).toBe('inline');
    // volume only → single feature stays inline
    expect(tiles.get('media_player.box')?.features).toEqual([{ type: 'media-player-volume-slider' }]);
    expect(tiles.get('media_player.box')?.features_position).toBe('inline');
    expect(tiles.get('media_player.box')?.grid_options).toBeUndefined();
  });
});
