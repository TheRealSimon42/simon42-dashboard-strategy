import { describe, it, expect, beforeEach, vi } from 'vitest';

import { Registry } from '../../src/Registry';
import { makeHass, type HassFixtureSpec } from '../fixtures/hass';
import type { HomeAssistant } from '../../src/types/homeassistant';

interface SummaryCardInternals {
  hass?: HomeAssistant;
  setConfig(config: Record<string, unknown>): void;
  _getRelevantEntities(): void;
  _calculateCount(): number;
  _relevantEntityIds?: Set<string>;
}

const defined = new Map<string, new () => SummaryCardInternals>();
vi.stubGlobal('HTMLElement', class {});
vi.stubGlobal('customElements', {
  define(name: string, cls: unknown) {
    defined.set(name, cls as new () => SummaryCardInternals);
  },
  get: vi.fn(),
});
await import('../../src/cards/SummaryCard');

function securitySpec(): HassFixtureSpec {
  return {
    areas: [{ area_id: 'flur', name: 'Flur' }],
    entities: [
      { entity_id: 'lock.haustuer', area_id: 'flur', state: 'unlocked' },
      { entity_id: 'binary_sensor.haustuer', area_id: 'flur', state: 'on', attributes: { device_class: 'door' } },
      {
        entity_id: 'binary_sensor.kinderzimmertuer',
        area_id: 'flur',
        state: 'on',
        labels: ['no_security'],
        attributes: { device_class: 'door' },
      },
      {
        entity_id: 'cover.garage',
        area_id: 'flur',
        state: 'open',
        labels: ['no_security'],
        attributes: { device_class: 'garage' },
      },
    ],
  };
}

function relevantSecurityIds(hass: HomeAssistant): string[] {
  const Card = defined.get('simon42-summary-card');
  if (!Card) throw new Error('summary card not registered');
  const card = new Card();
  card.setConfig({ summary_type: 'security' });
  card.hass = hass;
  card._getRelevantEntities();
  return [...(card._relevantEntityIds || [])].sort();
}

let hass: HomeAssistant;

beforeEach(() => {
  Registry.resetForTesting();
  hass = makeHass(securitySpec());
  Registry.initialize(hass, {});
});

describe('security summary', () => {
  it('does not count entities labeled no_security', () => {
    expect(relevantSecurityIds(hass)).toEqual(['binary_sensor.haustuer', 'lock.haustuer']);
  });
});

describe('covers summary — covers_closed_position (#549)', () => {
  function openCovers(cardConfig: Record<string, unknown>): number {
    Registry.resetForTesting();
    const positioned = makeHass({
      entities: [
        { entity_id: 'cover.zu88', state: 'open', attributes: { device_class: 'shutter', current_position: 12 } },
        { entity_id: 'cover.halb', state: 'open', attributes: { device_class: 'shutter', current_position: 50 } },
        { entity_id: 'cover.markise', state: 'open', attributes: { device_class: 'awning', current_position: 5 } },
        { entity_id: 'cover.zu', state: 'closed', attributes: { device_class: 'shutter', current_position: 0 } },
      ],
    });
    Registry.initialize(positioned, {});
    const Card = defined.get('simon42-summary-card');
    if (!Card) throw new Error('summary card not registered');
    const card = new Card();
    card.setConfig({ summary_type: 'covers', ...cardConfig });
    card.hass = positioned;
    card._getRelevantEntities();
    return card._calculateCount();
  }

  it('counts every open cover without the option', () => {
    expect(openCovers({})).toBe(3);
  });

  it('does not count covers at or below the position as open (awnings excepted)', () => {
    expect(openCovers({ closed_position: 12 })).toBe(2);
    expect(openCovers({ closed_position: 50 })).toBe(1);
  });
});
