// ====================================================================
// VIEW STRATEGY — CLIMATE (reactive group cards)
// ====================================================================
// One section per status group (heating / cooling / idle / off), each
// holding a simon42-climate-group-card that regroups the thermostats on
// every relevant state change (#546). Grouping at generate() time would
// freeze the sections until the page is reloaded: generate() only runs
// on load and on registry changes, never on state changes.
// ====================================================================

import type { HomeAssistant } from '../types/homeassistant';
import type { LovelaceViewConfig, LovelaceSectionConfig } from '../types/lovelace';
import type { Simon42StrategyConfig } from '../types/strategy';
import { Registry } from '../Registry';
import { densePlacement } from '../utils/view-builder';
import { summaryHiddenAreas } from '../utils/area-utils';
import { CLIMATE_GROUPS } from '../utils/climate-state-utils';

// Moved to climate-state-utils (shared with the group card); still exported here
export { buildAreaGroupedClimateCards } from '../utils/climate-state-utils';

class Simon42ViewClimateStrategy extends HTMLElement {
  static async generate(config: { config?: Simon42StrategyConfig }, hass: HomeAssistant): Promise<LovelaceViewConfig> {
    // Registers simon42-climate-group-card before HA renders the view. Loaded
    // here rather than from the entry point, which must stay tiny (5 s
    // registration timeout); its chunks are already in memory at this point.
    await import('../cards/ClimateGroupCard');
    // Ensure Registry is initialized (idempotent — no-op if already done)
    Registry.initialize(hass, config.config || {});
    const strategyConfig: Simon42StrategyConfig = config.config || {};
    // Hidden overview areas stay in the view unless hide_hidden_areas_in_summaries
    // is set (#428) — same set the climate summary tile counts
    const hiddenAreas = summaryHiddenAreas(strategyConfig);

    const sections: LovelaceSectionConfig[] = CLIMATE_GROUPS.map((group) => ({
      type: 'grid',
      cards: [
        {
          type: 'custom:simon42-climate-group-card',
          group_type: group,
          config: config.config,
          ...(strategyConfig.group_climate_by_areas === true ? { group_by_areas: true } : {}),
          ...(hiddenAreas ? { hidden_areas: hiddenAreas } : {}),
        },
      ],
    }));

    return { type: 'sections', ...densePlacement(strategyConfig), sections };
  }
}

customElements.define('ll-strategy-simon42-view-climate', Simon42ViewClimateStrategy);
