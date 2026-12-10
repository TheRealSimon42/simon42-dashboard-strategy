// ====================================================================
// View Builder - Creates View Definitions
// ====================================================================

import type { LovelaceViewConfig, LovelaceBadgeConfig, LovelaceSectionConfig } from '../types/lovelace';
import { localize } from './localize';

/**
 * Opt-in dense placement for sections views: HA fills gaps in the grid
 * (masonry-like) instead of strictly following the section order.
 * Applied uniformly to all generated sections views.
 */
export function densePlacement(config?: { dense_section_placement?: boolean }): Partial<LovelaceViewConfig> {
  return config?.dense_section_placement === true ? { dense_section_placement: true } : {};
}

/** Default section column count of the overview (behaviour before #553). */
export const DEFAULT_OVERVIEW_MAX_COLUMNS = 3;
/**
 * Upper bound for overview_max_columns. HA's sections view itself only
 * requires >= 1; 10 is the range of HA's former view-editor slider and
 * keeps the editor field and hand-written YAML in a sensible range.
 */
export const MAX_OVERVIEW_MAX_COLUMNS = 10;

/**
 * Opt-in overview_max_columns (#553): integer 1..10, anything that is not a
 * finite number falls back to the default 3.
 */
export function overviewMaxColumns(config?: { overview_max_columns?: number }): number {
  const value = config?.overview_max_columns;
  if (typeof value !== 'number' || !Number.isFinite(value)) return DEFAULT_OVERVIEW_MAX_COLUMNS;
  return Math.min(MAX_OVERVIEW_MAX_COLUMNS, Math.max(1, Math.round(value)));
}

/**
 * Creates the main overview view.
 *
 * - Badges and header are only included when personBadges has entries.
 * - Type "sections" with max 3 columns (configurable via overview_max_columns).
 */
export function createOverviewView(
  sections: LovelaceSectionConfig[],
  personBadges: LovelaceBadgeConfig[],
  strategyConfig?: { dense_section_placement?: boolean; overview_max_columns?: number }
): LovelaceViewConfig {
  return {
    title: localize('views.overview'),
    path: 'home',
    icon: 'mdi:home',
    type: 'sections',
    max_columns: overviewMaxColumns(strategyConfig),
    ...densePlacement(strategyConfig),
    badges: personBadges.length > 0 ? personBadges : undefined,
    header:
      personBadges.length > 0
        ? {
            layout: 'center',
            badges_position: 'bottom',
            badges_wrap: 'wrap',
          }
        : undefined,
    sections,
  };
}
