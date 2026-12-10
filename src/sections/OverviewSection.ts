// ====================================================================
// Overview Section Builder
// ====================================================================
// Ported from dist/utils/simon42-section-builder.js (createOverviewSection)
// with full TypeScript types.
// Creates the "Übersicht" section with clock, alarm, search, summaries,
// and favorites.
// ====================================================================

import type { HomeAssistant } from '../types/homeassistant';
import type { Simon42StrategyConfig, CustomCard } from '../types/strategy';
import type { LovelaceCardConfig, LovelaceSectionConfig } from '../types/lovelace';
import { localize } from '../utils/localize';
import { getViewVisibleUsers, userVisibilityConditions, unionVisibleUsers } from '../utils/view-visibility';
import { summaryHiddenAreas } from '../utils/area-utils';
import { tileStateContentOptions } from '../utils/tile-state-content';
import { resolveClockSize, type ClockSize } from '../utils/clock-size';

/**
 * Spreadable user-visibility for a summary tile: the tile is the overview
 * entry point of its target view, so it follows the view's
 * view_visible_users rule (native runtime condition — display logic, not
 * a security boundary). No rule → no visibility key at all.
 */
function tileUserVisibility(config: Simon42StrategyConfig, viewPath: string): Partial<LovelaceCardConfig> {
  const conditions = userVisibilityConditions(getViewVisibleUsers(config, viewPath));
  return conditions ? { visibility: conditions } : {};
}

export interface OverviewSectionParams {
  someSensorId: string | null;
  showSearchCard: boolean;
  config: Simon42StrategyConfig;
  hass: HomeAssistant;
  /** Custom cards with position: top (#514), placed directly before the summaries */
  topCards?: LovelaceCardConfig[];
}

/**
 * Creates the overview section with summaries, clock, optional alarm,
 * optional search card, and favorites.
 */
/**
 * Pure builder for the optional house-mode block (#414): a localized
 * heading plus a full-width tile with HA's native `select-options`
 * dropdown for a user-defined input_select/select helper. The strategy
 * never creates the helper — the user defines the modes themselves.
 * Returns [] when no helper is configured (feature off by default).
 */
export function createHouseModeCards(config: Simon42StrategyConfig): LovelaceCardConfig[] {
  const houseModeEntity = config.house_mode_entity;
  if (!houseModeEntity) return [];
  return [
    {
      type: 'tile',
      entity: houseModeEntity,
      hide_state: true,
      vertical: false,
      features: [{ type: 'select-options' }],
      features_position: 'inline',
      grid_options: { columns: 'full' },
    },
  ];
}

/** Domains a control tile may toggle on tap (#441). Deliberately narrow:
 *  a one-tap toggle on a lock, cover or alarm would be a safety risk. */
const CONTROL_DOMAINS = ['switch', 'input_boolean'];

/**
 * The configured control entities (#441) that can be rendered: only
 * switch/input_boolean, known to HA (state or registry entry), each once,
 * in the configured order. YAML may contain anything, so filter here.
 */
export function resolveControlEntities(config: Simon42StrategyConfig, hass: HomeAssistant): string[] {
  const result: string[] = [];
  for (const entityId of config.control_entities ?? []) {
    if (result.includes(entityId)) continue;
    // String(): hand-written YAML may contain non-string list items
    if (!CONTROL_DOMAINS.includes(String(entityId).split('.').at(0) ?? '')) continue;
    if (Object.hasOwn(hass.states, entityId) || Object.hasOwn(hass.entities, entityId)) result.push(entityId);
  }
  return result;
}

/**
 * Clock, alarm and control tiles (#441) as one row. Only used when at least
 * one control tile is configured — without controls the overview keeps its
 * previous output unchanged. Three cards share the row as thirds (tiles
 * vertical, two rows high, so names stay readable; layout from PR #442);
 * otherwise every card is half width and the grid wraps, a single card
 * takes the full width. The clock keeps the configured clock_size (#520).
 */
function createPrimaryRow(
  clockSize: ClockSize | null,
  alarmEntity: string | undefined,
  controlEntities: string[]
): LovelaceCardConfig[] {
  const row: LovelaceCardConfig[] = [];
  if (clockSize) row.push({ type: 'clock', clock_size: clockSize, show_seconds: false });
  if (alarmEntity) row.push({ type: 'tile', entity: alarmEntity, vertical: false });
  for (const entityId of controlEntities) {
    row.push({
      type: 'tile',
      entity: entityId,
      vertical: false,
      tap_action: { action: 'toggle' },
      hold_action: { action: 'more-info' },
    });
  }

  // Thirds only with the small clock (or none): a medium/large clock
  // overflows a third of the section width.
  if (row.length === 3 && (clockSize === null || clockSize === 'small')) {
    return row.map((card) => ({
      ...card,
      ...(card.type === 'tile' ? { vertical: true } : {}),
      grid_options: { columns: 4, rows: 2 },
    }));
  }
  const columns = row.length === 1 ? 'full' : 6;
  return row.map((card) => ({ ...card, grid_options: { columns } }));
}

export function createOverviewSection(data: OverviewSectionParams): LovelaceSectionConfig | null {
  const { showSearchCard, config, hass } = data;
  const topCards = data.topCards ?? [];
  const showClockCard = config.show_clock_card !== false;
  const hidden = new Set(config.hidden_section_headings || []);

  // Check if alarm entity is configured
  const alarmEntity = config.alarm_entity;
  const clockSize = resolveClockSize(config);
  const controlEntities = resolveControlEntities(config, hass);

  const cards: LovelaceCardConfig[] = [];

  // Only show "Übersicht" heading if clock, alarm, controls or house mode is visible
  if (
    (showClockCard || alarmEntity || controlEntities.length > 0 || config.house_mode_entity) &&
    !hidden.has('overview')
  ) {
    cards.push({
      type: 'heading',
      heading: localize('sections.overview'),
      heading_style: 'title',
      icon: 'mdi:overscan',
    });
  }

  if (controlEntities.length > 0) {
    // Control tiles (#441) share the row with clock and alarm
    cards.push(...createPrimaryRow(showClockCard ? clockSize : null, alarmEntity, controlEntities));
  } else if (showClockCard) {
    if (alarmEntity) {
      // Clock and alarm panel side-by-side
      cards.push({
        type: 'clock',
        clock_size: clockSize,
        show_seconds: false,
      });
      cards.push({
        type: 'tile',
        entity: alarmEntity,
        vertical: false,
      });
    } else {
      // Clock only, full width
      cards.push({
        type: 'clock',
        clock_size: clockSize,
        show_seconds: false,
        grid_options: {
          columns: 'full',
        },
      });
    }
  } else if (alarmEntity) {
    // No clock, but alarm panel full width
    cards.push({
      type: 'tile',
      entity: alarmEntity,
      vertical: false,
      grid_options: {
        columns: 'full',
      },
    });
  }

  // House-mode selector (#414) — inline dropdown tile directly below the
  // clock/alarm row, also when neither clock nor alarm is shown.
  cards.push(...createHouseModeCards(config));

  // Add search card if enabled. Two variants: the HACS-installed
  // custom:search-card (default, inline input) or a native markdown hint
  // pointing at HA's built-in global search (no external dependency).
  if (showSearchCard) {
    const variant = config.search_card_variant === 'tip' ? 'tip' : 'custom';
    if (variant === 'tip') {
      cards.push({
        type: 'markdown',
        content:
          '### 🔍 ' + localize('editor.search_card_tip_title') + '\n\n' + localize('editor.search_card_tip_body'),
        grid_options: { columns: 'full' },
      });
    } else {
      cards.push({
        type: 'custom:search-card',
        grid_options: { columns: 'full' },
      });
    }
  }

  // Custom cards with position: top (#514) — after clock/house mode/search,
  // before the summaries block.
  cards.push(...topCards);

  // Summaries columns (default: 2)
  const summariesColumns = config.summaries_columns || 2;
  const showCoversSummary = config.show_covers_summary !== false;
  const showLightSummary = config.show_light_summary !== false;
  const showSecuritySummary = config.show_security_summary !== false;
  const showBatterySummary = config.show_battery_summary !== false;
  const showClimateSummary = config.show_climate_summary === true;
  const showMaintenanceSummary = config.show_maintenance_summary === true;
  // Opt-in (#426): the maintenance tile hides itself at count 0 (runtime
  // check inside SummaryCard). Only meaningful with the tile enabled.
  const hideMaintenanceWhenOk = showMaintenanceSummary && config.hide_maintenance_summary_when_ok === true;

  // Build summary cards based on config. Each tile carries the
  // view_visible_users rule of the view it deep-links to (entry-point
  // parity with the nav tab); ruleFor mirrors the tiles for the
  // union conditions on the heading and the stack rows below.
  const summaryCards: LovelaceCardConfig[] = [];
  const summaryRules: (string[] | undefined)[] = [];
  function pushSummary(viewPath: string, card: LovelaceCardConfig): void {
    summaryCards.push({ ...card, ...tileUserVisibility(config, viewPath) });
    summaryRules.push(getViewVisibleUsers(config, viewPath));
  }

  // Lights/covers/climate tiles skip hidden overview areas only with
  // hide_hidden_areas_in_summaries (#428) — the key is omitted otherwise so
  // the tiles count exactly what their views list.
  const hiddenAreas = summaryHiddenAreas(config);
  const hiddenAreasConfig = hiddenAreas ? { hidden_areas: hiddenAreas } : {};

  if (showLightSummary) {
    pushSummary('lights', {
      type: 'custom:simon42-summary-card',
      summary_type: 'lights',
      areas_options: config.areas_options || {},
      ...(config.hide_unavailable_entities === true ? { hide_unavailable_entities: true } : {}),
      ...hiddenAreasConfig,
    });
  }

  if (showCoversSummary) {
    pushSummary('covers', {
      type: 'custom:simon42-summary-card',
      summary_type: 'covers',
      areas_options: config.areas_options || {},
      ...(config.hide_unavailable_entities === true ? { hide_unavailable_entities: true } : {}),
      ...hiddenAreasConfig,
      ...(config.covers_closed_position !== undefined ? { closed_position: config.covers_closed_position } : {}),
    });
  }

  if (showSecuritySummary) {
    pushSummary('security', {
      type: 'custom:simon42-summary-card',
      summary_type: 'security',
      areas_options: config.areas_options || {},
      ...(config.hide_unavailable_entities === true ? { hide_unavailable_entities: true } : {}),
    });
  }

  if (showBatterySummary) {
    pushSummary('batteries', {
      type: 'custom:simon42-summary-card',
      summary_type: 'batteries',
      areas_options: config.areas_options || {},
      hide_mobile_app_batteries: config.hide_mobile_app_batteries,
      hide_battery_notes_entities: config.hide_battery_notes_entities,
      battery_critical_threshold: config.battery_critical_threshold,
      ...(config.battery_ignored_entities ? { battery_ignored_entities: config.battery_ignored_entities } : {}),
      ...(config.battery_ignored_devices ? { battery_ignored_devices: config.battery_ignored_devices } : {}),
      ...(config.hide_unavailable_entities === true ? { hide_unavailable_entities: true } : {}),
    });
  }

  if (showClimateSummary) {
    pushSummary('climate', {
      type: 'custom:simon42-summary-card',
      summary_type: 'climate',
      areas_options: config.areas_options || {},
      ...(config.hide_unavailable_entities === true ? { hide_unavailable_entities: true } : {}),
      ...hiddenAreasConfig,
    });
  }

  if (showMaintenanceSummary) {
    pushSummary('maintenance', {
      type: 'custom:simon42-summary-card',
      summary_type: 'maintenance',
      areas_options: config.areas_options || {},
      // battery params mirror the batteries tile so both count the same set
      hide_mobile_app_batteries: config.hide_mobile_app_batteries,
      hide_battery_notes_entities: config.hide_battery_notes_entities,
      battery_critical_threshold: config.battery_critical_threshold,
      ...(config.battery_ignored_entities ? { battery_ignored_entities: config.battery_ignored_entities } : {}),
      ...(config.battery_ignored_devices ? { battery_ignored_devices: config.battery_ignored_devices } : {}),
      // ignore list for the unavailable scan (#395) — only when set, so
      // existing configs keep generating byte-identical card configs
      ...(config.maintenance_ignored_entities
        ? { maintenance_ignored_entities: config.maintenance_ignored_entities }
        : {}),
      ...(config.maintenance_ignored_devices
        ? { maintenance_ignored_devices: config.maintenance_ignored_devices }
        : {}),
      ...(hideMaintenanceWhenOk ? { hide_when_ok: true } : {}),
    });
  }

  // Wraps one row of tiles; the stack hides when every tile in it is
  // hidden for the current user (union rule), avoiding empty gaps.
  function pushRow(rowCards: LovelaceCardConfig[], rowRules: (string[] | undefined)[]): void {
    const rowConditions = userVisibilityConditions(unionVisibleUsers(rowRules));
    cards.push({
      type: 'horizontal-stack',
      cards: rowCards,
      ...(rowConditions ? { visibility: rowConditions } : {}),
    });
  }

  // Only show summaries heading and cards if at least one is enabled
  if (summaryCards.length > 0) {
    if (!hidden.has('summaries')) {
      // Heading hides for users who can't see ANY summary tile (union of
      // the tile rules; one unrestricted tile keeps it unconditional).
      const headingConditions = userVisibilityConditions(unionVisibleUsers(summaryRules));
      cards.push({
        type: 'heading',
        heading: localize('sections.summaries'),
        ...(headingConditions ? { visibility: headingConditions } : {}),
      });
    }

    // A self-hiding maintenance tile (#426) must not be the only card of a
    // stack row: a horizontal-stack whose every child is hidden keeps its
    // grid slot (0 px plus one row-gap), whereas hui-grid-section drops a
    // hidden standalone card from the grid entirely
    // (`.card:has(> *[hidden]) { display: none }`). So when the tile — always
    // pushed last — would sit alone in its row, emit it as a full-width grid
    // card instead: same look while visible, clean disappearance when hidden.
    // In a shared row the sibling tiles simply widen (flex: 1 1 0 in HA's
    // stack card).
    const maintenanceIndex = summaryCards.length - 1;
    const maintenanceAlone =
      hideMaintenanceWhenOk && (summariesColumns === 4 ? summaryCards.length === 1 : maintenanceIndex % 2 === 0);
    const stackCards = maintenanceAlone ? summaryCards.slice(0, maintenanceIndex) : summaryCards;
    const stackRules = maintenanceAlone ? summaryRules.slice(0, maintenanceIndex) : summaryRules;

    // Layout logic: adapt to number of cards
    if (summariesColumns === 4) {
      // 4 columns: all cards in a single row
      if (stackCards.length > 0) pushRow(stackCards, stackRules);
    } else {
      // 2 columns: split into rows of 2
      for (let i = 0; i < stackCards.length; i += 2) {
        pushRow(stackCards.slice(i, i + 2), stackRules.slice(i, i + 2));
      }
    }

    if (maintenanceAlone) {
      const maintenanceCard = summaryCards.at(maintenanceIndex);
      if (maintenanceCard) cards.push({ ...maintenanceCard, grid_options: { columns: 'full' } });
    }
  }

  // Light favorites — quick toggle row using HA's native glance card
  const lightFavs = (config.light_favorite_entities || []).filter(
    (id) => id.startsWith('light.') && Reflect.get(hass.states as Record<string, unknown>, id) !== undefined
  );
  if (lightFavs.length > 0) {
    cards.push({
      type: 'heading',
      heading: localize('sections.light_favorites'),
      icon: 'mdi:lightbulb-group',
    });
    cards.push({
      type: 'glance',
      show_name: true,
      show_icon: true,
      show_state: false,
      columns: Math.min(lightFavs.length, 5),
      entities: lightFavs.map((entityId) => ({
        entity: entityId,
        tap_action: { action: 'toggle' },
        hold_action: { action: 'more-info' },
      })),
      grid_options: { columns: 'full' },
    });
  }

  // Favorites section
  const favoriteEntities = (config.favorite_entities || []).filter((entityId) => hass.states[entityId] !== undefined);

  if (favoriteEntities.length > 0) {
    if (!hidden.has('favorites')) {
      cards.push({
        type: 'heading',
        heading: localize('sections.favorites'),
      });
    }

    const showState = config.favorites_show_state === true;
    const hideLastChanged = config.favorites_hide_last_changed === true;
    for (const entityId of favoriteEntities) {
      const domain = entityId.split('.')[0];
      const stateContentOptions = tileStateContentOptions(showState, hideLastChanged, domain);
      cards.push({
        type: 'tile',
        entity: entityId,
        show_entity_picture: true,
        vertical: false,
        ...stateContentOptions,
      });
    }
  }

  // If nothing built-in is visible, skip the entire section. Top cards alone
  // don't count: the assembly then keeps a heading-only anchor section and
  // places them there, like any other auto-hidden section (#429).
  if (cards.length === topCards.length) {
    return null;
  }

  return {
    type: 'grid',
    cards,
  };
}

/**
 * Creates a section for user-defined custom cards (from YAML config).
 * Returns null if no valid custom cards are configured.
 */
export function createCustomCardsSection(
  customCards: CustomCard[],
  heading?: string,
  icon?: string,
  hideHeading?: boolean
): LovelaceSectionConfig | null {
  const validCards = customCards.filter((c) => c.parsed_config);
  if (validCards.length === 0) return null;

  const cards: LovelaceCardConfig[] = hideHeading
    ? []
    : [{ type: 'heading', heading: heading || localize('sections.custom_cards'), icon: icon || 'mdi:cards' }];

  for (const card of validCards) {
    if (Array.isArray(card.parsed_config)) {
      cards.push(...card.parsed_config);
    } else {
      if (card.title) {
        cards.push({ type: 'heading', heading: card.title });
      }
      cards.push(card.parsed_config as LovelaceCardConfig);
    }
  }

  return { type: 'grid', cards };
}
