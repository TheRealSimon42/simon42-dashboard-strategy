// ============================================================================
// Tests — Room View Strategy: start state of nested light groups (#544)
// ============================================================================
// Room views hand the lights group card `default_expanded: true`, so nested
// light groups always start open there while the lights view starts them
// closed. `nested_light_groups_collapsed_in_rooms` (opt-in) lets room views
// start them closed too; without it the room card stays as before.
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

function groupSpec(): HassFixtureSpec {
  return {
    areas: [AREA],
    entities: [
      {
        entity_id: 'light.wohnzimmer_gruppe',
        area_id: 'wohnzimmer',
        state: 'on',
        attributes: { friendly_name: 'Wohnzimmer Gruppe', entity_id: ['light.decke', 'light.stehlampe'] },
      },
      {
        entity_id: 'light.decke',
        area_id: 'wohnzimmer',
        state: 'on',
        attributes: { friendly_name: 'Decke' },
      },
      {
        entity_id: 'light.stehlampe',
        area_id: 'wohnzimmer',
        state: 'off',
        attributes: { friendly_name: 'Stehlampe' },
      },
    ],
  };
}

async function roomLightsCard(dashboardConfig: Record<string, unknown>): Promise<LovelaceCardConfig | undefined> {
  const spec = groupSpec();
  const hass = makeHass({ ...spec, callWS: registryCallWS(spec) });
  Registry.initialize(hass, dashboardConfig);
  const view = await RoomStrategy.generate({ area: AREA, dashboardConfig }, hass);
  return (view.sections ?? [])
    .flatMap((s) => s.cards ?? [])
    .flatMap((c) => [c, ...((c.cards as LovelaceCardConfig[] | undefined) ?? [])])
    .find((c) => c.type === 'custom:simon42-lights-group-card');
}

describe('room view — nested light groups start state (#544)', () => {
  it('starts nested groups expanded by default (unchanged behaviour)', async () => {
    const card = await roomLightsCard({ nested_light_groups: true });

    expect(card).toMatchObject({ nested_groups: true, default_expanded: true });
  });

  it('starts nested groups collapsed with nested_light_groups_collapsed_in_rooms', async () => {
    const card = await roomLightsCard({ nested_light_groups: true, nested_light_groups_collapsed_in_rooms: true });

    expect(card).toMatchObject({ nested_groups: true, default_expanded: false });
  });

  it('keeps default_expanded when the option is explicitly false', async () => {
    const card = await roomLightsCard({ nested_light_groups: true, nested_light_groups_collapsed_in_rooms: false });

    expect(card?.default_expanded).toBe(true);
  });
});
