// ============================================================================
// Tests — Covers Group Card: hidden overview areas (#428)
// ============================================================================
// Mirror of LightsGroupCard.test.ts for the covers card: `hidden_areas`
// removes those areas' covers from the filtered source list, and the
// area-grouped layout keeps covers of areas hidden on the overview under
// their own (unlinked) area heading instead of dropping them silently.
// ============================================================================

import { describe, it, expect, beforeEach, vi } from 'vitest';

import { Registry } from '../../src/Registry';
import { makeHass, registryCallWS, type HassFixtureSpec } from '../fixtures/hass';
import { resetEntityNameCacheForTesting } from '../../src/utils/entity-names';
import type { HomeAssistant } from '../../src/types/homeassistant';

interface AreaGroup {
  areaId: string | null;
  areaName: string;
  roomPath: string | null;
  covers: string[];
}

interface CoversCardInternals {
  hass?: HomeAssistant;
  setConfig(config: Record<string, unknown>): void;
  _getFilteredCoverEntities(hass: HomeAssistant): string[];
  _groupByAreas(covers: string[]): AreaGroup[];
  _buildHeadingConfig(covers: string[], opts: Record<string, unknown>): Record<string, unknown>;
  _stripCoverType(entityId: string): string;
  _primeDisplayNames(entityIds: Iterable<string>): void;
  _tileCards: Map<string, { setConfig(config: Record<string, unknown>): void }>;
  _getRelevantCovers(): string[];
  _buildHierarchy(covers: string[]): {
    topLevelIds: string[];
    nodes: Map<string, { entityId: string; childIds: string[] }>;
  };
}

const defined = new Map<string, new () => CoversCardInternals>();
vi.stubGlobal('HTMLElement', class {});
vi.stubGlobal('customElements', {
  define(name: string, cls: unknown) {
    defined.set(name, cls as new () => CoversCardInternals);
  },
  get: vi.fn(),
});
await import('../../src/cards/CoversGroupCard');

function coversSpec(): HassFixtureSpec {
  return {
    areas: [
      { area_id: 'abstellkammer', name: 'Abstellkammer' },
      { area_id: 'wohnzimmer', name: 'Wohnzimmer' },
    ],
    devices: [{ id: 'dev_kammer', area_id: 'abstellkammer', name: 'Kammer-Hub' }],
    entities: [
      { entity_id: 'cover.wohnzimmer', area_id: 'wohnzimmer', state: 'open', attributes: { device_class: 'shutter' } },
      { entity_id: 'cover.kammer', device_id: 'dev_kammer', state: 'open', attributes: { device_class: 'shutter' } },
      { entity_id: 'cover.flur', state: 'open', attributes: { device_class: 'shutter' } },
    ],
  };
}

const DASHBOARD_CONFIG = { areas_display: { hidden: ['abstellkammer'], order: ['wohnzimmer', 'abstellkammer'] } };

function makeCard(hass: HomeAssistant, cardConfig: Record<string, unknown> = {}): CoversCardInternals {
  const Card = defined.get('simon42-covers-group-card');
  if (!Card) throw new Error('covers group card not registered');
  const card = new Card();
  card.setConfig({ group_type: 'open', group_by_areas: true, config: DASHBOARD_CONFIG, ...cardConfig });
  card.hass = hass;
  return card;
}

let hass: HomeAssistant;

beforeEach(() => {
  Registry.resetForTesting();
  hass = makeHass(coversSpec());
  Registry.initialize(hass, DASHBOARD_CONFIG);
});

describe('filtered cover list', () => {
  it('lists covers of hidden overview areas by default', () => {
    expect(makeCard(hass)._getFilteredCoverEntities(hass)).toEqual(['cover.wohnzimmer', 'cover.kammer', 'cover.flur']);
  });

  it('leaves out covers of the areas in hidden_areas, area-less covers stay', () => {
    const card = makeCard(hass, { hidden_areas: ['abstellkammer'] });
    expect(card._getFilteredCoverEntities(hass)).toEqual(['cover.wohnzimmer', 'cover.flur']);
  });
});

describe('covers_closed_position (#549)', () => {
  type GroupCard = CoversCardInternals & {
    willUpdate(changed: Map<string, unknown>): void;
    _getRelevantCovers(): string[];
  };

  function relevant(cardConfig: Record<string, unknown>): string[] {
    Registry.resetForTesting();
    const positioned = makeHass({
      areas: [{ area_id: 'wohnzimmer', name: 'Wohnzimmer' }],
      entities: [
        {
          entity_id: 'cover.zu88',
          area_id: 'wohnzimmer',
          state: 'open',
          attributes: { device_class: 'shutter', current_position: 12 },
        },
        {
          entity_id: 'cover.halb',
          area_id: 'wohnzimmer',
          state: 'open',
          attributes: { device_class: 'shutter', current_position: 50 },
        },
        {
          entity_id: 'cover.zu',
          area_id: 'wohnzimmer',
          state: 'closed',
          attributes: { device_class: 'shutter', current_position: 0 },
        },
      ],
    });
    Registry.initialize(positioned, {});
    const card = makeCard(positioned, { group_by_areas: false, config: {}, ...cardConfig }) as GroupCard;
    card.willUpdate(new Map([['hass', undefined]]));
    return card._getRelevantCovers().sort();
  }

  it('groups by the HA state without the option', () => {
    expect(relevant({ group_type: 'open' })).toEqual(['cover.halb', 'cover.zu88']);
    expect(relevant({ group_type: 'closed' })).toEqual(['cover.zu']);
  });

  it('lists a cover at or below the position under closed', () => {
    expect(relevant({ group_type: 'open', closed_position: 12 })).toEqual(['cover.halb']);
    expect(relevant({ group_type: 'closed', closed_position: 12 })).toEqual(['cover.zu', 'cover.zu88']);
    expect(relevant({ group_type: 'partially_open', show_partially_open: true, closed_position: 12 })).toEqual([
      'cover.halb',
    ]);
  });
});

describe('area-grouped layout', () => {
  it('buckets hidden-area covers under their own heading in user order, without a room link', () => {
    const card = makeCard(hass);
    const groups = card._groupByAreas(card._getFilteredCoverEntities(hass));
    expect(groups.map((g) => g.areaName)).toEqual(['Wohnzimmer', 'Abstellkammer', 'No area']);
    expect(groups.map((g) => g.covers)).toEqual([['cover.wohnzimmer'], ['cover.kammer'], ['cover.flur']]);
    expect(groups.map((g) => g.roomPath)).toEqual(['wohnzimmer', null, null]);
  });

  it('has no bucket for the hidden area once hidden_areas filters its covers', () => {
    const card = makeCard(hass, { hidden_areas: ['abstellkammer'] });
    const groups = card._groupByAreas(card._getFilteredCoverEntities(hass));
    expect(groups.map((g) => g.areaName)).toEqual(['Wohnzimmer', 'No area']);
  });

  it('links area headings to the room view only when the area has one', () => {
    const card = makeCard(hass);
    const linked = card._buildHeadingConfig(['cover.wohnzimmer'], {
      label: 'Wohnzimmer',
      level: 'area',
      roomPath: 'wohnzimmer',
    });
    expect(linked.tap_action).toEqual({ action: 'navigate', navigation_path: 'wohnzimmer' });

    const unlinked = card._buildHeadingConfig(['cover.kammer'], {
      label: 'Abstellkammer',
      level: 'area',
      roomPath: null,
    });
    expect(unlinked).not.toHaveProperty('tap_action');
  });
});

describe('tile names with user-given entity names (#540)', () => {
  it('renames pooled tiles once the user-given names arrive', async () => {
    const spec: HassFixtureSpec = {
      areas: [{ area_id: 'wohnzimmer', name: 'Wohnzimmer' }],
      devices: [{ id: 'dev_rollo', area_id: 'wohnzimmer', name: 'S1PMG3-Rollo' }],
      entities: [
        {
          entity_id: 'cover.rollo',
          device_id: 'dev_rollo',
          state: 'open',
          attributes: { device_class: 'shutter', friendly_name: 'S1PMG3-Rollo Terrasse Rollo' },
          user_name: 'Terrasse Rollo',
        },
      ],
    };
    resetEntityNameCacheForTesting();
    Registry.resetForTesting();
    const namedHass = makeHass({ ...spec, callWS: registryCallWS(spec) });
    Registry.initialize(namedHass, {});
    const card = makeCard(namedHass);
    expect(card._stripCoverType('cover.rollo')).toBe('S1PMG3-Rollo Terrasse');

    const setConfig = vi.fn();
    card._tileCards.set('cover.rollo', { setConfig });
    card._primeDisplayNames(['cover.rollo']);
    await vi.waitFor(() => {
      expect(setConfig).toHaveBeenCalled();
    });
    expect(setConfig.mock.calls[0][0]).toMatchObject({ entity: 'cover.rollo', name: 'Terrasse' });
  });
});

describe('combined group heading (group_covers_by_state: false, #444)', () => {
  it('shows the category label with count and both batch actions', () => {
    const card = makeCard(hass, { group_type: 'all', group_by_areas: false });
    const heading = card._buildHeadingConfig(['cover.wohnzimmer', 'cover.flur'], {});
    expect(heading.heading).toBe('Blinds & Covers (2)');
    const badges = heading.badges as Array<{ tap_action: { perform_action: string; target: unknown } }>;
    expect(badges.map((b) => b.tap_action.perform_action)).toEqual(['cover.open_cover', 'cover.close_cover']);
    for (const badge of badges) {
      expect(badge.tap_action.target).toEqual({ entity_id: ['cover.wohnzimmer', 'cover.flur'] });
    }
  });

  it('uses heading_all and icon_all of a specialised category', () => {
    const card = makeCard(hass, {
      group_type: 'all',
      group_by_areas: false,
      heading_all: 'Markisen',
      icon_all: 'mdi:storefront-outline',
    });
    const heading = card._buildHeadingConfig(['cover.wohnzimmer'], {});
    expect(heading.heading).toBe('Markisen (1)');
    expect(heading.icon).toBe('mdi:storefront-outline');
  });

  it('lists open and closed covers together', () => {
    const spec = coversSpec();
    spec.entities?.push({ entity_id: 'cover.bad', area_id: 'wohnzimmer', state: 'closed', attributes: { device_class: 'shutter' } });
    Registry.resetForTesting();
    const mixed = makeHass(spec);
    Registry.initialize(mixed, DASHBOARD_CONFIG);
    const card = makeCard(mixed, { group_type: 'all', group_by_areas: false }) as CoversCardInternals & {
      willUpdate(changed: Map<string, unknown>): void;
      _getRelevantCovers(): string[];
    };
    card.willUpdate(new Map([['hass', undefined]]));
    expect(card._getRelevantCovers().sort()).toEqual(['cover.bad', 'cover.flur', 'cover.kammer', 'cover.wohnzimmer']);
  });
});

describe('nested cover groups (#536)', () => {
  function groupSpec(memberAttribute: 'entity_id' | 'group_entities'): HassFixtureSpec {
    return {
      entities: [
        {
          entity_id: 'cover.wohnzimmer_alle',
          state: 'open',
          attributes: {
            device_class: 'shutter',
            [memberAttribute]: ['cover.wohnzimmer_links', 'cover.wohnzimmer_rechts'],
          },
        },
        { entity_id: 'cover.wohnzimmer_links', state: 'open', attributes: { device_class: 'shutter' } },
        { entity_id: 'cover.wohnzimmer_rechts', state: 'open', attributes: { device_class: 'shutter' } },
        { entity_id: 'cover.kueche', state: 'open', attributes: { device_class: 'shutter' } },
      ],
    };
  }

  function hierarchyFor(memberAttribute: 'entity_id' | 'group_entities', cardConfig: Record<string, unknown>) {
    Registry.resetForTesting();
    const groupHass = makeHass(groupSpec(memberAttribute));
    Registry.initialize(groupHass, {});
    const card = makeCard(groupHass, { config: {}, group_by_areas: false, ...cardConfig });
    // willUpdate fills the filtered source list; call the filter directly
    (card as unknown as { _cachedFilteredIds: Set<string> })._cachedFilteredIds = new Set(
      card._getFilteredCoverEntities(groupHass)
    );
    return card._buildHierarchy(card._getRelevantCovers());
  }

  it('nests the members of a cover group (entity_id attribute)', () => {
    const { topLevelIds, nodes } = hierarchyFor('entity_id', { nested_groups: true });
    expect(topLevelIds).toContain('cover.wohnzimmer_alle');
    expect(topLevelIds).toContain('cover.kueche');
    expect(topLevelIds).not.toContain('cover.wohnzimmer_links');
    expect(topLevelIds).not.toContain('cover.wohnzimmer_rechts');
    expect([...(nodes.get('cover.wohnzimmer_alle')?.childIds ?? [])].sort()).toEqual([
      'cover.wohnzimmer_links',
      'cover.wohnzimmer_rechts',
    ]);
  });

  it('nests the members of an integration group (group_entities attribute)', () => {
    const { topLevelIds, nodes } = hierarchyFor('group_entities', { nested_groups: true });
    expect(topLevelIds).not.toContain('cover.wohnzimmer_links');
    expect(nodes.get('cover.wohnzimmer_alle')?.childIds).toHaveLength(2);
  });

  it('nests members of any state in the combined list (group_covers_by_state: false)', () => {
    const spec = groupSpec('entity_id');
    const links = spec.entities?.find((e) => e.entity_id === 'cover.wohnzimmer_links');
    links!.state = 'closed';
    Registry.resetForTesting();
    const groupHass = makeHass(spec);
    Registry.initialize(groupHass, {});
    const card = makeCard(groupHass, { config: {}, group_by_areas: false, group_type: 'all', nested_groups: true });
    (card as unknown as { _cachedFilteredIds: Set<string> })._cachedFilteredIds = new Set(
      card._getFilteredCoverEntities(groupHass)
    );
    const { topLevelIds, nodes } = card._buildHierarchy(card._getRelevantCovers());
    expect([...topLevelIds].sort()).toEqual(['cover.kueche', 'cover.wohnzimmer_alle']);
    expect(nodes.get('cover.wohnzimmer_alle')?.childIds).toHaveLength(2);
  });

  it('follows covers_closed_position: a nearly closed member leaves the open group block', () => {
    const spec = groupSpec('entity_id');
    const links = spec.entities?.find((e) => e.entity_id === 'cover.wohnzimmer_links');
    links!.attributes = { ...links!.attributes, current_position: 5 };
    Registry.resetForTesting();
    const groupHass = makeHass(spec);
    Registry.initialize(groupHass, {});
    const card = makeCard(groupHass, {
      config: {},
      group_by_areas: false,
      group_type: 'open',
      closed_position: 10,
      nested_groups: true,
    });
    (card as unknown as { _cachedFilteredIds: Set<string> })._cachedFilteredIds = new Set(
      card._getFilteredCoverEntities(groupHass)
    );
    const { nodes } = card._buildHierarchy(card._getRelevantCovers());
    expect(nodes.get('cover.wohnzimmer_alle')?.childIds).toEqual(['cover.wohnzimmer_rechts']);
  });

  it('keeps the flat list (group and members side by side) without the option', () => {
    const { topLevelIds, nodes } = hierarchyFor('entity_id', {});
    expect(topLevelIds).toHaveLength(4);
    expect(nodes.get('cover.wohnzimmer_alle')?.childIds).toEqual([]);
  });
});
