// ====================================================================
// COVERS GROUP CARD — Reactive card for open/closed cover groups (LitElement)
// ====================================================================

import { LitElement, html, css, nothing, type PropertyValues } from 'lit';
import type { HomeAssistant, HassEntity } from '../types/homeassistant';
import type { AreaRegistryEntry } from '../types/registries';
import { Registry } from '../Registry';
import { trackHassUpdate } from '../utils/debug';
import { localize } from '../utils/localize';
import { isEntityCurrentlyAvailable } from '../utils/availability-utils';
import { getVisibleAreasFromHass } from '../utils/name-utils';
import type { AreasDisplay } from '../types/strategy';
import { effectiveCoverState, isCoverRelevantForGroup } from '../utils/cover-state-utils';
import { getEntityDisplayName, primeUserEntityNames } from '../utils/entity-names';
import { buildGroupHierarchy, flatGroupHierarchy, type GroupHierarchy } from '../utils/group-hierarchy';

interface LovelaceCardElement extends HTMLElement {
  hass?: HomeAssistant;
  setConfig(config: Record<string, unknown>): void;
}

declare global {
  interface Window {
    customCards?: Array<{ type: string; name: string; description: string }>;
  }
}

interface CoversGroupConfig {
  config?: any;
  group_type: 'open' | 'closed' | 'partially_open' | 'all';
  show_partially_open?: boolean;
  device_classes?: string[];
  heading_open?: string;
  heading_closed?: string;
  heading_partial?: string;
  /** Heading of the combined group (group_type 'all', #444) */
  heading_all?: string;
  batch_open_text?: string;
  batch_close_text?: string;
  icon_open?: string;
  icon_closed?: string;
  icon_partial?: string;
  icon_all?: string;
  group_by_floors?: boolean;
  group_by_areas?: boolean;
  /** covers_closed_position (#549): open covers at or below this position
   *  count as closed. Unset = HA's own state decides. */
  closed_position?: number;
  /** Areas whose covers this card leaves out entirely (set by the covers view
   *  from areas_display.hidden with hide_hidden_areas_in_summaries, #428).
   *  Unset = every visible cover, whatever its area. */
  hidden_areas?: string[];
  /** Show cover groups as expandable blocks with their members nested
   *  inside instead of group and members side by side (#536, same mechanics
   *  as nested_light_groups). */
  nested_groups?: boolean;
}

/** DOM parts of one expandable group block (nested_groups). */
interface NestedGroupBlock {
  root: HTMLElement;
  cardSlot: HTMLElement;
  toggle: HTMLElement;
  children: HTMLElement;
}

interface CoversAreaGroup {
  areaId: string | null; // null = "no area" bucket
  areaName: string;
  /** Room view the area heading links to — null for the "no area" bucket and
   *  for areas hidden on the overview, which have no room view. */
  roomPath: string | null;
  covers: string[];
}

interface CoversFloorGroup {
  floorId: string | null;
  floorName: string;
  floorIcon: string;
  covers: string[];
  areas: CoversAreaGroup[]; // populated only when group_by_areas is on
}

// Pre-compiled RegExps for cover type name stripping
const COVER_TERMS = [
  'Rollo',
  'Rollladen',
  'Jalousie',
  'Vorhang',
  'Gardine',
  'Rolladen',
  'Beschattung',
  'Raffstore',
  'Fenster',
  'Cover',
  'Blind',
  'Curtain',
  'Shade',
  'Shutter',
  'Window',
  'Markise',
  'Awning',
];
const COVER_TERM_REGEXPS = COVER_TERMS.map((term) => new RegExp(`^${term}\\s+|\\s+${term}$`, 'gi'));

const DEFAULT_DEVICE_CLASSES = ['awning', 'blind', 'curtain', 'shade', 'shutter', 'window'];

class Simon42CoversGroupCard extends LitElement {
  static properties = {
    hass: { attribute: false },
  };

  public hass?: HomeAssistant;
  private _config!: CoversGroupConfig;
  private _deviceClasses!: string[];
  private _cachedFilteredIds: Set<string> | null = null;
  private _cachedAreaForEntity: Map<string, string | null> | null = null;
  private _lastCoversList = '';

  // Reusable card pool
  private _tileCards: Map<string, any> = new Map();
  private _headingCard: any = null;
  private _floorHeadingCards: Map<string, LovelaceCardElement> = new Map();
  private _areaHeadingCards: Map<string, LovelaceCardElement> = new Map();
  // nested_groups: expandable group blocks (keyed by the group's entity_id)
  private _groupContainers: Map<string, NestedGroupBlock> = new Map();
  private _groupExpansion: Map<string, boolean> = new Map();

  static styles = css`
    :host {
      display: block;
    }
    :host([hidden]) {
      display: none;
    }
    .covers-section {
      display: flex;
      flex-direction: column;
      gap: 8px;
      width: 100%;
    }
    .cover-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
      gap: 8px;
    }
    .floor-section {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .area-section {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    /* nested_groups — same look as the nested light groups */
    .group-block {
      grid-column: 1 / -1;
      display: flex;
      flex-direction: column;
      gap: 8px;
      padding: 12px;
      border: 1px solid var(--divider-color);
      border-radius: 16px;
      background: color-mix(in srgb, var(--card-background-color) 92%, var(--primary-color) 8%);
    }
    .group-header {
      display: grid;
      grid-template-columns: auto 1fr;
      gap: 8px;
      align-items: start;
    }
    .group-toggle {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 36px;
      height: 36px;
      margin-top: 6px;
      border: none;
      border-radius: 999px;
      background: var(--secondary-background-color);
      color: var(--primary-text-color);
      cursor: pointer;
      transition: transform 0.2s ease;
    }
    .group-toggle:hover {
      background: color-mix(in srgb, var(--secondary-background-color) 75%, var(--primary-color) 25%);
    }
    .group-toggle ha-icon {
      --mdc-icon-size: 18px;
      transition: transform 0.2s ease;
    }
    .group-toggle[aria-expanded='true'] ha-icon {
      transform: rotate(90deg);
    }
    .group-children {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
      gap: 8px;
      padding-left: 44px;
    }
    .group-children[hidden] {
      display: none;
    }
  `;

  setConfig(config: CoversGroupConfig): void {
    this._config = config;
    this._deviceClasses = config.device_classes || DEFAULT_DEVICE_CLASSES;
  }

  protected willUpdate(changedProps: PropertyValues): void {
    if (!changedProps.has('hass') || !this.hass) return;

    trackHassUpdate('covers-group');
    const oldHass = changedProps.get('hass') as HomeAssistant | undefined;

    if (!oldHass || oldHass.entities !== this.hass.entities) {
      this._cachedFilteredIds = null;
      this._cachedAreaForEntity = null;
    }

    // Build cache if needed
    if (!this._cachedFilteredIds) {
      if (!Registry.initialized) return;
      this._cachedFilteredIds = new Set(this._getFilteredCoverEntities(this.hass));
      this._primeDisplayNames(this._cachedFilteredIds);
    }

    // Always propagate hass to child cards
    this._propagateHass(this.hass);
  }

  private _propagateHass(hass: HomeAssistant): void {
    if (this._headingCard) this._headingCard.hass = hass;
    for (const card of this._tileCards.values()) {
      card.hass = hass;
    }
  }

  private _getFilteredCoverEntities(hass: HomeAssistant): string[] {
    return Registry.getVisibleEntityIdsForDomain('cover', this._hiddenAreaSet()).filter((id) => {
      const state = hass.states[id];
      if (!state) return false;
      const deviceClass = (state.attributes as any)?.device_class as string | undefined;
      // Covers without device_class only match the main group (multiple classes), not specialized groups like awnings/windows
      if (!deviceClass) return this._deviceClasses.length > 1;
      return this._deviceClasses.includes(deviceClass);
    });
  }

  /** hidden_areas as a Set — undefined when the card excludes no area. Built once per filtered-list rebuild. */
  private _hiddenAreaSet(): Set<string> | undefined {
    const hidden = this._config.hidden_areas;
    return Array.isArray(hidden) && hidden.length > 0 ? new Set(hidden) : undefined;
  }

  private _getRelevantCovers(): string[] {
    if (!this.hass || !this._cachedFilteredIds) return [];
    const groupType = this._config.group_type;
    const showPartiallyOpen = this._config.show_partially_open === true;

    const relevant: string[] = [];
    for (const id of this._cachedFilteredIds) {
      if (!isEntityCurrentlyAvailable(this.hass, id, this._config.config)) continue;
      const state = this.hass.states[id];
      if (!state) continue;

      const position = (state.attributes as any)?.current_position;
      const bucketState = effectiveCoverState(
        state.state,
        position,
        state.attributes.device_class,
        this._config.closed_position
      );
      if (isCoverRelevantForGroup(bucketState, position, groupType, showPartiallyOpen)) relevant.push(id);
    }

    relevant.sort((a, b) => this._compareByLastChanged(a, b));

    return relevant;
  }

  /** Reflect.get keeps the dynamic state lookup off the object-injection radar. */
  private _stateOf(entityId: string): HassEntity | undefined {
    if (!this.hass) return undefined;
    return Reflect.get(this.hass.states, entityId) as HassEntity | undefined;
  }

  /** Most recently changed first — the order of every cover list. */
  private _compareByLastChanged(a: string, b: string): number {
    const stateA = this._stateOf(a);
    const stateB = this._stateOf(b);
    if (!stateA || !stateB) return 0;
    return new Date(stateB.last_changed).getTime() - new Date(stateA.last_changed).getTime();
  }

  /** Groups with their members nested (nested_groups) or the flat list. */
  private _buildHierarchy(coverIds: string[]): GroupHierarchy {
    if (this._config.nested_groups !== true) return flatGroupHierarchy(coverIds);
    return buildGroupHierarchy(
      coverIds,
      (entityId) => this._stateOf(entityId),
      (a, b) => this._compareByLastChanged(a, b)
    );
  }

  private _getAreaForEntity(entityId: string): string | null {
    if (!this._cachedAreaForEntity) this._cachedAreaForEntity = new Map();
    if (this._cachedAreaForEntity.has(entityId)) {
      return this._cachedAreaForEntity.get(entityId) ?? null;
    }
    const areaId = Registry.getAreaIdForEntity(entityId);
    this._cachedAreaForEntity.set(entityId, areaId);
    return areaId;
  }

  private _groupByFloors(covers: string[]): CoversFloorGroup[] {
    if (!this.hass) return [];

    const areas: AreaRegistryEntry[] = Object.values(this.hass.areas);
    const areaFloorMap = new Map<string, string | null>();
    for (const area of areas) {
      areaFloorMap.set(area.area_id, area.floor_id ?? null);
    }

    const floorMap = new Map<string | null, string[]>();
    for (const id of covers) {
      const areaId = this._getAreaForEntity(id);
      const floorId = areaId ? (areaFloorMap.get(areaId) ?? null) : null;
      if (!floorMap.has(floorId)) floorMap.set(floorId, []);
      floorMap.get(floorId)?.push(id);
    }

    // HA's floor registry order preserves the user-defined "Reorder areas and floors" sequence
    const floors = this.hass.floors;
    const floorOrder = Object.keys(floors);
    const sortedKeys: (string | null)[] = [
      ...floorOrder.filter((id) => floorMap.has(id)),
      ...(floorMap.has(null) ? [null] : []),
    ];

    return sortedKeys.map((floorId) => {
      const floor = floorId ? floors[floorId] : null;
      return {
        floorId,
        floorName: floor?.name || localize('lights.floor_other'),
        floorIcon: floor?.icon || 'mdi:home-outline',
        covers: floorMap.get(floorId) ?? [],
        areas: [],
      };
    });
  }

  /**
   * Bucket a set of covers by area in the user's area order (areas_display +
   * use_default_area_sort) — same source the security view and the batteries
   * view use. Entities without an area land in a trailing "no area" bucket (#406).
   *
   * Areas hidden on the overview are bucketed like any other area (#428):
   * hiding an area card must not make its covers vanish from the grouped view
   * while the flat view and the summary count still list them — the same rule
   * the security view applies (#410). Their heading just doesn't link to the
   * non-existent room view. With hide_hidden_areas_in_summaries those covers
   * never reach this method (filtered from the source list via hidden_areas).
   */
  private _groupByAreas(covers: string[]): CoversAreaGroup[] {
    if (!this.hass) return [];
    const dashboardConfig = (this._config.config || {}) as {
      areas_display?: AreasDisplay;
      use_default_area_sort?: boolean;
    };
    const hiddenOnOverview = new Set(dashboardConfig.areas_display?.hidden ?? []);
    const orderedAreas = getVisibleAreasFromHass(
      this.hass,
      { ...dashboardConfig.areas_display, hidden: [] },
      dashboardConfig.use_default_area_sort
    );

    const byArea = new Map<string, string[]>();
    const noArea: string[] = [];
    for (const id of covers) {
      const areaId = this._getAreaForEntity(id);
      if (!areaId) {
        noArea.push(id);
        continue;
      }
      const arr = byArea.get(areaId) || [];
      arr.push(id);
      byArea.set(areaId, arr);
    }

    const groups: CoversAreaGroup[] = [];
    for (const area of orderedAreas) {
      const arr = byArea.get(area.area_id);
      if (!arr || arr.length === 0) continue;
      groups.push({
        areaId: area.area_id,
        areaName: area.name,
        roomPath: hiddenOnOverview.has(area.area_id) ? null : area.area_id,
        covers: arr,
      });
    }
    if (noArea.length > 0) {
      groups.push({ areaId: null, areaName: localize('covers.no_area'), roomPath: null, covers: noArea });
    }
    return groups;
  }

  private _getFloorDomKey(floorId: string | null): string {
    return floorId ?? '_none';
  }

  private _getAreaDomKey(areaId: string | null): string {
    return areaId ?? '_none';
  }

  /** Stable DOM id for an area heading/grid, optionally scoped under a floor. */
  private _getAreaSlotId(prefix: 'area-heading' | 'area-grid', floorKey: string | null, areaKey: string): string {
    return floorKey !== null ? `${prefix}-${floorKey}__${areaKey}` : `${prefix}-${areaKey}`;
  }

  /** User-given names (#540) arrive asynchronously — the covers view has no
   *  generate() that could load them first, so rename the tiles afterwards. */
  private _primeDisplayNames(entityIds: Iterable<string>): void {
    if (!this.hass) return;
    void primeUserEntityNames(this.hass, entityIds).then((changed) => {
      if (changed) this._refreshTileNames();
    });
  }

  private _refreshTileNames(): void {
    for (const [entityId, card] of this._tileCards) {
      card.setConfig(this._buildTileConfig(entityId));
    }
  }

  private _stripCoverType(entityId: string): string {
    const hass = this.hass;
    if (!hass || !Reflect.has(hass.states, entityId)) return entityId;

    const displayName = getEntityDisplayName(entityId, hass);
    let name = displayName;

    for (const regex of COVER_TERM_REGEXPS) {
      regex.lastIndex = 0;
      name = name.replace(regex, '');
    }

    return name.trim() || displayName;
  }

  private _buildHeadingConfig(
    covers: string[],
    opts: { label?: string; icon?: string; level?: 'main' | 'floor' | 'area'; roomPath?: string | null } = {}
  ): Record<string, unknown> {
    const level = opts.level ?? 'main';

    // Security-style sub-headings when grouping by area: bare area/floor name,
    // no count, no batch badges. Floor = title (with icon), area = subtitle and
    // tappable → room view (when the area has one) — matches the security
    // view's area-grouped layout. The single main heading keeps its count +
    // global batch button.
    if (this._config.group_by_areas === true && level !== 'main') {
      const cfg: Record<string, unknown> = {
        type: 'heading',
        heading: opts.label,
        heading_style: level === 'floor' ? 'title' : 'subtitle',
      };
      if (opts.icon) cfg.icon = opts.icon;
      if (level === 'area' && opts.roomPath) {
        cfg.tap_action = { action: 'navigate', navigation_path: opts.roomPath };
      }
      return cfg;
    }

    const groupType = this._config.group_type;
    const floorLabel = opts.label;
    const floorIcon = opts.icon;
    const openText = this._config.batch_open_text || localize('covers.open_all');
    const closeText = this._config.batch_close_text || localize('covers.close_all');

    // Partially open and combined groups mix states, so they get both batch actions
    if (groupType === 'partially_open' || groupType === 'all') {
      const isAll = groupType === 'all';
      const headingLabel =
        floorLabel ||
        (isAll
          ? this._config.heading_all || localize('covers.all')
          : this._config.heading_partial || localize('covers.partially_open'));
      const headingIcon = isAll ? this._config.icon_all : this._config.icon_partial;
      return {
        type: 'heading',
        heading: `${headingLabel} (${covers.length})`,
        icon: floorIcon || headingIcon || 'mdi:blinds-horizontal',
        badges: [
          {
            type: 'button',
            icon: 'mdi:arrow-up',
            text: openText,
            tap_action: {
              action: 'perform-action',
              perform_action: 'cover.open_cover',
              target: { entity_id: covers },
            },
          },
          {
            type: 'button',
            icon: 'mdi:arrow-down',
            text: closeText,
            tap_action: {
              action: 'perform-action',
              perform_action: 'cover.close_cover',
              target: { entity_id: covers },
            },
          },
        ],
      };
    }

    const isOpen = groupType === 'open';
    const headingLabel =
      floorLabel ||
      (isOpen
        ? this._config.heading_open || localize('covers.open')
        : this._config.heading_closed || localize('covers.closed'));
    const defaultIcon = isOpen ? 'mdi:blinds-horizontal' : 'mdi:blinds';
    const headingIcon =
      floorIcon || (isOpen ? this._config.icon_open || defaultIcon : this._config.icon_closed || defaultIcon);
    return {
      type: 'heading',
      heading: `${headingLabel} (${covers.length})`,
      icon: headingIcon,
      badges: [
        {
          type: 'button',
          icon: isOpen ? 'mdi:arrow-down' : 'mdi:arrow-up',
          text: isOpen ? closeText : openText,
          tap_action: {
            action: 'perform-action',
            perform_action: isOpen ? 'cover.close_cover' : 'cover.open_cover',
            target: { entity_id: covers },
          },
        },
      ],
    };
  }

  private _getOrCreateTileCard(entityId: string): any {
    let card = this._tileCards.get(entityId);
    if (card) return card;

    card = document.createElement('hui-tile-card');
    card.hass = this.hass;
    card.setConfig(this._buildTileConfig(entityId));
    this._tileCards.set(entityId, card);
    return card;
  }

  private _buildTileConfig(entityId: string): Record<string, unknown> {
    return {
      type: 'tile',
      entity: entityId,
      name: this._stripCoverType(entityId),
      features: [{ type: 'cover-open-close' }],
      vertical: false,
      features_position: 'inline',
      state_content: ['current_position', 'last_changed'],
    };
  }

  private _calculateRenderKey(covers: string[]): string {
    return covers
      .map((id) => {
        const state = this.hass?.states[id];
        if (!state) return id;
        const position = (state.attributes as any)?.current_position;
        if (typeof position === 'number') {
          return `${id}:${state.state}:${position}`;
        }
        return `${id}:${state.state}`;
      })
      .join(',');
  }

  protected render() {
    if (!this.hass || !this._cachedFilteredIds) return nothing;

    const covers = this._getRelevantCovers();
    this.hidden = covers.length === 0;

    const groupByFloors = this._config.group_by_floors === true;
    const groupByAreas = this._config.group_by_areas === true;

    // Floor mode — optionally with nested area blocks per floor
    if (groupByFloors && covers.length > 0) {
      const floorGroups = this._groupByFloors(covers);
      return html`
        <div class="covers-section">
          <div id="heading"></div>
          ${floorGroups.map((group) => {
            const floorKey = this._getFloorDomKey(group.floorId);
            const areas = groupByAreas ? this._groupByAreas(group.covers) : [];
            return html`
              <div class="floor-section">
                <div id=${`floor-heading-${floorKey}`}></div>
                ${
                  groupByAreas
                    ? areas.map((area) => {
                        const areaKey = this._getAreaDomKey(area.areaId);
                        return html`
                        <div class="area-section">
                          <div id=${this._getAreaSlotId('area-heading', floorKey, areaKey)}></div>
                          <div class="cover-grid" id=${this._getAreaSlotId('area-grid', floorKey, areaKey)}></div>
                        </div>
                      `;
                      })
                    : html`<div class="cover-grid" id=${`floor-grid-${floorKey}`}></div>`
                }
              </div>
            `;
          })}
        </div>
      `;
    }

    // Area-only mode — no floor super-grouping
    if (groupByAreas && covers.length > 0) {
      const areas = this._groupByAreas(covers);
      return html`
        <div class="covers-section">
          <div id="heading"></div>
          ${areas.map((area) => {
            const areaKey = this._getAreaDomKey(area.areaId);
            return html`
              <div class="area-section">
                <div id=${this._getAreaSlotId('area-heading', null, areaKey)}></div>
                <div class="cover-grid" id=${this._getAreaSlotId('area-grid', null, areaKey)}></div>
              </div>
            `;
          })}
        </div>
      `;
    }

    // Flat mode — no grouping
    return html`
      <div class="covers-section">
        <div id="heading"></div>
        <div class="cover-grid" id="grid"></div>
      </div>
    `;
  }

  // --- reconciliation helpers (shared across flat / floor / area modes) ---

  /** Order pooled tile cards inside a grid slot to match `covers`, removing
   *  any tiles no longer belonging to this grid. */
  private _reconcileGrid(gridId: string, covers: string[]): void {
    const grid = this.shadowRoot?.getElementById(gridId);
    if (!grid) return;
    if (this._config.nested_groups === true) {
      const hierarchy = this._buildHierarchy(covers);
      this._reconcileHierarchy(grid, hierarchy.topLevelIds, hierarchy);
      return;
    }
    let prevNode: Node | null = null;
    for (const entityId of covers) {
      const card = this._getOrCreateTileCard(entityId);
      const nextSibling = prevNode ? prevNode.nextSibling : grid.firstChild;
      if (card !== nextSibling) grid.insertBefore(card, nextSibling);
      prevNode = card;
    }
    while (prevNode && prevNode.nextSibling) {
      grid.removeChild(prevNode.nextSibling);
    }
  }

  // --- nested_groups: expandable group blocks (mirrors LightsGroupCard) ---

  private _isExpanded(entityId: string): boolean {
    return this._groupExpansion.get(entityId) ?? false;
  }

  private _getOrCreateGroupContainer(entityId: string): NestedGroupBlock {
    const existing = this._groupContainers.get(entityId);
    if (existing) return existing;

    const container = document.createElement('div');
    container.className = 'group-block';
    container.dataset.entityId = entityId;
    const groupHeader = document.createElement('div');
    groupHeader.className = 'group-header';

    const toggleButton = document.createElement('button');
    toggleButton.className = 'group-toggle';
    toggleButton.type = 'button';
    toggleButton.setAttribute('aria-expanded', 'false');
    const toggleIcon = document.createElement('ha-icon');
    toggleIcon.setAttribute('icon', 'mdi:chevron-right');
    toggleButton.appendChild(toggleIcon);

    const groupCardHost = document.createElement('div');
    groupCardHost.className = 'group-card-slot';
    groupHeader.append(toggleButton, groupCardHost);

    const childContainer = document.createElement('div');
    childContainer.className = 'group-children';
    childContainer.hidden = true;
    container.append(groupHeader, childContainer);

    toggleButton.addEventListener('click', () => {
      const expanded = !this._isExpanded(entityId);
      this._groupExpansion.set(entityId, expanded);
      toggleButton.setAttribute('aria-expanded', String(expanded));
      childContainer.hidden = !expanded;
    });

    const block: NestedGroupBlock = {
      root: container,
      cardSlot: groupCardHost,
      toggle: toggleButton,
      children: childContainer,
    };
    this._groupContainers.set(entityId, block);
    return block;
  }

  /** Place group blocks (group tile + nested members) and plain tiles in
   *  `nodeIds` order, removing anything that no longer belongs here. */
  private _reconcileHierarchy(container: HTMLElement, nodeIds: string[], hierarchy: GroupHierarchy): void {
    let previousNode: ChildNode | null = null;
    for (const entityId of nodeIds) {
      const childIds = hierarchy.nodes.get(entityId)?.childIds || [];
      const block = childIds.length > 0 ? this._getOrCreateGroupContainer(entityId) : null;
      const element: HTMLElement = block ? block.root : this._getOrCreateTileCard(entityId);
      const nextSibling: ChildNode | null = previousNode ? previousNode.nextSibling : container.firstChild;
      if (element !== nextSibling) container.insertBefore(element, nextSibling);
      previousNode = element;

      if (block) {
        const groupCard = this._getOrCreateTileCard(entityId);
        if (groupCard.parentNode !== block.cardSlot) block.cardSlot.replaceChildren(groupCard);
        const expanded = this._isExpanded(entityId);
        block.toggle.setAttribute('aria-expanded', String(expanded));
        block.children.hidden = !expanded;
        this._reconcileHierarchy(block.children, childIds, hierarchy);
      }
    }
    while (previousNode && previousNode.nextSibling) {
      container.removeChild(previousNode.nextSibling);
    }
    if (!previousNode) container.replaceChildren();
  }

  /** Create-or-update a pooled heading card in a slot. */
  private _reconcileHeadingCard(
    slotId: string,
    cardMap: Map<string, LovelaceCardElement>,
    key: string,
    headingConfig: Record<string, unknown>
  ): void {
    const hass = this.hass;
    if (!hass) return;
    const slot = this.shadowRoot?.getElementById(slotId);
    if (!slot) return;
    let card = cardMap.get(key);
    if (!card) {
      card = document.createElement('hui-heading-card') as LovelaceCardElement;
      cardMap.set(key, card);
    }
    if (card.parentNode !== slot) slot.appendChild(card);
    card.hass = hass;
    card.setConfig(headingConfig);
  }

  /** Main heading (total count + batch over all covers) — present in every mode. */
  private _reconcileMainHeading(covers: string[]): void {
    const hass = this.hass;
    if (!hass) return;
    const slot = this.shadowRoot?.getElementById('heading');
    if (!slot) return;
    if (!this._headingCard) {
      this._headingCard = document.createElement('hui-heading-card');
      slot.appendChild(this._headingCard);
    }
    this._headingCard.hass = hass;
    this._headingCard.setConfig(this._buildHeadingConfig(covers));
  }

  /** Drop pooled heading cards whose key is no longer active. */
  private _cleanupHeadingCards(cardMap: Map<string, LovelaceCardElement>, activeKeys: Set<string>): void {
    for (const [key, card] of cardMap) {
      if (!activeKeys.has(key)) {
        if (card.parentNode) card.parentNode.removeChild(card);
        cardMap.delete(key);
      }
    }
  }

  /** Drop pooled tile cards (and nested group blocks) whose entity is no longer active. */
  private _cleanupTileCards(activeIds: Set<string>): void {
    for (const [id, card] of this._tileCards) {
      if (!activeIds.has(id)) {
        if (card.parentNode) card.parentNode.removeChild(card);
        this._tileCards.delete(id);
      }
    }
    for (const [id, block] of this._groupContainers) {
      if (!activeIds.has(id)) {
        if (block.root.parentNode) block.root.parentNode.removeChild(block.root);
        this._groupContainers.delete(id);
      }
    }
  }

  private _clearSlots(): void {
    const headingSlot = this.shadowRoot?.getElementById('heading');
    if (headingSlot) headingSlot.innerHTML = '';
    const grid = this.shadowRoot?.getElementById('grid');
    if (grid) grid.innerHTML = '';
    this._headingCard = null;
    this._floorHeadingCards.clear();
    this._areaHeadingCards.clear();
    this._tileCards.clear();
    this._groupContainers.clear();
    this._lastCoversList = '';
  }

  protected updated(changedProps: PropertyValues): void {
    super.updated(changedProps);
    if (!this.hass || !this._cachedFilteredIds) return;

    const covers = this._getRelevantCovers();
    const coversKey = this._calculateRenderKey(covers);
    if (this._lastCoversList === coversKey) return;
    this._lastCoversList = coversKey;

    if (covers.length === 0) {
      this._clearSlots();
      return;
    }

    const groupByFloors = this._config.group_by_floors === true;
    const groupByAreas = this._config.group_by_areas === true;
    const activeIds = new Set(covers);

    // Main heading — every mode
    this._reconcileMainHeading(covers);

    if (groupByFloors) {
      const floorGroups = this._groupByFloors(covers);
      const activeFloorKeys = new Set<string>();
      const activeAreaKeys = new Set<string>();

      for (const group of floorGroups) {
        const floorKey = this._getFloorDomKey(group.floorId);
        activeFloorKeys.add(floorKey);
        this._reconcileHeadingCard(
          `floor-heading-${floorKey}`,
          this._floorHeadingCards,
          floorKey,
          this._buildHeadingConfig(group.covers, { label: group.floorName, icon: group.floorIcon, level: 'floor' })
        );

        if (groupByAreas) {
          // Area blocks nested under this floor
          const areas = this._groupByAreas(group.covers);
          for (const area of areas) {
            const areaKey = this._getAreaDomKey(area.areaId);
            const compositeKey = `${floorKey}__${areaKey}`;
            activeAreaKeys.add(compositeKey);
            this._reconcileHeadingCard(
              this._getAreaSlotId('area-heading', floorKey, areaKey),
              this._areaHeadingCards,
              compositeKey,
              this._buildHeadingConfig(area.covers, { label: area.areaName, level: 'area', roomPath: area.roomPath })
            );
            this._reconcileGrid(this._getAreaSlotId('area-grid', floorKey, areaKey), area.covers);
          }
        } else {
          this._reconcileGrid(`floor-grid-${floorKey}`, group.covers);
        }
      }

      this._cleanupHeadingCards(this._floorHeadingCards, activeFloorKeys);
      if (groupByAreas) this._cleanupHeadingCards(this._areaHeadingCards, activeAreaKeys);
      this._cleanupTileCards(activeIds);
      return;
    }

    if (groupByAreas) {
      // Area-only mode (no floor super-grouping)
      const areas = this._groupByAreas(covers);
      const activeAreaKeys = new Set<string>();
      for (const area of areas) {
        const areaKey = this._getAreaDomKey(area.areaId);
        activeAreaKeys.add(areaKey);
        this._reconcileHeadingCard(
          this._getAreaSlotId('area-heading', null, areaKey),
          this._areaHeadingCards,
          areaKey,
          this._buildHeadingConfig(area.covers, { label: area.areaName, level: 'area', roomPath: area.roomPath })
        );
        this._reconcileGrid(this._getAreaSlotId('area-grid', null, areaKey), area.covers);
      }
      this._cleanupHeadingCards(this._areaHeadingCards, activeAreaKeys);
      this._cleanupTileCards(activeIds);
      return;
    }

    // Flat mode (no grouping)
    this._reconcileGrid('grid', covers);
    this._cleanupTileCards(activeIds);
  }

  getCardSize(): number {
    const covers = this._getRelevantCovers();
    return Math.ceil(covers.length / 3) + 1;
  }
}

customElements.define('simon42-covers-group-card', Simon42CoversGroupCard);
