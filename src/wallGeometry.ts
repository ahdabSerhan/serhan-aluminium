// Points on the wall photo are kept in percent of the photo (x of its width, y of its height).
export interface Pt {
  x: number;
  y: number;
}

// The opening's corners, clockwise from top-left.
export type Quad = [Pt, Pt, Pt, Pt];

const clampPct = (v: number) => Math.min(95, Math.max(5, v));

// A starting opening in the middle of the photo, shaped like the chosen design.
export function centredQuad(widthCm: number, heightCm: number, photoRatio: number): Quad {
  let w = 56;
  let h = w * (heightCm / widthCm) * photoRatio;
  if (h > 70) {
    w *= 70 / h;
    h = 70;
  }
  const [l, t] = [clampPct(50 - w / 2), clampPct(48 - h / 2)];
  const [r, b] = [clampPct(50 + w / 2), clampPct(48 + h / 2)];
  return [{ x: l, y: t }, { x: r, y: t }, { x: r, y: b }, { x: l, y: b }];
}

// --- Perspective: CSS matrix that maps a w×h box onto four corners ---

type M3 = number[];

const adj = (m: M3): M3 => [
  m[4] * m[8] - m[5] * m[7], m[2] * m[7] - m[1] * m[8], m[1] * m[5] - m[2] * m[4],
  m[5] * m[6] - m[3] * m[8], m[0] * m[8] - m[2] * m[6], m[2] * m[3] - m[0] * m[5],
  m[3] * m[7] - m[4] * m[6], m[1] * m[6] - m[0] * m[7], m[0] * m[4] - m[1] * m[3],
];

const mulMM = (a: M3, b: M3): M3 =>
  [0, 1, 2].flatMap((i) => [0, 1, 2].map((j) => a[3 * i] * b[j] + a[3 * i + 1] * b[3 + j] + a[3 * i + 2] * b[6 + j]));

const mulMV = (m: M3, v: number[]) => [0, 1, 2].map((i) => m[3 * i] * v[0] + m[3 * i + 1] * v[1] + m[3 * i + 2] * v[2]);

function basisToPoints(p: number[]): M3 {
  const m = [p[0], p[2], p[4], p[1], p[3], p[5], 1, 1, 1];
  const v = mulMV(adj(m), [p[6], p[7], 1]);
  return mulMM(m, [v[0], 0, 0, 0, v[1], 0, 0, 0, v[2]]);
}

// The 3×3 projective map that sends the four src points onto the four dst points.
function homography(src: Pt[], dst: Pt[]): M3 {
  const flat = (q: Pt[]) => q.flatMap((c) => [c.x, c.y]);
  return mulMM(basisToPoints(flat(dst)), adj(basisToPoints(flat(src))));
}

function project(m: M3, p: Pt): Pt {
  const [x, y, w] = mulMV(m, [p.x, p.y, 1]);
  return { x: x / w, y: y / w };
}

// The CSS transform (origin top-left) that warps a w×h element onto the given pixel corners.
export function perspectiveMatrix(w: number, h: number, corners: Pt[]) {
  const t = homography([{ x: 0, y: 0 }, { x: w, y: 0 }, { x: w, y: h }, { x: 0, y: h }], corners);
  const n = t.map((v) => v / t[8]);
  return `matrix3d(${[n[0], n[3], 0, n[6], n[1], n[4], 0, n[7], 0, 0, 1, 0, n[2], n[5], 0, n[8]].join(',')})`;
}

// --- Measuring the opening against a sheet of paper of known size on the same wall ---

export const PAPER_MM: [number, number] = [297, 210]; // A4, long side first

export interface Measurement {
  width: number; // cm
  height: number; // cm
  error: number; // cm, how far one slightly misplaced corner can move the result
}

// True when the corners go round clockwise and every corner turns the same way.
function isConvex(q: Pt[]) {
  return q.every((a, i) => {
    const [b, c] = [q[(i + 1) % 4], q[(i + 2) % 4]];
    return (b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x) > 0;
  });
}

const sub = (a: Pt, b: Pt): Pt => ({ x: a.x - b.x, y: a.y - b.y });
const avg = (a: Pt, b: Pt): Pt => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
const UNIT: Pt[] = [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 }];

// Width and height in cm of the opening, or null when the marked shapes make no sense.
// The opening is a rectangle, so its corners undo the perspective; the sheet only gives the scale.
function measureOnce(opening: Quad, paper: Quad, ratio: number) {
  if (!isConvex(opening) || !isConvex(paper)) return null;

  // The sheet's long side is the one that looks longer in the photo (percent → same units first).
  const len = (a: Pt, b: Pt) => Math.hypot((b.x - a.x) * ratio, b.y - a.y);
  const landscape = len(paper[0], paper[1]) + len(paper[3], paper[2]) >= len(paper[0], paper[3]) + len(paper[1], paper[2]);
  const [l1, l2] = landscape ? PAPER_MM : [PAPER_MM[1], PAPER_MM[0]];

  // In the opening's own square, the wall is just stretched: x by the width, y by the height.
  const toSquare = homography(opening, UNIT);
  const [a, b, c, d] = paper.map((p) => project(toSquare, p));
  const across = avg(sub(b, a), sub(c, d));
  const down = avg(sub(d, a), sub(c, b));

  // Each sheet edge has a known length, which is linear in width² and height².
  const det = across.x ** 2 * down.y ** 2 - across.y ** 2 * down.x ** 2;
  if (Math.abs(det) < 1e-12) return null;
  const w2 = (l1 ** 2 * down.y ** 2 - l2 ** 2 * across.y ** 2) / det;
  const h2 = (l2 ** 2 * across.x ** 2 - l1 ** 2 * down.x ** 2) / det;
  if (!(w2 > 0 && h2 > 0)) return null;
  return { width: Math.sqrt(w2) / 10, height: Math.sqrt(h2) / 10 };
}

// Measures the opening and estimates the error by nudging every marked corner by `nudge` (percent).
export function measureOpening(opening: Quad, paper: Quad, ratio: number, nudge: Pt): Measurement | null {
  const base = measureOnce(opening, paper, ratio);
  if (!base) return null;
  let error = 0;
  for (const shape of ['opening', 'paper'] as const) {
    for (let i = 0; i < 4; i++) {
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const moved = [...(shape === 'opening' ? opening : paper)] as Quad;
        moved[i] = { x: moved[i].x + dx * nudge.x, y: moved[i].y + dy * nudge.y };
        const m = shape === 'opening' ? measureOnce(moved, paper, ratio) : measureOnce(opening, moved, ratio);
        if (m) error = Math.max(error, Math.abs(m.width - base.width), Math.abs(m.height - base.height));
      }
    }
  }
  return { width: Math.round(base.width), height: Math.round(base.height), error: Math.max(1, Math.ceil(error)) };
}

// A starting A4 sheet, standing upright around the given point.
export function centredPaper(centre: Pt, ratio: number): Quad {
  const halfW = 3;
  const halfH = (halfW * ratio * PAPER_MM[0]) / PAPER_MM[1];
  return [
    { x: centre.x - halfW, y: centre.y - halfH },
    { x: centre.x + halfW, y: centre.y - halfH },
    { x: centre.x + halfW, y: centre.y + halfH },
    { x: centre.x - halfW, y: centre.y + halfH },
  ];
}
