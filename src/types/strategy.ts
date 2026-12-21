// ====================================================================
// Simon42 Dashboard Strategy Types
// ====================================================================
// All configuration and data types specific to the simon42 strategy.
// These types cover the YAML config schema and internal data structures
// used throughout the strategy codebase.
// ====================================================================

// -- Section Ordering -------------------------------------------------
// SectionKey and DEFAULT_SECTIONS_ORDER are derived from the section
// registry (single source of truth) and re-exported here so existing
// imports keep working. See src/sections/section-registry.ts.

import type { SectionKey } from '../sections/section-registry';
import type { LovelaceViewBackgroundConfig } from './lovelace';

export type { SectionKey, SectionMeta } from '../sections/section-registry';
export { DEFAULT_SECTIONS_ORDER } from '../sections/section-registry';

/**
 * A section key in user-facing config: either a built-in SectionKey or a
 * user-defined custom_sections[].key. The `string & {}` keeps the built-in
 * literals in IDE autocomplete while still accepting arbitrary keys.
 */
export type SectionOrderKey = SectionKey | (string & {});

/** Keys for section headings that can be hidden via hidden_section_headings */
export type HeadingKey =
  | 'overview'
  | 'summaries'
  | 'favorites'
  | 'custom_cards'
  | 'areas'
  | 'areas_other'
  | 'weather'
  | 'energy'
  | 'plants'
  | 'agenda'
  | 'todos'
  | 'persons'
  | 'vacuums'
  | 'maintenance';

export const ALL_HEADING_KEYS: HeadingKey[] = [
  'overview',
  'summaries',
  'favorites',
  'custom_cards',
  'areas',
  'areas_other',
  'weather',
  'energy',
  'plants',
  'agenda',
  'todos',
  'persons',
  'vacuums',
  'maintenance',
];

// -- Stack Ordering (per-area room view) ------------------------------

export type StackKey =
  | 'ups'
  | 'energy'
  | 'cameras'
  | 'lights'
  | 'locks'
  | 'climate'
  | 'covers'
  | 'covers_curtain'
  | 'covers_window'
  | 'media'
  | 'scenes'
  | 'vacuums'
  | 'switches'
  | 'buttons'
  | 'misc'
  | 'automations'
  | 'scripts'
  | 'room_pins';

export const DEFAULT_STACKS_ORDER: StackKey[] = [
  'ups',
  'energy',
  'cameras',
  'lights',
  'locks',
  'climate',
  'covers',
  'covers_curtain',
  'covers_window',
  'media',
  'scenes',
  'vacuums',
  'switches',
  'buttons',
  'misc',
  'automations',
  'scripts',
  'room_pins',
];

// -- Main Strategy Config ---------------------------------------------

export interface Simon42StrategyConfig {
  // Global toggles
  show_weather?: boolean; // default: true
  show_weather_forecast_card?: boolean; // (legacy) default: true — set false
  // to keep the `weather` section + heading but omit the built-in card.
  // Equivalent to `weather_presentation: 'none'`; superseded by it but still
  // honoured for backwards-compatibility when no explicit weather_presentation
  // is set.
  weather_presentation?: WeatherPresentation; // default: 'forecast_daily'.
  // Picks which built-in weather card the section renders. Use 'none' to omit
  // the built-in card and supply your own via custom_cards target=weather
  // (e.g. clock-weather-card, mini-weather, custom radar widget).
  show_pollen_card?: boolean; // default: false — DWD Pollenflug card below
  // the weather card (requires the HACS `dwd_pollenflug` integration;
  // sensors discovered by platform + state_today_desc attribute, editor
  // only offers the toggle when the integration is present)
  weather_sensors?: WeatherSensorConfig[]; // optional inline icon+value row
  // rendered at the top of the weather section. Useful for displaying local
  // outdoor sensors (temperature, humidity, wind, pressure...) alongside or
  // in place of the built-in forecast card.
  show_energy?: boolean; // default: true
  show_energy_distribution_card?: boolean; // default: true — same behaviour for
  // the energy section: false keeps the section so custom_cards can render
  // here without the built-in energy-distribution card alongside
  show_search_card?: boolean; // default: false
  /**
   * Which kind of search affordance to render when show_search_card is true.
   * - 'custom' (default): the existing custom:search-card from HACS — true
   *   inline search input, but needs custom:search-card + card-tools installed.
   * - 'tip': a small HA-native markdown card hinting the global search shortcut
   *   (Cmd/Ctrl+E). No HACS dependency. Less powerful but works out of the box.
   */
  search_card_variant?: 'custom' | 'tip';
  show_summary_views?: boolean; // default: false
  show_room_views?: boolean; // default: false
  /** User-defined tab order: list of view paths (summary views, area ids,
   * custom view paths). The overview always stays first; unlisted views
   * follow in default order behind the listed ones; unknown paths are ignored.
   * Takes precedence over custom_views[].after_view. Default: unset. */
  views_order?: string[];
  group_by_floors?: boolean; // default: false
  show_covers_summary?: boolean; // default: true
  show_covers_view?: boolean; // default: false — keep the /covers view
  // available even when show_covers_summary is off (#391, battery pattern)
  show_partially_open_covers?: boolean; // default: false
  covers_closed_position?: number; // default: unset — HA's state decides. 1–99: an
  // open cover at or below this position (0 = shut) counts as closed in the covers
  // view and the covers summary (#549); awnings and windows are exempt
  group_covers_by_floors?: boolean; // default: false
  group_covers_by_areas?: boolean; // default: false — group covers by area
  // inside the covers group card (area headings nest under floor headings when
  // group_covers_by_floors is also on). Gives bare cover names ("Window") their
  // area context like the security view (#406)
  group_covers_by_state?: boolean; // default: true — false lists every cover of a
  // category (covers, awnings, windows) in one combined group card instead of
  // open / partially open / closed (#444); floor and area grouping still apply
  nested_cover_groups?: boolean; // default: false — covers view only: cover
  // groups (entity_id / group_entities attribute) as expandable blocks with
  // their members nested inside, like nested_light_groups (#536)
  show_clock_card?: boolean; // default: true
  clock_size?: 'small' | 'medium' | 'large'; // default: 'small' — size of the overview clock card
  show_light_summary?: boolean; // default: true
  show_light_view?: boolean; // default: false — keep the /lights view
  // available even when show_light_summary is off (#391, battery pattern)
  group_lights_by_floors?: boolean; // default: false
  group_lights_by_areas?: boolean; // default: false — group lights by area
  // inside the lights group card (area headings nest under floor headings when
  // group_lights_by_floors is also on). Gives bare light names their area
  // context like the security view (#406)
  nested_light_groups?: boolean; // default: false
  nested_light_groups_collapsed_in_rooms?: boolean; // default: false — start
  // nested light groups collapsed in room views too (the lights view already
  // starts them collapsed). Only matters with nested_light_groups (#544)
  light_group_scene_chips_in_rooms?: boolean; // default: false (opt-in, #503 —
  // a light group's scenes as chips directly underneath it, in room views
  // only. Works with and without nested_light_groups. Only groups that can
  // render colour temperature get them; a dimmable-only group would show
  // every scene identically, so it gets none)
  lights_sort_by?: 'last_changed' | 'name'; // default: 'last_changed' —
  // 'name' sorts lights alphabetically by friendly name (#168, from PR #250)
  show_security_summary?: boolean; // default: true
  show_security_view?: boolean; // default: false — keep the /security view
  // available even when show_security_summary is off (#391, battery pattern)
  show_battery_summary?: boolean; // default: true
  show_battery_view?: boolean; // default: false — keep the /batteries view
  // available even when show_battery_summary is off (#315: badge deep-links)
  show_maintenance_summary?: boolean; // default: false — admin-flavoured
  // "Wartung" summary tile + /maintenance view: pending updates, unavailable
  // devices, critical batteries, HA repairs (built-in card, HA >= 2026.3)
  hide_maintenance_summary_when_ok?: boolean; // default: false — opt-in
  // (#426): the maintenance tile hides itself while it has nothing to report
  // and comes back with the first pending item. Off by default so the 2/4-
  // column summary rows keep their shape
  maintenance_visible_users?: string[]; // default: [] = everyone. HA user ids
  // that see the maintenance tile + nav tab (native Lovelace user condition).
  // Display logic only — NOT a security boundary; the view stays reachable
  // by URL for everyone
  maintenance_ignored_entities?: string[]; // default: [] — entity ids the
  // maintenance tile + view skip when scanning for UNAVAILABLE entities
  // (deliberately powered-off devices, seasonal hardware, …). Pending
  // updates and critical batteries are unaffected. Ignored entries that
  // are unavailable right now are counted and shown as "N ignored" so
  // real outages never vanish silently (#395)
  maintenance_ignored_devices?: string[]; // default: [] — same for whole
  // devices (device ids; covers every entity of the device)
  show_maintenance_activity?: boolean; // default: true — logbook (24h) in
  // the maintenance view sidebar, scoped to exactly the entities the view
  // surfaces (pending updates, unavailable devices, critical batteries);
  // auto-hides without the logbook integration or when nothing's wrong
  show_video_tips?: boolean; // default: true — "Expertentipps" in the
  // maintenance view (sidebar): curated simon42 videos matched to the
  // installed integrations (static list in the bundle, no runtime fetch,
  // long-form only, setup videos vanish once the integration is installed);
  // each tip dismissable per browser via localStorage
  show_climate_summary?: boolean; // default: false
  show_climate_view?: boolean; // default: false — keep the /climate view
  // available even when show_climate_summary is off (#391, battery pattern)
  group_climate_by_areas?: boolean; // default: false — group thermostats by
  // area inside each status section (heating/cooling/idle/off): area
  // sub-headings (tap → room view) plus a trailing "no area" bucket (#467)
  show_camera_view?: boolean; // default: false — opt-in CCTV view (/cameras):
  // one block per camera device with spotlight tile, Reolink PTZ pad,
  // recordings deep-link and optional LLM Vision event timelines
  show_camera_events?: boolean; // default: false — LLM Vision timelines on
  // the CCTV view. Deliberately opt-in even when LLM Vision is installed:
  // the llmvision-card re-fetches its events API on EVERY hass update
  // (no debounce) — three timelines can hammer HA on busy systems
  show_cameras_in_security?: boolean; // default: false — lean camera cards
  // in the security view (à la HA's security panel); the heading links to
  // the CCTV view when show_camera_view is enabled
  group_security_by_areas?: boolean; // default: false — HA-security-panel
  // style: one stacked section per floor with per-area subtitle headings
  // (tap → room view) and the activity log pinned as right-hand sidebar.
  // Off = classic category layout with the activity log as a section
  security_open_first?: boolean; // default: false — only with
  // group_security_by_areas: a leading "open / active" section lists the
  // currently open/unlocked/triggered entities per area, the area blocks
  // below keep the rest. Reactive via HA visibility conditions (#427)
  hide_hidden_areas_in_security?: boolean; // default: false — by default the
  // security view shows ALL security entities and cameras, including those in
  // areas hidden via areas_display.hidden (#410: hiding an area card must not
  // silently drop its locks/contacts from the security view). true = filter
  // hidden areas out of BOTH security layouts AND the camera blocks
  // (security + CCTV view). Room views and the overview stay unaffected
  // either way
  hide_hidden_areas_in_summaries?: boolean; // default: false — hiding an
  // area on the overview only removes its area card; its lights, covers and
  // thermostats stay in the lights/covers/climate views and in the summary
  // tile counts (some users hide a storeroom card but still want its light
  // counted, #428). true = leave those areas out there as well — flat and
  // area-grouped lights/covers views, the climate view and the three tile
  // counts. Security keeps its own hide_hidden_areas_in_security; batteries
  // and maintenance are untouched (a low battery in a hidden area is still
  // a maintenance fact)
  show_security_activity?: boolean; // default: true — activity log in the
  // security view (24h logbook over security entities + persons, like
  // HA's security panel); auto-hides when logbook is not loaded
  security_activity_position?: 'start' | 'end'; // default: 'start' —
  // where the activity section renders (category layout only; the
  // area-grouped layout always uses the sidebar). Entities labeled
  // `no_seclog` are excluded from the log while staying visible in the
  // security sections themselves
  hidden_cameras?: string[]; // default: [] — camera entity_ids excluded
  // from the security AND camera (CCTV) views; room views deliberately
  // unaffected. For hiding everywhere use the no_dboard label or the
  // per-area camera filter
  hide_mobile_app_batteries?: boolean; // default: false
  hide_battery_notes_entities?: boolean; // default: false
  battery_ignored_entities?: string[]; // default: [] — battery entity ids left
  // out of the batteries tile/view AND the maintenance tile/view (critical
  // batteries). Same shared collector (getBatteryEntities), so all four agree
  battery_ignored_devices?: string[]; // default: [] — same for whole devices
  // (device ids, incl. child devices)
  battery_critical_threshold?: number; // default: 20
  battery_low_threshold?: number; // default: 50
  show_area_in_battery_view?: boolean; // default: false
  group_batteries_by_areas?: boolean; // default: false — group batteries by
  // area inside each status section (critical/low/good): area sub-headings with
  // a trailing "no area" bucket. Takes precedence over show_area_in_battery_view
  // (the name prefix is suppressed when grouping is on, #406)
  unavailable_batteries_bucket?: 'critical' | 'good'; // default: 'good' (follow-up to #248)
  show_locks_in_rooms?: boolean; // default: false
  show_vacuums_section_in_rooms?: boolean; // default: false (vacuums & mowers stay under Misc, like HA's areas strategy)
  show_switches_section_in_rooms?: boolean; // default: false (switches & plugs stay under Misc; opt-in combined section, #376)
  switches_read_only_in_rooms?: boolean; // default: false (switch/plug tiles in room views show state only — no tap/icon/hold action, #542)
  show_buttons_in_rooms?: boolean; // default: false (button/input_button entities as own "Buttons" block in room views, tap presses, #535)
  show_media_volume_in_rooms?: boolean; // default: false (volume slider on media player tiles in room views, only players with volume_set + volume_level, #605)
  show_automations_in_rooms?: boolean; // default: false
  show_scripts_in_rooms?: boolean; // default: false
  show_ups_in_rooms?: boolean; // default: false (opt-in, #310 section convention)
  show_energy_in_rooms?: boolean; // default: false (opt-in — power/energy/water/gas sensors as own room block)
  show_cameras_in_rooms?: boolean; // default: true
  show_cover_controls_in_rooms?: boolean; // default: true (opt-out — batch open/stop/close badges on room cover headings, #413; window/door/gate/garage sections never get them)
  show_scenes_section_in_rooms?: boolean; // default: true (opt-out — the room's
  // flat "Scenes" tile block. Turn it off when light_group_scene_chips_in_rooms
  // already puts every scene next to the light group it belongs to, #503)
  camera_live_toggle?: boolean; // default: false — wrapper card with play/stop button instead of the classic picture cards
  show_window_contacts_in_rooms?: boolean; // default: true (opt-out — set false to hide window contact badges)
  show_door_contacts_in_rooms?: boolean; // default: true (opt-out — set false to hide door contact badges)
  show_garage_door_contacts_in_rooms?: boolean; // default: false (opt-in — garage door contact badges, device_class garage_door)
  show_switches_on_areas?: boolean; // default: false
  area_display_type?: AreaDisplayType; // default: compact
  show_alerts_on_areas?: boolean; // default: false
  show_window_alerts_on_areas?: boolean; // default: false
  energy_link_dashboard?: boolean; // default: true
  hide_unavailable_entities?: boolean; // default: false
  /**
   * Design (#188): theme name stamped on every view (native per-view
   * `theme` key). Views that set their own theme (custom view YAML) win.
   * Omit = HA default / user profile theme.
   */
  theme?: string;
  /**
   * Design (#188): background stamped on every view (native per-view
   * `background` key, HA schema). Only applied when `image` is set;
   * views with their own background (custom view YAML) win.
   */
  background?: LovelaceViewBackgroundConfig;
  /**
   * #562: the area picture (HA area settings) as background of its room
   * view, with the options of `background` above. Default false. Areas
   * without a picture keep the global background.
   */
  area_picture_background_in_rooms?: boolean;
  /**
   * Per-section conditional visibility. Keyed by SectionKey. When set, the
   * section is only rendered when hass.states[entity].state === state.
   * Example: { agenda: { entity: 'calendar.workday_sensor', state: 'on' } }
   * → agenda section only on workdays.
   */
  section_visibility?: Record<string, { entity: string; state: string }>;
  hide_unavailable_in_rooms?: boolean; // default: true (skip unavailable in room views)
  /**
   * Per-room conditional visibility. Keyed by area_id. When set, the room
   * view (and its corresponding nav tab) is only rendered when
   * hass.states[entity].state === state. Useful for guest-mode rooms,
   * seasonal rooms (garden in winter), etc.
   *
   * The overview's area cards section is NOT affected — only the per-area
   * room views and nav tabs.
   */
  room_visibility?: Record<string, { entity: string; state: string }>;
  /** Per-view native Lovelace visibility, keyed by view path. Missing = all
   * users; an explicit empty array = no users. Display logic only — the view
   * stays reachable via its URL. Also applied to the view's overview entry
   * points (summary tiles, area cards) as runtime user conditions. */
  view_visible_users?: Record<string, string[]>;
  /** Per-overview-section native Lovelace visibility, keyed by SectionKey or
   * custom section key. Same semantics as view_visible_users: missing = all
   * users, empty array = no users. Display logic only. */
  section_visible_users?: Record<string, string[]>;
  show_person_badges?: boolean; // default: true — set false to suppress the
  // auto-generated person chip badges (useful when supplying replacement
  // badges via custom_badges)
  person_badge_layout?: 'minimal' | 'with_state' | 'with_state_and_time'; // default: 'with_state'
  power_badge_entity?: string; // default: unset (no badge). Pick a sensor (e.g. main grid power in W).
  show_unavailable_alert_badge?: boolean; // default: false (auto-hides at zero)
  show_now_playing_badge?: boolean; // default: false (auto-hides when nothing's playing)
  show_sun_badge?: boolean; // default: false (requires HA sun integration / sun.sun entity)
  show_updates_badge?: boolean; // default: false (auto-hides at zero pending)
  show_plants_section?: boolean; // default: false (auto-hides anyway if no plants)
  show_agenda_section?: boolean; // default: false (auto-hides when no calendars)
  agenda_calendar_entities?: string[]; // default: [] → all visible calendars
  show_todos_section?: boolean; // default: false (auto-hides when no todos)
  todos_entities?: string[]; // default: [] → all visible todo.* entities
  hide_completed_todos?: boolean; // default: false — hide completed items in
  // the generated native todo-list cards
  show_persons_section?: boolean; // default: false (auto-hides when no persons)
  show_vacuums_section?: boolean; // default: false (auto-hides without vacuum/mower)
  show_maintenance_section?: boolean; // default: false (auto-hides when nothing pending)

  // Layout
  sections_order?: SectionOrderKey[]; // default: DEFAULT_SECTIONS_ORDER + custom keys
  summaries_columns?: 2 | 4; // default: 2
  hidden_section_headings?: HeadingKey[]; // default: []
  dense_section_placement?: boolean; // default: false — fill grid gaps in all generated sections views
  overview_max_columns?: number; // default: 3 — max section columns of the overview (1..10)

  // Favorites display
  favorites_show_state?: boolean; // default: false
  favorites_hide_last_changed?: boolean; // default: false
  room_pins_show_state?: boolean; // default: false
  room_pins_hide_last_changed?: boolean; // default: false
  room_pins_first?: boolean; // default: false (pins render as last section in the room)

  // Special entities
  alarm_entity?: string;
  control_entities?: string[]; // switch/input_boolean entities rendered as
  // tap-to-toggle tiles in the clock/alarm row of the overview (#441).
  // Default: unset = feature off, overview unchanged.
  house_mode_entity?: string; // input_select/select helper rendered as a
  // select-options dropdown tile directly above the alarm panel on the
  // overview (#414). The strategy never creates the helper — the user
  // defines the modes themselves. Default: unset = feature off.
  weather_entity?: string; // explicit weather entity for the weather section;
  // defaults to the first visible weather.* entity when omitted. Falls back
  // to auto-discovery if the configured entity is unavailable at render time.
  favorite_entities?: string[];
  room_pin_entities?: string[];
  security_extra_entities?: string[];
  light_favorite_entities?: string[]; // light.* glance row on overview (#176)

  // Area management
  use_default_area_sort?: boolean; // default: false
  areas_display?: AreasDisplay;
  areas_options?: Record<string, AreaOptions>;

  // Custom views
  custom_views?: CustomView[];

  // Custom cards (shown as own section on overview)
  custom_cards?: CustomCard[];
  custom_cards_heading?: string;
  custom_cards_icon?: string;

  // Custom sections — user-declared section blocks (heading + card list).
  // Each entry's `key` works in sections_order, as custom_cards
  // target_section and in section_visibility. See CustomSection below.
  custom_sections?: CustomSection[];

  // Custom badges (shown in header next to person chips)
  custom_badges?: CustomBadge[];
}

// -- Area Management --------------------------------------------------

export type AreaDisplayType = 'compact' | 'picture';

export interface AreasDisplay {
  hidden?: string[];
  order?: string[];
  nav_items?: string[];
}

export interface AreaOptions {
  /** Overrides the global area_display_type for this overview card. */
  display_type?: AreaDisplayType;
  groups_options?: Record<string, GroupOptions>;
  /** User-declared sections for this area's room view (top/bottom) */
  custom_sections?: AreaCustomSection[];
  stacks_order?: StackKey[]; // default: DEFAULT_STACKS_ORDER
}

export interface GroupOptions {
  hidden?: string[];
  order?: string[];
  additional?: string[]; // Extra entities to include (used by badges group)
  names_visible?: string[]; // Override show_name to true (used by badges group)
  names_hidden?: string[]; // Override show_name to false (used by badges group)
  selected?: string[]; // Auto-detected sensors explicitly ticked in the editor (badges group, #534)
  [key: string]: unknown;
}

// -- Weather Presentation ---------------------------------------------

/**
 * Selects the built-in weather card variant rendered in the weather
 * section. Setting 'none' suppresses the built-in card entirely so a
 * custom_cards entry with target_section='weather' can stand alone.
 *
 * - `forecast_daily`       — `weather-forecast` with `forecast_type: daily`
 * - `forecast_hourly`      — `weather-forecast` with `forecast_type: hourly`
 * - `forecast_twice_daily` — `weather-forecast` with `forecast_type: twice_daily`
 * - `tile`                 — HA core `tile` card bound to the weather entity
 * - `none`                 — omit built-in card; section keeps heading + slot
 */
export type WeatherPresentation = 'forecast_daily' | 'forecast_hourly' | 'forecast_twice_daily' | 'tile' | 'none';

// -- Weather Sensors --------------------------------------------------

/**
 * Inline sensor display in the weather section header. Rendered as an
 * icon + value (+ optional unit) using a markdown card with text_only.
 * The value is read via a template, so the entity's live state is used.
 */
export interface WeatherSensorConfig {
  /** Entity id, e.g. `sensor.outdoor_temperature`. Required. */
  entity: string;
  /** MDI icon to show before the value. Default: `mdi:gauge`. */
  icon?: string;
  /** Unit string appended to the value, e.g. `"°C"` or `"km/h"`. */
  unit?: string;
  /** Round the numeric value to N decimals. Omit to show raw state. */
  round?: number;
  /**
   * Hide the entry while its live state is numeric zero or `off` — e.g. a
   * rain-rate sensor that should only show up while it is raining. Omit
   * (default) to always render the sensor. Evaluated inside the markdown
   * template at runtime, so it follows state changes without regenerating.
   */
  hide_when?: 'zero_or_off';
}

// -- Custom Views -----------------------------------------------------

export interface CustomView {
  /** View title shown in the navigation */
  title?: string;
  /** URL path for the view */
  path?: string;
  /** MDI icon for the view tab */
  icon?: string;
  /** Raw YAML string entered by the user in the editor */
  yaml?: string;
  /** Parsed Lovelace view config (generated from yaml) */
  parsed_config?: Record<string, any> | null;
  /** YAML parse error message, if any */
  _yaml_error?: string;
  /**
   * Reference mode (#169): url_path of the source dashboard whose view is
   * embedded at generate time. `'lovelace'` = the default dashboard (its
   * real url_path is null; safe as sentinel because HA requires a hyphen
   * in custom dashboard url_paths). When set, `yaml`/`parsed_config` are
   * ignored for this view.
   */
  ref_dashboard?: string;
  /** Reference mode: view path in the source dashboard, or the stringified view index for views without a path */
  ref_view?: string;
  /**
   * Position anchor (#377): path of the view after which this custom view
   * is inserted in the tab order (e.g. an area_id for "between two rooms").
   * Unset or unknown path = appended at the end (previous behavior).
   */
  after_view?: string;
}

// -- Custom Badges ----------------------------------------------------

export interface CustomBadge {
  /** Raw YAML string entered by the user in the editor */
  yaml?: string;
  /** Parsed Lovelace badge config (generated from yaml) */
  parsed_config?: Record<string, any> | null;
  /** YAML parse error message, if any */
  _yaml_error?: string;
}

// -- Custom Cards -----------------------------------------------------

export interface CustomCard {
  /** Optional title shown as heading above the card */
  title?: string;
  /** Target section where this card appears (default: 'custom_cards').
   *  Accepts built-in SectionKeys AND user-defined custom_sections[].key. */
  target_section?: SectionOrderKey;
  /** Placement inside a built-in target section (#514): 'top' puts the card
   *  at the start of the section (overview: directly before the summaries),
   *  'bottom' (default) appends it. Ignored for the custom_cards section and
   *  for custom_sections. */
  position?: 'top' | 'bottom';
  /** Raw YAML string entered by the user in the editor */
  yaml?: string;
  /** Parsed Lovelace card config (generated from yaml) */
  parsed_config?: Record<string, any> | null;
  /** YAML parse error message, if any */
  _yaml_error?: string;
}

// -- Custom Sections ----------------------------------------------------
// User-declared overview sections — the lightweight extension hook between
// "inject a card into an existing section" (custom_cards) and "add a whole
// nav view" (custom_views). The section's `key` behaves like a built-in
// SectionKey: it works in sections_order, as custom_cards.target_section
// and in section_visibility rules.
//
// Stability contract (documented in the README):
// - keys colliding with built-in sections are dropped (built-in wins for
//   CURRENT built-ins). Should a FUTURE release introduce a built-in with
//   the same key, the user's custom section keeps winning — config
//   stability beats the new feature. Docs recommend a personal prefix.
// - duplicate keys: first entry wins
// - the section auto-hides when it has no cards (own or assigned)
// - the YAML is a complete section config (type: grid + cards) and is
//   passthrough — the contract is Lovelace's section schema, not ours.
//   Bare cards/card lists are accepted and wrapped (see CustomSections.ts).

export interface CustomSectionBase {
  /** LEGACY (pre-beta.12 configs): heading text — only honored when the
   *  YAML is a bare card/card list; complete-section YAML carries its own
   *  heading card. No editor UI anymore. */
  heading?: string;
  /** LEGACY: MDI icon for the synthesized heading card (see heading) */
  icon?: string;
  /** Raw YAML string entered by the user in the editor — a complete
   *  section config (`type: grid` + `cards:`); a bare card or list of
   *  cards is also accepted and wrapped into a grid section */
  yaml?: string;
  /** Parsed YAML (derived from yaml) — section object, card object or
   *  card array; normalized in sections/CustomSections.ts at build time */
  parsed_config?: unknown;
  /** YAML parse error message, if any */
  _yaml_error?: string;
}

/** Overview-level custom section (positioned via its key). */
export interface CustomSection extends CustomSectionBase {
  /** Required unique key — must not collide with a built-in SectionKey */
  key: string;
}

/** Room-level custom section (areas_options.{areaId}.custom_sections).
 *  Positioned relative to the generated room sections — no key needed
 *  until the room stack order becomes configurable (Sortier-Konzept). */
export interface AreaCustomSection extends CustomSectionBase {
  /** Placement relative to the auto-generated room sections (default: 'bottom') */
  position?: 'top' | 'bottom';
}

// -- Room Entities (entity collections per area) ----------------------

export interface RoomEntities {
  lights: string[];
  covers: string[];
  covers_curtain: string[];
  covers_window: string[];
  scenes: string[];
  climate: string[];
  media_player: string[];
  /** vacuum + lawn_mower domains — mowers share the group (editor toggles, order, room section) */
  vacuum: string[];
  fan: string[];
  /** humidifier domain — covers both humidifier and dehumidifier devices */
  humidifier: string[];
  /** valve domain (HA 2024+) — irrigation, gas, water shutoff */
  valve: string[];
  /** water_heater domain — boilers, heat pumps */
  water_heater: string[];
  switches: string[];
  /** button + input_button domains — only filled with show_buttons_in_rooms (#535) */
  buttons: string[];
  locks: string[];
  automations: string[];
  scripts: string[];
  cameras: string[];
  ups: string[];
  energy: string[];
  [key: string]: string[];
}

// -- Sensor Entities (sensor types discovered per area) ---------------

export interface SensorEntities {
  temperature: string[];
  humidity: string[];
  pm1: string[];
  pm25: string[];
  pm10: string[];
  co2: string[];
  voc: string[];
  radon: string[];
  motion: string[];
  occupancy: string[];
  illuminance: string[];
  absolute_humidity: string[];
  soil_moisture: string[];
  battery: string[];
  window: string[];
  door: string[];
  garage_door: string[];
  smoke: string[];
  gas: string[];
  heat: string[];
}

// -- Person Data (used in overview badges) ----------------------------

export interface PersonData {
  entity_id: string;
  name: string;
  state: string;
  isHome: boolean;
}

// -- Summary Types (used by summary cards) ----------------------------

export type SummaryType = 'lights' | 'covers' | 'security' | 'batteries' | 'climate';

// -- Resolved Area (internal, enriched area for rendering) ------------

export interface ResolvedArea {
  area_id: string;
  name: string;
  icon: string | null;
  floor_id: string | null;
  floor_name: string | null;
  floor_level: number | null;
  entities: RoomEntities;
  sensors: SensorEntities;
  temperature_entity_id: string | null;
  humidity_entity_id: string | null;
}

// -- Floor Group (areas grouped by floor) -----------------------------

export interface FloorGroup {
  floor_id: string | null;
  floor_name: string;
  floor_level: number | null;
  floor_icon: string | null;
  areas: ResolvedArea[];
}

// -- Strategy Generate Result -----------------------------------------

export interface StrategyDashboardConfig {
  title?: string;
  views: StrategyViewConfig[];
}

export interface StrategyViewConfig {
  title?: string;
  path?: string;
  icon?: string;
  type?: string;
  subview?: boolean;
  max_columns?: number;
  dense_section_placement?: boolean;
  badges?: Record<string, any>[];
  header?: Record<string, any>;
  sections?: Record<string, any>[];
  cards?: Record<string, any>[];
  strategy?: { type: string; [key: string]: any };
}
