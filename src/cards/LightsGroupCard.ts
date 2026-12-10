// ====================================================================
// LIGHTS GROUP CARD — Reactive card for on/off light groups (LitElement)
// ====================================================================

import { LitElement, html, css, nothing, type PropertyValues } from 'lit';
import type { HomeAssistant, HassEntity } from '../types/homeassistant';
import type { AreaRegistryEntry } from '../types/registries';
import { Registry } from '../Registry';
import { trackHassUpdate } from '../utils/debug';
import { localize } from '../utils/localize';
import { stripAreaName, getVisibleAreasFromHass } from '../utils/name-utils';
import type { AreasDisplay } from '../types/strategy';
import { isEntityCurrentlyAvailable } from '../utils/availability-utils';
import { primeUserEntityNames } from '../utils/entity-names';
import { assignScenesToLights, sceneLabel } from '../utils/scene-groups';

declare global {
  interface Window {
    customCards?: Array<{ type: string; name: string; description: string }>;
    cardTools?: unknown;
  }
}

interface LightsGroupConfig {
  config?: any;
  entities?: string[];
  group_type: 'on' | 'off' | 'all';
  group_by_floors?: boolean;
  group_by_areas?: boolean;
  nested_groups?: boolean;
  heading_label?: string;
  heading_icon?: string;
  area?: AreaRegistryEntry;
  default_expanded?: boolean;
  sort_by?: 'last_changed' | 'name';
  /** Areas whose lights this card leaves out entirely (set by the lights view
   *  from areas_display.hidden with hide_hidden_areas_in_summaries, #428).
   *  Unset = every visible light, whatever its area. */
  hidden_areas?: string[];
  /**
   * Render each light group's scenes as chips underneath it. Off unless the
   * caller asks for it — the room view does, the lights view does not (a
   * chip row per group across every floor drowns the switch list).
   */
  scene_chips?: boolean;
}

interface LightsAreaGroup {
  areaId: string | null; // null = "no area" bucket
  areaName: string;
  /** Room view the area heading links to — null for the "no area" bucket and
   *  for areas hidden on the overview, which have no room view. */
  roomPath: string | null;
  lights: string[];
}

interface FloorGroup {
  floorId: string | null;
  floorName: string;
  floorIcon: string;
  lights: string[];
  areas: LightsAreaGroup[]; // populated only when group_by_areas is on
}

interface LightHierarchyNode {
  entityId: string;
  childIds: string[];
}

interface LovelaceCardElement extends HTMLElement {
  hass?: HomeAssistant;
  setConfig(config: Record<string, unknown>): void;
}

const LIGHT_BRIGHTNESS_MODES = ['brightness', 'color_temp', 'hs', 'xy', 'rgb', 'rgbw', 'rgbww', 'white'];

class Simon42LightsGroupCard extends LitElement {
  static properties = {
    hass: { attribute: false },
  };

  public hass?: HomeAssistant;
  private _config!: LightsGroupConfig;
  private _cachedSourceIds: Set<string> | null = null;
  private _cachedAreaForEntity: Map<string, string | null> | null = null;
  private _lastLightsList = '';

  // Reusable tile card pool (keyed by entity_id)
  private _tileCards: Map<string, LovelaceCardElement> = new Map();
  private _headingCard: LovelaceCardElement | null = null;
  private _floorHeadingCards: Map<string, LovelaceCardElement> = new Map();
  private _areaHeadingCards: Map<string, LovelaceCardElement> = new Map();
  private _groupContainers: Map<string, HTMLElement> = new Map();
  private _groupExpansion: Map<string, boolean> = new Map();

  // Scene chips (only populated when scene_chips is on)
  private _lightNodes: Map<string, HTMLElement> = new Map();
  private _chipRows: Map<string, HTMLElement> = new Map();
  private _cachedSceneIds: string[] | null = null;
  // Scene → light assignment of the current reconcile (most specific light wins)
  private _sceneAssignment: Map<string, string[]> = new Map();

  static styles = css`
    :host {
      display: block;
    }
    :host([hidden]) {
      display: none;
    }
    .lights-section {
      display: flex;
      flex-direction: column;
      gap: 8px;
      width: 100%;
    }
    .light-grid {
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
    /* A light and its scene chips move as one unit through the grid. */
    .light-node {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .chips {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      padding: 0 4px;
    }
    .chips:empty {
      display: none;
    }
    .chip {
      font: inherit;
      font-size: 0.85em;
      color: var(--primary-text-color);
      background: var(--ha-card-background, var(--card-background-color));
      border: 1px solid var(--divider-color);
      border-radius: 16px;
      padding: 5px 12px;
      cursor: pointer;
      min-height: 32px;
    }
    .chip:hover {
      border-color: var(--primary-color);
    }
    .chip:active {
      background: var(--primary-color);
      color: var(--text-primary-color);
    }
  `;

  setConfig(config: LightsGroupConfig): void {
    if (!['on', 'off', 'all'].includes(config.group_type)) {
      throw new Error('You need to define group_type (on/off/all)');
    }
    this._config = config;
  }

  protected willUpdate(changedProps: PropertyValues): void {
    if (!changedProps.has('hass') || !this.hass) return;

    trackHassUpdate('lights-group');
    const oldHass = changedProps.get('hass') as HomeAssistant | undefined;

    if (!oldHass || oldHass.entities !== this.hass.entities) {
      this._cachedSourceIds = null;
      this._cachedAreaForEntity = null;
      // Scene membership is derived from the registry too, and updated()
      // skips reconciliation while the light list is unchanged — so drop the
      // memo as well, or a newly added scene never reaches its chip row.
      this._cachedSceneIds = null;
      this._lastLightsList = '';
    }

    // Build cache if needed
    if (!this._cachedSourceIds) {
      if (!Registry.initialized) return;
      this._cachedSourceIds = new Set(this._getSourceLightEntities());
      this._primeDisplayNames(this._cachedSourceIds);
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

  private _getState(entityId: string): HassEntity | undefined {
    if (!this.hass) return undefined;
    const state = Reflect.get(this.hass.states as Record<string, unknown>, entityId);
    return state as HassEntity | undefined;
  }

  private _getSourceLightEntities(): string[] {
    const hiddenAreas = this._hiddenAreaSet();
    if (Array.isArray(this._config.entities) && this._config.entities.length > 0) {
      return this._config.entities.filter(
        (id) =>
          id.startsWith('light.') &&
          this._getState(id) !== undefined &&
          !(hiddenAreas !== undefined && Registry.isEntityInAreas(id, hiddenAreas))
      );
    }
    return Registry.getVisibleEntityIdsForDomain('light', hiddenAreas).filter((id) => this._getState(id) !== undefined);
  }

  /** hidden_areas as a Set — undefined when the card excludes no area. Built once per source-list rebuild. */
  private _hiddenAreaSet(): Set<string> | undefined {
    const hidden = this._config.hidden_areas;
    return Array.isArray(hidden) && hidden.length > 0 ? new Set(hidden) : undefined;
  }

  private _getRelevantLights(lightIds?: Iterable<string>): string[] {
    if (!this.hass) return [];
    const sourceIds = lightIds ? Array.from(lightIds) : Array.from(this._cachedSourceIds || []);
    if (sourceIds.length === 0) return [];

    if (this._config.group_type === 'all') {
      return [...sourceIds].sort((a, b) => this._sortEntities(a, b));
    }

    const targetState = this._config.group_type === 'on' ? 'on' : 'off';

    const relevant: string[] = [];
    for (const id of sourceIds) {
      if (!isEntityCurrentlyAvailable(this.hass, id, this._config.config)) continue;
      const state = this._getState(id);
      if (state && state.state === targetState) relevant.push(id);
    }

    return relevant.sort((a, b) => this._sortEntities(a, b));
  }

  private _sortEntities(a: string, b: string): number {
    if (this._config.sort_by === 'name') {
      const nameA = this._getState(a)?.attributes?.friendly_name || a;
      const nameB = this._getState(b)?.attributes?.friendly_name || b;
      return String(nameA).localeCompare(String(nameB));
    }
    return this._sortByLastChanged(a, b);
  }

  private _sortByLastChanged(a: string, b: string): number {
    const stateA = this._getState(a);
    const stateB = this._getState(b);
    if (!stateA || !stateB) return 0;
    return new Date(stateB.last_changed).getTime() - new Date(stateA.last_changed).getTime();
  }

  private _getAreaForEntity(entityId: string): string | null {
    if (!this._cachedAreaForEntity) {
      this._cachedAreaForEntity = new Map();
    }
    if (this._cachedAreaForEntity.has(entityId)) {
      return this._cachedAreaForEntity.get(entityId) ?? null;
    }
    const areaId = Registry.getAreaIdForEntity(entityId);
    this._cachedAreaForEntity.set(entityId, areaId);
    return areaId;
  }

  /** User-given names (#540) arrive asynchronously; the room view usually
   *  loaded them in generate() already, so this rarely changes a tile. */
  private _primeDisplayNames(entityIds: Iterable<string>): void {
    if (!this.hass || !this._config.area) return;
    void primeUserEntityNames(this.hass, entityIds).then((changed) => {
      if (changed) this._refreshTileNames();
    });
  }

  private _refreshTileNames(): void {
    for (const [entityId, card] of this._tileCards) {
      card.setConfig(this._buildTileConfig(entityId));
    }
  }

  private _getDisplayName(entityId: string): string | undefined {
    if (!this.hass) return undefined;
    if (this._config.area) {
      return stripAreaName(entityId, this._config.area, this.hass);
    }
    return undefined;
  }

  private _getGroupChildIds(entityId: string, candidateSet: Set<string>): string[] {
    const entityState = this._getState(entityId);
    // Light groups list their members in `entity_id`; integration-provided
    // groups such as Zigbee2MQTT groups use the `group_entities` attribute.
    const members = entityState?.attributes?.entity_id ?? entityState?.attributes?.group_entities;
    if (!Array.isArray(members)) return [];

    const childIds = members.filter(
      (id): id is string => typeof id === 'string' && id.startsWith('light.') && id !== entityId && candidateSet.has(id)
    );

    return [...new Set(childIds)].sort((a, b) => this._sortEntities(a, b));
  }

  private _collectDescendants(
    entityId: string,
    rawChildren: Map<string, string[]>,
    descendantCache: Map<string, Set<string>>,
    visiting: Set<string>
  ): Set<string> {
    const cached = descendantCache.get(entityId);
    if (cached) return cached;
    if (visiting.has(entityId)) return new Set();

    visiting.add(entityId);
    const descendants = new Set<string>();
    for (const childId of rawChildren.get(entityId) || []) {
      descendants.add(childId);
      for (const nestedId of this._collectDescendants(childId, rawChildren, descendantCache, visiting)) {
        descendants.add(nestedId);
      }
    }
    visiting.delete(entityId);
    descendantCache.set(entityId, descendants);
    return descendants;
  }

  private _buildHierarchy(lightIds: string[]): { topLevelIds: string[]; nodes: Map<string, LightHierarchyNode> } {
    if (this._config.nested_groups !== true) {
      const nodes = new Map<string, LightHierarchyNode>();
      for (const entityId of lightIds) {
        nodes.set(entityId, { entityId, childIds: [] });
      }
      return { topLevelIds: [...lightIds], nodes };
    }

    const candidateSet = new Set(lightIds);
    const rawChildren = new Map<string, string[]>();
    for (const entityId of lightIds) {
      rawChildren.set(entityId, this._getGroupChildIds(entityId, candidateSet));
    }

    const descendantCache = new Map<string, Set<string>>();
    const nodes = new Map<string, LightHierarchyNode>();
    const allNestedChildIds = new Set<string>();
    for (const entityId of lightIds) {
      const directChildIds = rawChildren.get(entityId) || [];
      const prunedChildIds = directChildIds.filter((childId) => {
        return !directChildIds.some((siblingId) => {
          if (siblingId === childId) return false;
          return this._collectDescendants(siblingId, rawChildren, descendantCache, new Set<string>()).has(childId);
        });
      });
      nodes.set(entityId, { entityId, childIds: prunedChildIds });
      for (const childId of prunedChildIds) {
        allNestedChildIds.add(childId);
      }
    }

    const topLevelIds = lightIds
      .filter((entityId) => !allNestedChildIds.has(entityId))
      .sort((a, b) => this._sortEntities(a, b));

    return { topLevelIds, nodes };
  }

  private _groupByFloors(lights: string[]): FloorGroup[] {
    if (!this.hass) return [];

    const areas: AreaRegistryEntry[] = Object.values(this.hass.areas);
    const areaFloorMap = new Map<string, string | null>();
    for (const area of areas) {
      areaFloorMap.set(area.area_id, area.floor_id ?? null);
    }

    // Partition lights by floor
    const floorMap = new Map<string | null, string[]>();
    for (const id of lights) {
      const areaId = this._getAreaForEntity(id);
      const floorId = areaId ? (areaFloorMap.get(areaId) ?? null) : null;
      if (!floorMap.has(floorId)) floorMap.set(floorId, []);
      floorMap.get(floorId)?.push(id);
    }

    // Use HA's floor order from the registry. The hass.floors object preserves
    // the user-defined order from HA's "Reorder areas and floors" dialog via
    // Object.keys() insertion order — no separate sort_order field needed.
    const floors = this.hass.floors;
    const floorOrder = Object.keys(floors);
    const sortedKeys = [...floorOrder.filter((id) => floorMap.has(id)), ...(floorMap.has(null) ? [null] : [])];

    return sortedKeys.map((floorId) => {
      const floor = floorId ? floors[floorId] : null;
      return {
        floorId,
        floorName: floor?.name || localize('lights.floor_other'),
        floorIcon: floor?.icon || 'mdi:home-outline',
        lights: floorMap.get(floorId) ?? [],
        areas: [],
      };
    });
  }

  /**
   * Bucket a set of lights by area in the user's area order (areas_display +
   * use_default_area_sort) — same source the security view and batteries view
   * use. Lights without an area land in a trailing "no area" bucket (#406).
   *
   * Areas hidden on the overview are bucketed like any other area (#428):
   * hiding an area card must not make its lights vanish from the grouped view
   * while the flat view and the summary count still list them — the same rule
   * the security view applies (#410). Their heading just doesn't link to the
   * non-existent room view. With hide_hidden_areas_in_summaries those lights
   * never reach this method (filtered from the source list via hidden_areas).
   */
  private _groupByAreas(lights: string[]): LightsAreaGroup[] {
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
    for (const id of lights) {
      const areaId = this._getAreaForEntity(id);
      if (!areaId) {
        noArea.push(id);
        continue;
      }
      const arr = byArea.get(areaId) || [];
      arr.push(id);
      byArea.set(areaId, arr);
    }

    const groups: LightsAreaGroup[] = [];
    for (const area of orderedAreas) {
      const arr = byArea.get(area.area_id);
      if (!arr || arr.length === 0) continue;
      groups.push({
        areaId: area.area_id,
        areaName: area.name,
        roomPath: hiddenOnOverview.has(area.area_id) ? null : area.area_id,
        lights: arr,
      });
    }
    if (noArea.length > 0) {
      groups.push({ areaId: null, areaName: localize('lights.no_area'), roomPath: null, lights: noArea });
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

  private _buildHeadingConfig(
    lights: string[],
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

    const isOn = this._config.group_type === 'on';
    const isAll = this._config.group_type === 'all';
    const label = opts.label;
    const heading = label
      ? `${label} (${lights.length})`
      : `${isAll ? this._config.heading_label || localize('room.lighting') : isOn ? localize('lights.on') : localize('lights.off')} (${lights.length})`;

    const badges =
      lights.length === 0
        ? []
        : [
            {
              type: 'button',
              icon: 'mdi:lightbulb-on',
              text: localize('lights.all_on'),
              tap_action: {
                action: 'perform-action',
                perform_action: 'light.turn_on',
                target: { entity_id: lights },
              },
              visibility: [
                { condition: 'or', conditions: lights.map((entity) => ({ condition: 'state', entity, state: 'off' })) },
              ],
            },
            {
              type: 'button',
              icon: 'mdi:lightbulb-off',
              text: localize('lights.all_off'),
              tap_action: {
                action: 'perform-action',
                perform_action: 'light.turn_off',
                target: { entity_id: lights },
              },
              visibility: [
                { condition: 'or', conditions: lights.map((entity) => ({ condition: 'state', entity, state: 'on' })) },
              ],
            },
          ];

    return {
      type: 'heading',
      heading,
      icon:
        opts.icon ||
        this._config.heading_icon ||
        (isAll ? 'mdi:lightbulb-group' : isOn ? 'mdi:lightbulb-group' : 'mdi:lightbulb-group-off'),
      badges,
    };
  }

  private _getOrCreateTileCard(entityId: string): LovelaceCardElement {
    const existingCard = this._tileCards.get(entityId);
    if (existingCard) return existingCard;

    const card = document.createElement('hui-tile-card') as LovelaceCardElement;
    card.hass = this.hass;
    card.setConfig(this._buildTileConfig(entityId));
    card.dataset.entityId = entityId;
    this._tileCards.set(entityId, card);
    return card;
  }

  private _buildTileConfig(entityId: string): Record<string, unknown> {
    const cardConfig: any = { type: 'tile', entity: entityId, vertical: false, state_content: 'last_changed' };
    const displayName = this._getDisplayName(entityId);
    if (displayName) {
      cardConfig.name = displayName;
    }
    const state = this._getState(entityId);
    const modes = state?.attributes?.supported_color_modes as string[] | undefined;
    const hasBrightness = modes?.some((m: string) => LIGHT_BRIGHTNESS_MODES.includes(m)) || false;
    if (this._config.group_type !== 'off' && hasBrightness) {
      // Keep the slider on supported lights in all interactive views.
      // HA handles disabled/irrelevant controls for unsupported runtime states.
      cardConfig.features = [{ type: 'light-brightness' }];
      cardConfig.features_position = 'inline';
    }
    return cardConfig;
  }

  // --- scene chips ---------------------------------------------------

  /** Candidate scenes: everything the dashboard shows. Cached — the pool only
   *  changes with the entity registry (see willUpdate). Going through the
   *  Registry rather than hass.states is what makes the no_dboard label apply
   *  to a chip exactly as it does to a tile. */
  private _sceneCandidates(): string[] {
    if (!this._cachedSceneIds) {
      this._cachedSceneIds = Registry.getVisibleEntityIdsForDomain('scene');
    }
    return this._cachedSceneIds;
  }

  private _scenesFor(entityId: string): string[] {
    if (this._config.scene_chips !== true) return [];
    return this._sceneAssignment.get(entityId) ?? [];
  }

  /** Recomputed once per reconcile (not per hass update), over all source
   *  lights of the card, so a scene lands at the same light whatever is on. */
  private _refreshSceneAssignment(): void {
    if (this._config.scene_chips !== true || !this.hass || !this._cachedSourceIds) return;
    this._sceneAssignment = assignScenesToLights(this.hass, [...this._cachedSourceIds], this._sceneCandidates());
  }

  private _activateScene(sceneId: string): void {
    // Fire-and-forget, like a tile tap.
    void this.hass?.callService('scene', 'turn_on', { entity_id: sceneId });
  }

  /** Pooled chip row for one light. Rebuilt only when its scene set changed,
   *  so an expanded group keeps its buttons across reconciliations. */
  private _getOrCreateChipRow(entityId: string, scenes: string[]): HTMLElement {
    let row = this._chipRows.get(entityId);
    if (!row) {
      row = document.createElement('div');
      row.className = 'chips';
      row.dataset.entityId = entityId;
      this._chipRows.set(entityId, row);
    }

    const signature = scenes.join(',');
    if (row.dataset.scenes === signature) return row;
    row.dataset.scenes = signature;

    const hass = this.hass;
    row.replaceChildren(
      ...scenes.map((sceneId) => {
        const chip = document.createElement('button');
        chip.className = 'chip';
        chip.type = 'button';
        chip.textContent = hass ? sceneLabel(hass, sceneId, entityId) : sceneId;
        chip.addEventListener('click', () => {
          this._activateScene(sceneId);
        });
        return chip;
      })
    );
    return row;
  }

  /** Wrapper that keeps a leaf light and its chips together in a grid slot. */
  private _getOrCreateLightNode(entityId: string, scenes: string[]): HTMLElement {
    let node = this._lightNodes.get(entityId);
    if (!node) {
      node = document.createElement('div');
      node.className = 'light-node';
      node.dataset.entityId = entityId;
      this._lightNodes.set(entityId, node);
    }
    const tile = this._getOrCreateTileCard(entityId);
    const chipRow = this._getOrCreateChipRow(entityId, scenes);
    if (tile.parentNode !== node || chipRow.parentNode !== node) {
      node.replaceChildren(tile, chipRow);
    }
    return node;
  }

  private _isExpanded(entityId: string): boolean {
    return this._groupExpansion.get(entityId) ?? this._config.default_expanded === true;
  }

  private _getOrCreateGroupContainer(entityId: string): HTMLElement {
    let container = this._groupContainers.get(entityId);
    if (container) return container;

    container = document.createElement('div');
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

    this._groupContainers.set(entityId, container);
    return container;
  }

  private _resolveHierarchyContainer(entityId: string, hasChildren: boolean): HTMLElement {
    if (hasChildren) {
      return this._getOrCreateGroupContainer(entityId);
    }
    // Only lights that actually own scenes get the wrapper — without chips the
    // tile card goes into the grid slot directly, exactly as before.
    const scenes = this._scenesFor(entityId);
    if (scenes.length > 0) {
      return this._getOrCreateLightNode(entityId, scenes);
    }
    return this._getOrCreateTileCard(entityId) as unknown as HTMLElement;
  }

  private _placeHierarchyNode(
    parentElement: HTMLElement,
    childElement: HTMLElement,
    referenceNode: ChildNode | null
  ): void {
    if (childElement !== referenceNode) {
      parentElement.insertBefore(childElement, referenceNode);
    }
  }

  private _syncGroupContainer(
    groupContainerElement: HTMLElement,
    entityId: string,
    childIds: string[],
    nodes: Map<string, LightHierarchyNode>
  ): void {
    const groupCardHostElement = groupContainerElement.querySelector('.group-card-slot') as HTMLElement;
    const groupCard = this._getOrCreateTileCard(entityId);
    if (groupCard.parentNode !== groupCardHostElement) {
      groupCardHostElement.replaceChildren(groupCard);
    }

    const childContainerElement = groupContainerElement.querySelector('.group-children') as HTMLElement;

    // A parent group's own scenes sit between its tile and its children, so
    // they read as belonging to the group rather than to the first child.
    // Synced unconditionally once chips are on: a group that LOSES its last
    // scene has to have its row emptied here, because nothing else in the
    // reconcile path ever touches a group container's children. An empty row
    // collapses via `.chips:empty`.
    if (this._config.scene_chips === true) {
      const chipRow = this._getOrCreateChipRow(entityId, this._scenesFor(entityId));
      if (chipRow.parentNode !== groupContainerElement) {
        groupContainerElement.insertBefore(chipRow, childContainerElement);
      }
    }

    const expanded = this._isExpanded(entityId);
    const toggleButtonElement = groupContainerElement.querySelector('.group-toggle') as HTMLButtonElement;
    toggleButtonElement.setAttribute('aria-expanded', String(expanded));
    childContainerElement.hidden = !expanded;
    this._reconcileHierarchy(childContainerElement, childIds, nodes);
  }

  private _reconcileHierarchy(container: HTMLElement, nodeIds: string[], nodes: Map<string, LightHierarchyNode>): void {
    let previousNode: ChildNode | null = null;

    for (const entityId of nodeIds) {
      const node = nodes.get(entityId);
      const childIds = node?.childIds || [];
      const hierarchyContainerElement = this._resolveHierarchyContainer(entityId, childIds.length > 0);
      const nextSibling: ChildNode | null = previousNode ? previousNode.nextSibling : container.firstChild;
      this._placeHierarchyNode(container, hierarchyContainerElement, nextSibling);
      previousNode = hierarchyContainerElement;

      if (childIds.length > 0) {
        this._syncGroupContainer(hierarchyContainerElement, entityId, childIds, nodes);
      }
    }

    while (previousNode && previousNode.nextSibling) {
      container.removeChild(previousNode.nextSibling);
    }
  }

  protected render() {
    if (!this.hass || !this._cachedSourceIds) return nothing;

    const lights = this._getRelevantLights();
    if (lights.length === 0) {
      this.hidden = true;
      return nothing;
    }
    this.hidden = false;

    if (this._config.group_by_floors === true) {
      const floorGroups = this._groupByFloors(lights);
      const groupByAreas = this._config.group_by_areas === true;
      return html`
        <div class="lights-section">
          <div id="heading"></div>
          ${floorGroups.map((group) => {
            const floorKey = this._getFloorDomKey(group.floorId);
            const areas = groupByAreas ? this._groupByAreas(group.lights) : [];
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
                          <div class="light-grid" id=${this._getAreaSlotId('area-grid', floorKey, areaKey)}></div>
                        </div>
                      `;
                      })
                    : html`<div class="light-grid" id=${`floor-grid-${floorKey}`}></div>`
                }
              </div>
            `;
          })}
        </div>
      `;
    }

    if (this._config.group_by_areas === true) {
      const areas = this._groupByAreas(lights);
      return html`
        <div class="lights-section">
          <div id="heading"></div>
          ${areas.map((area) => {
            const areaKey = this._getAreaDomKey(area.areaId);
            return html`
              <div class="area-section">
                <div id=${this._getAreaSlotId('area-heading', null, areaKey)}></div>
                <div class="light-grid" id=${this._getAreaSlotId('area-grid', null, areaKey)}></div>
              </div>
            `;
          })}
        </div>
      `;
    }

    return html`
      <div class="lights-section">
        <div id="heading"></div>
        <div class="light-grid" id="grid"></div>
      </div>
    `;
  }

  // --- reconciliation helpers (shared across flat / floor / area modes) ---

  /** Build the nested-group hierarchy for a light set and reconcile it into a
   *  grid slot. */
  private _reconcileLightsGrid(gridId: string, lightIds: string[]): void {
    const grid = this.shadowRoot?.getElementById(gridId);
    if (!grid) return;
    const hierarchy = this._buildHierarchy(lightIds);
    this._reconcileHierarchy(grid, hierarchy.topLevelIds, hierarchy.nodes);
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

  /** Main heading (total count + batch over all lights) — present in every mode. */
  private _reconcileMainHeading(lights: string[]): void {
    const hass = this.hass;
    if (!hass) return;
    const slot = this.shadowRoot?.getElementById('heading');
    if (!slot) return;
    if (!this._headingCard) {
      this._headingCard = document.createElement('hui-heading-card') as LovelaceCardElement;
    }
    const mainHeadingCard = this._headingCard;
    slot.appendChild(mainHeadingCard);
    mainHeadingCard.hass = hass;
    mainHeadingCard.setConfig(this._buildHeadingConfig(lights));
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

  /** Drop pooled tile cards + group containers whose entity is no longer active. */
  private _cleanupLightsPools(activeIds: Set<string>): void {
    for (const [id, card] of this._tileCards) {
      if (!activeIds.has(id)) {
        if (card.parentNode) card.parentNode.removeChild(card);
        this._tileCards.delete(id);
      }
    }
    for (const [id, container] of this._groupContainers) {
      if (!activeIds.has(id)) {
        if (container.parentNode) container.parentNode.removeChild(container);
        this._groupContainers.delete(id);
      }
    }
    for (const [id, node] of this._lightNodes) {
      if (!activeIds.has(id)) {
        if (node.parentNode) node.parentNode.removeChild(node);
        this._lightNodes.delete(id);
      }
    }
    for (const [id, row] of this._chipRows) {
      if (!activeIds.has(id)) {
        if (row.parentNode) row.parentNode.removeChild(row);
        this._chipRows.delete(id);
      }
    }
  }

  protected updated(changedProps: PropertyValues): void {
    super.updated(changedProps);
    if (!this.hass || !this._cachedSourceIds) return;

    const lights = this._getRelevantLights();
    const lightsKey = lights.join(',');
    if (this._lastLightsList === lightsKey) return;
    this._lastLightsList = lightsKey;

    if (lights.length === 0) return;

    this._refreshSceneAssignment();

    const groupByFloors = this._config.group_by_floors === true;
    const groupByAreas = this._config.group_by_areas === true;
    const activeIds = new Set(lights);

    // Main heading — every mode
    this._reconcileMainHeading(lights);

    if (groupByFloors) {
      const floorGroups = this._groupByFloors(lights);
      const activeFloorKeys = new Set<string>();
      const activeAreaKeys = new Set<string>();

      for (const group of floorGroups) {
        const floorKey = this._getFloorDomKey(group.floorId);
        activeFloorKeys.add(floorKey);
        this._reconcileHeadingCard(
          `floor-heading-${floorKey}`,
          this._floorHeadingCards,
          floorKey,
          this._buildHeadingConfig(group.lights, { label: group.floorName, icon: group.floorIcon, level: 'floor' })
        );

        if (groupByAreas) {
          // Area blocks nested under this floor
          const areas = this._groupByAreas(group.lights);
          for (const area of areas) {
            const areaKey = this._getAreaDomKey(area.areaId);
            const compositeKey = `${floorKey}__${areaKey}`;
            activeAreaKeys.add(compositeKey);
            this._reconcileHeadingCard(
              this._getAreaSlotId('area-heading', floorKey, areaKey),
              this._areaHeadingCards,
              compositeKey,
              this._buildHeadingConfig(area.lights, { label: area.areaName, level: 'area', roomPath: area.roomPath })
            );
            this._reconcileLightsGrid(this._getAreaSlotId('area-grid', floorKey, areaKey), area.lights);
          }
        } else {
          this._reconcileLightsGrid(`floor-grid-${floorKey}`, group.lights);
        }
      }

      this._cleanupHeadingCards(this._floorHeadingCards, activeFloorKeys);
      if (groupByAreas) this._cleanupHeadingCards(this._areaHeadingCards, activeAreaKeys);
      this._cleanupLightsPools(activeIds);
      return;
    }

    if (groupByAreas) {
      // Area-only mode (no floor super-grouping)
      const areas = this._groupByAreas(lights);
      const activeAreaKeys = new Set<string>();
      for (const area of areas) {
        const areaKey = this._getAreaDomKey(area.areaId);
        activeAreaKeys.add(areaKey);
        this._reconcileHeadingCard(
          this._getAreaSlotId('area-heading', null, areaKey),
          this._areaHeadingCards,
          areaKey,
          this._buildHeadingConfig(area.lights, { label: area.areaName, level: 'area', roomPath: area.roomPath })
        );
        this._reconcileLightsGrid(this._getAreaSlotId('area-grid', null, areaKey), area.lights);
      }
      this._cleanupHeadingCards(this._areaHeadingCards, activeAreaKeys);
      this._cleanupLightsPools(activeIds);
      return;
    }

    // Flat mode (no grouping)
    this._reconcileLightsGrid('grid', lights);
    this._cleanupLightsPools(activeIds);
  }

  getCardSize(): number {
    const lights = this._getRelevantLights();
    return Math.ceil(lights.length / 3) + 1;
  }
}

customElements.define('simon42-lights-group-card', Simon42LightsGroupCard);
