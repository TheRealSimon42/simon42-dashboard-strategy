// ====================================================================
// GROUP HIERARCHY — nest group entities with their members
// ====================================================================
// Shared by the lights group card (nested_light_groups) and the covers
// group card (nested_cover_groups, #536). Pure logic: the cards own the
// DOM (expandable group blocks), this module only decides which entity is
// shown top-level and which members sit under which group.
// ====================================================================

import type { HassEntity } from '../types/homeassistant';

export interface GroupHierarchyNode {
  entityId: string;
  childIds: string[];
}

export interface GroupHierarchy {
  topLevelIds: string[];
  nodes: Map<string, GroupHierarchyNode>;
}

/**
 * Direct members of a group entity that are part of the candidate set.
 * HA group entities (light/cover group helpers) list their members in the
 * `entity_id` attribute; integration-provided groups such as Zigbee2MQTT
 * groups use `group_entities`. Only members of the group's own domain count.
 */
export function groupMemberIds(
  entityId: string,
  state: HassEntity | undefined,
  candidateSet: Set<string>,
  compare: (a: string, b: string) => number
): string[] {
  const attributes = state?.attributes;
  const members = attributes?.entity_id ?? attributes?.group_entities;
  if (!Array.isArray(members)) return [];

  const domainPrefix = entityId.slice(0, entityId.indexOf('.') + 1);
  const childIds = members.filter(
    (id): id is string =>
      typeof id === 'string' && id.startsWith(domainPrefix) && id !== entityId && candidateSet.has(id)
  );

  return [...new Set(childIds)].sort(compare);
}

function collectDescendants(
  entityId: string,
  rawChildren: Map<string, string[]>,
  descendantCache: Map<string, Set<string>>,
  visiting: Set<string>
): Set<string> {
  const cached = descendantCache.get(entityId);
  if (cached) return cached;
  if (visiting.has(entityId)) return new Set();

  visiting.add(entityId);
  const descendants = new Set<string>();
  for (const childId of rawChildren.get(entityId) || []) {
    descendants.add(childId);
    for (const nestedId of collectDescendants(childId, rawChildren, descendantCache, visiting)) {
      descendants.add(nestedId);
    }
  }
  visiting.delete(entityId);
  descendantCache.set(entityId, descendants);
  return descendants;
}

/**
 * Nest the entities of a list under the groups that contain them. A member
 * that also belongs to a sibling sub-group is only shown under that
 * sub-group (no duplicates); cycles are cut. Members outside the list stay
 * where they are — e.g. a closed member of an open cover group is listed
 * top-level in the closed group card.
 */
export function buildGroupHierarchy(
  entityIds: string[],
  getState: (entityId: string) => HassEntity | undefined,
  compare: (a: string, b: string) => number
): GroupHierarchy {
  const candidateSet = new Set(entityIds);
  const rawChildren = new Map<string, string[]>();
  for (const entityId of entityIds) {
    rawChildren.set(entityId, groupMemberIds(entityId, getState(entityId), candidateSet, compare));
  }

  const descendantCache = new Map<string, Set<string>>();
  const nodes = new Map<string, GroupHierarchyNode>();
  const allNestedChildIds = new Set<string>();
  for (const entityId of entityIds) {
    const directChildIds = rawChildren.get(entityId) || [];
    const prunedChildIds = directChildIds.filter((childId) => {
      return !directChildIds.some((siblingId) => {
        if (siblingId === childId) return false;
        return collectDescendants(siblingId, rawChildren, descendantCache, new Set<string>()).has(childId);
      });
    });
    nodes.set(entityId, { entityId, childIds: prunedChildIds });
    for (const childId of prunedChildIds) {
      allNestedChildIds.add(childId);
    }
  }

  const topLevelIds = entityIds.filter((entityId) => !allNestedChildIds.has(entityId)).sort(compare);

  return { topLevelIds, nodes };
}

/** Flat hierarchy (option off): every entity top-level, no children. */
export function flatGroupHierarchy(entityIds: string[]): GroupHierarchy {
  const nodes = new Map<string, GroupHierarchyNode>();
  for (const entityId of entityIds) {
    nodes.set(entityId, { entityId, childIds: [] });
  }
  return { topLevelIds: [...entityIds], nodes };
}
