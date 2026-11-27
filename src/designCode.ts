import { COLOURS, type Config } from './config/options';

const TYPE = { slidingDoor: 'SD', slidingWindow: 'SW', casement: 'CS', fixed: 'FX' };
const GLASS = { clear: 'CLR', grey: 'GRY', bronze: 'BRZ', frosted: 'FRS' };
const DIVISION = { none: 'N', bars: 'H', grid: 'G' };

const colourCode = (id: string) => COLOURS.find((c) => c.id === id)?.code ?? id;

// Short code the workshop can read back to rebuild the exact design, e.g. 7600-SD-280x240-2-C66-CLR-N.
export function designCode(cfg: Config) {
  return [cfg.series, TYPE[cfg.type], `${cfg.width}x${cfg.height}`, cfg.panels, `C${colourCode(cfg.colour)}`, GLASS[cfg.glass], DIVISION[cfg.division]].join('-');
}
