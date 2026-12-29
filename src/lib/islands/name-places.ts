import { contrastRatio, parseHex, toHex, type Rgb } from '../contrast';

/*
 * Home map: where the names on the map go when they would cover each other. Plain arithmetic, no renderer: every name has
 * the place it would like (its box on the stage, px) and may step aside a little.
 * Nothing is ever left out, since a name is also the button that opens its place.
 */
export interface NameBox {
  id: string;
  /** The box it would like, in stage pixels. */
  left: number; top: number; width: number; height: number;
  /** Which way it hangs off its place: a name below an island steps aside or further down, one above a building further up. */
  side: 'above' | 'below';
  /** Smaller matters more. 0: the name one has chosen, which steps aside for no other. */
  rank: number;
}
/** The part of the stage nothing else covers. */
export interface NameStage { left: number; top: number; right: number; bottom: number }
/** How far a name moved from the box it would like, and which of the steps that was. */
export interface NameStep { dx: number; dy: number; step: number }

/** Clear space kept around a name (px). */
export const NAME_GAP = 3;
/** What covering one px² of a building costs, in px of stepping aside. */
const SIGHT = .05;
/** What a name costs that is drawn on its building instead of above it: more than any step up. */
const ON_BUILDING = 300;
/** A stem longer than this (px) costs double: it would cross the buildings behind, and its name be taken for theirs. */
const STEM_FREE = 40;
/** Sideways in widths, up or down in heights (away from its place first), nearest first. */
const STEPS: readonly (readonly [number, number])[] = ([0, 1, 2, 3, 4, 5, -1] as const)
  .flatMap(rows => [0, -.2, .2, -.4, .4, -.6, .6, -.85, .85].map(across => [across, rows] as const))
  .sort((a, b) => Math.hypot(a[0], a[1] * .8) - Math.hypot(b[0], b[1] * .8));

export type Box = readonly [left: number, top: number, right: number, bottom: number];
interface Placed { box: Box; step: NameStep; cost: number }
const shared = (a: Box, b: Box) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));

/**
 * `last` holds the steps of the frame before: a name keeps its step while that one is still free, so nothing jumps about as
 * the map turns. `fixed`: labels that never move, which names keep off as they do off each other. `sights`: buildings,
 * which a name rather steps past than covers, but not far.
 */
export function placeNames(names: readonly NameBox[], stage: NameStage, last?: ReadonlyMap<string, NameStep>, fixed: readonly Box[] = [], sights: readonly Box[] = []): Map<string, NameStep> {
  /** The best step for a name with the others where they are. */
  const choose = (n: NameBox, taken: readonly Box[]): Placed => {
    let best: Placed | null = null;
    const before = last?.get(n.id)?.step;
    for (const [i, [across, rows]] of STEPS.entries()) {
      // A name over a building has a stem down to it: its point stays under it, and it is drawn on the building itself only
      // where a short stage leaves no room above.
      if (n.side === 'above' && Math.abs(across) > .4) continue;
      const away = n.side === 'above' ? -1 : 1;
      let left = n.left + across * n.width;
      const top = n.top + rows * away * (n.height + NAME_GAP);
      // A name at the edge of the stage slides along it rather than leaving it, unless its place has left the stage.
      const middle = n.left + n.width / 2;
      if (middle > stage.left && middle < stage.right) left = Math.min(Math.max(left, stage.left), Math.max(stage.left, stage.right - n.width));
      const moved = Math.hypot(left - n.left, top - n.top) + (n.side === 'above' ? rows < 0 ? ON_BUILDING : Math.max(0, n.top - top - STEM_FREE) : 0);
      if (best && moved >= best.cost) continue;
      const box: Box = [left - NAME_GAP, top - NAME_GAP, left + n.width + NAME_GAP, top + n.height + NAME_GAP];
      const outside = Math.max(0, stage.top - top) + Math.max(0, top + n.height - stage.bottom);
      const covers = taken.reduce((sum, b) => sum + shared(box, b), 0), hides = sights.reduce((sum, b) => sum + shared(box, b), 0);
      const cost = covers * 20 + hides * SIGHT + outside * n.width * 4 + (i === before ? 0 : 8) + moved;
      if (!best || cost < best.cost) best = { box, step: { dx: Math.round(left - n.left), dy: Math.round(top - n.top), step: i }, cost };
    }
    return best!;
  };
  // Who chooses first decides how well the rest fit, so a few orders are tried; in each, every name then chooses once more
  // with all the others in place. The arrangement that moves and hides least is taken.
  const byRank = [...names].sort((a, b) => a.rank - b.rank || (a.id < b.id ? -1 : 1));
  const orders = [byRank, [...byRank].sort((a, b) => a.top - b.top), [...byRank].sort((a, b) => b.top - a.top)];
  let result: Map<string, Placed> = new Map(), least = Infinity;
  for (const order of orders) {
    const placed = new Map<string, Placed>();
    for (let pass = 0; pass < 3; pass++) for (const n of order) {
      const others: Box[] = [...fixed];
      if (n.rank) for (const [id, p] of placed) if (id !== n.id) others.push(p.box);
      placed.set(n.id, choose(n, others));
    }
    const total = [...placed.values()].reduce((sum, p) => sum + p.cost, 0);
    if (total < least - .5) { least = total; result = placed; }
  }
  return new Map([...result].map(([id, p]) => [id, p.step]));
}

/**
 * Semantic zoom: whether an island is close enough for its subjects to be named. `span` is how wide the island is on the
 * stage and `free` how wide the part of the stage nothing covers (px). The island one has chosen shows them sooner than
 * one that is merely zoomed in on, and what is shown stays until it is clearly further away, so names never flicker.
 */
export function namesSubjects(span: number, free: number, { chosen, shown }: { chosen: boolean; shown: boolean }): boolean {
  return span >= (chosen ? Math.min(180, free * .4) : Math.max(300, free * .55)) * (shown ? .88 : 1);
}

/**
 * The colour behind a subject's white name: its island's own, darkened in small steps only as far as white text needs to
 * be read on it (WCAG AA, 4.5:1), so a yellow or an orange island keeps its hue.
 */
export function tagColour(accent: string): string {
  const own = parseHex(accent);
  if (!own) return '#1d2b42';
  let colour = own;
  for (let keep = 1; contrastRatio(colour, WHITE) < 4.5; keep -= .02) colour = own.map(c => Math.floor(c * keep)) as unknown as Rgb;
  return toHex(colour);
}
const WHITE: Rgb = [255, 255, 255];
