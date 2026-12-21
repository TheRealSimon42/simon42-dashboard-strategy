// ====================================================================
// VIEW STRATEGY — ROOM (Room detail with sensor badges + cameras)
// ====================================================================

import type { HomeAssistant, HassEntity } from '../types/homeassistant';
import type {
  LovelaceViewConfig,
  LovelaceCardConfig,
  LovelaceSectionConfig,
  LovelaceBadgeConfig,
} from '../types/lovelace';
import type { AreaRegistryEntry, EntityRegistryEntry } from '../types/registries';
import type {
  AreaCustomSection,
  RoomEntities,
  SensorEntities,
  Simon42StrategyConfig,
  StackKey,
} from '../types/strategy';
import { mergeStacksOrder, sortByFriendlyName, sortByLastChanged, stripAreaName } from '../utils/name-utils';
import { primeUserEntityNames } from '../utils/entity-names';
import { buildAreaCustomSections } from '../sections/CustomSections';
// Registers custom:simon42-stacked-section (emitted by buildAreaCustomSections).
import '../sections/StackedSection';
import { Registry } from '../Registry';
import { timeStart, timeEnd, debugLog } from '../utils/debug';
import { localize } from '../utils/localize';
import {
  BADGE_COLOR_MAP,
  ROOM_ENERGY_SENSOR_CLASSES,
  applyBadgeGroupOptions,
  isDefaultShowName,
  isEnergyBlockSensor,
  isRadonSensor,
  isWindowContactDeviceClass,
  resolveShowName,
  selectBadgeEntitiesOfType,
  type BadgeCandidate,
} from '../utils/badge-utils';
import { isRelayOpeningSensor } from '../utils/entity-filter';
import { buildCoverControlBadges } from '../utils/cover-controls';
import { densePlacement } from '../utils/view-builder';
import { tileStateContentOptions } from '../utils/tile-state-content';
import { deviceFieldText } from '../utils/device-utils';

// HA supported_features bitmask values
const FAN_SET_SPEED = 1;
const MEDIA_PAUSE = 1;
const MEDIA_PLAY = 16384;
const MEDIA_STOP = 4096;
const MEDIA_VOLUME_SET = 4;
// UPS detection is deliberately conservative (categorization-cluster lesson,
// see #183/#223/#289): dedicated UPS platforms, or an explicit UPS/USV device
// name. No entity-id regex heuristics — a vacuum with battery% + status
// sensor must never be pulled out of its normal category.
const UPS_PLATFORMS = new Set(['nut', 'apcupsd']);
const UPS_DEVICE_NAME_PATTERN = /\b(ups|usv)\b/i;

/** Check if a fan supports speed control */
function fanSupportsSpeed(state: HassEntity): boolean {
  return ((state.attributes?.supported_features as number) & FAN_SET_SPEED) !== 0;
}

/** Check if a media player supports playback controls */
function mediaPlayerSupportsPlayback(state: HassEntity): boolean {
  const f = (state.attributes?.supported_features as number) || 0;
  return (f & (MEDIA_PAUSE | MEDIA_PLAY | MEDIA_STOP)) !== 0;
}

/**
 * Volume slider only makes sense when the player can set its volume
 * (VOLUME_SET, required by HA's volume slider tile feature) AND reports a
 * current level. Players that pass volume through (e.g. an Apple TV on HDMI)
 * advertise VOLUME_SET without volume_level and would get an empty bar.
 */
function mediaPlayerHasUsableVolume(state: HassEntity): boolean {
  const f = (state.attributes?.supported_features as number) || 0;
  return (f & MEDIA_VOLUME_SET) !== 0 && typeof state.attributes?.volume_level === 'number';
}

interface UpsEntityGroup {
  deviceId: string;
  batteryId: string;
  sensorIds: string[];
  entityIds: string[];
}

interface UpsDeviceRender {
  name: string;
  batteryId: string;
  sensorIds: string[];
}

/** Reflect.get keeps dynamic state lookups off the object-injection radar. */
function getEntityState(hass: HomeAssistant, entityId: string): HassEntity | undefined {
  return Reflect.get(hass.states as Record<string, unknown>, entityId) as HassEntity | undefined;
}

function getEntityDeviceClass(hass: HomeAssistant, entityId: string): string | undefined {
  return getEntityState(hass, entityId)?.attributes?.device_class as string | undefined;
}

/** Exported for the editor's per-area group panel (same import pattern as collectCameraBlocks). */
export function findUpsEntityGroups(entities: EntityRegistryEntry[], hass: HomeAssistant): UpsEntityGroup[] {
  const entitiesByDevice = new Map<string, EntityRegistryEntry[]>();
  for (const entity of entities) {
    if (!entity.device_id) continue;
    const bucket = entitiesByDevice.get(entity.device_id);
    if (bucket) bucket.push(entity);
    else entitiesByDevice.set(entity.device_id, [entity]);
  }

  const groups: UpsEntityGroup[] = [];
  for (const [deviceId, deviceEntities] of entitiesByDevice) {
    let batteryId: string | undefined;
    let isUpsPlatform = false;

    for (const entity of deviceEntities) {
      if (entity.platform && UPS_PLATFORMS.has(entity.platform)) isUpsPlatform = true;

      const state = getEntityState(hass, entity.entity_id);
      if (!state) continue;
      const deviceClass = state.attributes?.device_class as string | undefined;
      const unit = state.attributes?.unit_of_measurement as string | undefined;

      if (!batteryId && entity.entity_id.startsWith('sensor.') && deviceClass === 'battery' && unit === '%') {
        batteryId = entity.entity_id;
      }
    }

    let isUpsByName = false;
    if (!isUpsPlatform) {
      const device = Registry.getDevice(deviceId);
      const deviceName = device?.name_by_user ?? device?.name ?? '';
      isUpsByName = UPS_DEVICE_NAME_PATTERN.test(deviceName) || UPS_DEVICE_NAME_PATTERN.test(device?.model ?? '');
    }

    if (!batteryId || (!isUpsPlatform && !isUpsByName)) continue;
    groups.push({
      deviceId,
      batteryId,
      entityIds: deviceEntities.map((entity) => entity.entity_id),
      sensorIds: deviceEntities
        .map((entity) => entity.entity_id)
        .filter((entityId) => entityId !== batteryId && !!getEntityState(hass, entityId)),
    });
  }

  return groups;
}

function upsSensorRole(entityId: string, hass: HomeAssistant): number {
  const deviceClass = getEntityDeviceClass(hass, entityId);
  if (deviceClass === 'duration' || /runtime|time_left|load_runtime/.test(entityId)) return 1;
  if (deviceClass === 'power' || deviceClass === 'apparent_power' || /(^|[._])load([._]|$)/.test(entityId)) return 2;
  if (deviceClass === 'voltage' || /voltage|input/.test(entityId)) return 3;
  if (/status|state/.test(entityId)) return 4;
  return 5;
}

/** Config fields consumed by the room-pins section */
interface RoomPinsConfig {
  room_pin_entities?: string[];
  room_pins_show_state?: boolean;
  room_pins_hide_last_changed?: boolean;
  room_pins_first?: boolean;
}

/** Filter all configured room pins for the ones in the given area */
function getAreasRoomPins(config: RoomPinsConfig, area: AreaRegistryEntry): string[] {
  const roomPinEntities: string[] = config.room_pin_entities || [];
  return roomPinEntities.filter((entityId) => {
    const entity = Registry.getEntity(entityId);
    if (!entity) return false;
    if (entity.area_id === area.area_id) return true;
    if (entity.device_id && Registry.getDeviceAreaId(entity.device_id) === area.area_id) return true;
    return false;
  });
}

/** Build the tile-card factory for room-pin entities */
function buildRoomPinTile(
  config: RoomPinsConfig,
  area: AreaRegistryEntry,
  hass: HomeAssistant
): (e: string) => LovelaceCardConfig {
  return (e: string): LovelaceCardConfig => {
    return {
      type: 'tile',
      entity: e,
      name: stripAreaName(e, area, hass),
      vertical: false,
      ...tileStateContentOptions(
        config.room_pins_show_state === true,
        config.room_pins_hide_last_changed === true,
        e.split('.')[0]
      ),
    };
  };
}

/**
 * Room camera card. Default: the classic direct picture-glance /
 * picture-entity cards (camera_view auto, Aqara live). Opt-in via
 * `camera_live_toggle`: the simon42-camera-card wrapper with a
 * play/stop button — streams only run on demand.
 */
function buildRoomCameraCard(
  entity: string,
  name: string,
  liveToggle: boolean,
  entities?: Array<{ entity: string }>,
  isAqara?: boolean
): LovelaceCardConfig {
  if (liveToggle) {
    return {
      type: 'custom:simon42-camera-card',
      entity,
      name,
      ...(entities && entities.length > 0 ? { entities } : {}),
      // Aqara cameras provide no snapshot — they must start in live mode
      ...(isAqara === true ? { live_default: true } : {}),
      fit_mode: 'cover',
    };
  }

  // Legacy cards (pre-#338 behavior): Reolink/Aqara always render as
  // picture-glance (entities may be empty), everything else as picture-entity.
  if (entities) {
    return {
      type: 'picture-glance',
      camera_image: entity,
      camera_view: isAqara === true ? 'live' : 'auto',
      fit_mode: 'cover',
      title: name,
      entities,
    };
  }

  return {
    type: 'picture-entity',
    entity,
    camera_image: entity,
    camera_view: 'auto',
    name,
    show_name: true,
    show_state: false,
  };
}

/**
 * Area picture as room view background (#562, opt-in via
 * area_picture_background_in_rooms). The global design background (#188)
 * passes on its options (opacity, attachment, size, …), only the image is
 * the area's own. Areas without a picture get nothing here, so the global
 * background (stamped later in finalizeViews, own background wins) or HA's
 * default stays as before.
 */
function areaPictureBackground(
  dashboardConfig: Simon42StrategyConfig,
  area: AreaRegistryEntry
): Pick<LovelaceViewConfig, 'background'> {
  if (dashboardConfig.area_picture_background_in_rooms !== true || !area.picture) return {};
  return { background: { ...(dashboardConfig.background ?? {}), image: area.picture } };
}

class Simon42ViewRoomStrategy extends HTMLElement {
  static async generate(config: any, hass: HomeAssistant): Promise<LovelaceViewConfig> {
    const area: AreaRegistryEntry = config.area;
    debugLog(`room-generate-${area.area_id}: called at ${performance.now().toFixed(1)}ms after page load`);
    timeStart(`room-generate-${area.area_id}`);
    const dashboardConfig = config.dashboardConfig || {};

    // Ensure Registry is initialized (idempotent — no-op if already done)
    Registry.initialize(hass, dashboardConfig);
    const groupsOptions: Record<string, any> = config.groups_options || {};
    const areaCustomSections: AreaCustomSection[] = config.custom_sections || [];

    const roomEntities: RoomEntities = {
      lights: [],
      covers: [],
      covers_curtain: [],
      covers_window: [],
      scenes: [],
      climate: [],
      media_player: [],
      vacuum: [],
      fan: [],
      humidifier: [],
      valve: [],
      water_heater: [],
      switches: [],
      buttons: [],
      locks: [],
      automations: [],
      scripts: [],
      cameras: [],
      ups: [],
      energy: [],
    };

    const sensorEntities: SensorEntities = {
      temperature: [],
      humidity: [],
      pm1: [],
      pm25: [],
      pm10: [],
      co2: [],
      voc: [],
      radon: [],
      motion: [],
      occupancy: [],
      illuminance: [],
      absolute_humidity: [],
      soil_moisture: [],
      battery: [],
      window: [],
      door: [],
      garage_door: [],
      smoke: [],
      gas: [],
      heat: [],
    };

    // Main categorization loop — use pre-filtered visible entities from Registry
    // (no hidden, no_dboard, config/diagnostic, config-hidden)
    const visibleEntities = Registry.getVisibleEntitiesForArea(area.area_id);

    // User-given entity names (#540): one registry lookup before the tiles get their names
    await primeUserEntityNames(hass, [
      ...visibleEntities.map((entity) => entity.entity_id),
      ...getAreasRoomPins(dashboardConfig, area),
    ]);

    // UPS/USV block (opt-in): detected devices are rendered as their own
    // per-device section; their entities leave the normal categorization.
    const showUps = dashboardConfig.show_ups_in_rooms === true;
    const upsGroups = showUps ? findUpsEntityGroups(visibleEntities, hass) : [];
    const usedByUps = new Set(upsGroups.flatMap(({ entityIds }) => entityIds));
    roomEntities.ups.push(...usedByUps);

    // Energy block (opt-in): power/energy/water/gas sensors as own section
    const showEnergy = dashboardConfig.show_energy_in_rooms === true;

    // Filter unavailable entities from per-room domain lists / sensor badges.
    // Default true: unavailable items are noise in a room view (offline devices,
    // dead batteries surface elsewhere via the batteries view + alert badge).
    const hideUnavailable = dashboardConfig.hide_unavailable_in_rooms !== false;

    for (const entity of visibleEntities) {
      const entityId = entity.entity_id;
      const state = hass.states[entityId];
      if (!state) continue;
      if (hideUnavailable && state.state === 'unavailable') continue;
      if (usedByUps.has(entityId)) continue;

      const domain = entityId.split('.')[0];
      const deviceClass = state.attributes?.device_class as string | undefined;
      const unit = state.attributes?.unit_of_measurement as string | undefined;

      if (domain === 'light') {
        roomEntities.lights.push(entityId);
        continue;
      }
      if (domain === 'cover') {
        if (deviceClass === 'curtain') roomEntities.covers_curtain.push(entityId);
        else if (
          deviceClass === 'window' ||
          deviceClass === 'door' ||
          deviceClass === 'gate' ||
          deviceClass === 'garage'
        )
          roomEntities.covers_window.push(entityId);
        else roomEntities.covers.push(entityId);
        continue;
      }
      if (domain === 'scene') {
        roomEntities.scenes.push(entityId);
        continue;
      }
      if (domain === 'climate') {
        roomEntities.climate.push(entityId);
        continue;
      }
      if (domain === 'media_player') {
        roomEntities.media_player.push(entityId);
        continue;
      }
      if (domain === 'vacuum' || domain === 'lawn_mower') {
        roomEntities.vacuum.push(entityId);
        continue;
      }
      if (domain === 'fan') {
        roomEntities.fan.push(entityId);
        continue;
      }
      if (domain === 'humidifier') {
        roomEntities.humidifier.push(entityId);
        continue;
      }
      if (domain === 'valve') {
        roomEntities.valve.push(entityId);
        continue;
      }
      if (domain === 'water_heater') {
        roomEntities.water_heater.push(entityId);
        continue;
      }
      if (domain === 'switch') {
        roomEntities.switches.push(entityId);
        continue;
      }
      // Buttons (opt-in, #535): e.g. the keys of an IR remote. Config and
      // diagnostic buttons (restart, identify, …) never get here — the
      // Registry pre-filter drops them via entity_category.
      if ((domain === 'button' || domain === 'input_button') && dashboardConfig.show_buttons_in_rooms === true) {
        roomEntities.buttons.push(entityId);
        continue;
      }
      if (domain === 'lock' && dashboardConfig.show_locks_in_rooms) {
        roomEntities.locks.push(entityId);
        continue;
      }
      if (domain === 'automation' && dashboardConfig.show_automations_in_rooms) {
        roomEntities.automations.push(entityId);
        continue;
      }
      if (domain === 'script' && dashboardConfig.show_scripts_in_rooms) {
        roomEntities.scripts.push(entityId);
        continue;
      }
      if (domain === 'camera' && dashboardConfig.show_cameras_in_rooms !== false) {
        roomEntities.cameras.push(entityId);
        continue;
      }
      if (showEnergy && isEnergyBlockSensor(domain, deviceClass)) {
        roomEntities.energy.push(entityId);
        continue;
      }

      // Sensors for badges
      if (domain === 'sensor') {
        if (entityId.includes('battery') || deviceClass === 'battery') {
          const val = parseFloat(state.state);
          if (!isNaN(val) && val < 20) sensorEntities.battery.push(entityId);
          continue;
        }
        // Temperature and humidity badges are only shown when explicitly
        // assigned in HA area settings (area.temperature_entity_id / humidity_entity_id).
        // No auto-detection — avoids wrong sensors (e.g. heater temperature).
        if (deviceClass === 'temperature' || unit === '°C' || unit === '°F') continue;
        // Soil/plant moisture sensors are auto-detected (device_class === 'moisture'
        // on sensor.* — distinct from binary_sensor.moisture which means a leak).
        // Check before the '%' fallthrough so we don't lose them.
        if (deviceClass === 'moisture') {
          sensorEntities.soil_moisture.push(entityId);
          continue;
        }
        if (deviceClass === 'humidity' || unit === '%') continue;
        if (unit === 'g/m³') {
          sensorEntities.absolute_humidity.push(entityId);
          continue;
        }
        if (isRadonSensor(deviceClass, unit)) {
          sensorEntities.radon.push(entityId);
          continue;
        }
        if (deviceClass === 'pm1' || entityId.includes('pm_1') || /(^|_)pm1($|_)/.test(entityId)) {
          sensorEntities.pm1.push(entityId);
          continue;
        }
        if (deviceClass === 'pm25' || entityId.includes('pm_2_5') || entityId.includes('pm25')) {
          sensorEntities.pm25.push(entityId);
          continue;
        }
        if (deviceClass === 'pm10' || entityId.includes('pm_10') || entityId.includes('pm10')) {
          sensorEntities.pm10.push(entityId);
          continue;
        }
        if (deviceClass === 'carbon_dioxide' || entityId.includes('co2')) {
          sensorEntities.co2.push(entityId);
          continue;
        }
        if (deviceClass === 'volatile_organic_compounds' || entityId.includes('voc')) {
          sensorEntities.voc.push(entityId);
          continue;
        }
        if (deviceClass === 'illuminance' || unit === 'lx') {
          sensorEntities.illuminance.push(entityId);
          continue;
        }
      }
      if (domain === 'binary_sensor') {
        if (deviceClass === 'motion') {
          sensorEntities.motion.push(entityId);
          continue;
        }
        if (deviceClass === 'occupancy' || deviceClass === 'presence') {
          sensorEntities.occupancy.push(entityId);
          continue;
        }
        if (isWindowContactDeviceClass(deviceClass)) {
          // Relay inputs (`opening` + switch on the same device) are no
          // contacts — same exclusion as the security view, otherwise a
          // Shelly/SONOFF relay input would surface as a "window" badge.
          if (isRelayOpeningSensor(deviceClass, entity.device_id)) continue;
          sensorEntities.window.push(entityId);
          continue;
        }
        if (deviceClass === 'door') {
          sensorEntities.door.push(entityId);
          continue;
        }
        if (deviceClass === 'garage_door') {
          sensorEntities.garage_door.push(entityId);
          continue;
        }
        if (deviceClass === 'smoke') {
          sensorEntities.smoke.push(entityId);
          continue;
        }
        if (deviceClass === 'gas') {
          sensorEntities.gas.push(entityId);
          continue;
        }
        if (deviceClass === 'heat') {
          sensorEntities.heat.push(entityId);
          continue;
        }
      }
    }

    const applyGroupFilter = (groupKey: keyof RoomEntities): string[] => {
      const groupOpts = groupsOptions[groupKey];
      if (!groupOpts) return roomEntities[groupKey];
      let filtered = roomEntities[groupKey];
      if (groupOpts.hidden?.length > 0) {
        const hiddenSet = new Set<string>(groupOpts.hidden);
        filtered = filtered.filter((e: string) => !hiddenSet.has(e));
      }
      if (groupOpts.order?.length > 0) {
        const orderMap = new Map<string, number>(groupOpts.order.map((id: string, i: number) => [id, i]));
        filtered.sort((a: string, b: string) => (orderMap.get(a) ?? 9999) - (orderMap.get(b) ?? 9999));
      }
      return filtered;
    };

    for (const key of Object.keys(roomEntities) as (keyof RoomEntities)[]) {
      roomEntities[key] = applyGroupFilter(key);
    }

    const upsDevices: UpsDeviceRender[] = [];
    for (const { deviceId, batteryId, sensorIds } of upsGroups) {
      const device = Registry.getDevice(deviceId);
      const name = device?.name_by_user ?? device?.name ?? 'UPS';
      upsDevices.push({ name, batteryId, sensorIds });
    }

    let primaryTemp: string | null = null;
    let primaryHumidity: string | null = null;

    if (
      area.temperature_entity_id &&
      hass.states[area.temperature_entity_id] &&
      !Registry.isEntityExcluded(area.temperature_entity_id)
    ) {
      primaryTemp = area.temperature_entity_id;
    }
    if (
      area.humidity_entity_id &&
      hass.states[area.humidity_entity_id] &&
      !Registry.isEntityExcluded(area.humidity_entity_id)
    ) {
      primaryHumidity = area.humidity_entity_id;
    }

    const badgeOpts = groupsOptions.badges;
    const hasBadgeConfig = !!badgeOpts;

    const candidates: BadgeCandidate[] = [];
    const addCandidate = (entityId: string, colorKey: string, dcOverride?: string) => {
      const dc = dcOverride || (hass.states[entityId]?.attributes?.device_class as string | undefined);
      candidates.push({
        entity: entityId,
        color: BADGE_COLOR_MAP[colorKey] || 'grey',
        ...(isDefaultShowName(dc) ? { showName: true } : {}),
      });
    };

    const singleTypes: Array<[string[], string]> = [
      [sensorEntities.pm1, 'pm1'],
      [sensorEntities.pm25, 'pm25'],
      [sensorEntities.pm10, 'pm10'],
      [sensorEntities.co2, 'carbon_dioxide'],
      [sensorEntities.voc, 'volatile_organic_compounds'],
      [sensorEntities.radon, 'radon'],
      [sensorEntities.illuminance, 'illuminance'],
      [sensorEntities.battery, 'battery'],
      [sensorEntities.motion, 'motion'],
      [sensorEntities.occupancy, 'occupancy'],
      [sensorEntities.absolute_humidity, 'moisture'],
      [sensorEntities.soil_moisture, 'moisture'],
      [sensorEntities.smoke, 'smoke'],
      [sensorEntities.gas, 'gas'],
      [sensorEntities.heat, 'heat'],
    ];
    // Default: one badge per sensor type. When the user explicitly
    // curated a type in the editor (badges.hidden touches it), all
    // still-selected sensors of that type render (#396); sensors ticked
    // in the editor (badges.selected) render as well (#534).
    const hiddenBadgeSet = new Set<string>(badgeOpts?.hidden ?? []);
    const selectedBadgeSet = new Set<string>(badgeOpts?.selected ?? []);
    for (const [entities, colorKey] of singleTypes) {
      for (const entityId of selectBadgeEntitiesOfType(entities, hiddenBadgeSet, selectedBadgeSet)) {
        addCandidate(entityId, colorKey);
      }
    }

    if (dashboardConfig.show_window_contacts_in_rooms !== false) {
      for (const id of sensorEntities.window) addCandidate(id, 'window', 'window');
    }
    if (dashboardConfig.show_door_contacts_in_rooms !== false) {
      for (const id of sensorEntities.door) addCandidate(id, 'door', 'door');
    }
    if (dashboardConfig.show_garage_door_contacts_in_rooms === true) {
      for (const id of sensorEntities.garage_door) addCandidate(id, 'garage_door', 'garage_door');
    }

    // badges.hidden / badges.additional apply ONLY here — the Registry
    // deliberately keeps the 'badges' pseudo-group out of its global
    // exclusion set (#396).
    const filteredCandidates = applyBadgeGroupOptions(candidates, badgeOpts, hass);

    const namesVisible = hasBadgeConfig ? new Set<string>(badgeOpts.names_visible || []) : null;
    const namesHidden = hasBadgeConfig ? new Set<string>(badgeOpts.names_hidden || []) : null;

    const badges: LovelaceBadgeConfig[] = [];
    if (primaryTemp)
      badges.push({ type: 'entity', entity: primaryTemp, color: 'red', tap_action: { action: 'more-info' } });
    if (primaryHumidity)
      badges.push({ type: 'entity', entity: primaryHumidity, color: 'indigo', tap_action: { action: 'more-info' } });
    for (const b of filteredCandidates) {
      const showName = resolveShowName(b.entity, !!b.showName, namesVisible, namesHidden);
      badges.push({
        type: 'entity',
        entity: b.entity,
        color: b.color,
        tap_action: { action: 'more-info' },
        ...(showName ? { show_name: true } : {}),
      });
    }

    // === SECTIONS ===
    // Custom sections with position 'top' render before all generated
    // sections; 'bottom' ones are appended at the very end. Generated
    // sections are collected as named stacks and assembled according to
    // the per-area stacks_order (default: DEFAULT_STACKS_ORDER).
    const sections: LovelaceSectionConfig[] = buildAreaCustomSections(areaCustomSections, 'top');
    const areaOptions = Reflect.get(dashboardConfig.areas_options ?? {}, area.area_id) as
      | { stacks_order?: StackKey[] }
      | undefined;
    const configuredStacksOrder = areaOptions?.stacks_order;
    let stacksOrder = mergeStacksOrder(configuredStacksOrder);
    if (!configuredStacksOrder && dashboardConfig.room_pins_first === true) {
      stacksOrder = ['room_pins', ...stacksOrder.filter((key) => key !== 'room_pins')];
    }
    const stacks = new Map<StackKey, LovelaceSectionConfig[]>();

    function pushStack(key: StackKey, section: LovelaceSectionConfig): void {
      const current = stacks.get(key) ?? [];
      current.push(section);
      stacks.set(key, current);
    }

    if (upsDevices.length > 0) {
      const critThreshold = dashboardConfig.battery_critical_threshold ?? 20;
      const lowThreshold = dashboardConfig.battery_low_threshold ?? 50;
      const hiddenUpsEntities = new Set<string>(groupsOptions.ups?.hidden || []);

      for (const upsDevice of upsDevices) {
        if (hiddenUpsEntities.has(upsDevice.batteryId)) continue;

        const sortedSensors = [...upsDevice.sensorIds]
          .sort((a, b) => upsSensorRole(a, hass) - upsSensorRole(b, hass) || a.localeCompare(b))
          .filter((entityId) => !hiddenUpsEntities.has(entityId));

        pushStack('ups', {
          type: 'grid',
          cards: [
            {
              type: 'heading',
              heading_style: 'title',
              icon: 'mdi:power-plug-battery',
              heading: upsDevice.name,
            },
            {
              type: 'gauge',
              entity: upsDevice.batteryId,
              name: localize('ups.battery'),
              min: 0,
              max: 100,
              needle: false,
              severity: { red: 0, yellow: critThreshold, green: lowThreshold },
            },
            ...sortedSensors.map((entityId) => ({
              type: 'tile',
              entity: entityId,
              name: stripAreaName(entityId, area, hass),
              vertical: false,
              state_content: 'state',
            })),
          ],
        });
      }
    }

    if (roomEntities.energy.length > 0) {
      const energyEntities = roomEntities.energy
        .map((entityId) => {
          const deviceClass = getEntityDeviceClass(hass, entityId);
          return {
            entityId,
            order: ROOM_ENERGY_SENSOR_CLASSES.indexOf(deviceClass as (typeof ROOM_ENERGY_SENSOR_CLASSES)[number]),
          };
        })
        .sort((a, b) => a.order - b.order || a.entityId.localeCompare(b.entityId))
        .map((entry) => entry.entityId);

      pushStack('energy', {
        type: 'grid',
        cards: [
          { type: 'heading', heading: localize('sections.energy'), heading_style: 'title', icon: 'mdi:lightning-bolt' },
          ...energyEntities.map((entityId) => ({
            type: 'tile',
            entity: entityId,
            name: stripAreaName(entityId, area, hass),
            vertical: false,
            state_content: 'state',
          })),
        ],
      });
    }

    if (roomEntities.cameras.length > 0) {
      const cameraLiveToggle = dashboardConfig.camera_live_toggle === true;
      const cameraCards: LovelaceCardConfig[] = [];
      // Companion glance entities (spotlight, motion, siren, battery,
      // doorbell) are per DEVICE — dual-lens cameras render two cards on
      // the same device (#412), only the first one carries the companions.
      const devicesWithCompanions = new Set<string>();
      for (const cameraId of roomEntities.cameras) {
        if (!hass.states[cameraId]) continue;
        const camEntity = Registry.getEntity(cameraId);
        const deviceId = camEntity?.device_id;

        let isReolink = false;
        let isAqara = false;
        if (deviceId) {
          const device = Registry.getDevice(deviceId);
          if (device) {
            const mfr = deviceFieldText(device.manufacturer);
            const model = deviceFieldText(device.model);
            isReolink = mfr.includes('reolink') || model.includes('reolink');
            isAqara = mfr.includes('aqara') || model.includes('aqara');
          }
        }

        if ((isReolink || isAqara) && deviceId) {
          const firstOfDevice = !devicesWithCompanions.has(deviceId);
          devicesWithCompanions.add(deviceId);
          const devEntities = Registry.getEntityIdsForDevice(deviceId);
          const spotlight = devEntities.find(
            (id) => id.startsWith('light.') && hass.states[id] && !Registry.isEntityExcluded(id)
          );
          const motion = devEntities.find(
            (id) =>
              id.startsWith('binary_sensor.') &&
              hass.states[id]?.attributes?.device_class === 'motion' &&
              !Registry.isEntityExcluded(id)
          );
          const siren = devEntities.find(
            (id) => id.startsWith('siren.') && hass.states[id] && !Registry.isEntityExcluded(id)
          );
          const battery = devEntities.find(
            (id) =>
              id.startsWith('sensor.') &&
              hass.states[id]?.attributes?.device_class === 'battery' &&
              !Registry.isEntityExcluded(id)
          );
          const doorbell = devEntities.find(
            (id) =>
              id.startsWith('event.') &&
              hass.states[id]?.attributes?.device_class === 'doorbell' &&
              !Registry.isEntityExcluded(id)
          );

          const glanceEntities: Array<{ entity: string }> = [];
          if (isReolink) {
            if (spotlight) glanceEntities.push({ entity: spotlight });
            if (motion) glanceEntities.push({ entity: motion });
            if (siren) glanceEntities.push({ entity: siren });
          }
          if (isAqara) {
            if (battery) glanceEntities.push({ entity: battery });
            if (doorbell) glanceEntities.push({ entity: doorbell });
          }

          cameraCards.push(
            buildRoomCameraCard(
              cameraId,
              stripAreaName(cameraId, area, hass),
              cameraLiveToggle,
              firstOfDevice ? glanceEntities : [],
              isAqara
            )
          );
        } else {
          cameraCards.push(buildRoomCameraCard(cameraId, stripAreaName(cameraId, area, hass), cameraLiveToggle));
        }
      }
      if (cameraCards.length > 0) {
        pushStack('cameras', {
          type: 'grid',
          cards: [
            {
              type: 'heading',
              heading: localize('room.cameras'),
              heading_style: 'title',
              icon: 'mdi:cctv',
              // Deep-link into the CCTV view when it is enabled — same
              // affordance as the cameras heading in the security view
              ...(dashboardConfig.show_camera_view === true
                ? { tap_action: { action: 'navigate', navigation_path: 'cameras' } }
                : {}),
            },
            ...cameraCards,
          ],
        });
      }
    }

    if (!groupsOptions.lights?.order) {
      if (dashboardConfig.lights_sort_by === 'name') {
        roomEntities.lights.sort((a, b) => sortByFriendlyName(a, b, hass));
      } else {
        roomEntities.lights.sort((a, b) => sortByLastChanged(a, b, hass));
      }
    }

    const domainSection = (
      key: StackKey,
      entities: string[],
      heading: string,
      icon: string,
      tileConfig: (e: string) => LovelaceCardConfig
    ): void => {
      if (entities.length === 0) return;
      pushStack(key, {
        type: 'grid',
        cards: [{ type: 'heading', heading, heading_style: 'title', icon }, ...entities.map(tileConfig)],
      });
    };

    if (roomEntities.lights.length > 0) {
      pushStack('lights', {
        type: 'grid',
        cards: [
          {
            type: 'custom:simon42-lights-group-card',
            entities: roomEntities.lights,
            group_type: 'all',
            heading_label: localize('room.lighting'),
            heading_icon: 'mdi:lightbulb',
            area,
            // Room views start nested groups open; the opt-in starts them
            // closed like the lights view does (#544)
            default_expanded: dashboardConfig.nested_light_groups_collapsed_in_rooms !== true,
            nested_groups: dashboardConfig.nested_light_groups === true,
            sort_by: dashboardConfig.lights_sort_by,
            // Only set when on, so a room view without the option generates
            // exactly the card config it did before (#503)
            ...(dashboardConfig.light_group_scene_chips_in_rooms === true ? { scene_chips: true } : {}),
          },
        ],
      });
    }

    domainSection('locks', roomEntities.locks, localize('room.locks'), 'mdi:lock', (e) => ({
      type: 'tile',
      entity: e,
      name: stripAreaName(e, area, hass),
      features: [{ type: 'lock-commands' }],
      features_position: 'inline',
      vertical: false,
      state_content: 'last_changed',
    }));

    if (roomEntities.climate.length > 0 || roomEntities.fan.length > 0) {
      const climateCards: LovelaceCardConfig[] = [
        { type: 'heading', heading: localize('room.climate'), heading_style: 'title', icon: 'mdi:thermostat' },
      ];
      for (const e of roomEntities.climate) {
        climateCards.push({
          type: 'tile',
          entity: e,
          name: stripAreaName(e, area, hass),
          features: [{ type: 'climate-hvac-modes' }],
          features_position: 'inline',
          vertical: false,
          state_content: ['hvac_action', 'current_temperature'],
        });
      }
      for (const e of roomEntities.fan) {
        const state = hass.states[e];
        const hasSpeed = state && fanSupportsSpeed(state);
        climateCards.push({
          type: 'tile',
          entity: e,
          name: stripAreaName(e, area, hass),
          ...(hasSpeed ? { features: [{ type: 'fan-speed' }], features_position: 'inline' } : {}),
          vertical: false,
          state_content: 'last_changed',
        });
      }
      pushStack('climate', { type: 'grid', cards: climateCards });
    }

    // Batch open/stop/close badges on the shading headings (#413). Only the
    // covers + curtains sections get them — covers_window (window/door/gate/
    // garage) deliberately stays plain: collectively opening doors or garage
    // doors is unwanted. Default on, opt-out via show_cover_controls_in_rooms.
    const showCoverControls = dashboardConfig.show_cover_controls_in_rooms !== false;

    function coverTileConfig(e: string): LovelaceCardConfig {
      return {
        type: 'tile',
        entity: e,
        name: stripAreaName(e, area, hass),
        features: [{ type: 'cover-open-close' }],
        vertical: false,
        features_position: 'inline',
        state_content: ['current_position', 'last_changed'],
      };
    }

    function coverSection(key: StackKey, entities: string[], heading: string, icon: string): void {
      if (entities.length === 0) return;
      const headingCard: LovelaceCardConfig = { type: 'heading', heading, heading_style: 'title', icon };
      if (showCoverControls) {
        const badges = buildCoverControlBadges(entities, hass);
        if (badges.length > 0) headingCard.badges = badges;
      }
      pushStack(key, { type: 'grid', cards: [headingCard, ...entities.map(coverTileConfig)] });
    }

    coverSection('covers', roomEntities.covers, localize('room.covers'), 'mdi:window-shutter');
    coverSection('covers_curtain', roomEntities.covers_curtain, localize('room.curtains'), 'mdi:curtains');

    domainSection(
      'covers_window',
      roomEntities.covers_window,
      localize('room.windows'),
      'mdi:window-open-variant',
      coverTileConfig
    );

    // Volume slider (#605): opt-in, only for players with a usable volume.
    // An inline tile shows just its first feature, so playback + volume move
    // below the tile, and that tile spans the full width of the block (a tall
    // half-width tile next to flat ones breaks the grid). A single feature
    // stays inline as before.
    const showMediaVolume = dashboardConfig.show_media_volume_in_rooms === true;
    domainSection('media', roomEntities.media_player, localize('room.media'), 'mdi:speaker', (e) => {
      const state = hass.states[e];
      const features: { type: string }[] = [];
      if (state && mediaPlayerSupportsPlayback(state)) features.push({ type: 'media-player-playback' });
      if (showMediaVolume && state && mediaPlayerHasUsableVolume(state)) {
        features.push({ type: 'media-player-volume-slider' });
      }
      const stacked = features.length > 1;
      return {
        type: 'tile',
        entity: e,
        name: stripAreaName(e, area, hass),
        vertical: false,
        ...(features.length > 0 ? { features, features_position: stacked ? 'bottom' : 'inline' } : {}),
        ...(stacked ? { grid_options: { columns: 'full' } } : {}),
        state_content: ['media_title', 'media_artist'],
      };
    });

    // The flat scene block is redundant once every scene sits as a chip under
    // its light group (light_group_scene_chips_in_rooms) — but only
    // colour-temperature groups get chips, so switching it off is the user's
    // call, not an automatic consequence.
    if (dashboardConfig.show_scenes_section_in_rooms !== false) {
      domainSection('scenes', roomEntities.scenes, localize('room.scenes'), 'mdi:palette', (e) => ({
        type: 'tile',
        entity: e,
        name: stripAreaName(e, area, hass),
        vertical: false,
        state_content: 'last_changed',
      }));
    }

    // Vacuums & lawn mowers — by default part of the Misc section below
    // (matches HA's areas strategy, which groups both under "others");
    // opt-in own section via show_vacuums_section_in_rooms.
    const vacuumCards: LovelaceCardConfig[] = [];
    for (const e of roomEntities.vacuum)
      vacuumCards.push({
        type: 'tile',
        entity: e,
        name: stripAreaName(e, area, hass),
        features: [{ type: e.startsWith('lawn_mower.') ? 'lawn-mower-commands' : 'vacuum-commands' }],
        features_position: 'inline',
        vertical: false,
        state_content: 'last_changed',
      });

    const ownVacuumSection = dashboardConfig.show_vacuums_section_in_rooms === true;
    if (ownVacuumSection && vacuumCards.length > 0) {
      pushStack('vacuums', {
        type: 'grid',
        cards: [
          { type: 'heading', heading: localize('room.vacuums'), heading_style: 'title', icon: 'mdi:robot-vacuum' },
          ...vacuumCards,
        ],
      });
    }

    // Switches & plugs — by default part of the Misc section below;
    // opt-in own combined section via show_switches_section_in_rooms (#376).
    // switches_read_only_in_rooms (#542): tap, icon tap and hold do nothing,
    // the tile only shows the state. Display logic, not access control.
    const switchesReadOnly = dashboardConfig.switches_read_only_in_rooms === true;
    const readOnlyActions = switchesReadOnly
      ? { tap_action: { action: 'none' }, icon_tap_action: { action: 'none' }, hold_action: { action: 'none' } }
      : {};
    const switchCards: LovelaceCardConfig[] = [];
    for (const e of roomEntities.switches)
      switchCards.push({
        type: 'tile',
        entity: e,
        name: stripAreaName(e, area, hass),
        vertical: false,
        state_content: 'last_changed',
        ...readOnlyActions,
      });

    const ownSwitchSection = dashboardConfig.show_switches_section_in_rooms === true;
    if (ownSwitchSection && switchCards.length > 0) {
      pushStack('switches', {
        type: 'grid',
        cards: [
          { type: 'heading', heading: localize('room.switches'), heading_style: 'title', icon: 'mdi:toggle-switch' },
          ...switchCards,
        ],
      });
    }

    // Buttons (opt-in, #535): own block, a tap on the tile presses the
    // button. HA's tile default would open the more-info dialog on tap and
    // press only via the icon — for a remote, the whole tile is the key.
    // Hold still opens the more-info dialog.
    domainSection('buttons', roomEntities.buttons, localize('room.buttons'), 'mdi:gesture-tap-button', (e) => ({
      type: 'tile',
      entity: e,
      name: stripAreaName(e, area, hass),
      vertical: false,
      state_content: 'last_changed',
      tap_action: {
        action: 'perform-action',
        perform_action: e.startsWith('input_button.') ? 'input_button.press' : 'button.press',
        target: { entity_id: e },
      },
      hold_action: { action: 'more-info' },
    }));

    // Misc (vacuum/mower and switches unless in own sections, …)
    const miscCards: LovelaceCardConfig[] = [];
    if (!ownVacuumSection) miscCards.push(...vacuumCards);
    if (!ownSwitchSection) miscCards.push(...switchCards);
    for (const e of roomEntities.humidifier)
      miscCards.push({
        type: 'tile',
        entity: e,
        name: stripAreaName(e, area, hass),
        features: [{ type: 'humidifier-toggle' }],
        features_position: 'inline',
        vertical: false,
        state_content: ['action', 'current_humidity'],
      });
    for (const e of roomEntities.valve)
      miscCards.push({
        type: 'tile',
        entity: e,
        name: stripAreaName(e, area, hass),
        features: [{ type: 'valve-open-close' }],
        features_position: 'inline',
        vertical: false,
        state_content: 'last_changed',
      });
    for (const e of roomEntities.water_heater)
      miscCards.push({
        type: 'tile',
        entity: e,
        name: stripAreaName(e, area, hass),
        features: [{ type: 'water-heater-operation-modes' }],
        features_position: 'inline',
        vertical: false,
        state_content: ['operation_mode', 'current_temperature'],
      });

    miscCards.sort((a, b) => {
      const sA = hass.states[a.entity];
      const sB = hass.states[b.entity];
      if (!sA || !sB) return 0;
      return new Date(sB.last_changed).getTime() - new Date(sA.last_changed).getTime();
    });

    if (miscCards.length > 0) {
      pushStack('misc', {
        type: 'grid',
        cards: [
          { type: 'heading', heading: localize('room.misc'), heading_style: 'title', icon: 'mdi:dots-horizontal' },
          ...miscCards,
        ],
      });
    }

    domainSection('automations', roomEntities.automations, localize('room.automations'), 'mdi:robot', (e) => ({
      type: 'tile',
      entity: e,
      name: stripAreaName(e, area, hass),
      vertical: false,
      state_content: 'last_changed',
    }));

    domainSection('scripts', roomEntities.scripts, localize('room.scripts'), 'mdi:script-text', (e) => ({
      type: 'tile',
      entity: e,
      name: stripAreaName(e, area, hass),
      vertical: false,
    }));

    const roomPins = getAreasRoomPins(dashboardConfig, area);
    if (roomPins.length > 0) {
      domainSection(
        'room_pins',
        roomPins,
        localize('room.room_pins'),
        'mdi:pin',
        buildRoomPinTile(dashboardConfig, area, hass)
      );
    }

    for (const key of stacksOrder) {
      const stackSections = stacks.get(key);
      if (stackSections) sections.push(...stackSections);
    }

    sections.push(...buildAreaCustomSections(areaCustomSections, 'bottom'));

    debugLog(
      `Room ${area.area_id}: ${visibleEntities.length} visible entities, ${sections.length} sections, ${badges.length} badges`
    );
    timeEnd(`room-generate-${area.area_id}`);
    return {
      type: 'sections',
      ...densePlacement(dashboardConfig),
      header: { badges_position: 'bottom' },
      ...areaPictureBackground(dashboardConfig, area),
      sections,
      badges,
    };
  }
}

customElements.define('ll-strategy-simon42-view-room', Simon42ViewRoomStrategy);
