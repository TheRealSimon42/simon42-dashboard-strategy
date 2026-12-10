// ============================================================================
// Tests — Room View Strategy: badges (no_security label #522, presence selection #534)
// ============================================================================
// The no_security label only takes entities out of the security view and the
// security summary tile. In the room view an interior door contact with that
// label must keep its badge, otherwise the label would hide it everywhere like
// no_dboard does.
//
// The strategy class is not exported (it only registers itself); the node
// test environment has no DOM, so the two globals are stubbed and the class
// is captured from customElements.define().
// ============================================================================

import { describe, it, expect, vi, beforeEach } from 'vitest';

import { Registry } from '../../src/Registry';
import { makeHass, type HassFixtureSpec } from '../fixtures/hass';
import type { HomeAssistant } from '../../src/types/homeassistant';
import type { LovelaceViewConfig } from '../../src/types/lovelace';

interface ViewStrategyClass {
  generate(config: Record<string, unknown>, hass: unknown): Promise<LovelaceViewConfig>;
}

const defined = new Map<string, ViewStrategyClass>();
vi.stubGlobal('HTMLElement', class {});
vi.stubGlobal('customElements', {
  define(name: string, cls: unknown) {
    defined.set(name, cls as ViewStrategyClass);
  },
  get: vi.fn(),
});
await import('../../src/views/RoomViewStrategy');

function roomSpec(): HassFixtureSpec {
  return {
    areas: [{ area_id: 'flur', name: 'Flur' }],
    entities: [
      {
        entity_id: 'binary_sensor.kinderzimmertuer',
        area_id: 'flur',
        state: 'on',
        labels: ['no_security'],
        attributes: { device_class: 'door' },
      },
    ],
  };
}

async function roomBadgeEntities(hass: HomeAssistant, groupsOptions: Record<string, unknown> = {}): Promise<string[]> {
  const strategy = defined.get('ll-strategy-simon42-view-room');
  if (!strategy) throw new Error('room view strategy not registered');
  const view = await strategy.generate(
    { area: { area_id: 'flur', name: 'Flur' }, dashboardConfig: {}, groups_options: groupsOptions },
    hass
  );
  return (view.badges ?? []).map(function badgeEntity(badge) {
    return String((badge as { entity?: string }).entity);
  });
}

beforeEach(() => {
  Registry.resetForTesting();
});

describe('room view — no_security label', () => {
  it('keeps the door badge of an entity labeled no_security', async () => {
    const badges = await roomBadgeEntities(makeHass(roomSpec()));
    expect(badges).toContain('binary_sensor.kinderzimmertuer');
  });
});

// Two presence sensors in one room (#534). Without an editor selection the
// room keeps exactly one presence badge (#396, no badge spam). Once both are
// selected in the editor (badges.selected), both render.
function presenceSpec(): HassFixtureSpec {
  return {
    areas: [{ area_id: 'flur', name: 'Flur' }],
    entities: [
      {
        entity_id: 'binary_sensor.presenz_eg_flur_anwesenheit',
        area_id: 'flur',
        state: 'on',
        attributes: { device_class: 'presence' },
      },
      {
        entity_id: 'binary_sensor.presenz_eg_flur_2_anwesenheit',
        area_id: 'flur',
        state: 'off',
        attributes: { device_class: 'presence' },
      },
    ],
  };
}

describe('room view — several presence sensors (#534)', () => {
  it('renders every presence sensor selected in the editor', async () => {
    const badges = await roomBadgeEntities(makeHass(presenceSpec()), {
      badges: {
        selected: ['binary_sensor.presenz_eg_flur_anwesenheit', 'binary_sensor.presenz_eg_flur_2_anwesenheit'],
      },
    });
    expect(badges).toEqual([
      'binary_sensor.presenz_eg_flur_anwesenheit',
      'binary_sensor.presenz_eg_flur_2_anwesenheit',
    ]);
  });

  it('keeps one presence badge without an editor selection (#396)', async () => {
    const badges = await roomBadgeEntities(makeHass(presenceSpec()));
    expect(badges).toEqual(['binary_sensor.presenz_eg_flur_anwesenheit']);
  });
});
