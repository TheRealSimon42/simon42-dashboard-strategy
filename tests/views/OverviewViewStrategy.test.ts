// ============================================================================
// Tests — Overview View Strategy: section assembly
// ============================================================================
// Custom cards assigned to a built-in section via target_section must not
// vanish when that section auto-hides because it has no content (#429):
// the section stays as a heading-only anchor and the cards render in place.
// A section switched off by its toggle stays hidden — cards included.
// ============================================================================

import { describe, it, expect, beforeEach, vi } from 'vitest';

import { Registry } from '../../src/Registry';
import { makeHass } from '../fixtures/hass';
import type { Simon42StrategyConfig } from '../../src/types/strategy';
import type { LovelaceSectionConfig } from '../../src/types/lovelace';

// The view strategy module defines a custom element at import time; the
// node test environment has no DOM, so stub the two globals it touches.
vi.stubGlobal('HTMLElement', class {});
vi.stubGlobal('customElements', { define: vi.fn(), get: vi.fn() });
const { Simon42ViewOverviewStrategy } = await import('../../src/views/OverviewViewStrategy');

const SWIPE_CARD = { type: 'custom:todo-swipe-card', entity: 'todo.hidden' };

function hassWithoutTodos() {
  return makeHass({
    areas: [{ area_id: 'kitchen', name: 'Kitchen' }],
    entities: [
      { entity_id: 'light.kitchen', area_id: 'kitchen', state: 'on' },
      // The only todo entity is hidden from the dashboard → todos section is empty
      { entity_id: 'todo.hidden', labels: ['no_dboard'], state: '3' },
    ],
  });
}

async function generateSections(dashboardConfig: Simon42StrategyConfig): Promise<LovelaceSectionConfig[]> {
  const hass = hassWithoutTodos();
  Registry.resetForTesting();
  const view = await Simon42ViewOverviewStrategy.generate({ dashboardConfig }, hass);
  return (view.sections ?? []) as LovelaceSectionConfig[];
}

function findTodosSection(sections: LovelaceSectionConfig[]): LovelaceSectionConfig | undefined {
  return sections.find((s) => s.cards?.some((c) => c.type === SWIPE_CARD.type));
}

beforeEach(() => {
  Registry.resetForTesting();
});

describe('Overview assembly: custom cards on auto-hidden sections (#429)', () => {
  it('keeps an anchor section with heading when the target section is empty', async () => {
    const sections = await generateSections({
      show_todos_section: true,
      custom_cards: [{ target_section: 'todos', parsed_config: SWIPE_CARD }],
    });
    const todos = findTodosSection(sections);
    expect(todos).toBeDefined();
    expect(todos?.cards?.map((c) => c.type)).toEqual(['heading', SWIPE_CARD.type]);
    expect(todos?.cards?.[0]).toMatchObject({ heading_style: 'title', icon: 'mdi:format-list-checks' });
  });

  it('does not attach the cards to the previous section', async () => {
    const sections = await generateSections({
      show_todos_section: true,
      custom_cards: [{ target_section: 'todos', parsed_config: SWIPE_CARD }],
    });
    const todos = findTodosSection(sections);
    // Anchor = heading + the assigned card, nothing from another section
    expect(todos?.cards).toHaveLength(2);
  });

  it('keeps the section hidden when its toggle is off', async () => {
    const sections = await generateSections({
      show_todos_section: false,
      custom_cards: [{ target_section: 'todos', parsed_config: SWIPE_CARD }],
    });
    expect(findTodosSection(sections)).toBeUndefined();
  });

  it('renders no anchor when nothing is assigned', async () => {
    const sections = await generateSections({ show_todos_section: true });
    const anchors = sections.filter((s) => s.cards?.length === 1 && s.cards[0].type === 'heading');
    expect(anchors).toHaveLength(0);
  });
});

describe('Overview assembly: native section strategies with manual cards', () => {
  const strategy = { type: 'device', device_id: 'nas' };
  const nasCard = { type: 'custom:nas-card', nas: 'Lindes NAS' };

  it('renders manual cards and strategy within one parent section', async () => {
    const sections = await generateSections({
      custom_sections: [{ key: 'nas', parsed_config: { cards: [nasCard], strategy } }],
    });
    const stacked = sections.find((s) => s.type === 'custom:simon42-stacked-section');
    expect(stacked?.sections).toEqual([{ type: 'grid', cards: [nasCard] }, { strategy }]);
  });

  it('keeps custom cards assigned to a strategy-only section', async () => {
    const sections = await generateSections({
      custom_sections: [{ key: 'nas', parsed_config: { strategy } }],
      custom_cards: [{ target_section: 'nas', parsed_config: nasCard }],
    });
    const stacked = sections.find((s) => s.type === 'custom:simon42-stacked-section');
    expect(stacked?.sections).toEqual([{ type: 'grid', cards: [nasCard] }, { strategy }]);
  });
});

// ----------------------------------------------------------------------------
// Opt-in sections honour hidden_section_headings (#517)
// ----------------------------------------------------------------------------
// Each opt-in section has content in this fixture, so it renders. With its
// key in hidden_section_headings it keeps its cards but drops the heading
// card; without the option (default) the heading stays first.

const OPT_IN_SECTIONS = [
  { key: 'plants', toggle: 'show_plants_section', icon: 'mdi:flower-tulip', entity: 'plant.ficus' },
  { key: 'agenda', toggle: 'show_agenda_section', icon: 'mdi:calendar', entity: 'calendar.family' },
  { key: 'todos', toggle: 'show_todos_section', icon: 'mdi:format-list-checks', entity: 'todo.shopping' },
  { key: 'persons', toggle: 'show_persons_section', icon: 'mdi:account-group', entity: 'person.anna' },
  { key: 'vacuums', toggle: 'show_vacuums_section', icon: 'mdi:robot-vacuum', entity: 'vacuum.robi' },
  { key: 'maintenance', toggle: 'show_maintenance_section', icon: 'mdi:update', entity: 'update.router' },
] as const;

function hassWithOptInContent() {
  return makeHass({
    areas: [{ area_id: 'kitchen', name: 'Kitchen' }],
    entities: [
      { entity_id: 'light.kitchen', area_id: 'kitchen', state: 'on' },
      { entity_id: 'plant.ficus', state: 'ok' },
      { entity_id: 'calendar.family', state: 'off' },
      { entity_id: 'todo.shopping', state: '2' },
      { entity_id: 'person.anna', state: 'home' },
      { entity_id: 'vacuum.robi', state: 'docked' },
      { entity_id: 'update.router', state: 'on' },
    ],
  });
}

async function generateOptInSections(dashboardConfig: Simon42StrategyConfig): Promise<LovelaceSectionConfig[]> {
  Registry.resetForTesting();
  const view = await Simon42ViewOverviewStrategy.generate({ dashboardConfig }, hassWithOptInContent());
  return (view.sections ?? []) as LovelaceSectionConfig[];
}

function findSectionWithEntity(sections: LovelaceSectionConfig[], entity: string): LovelaceSectionConfig | undefined {
  return sections.find((s) =>
    s.cards?.some(
      (c) => c.entity === entity || (Array.isArray(c.entities) && (c.entities as string[]).includes(entity))
    )
  );
}

describe('Overview assembly: hidden_section_headings for opt-in sections (#517)', () => {
  for (const sec of OPT_IN_SECTIONS) {
    it(`keeps the "${sec.key}" heading by default`, async () => {
      const sections = await generateOptInSections({ [sec.toggle]: true } as Simon42StrategyConfig);
      const section = findSectionWithEntity(sections, sec.entity);
      expect(section).toBeDefined();
      expect(section?.cards?.[0]).toMatchObject({ type: 'heading', icon: sec.icon });
    });

    it(`drops the "${sec.key}" heading when hidden via hidden_section_headings`, async () => {
      const sections = await generateOptInSections({
        [sec.toggle]: true,
        hidden_section_headings: [sec.key],
      } as Simon42StrategyConfig);
      const section = findSectionWithEntity(sections, sec.entity);
      expect(section).toBeDefined();
      expect(section?.cards?.some((c) => c.type === 'heading')).toBe(false);
      expect(section?.cards?.length).toBeGreaterThan(0);
    });
  }

  it('hides only the listed heading, the other opt-in sections keep theirs', async () => {
    const sections = await generateOptInSections({
      show_vacuums_section: true,
      show_persons_section: true,
      hidden_section_headings: ['vacuums'],
    });
    expect(findSectionWithEntity(sections, 'vacuum.robi')?.cards?.some((c) => c.type === 'heading')).toBe(false);
    expect(findSectionWithEntity(sections, 'person.anna')?.cards?.[0]).toMatchObject({ type: 'heading' });
  });

  it('drops the heading of an anchor section too (custom cards on an empty todos section)', async () => {
    const hass = hassWithoutTodos();
    Registry.resetForTesting();
    const view = await Simon42ViewOverviewStrategy.generate(
      {
        dashboardConfig: {
          show_todos_section: true,
          hidden_section_headings: ['todos'],
          custom_cards: [{ target_section: 'todos', parsed_config: SWIPE_CARD }],
        },
      },
      hass
    );
    const todos = findTodosSection((view.sections ?? []) as LovelaceSectionConfig[]);
    expect(todos?.cards?.map((c) => c.type)).toEqual([SWIPE_CARD.type]);
  });
});

// custom_cards[].position (#514): 'top' places an assigned card at the start
// of a built-in section — for the overview section directly before the
// summaries block. No position (or 'bottom') keeps today's append behavior.
describe('Overview assembly: custom_cards position (#514)', () => {
  const STATUS_CARD = { type: 'custom:status-card', id: 'status' };
  const OTHER_CARD = { type: 'custom:other-card', id: 'other' };

  function overviewTypes(sections: LovelaceSectionConfig[]): string[] {
    const overview = sections.find((s) => s.cards?.some((c) => c.type === 'clock'));
    return (overview?.cards ?? []).map((c) => String(c.type === 'heading' ? `heading:${String(c.heading)}` : c.type));
  }

  it('puts a top card of the overview section before the summaries', async () => {
    const types = overviewTypes(
      await generateSections({
        custom_cards: [{ target_section: 'overview', position: 'top', parsed_config: STATUS_CARD }],
      })
    );
    const cardIndex = types.indexOf(STATUS_CARD.type);
    const summariesIndex = types.findIndex((t) => t.startsWith('heading:') && t !== types[0]);
    expect(cardIndex).toBeGreaterThan(types.indexOf('clock'));
    expect(summariesIndex).toBeGreaterThan(-1);
    expect(cardIndex).toBeLessThan(summariesIndex);
  });

  it('keeps the card after the summaries without position (unchanged default)', async () => {
    const types = overviewTypes(
      await generateSections({
        custom_cards: [{ target_section: 'overview', parsed_config: STATUS_CARD }],
      })
    );
    expect(types.at(-1)).toBe(STATUS_CARD.type);
  });

  it('treats position bottom like no position', async () => {
    const withBottom = await generateSections({
      custom_cards: [{ target_section: 'overview', position: 'bottom', parsed_config: STATUS_CARD }],
    });
    Registry.resetForTesting();
    const without = await generateSections({
      custom_cards: [{ target_section: 'overview', parsed_config: STATUS_CARD }],
    });
    expect(withBottom).toEqual(without);
  });

  it('mixes top and bottom cards in one section', async () => {
    const types = overviewTypes(
      await generateSections({
        custom_cards: [
          { target_section: 'overview', parsed_config: OTHER_CARD },
          { target_section: 'overview', position: 'top', parsed_config: STATUS_CARD },
        ],
      })
    );
    expect(types.indexOf(STATUS_CARD.type)).toBeLessThan(types.indexOf(OTHER_CARD.type));
    expect(types.at(-1)).toBe(OTHER_CARD.type);
  });

  it('keeps a top card when the overview section has nothing else to show', async () => {
    const sections = await generateSections({
      show_clock_card: false,
      show_light_summary: false,
      show_covers_summary: false,
      show_security_summary: false,
      show_battery_summary: false,
      custom_cards: [{ target_section: 'overview', position: 'top', parsed_config: STATUS_CARD }],
    });
    const overview = sections.find((s) => s.cards?.some((c) => c.type === STATUS_CARD.type));
    expect(overview?.cards?.map((c) => c.type)).toEqual(['heading', STATUS_CARD.type]);
  });

  it('places a top card of another built-in section right below its heading', async () => {
    const sections = await generateSections({
      show_todos_section: true,
      custom_cards: [
        { target_section: 'todos', parsed_config: OTHER_CARD },
        { target_section: 'todos', position: 'top', parsed_config: SWIPE_CARD },
      ],
    });
    const todos = findTodosSection(sections);
    expect(todos?.cards?.map((c) => c.type)).toEqual(['heading', SWIPE_CARD.type, OTHER_CARD.type]);
  });
});

describe('Overview unavailable-entities badge', () => {
  it('uses a text badge instead of attaching the count to a numeric sensor', async () => {
    const hass = makeHass({
      entities: [
        { entity_id: 'sensor.power', state: '1200' },
        { entity_id: 'sensor.temperature', state: '21.5' },
        { entity_id: 'switch.offline', state: 'unavailable' },
      ],
    });
    hass.config.version = '2026.5.0';
    const view = await Simon42ViewOverviewStrategy.generate(
      { dashboardConfig: { show_unavailable_alert_badge: true } },
      hass
    );

    expect(view.badges).toEqual([
      {
        type: 'shortcut',
        text: '1',
        icon: 'mdi:alert-circle-outline',
        color: 'red',
        tap_action: {
          action: 'navigate',
          navigation_path: 'maintenance',
        },
      },
    ]);
  });

  it('uses the maintenance view count for device groups and configured ignores', async () => {
    const hass = makeHass({
      devices: [
        { id: 'device_all_unavailable', name: 'Offline device' },
        { id: 'device_partially_available', name: 'Online device' },
        { id: 'device_ignored', name: 'Ignored device' },
      ],
      entities: [
        { entity_id: 'sensor.offline_a', device_id: 'device_all_unavailable', state: 'unavailable' },
        { entity_id: 'sensor.offline_b', device_id: 'device_all_unavailable', state: 'unavailable' },
        { entity_id: 'sensor.partial_a', device_id: 'device_partially_available', state: 'unavailable' },
        { entity_id: 'sensor.partial_b', device_id: 'device_partially_available', state: 'on' },
        { entity_id: 'sensor.ignored', device_id: 'device_ignored', state: 'unavailable' },
        { entity_id: 'sensor.diagnostic', state: 'unavailable', entity_category: 'diagnostic' },
        { entity_id: 'sensor.orphan', state: 'unavailable' },
      ],
    });
    hass.config.version = '2026.5.0';
    const view = await Simon42ViewOverviewStrategy.generate(
      {
        dashboardConfig: {
          show_unavailable_alert_badge: true,
          maintenance_ignored_devices: ['device_ignored'],
        },
      },
      hass
    );

    expect(view.badges).toEqual([
      {
        type: 'shortcut',
        text: '2',
        icon: 'mdi:alert-circle-outline',
        color: 'red',
        tap_action: {
          action: 'navigate',
          navigation_path: 'maintenance',
        },
      },
    ]);
  });

  it.each(['2026.4.4', '2025.12.0', '2024.8.0'])(
    'uses an entity-independent compatible badge for HA version %s',
    async (version) => {
      const hass = makeHass({
        entities: [{ entity_id: 'sensor.offline', state: 'unavailable', attributes: { unit_of_measurement: 'W' } }],
      });
      hass.config.version = version;
      const view = await Simon42ViewOverviewStrategy.generate(
        {
          dashboardConfig: {
            show_unavailable_alert_badge: true,
            view_visible_users: { maintenance: ['user-a'] },
          },
        },
        hass
      );

      expect(view.badges).toEqual([
        {
          type: 'custom:simon42-unavailable-alert-badge',
          count: 1,
          label: expect.any(String),
          visibility: [{ condition: 'user', users: ['user-a'] }],
        },
      ]);
    }
  );

  it('honours the legacy maintenance visibility rule', async () => {
    const hass = makeHass({ entities: [{ entity_id: 'switch.offline', state: 'unavailable' }] });
    hass.config.version = '2026.5.0';
    const view = await Simon42ViewOverviewStrategy.generate(
      { dashboardConfig: { show_unavailable_alert_badge: true, maintenance_visible_users: ['user-a'] } },
      hass
    );
    expect(view.badges?.[0]).toMatchObject({ type: 'shortcut' });
    expect(view.badges?.[0]?.visibility).toEqual([{ condition: 'user', users: ['user-a'] }]);
  });

  it('applies the empty user list when maintenance is hidden for everyone', async () => {
    const hass = makeHass({ entities: [{ entity_id: 'switch.offline', state: 'unavailable' }] });
    hass.config.version = '2026.5.0';
    const view = await Simon42ViewOverviewStrategy.generate(
      { dashboardConfig: { show_unavailable_alert_badge: true, view_visible_users: { maintenance: [] } } },
      hass
    );
    expect(view.badges?.[0]).toMatchObject({
      type: 'shortcut',
      tap_action: { action: 'navigate', navigation_path: 'maintenance' },
    });
    expect(view.badges?.[0]?.visibility).toEqual([{ condition: 'user', users: [] }]);
  });

  it.each(['2024.7.4', ''])('omits unsupported badges for HA version %s', async (version) => {
    const hass = makeHass({ entities: [{ entity_id: 'sensor.offline', state: 'unavailable' }] });
    hass.config.version = version;
    const view = await Simon42ViewOverviewStrategy.generate(
      { dashboardConfig: { show_unavailable_alert_badge: true } }, hass
    );
    expect(view.badges).toBeUndefined();
  });

  it('hides the badge when unavailable entities belong only to partially available devices', async () => {
    const hass = makeHass({
      devices: [{ id: 'device_online', name: 'Partially online device' }],
      entities: [
        ...Array.from({ length: 13 }, function unavailableEntity(_, index) {
          return {
            entity_id: `sensor.unavailable_${index}`,
            device_id: 'device_online',
            state: 'unavailable',
          };
        }),
        { entity_id: 'sensor.available', device_id: 'device_online', state: 'on' },
      ],
    });
    hass.config.version = '2026.5.0';
    const view = await Simon42ViewOverviewStrategy.generate(
      { dashboardConfig: { show_unavailable_alert_badge: true } },
      hass
    );

    expect(view.badges).toBeUndefined();
  });
});
