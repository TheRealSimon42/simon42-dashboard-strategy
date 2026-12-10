// ============================================================================
// Tests — editor ignore pickers (maintenance_ignored_* #395, battery_ignored_* #492)
// ============================================================================
// #492 rebuilt the maintenance ignore picker on a shared list/search block.
// These tests read the lit templates the Summaries panel renders (no DOM
// needed) and lock down what existing users see and do:
//  - stored maintenance_ignored_* entries show up as selected items,
//  - removing / adding writes the same config as before,
//  - the battery blocklist is a separate list that never mixes with them.
// ============================================================================

import { describe, it, expect, beforeAll } from 'vitest';
import type { TemplateResult } from 'lit';

import { Registry } from '../../src/Registry';
import { makeHass } from '../fixtures/hass';
import type { StrategyEditorHost } from '../../src/editor/editor-host';
import type { HomeAssistant } from '../../src/types/homeassistant';
import type { Simon42StrategyConfig } from '../../src/types/strategy';

type RenderSummaries = typeof import('../../src/editor/panels/SummariesPanel').renderSummariesSection;
let renderSummariesSection: RenderSummaries;

beforeAll(async () => {
  // Imported view modules define custom elements at module top level.
  (globalThis as unknown as { HTMLElement: unknown }).HTMLElement = class HTMLElement {};
  (globalThis as unknown as { customElements: unknown }).customElements = { define() {}, get() {} };
  renderSummariesSection = (await import('../../src/editor/panels/SummariesPanel')).renderSummariesSection;
});

// -- Template reading ---------------------------------------------------------

/** Flattens a lit template into its static strings and bound values, in order. */
function flatten(value: unknown, out: unknown[] = []): unknown[] {
  if (Array.isArray(value)) {
    for (const item of value) flatten(item, out);
  } else if (value && typeof value === 'object' && 'strings' in value && 'values' in value) {
    const template = value as TemplateResult;
    template.strings.forEach((text, index) => {
      out.push(text);
      if (index < template.values.length) flatten(template.values[index], out);
    });
  } else {
    out.push(value);
  }
  return out;
}

interface PickerItem {
  kind: 'entity' | 'device';
  id: string;
  name: string;
  remove: () => void;
}

/** Selected items of all ignore pickers, in render order (marker attribute → id, name, remove button). */
function selectedItems(parts: unknown[]): PickerItem[] {
  const items: PickerItem[] = [];
  let current: Partial<PickerItem> | null = null;
  parts.forEach((part, index) => {
    if (typeof part !== 'string') return;
    const next = parts[index + 1];
    const attr = /data-(entity|device)-id=$/.exec(part);
    if (attr && typeof next === 'string') {
      current = { kind: attr[1] as 'entity' | 'device', id: next };
    } else if (current && part.endsWith('class="item-name">') && typeof next === 'string') {
      current.name = next;
    } else if (current && part.includes('btn-remove') && part.endsWith('@click=') && typeof next === 'function') {
      current.remove = next as () => void;
      items.push(current as PickerItem);
      current = null;
    }
  });
  return items;
}

/** mousedown handlers of the visible search results, keyed by the result's id. */
function searchResults(parts: unknown[]): Map<string, (e: { preventDefault(): void }) => void> {
  const results = new Map<string, (e: { preventDefault(): void }) => void>();
  let handler: ((e: { preventDefault(): void }) => void) | null = null;
  parts.forEach((part, index) => {
    if (typeof part !== 'string') return;
    const next = parts[index + 1];
    if (part.includes('entity-search-result" @mousedown=') && typeof next === 'function') {
      handler = next as (e: { preventDefault(): void }) => void;
    } else if (handler && part.endsWith('class="entity-search-id">') && typeof next === 'string') {
      results.set(next, handler);
      handler = null;
    }
  });
  return results;
}

// -- Host ---------------------------------------------------------------------

interface TestHost extends StrategyEditorHost {
  fired: Simon42StrategyConfig[];
}

function hassFixture(): HomeAssistant {
  return makeHass({
    devices: [
      { id: 'dev_dead', name: 'Kaputter Repeater' },
      { id: 'dev_spare', name: 'Ersatzgerät' },
    ],
    entities: [
      { entity_id: 'sensor.dead_temp', state: 'unavailable', attributes: { friendly_name: 'Tote Temperatur' } },
      { entity_id: 'sensor.kaputt_extra', state: 'unavailable', attributes: { friendly_name: 'Kaputt Extra' } },
      { entity_id: 'sensor.repeater_rssi', device_id: 'dev_dead', state: 'unavailable' },
      { entity_id: 'sensor.spare_rssi', device_id: 'dev_spare', state: '-60' },
      {
        entity_id: 'sensor.old_battery',
        state: '3',
        attributes: { device_class: 'battery', unit_of_measurement: '%', friendly_name: 'Alte Batterie' },
      },
    ],
  });
}

function makeHost(config: Simon42StrategyConfig, search: Partial<Record<string, string>> = {}): TestHost {
  const hass = hassFixture();
  Registry.resetForTesting();
  Registry.initialize(hass, config);
  const host = {
    _config: config,
    _hass: hass,
    fired: [] as Simon42StrategyConfig[],
    _securityExtraSearch: '',
    _maintenanceIgnoredEntitySearch: search.maintenanceEntity ?? '',
    _maintenanceIgnoredDeviceSearch: search.maintenanceDevice ?? '',
    _batteryIgnoredEntitySearch: search.batteryEntity ?? '',
    _batteryIgnoredDeviceSearch: search.batteryDevice ?? '',
    _renderCheckbox() {
      return '';
    },
    _toggleChanged() {},
    requestUpdate() {},
    _fireConfigChanged(next: Simon42StrategyConfig) {
      host.fired.push(next);
    },
  };
  return host as unknown as TestHost;
}

function render(host: TestHost): unknown[] {
  return flatten(renderSummariesSection(host));
}

const EXISTING: Simon42StrategyConfig = {
  show_maintenance_summary: true,
  maintenance_ignored_entities: ['sensor.dead_temp'],
  maintenance_ignored_devices: ['dev_dead'],
};

// -- Existing maintenance configs (must behave as before the refactor) ----------

describe('maintenance ignore picker — existing configs', () => {
  it('shows stored entities and devices as selected, with their names', () => {
    const items = selectedItems(render(makeHost(EXISTING)));
    expect(items.map(({ kind, id, name }) => ({ kind, id, name }))).toEqual([
      { kind: 'entity', id: 'sensor.dead_temp', name: 'Tote Temperatur' },
      { kind: 'device', id: 'dev_dead', name: 'Kaputter Repeater' },
    ]);
  });

  it('falls back to the raw id for entries that no longer exist', () => {
    const host = makeHost({
      show_maintenance_summary: true,
      maintenance_ignored_entities: ['sensor.gone'],
      maintenance_ignored_devices: ['dev_gone'],
    });
    const items = selectedItems(render(host));
    expect(items.map(({ id, name }) => [id, name])).toEqual([
      ['sensor.gone', 'sensor.gone'],
      ['dev_gone', 'dev_gone'],
    ]);
  });

  it('removing the last entity drops the key and keeps the devices', () => {
    const host = makeHost(EXISTING);
    selectedItems(render(host))[0].remove();
    expect(host.fired).toEqual([{ show_maintenance_summary: true, maintenance_ignored_devices: ['dev_dead'] }]);
  });

  it('removing the last device drops the key and keeps the entities', () => {
    const host = makeHost(EXISTING);
    selectedItems(render(host))[1].remove();
    expect(host.fired).toEqual([{ show_maintenance_summary: true, maintenance_ignored_entities: ['sensor.dead_temp'] }]);
  });

  it('adding from the entity search appends to the stored list', () => {
    const host = makeHost(EXISTING, { maintenanceEntity: 'kaputt' });
    const add = searchResults(render(host)).get('sensor.kaputt_extra');
    expect(add).toBeTypeOf('function');
    add?.({ preventDefault() {} });
    expect(host.fired.at(-1)?.maintenance_ignored_entities).toEqual(['sensor.dead_temp', 'sensor.kaputt_extra']);
    expect(host.fired.at(-1)?.maintenance_ignored_devices).toEqual(['dev_dead']);
    expect(host._maintenanceIgnoredEntitySearch).toBe('');
  });

  it('adding from the device search appends to the stored list', () => {
    const host = makeHost(EXISTING, { maintenanceDevice: 'ersatz' });
    const results = searchResults(render(host));
    expect([...results.keys()]).toEqual(['dev_spare']);
    results.get('dev_spare')?.({ preventDefault() {} });
    expect(host.fired.at(-1)?.maintenance_ignored_devices).toEqual(['dev_dead', 'dev_spare']);
  });
});

// -- Battery blocklist (#492) --------------------------------------------------

describe('battery ignore picker', () => {
  it('lists battery entries separately from the maintenance entries', () => {
    const host = makeHost({ ...EXISTING, battery_ignored_entities: ['sensor.old_battery'] });
    const ids = selectedItems(render(host)).map((item) => item.id);
    // battery picker sits in the batteries block, before the maintenance block
    expect(ids).toEqual(['sensor.old_battery', 'sensor.dead_temp', 'dev_dead']);
  });

  it('removing a battery entry never touches the maintenance lists', () => {
    const host = makeHost({ ...EXISTING, battery_ignored_entities: ['sensor.old_battery'] });
    selectedItems(render(host))[0].remove();
    expect(host.fired).toEqual([EXISTING]);
  });

  it('adding from the battery search writes battery_ignored_entities only', () => {
    const host = makeHost(EXISTING, { batteryEntity: 'alte' });
    searchResults(render(host)).get('sensor.old_battery')?.({ preventDefault() {} });
    expect(host.fired).toEqual([{ ...EXISTING, battery_ignored_entities: ['sensor.old_battery'] }]);
  });
});
