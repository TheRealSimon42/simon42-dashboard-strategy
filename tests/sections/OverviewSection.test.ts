// ============================================================================
// Tests — OverviewSection builders
// ============================================================================
// Focus: lock down the auto-hide contract and the shape of the
// custom-cards section. Snapshots capture the assembled grid so a future
// refactor can't change the rendered output without a deliberate
// snapshot update.
// ============================================================================

import { describe, it, expect, beforeEach } from 'vitest';

import { Registry } from '../../src/Registry';
import { createCustomCardsSection, createHouseModeCards, createOverviewSection } from '../../src/sections/OverviewSection';
import { makeHass } from '../fixtures/hass';

beforeEach(() => {
  Registry.resetForTesting();
});

describe('createCustomCardsSection', () => {
  it('returns null when no parsed cards are provided', () => {
    expect(createCustomCardsSection([])).toBeNull();
  });

  it('returns null when every entry lacks parsed_config', () => {
    expect(
      createCustomCardsSection([
        { yaml: 'not parsed' as unknown as string },
        { yaml: 'also not parsed' as unknown as string },
      ])
    ).toBeNull();
  });

  it('renders parsed cards under the default heading', () => {
    const section = createCustomCardsSection([
      { parsed_config: { type: 'markdown', content: 'hello' } as Record<string, unknown> },
    ]);
    expect(section).not.toBeNull();
    expect(section?.type).toBe('grid');
    // Heading first, then the parsed card
    expect(section?.cards?.[0]).toMatchObject({ type: 'heading' });
    expect(section?.cards?.[1]).toMatchObject({ type: 'markdown', content: 'hello' });
  });

  it('honors a custom heading + icon', () => {
    const section = createCustomCardsSection(
      [{ parsed_config: { type: 'markdown' } as Record<string, unknown> }],
      'My Stuff',
      'mdi:star'
    );
    expect(section?.cards?.[0]).toMatchObject({
      type: 'heading',
      heading: 'My Stuff',
      icon: 'mdi:star',
    });
  });

  it('emits a per-card heading when a custom card has a title', () => {
    const section = createCustomCardsSection([
      {
        title: 'Sub-heading',
        parsed_config: { type: 'markdown' } as Record<string, unknown>,
      },
    ]);
    expect(section?.cards).toEqual([
      expect.objectContaining({ type: 'heading' }),       // section heading
      expect.objectContaining({ type: 'heading', heading: 'Sub-heading' }),
      expect.objectContaining({ type: 'markdown' }),
    ]);
  });
});

describe('createOverviewSection', () => {
  it('returns a grid section with the configured pieces', () => {
    const hass = makeHass({});
    Registry.initialize(hass, {});
    const section = createOverviewSection({
      someSensorId: 'sensor.dummy',
      showSearchCard: false,
      config: {},
      hass,
    });
    expect(section?.type).toBe('grid');
    // Existence-of-cards is the contract here; the snapshot pins the rest.
    expect(Array.isArray(section?.cards)).toBe(true);
    expect(section?.cards.length).toBeGreaterThan(0);
  });

  it('matches the snapshot for a default config', () => {
    const hass = makeHass({});
    Registry.initialize(hass, {});
    const section = createOverviewSection({
      someSensorId: 'sensor.dummy',
      showSearchCard: false,
      config: {},
      hass,
    });
    expect(section).toMatchSnapshot();
  });

  it('matches the snapshot when show_clock_card is disabled', () => {
    const hass = makeHass({});
    Registry.initialize(hass, {});
    const section = createOverviewSection({
      someSensorId: 'sensor.dummy',
      showSearchCard: false,
      config: { show_clock_card: false },
      hass,
    });
    expect(section).toMatchSnapshot();
  });

  it('passes hide_unavailable_entities through to summary cards', () => {
    const hass = makeHass({});
    Registry.initialize(hass, {});
    const section = createOverviewSection({
      someSensorId: 'sensor.dummy',
      showSearchCard: false,
      config: { hide_unavailable_entities: true },
      hass,
    });

    const summaryRow = section?.cards?.find((card) => card.type === 'horizontal-stack') as
      | { cards?: Array<Record<string, unknown>> }
      | undefined;

    expect(summaryRow?.cards?.[0]).toMatchObject({
      type: 'custom:simon42-summary-card',
      hide_unavailable_entities: true,
    });
  });

  it('does not fall back to a scene activation timestamp when both favorite state options are disabled', () => {
    const hass = makeHass({ entities: [{ entity_id: 'scene.goodnight', state: '2026-10-05T12:00:00+00:00' }] });
    const config = {
      favorite_entities: ['scene.goodnight'],
      favorites_show_state: false,
      favorites_hide_last_changed: true,
    };
    Registry.initialize(hass, config);
    const section = createOverviewSection({ someSensorId: 'sensor.dummy', showSearchCard: false, config, hass });
    const sceneTile = section?.cards?.find((card) => card.entity === 'scene.goodnight');

    expect(sceneTile).toMatchObject({ type: 'tile', hide_state: true });
    expect(sceneTile).not.toHaveProperty('state_content');
  });

  it('hides the state line of a light favorite when show_state is off and hide_last_changed is on', () => {
    const hass = makeHass({ entities: [{ entity_id: 'light.kitchen', state: 'on' }] });
    const config = {
      favorite_entities: ['light.kitchen'],
      favorites_show_state: false,
      favorites_hide_last_changed: true,
    };
    Registry.initialize(hass, config);
    const section = createOverviewSection({ someSensorId: 'sensor.dummy', showSearchCard: false, config, hass });
    const lightTile = section?.cards?.find((card) => card.entity === 'light.kitchen');

    expect(lightTile).toMatchObject({ type: 'tile', hide_state: true });
    expect(lightTile).not.toHaveProperty('state_content');
  });

  it('treats the scene state as last_changed regardless of show_state', () => {
    const hass = makeHass({
      entities: [
        { entity_id: 'scene.goodnight', state: '2026-10-05T12:00:00+00:00' },
      ],
    });
    for (const showState of [false, true]) {
      const config = {
        favorite_entities: ['scene.goodnight'],
        favorites_show_state: showState,
        favorites_hide_last_changed: false,
      };
      Registry.initialize(hass, config);
      const section = createOverviewSection({ someSensorId: 'sensor.dummy', showSearchCard: false, config, hass });

      expect(section?.cards?.find((card) => card.entity === 'scene.goodnight')).toMatchObject({
        type: 'tile',
        state_content: ['state'],
      });
    }
  });

  it('hides the scene activation time when favorites_hide_last_changed is enabled', () => {
    const hass = makeHass({ entities: [{ entity_id: 'scene.goodnight', state: '2026-10-05T12:00:00+00:00' }] });
    const config = {
      favorite_entities: ['scene.goodnight'],
      favorites_show_state: true,
      favorites_hide_last_changed: true,
    };
    Registry.initialize(hass, config);
    const section = createOverviewSection({ someSensorId: 'sensor.dummy', showSearchCard: false, config, hass });

    expect(section?.cards?.find((card) => card.entity === 'scene.goodnight')).toMatchObject({
      type: 'tile',
      hide_state: true,
    });
  });

  it('passes covers_closed_position to the covers tile only when set (#549)', () => {
    const hass = makeHass({});
    Registry.initialize(hass, {});
    function coversTile(config: Record<string, unknown>): Record<string, unknown> | undefined {
      const section = createOverviewSection({ someSensorId: 'sensor.dummy', showSearchCard: false, config, hass });
      return (section?.cards ?? [])
        .filter((c) => c.type === 'horizontal-stack')
        .flatMap((s) => (s.cards ?? []) as Record<string, unknown>[])
        .find((t) => t.summary_type === 'covers');
    }
    expect(coversTile({})).not.toHaveProperty('closed_position');
    expect(coversTile({ covers_closed_position: 12 })?.closed_position).toBe(12);
  });

  it('passes hidden_areas to the lights/covers/climate tiles only with hide_hidden_areas_in_summaries (#428)', () => {
    const hass = makeHass({});
    Registry.initialize(hass, {});
    function tilesFor(config: Record<string, unknown>): Map<unknown, Record<string, unknown>> {
      const section = createOverviewSection({ someSensorId: 'sensor.dummy', showSearchCard: false, config, hass });
      const tiles = (section?.cards ?? [])
        .filter((c) => c.type === 'horizontal-stack')
        .flatMap((s) => (s.cards ?? []) as Record<string, unknown>[]);
      return new Map(tiles.map((t) => [t.summary_type, t]));
    }
    const base = { areas_display: { hidden: ['abstellkammer'] }, show_climate_summary: true };

    // Default: hidden overview areas keep counting → no key on any tile
    for (const tile of tilesFor(base).values()) {
      expect(tile).not.toHaveProperty('hidden_areas');
    }

    const on = tilesFor({ ...base, hide_hidden_areas_in_summaries: true });
    expect(on.get('lights')?.hidden_areas).toEqual(['abstellkammer']);
    expect(on.get('covers')?.hidden_areas).toEqual(['abstellkammer']);
    expect(on.get('climate')?.hidden_areas).toEqual(['abstellkammer']);
    // Security follows hide_hidden_areas_in_security, batteries never filter by area
    expect(on.get('security')).not.toHaveProperty('hidden_areas');
    expect(on.get('batteries')).not.toHaveProperty('hidden_areas');

    // Option on but nothing hidden → nothing to exclude, key stays away
    for (const tile of tilesFor({ hide_hidden_areas_in_summaries: true, show_climate_summary: true }).values()) {
      expect(tile).not.toHaveProperty('hidden_areas');
    }
  });
});

describe('createHouseModeCards (#414)', () => {
  it('returns no cards when house_mode_entity is not configured (feature off)', () => {
    expect(createHouseModeCards({})).toEqual([]);
  });

  it('builds a full-width inline select-options tile without an own heading', () => {
    const cards = createHouseModeCards({ house_mode_entity: 'input_select.hausmodus' });
    expect(cards).toEqual([
      {
        type: 'tile',
        entity: 'input_select.hausmodus',
        hide_state: true,
        vertical: false,
        features: [{ type: 'select-options' }],
        features_position: 'inline',
        grid_options: { columns: 'full' },
      },
    ]);
  });

  it('renders directly below the clock/alarm block in the overview section', () => {
    const hass = makeHass({});
    Registry.initialize(hass, {});
    const section = createOverviewSection({
      someSensorId: 'sensor.dummy',
      showSearchCard: false,
      config: { house_mode_entity: 'input_select.hausmodus', alarm_entity: 'alarm_control_panel.home' },
      hass,
    });
    const cards = section?.cards ?? [];
    // overview heading first, then clock + alarm, then the house mode tile
    expect(cards[0]).toMatchObject({ type: 'heading', icon: 'mdi:overscan' });
    const alarmIndex = cards.findIndex((c) => c.entity === 'alarm_control_panel.home');
    const houseModeIndex = cards.findIndex((c) => c.entity === 'input_select.hausmodus');
    expect(alarmIndex).toBeGreaterThan(0);
    expect(houseModeIndex).toBe(alarmIndex + 1);
  });

  it('still renders (with overview heading) when clock and alarm are off', () => {
    const hass = makeHass({});
    Registry.initialize(hass, {});
    const section = createOverviewSection({
      someSensorId: 'sensor.dummy',
      showSearchCard: false,
      config: { house_mode_entity: 'input_select.hausmodus', show_clock_card: false },
      hass,
    });
    const cards = section?.cards ?? [];
    expect(cards[0]).toMatchObject({ type: 'heading', icon: 'mdi:overscan' });
    expect(cards[1]).toMatchObject({
      type: 'tile',
      entity: 'input_select.hausmodus',
      hide_state: true,
      features: [{ type: 'select-options' }],
      features_position: 'inline',
    });
  });
});

describe('summary tile user visibility (view_visible_users entry points)', () => {
  function tilesOf(config: Record<string, unknown>) {
    const hass = makeHass({ entities: [{ entity_id: 'sensor.dummy', state: '1' }] });
    Registry.initialize(hass, config);
    const section = createOverviewSection({
      someSensorId: 'sensor.dummy',
      showSearchCard: false,
      config,
      hass,
    });
    const stacks = (section?.cards ?? []).filter((c) => c.type === 'horizontal-stack');
    return {
      section,
      stacks,
      tiles: stacks.flatMap((s) => (s.cards ?? []) as Record<string, unknown>[]),
    };
  }

  it('adds the view rule as a user condition on the matching tile only', () => {
    const { tiles } = tilesOf({ view_visible_users: { climate: ['u1'] }, show_climate_summary: true });
    const climate = tiles.find((t) => t.summary_type === 'climate');
    const lights = tiles.find((t) => t.summary_type === 'lights');
    expect(climate?.visibility).toEqual([{ condition: 'user', users: ['u1'] }]);
    expect(lights).toBeDefined();
    expect(lights?.visibility).toBeUndefined();
  });

  it('keeps the maintenance tile on the shared rule (legacy fallback)', () => {
    const { tiles } = tilesOf({ show_maintenance_summary: true, maintenance_visible_users: ['legacy'] });
    const maintenance = tiles.find((t) => t.summary_type === 'maintenance');
    expect(maintenance?.visibility).toEqual([{ condition: 'user', users: ['legacy'] }]);
  });

  it('hides a stack row only when every tile in it is restricted', () => {
    // default tiles: lights, covers, security, batteries → rows [lights,covers], [security,batteries]
    const { stacks } = tilesOf({ view_visible_users: { lights: ['u1'], covers: ['u2'] } });
    expect(stacks[0]?.visibility).toEqual([{ condition: 'user', users: ['u1', 'u2'] }]);
    expect(stacks[1]?.visibility).toBeUndefined();
  });

  it('applies the union rule to the summaries heading only when all tiles are restricted', () => {
    const partial = tilesOf({ view_visible_users: { lights: ['u1'] } });
    const partialHeading = (partial.section?.cards ?? []).find(
      (c) => c.type === 'heading' && c.heading !== undefined && !('heading_style' in c)
    );
    expect(partialHeading?.visibility).toBeUndefined();

    const full = tilesOf({
      view_visible_users: { lights: ['u1'], covers: ['u1'], security: ['u2'], batteries: [] },
    });
    const fullHeading = (full.section?.cards ?? []).find(
      (c) => c.type === 'heading' && c.heading !== undefined && !('heading_style' in c)
    );
    expect(fullHeading?.visibility).toEqual([{ condition: 'user', users: ['u1', 'u2'] }]);
  });
});

describe('maintenance tile hide-when-ok (#426, opt-in)', () => {
  function overviewOf(config: Record<string, unknown>) {
    const hass = makeHass({ entities: [{ entity_id: 'sensor.dummy', state: '1' }] });
    Registry.initialize(hass, config);
    const section = createOverviewSection({
      someSensorId: 'sensor.dummy',
      showSearchCard: false,
      config,
      hass,
    });
    const cards = section?.cards ?? [];
    const stacks = cards.filter((c) => c.type === 'horizontal-stack');
    return {
      cards,
      stacks,
      stackTiles: stacks.flatMap((s) => (s.cards ?? []) as Record<string, unknown>[]),
      // tiles emitted directly into the section grid (outside any stack row)
      standalone: cards.filter((c) => c.type === 'custom:simon42-summary-card') as Record<string, unknown>[],
    };
  }

  it('leaves the tile untouched by default: no flag, regular stack row', () => {
    const { stacks, stackTiles, standalone } = overviewOf({ show_maintenance_summary: true });
    // lights, covers, security, batteries, maintenance → rows [l,c], [s,b], [m]
    expect(stacks).toHaveLength(3);
    const maintenance = stackTiles.find((t) => t.summary_type === 'maintenance');
    expect(maintenance).toBeDefined();
    expect(maintenance).not.toHaveProperty('hide_when_ok');
    expect(standalone).toHaveLength(0);
  });

  it('has no effect without the maintenance tile', () => {
    const { stackTiles, standalone } = overviewOf({ hide_maintenance_summary_when_ok: true });
    expect(stackTiles.some((t) => t.summary_type === 'maintenance')).toBe(false);
    expect(stackTiles.some((t) => 'hide_when_ok' in t)).toBe(false);
    expect(standalone).toHaveLength(0);
  });

  it('flags only the maintenance tile and lifts it out of a row it would occupy alone (2 columns)', () => {
    const { cards, stacks, stackTiles, standalone } = overviewOf({
      show_maintenance_summary: true,
      hide_maintenance_summary_when_ok: true,
    });
    expect(stacks).toHaveLength(2);
    expect(stackTiles.map((t) => t.summary_type)).toEqual(['lights', 'covers', 'security', 'batteries']);
    expect(stackTiles.some((t) => 'hide_when_ok' in t)).toBe(false);
    expect(standalone).toEqual([
      expect.objectContaining({
        type: 'custom:simon42-summary-card',
        summary_type: 'maintenance',
        hide_when_ok: true,
        grid_options: { columns: 'full' },
      }),
    ]);
    // placed directly after the last stack row, like the row it replaces
    const lastStack = stacks.at(-1);
    const lastStackIndex = lastStack ? cards.indexOf(lastStack) : -1;
    expect(lastStackIndex).toBeGreaterThan(-1);
    expect(cards.at(lastStackIndex + 1)).toMatchObject({ summary_type: 'maintenance' });
  });

  it('keeps the tile in a shared row when it has a neighbour (2 columns, climate on)', () => {
    const { stacks, standalone } = overviewOf({
      show_maintenance_summary: true,
      show_climate_summary: true,
      hide_maintenance_summary_when_ok: true,
    });
    expect(stacks).toHaveLength(3);
    const lastRow = (stacks.at(-1)?.cards ?? []) as Record<string, unknown>[];
    expect(lastRow.map((t) => t.summary_type)).toEqual(['climate', 'maintenance']);
    expect(lastRow.at(1)).toMatchObject({ hide_when_ok: true });
    expect(lastRow.at(0)).not.toHaveProperty('hide_when_ok');
    expect(standalone).toHaveLength(0);
  });

  it('keeps the tile in the single row of the 4-column layout', () => {
    const { stacks, stackTiles, standalone } = overviewOf({
      show_maintenance_summary: true,
      hide_maintenance_summary_when_ok: true,
      summaries_columns: 4,
    });
    expect(stacks).toHaveLength(1);
    expect(stackTiles.map((t) => t.summary_type)).toEqual(['lights', 'covers', 'security', 'batteries', 'maintenance']);
    expect(stackTiles.at(-1)).toMatchObject({ hide_when_ok: true });
    expect(standalone).toHaveLength(0);
  });

  it('lifts the tile out when it is the only summary (4 columns)', () => {
    const { stacks, standalone } = overviewOf({
      show_light_summary: false,
      show_covers_summary: false,
      show_security_summary: false,
      show_battery_summary: false,
      show_maintenance_summary: true,
      hide_maintenance_summary_when_ok: true,
      summaries_columns: 4,
    });
    expect(stacks).toHaveLength(0);
    expect(standalone).toEqual([
      expect.objectContaining({ summary_type: 'maintenance', hide_when_ok: true, grid_options: { columns: 'full' } }),
    ]);
  });

  it('keeps the user-visibility rule on the lifted tile', () => {
    const { standalone } = overviewOf({
      show_maintenance_summary: true,
      hide_maintenance_summary_when_ok: true,
      maintenance_visible_users: ['admin'],
    });
    expect(standalone.at(0)?.visibility).toEqual([{ condition: 'user', users: ['admin'] }]);
  });
});

describe('createOverviewSection clock_size (#520)', () => {
  function clockCard(config: Record<string, unknown>): Record<string, unknown> | undefined {
    const hass = makeHass({});
    Registry.initialize(hass, config);
    const section = createOverviewSection({ someSensorId: 'sensor.dummy', showSearchCard: false, config, hass });
    return section?.cards?.find((card) => card.type === 'clock') as Record<string, unknown> | undefined;
  }

  it('keeps clock_size small without the key (existing dashboards unchanged)', () => {
    expect(clockCard({})).toMatchObject({ type: 'clock', clock_size: 'small' });
    expect(clockCard({ alarm_entity: 'alarm_control_panel.home' })).toMatchObject({ clock_size: 'small' });
  });

  it('uses the configured clock_size, with and without alarm panel', () => {
    expect(clockCard({ clock_size: 'large' })).toMatchObject({ type: 'clock', clock_size: 'large' });
    expect(clockCard({ clock_size: 'medium', alarm_entity: 'alarm_control_panel.home' })).toMatchObject({
      type: 'clock',
      clock_size: 'medium',
    });
  });

  it('falls back to small for values the HA clock card does not know', () => {
    expect(clockCard({ clock_size: 'huge' })).toMatchObject({ clock_size: 'small' });
  });
});

// ----------------------------------------------------------------------------
// Control tiles (#441, generalized from community PR #442): opt-in tiles for
// switch/input_boolean entities in the clock/alarm row. Tap toggles.
// ----------------------------------------------------------------------------
describe('createOverviewSection control_entities (#441)', () => {
  const CONTROL_HASS_ENTITIES = [
    { entity_id: 'alarm_control_panel.home', state: 'disarmed' },
    { entity_id: 'switch.presence_simulation', state: 'off' },
    { entity_id: 'input_boolean.guest_mode', state: 'on' },
    { entity_id: 'lock.front_door', state: 'locked' },
    { entity_id: 'input_select.hausmodus', state: 'Home' },
  ];

  function overviewCards(config: Record<string, unknown>) {
    const hass = makeHass({ entities: CONTROL_HASS_ENTITIES });
    Registry.initialize(hass, config);
    const section = createOverviewSection({ someSensorId: 'sensor.dummy', showSearchCard: false, config, hass });
    return section?.cards ?? [];
  }

  function rowOf(cards: ReturnType<typeof overviewCards>) {
    return cards.filter((card) => card.type === 'clock' || (card.type === 'tile' && !card.features));
  }

  it('puts clock, alarm and one control in one row of three', () => {
    const row = rowOf(
      overviewCards({
        alarm_entity: 'alarm_control_panel.home',
        control_entities: ['switch.presence_simulation'],
      })
    );
    expect(row.map((card) => card.entity ?? card.type)).toEqual([
      'clock',
      'alarm_control_panel.home',
      'switch.presence_simulation',
    ]);
    expect(row.every((card) => card.grid_options?.columns === 4 && card.grid_options.rows === 2)).toBe(true);
    expect(row.filter((card) => card.type === 'tile').every((card) => card.vertical === true)).toBe(true);
    expect(row.at(0)).toMatchObject({ type: 'clock', clock_size: 'small', show_seconds: false });
  });

  it('keeps a medium or large clock and falls back to half width (a third would overflow)', () => {
    for (const size of ['medium', 'large']) {
      const row = rowOf(
        overviewCards({
          clock_size: size,
          alarm_entity: 'alarm_control_panel.home',
          control_entities: ['switch.presence_simulation'],
        })
      );
      expect(row.at(0)).toMatchObject({ type: 'clock', clock_size: size });
      expect(row.every((card) => card.grid_options?.columns === 6 && card.vertical !== true)).toBe(true);
    }
  });

  it.each([
    { label: 'beside the clock', config: {}, order: ['clock', 'switch.presence_simulation'], columns: 6 },
    {
      label: 'beside the alarm without clock',
      config: { show_clock_card: false, alarm_entity: 'alarm_control_panel.home' },
      order: ['alarm_control_panel.home', 'switch.presence_simulation'],
      columns: 6,
    },
    {
      label: 'full width on its own',
      config: { show_clock_card: false },
      order: ['switch.presence_simulation'],
      columns: 'full',
    },
  ])('renders one control $label', ({ config, order, columns }) => {
    const cards = overviewCards({ ...config, control_entities: ['switch.presence_simulation'] });
    // The overview heading appears even when only the control is shown
    expect(cards.at(0)).toMatchObject({ type: 'heading', icon: 'mdi:overscan' });
    const row = rowOf(cards);
    expect(row.map((card) => card.entity ?? card.type)).toEqual(order);
    expect(row.every((card) => card.grid_options?.columns === columns)).toBe(true);
    expect(row.every((card) => card.vertical !== true)).toBe(true);
  });

  it('renders several controls as half-width tiles in the configured order', () => {
    const row = rowOf(
      overviewCards({
        alarm_entity: 'alarm_control_panel.home',
        control_entities: ['input_boolean.guest_mode', 'switch.presence_simulation'],
      })
    );
    expect(row.map((card) => card.entity ?? card.type)).toEqual([
      'clock',
      'alarm_control_panel.home',
      'input_boolean.guest_mode',
      'switch.presence_simulation',
    ]);
    expect(row.every((card) => card.grid_options?.columns === 6 && card.grid_options.rows === undefined)).toBe(true);
  });

  it('toggles on tap and opens the details on hold', () => {
    const control = overviewCards({ control_entities: ['input_boolean.guest_mode'] }).find(
      (card) => card.entity === 'input_boolean.guest_mode'
    );
    expect(control).toMatchObject({
      type: 'tile',
      vertical: false,
      tap_action: { action: 'toggle' },
      hold_action: { action: 'more-info' },
    });
  });

  it('places the controls before the house-mode dropdown', () => {
    const cards = overviewCards({
      house_mode_entity: 'input_select.hausmodus',
      control_entities: ['switch.presence_simulation'],
    });
    const controlIndex = cards.findIndex((card) => card.entity === 'switch.presence_simulation');
    const houseModeIndex = cards.findIndex((card) => card.entity === 'input_select.hausmodus');
    expect(controlIndex).toBeGreaterThan(0);
    expect(houseModeIndex).toBe(controlIndex + 1);
  });

  it('skips other domains and unknown entities (a tap must never toggle a lock)', () => {
    const cards = overviewCards({
      control_entities: [
        'lock.front_door',
        'switch.does_not_exist',
        'switch.presence_simulation',
        'switch.presence_simulation',
      ],
    });
    const entities = cards.filter((card) => card.type === 'tile').map((card) => card.entity);
    expect(entities).toEqual(['switch.presence_simulation']);
  });

  it('leaves the overview unchanged when no usable control remains', () => {
    for (const base of [{}, { alarm_entity: 'alarm_control_panel.home' }, { show_clock_card: false }]) {
      expect(overviewCards({ ...base, control_entities: [] })).toEqual(overviewCards(base));
      expect(overviewCards({ ...base, control_entities: ['lock.front_door'] })).toEqual(overviewCards(base));
    }
  });
});
