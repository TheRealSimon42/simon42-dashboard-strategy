// ============================================================================
// Tests — Editor badge selection (#534)
// ============================================================================
// The badge checkboxes in the area editor show what the room view renders:
// one badge per sensor type by default (#396). Ticking a further sensor of the
// type stores the choice so the room view renders it as well.
// ============================================================================

import { describe, expect, it } from 'vitest';

import {
  describeBadgeCandidates,
  renderedBadgeCandidates,
  setAreaBadgeOptions,
  setBadgeCandidatesSelected,
  type BadgeCandidateInfo,
} from '../../src/editor/badge-selection';
import { selectBadgeEntitiesOfType } from '../../src/utils/badge-utils';
import { makeHass } from '../fixtures/hass';

const P1 = 'binary_sensor.presenz_eg_flur_anwesenheit';
const P2 = 'binary_sensor.presenz_eg_flur_2_anwesenheit';
const DOOR = 'binary_sensor.flur_tuer';

function candidates(): BadgeCandidateInfo[] {
  return [
    { entityId: P1, typeKey: 'occupancy', available: true },
    { entityId: DOOR, typeKey: undefined, available: true },
    { entityId: P2, typeKey: 'occupancy', available: true },
  ];
}

describe('renderedBadgeCandidates', () => {
  it('ticks only the first presence sensor without an editor selection (#396)', () => {
    expect([...renderedBadgeCandidates(candidates(), undefined)].sort()).toEqual([P1, DOOR].sort());
  });

  it('ticks the first AVAILABLE sensor, like the room view', () => {
    const list: BadgeCandidateInfo[] = [
      { entityId: P1, typeKey: 'occupancy', available: false },
      { entityId: P2, typeKey: 'occupancy', available: true },
    ];
    expect([...renderedBadgeCandidates(list, undefined)]).toEqual([P2]);
  });

  it('keeps reading curated configs written by older versions (badges.hidden only)', () => {
    const three: BadgeCandidateInfo[] = [
      ...candidates(),
      { entityId: 'binary_sensor.p3', typeKey: 'occupancy', available: true },
    ];
    expect([...renderedBadgeCandidates(three, { hidden: ['binary_sensor.p3'] })].sort()).toEqual([P1, P2, DOOR].sort());
  });
});

describe('setBadgeCandidatesSelected (#534)', () => {
  it('ticking the second presence sensor makes the room view render both', () => {
    const opts = setBadgeCandidatesSelected(undefined, candidates(), [P2], true);
    expect(opts).toEqual({ selected: [P1, P2] });
    // Same selection logic the room view runs for the presence bucket:
    expect(selectBadgeEntitiesOfType([P1, P2], new Set(opts.hidden), new Set(opts.selected))).toEqual([P1, P2]);
    expect(renderedBadgeCandidates(candidates(), opts).has(P2)).toBe(true);
  });

  it('unticking one of two selected sensors leaves only the other one', () => {
    const opts = setBadgeCandidatesSelected({ selected: [P1, P2] }, candidates(), [P1], false);
    expect(opts).toEqual({ hidden: [P1] });
    expect([...renderedBadgeCandidates(candidates(), opts)].sort()).toEqual([DOOR, P2].sort());
  });

  it('leaves other sensor types untouched', () => {
    const opts = setBadgeCandidatesSelected({ hidden: [DOOR] }, candidates(), [P2], true);
    expect(opts).toEqual({ hidden: [DOOR], selected: [P1, P2] });
  });

  it('toggling a contact keeps the stored presence options as they are', () => {
    const opts = setBadgeCandidatesSelected(undefined, candidates(), [DOOR], false);
    expect(opts).toEqual({ hidden: [DOOR] });
  });

  it('the group checkbox selects and deselects every badge', () => {
    const all = setBadgeCandidatesSelected(undefined, candidates(), [P1, DOOR, P2], true);
    expect([...renderedBadgeCandidates(candidates(), all)].sort()).toEqual([P1, DOOR, P2].sort());
    const none = setBadgeCandidatesSelected(all, candidates(), [P1, DOOR, P2], false);
    expect(none.selected).toBeUndefined();
    expect(renderedBadgeCandidates(candidates(), none).size).toBe(0);
  });

  it('keeps unrelated badge options (additional, names)', () => {
    const opts = setBadgeCandidatesSelected(
      { additional: ['sensor.extra'], names_visible: [P1] },
      candidates(),
      [P2],
      true
    );
    expect(opts).toEqual({ additional: ['sensor.extra'], names_visible: [P1], selected: [P1, P2] });
  });
});

describe('describeBadgeCandidates', () => {
  it('classifies presence sensors into one bucket and honours hide_unavailable_in_rooms', () => {
    const hass = makeHass({
      areas: [{ area_id: 'flur', name: 'Flur' }],
      entities: [
        { entity_id: P1, area_id: 'flur', state: 'unavailable', attributes: { device_class: 'presence' } },
        { entity_id: P2, area_id: 'flur', state: 'on', attributes: { device_class: 'occupancy' } },
      ],
    });
    expect(describeBadgeCandidates([P1, P2], hass, {})).toEqual([
      { entityId: P1, typeKey: 'occupancy', available: false },
      { entityId: P2, typeKey: 'occupancy', available: true },
    ]);
    expect(describeBadgeCandidates([P1], hass, { hide_unavailable_in_rooms: false })[0].available).toBe(true);
  });
});

describe('setAreaBadgeOptions', () => {
  it('prunes empty badge options and empty area objects', () => {
    const config = setAreaBadgeOptions(
      { areas_options: { flur: { groups_options: { badges: { hidden: [P1] } } } } },
      'flur',
      {}
    );
    expect(config).toEqual({});
  });

  it('keeps sibling groups and areas', () => {
    const config = setAreaBadgeOptions(
      {
        areas_options: {
          flur: { groups_options: { lights: { hidden: ['light.a'] } } },
          bad: { display_type: 'picture' },
        },
      },
      'flur',
      { selected: [P1, P2] }
    );
    expect(config.areas_options).toEqual({
      flur: { groups_options: { lights: { hidden: ['light.a'] }, badges: { selected: [P1, P2] } } },
      bad: { display_type: 'picture' },
    });
  });
});
