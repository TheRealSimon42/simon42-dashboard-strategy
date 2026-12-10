// ====================================================================
// BADGE SELECTION — editor checkboxes for auto-detected room badges
// ====================================================================
// The room view renders ONE badge per sensor type by default (#396), so a
// room with two presence sensors shows one presence badge. The editor
// checkboxes must show exactly that (#534): a checkbox is ticked when the
// runtime renders the badge. Ticking further sensors of a type writes
// badges.hidden / badges.selected so that the runtime renders them too.
// Pure functions — no DOM, no Lit — so they are unit-testable.

import type { HomeAssistant } from '../types/homeassistant';
import type { AreaOptions, GroupOptions, Simon42StrategyConfig } from '../types/strategy';
import { selectBadgeEntitiesOfType, singleBadgeTypeOf } from '../utils/badge-utils';

/** One auto-detected badge candidate as the editor lists it. */
export interface BadgeCandidateInfo {
  entityId: string;
  /** Single-type bucket (one badge by default), undefined = renders on its own (contacts). */
  typeKey: string | undefined;
  /** False when the room view skips the sensor right now (unavailable + hide_unavailable_in_rooms). */
  available: boolean;
}

/** Classify the editor's badge candidates the way the room view does. */
export function describeBadgeCandidates(
  candidates: string[],
  hass: HomeAssistant,
  config: Simon42StrategyConfig
): BadgeCandidateInfo[] {
  const hideUnavailable = config.hide_unavailable_in_rooms !== false;
  return candidates.map(function describe(entityId) {
    const stateObj = Reflect.get(hass.states, entityId) as HomeAssistant['states'][string] | undefined;
    const domain = entityId.split('.')[0];
    const deviceClass = stateObj?.attributes?.device_class as string | undefined;
    const unit = stateObj?.attributes?.unit_of_measurement as string | undefined;
    return {
      entityId,
      typeKey: singleBadgeTypeOf(domain, deviceClass, unit, entityId),
      available: !(hideUnavailable && stateObj?.state === 'unavailable'),
    };
  });
}

/** Groups of candidates that are decided together: one per single type, one per contact. */
function candidateGroups(candidates: BadgeCandidateInfo[]): BadgeCandidateInfo[][] {
  const byType = new Map<string, BadgeCandidateInfo[]>();
  const groups: BadgeCandidateInfo[][] = [];
  for (const candidate of candidates) {
    if (candidate.typeKey === undefined) {
      groups.push([candidate]);
      continue;
    }
    let group = byType.get(candidate.typeKey);
    if (!group) {
      group = [];
      byType.set(candidate.typeKey, group);
      groups.push(group);
    }
    group.push(candidate);
  }
  return groups;
}

/** Candidates the room view renders with these badge options — the editor's ticked checkboxes. */
export function renderedBadgeCandidates(
  candidates: BadgeCandidateInfo[],
  badgeOpts: GroupOptions | undefined
): Set<string> {
  const hidden = new Set<string>(badgeOpts?.hidden ?? []);
  const selected = new Set<string>(badgeOpts?.selected ?? []);
  const rendered = new Set<string>();
  for (const group of candidateGroups(candidates)) {
    // The runtime's "first sensor" is the first one it sees, i.e. the first
    // available one; unavailable sensors are listed after it.
    const ordered = [
      ...group.filter((c) => c.available).map((c) => c.entityId),
      ...group.filter((c) => !c.available).map((c) => c.entityId),
    ];
    for (const entityId of selectBadgeEntitiesOfType(ordered, hidden, selected)) rendered.add(entityId);
  }
  return rendered;
}

/**
 * Tick or untick badge candidates. Only the sensor types of the touched
 * entities are rewritten, every other type keeps its stored options:
 * - deselected sensors go to badges.hidden (curated type, #396)
 * - when every sensor of a type is ticked, they go to badges.selected,
 *   because badges.hidden alone cannot express "all of them" (#534).
 */
export function setBadgeCandidatesSelected(
  badgeOpts: GroupOptions | undefined,
  candidates: BadgeCandidateInfo[],
  entityIds: string[],
  isSelected: boolean
): GroupOptions {
  const desired = renderedBadgeCandidates(candidates, badgeOpts);
  const touched = new Set<string>(entityIds);
  for (const entityId of entityIds) {
    if (isSelected) desired.add(entityId);
    else desired.delete(entityId);
  }

  let hidden = [...(badgeOpts?.hidden ?? [])];
  let selected = [...(badgeOpts?.selected ?? [])];
  for (const group of candidateGroups(candidates)) {
    const ids = group.map((c) => c.entityId);
    if (!ids.some((id) => touched.has(id))) continue;
    const groupIds = new Set<string>(ids);
    hidden = hidden.filter((id) => !groupIds.has(id));
    selected = selected.filter((id) => !groupIds.has(id));
    const deselected = ids.filter((id) => !desired.has(id));
    hidden.push(...deselected);
    if (ids.length > 1 && deselected.length === 0) selected.push(...ids);
  }

  const result: GroupOptions = { ...badgeOpts };
  if (hidden.length > 0) result.hidden = hidden;
  else delete result.hidden;
  if (selected.length > 0) result.selected = selected;
  else delete result.selected;
  return result;
}

/** Store the badge options of one area, pruning empty objects (same cleanup as the other groups_options writers). */
export function setAreaBadgeOptions(
  config: Simon42StrategyConfig,
  areaId: string,
  badgeOpts: GroupOptions
): Simon42StrategyConfig {
  const areasOptions = config.areas_options ?? {};
  const currentAreaOptions = (Reflect.get(areasOptions, areaId) as AreaOptions | undefined) ?? {};
  const newGroupsOptions: Record<string, GroupOptions> = { ...currentAreaOptions.groups_options, badges: badgeOpts };
  if (Object.keys(badgeOpts).length === 0) Reflect.deleteProperty(newGroupsOptions, 'badges');

  const newAreaOptions: AreaOptions = { ...currentAreaOptions, groups_options: newGroupsOptions };
  if (Object.keys(newGroupsOptions).length === 0) delete newAreaOptions.groups_options;

  const newAreasOptions: Record<string, AreaOptions> = { ...areasOptions, [areaId]: newAreaOptions };
  if (Object.keys(newAreaOptions).length === 0) Reflect.deleteProperty(newAreasOptions, areaId);

  const newConfig: Simon42StrategyConfig = { ...config, areas_options: newAreasOptions };
  if (Object.keys(newAreasOptions).length === 0) delete newConfig.areas_options;
  return newConfig;
}
