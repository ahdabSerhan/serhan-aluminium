import type { SeriesId } from './options';

// The workshop's own installation photos, named k<series>-<n>.jpg in src/assets.
const FILES = import.meta.glob<string>('../assets/k*-*.jpg', { eager: true, import: 'default' });

// Photo order within a series follows the number in the file name.
const order = (path: string) => Number(path.match(/-(\d+)\.jpg$/)![1]);

export const SERIES_PHOTOS: Partial<Record<SeriesId, string[]>> = {};
for (const path of Object.keys(FILES).sort((a, b) => order(a) - order(b))) {
  const series = path.match(/k(\d+)-\d+\.jpg$/)![1] as SeriesId;
  (SERIES_PHOTOS[series] ??= []).push(FILES[path]);
}

// One installation photo of a series, for project cards.
export const seriesPhoto = (series: SeriesId, index: number) => SERIES_PHOTOS[series]![index];
