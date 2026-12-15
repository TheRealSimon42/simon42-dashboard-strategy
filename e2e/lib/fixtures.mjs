// Test data: floors, areas and entity assignments for the throw-away Home Assistant.
import { createGenericCamera, waitFor } from './ha-api.mjs';

// The entities themselves come from ha-config/configuration.yaml (demo platform + templates).

export const FLOORS = [
  { key: 'ground', name: 'Ground floor', level: 0 },
  { key: 'upstairs', name: 'Upstairs', level: 1 },
];

// floor: null = area without a floor. An area without entities is included on purpose.
export const AREAS = [
  {
    name: 'Living room',
    floor: 'ground',
    entities: [
      'light.living_room_rgbww_lights',
      'light.e2e_living_room_group',
      'light.e2e_parent',
      'scene.e2e_reading',
      'scene.e2e_together',
      'cover.living_room_window',
      'climate.hvac',
      'camera.e2e_camera',
      'lock.e2e_front_door_lock',
      'binary_sensor.e2e_entrance_door',
    ],
  },
  {
    name: 'Kitchen',
    floor: 'ground',
    entities: [
      'light.kitchen_lights',
      'cover.kitchen_window',
      'climate.heatpump',
      'lock.e2e_kitchen_door_lock',
      'binary_sensor.e2e_kitchen_window',
      'sensor.e2e_battery_low',
      'light.e2e_zigbee_group',
      'light.e2e_zigbee_spot_1',
      'light.e2e_zigbee_spot_2',
    ],
  },
  {
    name: 'Bedroom',
    floor: 'upstairs',
    entities: [
      'light.bed_light',
      'cover.bedroom_curtains',
      'climate.ecobee',
      'binary_sensor.e2e_bedroom_window',
      'sensor.e2e_battery_medium',
      'sensor.e2e_radon_airq',
    ],
  },
  {
    name: 'Office',
    floor: 'upstairs',
    entities: [
      'light.office_rgbw_lights',
      'cover.office_blind',
      'sensor.e2e_battery_full',
      'sensor.outside_temperature',
      'sensor.e2e_radon_eye',
      'sensor.e2e_gas_meter',
      'switch.decorative_lights',
    ],
  },
  { name: 'Guest room', floor: 'upstairs', entities: [] },
  {
    name: 'Garage',
    floor: null,
    entities: ['cover.garage_door', 'binary_sensor.e2e_garage_door_contact', 'sensor.e2e_garage_battery'],
  },
];

/**
 * A device entity the user gave a name of their own (#540/#564). Since HA 2026.11 its friendly_name carries the device
 * name in front ("Decorative Lights E2E Desk Lamp"); the tile must show the user's name alone.
 */
export const USER_NAMED_ENTITY = { entity: 'switch.decorative_lights', name: 'E2E Desk Lamp', area: 'office' };

export const STRATEGY_CONFIG = {
  type: 'custom:simon42-dashboard',
  group_by_floors: true,
  show_summary_views: true,
  show_room_views: true,
  show_climate_summary: true,
  show_camera_view: true,
  show_maintenance_summary: true,
};

/**
 * Entities that carry the device's name ("has_entity_name" main entities) can only get an area through their device;
 * the entity registry refuses it. Everything else is assigned directly.
 */
async function assignToArea(ws, entityId, areaId, deviceId) {
  try {
    await ws.call('config/entity_registry/update', { entity_id: entityId, area_id: areaId });
  } catch (error) {
    if (!deviceId) throw error;
    await ws.call('config/device_registry/update', { device_id: deviceId, area_id: areaId });
  }
}

/** Creates floors, areas, assignments, the dashboard and the module resource. */
export async function seedHomeAssistant(ws, settings, tokens) {
  await createGenericCamera(settings.origin, tokens.access_token, ws);
  const wanted = AREAS.flatMap((area) => area.entities);
  let missing = wanted;
  const deviceIds = new Map();
  try {
    await waitFor('all test entities to be registered', async () => {
      const registry = await ws.call('config/entity_registry/list');
      const registered = new Set(registry.map((entry) => entry.entity_id));
      for (const entry of registry) deviceIds.set(entry.entity_id, entry.device_id);
      missing = wanted.filter((entityId) => !registered.has(entityId));
      return missing.length === 0;
    });
  } catch (error) {
    throw new Error(`${error.message}. Missing: ${missing.join(', ')} (check ha-config/configuration.yaml)`);
  }

  await ws.call('config/entity_registry/update', {
    entity_id: USER_NAMED_ENTITY.entity,
    name: USER_NAMED_ENTITY.name,
  });

  // Onboarding pre-creates a few default areas; start from a clean slate so the fixture is exact.
  for (const area of await ws.call('config/area_registry/list')) {
    await ws.call('config/area_registry/delete', { area_id: area.area_id });
  }
  for (const floor of await ws.call('config/floor_registry/list')) {
    await ws.call('config/floor_registry/delete', { floor_id: floor.floor_id });
  }

  const floorIds = new Map();
  for (const floor of FLOORS) {
    const created = await ws.call('config/floor_registry/create', { name: floor.name, level: floor.level });
    floorIds.set(floor.key, created.floor_id);
  }
  for (const area of AREAS) {
    const payload = { name: area.name };
    if (area.floor) payload.floor_id = floorIds.get(area.floor);
    const created = await ws.call('config/area_registry/create', payload);
    for (const entityId of area.entities) {
      await assignToArea(ws, entityId, created.area_id, deviceIds.get(entityId));
    }
  }

  await ws.call('lovelace/resources/create', { res_type: 'module', url: settings.resourceUrl });
  await ws.call('lovelace/dashboards/create', {
    url_path: settings.dashboardPath,
    title: 'Strategy E2E',
    icon: 'mdi:test-tube',
    mode: 'storage',
    require_admin: false,
    show_in_sidebar: true,
  });
  await ws.call('lovelace/config/save', {
    url_path: settings.dashboardPath,
    config: { strategy: STRATEGY_CONFIG },
  });
  return { areaCount: AREAS.length, entityCount: wanted.length };
}

/**
 * An area that only appears after the editor already saved an area order (issue #531). It is created while the test
 * runs, through the API, like a user adding a room in Home Assistant.
 */
export const LATE_AREA = { name: 'Pantry', floor: 'Ground floor', entities: ['light.ceiling_lights'] };

/** Creates LATE_AREA with its entities and returns its area_id. */
export async function addLateArea(ws) {
  const floors = await ws.call('config/floor_registry/list');
  const floor = floors.find((item) => item.name === LATE_AREA.floor);
  if (!floor) throw new Error(`Floor "${LATE_AREA.floor}" not found`);
  const registry = await ws.call('config/entity_registry/list');
  const created = await ws.call('config/area_registry/create', { name: LATE_AREA.name, floor_id: floor.floor_id });
  for (const entityId of LATE_AREA.entities) {
    const entry = registry.find((item) => item.entity_id === entityId);
    if (!entry) throw new Error(`${entityId} is not registered (check ha-config/configuration.yaml)`);
    await assignToArea(ws, entityId, created.area_id, entry.device_id);
  }
  return created.area_id;
}
