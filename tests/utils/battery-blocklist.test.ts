// ============================================================================
// Tests — battery blocklist (battery_ignored_entities / _devices, #492)
// ============================================================================
// One shared collector (getBatteryEntities) feeds the batteries tile/view
// AND the maintenance scan, so a single blocklist must silence all four:
// batteries summary tile, batteries view, maintenance tile, maintenance view.
// Configs without the keys must behave exactly as before.
// ============================================================================

import { describe, it, expect, beforeAll } from 'vitest';

import { getBatteryEntities } from '../../src/utils/entity-filter';
import { buildMaintenanceScan, criticalBatteryIds } from '../../src/utils/maintenance-utils';
import { createOverviewSection } from '../../src/sections/OverviewSection';
import { Registry } from '../../src/Registry';
import { makeHass } from '../fixtures/hass';
import type { HomeAssistant } from '../../src/types/homeassistant';
import type { LovelaceCardConfig } from '../../src/types/lovelace';
import type { Simon42StrategyConfig } from '../../src/types/strategy';

type BatteriesStrategy = typeof import('../../src/views/BatteriesViewStrategy').Simon42ViewBatteriesStrategy;
let BatteriesStrategy: BatteriesStrategy;

beforeAll(async () => {
  // The view module defines a custom element at module top level.
  (globalThis as unknown as { HTMLElement: unknown }).HTMLElement = class HTMLElement {};
  (globalThis as unknown as { customElements: unknown }).customElements = { define() {}, get() {} };
  BatteriesStrategy = (await import('../../src/views/BatteriesViewStrategy')).Simon42ViewBatteriesStrategy;
});

const battery = { device_class: 'battery', unit_of_measurement: '%' };

function setup(config: Simon42StrategyConfig): HomeAssistant {
  const hass = makeHass({
    devices: [
      { id: 'dev_old', name: 'Altes Gerät' },
      { id: 'dev_hub', name: 'Hub' },
      { id: 'dev_child', name: 'Sensor am Hub', parent_device_id: 'dev_hub' },
    ],
    entities: [
      { entity_id: 'sensor.a_battery', state: '5', attributes: battery },
      { entity_id: 'sensor.b_battery', state: '6', attributes: battery },
      { entity_id: 'sensor.old_battery', device_id: 'dev_old', state: '3', attributes: battery },
      { entity_id: 'sensor.child_battery', device_id: 'dev_child', state: '4', attributes: battery },
    ],
  });
  Registry.resetForTesting();
  Registry.initialize(hass, config);
  return hass;
}

const ALL = ['sensor.a_battery', 'sensor.b_battery', 'sensor.child_battery', 'sensor.old_battery'];

function tileIds(cards: LovelaceCardConfig[]): string[] {
  return cards
    .filter((card) => card.type === 'tile')
    .map((card) => String(card.entity))
    .sort();
}

describe('battery blocklist — shared collector', () => {
  it('lists everything by default (no keys = existing behaviour)', () => {
    const hass = setup({});
    expect(getBatteryEntities(hass, {}).sort()).toEqual(ALL);
  });

  it('drops ignored entities and ignored devices', () => {
    const config: Simon42StrategyConfig = {
      battery_ignored_entities: ['sensor.a_battery'],
      battery_ignored_devices: ['dev_old'],
    };
    const hass = setup(config);
    expect(getBatteryEntities(hass, config).sort()).toEqual(['sensor.b_battery', 'sensor.child_battery']);
  });

  it('drops batteries of child devices when the parent device is ignored', () => {
    const config: Simon42StrategyConfig = { battery_ignored_devices: ['dev_hub'] };
    const hass = setup(config);
    expect(getBatteryEntities(hass, config).sort()).toEqual([
      'sensor.a_battery',
      'sensor.b_battery',
      'sensor.old_battery',
    ]);
  });

  it('also removes ignored batteries from the maintenance critical list', () => {
    const config: Simon42StrategyConfig = { battery_ignored_entities: ['sensor.a_battery'] };
    const hass = setup(config);
    const scan = buildMaintenanceScan(hass, config);
    expect(criticalBatteryIds(hass, scan, 20).sort()).toEqual([
      'sensor.b_battery',
      'sensor.child_battery',
      'sensor.old_battery',
    ]);
  });

  it('maintenance_ignored_* does not touch the battery list (separate lists)', () => {
    const config: Simon42StrategyConfig = {
      maintenance_ignored_entities: ['sensor.a_battery'],
      maintenance_ignored_devices: ['dev_old'],
    };
    const hass = setup(config);
    expect(getBatteryEntities(hass, config).sort()).toEqual(ALL);
  });
});

describe('battery blocklist — batteries view', () => {
  it('renders no tile for ignored batteries', async () => {
    const config: Simon42StrategyConfig = {
      battery_ignored_entities: ['sensor.a_battery'],
      battery_ignored_devices: ['dev_hub'],
    };
    const hass = setup(config);
    const view = await BatteriesStrategy.generate({ config }, hass);
    const cards = (view.sections ?? []).flatMap((section) => section.cards ?? []);
    expect(tileIds(cards)).toEqual(['sensor.b_battery', 'sensor.old_battery']);
  });

  it('renders every battery without the keys', async () => {
    const hass = setup({});
    const view = await BatteriesStrategy.generate({ config: {} }, hass);
    const cards = (view.sections ?? []).flatMap((section) => section.cards ?? []);
    expect(tileIds(cards)).toEqual(ALL);
  });
});

describe('battery blocklist — overview summary tiles', () => {
  function summaryCards(config: Simon42StrategyConfig): LovelaceCardConfig[] {
    const hass = setup(config);
    const section = createOverviewSection({ someSensorId: null, showSearchCard: false, config, hass });
    const found: LovelaceCardConfig[] = [];
    function walk(cards: LovelaceCardConfig[] | undefined): void {
      for (const card of cards ?? []) {
        if (card.type === 'custom:simon42-summary-card') found.push(card);
        walk(card.cards as LovelaceCardConfig[] | undefined);
      }
    }
    walk(section.cards);
    return found;
  }

  it('hands the blocklist to the batteries and maintenance tiles', () => {
    const cards = summaryCards({
      show_maintenance_summary: true,
      battery_ignored_entities: ['sensor.a_battery'],
      battery_ignored_devices: ['dev_old'],
    });
    for (const type of ['batteries', 'maintenance']) {
      const card = cards.find((c) => c.summary_type === type);
      expect(card).toMatchObject({
        battery_ignored_entities: ['sensor.a_battery'],
        battery_ignored_devices: ['dev_old'],
      });
    }
  });

  it('adds no new keys to the tile configs when the blocklist is unset', () => {
    const cards = summaryCards({
      show_maintenance_summary: true,
      maintenance_ignored_entities: ['sensor.a_battery'],
      maintenance_ignored_devices: ['dev_old'],
    });
    for (const card of cards) {
      expect(card).not.toHaveProperty('battery_ignored_entities');
      expect(card).not.toHaveProperty('battery_ignored_devices');
    }
    // The maintenance ignore list still reaches the maintenance tile unchanged
    expect(cards.find((c) => c.summary_type === 'maintenance')).toMatchObject({
      maintenance_ignored_entities: ['sensor.a_battery'],
      maintenance_ignored_devices: ['dev_old'],
    });
  });
});
