import { COLOURS, DIVISIONS, GLASS, ROOMS, SERIES, TYPES, normalise, typeSpec, type Config, type GlassId, type RoomId } from './config/options';

export interface SharedItem extends Config {
  room: RoomId;
  qty: number;
}

const PREFIX = 'p-';
const ITEM_GAP = '-n-';
const TYPE_CODES = ['sd', 'sw', 'cs', 'fx'];
const GLASS_IDS = Object.keys(GLASS) as GlassId[];

const clamp = (v: number, [min, max]: [number, number]) => Math.min(max, Math.max(min, v));

// A proposal travels in the link as letters, digits and hyphens only.
export function encodeProposal(items: SharedItem[]): string {
  const parts = items.map((item) =>
    [
      TYPE_CODES[TYPES.findIndex((t) => t.id === item.type)],
      item.width,
      item.height,
      item.panels,
      COLOURS.findIndex((c) => c.id === item.colour),
      GLASS_IDS.indexOf(item.glass),
      DIVISIONS.indexOf(item.division),
      ROOMS.indexOf(item.room),
      item.qty,
      SERIES.findIndex((s) => s.id === item.series),
    ].join('-'),
  );
  return PREFIX + parts.join(ITEM_GAP);
}

export const isProposalHash = (hash: string) => hash.startsWith(PREFIX);

// Rebuilds items from a link, dropping anything that does not validate.
export function decodeProposal(hash: string): SharedItem[] {
  return hash
    .slice(PREFIX.length)
    .split(ITEM_GAP)
    .flatMap((part): SharedItem[] => {
      const [code, ...rest] = part.split('-');
      const [w, h, n, colour, glass, division, room, qty, series] = rest.map(Number);
      const type = TYPES[TYPE_CODES.indexOf(code)];
      if (!type || (rest.length !== 8 && rest.length !== 9) || rest.some((v) => !Number.isInteger(Number(v)))) return [];
      const spec = typeSpec(type.id);
      if (!spec.panelChoices.includes(n) || !COLOURS[colour] || !GLASS_IDS[glass] || !DIVISIONS[division] || !ROOMS[room]) return [];
      const design = normalise({
        type: type.id,
        series: SERIES[series]?.id,
        width: w,
        height: h,
        panels: n,
        colour: COLOURS[colour].id,
        glass: GLASS_IDS[glass],
        division: DIVISIONS[division],
      });
      return [{ ...design, room: ROOMS[room], qty: clamp(qty, [1, 99]) }];
    });
}
