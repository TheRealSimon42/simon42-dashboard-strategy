// ====================================================================
// COVER STATE GROUPING
// ====================================================================
// Keeps moving covers in one visible group at the 0%/100% transition
// boundaries so their stop control remains reachable.
// ====================================================================

// 'all' is the combined group of group_covers_by_state: false (#444) — one
// list per category, whatever the state.
export type CoverGroupType = 'open' | 'closed' | 'partially_open' | 'all';

// Cover states the grouping can bucket on directly. Anything else that is
// not "unavailable" (chiefly "unknown", from feedback-less covers such as
// Somfy io remotes without position sensors, #439) is indeterminate and
// listed under "open" — the cover stays controllable via open/stop/close.
const KNOWN_COVER_STATES = new Set(['open', 'opening', 'closing', 'closed']);

export function isIndeterminateCoverState(state: string): boolean {
  return state !== 'unavailable' && !KNOWN_COVER_STATES.has(state);
}

export function isCoverRelevantForGroup(
  state: string,
  position: unknown,
  groupType: CoverGroupType,
  showPartiallyOpen: boolean
): boolean {
  if (groupType === 'all') return state !== 'unavailable';

  const hasPosition = typeof position === 'number';
  const isMoving = state === 'opening' || state === 'closing';

  if (groupType === 'partially_open') {
    if (state !== 'open' && !isMoving) return false;
    if (!hasPosition) return false;

    const isBetweenEndpoints = position > 0 && position < 100;
    const isOpeningAtClosedEndpoint = state === 'opening' && position === 0;
    const isClosingAtOpenEndpoint = state === 'closing' && position === 100;
    return isBetweenEndpoints || isOpeningAtClosedEndpoint || isClosingAtOpenEndpoint;
  }

  if (groupType === 'open') {
    if (state !== 'open' && state !== 'opening' && !isIndeterminateCoverState(state)) return false;
    if (!showPartiallyOpen) return true;
    return !hasPosition || position >= 100;
  }

  if (state === 'closed') return true;
  if (state !== 'closing') return false;
  if (showPartiallyOpen && hasPosition && position > 0) return false;
  return true;
}

// Device classes covers_closed_position never applies to: for awnings
// (extended/retracted) and windows (open/shut, also a security matter) a
// "nearly closed" position is still open.
const CLOSED_POSITION_EXEMPT_CLASSES = new Set(['awning', 'window']);

/**
 * The state the cover views and the covers summary bucket a cover on.
 * By default that is HA's own state — "closed" only at position 0. With
 * covers_closed_position (#549, 1–99) an "open" cover whose current_position
 * is at or below that value counts as closed too, e.g. shutters an automation
 * leaves at 88 % down (position 12) for ventilation. Moving covers keep their
 * state, so they stay where the moving-cover rules put them.
 */
export function effectiveCoverState(
  state: string,
  position: unknown,
  deviceClass: unknown,
  closedPosition: unknown
): string {
  if (state !== 'open' || typeof position !== 'number') return state;
  if (typeof closedPosition !== 'number' || closedPosition < 1 || closedPosition > 99) return state;
  if (typeof deviceClass === 'string' && CLOSED_POSITION_EXEMPT_CLASSES.has(deviceClass)) return state;
  return position <= closedPosition ? 'closed' : state;
}
