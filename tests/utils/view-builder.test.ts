// ============================================================================
// Tests — createOverviewView: opt-in overview_max_columns (#553)
// ============================================================================

import { describe, expect, it } from 'vitest';

import { createOverviewView } from '../../src/utils/view-builder';

describe('createOverviewView max_columns', () => {
  it('keeps max_columns 3 without the key (existing dashboards unchanged)', () => {
    expect(createOverviewView([], [], {}).max_columns).toBe(3);
    expect(createOverviewView([], []).max_columns).toBe(3);
  });

  it('uses overview_max_columns when set', () => {
    expect(createOverviewView([], [], { overview_max_columns: 4 }).max_columns).toBe(4);
    expect(createOverviewView([], [], { overview_max_columns: 1 }).max_columns).toBe(1);
    expect(createOverviewView([], [], { overview_max_columns: 10 }).max_columns).toBe(10);
  });

  it('clamps out-of-range values to 1..10 and rounds fractions', () => {
    expect(createOverviewView([], [], { overview_max_columns: 0 }).max_columns).toBe(1);
    expect(createOverviewView([], [], { overview_max_columns: 25 }).max_columns).toBe(10);
    expect(createOverviewView([], [], { overview_max_columns: 4.6 }).max_columns).toBe(5);
  });

  it('falls back to 3 for non-numeric values (hand-written YAML)', () => {
    const bogus = { overview_max_columns: 'vier' as unknown as number };
    expect(createOverviewView([], [], bogus).max_columns).toBe(3);
  });
});
