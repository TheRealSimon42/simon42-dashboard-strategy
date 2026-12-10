// ============================================================================
// climate-card fixture — drive simon42-climate-group-card without a DOM
// ============================================================================
// Tests run in Node (no DOM). Lit only starts its update cycle once an
// element is connected, so the tests call the lifecycle hook the card uses
// (willUpdate with the previous hass) themselves, exactly as Lit would on a
// `card.hass = …` assignment. The caller stubs HTMLElement (with
// dispatchEvent) and customElements before importing the card module and
// passes the captured card class in.
// ============================================================================

import type { HomeAssistant } from '../../src/types/homeassistant';
import type { LovelaceCardConfig, LovelaceViewConfig } from '../../src/types/lovelace';

export interface ClimateCardInternals {
  hass?: HomeAssistant;
  hidden: boolean;
  setConfig(config: Record<string, unknown>): void;
  willUpdate(changed: Map<string, unknown>): void;
  _entities: string[];
  _buildCardConfigs(): LovelaceCardConfig[];
}

export type ClimateCardClass = new () => ClimateCardInternals;

/** Assign hass like HA does and run the card's update hook. */
export function feedHass(card: ClimateCardInternals, hass: HomeAssistant): void {
  const old = card.hass;
  card.hass = hass;
  card.willUpdate(new Map<string, unknown>([['hass', old]]));
}

export function makeClimateCard(
  Card: ClimateCardClass,
  config: Record<string, unknown>,
  hass: HomeAssistant
): ClimateCardInternals {
  const card = new Card();
  card.setConfig(config);
  feedHass(card, hass);
  return card;
}

/**
 * What the climate view shows: every section's group card rendered with
 * `hass`, sections whose card hides itself left out (HA hides a section
 * whose only card is hidden). Same shape the view generated statically
 * before #546: one card list per visible section.
 */
export function renderClimateView(
  view: LovelaceViewConfig,
  Card: ClimateCardClass,
  hass: HomeAssistant
): LovelaceCardConfig[][] {
  const rendered: LovelaceCardConfig[][] = [];
  for (const section of view.sections ?? []) {
    const cards: LovelaceCardConfig[] = [];
    let visible = false;
    for (const cardConfig of section.cards ?? []) {
      if (cardConfig.type !== 'custom:simon42-climate-group-card') {
        cards.push(cardConfig);
        visible = true;
        continue;
      }
      const card = makeClimateCard(Card, cardConfig, hass);
      if (card.hidden) continue;
      visible = true;
      cards.push(...card._buildCardConfigs());
    }
    if (visible) rendered.push(cards);
  }
  return rendered;
}
