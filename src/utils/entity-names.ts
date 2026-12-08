// ====================================================================
// Entity display names (#540)
// ====================================================================
// Up to HA 2026.10 a name the user gave an entity was its whole
// `friendly_name`. Since 2026.11 HA puts the device name in front
// ("S1PMG3-Flurlicht Flurlicht"). `hass.entities[id].name` cannot tell a
// user-given name from an integration name, so the user name comes from
// the full registry entry (`config/entity_registry/get_entries`, no admin
// required), cached per entity for the session.
//
// Display rules:
//   1. user-given registry name (not empty)  → exactly that name
//   2. otherwise                             → friendly_name (unchanged
//      behaviour: integration names keep their device prefix)
//   3. friendly_name missing                 → hass.formatEntityName(),
//      then the name built from the entity_id
// ====================================================================

import type { HomeAssistant, HassEntity } from '../types/homeassistant';
import { debugLog } from './debug';

interface UserNameEntry {
  /** friendly_name the entry was fetched with — a different one means the entity was renamed */
  friendlyName: string | undefined;
  /** user-given registry name, null when the user gave none (or the lookup failed) */
  userName: string | null;
  /** set when the lookup failed: from this time (ms) on, the next prime asks again */
  retryAt?: number;
}

interface RegistryEntryPayload {
  name?: string | null;
}

const _userNames = new Map<string, UserNameEntry>();
const _pending = new Map<string, Promise<boolean>>();

/** A failed lookup (e.g. a short connection drop while loading) is asked again after this. */
export const FAILED_LOOKUP_RETRY_MS = 60_000;

function stateOf(hass: HomeAssistant, entityId: string): HassEntity | undefined {
  return Reflect.get(hass.states as Record<string, unknown>, entityId) as HassEntity | undefined;
}

function friendlyNameOf(stateObj: HassEntity | undefined): string | undefined {
  const name: unknown = stateObj?.attributes.friendly_name;
  return typeof name === 'string' && name.trim() !== '' ? name : undefined;
}

function nameFromEntityId(entityId: string): string {
  const objectId = entityId.split('.')[1] ?? entityId;
  return objectId.replace(/_/g, ' ');
}

/** Cached entry that still matches the entity's current friendly_name. */
function freshEntry(entityId: string, hass: HomeAssistant): UserNameEntry | undefined {
  const entry = _userNames.get(entityId);
  if (!entry) return undefined;
  return entry.friendlyName === friendlyNameOf(stateOf(hass, entityId)) ? entry : undefined;
}

async function fetchUserNames(hass: HomeAssistant, entityIds: string[]): Promise<boolean> {
  const friendlyNames = new Map(entityIds.map((id) => [id, friendlyNameOf(stateOf(hass, id))]));
  let result: Record<string, RegistryEntryPayload | null> | null = null;
  try {
    result = await hass.callWS<Record<string, RegistryEntryPayload | null>>({
      type: 'config/entity_registry/get_entries',
      entity_ids: entityIds,
    });
  } catch (error: unknown) {
    // Older HA, missing permission, dropped connection: keep the friendly_name.
    // Remember the miss so the next prime calls do not hammer HA; retried after
    // FAILED_LOOKUP_RETRY_MS or as soon as the entity is renamed.
    debugLog('Entity registry lookup failed, keeping friendly_name', error);
    result = null;
  } finally {
    for (const id of entityIds) _pending.delete(id);
  }
  const retryAt = result === null ? Date.now() + FAILED_LOOKUP_RETRY_MS : undefined;
  for (const id of entityIds) {
    const payload = result ? (Reflect.get(result, id) as RegistryEntryPayload | null | undefined) : undefined;
    const name = payload?.name;
    _userNames.set(id, {
      friendlyName: friendlyNames.get(id),
      userName: typeof name === 'string' && name.trim() !== '' ? name : null,
      ...(retryAt === undefined ? {} : { retryAt }),
    });
  }
  return result !== null;
}

/**
 * Loads the user-given names of the given entities in one WebSocket call.
 * Entities already cached (and not renamed since), without a registry entry
 * or already being loaded are skipped; a failed lookup is retried after
 * FAILED_LOOKUP_RETRY_MS. Never rejects.
 *
 * @returns true when new registry data arrived — callers that already
 *          rendered names may want to refresh them.
 */
export async function primeUserEntityNames(hass: HomeAssistant, entityIds: Iterable<string>): Promise<boolean> {
  if (typeof hass.callWS !== 'function') return false;
  const missing: string[] = [];
  const waits: Promise<boolean>[] = [];
  for (const id of new Set(entityIds)) {
    const pending = _pending.get(id);
    if (pending) {
      waits.push(pending);
      continue;
    }
    const cached = freshEntry(id, hass);
    if (cached && (cached.retryAt === undefined || Date.now() < cached.retryAt)) continue;
    // Only registry entities can carry a user-given name
    if (!Reflect.has(hass.entities, id)) continue;
    missing.push(id);
  }
  if (missing.length > 0) {
    const request = fetchUserNames(hass, missing);
    for (const id of missing) _pending.set(id, request);
    waits.push(request);
  }
  if (waits.length === 0) return false;
  const results = await Promise.all(waits);
  return results.some(Boolean);
}

/**
 * Name to show for an entity (rules above). Synchronous — reads the cache
 * filled by primeUserEntityNames(); without it, it falls back to the
 * friendly_name like before #540.
 */
export function getEntityDisplayName(entityId: string, hass: HomeAssistant): string {
  const userName = freshEntry(entityId, hass)?.userName;
  if (userName) return userName;

  const stateObj = stateOf(hass, entityId);
  const friendlyName = friendlyNameOf(stateObj);
  if (friendlyName) return friendlyName;

  if (stateObj && typeof hass.formatEntityName === 'function') {
    const formatted: unknown = hass.formatEntityName(stateObj);
    if (typeof formatted === 'string' && formatted.trim() !== '') return formatted;
  }
  return nameFromEntityId(entityId);
}

/** Clears the module cache between unit tests. */
export function resetEntityNameCacheForTesting(): void {
  _userNames.clear();
  _pending.clear();
}
