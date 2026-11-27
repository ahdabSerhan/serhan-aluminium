import { SPECIAL_COLOURS, type Config, type OpeningType } from './config/options';

export interface Rates {
  perSqm: Record<OpeningType, number | null>;
  tintedGlassPerSqm: number | null;
  specialColourPct: number | null;
}

export const areaOf = (cfg: Config) => (cfg.width * cfg.height) / 10_000;

// Price of one unit, or null until the workshop sets a rate for its type.
export function priceOf(cfg: Config, rates: Rates): number | null {
  const base = rates.perSqm[cfg.type];
  if (base == null) return null;
  const glassExtra = cfg.glass === 'clear' ? 0 : rates.tintedGlassPerSqm ?? 0;
  const colourFactor = SPECIAL_COLOURS.includes(cfg.colour) ? 1 + (rates.specialColourPct ?? 0) / 100 : 1;
  return Math.round(areaOf(cfg) * (base + glassExtra) * colourFactor);
}

export const formatMoney = (value: number, lang: string) =>
  new Intl.NumberFormat(lang === 'he' ? 'he-IL' : 'en-IL', { style: 'currency', currency: 'ILS', maximumFractionDigits: 0 }).format(value);
