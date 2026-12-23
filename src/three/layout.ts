import { seriesSpec, type Config } from '../config/options';

export const WALL_HEIGHT = 3.1;

// Room height for this opening: very tall lift-and-slide doors raise the ceiling to keep a lintel above them.
export function roomHeight(layout: { sill: number; H: number }) {
  return Math.max(WALL_HEIGHT, layout.sill + layout.H + 0.4);
}
const TRACK_GAP = 0.034;
const SWING = 1.35; // max casement angle, radians

export interface PanelLayout {
  width: number;
  closedX: number;
  stackX: number;
  z: number;
  hinge: -1 | 0 | 1; // -1 left hinge, 1 right hinge, 0 slides
  draggable: boolean;
}

export interface OpeningLayout {
  W: number;
  H: number;
  sill: number;
  depth: number;
  frameFace: number;
  sashFace: number;
  panelHeight: number;
  panels: PanelLayout[];
}

// Converts the customer's choices into metre positions for every part.
export function computeLayout(cfg: Config): OpeningLayout {
  const W = cfg.width / 100;
  const H = cfg.height / 100;
  const n = cfg.panels;
  const { frameFace: FRAME, sashFace: SASH } = seriesSpec(cfg.series);
  const isDoor = cfg.type === 'slidingDoor';
  const sliding = cfg.type === 'slidingDoor' || cfg.type === 'slidingWindow';
  const sill = isDoor ? 0 : Math.max(0.15, Math.min(0.95, WALL_HEIGHT - 0.35 - H));
  const overlap = sliding ? SASH : 0;
  const inner = W - 2 * FRAME;
  const width = (inner + (n - 1) * overlap) / n;
  const firstX = -inner / 2 + width / 2;

  const panels = Array.from({ length: n }, (_, i): PanelLayout => {
    const closedX = firstX + i * (width - overlap);
    return {
      width,
      closedX,
      stackX: sliding ? firstX : closedX,
      z: sliding ? (i - (n - 1) / 2) * TRACK_GAP : 0,
      hinge: cfg.type !== 'casement' ? 0 : i === 0 ? -1 : 1,
      draggable: cfg.type === 'casement' || (sliding && i > 0),
    };
  });

  return { W, H, sill, depth: Math.max(0.1, n * TRACK_GAP + 0.05), frameFace: FRAME, sashFace: SASH, panelHeight: H - 2 * FRAME, panels };
}

// Sliding panels travel on X; casement sashes swing on their hinge.
export function panelPose(p: PanelLayout, open: number) {
  if (p.hinge === 0) return { x: p.closedX + (p.stackX - p.closedX) * open, angle: 0, offset: 0 };
  return { x: p.closedX + (p.hinge * p.width) / 2, angle: p.hinge * open * SWING, offset: (-p.hinge * p.width) / 2 };
}

// How much one metre of horizontal drag changes a panel's openness.
export function dragGain(p: PanelLayout) {
  if (p.hinge !== 0) return p.hinge * 1.5;
  const travel = p.stackX - p.closedX;
  return travel === 0 ? 0 : 1 / travel;
}
