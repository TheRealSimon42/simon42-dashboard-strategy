// ============================================================================
// Tests — Climate Group Card: live regrouping (#546)
// ============================================================================
// The climate view used to sort thermostats into its sections once, at
// generate() time; HA does not re-run generate() on state changes, so a
// thermostat that started heating stayed under "Idle" until a reload.
// The group card regroups on hass updates instead. These tests feed hass
// updates into cards built from one generated view (no regeneration) and
// check that a thermostat changes its group, an empty group hides itself,
// unrelated state changes leave the grouping alone and pooled tiles are
// reused.
// ============================================================================

import { describe, it, expect, beforeEach, vi } from 'vitest';

import { Registry } from '../../src/Registry';
import { makeHass, type HassFixtureSpec } from '../fixtures/hass';
import { feedHass, makeClimateCard, type ClimateCardClass, type ClimateCardInternals } from '../fixtures/climate-card';
import type { HomeAssistant } from '../../src/types/homeassistant';
import type { LovelaceCardConfig, LovelaceViewConfig } from '../../src/types/lovelace';
import type { Simon42StrategyConfig } from '../../src/types/strategy';

interface ViewStrategyClass {
  generate(config: Record<string, unknown>, hass: unknown): Promise<LovelaceViewConfig>;
}

/** card-visibility-changed events the cards fired: [group_type, value]. */
const visibilityEvents: Array<[string, boolean]> = [];

const definedViews = new Map<string, ViewStrategyClass>();
let ClimateCard: ClimateCardClass | undefined;
vi.stubGlobal(
  'HTMLElement',
  class {
    _config?: { group_type?: string };
    dispatchEvent(event: CustomEvent<{ value: boolean }>): boolean {
      if (event.type === 'card-visibility-changed') {
        visibilityEvents.push([String(this._config?.group_type), event.detail.value]);
      }
      return true;
    }
  }
);
vi.stubGlobal('customElements', {
  define(name: string, cls: unknown) {
    if (name === 'simon42-climate-group-card') ClimateCard = cls as ClimateCardClass;
    else definedViews.set(name, cls as ViewStrategyClass);
  },
  get: vi.fn(),
});
await import('../../src/views/ClimateViewStrategy');
await import('../../src/cards/ClimateGroupCard');

function climateSpec(): HassFixtureSpec {
  return {
    areas: [
      { area_id: 'wohnzimmer', name: 'Wohnzimmer' },
      { area_id: 'bad', name: 'Bad' },
    ],
    entities: [
      { entity_id: 'climate.wohnzimmer', area_id: 'wohnzimmer', state: 'heat', attributes: { hvac_action: 'idle' } },
      { entity_id: 'climate.bad', area_id: 'bad', state: 'heat', attributes: { hvac_action: 'heating' } },
      { entity_id: 'climate.kueche', state: 'off' },
      { entity_id: 'light.flur', area_id: 'wohnzimmer', state: 'off' },
    ],
  };
}

/** Next hass as HA delivers it: a new states object, the changed entity's
 *  state object replaced, registries untouched (same references). */
function withState(
  hass: HomeAssistant,
  entityId: string,
  state: string,
  attributes: Record<string, unknown> = {}
): HomeAssistant {
  const old = Reflect.get(hass.states, entityId) as { attributes: Record<string, unknown> };
  return {
    ...hass,
    states: { ...hass.states, [entityId]: { ...old, state, attributes: { ...old.attributes, ...attributes } } },
  } as HomeAssistant;
}

interface ViewCards {
  byGroup: Map<string, ClimateCardInternals>;
  hass: HomeAssistant;
}

/** Generate the view ONCE and build its group cards from it. */
async function buildView(config: Simon42StrategyConfig = {}): Promise<ViewCards> {
  const strategy = definedViews.get('ll-strategy-simon42-view-climate');
  if (!strategy || !ClimateCard) throw new Error('climate view or card not registered');
  const hass = makeHass(climateSpec());
  const view = await strategy.generate({ config }, hass);
  const byGroup = new Map<string, ClimateCardInternals>();
  for (const section of view.sections ?? []) {
    for (const cardConfig of section.cards ?? []) {
      byGroup.set(String(cardConfig.group_type), makeClimateCard(ClimateCard, cardConfig, hass));
    }
  }
  return { byGroup, hass };
}

function card(view: ViewCards, group: string): ClimateCardInternals {
  const c = view.byGroup.get(group);
  if (!c) throw new Error(`no ${group} card`);
  return c;
}

/** Feed the same hass to every card, as HA does for all cards of a view. */
function update(view: ViewCards, hass: HomeAssistant): void {
  view.hass = hass;
  for (const c of view.byGroup.values()) feedHass(c, hass);
}

function members(view: ViewCards): Record<string, string[] | 'hidden'> {
  const out: Record<string, string[] | 'hidden'> = {};
  for (const [group, c] of view.byGroup) out[group] = c.hidden ? 'hidden' : [...c._entities];
  return out;
}

function sequence(cards: LovelaceCardConfig[]): unknown[] {
  return cards.map(function label(c) {
    return c.type === 'heading' ? `# ${String(c.heading)}` : c.entity;
  });
}

beforeEach(() => {
  Registry.resetForTesting();
  visibilityEvents.length = 0;
});

describe('live regrouping on hass updates (#546)', () => {
  it('moves a thermostat from idle to heating without regenerating the view', async () => {
    const view = await buildView();
    expect(members(view)).toEqual({
      heating: ['climate.bad'],
      cooling: 'hidden',
      idle: ['climate.wohnzimmer'],
      off: ['climate.kueche'],
    });

    update(view, withState(view.hass, 'climate.wohnzimmer', 'heat', { hvac_action: 'heating' }));

    expect(members(view)).toEqual({
      heating: ['climate.wohnzimmer', 'climate.bad'],
      cooling: 'hidden',
      idle: 'hidden',
      off: ['climate.kueche'],
    });
    expect(sequence(card(view, 'heating')._buildCardConfigs())).toEqual([
      '# Heating (2)',
      'climate.wohnzimmer',
      'climate.bad',
    ]);
  });

  it('hides a group that became empty and tells the hui-card wrapper', async () => {
    const view = await buildView();
    visibilityEvents.length = 0;

    update(view, withState(view.hass, 'climate.wohnzimmer', 'heat', { hvac_action: 'heating' }));
    expect(card(view, 'idle').hidden).toBe(true);
    expect(card(view, 'idle')._buildCardConfigs()).toEqual([]);
    expect(visibilityEvents).toEqual([['idle', false]]);

    // …and shows it again with its first thermostat
    update(view, withState(view.hass, 'climate.bad', 'heat', { hvac_action: 'idle' }));
    expect(card(view, 'idle').hidden).toBe(false);
    expect(visibilityEvents).toEqual([
      ['idle', false],
      ['idle', true],
    ]);
    expect(members(view).idle).toEqual(['climate.bad']);
  });

  it('follows hvac mode changes too (heat → off, off → cool)', async () => {
    const view = await buildView();
    update(view, withState(view.hass, 'climate.bad', 'off', { hvac_action: 'off' }));
    update(view, withState(view.hass, 'climate.kueche', 'cool'));
    expect(members(view)).toEqual({
      heating: 'hidden',
      cooling: ['climate.kueche'],
      idle: ['climate.wohnzimmer'],
      off: ['climate.bad'],
    });
  });

  it('regroups inside the area sub-headings with group_climate_by_areas', async () => {
    const view = await buildView({ group_climate_by_areas: true });
    update(view, withState(view.hass, 'climate.wohnzimmer', 'heat', { hvac_action: 'heating' }));
    expect(sequence(card(view, 'heating')._buildCardConfigs())).toEqual([
      '# Heating (2)',
      '# Bad',
      'climate.bad',
      '# Wohnzimmer',
      'climate.wohnzimmer',
    ]);
    expect(card(view, 'idle').hidden).toBe(true);
  });
});

describe('only relevant updates regroup', () => {
  it('leaves the grouping alone when only a non-climate entity changes', async () => {
    const view = await buildView();
    const heating = card(view, 'heating');
    const regroup = vi.spyOn(heating as unknown as { _updateMembership(h: HomeAssistant): void }, '_updateMembership');

    feedHass(heating, withState(view.hass, 'light.flur', 'on'));
    expect(regroup).not.toHaveBeenCalled();

    feedHass(
      heating,
      withState(heating.hass as HomeAssistant, 'climate.wohnzimmer', 'heat', { current_temperature: 21 })
    );
    expect(regroup).toHaveBeenCalledTimes(1);
  });
});

// ============================================================================
// Tile pooling — the card reorders pooled elements in place. Tests have no
// DOM, so a minimal node list stands in for the shadow-root container.
// ============================================================================

class FakeNode {
  parent: FakeContainer | null = null;
  get nextSibling(): FakeNode | null {
    if (!this.parent) return null;
    const i = this.parent.children.indexOf(this);
    return this.parent.children.at(i + 1) ?? null;
  }
}

class FakeCard extends FakeNode {
  config?: LovelaceCardConfig;
  setConfigCalls = 0;
  hass?: HomeAssistant;
  constructor(readonly tag: string) {
    super();
  }
  setConfig(config: LovelaceCardConfig): void {
    this.config = config;
    this.setConfigCalls++;
  }
}

class FakeContainer {
  children: FakeNode[] = [];
  get firstChild(): FakeNode | null {
    return this.children.at(0) ?? null;
  }
  insertBefore(node: FakeNode, ref: FakeNode | null): void {
    if (node.parent) node.parent.removeChild(node);
    const i = ref ? this.children.indexOf(ref) : -1;
    if (i < 0) this.children.push(node);
    else this.children.splice(i, 0, node);
    node.parent = this;
  }
  removeChild(node: FakeNode): void {
    this.children.splice(this.children.indexOf(node), 1);
    node.parent = null;
  }
}

vi.stubGlobal('document', {
  createElement(tag: string) {
    return new FakeCard(tag);
  },
});

interface ReconcileInternals {
  _reconcile(container: FakeContainer, configs: LovelaceCardConfig[]): void;
}

describe('tile pooling', () => {
  it('reuses tiles and only updates the heading when a thermostat joins', async () => {
    const view = await buildView();
    const heating = card(view, 'heating');
    const container = new FakeContainer();
    const reconcile = heating as unknown as ReconcileInternals;

    reconcile._reconcile(container, heating._buildCardConfigs());
    const [heading, badTile] = container.children as FakeCard[];
    expect(container.children.map((c) => (c as FakeCard).config?.entity ?? (c as FakeCard).tag)).toEqual([
      'hui-heading-card',
      'climate.bad',
    ]);

    update(view, withState(view.hass, 'climate.wohnzimmer', 'heat', { hvac_action: 'heating' }));
    reconcile._reconcile(container, heating._buildCardConfigs());

    const after = container.children as FakeCard[];
    expect(after.map((c) => c.config?.entity ?? c.tag)).toEqual([
      'hui-heading-card',
      'climate.wohnzimmer',
      'climate.bad',
    ]);
    expect(after[0]).toBe(heading);
    expect(after[2]).toBe(badTile);
    expect(heading.setConfigCalls).toBe(2);
    expect(heading.config?.heading).toBe('Heating (2)');
    expect(badTile.setConfigCalls).toBe(1);

    // Thermostat leaves again → its tile is removed, the others stay
    update(view, withState(view.hass, 'climate.wohnzimmer', 'heat', { hvac_action: 'idle' }));
    reconcile._reconcile(container, heating._buildCardConfigs());
    expect(container.children).toEqual([heading, badTile]);
  });
});
