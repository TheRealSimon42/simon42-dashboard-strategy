// ============================================================================
// Tests — Cover grouping while moving (#435)
// ============================================================================

import { describe, expect, it } from 'vitest';

import { isCoverRelevantForGroup } from '../../src/utils/cover-state-utils';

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
