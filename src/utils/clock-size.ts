// ====================================================================
// Clock size of the overview clock card (#520)
// ====================================================================
// Values match HA's clock card (`clock_size` in hui-clock-card-editor:
// small | medium | large). The strategy always rendered 'small', which
// stays the default so existing dashboards look unchanged.
// ====================================================================

export const CLOCK_SIZES = ['small', 'medium', 'large'] as const;
export type ClockSize = (typeof CLOCK_SIZES)[number];
export const DEFAULT_CLOCK_SIZE: ClockSize = 'small';

/** Configured clock size, falling back to 'small' for missing or unknown values. */
export function resolveClockSize(config: { clock_size?: string }): ClockSize {
  const value = config.clock_size;
  return CLOCK_SIZES.find((size) => size === value) ?? DEFAULT_CLOCK_SIZE;
}
