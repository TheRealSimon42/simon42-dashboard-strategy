// ====================================================================
// ENTITY FILTER — Central entity filtering utilities
// ====================================================================
// Uses Registry for pre-computed exclusion sets and Maps.
// Replaces the scattered filtering logic from data-collectors.js.
// ====================================================================

import { Registry } from '../Registry';
import type { HomeAssistant } from '../types/homeassistant';
import type { Simon42StrategyConfig, PersonData } from '../types/strategy';

/**
 * Collects person entities with home/away state.
 * Uses pre-filtered Registry method — no manual exclusion checks needed.
 */
export function collectPersons(hass: HomeAssistant, _config: Simon42StrategyConfig): PersonData[] {
  const personIds = Registry.getVisibleEntityIdsForDomain('person');

  return personIds
    .filter((id) => !!hass.states[id])
    .map((id) => {
      const state = hass.states[id];
      return {
        entity_id: id,
        name: state.attributes?.friendly_name || id.split('.')[1],
        state: state.state,
        isHome: state.state === 'home',
      };
    });
}

/**
 * Finds the first available weather entity.
 * Uses pre-filtered Registry method — no manual exclusion checks needed.
 */
export function findWeatherEntity(hass: HomeAssistant): string | undefined {
  const weatherIds = Registry.getVisibleEntityIdsForDomain('weather');
  return weatherIds.find((id) => !!hass.states[id]);
}

/**
 * Finds a dummy sensor entity for tile card color rendering.
 * Uses pre-filtered Registry method — no manual exclusion checks needed.
 * Cached per call — should only be called once per generate().
 */
export function findDummySensor(hass: HomeAssistant): string {
  const sensorIds = Registry.getVisibleEntityIdsForDomain('sensor');
  for (const id of sensorIds) {
    const state = hass.states[id];
    if (!state) continue;
    if (state.state === 'unavailable' || state.state === 'unknown') continue;
    return id;
  }
  // Fallback: try any visible light
  const lightIds = Registry.getVisibleEntityIdsForDomain('light');
  for (const id of lightIds) {
    const state = hass.states[id];
    if (state) return id;
  }
  return 'sun.sun';
}

/**
 * Platforms that create binary_sensor entities with security-like device_classes
 * (opening, door, window) but are NOT actual physical security sensors.
 * Excluded from SecurityView and security SummaryCard count.
 */
export const SECURITY_EXCLUDED_PLATFORMS = new Set(['tankerkoenig']);

export const SECURITY_EXCLUDE_LABEL = 'no_security';

export function isExcludedFromSecurity(entityId: string): boolean {
  return Registry.getEntity(entityId)?.labels.includes(SECURITY_EXCLUDE_LABEL) === true;
}

export function notExcludedFromSecurity(entityId: string): boolean {
  return !isExcludedFromSecurity(entityId);
}

/** Entity ids of a device — Registry map at runtime, hass.entities scan in the editor. */
export type DeviceEntityIdsLookup = (deviceId: string) => readonly string[];

function registryEntityIdsForDevice(deviceId: string): string[] {
  return Registry.getEntityIdsForDevice(deviceId);
}

/**
 * Relay-style devices expose an `opening` binary_sensor that mirrors the
 * relay input, not a real door/window contact (SONOFF ZBMINIR2/L2, Shelly
 * relays with a wired input contact, ...). Heuristic: the same device also
 * exposes a `switch.*` entity. Shared by the security view, the security
 * summary count and the room badges so a relay input never surfaces as a
 * window contact anywhere. Only the generic `opening` class is subject to
 * the check — explicit `door`/`window` contacts are never dropped.
 */
export function isRelayOpeningSensor(
  deviceClass: string | undefined,
  deviceId: string | null | undefined,
  entityIdsForDevice: DeviceEntityIdsLookup = registryEntityIdsForDevice
): boolean {
  if (deviceClass !== 'opening' || !deviceId) return false;
  return entityIdsForDevice(deviceId).some(function isSwitch(entityId) {
    return entityId.startsWith('switch.');
  });
}

export function getBatteryEntities(hass: HomeAssistant, config: Simon42StrategyConfig): string[] {
  const ignoredEntities = new Set(config.battery_ignored_entities || []);
  const ignoredDevices = new Set(config.battery_ignored_devices || []);
  const sensorIds = Registry.getEntityIdsForDomain('sensor');
  const binarySensorIds = Registry.getEntityIdsForDomain('binary_sensor');

  // Filter battery entities — exclude hidden/no_dboard but keep diagnostic
  const batteryEntities = [...sensorIds, ...binarySensorIds].filter((entityId) => {
    const state = hass.states[entityId];
    if (!state) return false;

    // Exclude hidden and no_dboard entities (but NOT diagnostic — batteries are often diagnostic)
    if (Registry.isExcludedByLabel(entityId)) return false;
    if (Registry.isHiddenByConfig(entityId)) return false;

    const entry = Registry.getEntity(entityId);
    if (entry?.hidden) return false;
    // User blocklist (battery_ignored_*): the entity itself, its device or the parent device
    if (ignoredEntities.has(entityId)) return false;
    if (ignoredDevices.size > 0 && entry?.device_id) {
      if (ignoredDevices.has(entry.device_id)) return false;
      const parentId = Registry.getDevice(entry.device_id)?.parent_device_id;
      if (parentId && ignoredDevices.has(parentId)) return false;
    }
    // Platform-specific filter: hide mobile_app batteries if configured
    if (config.hide_mobile_app_batteries) {
      if (entry?.platform === 'mobile_app') return false;
    }
    // Platform-specific filter: hide Battery Notes helper entities if configured.
    // Battery Notes (HACS integration) creates auxiliary entities per device —
    // *_battery_type, *_battery_quantity, *_battery_low — that aren't real
    // battery levels and shouldn't be grouped into Critical/Low/Good.
    if (config.hide_battery_notes_entities) {
      if (entry?.platform === 'battery_notes') return false;
    }

    // For binary_sensor.*, require device_class === 'battery'. The previous
    // looser id-substring match also caught unrelated entities like
    // binary_sensor.foo_battery_charging (which means "currently charging",
    // not "battery low") and surfaced them as critical when 'on'.
    if (entityId.startsWith('binary_sensor.') && state.attributes?.device_class === 'battery') return true;
    if (state.attributes?.device_class === 'battery' && state.attributes?.unit_of_measurement === '%') return true;
    return false;
  });

  // Deduplication: remove binary_sensor if %-sensor exists on same device
  const sensorDeviceIds = new Set<string>();
  for (const id of batteryEntities) {
    if (id.startsWith('sensor.')) {
      const deviceId = hass.entities[id]?.device_id;
      if (deviceId) sensorDeviceIds.add(deviceId);
    }
  }

  return batteryEntities.filter((id) => {
    if (!id.startsWith('binary_sensor.')) return true;
    const deviceId = hass.entities[id]?.device_id;
    return !deviceId || !sensorDeviceIds.has(deviceId);
  });
}
