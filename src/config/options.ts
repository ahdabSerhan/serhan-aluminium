export type OpeningType = 'slidingDoor' | 'slidingWindow' | 'casement' | 'fixed';
export type GlassId = 'clear' | 'grey' | 'bronze' | 'frosted';
export type DivisionId = 'none' | 'bars' | 'grid';
export type SeriesId = '7600' | '7400' | '5600' | '2600' | '1600';

export interface Config {
  type: OpeningType;
  series: SeriesId;
  width: number; // cm
  height: number; // cm
  panels: number;
  colour: string;
  glass: GlassId;
  division: DivisionId;
}

type Range = [min: number, max: number];

export interface TypeSpec {
  id: OpeningType;
  panelChoices: number[];
  width: Range;
  height: Range;
  defaults: Pick<Config, 'width' | 'height' | 'panels'>;
  movable: boolean;
}

export const TYPES: TypeSpec[] = [
  { id: 'slidingDoor', panelChoices: [2, 3, 4], width: [160, 600], height: [200, 350], defaults: { width: 280, height: 240, panels: 2 }, movable: true },
  { id: 'slidingWindow', panelChoices: [2, 3, 4], width: [100, 400], height: [80, 180], defaults: { width: 180, height: 130, panels: 2 }, movable: true },
  { id: 'casement', panelChoices: [1, 2], width: [50, 260], height: [60, 170], defaults: { width: 140, height: 140, panels: 2 }, movable: true },
  { id: 'fixed', panelChoices: [1, 2, 3], width: [40, 400], height: [60, 300], defaults: { width: 120, height: 260, panels: 1 }, movable: false },
];

export const typeSpec = (id: OpeningType): TypeSpec => TYPES.find((t) => t.id === id)!;

export interface SeriesSpec {
  id: SeriesId;
  name: string;
  types: OpeningType[];
  frameFace: number; // visible outer frame width, metres
  sashFace: number; // visible sash width, metres
  sashMax: Partial<Record<OpeningType, { width: number; height: number }>>; // cm, per sash
  size?: { width: Range; height: Range }; // cm, overall; replaces the product's range for very large systems
}

// Klil systems sold by the workshop. Sash limits are Klil's published recommendations;
// the 7400 sash width (32 mm) is Klil's figure, the other profile widths are approximate.
export const SERIES: SeriesSpec[] = [
  {
    id: '7600',
    name: 'Bauhaus 7600',
    types: ['slidingDoor', 'slidingWindow', 'fixed'],
    frameFace: 0.05,
    sashFace: 0.04,
    sashMax: { slidingDoor: { width: 140, height: 350 }, slidingWindow: { width: 140, height: 270 } },
  },
  {
    id: '7400',
    name: 'ZEROLINE L 7400',
    types: ['slidingDoor'],
    frameFace: 0.025,
    sashFace: 0.032,
    sashMax: { slidingDoor: { width: 150, height: 350 } },
  },
  {
    id: '5600',
    name: 'Bauhaus 5600',
    types: ['casement'],
    frameFace: 0.05,
    sashFace: 0.045,
    sashMax: { casement: { width: 130, height: 170 } },
  },
  // Lift-and-slide for very large openings: Klil publishes sashes up to 369 × 430 cm and 400 kg.
  // Kept last so older proposal links, which store the series by position, still open correctly.
  {
    id: '2600',
    name: 'Bauhaus 2600',
    types: ['slidingDoor'],
    frameFace: 0.06,
    sashFace: 0.05,
    sashMax: { slidingDoor: { width: 369, height: 430 } },
    size: { width: [200, 1100], height: [193, 430] },
  },
  // Minimal sliding window: sash hidden in a 55 mm frame, 18 mm interlock; Klil allows 120 × 140 or 80 × 180 per sash.
  {
    id: '1600',
    name: 'Bauhaus 1600',
    types: ['slidingWindow'],
    frameFace: 0.055,
    sashFace: 0.018,
    sashMax: { slidingWindow: { width: 120, height: 180 } },
  },
];

export const seriesSpec = (id: SeriesId): SeriesSpec => SERIES.find((s) => s.id === id) ?? SERIES[0];
export const seriesFor = (type: OpeningType) => SERIES.filter((s) => s.types.includes(type));

// Size range for this design: the product's range, capped by the series' sash limits.
export function sizeLimits(cfg: Pick<Config, 'type' | 'series' | 'panels'>): { width: Range; height: Range } {
  const series = seriesSpec(cfg.series);
  const range = series.size ?? typeSpec(cfg.type);
  const sash = series.sashMax[cfg.type];
  if (!sash) return { width: range.width, height: range.height };
  return {
    width: [range.width[0], Math.min(range.width[1], sash.width * cfg.panels)],
    height: [range.height[0], Math.min(range.height[1], sash.height)],
  };
}

// Klil colour palette with Klil's colour codes; the hex values are screen approximations.
export const COLOURS = [
  { id: 'black', code: '66', hex: '#1d1d1f', metal: 0.45, rough: 0.5 },
  { id: 'white', code: '001', hex: '#f2f2ef', metal: 0.15, rough: 0.6 },
  { id: 'darkGrey', code: '40', hex: '#4a4d51', metal: 0.45, rough: 0.5 },
  { id: 'warmGrey', code: '34', hex: '#8a847b', metal: 0.4, rough: 0.5 },
  { id: 'brown', code: '56', hex: '#4b3a2d', metal: 0.4, rough: 0.55 },
] as const;

export const GLASS: Record<GlassId, { hex: string; opacity: number; rough: number }> = {
  clear: { hex: '#e3e6e8', opacity: 0.14, rough: 0.05 },
  grey: { hex: '#39434b', opacity: 0.5, rough: 0.05 },
  bronze: { hex: '#6b4a2a', opacity: 0.45, rough: 0.05 },
  frosted: { hex: '#ffffff', opacity: 0.8, rough: 0.9 },
};

export const DIVISIONS: DivisionId[] = ['none', 'bars', 'grid'];

const clamp = (v: number, [min, max]: Range) => Math.min(max, Math.max(min, v));

// Repairs any design (old links, saved proposals, presets) so every field is valid.
export function normalise(cfg: Partial<Config> & Pick<Config, 'type'>): Config {
  const spec = typeSpec(cfg.type);
  const series = seriesFor(cfg.type).some((s) => s.id === cfg.series) ? cfg.series! : seriesFor(cfg.type)[0].id;
  const panels = spec.panelChoices.includes(cfg.panels ?? 0) ? cfg.panels! : spec.defaults.panels;
  const limits = sizeLimits({ type: cfg.type, series, panels });
  return {
    type: cfg.type,
    series,
    panels,
    width: clamp(cfg.width ?? spec.defaults.width, limits.width),
    height: clamp(cfg.height ?? spec.defaults.height, limits.height),
    colour: COLOURS.some((c) => c.id === cfg.colour) ? cfg.colour! : COLOURS[0].id,
    glass: cfg.glass && cfg.glass in GLASS ? cfg.glass : 'clear',
    division: cfg.division && DIVISIONS.includes(cfg.division) ? cfg.division : 'none',
  };
}

export const DEFAULT_CONFIG: Config = normalise({ type: 'slidingDoor' });

export const ROOMS = ['living', 'kitchen', 'bedroom', 'bathroom', 'office', 'other'] as const;
export type RoomId = (typeof ROOMS)[number];

// Colour ids that carry the workshop's special-colour surcharge; empty until the workshop sets them.
export const SPECIAL_COLOURS: string[] = [];
