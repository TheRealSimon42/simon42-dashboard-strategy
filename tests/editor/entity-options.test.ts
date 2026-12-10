// ============================================================================
// Tests — editor entity picker options: area resolution
// ============================================================================
// The picker resolves an entity's area through its device; a child device
// without area (HA 2026.9+) must resolve to the parent's area so the
// "with area" filter and area grouping keep working.
// ============================================================================

import { beforeEach, describe, it, expect } from 'vitest';

import { getAllEntitiesForSelect, getCalendarEntities, getControlEntities } from '../../src/editor/entity-options';
import { Registry } from '../../src/Registry';
import { makeHass } from '../fixtures/hass';

describe('getAllEntitiesForSelect', () => {
  it('resolves the area of an entity on a child device via the parent device', () => {
    const hass = makeHass({
      areas: [{ area_id: 'kitchen', name: 'Kitchen' }],
      devices: [
        { id: 'cam', area_id: 'kitchen' },
        { id: 'cam_lens2', area_id: null, parent_device_id: 'cam' },
      ],
      entities: [
        { entity_id: 'camera.lens1', device_id: 'cam', attributes: { friendly_name: 'Lens 1' } },
        { entity_id: 'camera.lens2', device_id: 'cam_lens2', attributes: { friendly_name: 'Lens 2' } },
      ],
    });

    const byId = new Map(getAllEntitiesForSelect(hass).map((o) => [o.entity_id, o]));
    expect(byId.get('camera.lens1')?.area_id).toBe('kitchen');
    expect(byId.get('camera.lens2')?.area_id).toBe('kitchen');
    expect(byId.get('camera.lens2')?.device_area_id).toBe('kitchen');
  });
});

describe('getCalendarEntities', () => {
  beforeEach(() => {
    Registry.resetForTesting();
  });

  it('returns calendar state entities with friendly names, sorted by name', () => {
    const hass = makeHass({
      entities: [
        { entity_id: 'calendar.work', attributes: { friendly_name: 'Work' } },
        { entity_id: 'calendar.family', attributes: { friendly_name: 'Family' } },
        { entity_id: 'todo.shopping', attributes: { friendly_name: 'Shopping' } },
      ],
    });

    expect(getCalendarEntities(hass, {})).toEqual([
      { entity_id: 'calendar.family', name: 'Family' },
      { entity_id: 'calendar.work', name: 'Work' },
    ]);
    expect(getCalendarEntities(null, {})).toEqual([]);
  });

  // The editor must offer exactly the calendars the agenda can show (#502):
  // AgendaSection only uses Registry-visible calendars, so a calendar with the
  // no_dboard label, a hidden one or one hidden via areas_options would be a
  // checkbox without any effect.
  it('leaves out calendars the agenda never shows (no_dboard, hidden, areas_options)', () => {
    const hass = makeHass({
      areas: [{ area_id: 'office', name: 'Office' }],
      entities: [
        { entity_id: 'calendar.family', attributes: { friendly_name: 'Family' } },
        { entity_id: 'calendar.holidays', labels: ['no_dboard'], attributes: { friendly_name: 'Holidays' } },
        { entity_id: 'calendar.birthdays', hidden: true, attributes: { friendly_name: 'Birthdays' } },
        { entity_id: 'calendar.office', area_id: 'office', attributes: { friendly_name: 'Office' } },
      ],
    });
    const config = { areas_options: { office: { groups_options: { calendar: { hidden: ['calendar.office'] } } } } };

    expect(getCalendarEntities(hass, config).map((o) => o.entity_id)).toEqual(['calendar.family']);
  });
});

describe('getControlEntities (#441)', () => {
  it('offers only switch and input_boolean entities, without config/diagnostic ones, sorted by name', () => {
    const hass = makeHass({
      entities: [
        { entity_id: 'switch.presence_simulation', attributes: { friendly_name: 'Presence Simulation' } },
        { entity_id: 'input_boolean.guest_mode', attributes: { friendly_name: 'Guest mode' } },
        { entity_id: 'switch.camera_ir', entity_category: 'config', attributes: { friendly_name: 'Camera IR' } },
        { entity_id: 'light.kitchen', attributes: { friendly_name: 'Kitchen' } },
        { entity_id: 'lock.front_door', attributes: { friendly_name: 'Front door' } },
      ],
    });
    expect(getControlEntities(hass)).toEqual([
      { entity_id: 'input_boolean.guest_mode', name: 'Guest mode' },
      { entity_id: 'switch.presence_simulation', name: 'Presence Simulation' },
    ]);
  });

  it('returns no options without Home Assistant data', () => {
    expect(getControlEntities(null)).toEqual([]);
  });
});
