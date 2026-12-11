import { textWidth, type BoxLayout, type Point } from '@/lib/diagram/geometry';
import { memberText } from './class';
import type { ModelDiagram, ModelEdge, ModelMember, ModelNode } from './types';

/*
 * MD3: where a class diagram's boxes and lines go (§5.5, the grid layout). Deterministic, like every layout here: the
 * same diagram always gives the same numbers. Boxes stand in a grid of up to three columns in model order, superclasses
 * and interfaces in a row above what inherits or implements them; an example may give cells (`at`, [column, row]).
 * Columns and rows take the size of their widest and tallest box, and the gutters between them grow with the lines that
 * run in them, so a line never crosses a box: two boxes next to each other in a row or column are joined straight, any
 * others through the gutters. Each end's multiplicity is written beside the line, clear of its symbol. Pure geometry,
 * shared by the server and the editor; the drawing is src/components/curriculum/model-class-view.tsx.
 */

export const HEAD = 30, STEREOTYPE = 16, ROW = 19;
const PAD_X = 12, PAD_Y = 6, MARGIN = 24, MIN_W = 104, SLOT = 46, SIDE_SLOT = 30, END_CLEAR = 40, TRACK = 16, NUDGE = 12, MIN_GAP = 40, COLUMNS = 3, LOOP = 26, LOOP_STEP = 12;

type Cell = readonly [column: number, row: number];
export interface ClassSection { y: number; height: number; members: ModelMember[] }
export interface ClassBoxLayout extends BoxLayout { head: number; stereotype?: string; sections: ClassSection[] }
export interface ClassText { x: number; y: number; anchor: 'start' | 'middle' | 'end'; text: string }
export interface ClassEdgeLayout {
  edge: ModelEdge;
  /** The line from the `from` box to the `to` box, corner by corner; `aOut` and `bOut` point away from the boxes along it. */
  points: Point[]; aOut: Point; bOut: Point;
  /** The association's name, and the multiplicities written at the ends. */
  label?: ClassText; ends: ClassText[];
}
export interface ClassLayout { width: number; height: number; boxes: Map<string, ClassBoxLayout>; edges: ClassEdgeLayout[] }

const STEREOTYPES: Readonly<Record<string, string>> = { interface: '«interface»', enumeration: '«enumeration»', abstract: '{abstract}' };
/** A member as its box writes it: 「- 學號：String」, 「+ 列印() {abstract}」. */
export const memberLine = (m: ModelMember) => `${m.visibility ? `${m.visibility} ` : ''}${memberText(m)}${m.abstract ? ' {abstract}' : ''}`;

/** A box's parts: the name (with the kind's keyword), and the attributes and operations (or the values) when the diagram shows members. */
function contentOf(n: ModelNode, withMembers: boolean) {
  const stereotype = STEREOTYPES[n.kind], members = n.members ?? [];
  const head = HEAD + (stereotype ? STEREOTYPE : 0);
  const lists = !withMembers ? [] : n.kind === 'enumeration' ? [members] : [members.filter(m => m.kind === 'attribute'), members.filter(m => m.kind === 'operation')];
  const sections: ClassSection[] = [];
  let y = head;
  for (const list of lists) { const height = list.length * ROW + 2 * PAD_Y; sections.push({ y, height, members: list }); y += height; }
  const width = Math.max(MIN_W, ...[n.name, stereotype ?? '', ...members.map(memberLine)].map(t => Math.ceil(textWidth(t)) + 2 * PAD_X));
  return { stereotype, head, sections, width, height: y };
}

/** An element's row in the hierarchy: 0 with no parent, one below its lowest parent otherwise (loops stop); elements outside every hierarchy go in the last one. */
function ranks(d: ModelDiagram): Map<string, number> {
  const rank = new Map(d.nodes.map(n => [n.id, 0]));
  const up = d.edges.filter(e => (e.kind === 'generalization' || e.kind === 'realization') && e.from !== e.to && rank.has(e.from) && rank.has(e.to));
  for (let pass = 1; pass < d.nodes.length; pass++) for (const e of up) rank.set(e.from, Math.max(rank.get(e.from)!, Math.min(rank.get(e.to)! + 1, d.nodes.length - 1)));
  const last = Math.max(0, ...rank.values());
  for (const n of d.nodes) if (!up.some(e => e.from === n.id || e.to === n.id)) rank.set(n.id, last);
  return rank;
}

function place(d: ModelDiagram, at: Readonly<Record<string, Cell>>): Map<string, Cell> {
  const cells = new Map<string, Cell>(), taken = new Set<string>();
  const put = (id: string, c: Cell) => { cells.set(id, c); taken.add(c.join()); };
  for (const n of d.nodes) if (at[n.id]) put(n.id, at[n.id]);
  const rank = ranks(d);
  let row = 0;
  for (const r of [...new Set(rank.values())].sort((a, b) => a - b)) {
    const list = d.nodes.filter(n => rank.get(n.id) === r && !cells.has(n.id));
    if (!list.length) continue;
    const columns = list.length === 4 ? 2 : COLUMNS;
    let i = 0;
    for (const n of list) {
      while (taken.has([i % columns, row + Math.floor(i / columns)].join())) i++;
      put(n.id, [i % columns, row + Math.floor(i / columns)]);
    }
    row += Math.floor(i / columns) + 1;
  }
  // Empty columns and rows (left by `at`) take no room.
  const squeeze = (k: 0 | 1) => { const used = [...new Set([...cells.values()].map(c => c[k]))].sort((a, b) => a - b); return (v: number) => used.indexOf(v); };
  const col = squeeze(0), line = squeeze(1);
  return new Map([...cells].map(([id, c]) => [id, [col(c[0]), line(c[1])]]));
}

type Side = 'top' | 'bottom' | 'left' | 'right';
/** How an edge goes: straight across a row or column, through one row gutter, or through two and a column gutter; or a loop. */
interface Route { edge: ModelEdge; a: Cell; b: Cell; kind: 'row' | 'column' | 'one' | 'two' | 'loop'; aSide: Side; bSide: Side; gutters: number[]; column: number; nth: number }

function routeOf(edge: ModelEdge, a: Cell, b: Cell, taken: ReadonlySet<string>, nth: number): Route {
  const clear = (k: 0 | 1) => { for (let v = Math.min(a[k], b[k]) + 1; v < Math.max(a[k], b[k]); v++) if (taken.has((k ? [a[0], v] : [v, a[1]]).join())) return false; return true; };
  const base = { edge, a, b, nth, column: -1, gutters: [] as number[] };
  if (edge.from === edge.to) return { ...base, kind: 'loop', aSide: 'top', bSide: 'right' };
  const down = a[1] < b[1], facing: [Side, Side] = down ? ['bottom', 'top'] : ['top', 'bottom'];
  if (a[1] === b[1]) return clear(0) ? { ...base, kind: 'row', aSide: a[0] < b[0] ? 'right' : 'left', bSide: a[0] < b[0] ? 'left' : 'right' }
    : { ...base, kind: 'one', aSide: 'bottom', bSide: 'bottom', gutters: [a[1] + 1] };
  if (a[0] === b[0] && clear(1)) return { ...base, kind: 'column', aSide: facing[0], bSide: facing[1] };
  const ga = down ? a[1] + 1 : a[1], gb = down ? b[1] : b[1] + 1;
  return ga === gb ? { ...base, kind: 'one', aSide: facing[0], bSide: facing[1], gutters: [ga] }
    : { ...base, kind: 'two', aSide: facing[0], bSide: facing[1], gutters: [ga, gb], column: a[0] === b[0] ? a[0] + 1 : Math.max(a[0], b[0]) };
}

/** Where a box's lines meet its top or bottom, left to right: lines to the left, straight ones in the middle, lines to the right (offsets from the box's middle). */
function slots(box: string, side: 'top' | 'bottom', routes: readonly Route[]): Map<ModelEdge, number> {
  const here = routes.flatMap(r => r.kind === 'loop' ? [] : [[r, r.edge.from, r.aSide, r.a, r.b], [r, r.edge.to, r.bSide, r.b, r.a]] as const)
    .filter(([, id, s]) => id === box && s === side);
  const way = ([r, , , self, other]: typeof here[number]) => r.kind === 'column' ? 0 : other[0] < self[0] ? -1 : 1;
  const group = (w: number) => here.filter(x => way(x) === w).sort((x, y) => x[4][0] - y[4][0] || x[0].nth - y[0].nth);
  const [left, mid, right] = [group(-1), group(0), group(1)];
  const list = [...left, ...mid, ...right], middle = mid.length ? left.length + (mid.length - 1) / 2 : (list.length - 1) / 2;
  return new Map(list.map(([r], i) => [r.edge, (i - middle) * SLOT]));
}

/** Tracks for spans that share a gutter: spans that overlap get different ones. */
function tracks(spans: readonly { key: string; lo: number; hi: number }[]): { of: Map<string, number>; count: number } {
  const ends: number[] = [], of = new Map<string, number>();
  for (const s of [...spans].sort((x, y) => x.lo - y.lo || x.hi - y.hi)) {
    let t = ends.findIndex(end => end + 8 < s.lo);
    if (t < 0) t = ends.length;
    ends[t] = s.hi; of.set(s.key, t);
  }
  return { of, count: ends.length };
}

const prefixSums = (start: number, sizes: readonly number[]) => sizes.reduce((out, s) => [...out, out.at(-1)! + s], [start]);

export function layoutClass(d: ModelDiagram, at: Readonly<Record<string, Cell>> = {}): ClassLayout {
  const withMembers = d.nodes.some(n => n.members?.length), cells = place(d, at), taken = new Set([...cells.values()].map(c => c.join()));
  const content = new Map(d.nodes.map(n => [n.id, contentOf(n, withMembers)]));
  const routes = d.edges.flatMap((e, i) => { const a = cells.get(e.from), b = cells.get(e.to); return a && b ? [routeOf(e, a, b, taken, i)] : []; });
  const columns = Math.max(1, ...[...cells.values()].map(c => c[0] + 1)), rows = Math.max(1, ...[...cells.values()].map(c => c[1] + 1));
  const list = (n: number) => Array.from({ length: n }, (_, i) => i);

  // Box and column sizes: wide enough for the lines at the top and bottom, tall enough for the ones at the sides.
  const slot = new Map(d.nodes.map(n => [n.id, { top: slots(n.id, 'top', routes), bottom: slots(n.id, 'bottom', routes) }]));
  // Where two boxes of a column face each other, lines that only pass each other in the gutter do not share an x.
  for (const n of d.nodes) {
    const [c, r] = cells.get(n.id)!, over = d.nodes.find(m => cells.get(m.id)!.join() === [c, r - 1].join()), top = slot.get(n.id)!.top;
    const straight = (e: ModelEdge) => routes.find(x => x.edge === e)?.kind === 'column';
    const meets = over && [...top].some(([e, off]) => !straight(e) && [...slot.get(over.id)!.bottom].some(([x, y]) => x !== e && Math.abs(y - off) < NUDGE));
    if (meets) for (const [e, off] of top) if (!straight(e)) top.set(e, off + NUDGE);
  }
  const loops = (id: string) => routes.filter(r => r.kind === 'loop' && r.edge.from === id);
  /** How far the loops of some boxes stand out from them: each loop of one box goes around the one before. */
  const loopOut = (ids: readonly string[]) => { const most = Math.max(0, ...ids.map(id => loops(id).length)); return most && LOOP + (most - 1) * LOOP_STEP; };
  const reach = (id: string) => Math.max(0, ...[...slot.get(id)!.top.values(), ...slot.get(id)!.bottom.values()].map(Math.abs)) * 2 + SLOT;
  const colW = list(columns).map(c => Math.max(MIN_W, ...d.nodes.filter(n => cells.get(n.id)![0] === c).map(n => Math.max(content.get(n.id)!.width, reach(n.id) + (loops(n.id).length ? SLOT : 0)))));
  const beside = (id: string) => Math.max(...(['left', 'right'] as const).map(s => routes.filter(r => r.kind === 'row' && ((r.edge.from === id && r.aSide === s) || (r.edge.to === id && r.bSide === s))).length));
  const boxH = new Map(d.nodes.map(n => [n.id, Math.max(content.get(n.id)!.height, (beside(n.id) + 1) * SIDE_SLOT)]));
  const rowH = list(rows).map(r => Math.max(...d.nodes.filter(n => cells.get(n.id)![1] === r).map(n => boxH.get(n.id)!), 0));

  // Column gutters: room for the vertical lines that run in them, a loop's end, and a straight line's name and multiplicities.
  const vertical = list(columns + 1).map(g => routes.filter(r => r.column === g));
  const gapW = list(columns + 1).map(g => {
    const across = routes.filter(r => r.kind === 'row' && Math.min(r.a[0], r.b[0]) < g && Math.max(r.a[0], r.b[0]) >= g);
    const out = loopOut(d.nodes.filter(n => cells.get(n.id)![0] === g - 1).map(n => n.id)), loop = out && out + 44;
    const name = Math.max(0, ...across.map(r => 2 * END_CLEAR + 32 + (r.edge.label ? textWidth(r.edge.label) + 16 : 0)));
    if (g === 0) return MARGIN;
    return Math.max(g === columns ? MARGIN : MIN_GAP, name, loop, loop + vertical[g].length * TRACK + (vertical[g].length ? 32 : 0));
  });
  const colX = prefixSums(gapW[0], list(columns).map(c => colW[c] + gapW[c + 1])), gutterX = list(columns + 1).map(g => g ? colX[g - 1] + colW[g - 1] : 0);
  const middleX = (id: string) => colX[cells.get(id)![0]] + colW[cells.get(id)![0]] / 2;
  const xAt = (id: string, side: Side, e: ModelEdge) => middleX(id) + (side === 'top' || side === 'bottom' ? slot.get(id)![side].get(e) ?? 0 : 0);
  const gx = (r: Route) => gutterX[r.column] + gapW[r.column] - 16 - vertical[r.column].indexOf(r) * TRACK;

  // Row gutters: one track for each set of overlapping horizontal runs.
  const runs = (g: number) => routes.flatMap(r => {
    const xa = xAt(r.edge.from, r.aSide, r.edge), xb = xAt(r.edge.to, r.bSide, r.edge);
    const ends = r.kind === 'one' ? [[xa, xb]] : r.kind === 'two' ? [[xa, gx(r)], [gx(r), xb]] : [];
    return ends.flatMap(([p, q], i) => r.gutters[i] === g ? [{ key: `${r.edge.id}:${i}`, lo: Math.min(p, q), hi: Math.max(p, q) }] : []);
  });
  const lanes = list(rows + 1).map(g => tracks(runs(g)));
  const gapH = list(rows + 1).map(g => {
    const out = loopOut(d.nodes.filter(n => cells.get(n.id)![1] === g).map(n => n.id)), loop = out && out + 8;
    const straight = routes.some(r => r.kind === 'column' && Math.min(r.a[1], r.b[1]) < g && Math.max(r.a[1], r.b[1]) >= g);
    const busy = lanes[g].count ? 2 * END_CLEAR + (lanes[g].count - 1) * TRACK : straight ? 2 * END_CLEAR + 20 : 0;
    return Math.max(g === 0 || g === rows ? MARGIN : MIN_GAP, busy + loop, loop + (loop ? MARGIN : 0));
  });
  const rowY = prefixSums(gapH[0], list(rows).map(r => rowH[r] + gapH[r + 1])), gutterY = list(rows + 1).map(g => g ? rowY[g - 1] + rowH[g - 1] : 0);
  const laneY = (r: Route, i: number) => gutterY[r.gutters[i]] + END_CLEAR + lanes[r.gutters[i]].of.get(`${r.edge.id}:${i}`)! * TRACK;

  const boxes = new Map(d.nodes.map(n => {
    const [c, r] = cells.get(n.id)!, x = content.get(n.id)!, height = boxH.get(n.id)!, y = rowY[r] + (rowH[r] - height) / 2;
    // A box taller than its content (many lines at its sides) gives the room to its last part.
    const sections = x.sections.map((s, i) => ({ ...s, y: y + s.y, height: s.height + (i === x.sections.length - 1 ? height - x.height : 0) }));
    return [n.id, { id: n.id, x: colX[c], y, width: colW[c], height, head: x.sections.length ? x.head : height, stereotype: x.stereotype, sections }];
  }));
  const edges = routes.map(r => drawn(r, boxes, routes, xAt, gx, laneY));
  const texts = edges.flatMap(e => [...e.ends, ...e.label ? [e.label] : []]);
  const right = Math.max(...[...boxes.values()].map(b => b.x + b.width), ...edges.flatMap(e => e.points.map(p => p.x)),
    ...texts.map(t => t.x + textWidth(t.text) * (t.anchor === 'start' ? 1 : t.anchor === 'middle' ? 0.5 : 0)), 160);
  return { width: Math.ceil(right + MARGIN), height: Math.ceil(Math.max(rowY[rows], 80)), boxes, edges };
}

function drawn(r: Route, boxes: ReadonlyMap<string, ClassBoxLayout>, routes: readonly Route[], xAt: (id: string, side: Side, e: ModelEdge) => number,
  gx: (r: Route) => number, laneY: (r: Route, i: number) => number): ClassEdgeLayout {
  const e = r.edge, A = boxes.get(e.from)!, B = boxes.get(e.to)!, xa = xAt(e.from, r.aSide, e), xb = xAt(e.to, r.bSide, e);
  const edgeY = (box: BoxLayout, side: Side) => side === 'top' ? box.y : box.y + box.height;
  const a = { x: xa, y: edgeY(A, r.aSide) }, b = { x: xb, y: edgeY(B, r.bSide) };
  let points: Point[];
  if (r.kind === 'loop') {
    // Nested at the corner: the first loop goes around the others.
    const mine = routes.filter(x => x.kind === 'loop' && x.edge.from === e.from), nth = mine.indexOf(r), right = A.x + A.width, out = LOOP + (mine.length - 1 - nth) * LOOP_STEP;
    const step = nth / Math.max(1, mine.length - 1), x = right - 22 + step * 14, y = A.y + 20 - step * 12;
    points = [{ x, y: A.y }, { x, y: A.y - out }, { x: right + out, y: A.y - out }, { x: right + out, y }, { x: right, y }];
  } else if (r.kind === 'row') {
    const twins = routes.filter(x => x.kind === 'row' && [x.edge.from, x.edge.to].sort().join('|') === [e.from, e.to].sort().join('|'));
    const y = A.y + A.height / 2 + (twins.indexOf(r) - (twins.length - 1) / 2) * SIDE_SLOT;
    points = [{ x: r.aSide === 'right' ? A.x + A.width : A.x, y }, { x: r.bSide === 'right' ? B.x + B.width : B.x, y }];
  } else if (r.kind === 'column') points = [a, b];
  else if (r.kind === 'one') points = [a, { x: xa, y: laneY(r, 0) }, { x: xb, y: laneY(r, 0) }, b];
  else points = [a, { x: xa, y: laneY(r, 0) }, { x: gx(r), y: laneY(r, 0) }, { x: gx(r), y: laneY(r, 1) }, { x: xb, y: laneY(r, 1) }, b];
  points = points.filter((p, i) => !i || p.x !== points[i - 1].x || p.y !== points[i - 1].y);
  const dir = (p: Point, q: Point) => ({ x: Math.sign(q.x - p.x), y: Math.sign(q.y - p.y) });
  const aOut = dir(points[0], points[1]), bOut = dir(points.at(-1)!, points.at(-2)!);
  // A multiplicity stands beside the line, past the diamond or triangle at that end.
  const beside = (at: Point, out: Point, symbol: boolean, text: string): ClassText => {
    const past = symbol ? 27 : 14;
    if (r.kind === 'loop' && out.x) return { x: at.x + 8, y: at.y + 13, anchor: 'start', text };
    return out.y ? { x: at.x + 7, y: at.y + out.y * past, anchor: 'start', text } : { x: at.x + out.x * (past - 4), y: at.y - 9, anchor: out.x > 0 ? 'start' : 'end', text };
  };
  const ends = [...e.ends?.from?.trim() ? [beside(points[0], aOut, e.kind === 'aggregation' || e.kind === 'composition', e.ends.from)] : [],
    ...e.ends?.to?.trim() ? [beside(points.at(-1)!, bOut, e.kind === 'navigable', e.ends.to)] : []];
  // The name stands at the middle of the line's longest part.
  const parts = points.slice(1).map((q, i) => ({ p: points[i], q, length: Math.abs(q.x - points[i].x) + Math.abs(q.y - points[i].y) }));
  const long = parts.reduce((x, y) => y.length > x.length ? y : x), mid = { x: (long.p.x + long.q.x) / 2, y: (long.p.y + long.q.y) / 2 };
  const label: ClassText | undefined = !e.label?.trim() ? undefined : long.p.y === long.q.y ? { x: mid.x, y: mid.y - 8, anchor: 'middle', text: e.label } : { x: mid.x + 6, y: mid.y, anchor: 'start', text: e.label };
  return { edge: e, points, aOut, bOut, ends, ...label ? { label } : {} };
}
