// ============================================================================
// Tests — Covers View Strategy (hide_hidden_areas_in_summaries, #428)
// ============================================================================
// Every covers group card — the main open/closed pair, awnings and windows —
// gets the same `hidden_areas` list when the opt-in is set and areas are
// hidden on the overview; by default the key is absent everywhere.
//
// The strategy class is not exported; DOM globals are stubbed and the class
// is captured from customElements.define() (see LightsViewStrategy.test.ts).
// ============================================================================

import { describe, it, expect, vi } from 'vitest';

import { makeHass } from '../fixtures/hass';
import type { Simon42StrategyConfig } from '../../src/types/strategy';
import type { LovelaceCardConfig, LovelaceViewConfig } from '../../src/types/lovelace';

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
await import('../../src/views/CoversViewStrategy');

const ALL_CLASSES = ['awning', 'blind', 'curtain', 'shade', 'shutter', 'window'];

async function coverCards(config: Simon42StrategyConfig): Promise<LovelaceCardConfig[]> {
  const strategy = defined.get('ll-strategy-simon42-view-covers');
  if (!strategy) throw new Error('covers view strategy not registered');
  const view = await strategy.generate({ device_classes: ALL_CLASSES, config }, makeHass({}));
  return (view.sections ?? []).flatMap(function sectionCards(section) {
    return section.cards ?? [];
  });
}

describe('covers view — covers_closed_position (#549)', () => {
  it('passes the position to every group card when set, and no key by default', async () => {
    for (const card of await coverCards({})) expect(card).not.toHaveProperty('closed_position');
    const cards = await coverCards({ covers_closed_position: 12 });
    expect(cards).toHaveLength(6);
    // The card itself leaves awnings and windows out of the rule
    for (const card of cards) expect(card.closed_position).toBe(12);
  });
});

describe('covers view — hidden overview areas', () => {
  const HIDDEN_KAMMER: Simon42StrategyConfig = { areas_display: { hidden: ['abstellkammer'] } };

  it('renders covers, awnings and windows group cards without hidden_areas by default', async () => {
    const cards = await coverCards(HIDDEN_KAMMER);
    // open + closed for covers, awnings and windows
    expect(cards).toHaveLength(6);
    for (const card of cards) {
      expect(card.type).toBe('custom:simon42-covers-group-card');
      expect(card).not.toHaveProperty('hidden_areas');
    }
  });

  it('passes the hidden overview areas to every group card with hide_hidden_areas_in_summaries', async () => {
    const cards = await coverCards({ ...HIDDEN_KAMMER, hide_hidden_areas_in_summaries: true });
    expect(cards).toHaveLength(6);
    for (const card of cards) {
      expect(card.hidden_areas).toEqual(['abstellkammer']);
    }
    // The specialised groups are still split by device class
    expect(cards.filter((c) => c.device_classes?.join() === 'awning')).toHaveLength(2);
    expect(cards.filter((c) => c.device_classes?.join() === 'window')).toHaveLength(2);
  });

  it('omits the key when the option is on but no area is hidden', async () => {
    const cards = await coverCards({ hide_hidden_areas_in_summaries: true });
    for (const card of cards) {
      expect(card).not.toHaveProperty('hidden_areas');
    }
  });
});

describe('covers view — group_covers_by_state (#444)', () => {
  function groupTypes(cards: LovelaceCardConfig[]): unknown[] {
    return cards.map(function groupType(card) {
      return [card.device_classes?.join(), card.group_type];
    });
  }

  it('keeps the open/closed split per category by default and with the option set to true', async () => {
    const expected = [
      ['blind,curtain,shade,shutter', 'open'],
      ['blind,curtain,shade,shutter', 'closed'],
      ['awning', 'open'],
      ['awning', 'closed'],
      ['window', 'open'],
      ['window', 'closed'],
    ];
    expect(groupTypes(await coverCards({}))).toEqual(expected);
    expect(groupTypes(await coverCards({ group_covers_by_state: true }))).toEqual(expected);
  });

  it('builds one combined group card per category when the option is off', async () => {
    const cards = await coverCards({
      group_covers_by_state: false,
      show_partially_open_covers: true,
      group_covers_by_floors: true,
      group_covers_by_areas: true,
    });
    expect(groupTypes(cards)).toEqual([
      ['blind,curtain,shade,shutter', 'all'],
      ['awning', 'all'],
      ['window', 'all'],
    ]);
    // The partial split has no meaning in one combined list
    for (const card of cards) expect(card).not.toHaveProperty('show_partially_open');
    // Floor and area grouping stay as configured: floors for the main group
    // only (awnings and windows stay unsplit, as in the state-grouped view)
    expect(cards.map((card) => card.group_by_floors)).toEqual([true, undefined, undefined]);
    for (const card of cards) expect(card.group_by_areas).toBe(true);
    expect(cards.at(1)?.heading_all).toBeTruthy();
    expect(cards.at(2)?.heading_all).toBeTruthy();
  });
});

describe('covers view — nested cover groups (#536)', () => {
  it('passes no nested_groups key by default', async () => {
    const cards = await coverCards({});
    for (const card of cards) {
      expect(card).not.toHaveProperty('nested_groups');
    }
  });

  it('passes nested_groups to every group card with nested_cover_groups', async () => {
    const cards = await coverCards({ nested_cover_groups: true, show_partially_open_covers: true });
    // open + partially open + closed for covers, awnings and windows
    expect(cards).toHaveLength(9);
    for (const card of cards) {
      expect(card.nested_groups).toBe(true);
    }
  });
});
