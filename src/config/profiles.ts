// Cross-sections of the aluminium profiles, drawn in a unit square.
// u runs from the outer edge (0) to the glass side (1); v from the back (0) to the front (1).
// To use a real Klil profile, trace its catalogue drawing into the same 0..1 points.
export type ProfilePoints = [u: number, v: number][];

// Outer frame: a solid body with a stepped lip toward the glass and a groove on the front face.
export const FRAME_PROFILE: ProfilePoints = [
  [0.04, 0], [0.62, 0], [0.62, 0.3], [0.97, 0.3], [1, 0.34], [1, 0.7], [0.97, 0.74],
  [0.62, 0.74], [0.62, 1], [0.38, 1], [0.36, 0.94], [0.32, 0.94], [0.3, 1], [0.04, 1],
  [0, 0.96], [0, 0.04],
];

// Sash: front and back lips with a rebate between them where the glass sits.
export const SASH_PROFILE: ProfilePoints = [
  [0.05, 0], [1, 0], [1, 0.32], [0.75, 0.32], [0.75, 0.68], [1, 0.68], [1, 1],
  [0.05, 1], [0, 0.95], [0, 0.05],
];

// How deep the glass sits inside the sash rebate, as a share of the sash face width.
export const GLASS_BITE = 0.25;
