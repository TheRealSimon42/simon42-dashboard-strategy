// ============================================================================
// hass-fixture — minimal HomeAssistant-like object for unit tests
// ============================================================================
// Production strategies receive a real `hass` from HA's frontend. For tests
// we synthesize one with just enough shape for the code under test to read
// entities, devices, areas, and states. Anything not present in the fixture
// is simply absent in tests — fail loudly rather than silently mocking.
//
// Keep this fixture intentionally minimal. When a test needs a new field,
// add it here so the shape stays consistent across the suite.
// ============================================================================

import type { HomeAssistant } from '../../src/types/homeassistant';

interface EntityFixture {
  entity_id: string;
  state?: string;
  attributes?: Record<string, unknown>;
  /** Registry fields — area assignment, hidden/disabled, platform */
  area_id?: string | null;
  device_id?: string | null;
  hidden_by?: string | null;
  /** Display entry `hidden` (hass.entities) — what Registry checks */
  hidden?: boolean;
  disabled_by?: string | null;
  platform?: string;
  labels?: string[];
  translation_key?: string | null;
  entity_category?: 'config' | 'diagnostic' | null;
  /** Display entry `name` (hass.entities): the entity's own name without the
   *  device — user-given or from the integration, HA does not tell which */
  name?: string;
  /** Display entry `next_name_part` (HA 2026.11+) */
  next_name_part?: 'area' | 'device';
  /** Full registry `name` (config/entity_registry/get_entries): set only when
   *  the user gave the entity a name. Served by registryCallWS(). */
  user_name?: string | null;
}

interface DeviceFixture {
  id: string;
  area_id?: string | null;
  parent_device_id?: string | null;
  manufacturer?: string;
  model?: string;
  name?: string | null;
  name_by_user?: string | null;
  primary_config_entry?: string | null;
  config_entries?: string[];
}

interface AreaFixture {
  area_id: string;
  name: string;
  floor_id?: string | null;
  icon?: string | null;
  picture?: string | null;
}

interface FloorFixture {
  floor_id: string;
  name: string;
  icon?: string | null;
  level?: number | null;
}

export interface HassFixtureSpec {
  entities?: EntityFixture[];
  devices?: DeviceFixture[];
  areas?: AreaFixture[];
  floors?: FloorFixture[];
  language?: string;
  /** Loaded HA integrations (hass.config.components), e.g. ['logbook'] */
  components?: string[];
  /** hass.callWS — absent unless given (see registryCallWS) */
  callWS?: (msg: { type: string; [key: string]: unknown }) => Promise<unknown>;
  /** hass.formatEntityName (HA 2025.10+) — absent unless given */
  formatEntityName?: (stateObj: { entity_id: string }, name?: unknown) => string;
}

/**
 * callWS stand-in answering `config/entity_registry/get_entries` like HA:
 * one entry per requested id (`name` = user_name or null), null for ids
 * without a registry entry. Other commands reject.
 */
export function registryCallWS(
  spec: HassFixtureSpec
): (msg: { type: string; [key: string]: unknown }) => Promise<unknown> {
  const userNames = new Map((spec.entities ?? []).map((e) => [e.entity_id, e.user_name ?? null]));
  return function callWS(msg) {
    if (msg.type !== 'config/entity_registry/get_entries') {
      return Promise.reject(new Error(`unexpected command ${msg.type}`));
    }
    const ids = msg.entity_ids as string[];
    return Promise.resolve(
      Object.fromEntries(
        ids.map((id) => [id, userNames.has(id) ? { entity_id: id, name: userNames.get(id) ?? null } : null])
      )
    );
  };
}

/**
 * Build a hass-like object from a compact spec. Returns the same shape
 * that production code reads (states keyed by entity_id, entities/devices/
 * areas as records keyed by their respective id fields).
 */
export function makeHass(spec: HassFixtureSpec = {}): HomeAssistant {
  const states: Record<string, { entity_id: string; state: string; attributes: Record<string, unknown>; last_changed: string; last_updated: string }> = {};
  const entities: Record<string, EntityFixture> = {};
  const devices: Record<string, DeviceFixture> = {};
  const areas: Record<string, AreaFixture> = {};
  const floors: Record<string, FloorFixture> = {};

  for (const e of spec.entities ?? []) {
    const entry: EntityFixture = {
      entity_id: e.entity_id,
      area_id: e.area_id ?? null,
      device_id: e.device_id ?? null,
      hidden_by: e.hidden_by ?? null,
      ...(e.hidden !== undefined ? { hidden: e.hidden } : {}),
      disabled_by: e.disabled_by ?? null,
      platform: e.platform,
      labels: e.labels ?? [],
      translation_key: e.translation_key ?? null,
      entity_category: e.entity_category ?? null,
      ...(e.name !== undefined ? { name: e.name } : {}),
      ...(e.next_name_part !== undefined ? { next_name_part: e.next_name_part } : {}),
    };
    entities[e.entity_id] = entry;
    states[e.entity_id] = {
      entity_id: e.entity_id,
      state: e.state ?? 'on',
      attributes: e.attributes ?? {},
      last_changed: '2026-05-19T00:00:00+00:00',
      last_updated: '2026-05-19T00:00:00+00:00',
    };
  }
  for (const d of spec.devices ?? []) {
    devices[d.id] = {
      ...d,
      // Production device entries always carry these — default them so
      // code under test can rely on the declared (non-optional) types.
      config_entries: d.config_entries ?? [],
      primary_config_entry: d.primary_config_entry ?? null,
    };
  }
  for (const a of spec.areas ?? []) {
    areas[a.area_id] = a;
  }
  for (const f of spec.floors ?? []) {
    floors[f.floor_id] = f;
  }

  return {
    states,
    entities,
    devices,
    areas,
    floors,
    language: spec.language ?? 'en',
    locale: { language: spec.language ?? 'en' },
    config: { components: spec.components ?? [] },
    ...(spec.callWS ? { callWS: spec.callWS } : {}),
    ...(spec.formatEntityName ? { formatEntityName: spec.formatEntityName } : {}),
    // Anything else the code reads → cast-safe undefined
  } as unknown as HomeAssistant;
}
