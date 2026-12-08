// ============================================================================
// Tests — Lights Group Card: hidden overview areas (#428)
// ============================================================================
// Two contracts of the lights view cards:
//  - `hidden_areas` (set by the view only with hide_hidden_areas_in_summaries)
//    removes those areas' lights from the card's source list — flat and
//    grouped alike. Without it every visible light is listed.
//  - The area-grouped layout buckets lights of areas hidden on the overview
//    under their own area heading (user order applies, no link to the
//    non-existent room view) instead of silently dropping them, matching the
//    security view (#410). Previously they vanished from the grouped view
//    while the flat view and the summary count still had them.
//
// The card is a LitElement defined at import time. Lit's element base
// accepts the bare HTMLElement stub; the instance is never connected, so no
// render cycle runs — only the pure list/bucketing methods are exercised.
// ============================================================================

import { describe, it, expect, beforeEach, vi } from 'vitest';

import { Registry } from '../../src/Registry';
import { makeHass, registryCallWS, type HassFixtureSpec } from '../fixtures/hass';
import { primeUserEntityNames, resetEntityNameCacheForTesting } from '../../src/utils/entity-names';
import type { HomeAssistant } from '../../src/types/homeassistant';

interface AreaGroup {
  areaId: string | null;
  areaName: string;
  roomPath: string | null;
  lights: string[];
}

interface LightsCardInternals {
  hass?: HomeAssistant;
  setConfig(config: Record<string, unknown>): void;
  _getSourceLightEntities(): string[];
  _groupByAreas(lights: string[]): AreaGroup[];
  _buildHeadingConfig(lights: string[], opts: Record<string, unknown>): Record<string, unknown>;
  _getDisplayName(entityId: string): string | undefined;
  _buildHierarchy(lights: string[]): { topLevelIds: string[]; nodes: Map<string, { entityId: string; childIds: string[] }> };
}

const defined = new Map<string, new () => LightsCardInternals>();
vi.stubGlobal('HTMLElement', class {});
vi.stubGlobal('customElements', {
  define(name: string, cls: unknown) {
    defined.set(name, cls as new () => LightsCardInternals);
  },
  get: vi.fn(),
});
await import('../../src/cards/LightsGroupCard');

function lightsSpec(): HassFixtureSpec {
  return {
    areas: [
      { area_id: 'abstellkammer', name: 'Abstellkammer' },
      { area_id: 'wohnzimmer', name: 'Wohnzimmer' },
    ],
    devices: [{ id: 'dev_kammer', area_id: 'abstellkammer', name: 'Kammer-Hub' }],
    entities: [
      { entity_id: 'light.wohnzimmer', area_id: 'wohnzimmer', state: 'on' },
      // area via the device — the storeroom is hidden on the overview
      { entity_id: 'light.kammer', device_id: 'dev_kammer', state: 'on' },
      { entity_id: 'light.flur', state: 'on' },
    ],
  };
}

// Storeroom hidden on the overview, living room ordered first
const DASHBOARD_CONFIG = { areas_display: { hidden: ['abstellkammer'], order: ['wohnzimmer', 'abstellkammer'] } };

function makeCard(hass: HomeAssistant, cardConfig: Record<string, unknown> = {}): LightsCardInternals {
  const Card = defined.get('simon42-lights-group-card');
  if (!Card) throw new Error('lights group card not registered');
  const card = new Card();
  card.setConfig({ group_type: 'on', group_by_areas: true, config: DASHBOARD_CONFIG, ...cardConfig });
  card.hass = hass;
  return card;
}

let hass: HomeAssistant;

beforeEach(() => {
  Registry.resetForTesting();
  hass = makeHass(lightsSpec());
  Registry.initialize(hass, DASHBOARD_CONFIG);
});

describe('source light list', () => {
  it('lists lights of hidden overview areas by default', () => {
    expect(makeCard(hass)._getSourceLightEntities()).toEqual(['light.wohnzimmer', 'light.kammer', 'light.flur']);
  });

  it('leaves out lights of the areas in hidden_areas, area-less lights stay', () => {
    const card = makeCard(hass, { hidden_areas: ['abstellkammer'] });
    expect(card._getSourceLightEntities()).toEqual(['light.wohnzimmer', 'light.flur']);
  });

  it('applies hidden_areas to an explicit entity list as well', () => {
    const card = makeCard(hass, {
      entities: ['light.kammer', 'light.flur', 'light.wohnzimmer'],
      hidden_areas: ['abstellkammer'],
    });
    expect(card._getSourceLightEntities()).toEqual(['light.flur', 'light.wohnzimmer']);
  });

  it('ignores an empty hidden_areas list', () => {
    expect(makeCard(hass, { hidden_areas: [] })._getSourceLightEntities()).toHaveLength(3);
  });
});

describe('area-grouped layout', () => {
  it('buckets hidden-area lights under their own heading in user order, without a room link', () => {
    const card = makeCard(hass);
    const groups = card._groupByAreas(card._getSourceLightEntities());
    expect(groups.map((g) => g.areaName)).toEqual(['Wohnzimmer', 'Abstellkammer', 'No area']);
    expect(groups.map((g) => g.lights)).toEqual([['light.wohnzimmer'], ['light.kammer'], ['light.flur']]);
    // Visible area → room view; hidden area and the no-area bucket → no link
    expect(groups.map((g) => g.roomPath)).toEqual(['wohnzimmer', null, null]);
  });

  it('has no bucket for the hidden area once hidden_areas filters its lights', () => {
    const card = makeCard(hass, { hidden_areas: ['abstellkammer'] });
    const groups = card._groupByAreas(card._getSourceLightEntities());
    expect(groups.map((g) => g.areaName)).toEqual(['Wohnzimmer', 'No area']);
  });

  it('links area headings to the room view only when the area has one', () => {
    const card = makeCard(hass);
    const linked = card._buildHeadingConfig(['light.wohnzimmer'], {
      label: 'Wohnzimmer',
      level: 'area',
      roomPath: 'wohnzimmer',
    });
    expect(linked.tap_action).toEqual({ action: 'navigate', navigation_path: 'wohnzimmer' });

    const unlinked = card._buildHeadingConfig(['light.kammer'], {
      label: 'Abstellkammer',
      level: 'area',
      roomPath: null,
    });
    expect(unlinked).toMatchObject({ type: 'heading', heading: 'Abstellkammer', heading_style: 'subtitle' });
    expect(unlinked).not.toHaveProperty('tap_action');
  });
});

describe('tile names in a room (#540)', () => {
  it('shows the user-given name without device prefix, area name stripped', async () => {
    const spec: HassFixtureSpec = {
      areas: [{ area_id: 'flur', name: 'Flur' }],
      devices: [{ id: 'dev_flur', area_id: 'flur', name: 'S1PMG3-Flurlicht' }],
      entities: [
        {
          entity_id: 'light.ceiling_lights',
          device_id: 'dev_flur',
          attributes: { friendly_name: 'S1PMG3-Flurlicht Flurlicht' },
          name: 'Flurlicht',
          user_name: 'Flurlicht',
        },
      ],
    };
    resetEntityNameCacheForTesting();
    Registry.resetForTesting();
    const namedHass = makeHass({ ...spec, callWS: registryCallWS(spec) });
    Registry.initialize(namedHass, {});
    const card = makeCard(namedHass, { group_type: 'all', group_by_areas: false, area: namedHass.areas.flur });
    expect(card._getDisplayName('light.ceiling_lights')).toBe('S1PMG3-Flurlicht Flurlicht');

    await primeUserEntityNames(namedHass, ['light.ceiling_lights']);
    expect(card._getDisplayName('light.ceiling_lights')).toBe('Flurlicht');
  });

  it('names the members of a nested integration group (group_entities) the same way', async () => {
    const spec: HassFixtureSpec = {
      areas: [{ area_id: 'flur', name: 'Flur' }],
      devices: [{ id: 'dev_spot', area_id: 'flur', name: 'Z2M Spot 1' }],
      entities: [
        { entity_id: 'light.decke', area_id: 'flur', attributes: { group_entities: ['light.spot_1'] } },
        {
          entity_id: 'light.spot_1',
          device_id: 'dev_spot',
          attributes: { friendly_name: 'Z2M Spot 1 Flur Spot links' },
          user_name: 'Flur Spot links',
        },
      ],
    };
    resetEntityNameCacheForTesting();
    Registry.resetForTesting();
    const callWS = vi.fn(registryCallWS(spec));
    const namedHass = makeHass({ ...spec, callWS });
    Registry.initialize(namedHass, {});
    const card = makeCard(namedHass, {
      group_type: 'all',
      group_by_areas: false,
      nested_groups: true,
      entities: ['light.decke', 'light.spot_1'],
      area: namedHass.areas.flur,
    });
    const { nodes } = card._buildHierarchy(card._getSourceLightEntities());
    expect(nodes.get('light.decke')?.childIds).toEqual(['light.spot_1']);

    // The member is part of the source list the card primes
    await primeUserEntityNames(namedHass, card._getSourceLightEntities());
    expect(callWS.mock.calls[0][0]).toMatchObject({ entity_ids: ['light.decke', 'light.spot_1'] });
    expect(card._getDisplayName('light.spot_1')).toBe('Spot links');
  });

  it('leaves the name to HA outside a room (lights view)', () => {
    expect(makeCard(hass, { group_type: 'all' })._getDisplayName('light.flur')).toBeUndefined();
  });
});

describe('nested light groups', () => {
  function groupSpec(memberAttribute: 'entity_id' | 'group_entities'): HassFixtureSpec {
    return {
      entities: [
        {
          entity_id: 'light.decke',
          state: 'on',
          attributes: { [memberAttribute]: ['light.spot_1', 'light.spot_2'] },
        },
        { entity_id: 'light.spot_1', state: 'on' },
        { entity_id: 'light.spot_2', state: 'on' },
        { entity_id: 'light.stehlampe', state: 'on' },
      ],
    };
  }

  function hierarchyFor(memberAttribute: 'entity_id' | 'group_entities') {
    Registry.resetForTesting();
    const groupHass = makeHass(groupSpec(memberAttribute));
    Registry.initialize(groupHass, {});
    const card = makeCard(groupHass, { config: {}, group_by_areas: false, nested_groups: true });
    return card._buildHierarchy(card._getSourceLightEntities());
  }

  it('nests the members of a light group (entity_id attribute)', () => {
    const { topLevelIds, nodes } = hierarchyFor('entity_id');
    expect(topLevelIds).not.toContain('light.spot_1');
    expect(topLevelIds).not.toContain('light.spot_2');
    expect(nodes.get('light.decke')?.childIds).toEqual(['light.spot_1', 'light.spot_2']);
  });

  it('nests the members of an integration group (group_entities attribute, e.g. Zigbee2MQTT)', () => {
    const { topLevelIds, nodes } = hierarchyFor('group_entities');
    expect(topLevelIds).toContain('light.decke');
    expect(topLevelIds).toContain('light.stehlampe');
    expect(topLevelIds).not.toContain('light.spot_1');
    expect(topLevelIds).not.toContain('light.spot_2');
    expect(nodes.get('light.decke')?.childIds).toEqual(['light.spot_1', 'light.spot_2']);
  });
});
