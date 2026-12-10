// ============================================================================
// Tests — Room View Strategy (no_security label stays in rooms, #522)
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

async function roomBadgeEntities(hass: HomeAssistant): Promise<string[]> {
  const strategy = defined.get('ll-strategy-simon42-view-room');
  if (!strategy) throw new Error('room view strategy not registered');
  const view = await strategy.generate({ area: { area_id: 'flur', name: 'Flur' }, dashboardConfig: {} }, hass);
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
