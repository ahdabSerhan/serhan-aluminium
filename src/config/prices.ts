import type { Rates } from '../pricing';

// The workshop's price list in shekels; null means "price on request".
export const WORKSHOP_RATES: Rates = {
  perSqm: { slidingDoor: null, slidingWindow: null, casement: null, fixed: null },
  tintedGlassPerSqm: null,
  specialColourPct: null,
};
