import { centre, edgePoint, textWidth, unit, type BoxLayout, type Point } from '@/lib/diagram/geometry';
import type { ModelDiagram, ModelEdge, ModelGroup, ModelNode } from './types';

/*
 * MD1: where a use-case diagram's shapes and lines go (§5.5, the grid layout). Deterministic: the same diagram always
 * gives the same numbers (the tests compare them), and nobody places anything by hand (§14.1a, 2). Actors stand in a
 * column on each side (the first half, rounded up, on the left), the elements of each group (the system boundary) sit in
 * a grid of up to two columns inside its rectangle in model order, and elements outside every group sit in the same
 * grid below it. An example may give cells (`at`): an element [column, row] in its grid, an actor [side, row]. Lines go
 * from shape edge to shape edge (the use case's ellipse, the actor's box), several between the same two shapes are
 * drawn side by side, and a relationship of an element with itself is a loop. Pure geometry, shared by the server and
 * the editor: the drawing is src/components/curriculum/model-diagram.tsx.
 */

export type ShapeKind = 'actor' | 'ellipse';
export interface ShapeLayout extends BoxLayout { shape: ShapeKind }
export interface GroupLayout extends BoxLayout { group: ModelGroup }
export interface ModelEdgeLayout {
  edge: ModelEdge;
  /** Where the line meets the `from` and `to` shapes, and the unit direction pointing away from each shape along the line. */
  a: Point; b: Point; aOut: Point; bOut: Point;
  /** The label's centre; a loop is drawn through `loop` instead of a straight line. */
  label: Point; loop?: Point[];
}
export interface ModelLayout { width: number; height: number; nodes: Map<string, ShapeLayout>; groups: GroupLayout[]; edges: ModelEdgeLayout[] }

/** The stick figure's height inside an actor's box (its name is written below it). */
export const ACTOR_FIGURE = 40;
export const GROUP_HEAD = 30;
const ELLIPSE_H = 48, MARGIN = 24, SIDE_GAP = 64, PAD = 20, GAP_X = 36, GAP_Y = 36, ACTOR_GAP = 28, BELOW_GAP = 32, COLUMNS = 2, SPREAD = 12;
type Cell = readonly [number, number];

function sizeOf(n: ModelNode): { shape: ShapeKind; width: number; height: number } {
  if (n.kind === 'actor') return { shape: 'actor', width: Math.max(64, Math.ceil(textWidth(n.name)) + 12), height: ACTOR_FIGURE + 24 };
  return { shape: 'ellipse', width: Math.max(104, Math.ceil(textWidth(n.name) / 0.86) + 28), height: ELLIPSE_H };
}

/** Cells for a region: the ones `at` gives first, then the others in reading order, skipping taken cells. */
function cells(list: readonly ModelNode[], columns: number, at: Readonly<Record<string, Cell>>): Map<string, Cell> {
  const out = new Map<string, Cell>(), taken = new Set<string>();
  for (const n of list) if (at[n.id]) { out.set(n.id, at[n.id]); taken.add(at[n.id].join()); }
  let i = 0;
  for (const n of list) {
    if (out.has(n.id)) continue;
    while (taken.has([i % columns, Math.floor(i / columns)].join())) i++;
    const c: Cell = [i % columns, Math.floor(i / columns)];
    out.set(n.id, c); taken.add(c.join());
  }
  return out;
}
const columnsOf = (list: readonly ModelNode[], at: Readonly<Record<string, Cell>>) =>
  Math.max(1, Math.min(COLUMNS, list.length), ...list.flatMap(n => at[n.id] ? [at[n.id][0] + 1] : []));
const rowsOf = (placed: Map<string, Cell>) => Math.max(1, ...[...placed.values()].map(([, r]) => r + 1));

export function layoutModel(d: ModelDiagram, at: Readonly<Record<string, Cell>> = {}): ModelLayout {
  const sizes = new Map(d.nodes.map(n => [n.id, sizeOf(n)]));
  const groups = d.groups ?? [], groupIds = new Set(groups.map(g => g.id));
  const inGroup = (n: ModelNode) => !!n.in && groupIds.has(n.in);
  const middle = d.nodes.filter(n => n.kind !== 'actor' || inGroup(n)), free = middle.filter(n => !inGroup(n));
  const members = (g: ModelGroup) => middle.filter(n => n.in === g.id);
  const cellW = Math.max(104, ...middle.map(n => sizes.get(n.id)!.width)) + GAP_X;
  const cellH = Math.max(ELLIPSE_H, ...middle.map(n => sizes.get(n.id)!.height)) + GAP_Y;
  const columns = Math.max(1, ...groups.map(g => columnsOf(members(g), at)), columnsOf(free, at));

  // Actors outside every group: a side and a row each.
  const sideActors = d.nodes.filter(n => n.kind === 'actor' && !inGroup(n));
  const auto = sideActors.filter(n => !at[n.id]), half = Math.ceil(auto.length / 2);
  const sides: [ModelNode[], ModelNode[]] = [[], []];
  for (const n of sideActors) sides[at[n.id] ? (at[n.id][0] === 1 ? 1 : 0) : auto.indexOf(n) < half ? 0 : 1].push(n);
  const sideCells = sides.map(list => cells(list, 1, Object.fromEntries(list.flatMap(n => at[n.id] ? [[n.id, [0, at[n.id][1]] as Cell]] : []))));
  const sideW = sides.map(list => list.length ? Math.max(...list.map(n => sizes.get(n.id)!.width)) : 0);
  const actorRow = Math.max(0, ...sideActors.map(n => sizes.get(n.id)!.height)) + ACTOR_GAP;

  const nodes = new Map<string, ShapeLayout>();
  const midX = MARGIN + (sideW[0] ? sideW[0] + SIDE_GAP : 0), inset = groups.length ? PAD : 0, gridW = columns * cellW - GAP_X;
  const put = (n: ModelNode, [c, r]: Cell, x0: number, y0: number) => {
    const s = sizes.get(n.id)!;
    nodes.set(n.id, { id: n.id, ...s, x: x0 + c * cellW + (cellW - GAP_X - s.width) / 2, y: y0 + r * cellH + (cellH - GAP_Y - s.height) / 2 });
  };
  const groupLayouts: GroupLayout[] = [];
  let y = MARGIN, right = midX + gridW + 2 * inset;
  for (const g of groups) {
    const list = members(g), placed = cells(list, columns, at), rows = list.length ? rowsOf(placed) : 1;
    const width = Math.max(gridW + 2 * PAD, Math.ceil(textWidth(g.name)) + 2 * PAD), height = GROUP_HEAD + rows * cellH - GAP_Y + PAD;
    groupLayouts.push({ id: g.id, group: g, x: midX, y, width, height });
    for (const n of list) put(n, placed.get(n.id)!, midX + PAD, y + GROUP_HEAD);
    right = Math.max(right, midX + width);
    y += height + BELOW_GAP;
  }
  if (free.length) {
    const placed = cells(free, columns, at);
    for (const n of free) put(n, placed.get(n.id)!, midX + inset, y);
    y += rowsOf(placed) * cellH;
  }
  const top = MARGIN + (groups.length ? GROUP_HEAD : 0);
  sides.forEach((list, side) => {
    for (const n of list) {
      const s = sizes.get(n.id)!, [, r] = sideCells[side].get(n.id)!;
      const x = side === 0 ? MARGIN + (sideW[0] - s.width) / 2 : right + SIDE_GAP + (sideW[1] - s.width) / 2;
      nodes.set(n.id, { id: n.id, ...s, x, y: top + r * actorRow });
    }
  });

  const edges: ModelEdgeLayout[] = [];
  const pairs = new Map<string, number>();
  for (const e of d.edges) {
    const A = nodes.get(e.from), B = nodes.get(e.to);
    if (!A || !B) continue;
    if (e.from === e.to) { edges.push(selfLoop(e, A, edges.filter(x => x.edge.from === e.from && x.edge.to === e.from).length)); continue; }
    const pair = [e.from, e.to].sort().join('|'), nth = pairs.get(pair) ?? 0;
    pairs.set(pair, nth + 1);
    const total = d.edges.filter(x => x.from !== x.to && [x.from, x.to].sort().join('|') === pair).length;
    // Side by side, but never so far apart that a line would start outside a use case's ellipse.
    const offset = (nth - (total - 1) / 2) * Math.min(SPREAD, total > 1 ? 24 / (total - 1) : SPREAD);
    // The offset is measured on one fixed side of the pair, whichever way each line points.
    const [P, Q] = e.from < e.to ? [A, B] : [B, A];
    const u0 = unit({ x: centre(Q).x - centre(P).x, y: centre(Q).y - centre(P).y }), n = { x: -u0.y, y: u0.x };
    const shift = (p: Point) => ({ x: p.x + n.x * offset, y: p.y + n.y * offset });
    const ca = shift(centre(A)), cb = shift(centre(B));
    const u = unit({ x: cb.x - ca.x, y: cb.y - ca.y }), back = { x: -u.x, y: -u.y };
    const a = outline(A, ca, u), b = outline(B, cb, back);
    edges.push({ edge: e, a, b, aOut: u, bOut: back, label: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } });
  }
  const shapes = [...nodes.values(), ...groupLayouts];
  const width = Math.max(200, ...shapes.map(s => s.x + s.width), ...edges.flatMap(e => e.loop ? [e.label.x + 60] : [])) + MARGIN;
  const height = Math.max(80, ...shapes.map(s => s.y + s.height)) + MARGIN;
  return { width: Math.ceil(width), height: Math.ceil(height), nodes, groups: groupLayouts, edges };
}

/** Where a ray from `from` (inside the shape) in direction `u` leaves it: the ellipse of a use case, the box of an actor. */
export function outline(s: ShapeLayout, from: Point, u: Point): Point {
  if (s.shape !== 'ellipse') return edgePoint(s, from, u);
  const a = s.width / 2, b = s.height / 2, px = from.x - (s.x + a), py = from.y - (s.y + b);
  const A = u.x * u.x / (a * a) + u.y * u.y / (b * b), B = 2 * (px * u.x / (a * a) + py * u.y / (b * b)), C = px * px / (a * a) + py * py / (b * b) - 1;
  const t = Math.max(0, (-B + Math.sqrt(Math.max(0, B * B - 4 * A * C))) / (2 * A));
  return { x: from.x + u.x * t, y: from.y + u.y * t };
}

/** A loop off the shape's right side: out from the upper part, back into the lower part. */
function selfLoop(e: ModelEdge, s: ShapeLayout, nth: number): ModelEdgeLayout {
  const reach = 40 + nth * 24, at = (dy: number) => outline(s, centre(s), unit({ x: 1, y: dy }));
  const a = at(-0.5), b = at(0.5), x = s.x + s.width + reach;
  return { edge: e, a, b, aOut: { x: 1, y: 0 }, bOut: { x: 1, y: 0 }, label: { x: x + 4, y: (a.y + b.y) / 2 },
    loop: [a, { x, y: a.y }, { x, y: b.y }, b] };
}
