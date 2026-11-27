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

// The CSS transform (origin top-left) that warps a w×h element onto the given pixel corners.
export function perspectiveMatrix(w: number, h: number, corners: Pt[]) {
  const src = [0, 0, w, 0, w, h, 0, h];
  const dst = corners.flatMap((c) => [c.x, c.y]);
  const t = mulMM(basisToPoints(dst), adj(basisToPoints(src)));
  const n = t.map((v) => v / t[8]);
  return `matrix3d(${[n[0], n[3], 0, n[6], n[1], n[4], 0, n[7], 0, 0, 1, 0, n[2], n[5], 0, n[8]].join(',')})`;
}
