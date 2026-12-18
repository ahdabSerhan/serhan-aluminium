import { create } from 'zustand';
import { DEFAULT_CONFIG, normalise, type Config, type OpeningType, type RoomId } from './config/options';
import type { Lang } from './i18n';
import { WORKSHOP_RATES } from './config/prices';
import type { Rates } from './pricing';
import type { SharedItem } from './share';
import type { Quad } from './wallGeometry';

export type View = 'home' | 'designer';
export const VIEWS: View[] = ['home', 'designer'];
export type StageMode = '3d' | 'wall';

// The customer's wall photo and where the opening is on it, in percent of the photo.
export interface WallState {
  photo: string | null;
  ratio: number;
  quad: Quad | null;
  paper: Quad | null; // corners of an A4 sheet on the wall, when measuring from the photo
  approved: boolean; // the customer confirmed the opening and its size
  open: boolean; // shows the approved window open on the photo
  showDims: boolean; // dimension lines on the photo
}

export interface ProposalItem extends SharedItem {
  id: number;
}

interface Saved {
  items: ProposalItem[];
  rates: Rates;
  customer: string;
}

interface State extends Saved {
  lang: Lang;
  view: View;
  stageMode: StageMode;
  wall: WallState;
  config: Config;
  room: RoomId;
  isOpen: boolean;
  isExploded: boolean;
  hintSeen: boolean;
  approved: boolean;
  isShared: boolean;
  setLang: (lang: Lang) => void;
  setView: (view: View) => void;
  setStageMode: (stageMode: StageMode) => void;
  setWall: (part: Partial<WallState>) => void;
  showOnWall: () => void;
  openProduct: (preset: Pick<Config, 'type'> & Partial<Config>) => void;
  setType: (type: OpeningType) => void;
  patch: (part: Partial<Config>) => void;
  setRoom: (room: RoomId) => void;
  setOpen: (open: boolean) => void;
  setExploded: (exploded: boolean) => void;
  dismissHint: () => void;
  addItem: (qty?: number) => void;
  removeItem: (id: number) => void;
  setQty: (id: number, qty: number) => void;
  editItem: (id: number) => void;
  loadShared: (items: SharedItem[]) => void;
  setRates: (rates: Rates) => void;
  setCustomer: (customer: string) => void;
  approve: () => void;
}

const STORAGE_KEY = 'serhan-proposal';

// Storage can be missing or blocked, so every access is guarded.
function readSaved(): Partial<Saved> {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}') ?? {};
  } catch {
    return {};
  }
}

function writeSaved({ items, rates, customer }: Saved) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ items, rates, customer }));
  } catch {
    // Nothing to do: the proposal still works for this visit.
  }
}

let nextId = Date.now();

// The view named in the address on first load, so a #designer link opens the designer.
function initialView(): View {
  const hash = typeof window === 'undefined' ? '' : window.location.hash.slice(1);
  if (hash === 'designer' || hash === 'proposal' || hash.startsWith('p-')) return 'designer';
  return 'home';
}
const saved = readSaved();

export const useStore = create<State>((set) => ({
  lang: 'he',
  view: initialView(),
  stageMode: '3d',
  wall: { photo: null, ratio: 1.5, quad: null, paper: null, approved: false, open: false, showDims: true },
  config: DEFAULT_CONFIG,
  room: 'living',
  // Older saved designs may miss fields or use retired colours.
  items: (saved.items ?? []).map((i) => ({ ...i, ...normalise(i) })),
  rates: { ...WORKSHOP_RATES, ...saved.rates },
  customer: saved.customer ?? '',
  isOpen: false,
  isExploded: false,
  hintSeen: false,
  approved: false,
  isShared: false,
  setLang: (lang) => set({ lang }),
  // Every view starts with the door assembled.
  setView: (view) => {
    motion.explodeTarget = 0;
    set({ view, isExploded: false });
  },
  setStageMode: (stageMode) => set({ stageMode }),
  setWall: (part) => set((s) => ({ wall: { ...s.wall, ...part } })),
  showOnWall: () => set({ view: 'designer', stageMode: 'wall' }),
  openProduct: (preset) =>
    set({ view: 'designer', stageMode: '3d', isOpen: false, config: normalise({ ...preset }) }),
  setType: (type) => set((s) => ({ isOpen: false, config: normalise({ type, colour: s.config.colour, glass: s.config.glass, division: s.config.division }) })),
  patch: (part) => set((s) => ({ config: normalise({ ...s.config, ...part }) })),
  setRoom: (room) => set({ room }),
  setOpen: (isOpen) => {
    motion.target.fill(isOpen ? 1 : 0);
    set({ isOpen, hintSeen: true });
  },
  // Pulls frame, panels and glass apart, and turns the room for a clearer look.
  setExploded: (isExploded) => {
    motion.explodeTarget = isExploded ? 1 : 0;
    motion.azimuthTarget = isExploded ? 0.7 : 0.22;
    set({ isExploded, hintSeen: true });
  },
  dismissHint: () => set({ hintSeen: true }),
  addItem: (qty = 1) => set((s) => ({ approved: false, items: [...s.items, { ...s.config, room: s.room, qty, id: nextId++ }] })),
  removeItem: (id) => set((s) => ({ approved: false, items: s.items.filter((i) => i.id !== id) })),
  setQty: (id, qty) => set((s) => ({ approved: false, items: s.items.map((i) => (i.id === id ? { ...i, qty: Math.max(1, qty) } : i)) })),
  // Reopens an item in the designer; it is re-added when the customer saves it again.
  editItem: (id) =>
    set((s) => {
      const item = s.items.find((i) => i.id === id);
      if (!item) return s;
      const { id: _id, room, qty: _qty, ...config } = item;
      return { config, room, view: 'designer', isOpen: false, items: s.items.filter((i) => i.id !== id) };
    }),
  loadShared: (items) => set({ items: items.map((i) => ({ ...i, ...normalise(i), id: nextId++ })), view: 'designer', isShared: true, approved: false }),
  setRates: (rates) => set({ rates }),
  setCustomer: (customer) => set({ customer }),
  approve: () => set({ approved: true }),
}));

useStore.subscribe(writeSaved);

// Per-frame animation state lives outside React so dragging never re-renders.
export const motion = {
  target: [] as number[],
  current: [] as number[],
  dragging: false,
  explode: 0,
  explodeTarget: 0,
  azimuth: 0.55,
  elevation: 0.12,
  azimuthTarget: 0.22,
  elevationTarget: 0.04,
};

// How open each panel is (0 to 1): where it is heading and where it is now.
export interface PanelMotion {
  target: number[];
  current: number[];
}

export const createPanelMotion = (): PanelMotion => ({ target: [], current: [] });

export function resetMotion(state: PanelMotion, panels: number) {
  state.target = Array(panels).fill(0);
  state.current = Array(panels).fill(0);
}
