// ============================================================================
// Tests — Cover grouping while moving (#435)
// ============================================================================

import { describe, expect, it } from 'vitest';

import { effectiveCoverState, isCoverRelevantForGroup } from '../../src/utils/cover-state-utils';

describe('isCoverRelevantForGroup', () => {
  it('keeps an opening cover visible at the 0% endpoint in partial mode', () => {
    expect(isCoverRelevantForGroup('opening', 0, 'partially_open', true)).toBe(true);
    expect(isCoverRelevantForGroup('opening', 0, 'open', true)).toBe(false);
  });

  it('keeps a closing cover visible at the 100% endpoint in partial mode', () => {
    expect(isCoverRelevantForGroup('closing', 100, 'partially_open', true)).toBe(true);
    expect(isCoverRelevantForGroup('closing', 100, 'closed', true)).toBe(false);
  });

  it('keeps moving covers in the partial group between endpoints', () => {
    expect(isCoverRelevantForGroup('opening', 50, 'partially_open', true)).toBe(true);
    expect(isCoverRelevantForGroup('closing', 50, 'partially_open', true)).toBe(true);
    expect(isCoverRelevantForGroup('opening', 50, 'open', true)).toBe(false);
    expect(isCoverRelevantForGroup('closing', 50, 'closed', true)).toBe(false);
  });

  it('preserves normal open and closed grouping', () => {
    expect(isCoverRelevantForGroup('open', 100, 'open', true)).toBe(true);
    expect(isCoverRelevantForGroup('closed', 0, 'closed', true)).toBe(true);
    expect(isCoverRelevantForGroup('open', 100, 'partially_open', true)).toBe(false);
    expect(isCoverRelevantForGroup('closed', 0, 'partially_open', true)).toBe(false);
  });

  it('keeps the original moving behavior when partial mode is disabled', () => {
    expect(isCoverRelevantForGroup('opening', 0, 'open', false)).toBe(true);
    expect(isCoverRelevantForGroup('closing', 100, 'closed', false)).toBe(true);
    expect(isCoverRelevantForGroup('opening', 50, 'open', false)).toBe(true);
    expect(isCoverRelevantForGroup('closing', 50, 'closed', false)).toBe(true);
  });
});

describe('effectiveCoverState: covers_closed_position (#549)', () => {
  it('reports an open cover at or below the configured position as closed', () => {
    expect(effectiveCoverState('open', 12, 'shutter', 12)).toBe('closed');
    expect(effectiveCoverState('open', 8, 'blind', 12)).toBe('closed');
    // Covers without device_class belong to the main covers group as well
    expect(effectiveCoverState('open', 10, undefined, 12)).toBe('closed');
  });

  it('keeps the HA state above the position, without the option and for 0', () => {
    expect(effectiveCoverState('open', 13, 'shutter', 12)).toBe('open');
    expect(effectiveCoverState('open', 10, 'shutter', undefined)).toBe('open');
    expect(effectiveCoverState('open', 10, 'shutter', 0)).toBe('open');
    expect(effectiveCoverState('closed', 0, 'shutter', undefined)).toBe('closed');
  });

  it('leaves moving covers, covers without position and unknown states alone', () => {
    expect(effectiveCoverState('opening', 5, 'shutter', 12)).toBe('opening');
    expect(effectiveCoverState('closing', 5, 'shutter', 12)).toBe('closing');
    expect(effectiveCoverState('open', undefined, 'curtain', 12)).toBe('open');
    expect(effectiveCoverState('unknown', undefined, 'shutter', 12)).toBe('unknown');
  });

  it('never applies to awnings and windows', () => {
    expect(effectiveCoverState('open', 5, 'awning', 12)).toBe('open');
    expect(effectiveCoverState('open', 5, 'window', 12)).toBe('open');
  });

  it('ignores values outside 1–99', () => {
    expect(effectiveCoverState('open', 50, 'shutter', 100)).toBe('open');
    expect(effectiveCoverState('open', 5, 'shutter', -1)).toBe('open');
    expect(effectiveCoverState('open', 5, 'shutter', '12' as unknown as number)).toBe('open');
  });

  it('moves the cover from the open (or partially open) group to the closed group', () => {
    for (const showPartiallyOpen of [false, true]) {
      const state = effectiveCoverState('open', 10, 'shutter', 12);
      expect(isCoverRelevantForGroup(state, 10, 'closed', showPartiallyOpen)).toBe(true);
      expect(isCoverRelevantForGroup(state, 10, 'open', showPartiallyOpen)).toBe(false);
      expect(isCoverRelevantForGroup(state, 10, 'partially_open', showPartiallyOpen)).toBe(false);
    }
  });
});

describe('isCoverRelevantForGroup: indeterminate state (#439 / #454)', () => {
  it('lists a cover with unknown state under open, in both partial modes', () => {
    expect(isCoverRelevantForGroup('unknown', undefined, 'open', false)).toBe(true);
    expect(isCoverRelevantForGroup('unknown', undefined, 'open', true)).toBe(true);
    expect(isCoverRelevantForGroup('unknown', undefined, 'closed', true)).toBe(false);
    expect(isCoverRelevantForGroup('unknown', undefined, 'partially_open', true)).toBe(false);
  });

  it('never lists an unavailable cover', () => {
    expect(isCoverRelevantForGroup('unavailable', undefined, 'open', false)).toBe(false);
    expect(isCoverRelevantForGroup('unavailable', undefined, 'closed', false)).toBe(false);
  });
});

describe('isCoverRelevantForGroup: combined group (#444)', () => {
  it('lists every operational state in the combined group, whatever the partial mode', () => {
    for (const showPartiallyOpen of [false, true]) {
      expect(isCoverRelevantForGroup('open', 100, 'all', showPartiallyOpen)).toBe(true);
      expect(isCoverRelevantForGroup('open', 50, 'all', showPartiallyOpen)).toBe(true);
      expect(isCoverRelevantForGroup('opening', 0, 'all', showPartiallyOpen)).toBe(true);
      expect(isCoverRelevantForGroup('closing', 100, 'all', showPartiallyOpen)).toBe(true);
      expect(isCoverRelevantForGroup('closed', 0, 'all', showPartiallyOpen)).toBe(true);
      expect(isCoverRelevantForGroup('unknown', undefined, 'all', showPartiallyOpen)).toBe(true);
    }
  });

  it('never lists an unavailable cover in the combined group', () => {
    expect(isCoverRelevantForGroup('unavailable', undefined, 'all', false)).toBe(false);
  });
});
