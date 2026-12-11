import { textWidth, type BoxLayout, type Point } from '@/lib/diagram/geometry';
import { backEdges } from './flow';
import { BOXES, NAME_BELOW, POOL_HEAD, sizeOf, type FlowNodeLayout } from './flow-shapes';
import { straighten, type Crossing } from './flow-straight';
import { profileOf } from './profiles';
import { lineText } from './state';
import type { ModelDiagram, ModelEdge, ModelGroup, ModelNode } from './types';

export { POOL_HEAD, type FlowNodeLayout, type FlowShape } from './flow-shapes';

/*
 * MD2: the layered layout of process diagrams (§5.5): BPMN and DFD, drawn left to right. Deterministic: the same
 * diagram always gives the same numbers, and nobody places anything by hand (§14.1a, 2).
 *  1. Back edges: a depth-first search from the start events (BPMN), or from the elements nothing flows into and then
 *     the profile's `layoutRoots` (a DFD's external entities), in model order (flow.ts); without them there is no cycle.
 *  2. Layers: each element's column is the longest path to it. Every relationship is a run from its end in the lower
 *     column to its end in the higher one (a DFD flow that goes back is a run drawn the other way). A run that spans
 *     several columns gets a slot in each column between (in its first end's band), so it never crosses an element.
 *  3. Bands: each lane is a horizontal band (a pool's lanes one under the other, below the pool's name; a pool without
 *     lanes is one band); elements in no band share one unnamed band.
 *  4. Order inside a cell (a band's column): model order, then two passes by the average position of the neighbours,
 *     first of those before (left to right), then of those after (right to left); ties keep model order.
 *  5. Lines: a run leaves its first end's right side and enters the other end's left side; the lines on each side of a
 *     box are spread apart. Each vertical step has its own track in the gap before the column it enters, and a gap is
 *     wide enough for the labels of the runs entering the column after it. A BPMN sequence flow that goes back (a loop)
 *     leaves to the right, runs in a channel at the top of the upper band, and comes down to enter its target from the left.
 *  6. Labels: on the horizontal part that enters the run's second end; where that would cover a shape, a name or another
 *     label, on another horizontal part of the line, at either end of it, above or below the line. Labels are placed after
 *     every line is routed, those with the fewest possible places first (then in model order).
 * MD5: UML activity diagrams (partitions are bands) and state machines, whose transitions back are runs drawn the other
 * way, like a DFD's. An element's relationships with itself are one loop above it, their texts one above the other.
 * SA-3a: a state machine (`labelColumns`) has many labels, so between two columns there is one more, where each label has
 * a slot of its own on its run; step 6 is not needed, and no label touches another, a shape or a line.
 * MD6: an architecture diagram is laid out by component-layout.ts, which calls this; its label columns are kept straight
 * (flow-straight.ts).
 */

export interface BandLayout extends BoxLayout { group?: ModelGroup }
export interface PoolLayout extends BoxLayout { group: ModelGroup; lanes: boolean }
export interface FlowEdgeLayout {
  /** `back`: the line runs from right to left (a loop, or a DFD flow drawn the other way). */
  edge: ModelEdge; points: Point[]; back: boolean;
  /** The unit direction pointing away from the target shape at the last point (where the arrowhead is). */
  out: Point;
  label: Point; anchor: 'start' | 'middle';
}
export interface FlowLayout { width: number; height: number; nodes: Map<string, FlowNodeLayout>; bands: BandLayout[]; pools: PoolLayout[]; edges: FlowEdgeLayout[]; labelWidth: number }

const MARGIN = 20, GAP_X = 56, GAP_Y = 22, PAD_TOP = 30, PAD_BOTTOM = 14, MIN_BAND = 64, POOL_GAP = 14, SPREAD = 12, TRACK = 8, CHANNEL = 14, SLOT = 6, LOOP = 16, LINE = 16, LABEL = 24;

/** One entry of a cell: an element, or the slot a run passes through (`label`: and where its label is). `mid`: from its top to the middle of its shape, or to the line. */
interface Item { id: string; band: string; layer: number; height: number; mid: number; node?: ModelNode; label?: ModelEdge }
/** A relationship from its end in the lower column (`a`) to its end in the higher one, through its slots. */
interface Run { edge: ModelEdge; reversed: boolean; chain: string[] }
interface Box { x: number; y: number; width: number; height: number }
const overlaps = (p: Box, q: Box) => p.x < q.x + q.width && q.x < p.x + p.width && p.y < q.y + q.height && q.y < p.y + p.height;
const byRank = (x: readonly number[], y: readonly number[]) => { for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return x[i] - y[i]; return 0; };

export function layoutFlow(d: ModelDiagram): FlowLayout {
  const p = profileOf(d), order = d.nodes.map(n => n.id), index = new Map(order.map((id, i) => [id, i]));
  const text = (e: ModelEdge) => lineText(d, e), textRoom = (e: ModelEdge) => Math.ceil(textWidth(text(e)));
  const edges = d.edges.filter(e => index.has(e.from) && index.has(e.to) && e.from !== e.to);
  const outOf = (id: string) => edges.filter(e => e.from === id);
  const roots = p.flow ? d.nodes.filter(n => p.flow!.start.includes(n.kind)).map(n => n.id)
    : [...order.filter(id => !edges.some(e => e.to === id)), ...d.nodes.filter(n => p.layoutRoots?.includes(n.kind)).map(n => n.id)];
  const back = backEdges(order, roots, outOf), dag = edges.filter(e => !back.has(e.id));
  const loops = edges.filter(e => back.has(e.id) && e.kind === p.flow?.edge);

  // Layers: the longest path, in topological order (ties in model order).
  const layer = new Map(order.map(id => [id, 0])), indegree = new Map(order.map(id => [id, dag.filter(e => e.to === id).length]));
  const ready = order.filter(id => !indegree.get(id));
  while (ready.length) {
    const id = ready.shift()!;
    for (const e of dag.filter(x => x.from === id)) {
      layer.set(e.to, Math.max(layer.get(e.to)!, layer.get(id)! + 1));
      indegree.set(e.to, indegree.get(e.to)! - 1);
      if (!indegree.get(e.to)) ready.push(e.to);
    }
  }
  // SA-3a: the odd columns are for labels.
  if (p.labelColumns) for (const [id, L] of layer) layer.set(id, 2 * L);
  const layers = Math.max(0, ...layer.values()) + 1, range = [...Array(layers).keys()];

  // Bands: each pool's lanes (or the pool itself), lanes in no pool, then the unnamed band.
  const groups = d.groups ?? [], pools = groups.filter(g => g.kind === 'pool'), lanes = groups.filter(g => g.kind === 'lane');
  const bandGroups: ModelGroup[] = [];
  for (const pool of pools) { const own = lanes.filter(l => l.in === pool.id); bandGroups.push(...own.length ? own : [pool]); }
  bandGroups.push(...lanes.filter(l => !l.in || !pools.some(x => x.id === l.in)), ...groups.filter(g => g.kind !== 'pool' && g.kind !== 'lane'));
  const bandIds = new Set(bandGroups.map(g => g.id));
  const nodeBand = (n: ModelNode) => n.in && bandIds.has(n.in) ? n.in : '';
  const bandList: (ModelGroup | undefined)[] = [...bandGroups, ...!bandGroups.length || d.nodes.some(n => !nodeBand(n)) ? [undefined] : []];
  const bandIndex = new Map(bandList.map((g, i) => [g?.id ?? '', i]));

  // Runs, and a slot in each column a run crosses.
  const sizes = new Map(d.nodes.map(n => [n.id, sizeOf(n)]));
  // MD5: the room above an element for its relationships with itself.
  const selves = (id: string) => d.edges.filter(e => e.from === id && e.to === id);
  const above = new Map(d.nodes.map(n => [n.id, selves(n.id).length ? LOOP + LINE * selves(n.id).length : 0]));
  const items = new Map<string, Item>(d.nodes.map(n => [n.id, { id: n.id, band: nodeBand(n), layer: layer.get(n.id)!, height: above.get(n.id)! + sizes.get(n.id)!.height, mid: above.get(n.id)! + sizes.get(n.id)!.sh / 2, node: n }]));
  const runs = new Map<string, Run>(), labelsIn = new Map<number, number>();
  for (const e of edges) {
    if (loops.includes(e)) continue;
    const reversed = back.has(e.id), a = reversed ? e.to : e.from, b = reversed ? e.from : e.to, first = items.get(a)!, chain = [a];
    for (let L = first.layer + 1; L < layer.get(b)!; L++) { const id = `\u0000${e.id}:${L}`; items.set(id, { id, band: first.band, layer: L, height: SLOT, mid: SLOT / 2 }); chain.push(id); }
    if (p.labelColumns && text(e)) {
      // In the label column on its way with the fewest labels so far (the last of them).
      const slot = chain.slice(1).map(id => items.get(id)!).filter(it => it.layer % 2).reduce((x, it) => (labelsIn.get(it.layer) ?? 0) <= (labelsIn.get(x.layer) ?? 0) ? it : x);
      labelsIn.set(slot.layer, (labelsIn.get(slot.layer) ?? 0) + 1);
      Object.assign(slot, { height: LABEL, mid: LABEL - 6, label: e });
    }
    runs.set(e.id, { edge: e, reversed, chain: [...chain, b] });
  }
  const preds = new Map<string, string[]>(), succs = new Map<string, string[]>();
  for (const { chain } of runs.values()) for (let i = 1; i < chain.length; i++) {
    succs.set(chain[i - 1], [...succs.get(chain[i - 1]) ?? [], chain[i]]);
    preds.set(chain[i], [...preds.get(chain[i]) ?? [], chain[i - 1]]);
  }

  // Cells and the order inside them.
  const cellKey = (it: Item) => `${it.band}|${it.layer}`, cells = new Map<string, string[]>();
  for (const it of items.values()) cells.set(cellKey(it), [...cells.get(cellKey(it)) ?? [], it.id]);
  const rank = new Map([...items.keys()].map((id, i) => [id, i]));
  const pos = (id: string) => { const it = items.get(id)!; return bandIndex.get(it.band)! * 1000 + cells.get(cellKey(it))!.indexOf(id); };
  const sweep = (layersInOrder: number[], neighbours: Map<string, string[]>) => {
    for (const L of layersInOrder) for (const [key, list] of cells) {
      if (!key.endsWith(`|${L}`)) continue;
      const score = new Map(list.map(id => { const ns = neighbours.get(id) ?? []; return [id, ns.length ? ns.reduce((s, x) => s + pos(x), 0) / ns.length : pos(id)]; }));
      cells.set(key, [...list].sort((a, b) => score.get(a)! - score.get(b)! || rank.get(a)! - rank.get(b)!));
    }
  };
  sweep(range, preds);
  sweep([...range].reverse(), succs);

  // Vertical geometry: bands one under the other; a band with loop channels has a taller top.
  const channelBand = new Map(loops.map(e => [e.id, bandList[Math.min(bandIndex.get(items.get(e.from)!.band)!, bandIndex.get(items.get(e.to)!.band)!)]?.id ?? '']));
  const channelsIn = (band: string) => loops.filter(e => channelBand.get(e.id) === band);
  const gapOver = (id: string, i: number) => !i ? 0 : p.labelColumns && items.get(id)!.layer % 2 ? 8 : GAP_Y;
  const stack = (key: string) => (cells.get(key) ?? []).reduce((s, id, i) => s + items.get(id)!.height + gapOver(id, i), 0);
  const top = new Map<string, number>(), bands: BandLayout[] = [], bandTop = new Map<string, number>();
  const labelWidth = bandList.some(g => g) ? Math.max(64, ...bandList.map(g => g ? Math.ceil(textWidth(g.name)) + 20 : 0)) : 0;
  let y = MARGIN, currentPool: string | undefined;
  for (const [i, g] of bandList.entries()) {
    const pool = g?.kind === 'lane' && g.in ? pools.find(x => x.id === g.in) : undefined;
    if (pool && pool.id !== currentPool) { y += POOL_HEAD; currentPool = pool.id; } else if (!pool) currentPool = undefined;
    // A cell of one element puts its shape's centre on the band's middle line (a name below does not move it); a cell of
    // several is centred on that line as a whole.
    const band = g?.id ?? '', channels = channelsIn(band).length, pad = channels ? 26 + CHANNEL * channels : PAD_TOP;
    const extent = range.map(L => {
      const list = cells.get(`${band}|${L}`) ?? [];
      if (list.length !== 1) return [stack(`${band}|${L}`) / 2, stack(`${band}|${L}`) / 2];
      const it = items.get(list[0])!;
      return [it.mid, it.height - it.mid];
    });
    const up = Math.max(0, ...extent.map(x => x[0])), down = Math.max(0, ...extent.map(x => x[1])), inner = Math.max(MIN_BAND, up + down);
    const mid = y + pad + up + (inner - up - down) / 2, height = pad + inner + PAD_BOTTOM;
    bands.push({ id: band || 'free', ...g ? { group: g } : {}, x: MARGIN, y, width: 0, height });
    bandTop.set(band, y);
    for (const L of range) {
      let cy = mid - extent[L][0];
      for (const [i, id] of (cells.get(`${band}|${L}`) ?? []).entries()) { cy += gapOver(id, i); top.set(id, cy); cy += items.get(id)!.height; }
    }
    y += height;
    const next = bandList[i + 1];
    if (!(next?.kind === 'lane' && pool && next.in === pool.id)) y += POOL_GAP;
  }
  const channelY = new Map(loops.map(e => { const band = channelBand.get(e.id)!; return [e.id, bandTop.get(band)! + 18 + CHANNEL * channelsIn(band).indexOf(e)]; }));
  const centre = (id: string) => top.get(id)! + items.get(id)!.mid;

  // Ports: the lines on each side of a box are spread apart, loops first (they go up), then by the height of the other end.
  const portDy = new Map<string, number>();
  for (const n of d.nodes) for (const right of [true, false]) {
    const own = [
      ...loops.filter(e => (right ? e.from : e.to) === n.id).map(e => ({ id: e.id, key: -Infinity })),
      ...[...runs.values()].filter(r => r.chain[right ? 0 : r.chain.length - 1] === n.id).map(r => ({ id: r.edge.id, key: centre(r.chain[right ? 1 : r.chain.length - 2]) })),
    ].map(x => ({ ...x, at: d.edges.findIndex(e => e.id === x.id) })).sort((a, b) => (a.key === b.key ? 0 : a.key - b.key) || a.at - b.at);
    const s = sizes.get(n.id)!, k = own.length, step = (BOXES.includes(s.shape) || s.shape === 'bar') && k > 1 ? Math.min(SPREAD, (s.sh - 12) / (k - 1)) : 0;
    own.forEach((x, i) => portDy.set(`${right ? 'R' : 'L'}|${n.id}|${x.id}`, (i - (k - 1) / 2) * step));
  }
  const portY = (id: string, right: boolean, edge: string) => centre(id) + (portDy.get(`${right ? 'R' : 'L'}|${id}|${edge}`) ?? 0);

  // Horizontal geometry: each gap holds a track per vertical step, and room for the labels of the runs entering the next column.
  const verticals = new Map<number, { key: string; rank: number[] }[]>(), labelRoom = new Map<number, number>(), runY = new Map<string, number[]>();
  const addVertical = (gap: number, key: string, r: number[]) => verticals.set(gap, [...verticals.get(gap) ?? [], { key, rank: r }]);
  const crossings = new Map<number, Crossing[]>();
  for (const r of runs.values()) {
    const c = r.chain, ys = c.map((id, i) => i === 0 ? portY(id, true, r.edge.id) : i === c.length - 1 ? portY(id, false, r.edge.id) : centre(id));
    runY.set(r.edge.id, ys);
    for (const [at, id] of c.entries()) { const it = items.get(id)!; if (it.layer % 2) crossings.set(it.layer, [...crossings.get(it.layer) ?? [], { ys, at, label: !!it.label }]); }
  }
  if (p.labelColumns === 'straight') for (const list of crossings.values()) straighten(list, bands.flatMap(b => [b.y, b.y + b.height]));
  for (const r of runs.values()) {
    const c = r.chain, ys = runY.get(r.edge.id)!;
    // Upward steps first, the one going furthest leftmost; then downward ones, the same way.
    for (let i = 1; i < c.length; i++) if (Math.abs(ys[i] - ys[i - 1]) > .5) addVertical(items.get(c[i])!.layer, `${r.edge.id}#${i}`, ys[i] < ys[i - 1] ? [1, ys[i], ys[i - 1]] : [2, -ys[i], -ys[i - 1]]);
    const L = items.get(c.at(-1)!)!.layer;
    if (text(r.edge) && !p.labelColumns) labelRoom.set(L, Math.max(labelRoom.get(L) ?? 0, textRoom(r.edge) + 16));
  }
  loops.forEach((e, i) => { addVertical(layer.get(e.from)! + 1, `${e.id}#out`, [0, i, 0]); addVertical(layer.get(e.to)!, `${e.id}#in`, [3, i, 0]); });
  const trackOf = new Map<string, number>();
  for (const list of verticals.values()) [...list].sort((a, b) => byRank(a.rank, b.rank)).forEach((v, i) => trackOf.set(v.key, i));
  const tracks = (gap: number) => verticals.get(gap)?.length ?? 0;
  const gapWidth = (gap: number) => gap === 0 || gap === layers ? (tracks(gap) ? 12 + TRACK * tracks(gap) : 0)
    : Math.max(p.labelColumns ? GAP_X / 2 : GAP_X, 10 + TRACK * tracks(gap) + (labelRoom.get(gap) ?? 0) + 12);
  const slots = [...items.values()].filter(it => it.label);
  const colW = range.map(L => Math.max(p.labelColumns && L % 2 ? 8 : 40, ...slots.filter(it => it.layer === L).map(it => textRoom(it.label!) + 8), ...order.filter(id => layer.get(id) === L).flatMap(id => [sizes.get(id)!.width, ...selves(id).map(textRoom)])));
  const colX: number[] = [];
  for (const L of range) colX.push(L ? colX[L - 1] + colW[L - 1] + gapWidth(L) : MARGIN + labelWidth + (labelWidth ? 12 : 0) + gapWidth(0));
  const gapStart = (gap: number) => gap ? colX[gap - 1] + colW[gap - 1] : colX[0] - gapWidth(0);
  const trackX = (gap: number, key: string) => gapStart(gap) + 10 + TRACK * trackOf.get(key)!;
  const right = colX[layers - 1] + colW[layers - 1] + gapWidth(layers) + 16;
  for (const b of bands) b.width = right - MARGIN;

  const nodes = new Map<string, FlowNodeLayout>();
  for (const n of d.nodes) {
    const s = sizes.get(n.id)!, L = layer.get(n.id)!, x = colX[L] + (colW[L] - s.width) / 2, sy = top.get(n.id)! + above.get(n.id)!;
    nodes.set(n.id, { id: n.id, shape: s.shape, x, y: sy, width: s.width, height: s.height, sx: x + s.offset, sy, sw: s.sw, sh: s.sh });
  }
  const poolLayouts: PoolLayout[] = [];
  for (const pool of pools) {
    const own = bands.filter(b => b.group && (b.group.id === pool.id || (b.group.kind === 'lane' && b.group.in === pool.id)));
    if (!own.length) continue;
    const lanesDrawn = own[0].group!.kind === 'lane', y0 = own[0].y - (lanesDrawn ? POOL_HEAD : 0), y1 = own.at(-1)!.y + own.at(-1)!.height;
    poolLayouts.push({ id: pool.id, group: pool, lanes: lanesDrawn, x: MARGIN - 6, y: y0, width: right - MARGIN + 12, height: y1 - y0 });
  }

  // Labels never cover a shape, an element's name or an earlier label when another place on the line is free.
  const taken: Box[] = [];
  for (const n of d.nodes) {
    const s = nodes.get(n.id)!;
    taken.push({ x: s.sx, y: s.sy, width: s.sw, height: s.sh });
    if (!BOXES.includes(s.shape)) { const w = textWidth(n.name); taken.push({ x: s.sx + s.sw / 2 - w / 2, y: s.sy + s.sh, width: w, height: NAME_BELOW }); }
  }
  // Nor the border of a lane or pool (a loop's label above its channel would sit on the lane's top line).
  for (const b of bands) if (b.group) for (const y of [b.y, b.y + b.height]) taken.push({ x: b.x, y: y - 1, width: b.width, height: 2 });
  // Every label is placed after every line is routed, those with the fewest places first (then in model order), so a
  // label with one free place on a short line keeps it.
  const labelJobs: { e: ModelEdge; parts: (readonly [Point, Point])[]; set: (at: Point) => void }[] = [];
  const labelAt = (e: ModelEdge, parts: (readonly [Point, Point])[], set: (at: Point) => void) => labelJobs.push({ e, parts, set });
  const labelBox = (e: ModelEdge) => { const w = textRoom(e) + 4; return (q: Point): Box => ({ x: q.x - w / 2, y: q.y - 12, width: w, height: 15 }); };
  const labelTries = (e: ModelEdge, parts: (readonly [Point, Point])[]) => {
    const w = textRoom(e) + 4, tries: Point[] = [];
    for (const [s, t] of parts) {
      const x0 = Math.min(s.x, t.x), x1 = Math.max(s.x, t.x);
      if (x1 - x0 < w + 8) continue;
      for (const x of [(x0 + x1) / 2, x1 - w / 2 - 6, x0 + w / 2 + 6]) for (const dy of [-6, 16]) tries.push({ x, y: s.y + dy });
    }
    return tries;
  };
  const placeLabels = () => labelJobs.map((j, i) => ({ ...j, i, tries: labelTries(j.e, j.parts) }))
    .sort((a, b) => a.tries.length - b.tries.length || a.i - b.i)
    .forEach(({ e, parts, set, tries }) => {
      const box = labelBox(e), longest = [...parts].sort((a, b) => Math.abs(b[1].x - b[0].x) - Math.abs(a[1].x - a[0].x))[0];
      const at = tries.find(q => !taken.some(b => overlaps(b, box(q)))) ?? tries[0] ?? (longest ? { x: (longest[0].x + longest[1].x) / 2, y: longest[0].y - 6 } : { x: 0, y: 0 });
      if (text(e)) taken.push(box(at));
      set(at);
    });
  const horizontals = (pts: Point[]) => pts.slice(1).map((q, i) => [pts[i], q] as const).filter(([a, b]) => Math.abs(a.y - b.y) < .5 && Math.abs(a.x - b.x) > .5);

  // Lines.
  const exitX = (id: string) => { const n = nodes.get(id); if (n) return n.sx + n.sw; const L = items.get(id)!.layer; return colX[L] + colW[L]; };
  const entryX = (id: string) => nodes.get(id)?.sx ?? colX[items.get(id)!.layer];
  const out: FlowEdgeLayout[] = [];
  for (const e of d.edges) {
    if (!index.has(e.from) || !index.has(e.to)) continue;
    if (e.from === e.to) {
      const s = nodes.get(e.from)!, cx = s.sx + s.sw / 2, up = s.sy - LOOP, label = { x: cx, y: up - 4 - LINE * selves(e.from).indexOf(e) };
      out.push({ edge: e, back: true, points: [{ x: cx + 18, y: s.sy }, { x: cx + 18, y: up }, { x: cx - 18, y: up }, { x: cx - 18, y: s.sy }], out: { x: 0, y: -1 }, label, anchor: 'middle' });
      if (text(e)) taken.push(labelBox(e)(label));
      continue;
    }
    const r = runs.get(e.id);
    if (!r) {
      const a = { x: exitX(e.from), y: portY(e.from, true, e.id) }, b = { x: entryX(e.to), y: portY(e.to, false, e.id) };
      const xr = trackX(layer.get(e.from)! + 1, `${e.id}#out`), xl = trackX(layer.get(e.to)!, `${e.id}#in`), cy = channelY.get(e.id)!;
      const loop: FlowEdgeLayout = { edge: e, back: true, points: [a, { x: xr, y: a.y }, { x: xr, y: cy }, { x: xl, y: cy }, { x: xl, y: b.y }, b], out: { x: -1, y: 0 }, label: { x: 0, y: 0 }, anchor: 'middle' };
      out.push(loop);
      labelAt(e, [[{ x: xr, y: cy }, { x: xl, y: cy }]], at => { loop.label = at; });
      continue;
    }
    const c = r.chain, ys = runY.get(e.id)!, points: Point[] = [{ x: exitX(c[0]), y: ys[0] }];
    for (let i = 1; i < c.length; i++) {
      if (Math.abs(ys[i] - ys[i - 1]) > .5) { const tx = trackX(items.get(c[i])!.layer, `${e.id}#${i}`); points.push({ x: tx, y: ys[i - 1] }, { x: tx, y: ys[i] }); }
      points.push({ x: entryX(c[i]), y: ys[i] });
      if (i < c.length - 1) points.push({ x: exitX(c[i]), y: ys[i] });
    }
    const line: FlowEdgeLayout = { edge: e, back: r.reversed, points: r.reversed ? [...points].reverse() : points, out: { x: r.reversed ? 1 : -1, y: 0 }, label: { x: 0, y: 0 }, anchor: 'middle' };
    out.push(line);
    const slot = c.map(id => items.get(id)!).find(it => it.label);
    if (slot) line.label = { x: colX[slot.layer] + colW[slot.layer] / 2, y: ys[c.indexOf(slot.id)] - 6 };
    else labelAt(e, horizontals(points).reverse(), at => { line.label = at; });
  }
  placeLabels();
  const height = Math.max(80, ...bands.map(b => b.y + b.height)) + MARGIN;
  return { width: Math.ceil(right + MARGIN), height: Math.ceil(height), nodes, bands, pools: poolLayouts, edges: out, labelWidth };
}
