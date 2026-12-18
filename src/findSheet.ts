import type { Pt, Quad } from './wallGeometry';

const MAX_SIDE = 2000; // px; the photo is searched at this size at most
const TOLERANCE = 45; // how far a pixel's colour may drift from the tapped paper colour
const MIN_PIXELS = 60;
const MAX_SHARE = 0.15; // a sheet never covers more of the photo than this

// The photo's pixels, read once and small enough to search quickly.
export function readPixels(img: HTMLImageElement): ImageData {
  const scale = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(img.naturalWidth * scale);
  canvas.height = Math.round(img.naturalHeight * scale);
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return ctx.getImageData(0, 0, canvas.width, canvas.height);
}

// The corners of the light sheet under `at` (percent), clockwise from top-left, or null if none is clear.
export function findSheet(pixels: ImageData, at: Pt): Quad | null {
  const { width: w, height: h, data } = pixels;
  const seed = Math.round((at.y / 100) * (h - 1)) * w + Math.round((at.x / 100) * (w - 1));
  const [r0, g0, b0] = [data[seed * 4], data[seed * 4 + 1], data[seed * 4 + 2]];
  const close = (i: number) =>
    Math.max(Math.abs(data[i * 4] - r0), Math.abs(data[i * 4 + 1] - g0), Math.abs(data[i * 4 + 2] - b0)) <= TOLERANCE;

  // Grow the region of paper-coloured pixels from the tap, keeping its four diagonal extremes.
  const seen = new Uint8Array(w * h);
  const stack = [seed];
  seen[seed] = 1;
  const best = { tl: [Infinity, 0, 0], tr: [-Infinity, 0, 0], br: [-Infinity, 0, 0], bl: [Infinity, 0, 0] };
  let count = 0;
  while (stack.length) {
    const i = stack.pop()!;
    const [x, y] = [i % w, (i / w) | 0];
    if (++count > MAX_SHARE * w * h) return null;
    if (x + y < best.tl[0]) best.tl = [x + y, x, y];
    if (x - y > best.tr[0]) best.tr = [x - y, x + 1, y];
    if (x + y > best.br[0]) best.br = [x + y, x + 1, y + 1];
    if (x - y < best.bl[0]) best.bl = [x - y, x, y + 1];
    for (const n of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, y > 0 ? i - w : -1, y < h - 1 ? i + w : -1]) {
      if (n >= 0 && !seen[n] && close(n)) {
        seen[n] = 1;
        stack.push(n);
      }
    }
  }
  if (count < MIN_PIXELS) return null;

  const pct = ([, x, y]: number[]): Pt => ({ x: (x / w) * 100, y: (y / h) * 100 });
  return [pct(best.tl), pct(best.tr), pct(best.br), pct(best.bl)];
}
