// ====================================================================
// CLIMATE GROUP CARD — Reactive card for one thermostat status group (LitElement)
// ====================================================================
// One card per status group (heating / cooling / idle / off) in the
// climate view (#546). The view used to sort thermostats into its
// sections once at generate() time, so a thermostat that started heating
// stayed under "Idle" until the page was reloaded — generate() does not
// run on state changes. This card regroups on every relevant hass update,
// like the lights and covers group cards.
//
// It renders exactly the cards the view generated before (title heading
// with count, tiles, optional area sub-headings from
// group_climate_by_areas), built by the shared helpers in
// climate-state-utils. Card elements are pooled and only re-ordered when
// the group's membership changes; an empty group hides itself, and the
// section around it with it.
// ====================================================================

import { LitElement, html, css, type PropertyValues } from 'lit';
import type { HomeAssistant } from '../types/homeassistant';
import type { LovelaceCardConfig } from '../types/lovelace';
import type { AreasDisplay } from '../types/strategy';
import { Registry } from '../Registry';
import { trackHassUpdate } from '../utils/debug';
import { getVisibleAreasFromHass } from '../utils/name-utils';
import {
  CLIMATE_GROUPS,
  buildClimateGroupCards,
  getClimateGroup,
  type ClimateAreaGrouping,
  type ClimateGroup,
  type ClimateStateLike,
} from '../utils/climate-state-utils';

interface LovelaceCardElement extends HTMLElement {
  hass?: HomeAssistant;
  setConfig(config: LovelaceCardConfig): void;
}

interface ClimateGroupConfig {
  group_type: ClimateGroup;
  /** Dashboard strategy config — area order for group_by_areas. */
  config?: { areas_display?: AreasDisplay; use_default_area_sort?: boolean };
  group_by_areas?: boolean;
  /** Areas whose thermostats this card leaves out entirely (set by the view
   *  from areas_display.hidden with hide_hidden_areas_in_summaries, #428). */
  hidden_areas?: string[];
}

interface PooledCard {
  element: LovelaceCardElement;
  /** Serialized config last handed to setConfig — skip identical updates. */
  configKey: string;
}

function stateOf(hass: HomeAssistant, entityId: string): ClimateStateLike | undefined {
  return Reflect.get(hass.states as Record<string, unknown>, entityId) as ClimateStateLike | undefined;
}

/** Pool key of a generated card: tiles by entity, headings by their position
 *  among the headings (main heading first, then the area headings). */
function poolKey(config: LovelaceCardConfig, headingIndex: number): string {
  return config.type === 'tile' ? `tile:${String(config.entity)}` : `heading:${headingIndex}`;
}

class Simon42ClimateGroupCard extends LitElement {
  static properties = {
    hass: { attribute: false },
  };

  public hass?: HomeAssistant;
  private _config!: ClimateGroupConfig;

  /** Visible thermostats in registry order — rebuilt on registry changes only. */
  private _cachedClimateIds: string[] | null = null;
  private _areaGrouping: ClimateAreaGrouping | null = null;

  /** Thermostats currently in this card's group, registry order. */
  private _entities: string[] = [];
  private _membershipKey = '';
  private _renderedKey: string | null = null;

  private _pool: Map<string, PooledCard> = new Map();

  static styles = css`
    :host {
      display: block;
    }
    :host([hidden]) {
      display: none;
    }
    .climate-section {
      display: flex;
      flex-direction: column;
      gap: var(--ha-section-grid-row-gap, 8px);
    }
    .climate-section > hui-tile-card {
      display: block;
      height: var(--ha-section-grid-row-height, 56px);
    }
  `;

  setConfig(config: ClimateGroupConfig): void {
    if (!CLIMATE_GROUPS.includes(config.group_type)) {
      throw new Error(`Unknown climate group_type: ${String(config.group_type)}`);
    }
    this._config = config;
    this._cachedClimateIds = null;
    this._renderedKey = null;
  }

  protected willUpdate(changedProps: PropertyValues): void {
    if (!changedProps.has('hass') || !this.hass) return;

    trackHassUpdate('climate-group');
    const hass = this.hass;
    const oldHass = changedProps.get('hass') as HomeAssistant | undefined;

    if (
      !oldHass ||
      oldHass.entities !== hass.entities ||
      oldHass.devices !== hass.devices ||
      oldHass.areas !== hass.areas
    ) {
      this._cachedClimateIds = null;
    }

    if (!this._cachedClimateIds) {
      if (!Registry.initialized) return;
      this._cachedClimateIds = Registry.getVisibleEntityIdsForDomain('climate', this._hiddenAreaSet());
      this._areaGrouping = this._buildAreaGrouping(hass);
      this._renderedKey = null;
      this._updateMembership(hass);
    } else if (this._climateStatesChanged(oldHass, hass)) {
      this._updateMembership(hass);
    }

    this._propagateHass(hass);
  }

  /** hidden_areas as a Set — undefined when the card excludes no area. */
  private _hiddenAreaSet(): Set<string> | undefined {
    const hidden = this._config.hidden_areas;
    return Array.isArray(hidden) && hidden.length > 0 ? new Set(hidden) : undefined;
  }

  /** All areas in the user's order, overview-hidden ones included — their
   *  thermostats are only in the list when hide_hidden_areas_in_summaries is
   *  off, and then they belong under their own (unlinked) heading (#467). */
  private _buildAreaGrouping(hass: HomeAssistant): ClimateAreaGrouping | null {
    if (this._config.group_by_areas !== true) return null;
    const dashboardConfig = this._config.config || {};
    return {
      orderedAreas: getVisibleAreasFromHass(
        hass,
        { ...dashboardConfig.areas_display, hidden: [] },
        dashboardConfig.use_default_area_sort
      ),
      hiddenOnOverview: new Set(dashboardConfig.areas_display?.hidden ?? []),
    };
  }

  /** True when any thermostat's state object changed — HA replaces the state
   *  object of an entity on every change and keeps the others. */
  private _climateStatesChanged(oldHass: HomeAssistant | undefined, hass: HomeAssistant): boolean {
    if (!oldHass || !this._cachedClimateIds) return true;
    for (const id of this._cachedClimateIds) {
      if (stateOf(oldHass, id) !== stateOf(hass, id)) return true;
    }
    return false;
  }

  /** Regroup: which thermostats are in this card's status group right now. */
  private _updateMembership(hass: HomeAssistant): void {
    const groupType = this._config.group_type;
    const entities: string[] = [];
    for (const id of this._cachedClimateIds ?? []) {
      const state = stateOf(hass, id);
      if (state && getClimateGroup(state) === groupType) entities.push(id);
    }
    this._entities = entities;
    this._membershipKey = entities.join(',');
    this._applyHidden(entities.length === 0);
  }

  /**
   * Empty group → hide via HA's contract for self-hiding cards (like the
   * summary tile, #426): toggle `hidden` and tell the hui-card wrapper with
   * `card-visibility-changed`. The section holds only this card, so HA hides
   * the whole section — as the view did when it left empty sections out.
   * The wrapper keeps feeding hass while hidden, so the group comes back by
   * itself with its first thermostat.
   */
  private _applyHidden(hide: boolean): void {
    if (this.hidden === hide) return;
    this.hidden = hide;
    this.dispatchEvent(
      new CustomEvent('card-visibility-changed', { bubbles: true, composed: true, detail: { value: !hide } })
    );
  }

  private _propagateHass(hass: HomeAssistant): void {
    for (const pooled of this._pool.values()) {
      pooled.element.hass = hass;
    }
  }

  /** The cards this group shows right now — the same configs the climate
   *  view generated statically before #546. */
  private _buildCardConfigs(): LovelaceCardConfig[] {
    return buildClimateGroupCards(this._config.group_type, this._entities, this._areaGrouping);
  }

  protected render() {
    return html`<div class="climate-section" id="cards"></div>`;
  }

  protected updated(changedProps: PropertyValues): void {
    super.updated(changedProps);
    if (!this.hass || !this._cachedClimateIds) return;
    if (this._renderedKey === this._membershipKey) return;
    const container = this.shadowRoot?.getElementById('cards');
    if (!container) return;
    this._reconcile(container, this._buildCardConfigs());
    this._renderedKey = this._membershipKey;
  }

  /** Put the pooled card elements into `container` in config order, create
   *  missing ones, update changed heading configs, drop the rest. */
  private _reconcile(container: HTMLElement, configs: LovelaceCardConfig[]): void {
    const active = new Set<string>();
    let headingIndex = 0;
    let prevNode: Node | null = null;
    for (const config of configs) {
      const key = poolKey(config, headingIndex);
      if (config.type !== 'tile') headingIndex++;
      active.add(key);
      const element = this._getOrCreateCard(key, config);
      const nextSibling: Node | null = prevNode ? prevNode.nextSibling : container.firstChild;
      if (element !== nextSibling) container.insertBefore(element, nextSibling);
      prevNode = element;
    }
    let extra = prevNode ? prevNode.nextSibling : container.firstChild;
    while (extra) {
      const next: ChildNode | null = extra.nextSibling;
      container.removeChild(extra);
      extra = next;
    }
    for (const key of [...this._pool.keys()]) {
      if (!active.has(key)) this._pool.delete(key);
    }
  }

  private _getOrCreateCard(key: string, config: LovelaceCardConfig): LovelaceCardElement {
    const configKey = JSON.stringify(config);
    let pooled = this._pool.get(key);
    if (!pooled) {
      const tag = config.type === 'tile' ? 'hui-tile-card' : 'hui-heading-card';
      const element = document.createElement(tag) as LovelaceCardElement;
      element.setConfig(config);
      pooled = { element, configKey };
      this._pool.set(key, pooled);
    } else if (pooled.configKey !== configKey) {
      pooled.element.setConfig(config);
      pooled.configKey = configKey;
    }
    pooled.element.hass = this.hass;
    return pooled.element;
  }

  getCardSize(): number {
    return this._entities.length + 1;
  }
}

customElements.define('simon42-climate-group-card', Simon42ClimateGroupCard);
