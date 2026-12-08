// ============================================================================
// Tests — entity display names (#540)
// ============================================================================
// Since HA 2026.11 friendly_name puts the device name in front of a
// user-given entity name. The strategy shows the user-given name (from the
// full registry entry) and otherwise keeps the friendly_name. The cases a–f
// use the values measured on HA 2026.12 (issue #540 fact sheet).
// ============================================================================

import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  FAILED_LOOKUP_RETRY_MS,
  getEntityDisplayName,
  primeUserEntityNames,
  resetEntityNameCacheForTesting,
} from '../../src/utils/entity-names';
import { stripAreaName } from '../../src/utils/name-utils';
import type { HomeAssistant } from '../../src/types/homeassistant';
import type { AreaRegistryEntry } from '../../src/types/registries';
import { makeHass, registryCallWS, type HassFixtureSpec } from '../fixtures/hass';

interface NameCase {
  key: string;
  entityId: string;
  area: string;
  friendlyName?: string;
  userName: string | null;
  displayName?: string;
  /** stripAreaName result before #540 (friendly_name based) */
  before: string;
  /** stripAreaName result with #540 */
  after: string;
}

const CASES: NameCase[] = [
  {
    key: 'a: integration name on a device',
    entityId: 'sensor.outside_temperature_battery',
    area: 'Wohnzimmer',
    friendlyName: 'Outside Temperature Battery',
    userName: null,
    displayName: 'Battery',
    before: 'Outside Temperature Battery',
    after: 'Outside Temperature Battery',
  },
  {
    key: 'b: user name on a device entity',
    entityId: 'sensor.carbon_dioxide_battery',
    area: 'Wohnzimmer',
    friendlyName: 'Carbon dioxide CO2 Batterie',
    userName: 'CO2 Batterie',
    displayName: 'CO2 Batterie',
    before: 'Carbon dioxide CO2 Batterie',
    after: 'CO2 Batterie',
  },
  {
    key: 'b2: issue case, user name on the main entity of a renamed device',
    entityId: 'light.ceiling_lights',
    area: 'Flur',
    friendlyName: 'S1PMG3-Flurlicht Flurlicht',
    userName: 'Flurlicht',
    displayName: 'Flurlicht',
    before: 'S1PMG3-Flurlicht Flurlicht',
    after: 'Flurlicht',
  },
  {
    key: 'b3: user name, entity with its own area',
    entityId: 'light.kitchen_lights',
    area: 'Küche',
    friendlyName: 'S1PMG3-Küche Küchenlicht',
    userName: 'Küchenlicht',
    displayName: 'Küchenlicht',
    before: 'S1PMG3-Küche Küchenlicht',
    after: 'Küchenlicht',
  },
  {
    key: 'c: main entity without a name of its own',
    entityId: 'light.bed_light',
    area: 'Schlafzimmer',
    friendlyName: 'Bed Light',
    userName: null,
    before: 'Bed Light',
    after: 'Bed Light',
  },
  {
    key: 'd1: helper without any name (no friendly_name attribute)',
    entityId: 'input_boolean.helfer_ohne_namen',
    area: 'Flur',
    userName: null,
    before: 'helfer ohne namen',
    after: 'helfer ohne namen',
  },
  {
    key: 'd2: helper with a YAML name',
    entityId: 'input_boolean.helfer_mit_namen',
    area: 'Flur',
    friendlyName: 'Gästemodus',
    userName: null,
    displayName: 'Gästemodus',
    before: 'Gästemodus',
    after: 'Gästemodus',
  },
  {
    key: 'e1: name starts with the area name, no device',
    entityId: 'input_boolean.wohnzimmer_deckenlampe_helfer',
    area: 'Wohnzimmer',
    friendlyName: 'Wohnzimmer Deckenlampe',
    userName: null,
    displayName: 'Wohnzimmer Deckenlampe',
    before: 'Deckenlampe',
    after: 'Deckenlampe',
  },
  {
    key: 'e2: user name starts with the area name, on a device',
    entityId: 'light.living_room_rgbww_lights',
    area: 'Wohnzimmer',
    friendlyName: 'Living Room RGBWW Lights Wohnzimmer Deckenlampe',
    userName: 'Wohnzimmer Deckenlampe',
    displayName: 'Wohnzimmer Deckenlampe',
    before: 'Living Room RGBWW Lights Deckenlampe',
    after: 'Deckenlampe',
  },
  {
    key: 'f: renamed device, main entity untouched',
    entityId: 'light.office_rgbw_lights',
    area: 'Büro',
    friendlyName: 'Büro Spots',
    userName: null,
    before: 'Spots',
    after: 'Spots',
  },
];

function areaEntry(name: string): AreaRegistryEntry {
  return { area_id: name.toLowerCase(), name } as AreaRegistryEntry;
}

function caseSpec(c: NameCase, extra: Partial<HassFixtureSpec> = {}): HassFixtureSpec {
  return {
    entities: [
      {
        entity_id: c.entityId,
        attributes: c.friendlyName === undefined ? {} : { friendly_name: c.friendlyName },
        ...(c.displayName === undefined ? {} : { name: c.displayName }),
        user_name: c.userName,
      },
    ],
    ...extra,
  };
}

/** HA's default formatter result for d1 (measured: the entity_id based name). */
function formatEntityNameD1(): string {
  return 'helfer ohne namen';
}

function withFriendlyName(hass: HomeAssistant, entityId: string, friendlyName: string): void {
  const states = hass.states as Record<string, { attributes: Record<string, unknown> }>;
  const old = Reflect.get(states, entityId) as { attributes: Record<string, unknown> };
  Reflect.set(states, entityId, { ...old, attributes: { ...old.attributes, friendly_name: friendlyName } });
}

beforeEach(() => {
  resetEntityNameCacheForTesting();
});

describe('stripAreaName with user-given names (#540)', () => {
  it.each(CASES)('$key → $after', async (c) => {
    const spec = caseSpec(c, { formatEntityName: formatEntityNameD1 });
    const hass = makeHass({ ...spec, callWS: registryCallWS(spec) });
    await primeUserEntityNames(hass, [c.entityId]);
    expect(stripAreaName(c.entityId, areaEntry(c.area), hass)).toBe(c.after);
  });

  it.each(CASES)('$key → before the registry lookup: $before', (c) => {
    const spec = caseSpec(c, { formatEntityName: formatEntityNameD1 });
    const hass = makeHass({ ...spec, callWS: registryCallWS(spec) });
    expect(stripAreaName(c.entityId, areaEntry(c.area), hass)).toBe(c.before);
  });
});

describe('getEntityDisplayName', () => {
  it('keeps a name given before HA 2026.11 (friendly_name = user name via compat_name)', async () => {
    const spec: HassFixtureSpec = {
      entities: [
        {
          entity_id: 'light.ceiling_lights',
          attributes: { friendly_name: 'Flurlicht' },
          name: 'Flurlicht',
          user_name: 'Flurlicht',
        },
      ],
    };
    const hass = makeHass({ ...spec, callWS: registryCallWS(spec) });
    await primeUserEntityNames(hass, ['light.ceiling_lights']);
    expect(getEntityDisplayName('light.ceiling_lights', hass)).toBe('Flurlicht');
  });

  it('falls back to the friendly_name silently when the registry lookup fails, and does not ask again', async () => {
    const callWS = vi.fn(function failing() {
      return Promise.reject(new Error('unauthorized'));
    });
    const spec = caseSpec(CASES[2], { callWS });
    const hass = makeHass(spec);

    await expect(primeUserEntityNames(hass, ['light.ceiling_lights'])).resolves.toBe(false);
    expect(getEntityDisplayName('light.ceiling_lights', hass)).toBe('S1PMG3-Flurlicht Flurlicht');

    await primeUserEntityNames(hass, ['light.ceiling_lights']);
    expect(callWS).toHaveBeenCalledTimes(1);
  });

  it('asks again after a failed lookup once FAILED_LOOKUP_RETRY_MS has passed', async () => {
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date('2026-12-08T10:00:00Z'));
      const spec = caseSpec(CASES[2]);
      const answer = registryCallWS(spec);
      let online = false;
      const callWS = vi.fn(function flaky(msg: { type: string; [key: string]: unknown }) {
        return online ? answer(msg) : Promise.reject(new Error('connection lost'));
      });
      const hass = makeHass({ ...spec, callWS });

      await expect(primeUserEntityNames(hass, ['light.ceiling_lights'])).resolves.toBe(false);
      expect(getEntityDisplayName('light.ceiling_lights', hass)).toBe('S1PMG3-Flurlicht Flurlicht');

      // Connection is back, but the retry window is still running: no new call
      online = true;
      vi.setSystemTime(new Date(Date.now() + FAILED_LOOKUP_RETRY_MS - 1));
      await expect(primeUserEntityNames(hass, ['light.ceiling_lights'])).resolves.toBe(false);
      expect(callWS).toHaveBeenCalledTimes(1);

      vi.setSystemTime(new Date(Date.now() + 1));
      await expect(primeUserEntityNames(hass, ['light.ceiling_lights'])).resolves.toBe(true);
      expect(callWS).toHaveBeenCalledTimes(2);
      expect(getEntityDisplayName('light.ceiling_lights', hass)).toBe('Flurlicht');

      // A successful answer is kept: no further calls later on
      vi.setSystemTime(new Date(Date.now() + 10 * FAILED_LOOKUP_RETRY_MS));
      await primeUserEntityNames(hass, ['light.ceiling_lights']);
      expect(callWS).toHaveBeenCalledTimes(2);
    } finally {
      vi.useRealTimers();
    }
  });

  it('uses the friendly_name when hass has no callWS', async () => {
    const hass = makeHass(caseSpec(CASES[2]));
    await expect(primeUserEntityNames(hass, ['light.ceiling_lights'])).resolves.toBe(false);
    expect(getEntityDisplayName('light.ceiling_lights', hass)).toBe('S1PMG3-Flurlicht Flurlicht');
  });

  it('uses hass.formatEntityName when the friendly_name is missing', () => {
    const hass = makeHass({
      entities: [{ entity_id: 'input_boolean.helfer_ohne_namen' }],
      formatEntityName: function formatted() {
        return 'Helfer aus HA';
      },
    });
    expect(getEntityDisplayName('input_boolean.helfer_ohne_namen', hass)).toBe('Helfer aus HA');
  });

  it('falls back to the entity_id name on HA without formatEntityName or with an empty result', () => {
    const plain = makeHass({ entities: [{ entity_id: 'input_boolean.helfer_ohne_namen' }] });
    expect(getEntityDisplayName('input_boolean.helfer_ohne_namen', plain)).toBe('helfer ohne namen');

    const empty = makeHass({
      entities: [{ entity_id: 'input_boolean.helfer_ohne_namen' }],
      formatEntityName: function blank() {
        return '';
      },
    });
    expect(getEntityDisplayName('input_boolean.helfer_ohne_namen', empty)).toBe('helfer ohne namen');
  });

  it('treats a renamed entity as unknown until the next lookup', async () => {
    const spec = caseSpec(CASES[2]);
    let userName = 'Flurlicht';
    const callWS = vi.fn(function entries(msg: { type: string; [key: string]: unknown }) {
      const ids = msg.entity_ids as string[];
      return Promise.resolve(Object.fromEntries(ids.map((id) => [id, { entity_id: id, name: userName }])));
    });
    const hass = makeHass({ ...spec, callWS });

    await primeUserEntityNames(hass, ['light.ceiling_lights']);
    expect(getEntityDisplayName('light.ceiling_lights', hass)).toBe('Flurlicht');

    // User renames the entity: HA changes friendly_name and the registry name
    userName = 'Flurlicht 2';
    withFriendlyName(hass, 'light.ceiling_lights', 'S1PMG3-Flurlicht Flurlicht 2');
    expect(getEntityDisplayName('light.ceiling_lights', hass)).toBe('S1PMG3-Flurlicht Flurlicht 2');

    await expect(primeUserEntityNames(hass, ['light.ceiling_lights'])).resolves.toBe(true);
    expect(callWS).toHaveBeenCalledTimes(2);
    expect(getEntityDisplayName('light.ceiling_lights', hass)).toBe('Flurlicht 2');
  });

  it('asks once for many entities, skips cached and non-registry ones, and shares a running request', async () => {
    const spec: HassFixtureSpec = {
      entities: [
        { entity_id: 'light.a', attributes: { friendly_name: 'Gerät A' }, user_name: 'A' },
        { entity_id: 'light.b', attributes: { friendly_name: 'Gerät B' }, user_name: null },
      ],
    };
    const callWS = vi.fn(registryCallWS(spec));
    const hass = makeHass({ ...spec, callWS });
    // State without registry entry (e.g. a YAML entity without unique_id)
    Reflect.set(hass.states, 'light.yaml', {
      entity_id: 'light.yaml',
      state: 'on',
      attributes: { friendly_name: 'YAML Licht' },
    });

    const first = primeUserEntityNames(hass, ['light.a', 'light.b', 'light.yaml', 'light.a']);
    const second = primeUserEntityNames(hass, ['light.a']);
    await expect(first).resolves.toBe(true);
    await expect(second).resolves.toBe(true);
    expect(callWS).toHaveBeenCalledTimes(1);
    expect(callWS).toHaveBeenCalledWith({
      type: 'config/entity_registry/get_entries',
      entity_ids: ['light.a', 'light.b'],
    });

    await expect(primeUserEntityNames(hass, ['light.a', 'light.b', 'light.yaml'])).resolves.toBe(false);
    expect(callWS).toHaveBeenCalledTimes(1);

    expect(getEntityDisplayName('light.a', hass)).toBe('A');
    expect(getEntityDisplayName('light.b', hass)).toBe('Gerät B');
    expect(getEntityDisplayName('light.yaml', hass)).toBe('YAML Licht');
  });
});
