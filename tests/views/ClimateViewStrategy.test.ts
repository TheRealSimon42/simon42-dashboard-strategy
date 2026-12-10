// ============================================================================
// Tests — Climate View Strategy (hide_hidden_areas_in_summaries, #428)
// ============================================================================
// Thermostats in areas hidden on the overview stay in the view by default and
// leave it only with the opt-in — the same set the climate summary tile counts.
//
// The view emits one simon42-climate-group-card per status section (#546);
// the assertions read what those cards render (renderClimateView), so they
// check the visible result, unchanged from the static view before #546.
//
// The strategy class is not exported; DOM globals are stubbed and the class
// is captured from customElements.define() (see LightsViewStrategy.test.ts).
// ============================================================================

import { describe, it, expect, beforeEach, vi } from 'vitest';

import { Registry } from '../../src/Registry';
import { makeHass, type HassFixtureSpec } from '../fixtures/hass';
import { renderClimateView, type ClimateCardClass } from '../fixtures/climate-card';
import type { Simon42StrategyConfig } from '../../src/types/strategy';
import type { LovelaceCardConfig, LovelaceViewConfig } from '../../src/types/lovelace';

interface ViewStrategyClass {
  generate(config: Record<string, unknown>, hass: unknown): Promise<LovelaceViewConfig>;
}

const defined = new Map<string, ViewStrategyClass>();
let ClimateCard: ClimateCardClass | undefined;
vi.stubGlobal(
  'HTMLElement',
  class {
    dispatchEvent(): boolean {
      return true;
    }
  }
);
vi.stubGlobal('customElements', {
  define(name: string, cls: unknown) {
    if (name === 'simon42-climate-group-card') ClimateCard = cls as ClimateCardClass;
    else defined.set(name, cls as ViewStrategyClass);
  },
  get: vi.fn(),
});
await import('../../src/views/ClimateViewStrategy');
await import('../../src/cards/ClimateGroupCard');

/** The cards of every visible section, as the group cards render them. */
async function renderedSections(config: Simon42StrategyConfig): Promise<LovelaceCardConfig[][]> {
  const strategy = defined.get('ll-strategy-simon42-view-climate');
  if (!strategy) throw new Error('climate view strategy not registered');
  if (!ClimateCard) throw new Error('climate group card not registered');
  const hass = makeHass(climateSpec());
  const view = await strategy.generate({ config }, hass);
  return renderClimateView(view, ClimateCard, hass);
}

function climateSpec(): HassFixtureSpec {
  return {
    areas: [
      { area_id: 'abstellkammer', name: 'Abstellkammer' },
      { area_id: 'wohnzimmer', name: 'Wohnzimmer' },
    ],
    devices: [{ id: 'dev_kammer', area_id: 'abstellkammer', name: 'Kammer-Heizung' }],
    entities: [
      { entity_id: 'climate.kammer', device_id: 'dev_kammer', state: 'heat', attributes: { hvac_action: 'heating' } },
      { entity_id: 'climate.wohnzimmer', area_id: 'wohnzimmer', state: 'heat', attributes: { hvac_action: 'heating' } },
      { entity_id: 'climate.ohne_bereich', state: 'off' },
    ],
  };
}

async function climateTiles(config: Simon42StrategyConfig): Promise<LovelaceCardConfig[]> {
  return (await renderedSections(config)).flat().filter((c) => c.type === 'tile');
}

beforeEach(() => {
  Registry.resetForTesting();
});

describe('climate view — hidden overview areas', () => {
  const HIDDEN_KAMMER: Simon42StrategyConfig = { areas_display: { hidden: ['abstellkammer'] } };

  it('keeps thermostats of hidden overview areas by default', async () => {
    const tiles = await climateTiles(HIDDEN_KAMMER);
    expect(tiles.map((t) => t.entity)).toEqual(['climate.kammer', 'climate.wohnzimmer', 'climate.ohne_bereich']);
  });

  it('leaves them out with hide_hidden_areas_in_summaries, area-less ones stay', async () => {
    const tiles = await climateTiles({ ...HIDDEN_KAMMER, hide_hidden_areas_in_summaries: true });
    expect(tiles.map((t) => t.entity)).toEqual(['climate.wohnzimmer', 'climate.ohne_bereich']);
  });
});

// ============================================================================
// group_climate_by_areas (#467) — area sub-headings inside each status
// section, user area order, trailing "no area" bucket; hidden overview areas
// keep their heading but lose the room-view link.
// ============================================================================

async function climateCards(config: Simon42StrategyConfig): Promise<LovelaceCardConfig[][]> {
  return renderedSections(config);
}

function sequence(cards: LovelaceCardConfig[]): unknown[] {
  return cards.map(function label(c) {
    return c.type === 'heading' ? `# ${String(c.heading)}` : c.entity;
  });
}

describe('climate view — group_climate_by_areas', () => {
  it('keeps the flat layout by default', async () => {
    const [heating] = await climateCards({});
    expect(sequence(heating)).toEqual(['# Heating (2)', 'climate.kammer', 'climate.wohnzimmer']);
  });

  it('groups each status section by area, no-area bucket last', async () => {
    const [heating, off] = await climateCards({ group_climate_by_areas: true });
    expect(sequence(heating)).toEqual([
      '# Heating (2)',
      '# Abstellkammer',
      'climate.kammer',
      '# Wohnzimmer',
      'climate.wohnzimmer',
    ]);
    expect(sequence(off)).toEqual(['# Off (1)', '# No area', 'climate.ohne_bereich']);
  });

  it('follows the configured area order and links headings to room views', async () => {
    const [heating] = await climateCards({
      group_climate_by_areas: true,
      areas_display: { order: ['wohnzimmer', 'abstellkammer'] },
    });
    expect(sequence(heating)).toEqual([
      '# Heating (2)',
      '# Wohnzimmer',
      'climate.wohnzimmer',
      '# Abstellkammer',
      'climate.kammer',
    ]);
    const woon = heating.find((c) => c.heading === 'Wohnzimmer');
    expect(woon?.tap_action).toEqual({ action: 'navigate', navigation_path: 'wohnzimmer' });
  });

  it('keeps hidden overview areas under their own heading without a room link', async () => {
    const [heating] = await climateCards({
      group_climate_by_areas: true,
      areas_display: { hidden: ['abstellkammer'] },
    });
    const kammer = heating.find((c) => c.heading === 'Abstellkammer');
    expect(kammer).toBeDefined();
    expect(kammer?.tap_action).toBeUndefined();
    expect(sequence(heating)).toContain('climate.kammer');
  });

  it('drops hidden areas entirely with hide_hidden_areas_in_summaries', async () => {
    const [heating] = await climateCards({
      group_climate_by_areas: true,
      areas_display: { hidden: ['abstellkammer'] },
      hide_hidden_areas_in_summaries: true,
    });
    expect(sequence(heating)).toEqual(['# Heating (1)', '# Wohnzimmer', 'climate.wohnzimmer']);
  });
});

// ============================================================================
// Live grouping (#546) — the view itself carries no grouping any more: one
// section per status group, each holding the reactive group card.
// ============================================================================

describe('climate view — reactive group cards', () => {
  async function generate(config: Simon42StrategyConfig): Promise<LovelaceViewConfig> {
    const strategy = defined.get('ll-strategy-simon42-view-climate');
    if (!strategy) throw new Error('climate view strategy not registered');
    return strategy.generate({ config }, makeHass(climateSpec()));
  }

  it('emits one group card section per status, in the fixed order', async () => {
    const view = await generate({});
    expect(view.sections?.map((s) => s.cards?.map((c) => [c.type, c.group_type]))).toEqual([
      [['custom:simon42-climate-group-card', 'heating']],
      [['custom:simon42-climate-group-card', 'cooling']],
      [['custom:simon42-climate-group-card', 'idle']],
      [['custom:simon42-climate-group-card', 'off']],
    ]);
  });

  it('passes group_climate_by_areas and the summary-hidden areas on to the cards', async () => {
    const plain = (await generate({})).sections?.[0].cards?.[0];
    expect(plain).not.toHaveProperty('group_by_areas');
    expect(plain).not.toHaveProperty('hidden_areas');

    const view = await generate({
      group_climate_by_areas: true,
      areas_display: { hidden: ['abstellkammer'] },
      hide_hidden_areas_in_summaries: true,
    });
    const card = view.sections?.[0].cards?.[0];
    expect(card?.group_by_areas).toBe(true);
    expect(card?.hidden_areas).toEqual(['abstellkammer']);
  });
});
