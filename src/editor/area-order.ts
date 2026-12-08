import type { AreaRegistryEntry } from '../types/registries';

/**
 * Area ids in the order the editor lists them: the configured order first, then
 * every area that is not part of it yet (created after the order was saved),
 * alphabetically. Ids of deleted areas are dropped.
 */
export function resolveAreaOrder(areas: AreaRegistryEntry[], configuredOrder: string[]): string[] {
  const existing = new Set(areas.map((area) => area.area_id));
  const configured = new Set(configuredOrder.filter((id) => existing.has(id)));
  const added = areas
    .filter((area) => !configured.has(area.area_id))
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((area) => area.area_id);
  return [...configured, ...added];
}

/** Moves one area to the position of another; null when there is nothing to move. */
export function moveArea(order: string[], draggedId: string, targetId: string): string[] | null {
  const draggedIndex = order.indexOf(draggedId);
  const targetIndex = order.indexOf(targetId);
  if (draggedIndex === -1 || targetIndex === -1 || draggedIndex === targetIndex) return null;
  const next = [...order];
  next.splice(draggedIndex, 1);
  next.splice(targetIndex, 0, draggedId);
  return next;
}
