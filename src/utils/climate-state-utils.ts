// ====================================================================
// CLIMATE STATE UTILS — shared thermostat classification + card configs
// ====================================================================
// Single place that decides which status group a thermostat belongs to
// (heating / cooling / idle / off) and whether it counts as active. The
// climate group card (#546) groups with it on every relevant state
// change, the climate summary tile counts with it — so the view and the
// tile read the same states the same way.
//
// The tile and area-heading configs live here as well, so the reactive
// card renders exactly the cards the climate view generated statically
// before #546 (same tiles, headings, order and room-view links).
// ====================================================================

import type { LovelaceCardConfig } from '../types/lovelace';
import type { AreaRegistryEntry } from '../types/registries';
import { localize } from './localize';
import { resolveAreaId } from './area-utils';

export type ClimateGroup = 'heating' | 'cooling' | 'idle' | 'off';

/** Section order of the climate view. */
export const CLIMATE_GROUPS: readonly ClimateGroup[] = ['heating', 'cooling', 'idle', 'off'];

/** The parts of a hass state object the classification reads. */
export interface ClimateStateLike {
  state?: string;
  attributes?: Record<string, unknown>;
}

/** off, unavailable and unknown all land in the "off" group. */
function isClimateOffState(state: string | undefined): boolean {
  return state === 'off' || state === 'unavailable' || state === 'unknown';
}

function hvacActionOf(stateObj: ClimateStateLike): string | undefined {
  return stateObj.attributes?.hvac_action as string | undefined;
}

/**
 * Status group of a thermostat: hvac_action decides, the hvac mode is the
 * fallback for thermostats that report no action. Everything that is
 * neither off, heating nor cooling (idle, drying, fan, auto without an
 * action, …) is "idle".
 */
export function getClimateGroup(stateObj: ClimateStateLike): ClimateGroup {
  const hvacState = stateObj.state;
  if (isClimateOffState(hvacState)) return 'off';
  const hvacAction = hvacActionOf(stateObj);
  if (hvacAction === 'heating' || (!hvacAction && hvacState === 'heat')) return 'heating';
  if (hvacAction === 'cooling' || (!hvacAction && hvacState === 'cool')) return 'cooling';
  return 'idle';
}

/**
 * Whether the climate summary tile counts a thermostat as active: switched
 * on and not reporting idle/off as its action (#468). Every thermostat in
 * the heating or cooling group is active; thermostats without an action in
 * a mode other than heat/cool (e.g. auto) count as active but sit in the
 * idle group, because the view cannot tell what they are doing.
 */
export function isClimateActive(stateObj: ClimateStateLike): boolean {
  const hvacState = stateObj.state;
  if (!hvacState || isClimateOffState(hvacState)) return false;
  const hvacAction = hvacActionOf(stateObj);
  return hvacAction !== 'idle' && hvacAction !== 'off';
}

/** Heading label + icon of a status group. */
export function climateGroupHeading(group: ClimateGroup): { label: string; icon: string } {
  switch (group) {
    case 'heating':
      return { label: localize('climate.heating'), icon: 'mdi:fire' };
    case 'cooling':
      return { label: localize('climate.cooling'), icon: 'mdi:snowflake' };
    case 'idle':
      return { label: localize('climate.idle'), icon: 'mdi:thermostat' };
    case 'off':
      return { label: localize('climate.off'), icon: 'mdi:power-off' };
  }
}

export function buildClimateTile(entityId: string): LovelaceCardConfig {
  return {
    type: 'tile',
    entity: entityId,
    vertical: false,
    features: [{ type: 'climate-hvac-modes' }],
    features_position: 'inline',
    state_content: ['hvac_action', 'current_temperature'],
  };
}

/** Area-grouped tiles for one status section (#467): one subtitle heading per
 *  area in the given order, then a trailing "no area" bucket. Headings link to
 *  the room view unless the area is hidden on the overview (it has none). */
export function buildAreaGroupedClimateCards(
  entities: string[],
  orderedAreas: AreaRegistryEntry[],
  hiddenOnOverview: Set<string>
): LovelaceCardConfig[] {
  const byArea = new Map<string, string[]>();
  const noArea: string[] = [];
  for (const e of entities) {
    const areaId = resolveAreaId(e);
    if (!areaId) {
      noArea.push(e);
      continue;
    }
    const arr = byArea.get(areaId) || [];
    arr.push(e);
    byArea.set(areaId, arr);
  }

  const cards: LovelaceCardConfig[] = [];
  for (const area of orderedAreas) {
    const arr = byArea.get(area.area_id);
    if (!arr || arr.length === 0) continue;
    cards.push({
      type: 'heading',
      heading: area.name,
      heading_style: 'subtitle',
      ...(hiddenOnOverview.has(area.area_id)
        ? {}
        : { tap_action: { action: 'navigate', navigation_path: area.area_id } }),
    });
    cards.push(...arr.map(buildClimateTile));
  }
  if (noArea.length > 0) {
    cards.push({ type: 'heading', heading: localize('climate.no_area'), heading_style: 'subtitle' });
    cards.push(...noArea.map(buildClimateTile));
  }
  return cards;
}

/** Area grouping inputs — only set when group_climate_by_areas is on. */
export interface ClimateAreaGrouping {
  orderedAreas: AreaRegistryEntry[];
  hiddenOnOverview: Set<string>;
}

/**
 * Cards of one status section: the title heading with the count, then the
 * tiles (flat or area-grouped). Empty list for an empty group — the
 * section is then left out (view) or hidden (card).
 */
export function buildClimateGroupCards(
  group: ClimateGroup,
  entities: string[],
  areaGrouping: ClimateAreaGrouping | null
): LovelaceCardConfig[] {
  if (entities.length === 0) return [];
  const { label, icon } = climateGroupHeading(group);
  return [
    {
      type: 'heading',
      heading: `${label} (${entities.length})`,
      heading_style: 'title',
      icon,
    },
    ...(areaGrouping
      ? buildAreaGroupedClimateCards(entities, areaGrouping.orderedAreas, areaGrouping.hiddenOnOverview)
      : entities.map(buildClimateTile)),
  ];
}
