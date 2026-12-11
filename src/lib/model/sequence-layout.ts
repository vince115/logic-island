import { textWidth } from '@/lib/diagram/geometry';
import { control, lifelineText, placeFragments, sequenceRows } from './sequence';
import type { ModelDiagram, ModelEdge, ModelFragment, ModelNode } from './types';

/*
 * MD4: where a sequence diagram's lifelines, messages and fragments go (§5.5, the time layout: a column per lifeline, a
 * row per message). Deterministic, like every layout here. Columns are wide enough for their heads and for the text of
 * the messages between them; a fragment is a box across its rows, the outer ones wider; activations come from calls and
 * their replies (sequence.ts). Pure geometry, shared by the server and the editor; the drawing is
 * src/components/curriculum/model-sequence-view.tsx.
 */

export const HEAD = 34, FIGURE = 46, NAME = 20;
const MARGIN = 20, GAP = 28, PAD = 12, MIN_HEAD = 84, BAR = 10, NEST = 5, LOOP = 34, LOOP_DROP = 20, TAIL = 22;
const ROW = { message: 44, self: 66, create: 56, start: 30, part: 28, end: 12 } as const;
/** A fragment's tag (alt, opt, loop), in its corner left of the first lifeline it covers, and the room between its border and its messages. */
export const TAG_W = 44, TAG_H = 20;
const FRAME_SIDE = TAG_W + 12, FRAME_RIGHT = 34, FRAME_STEP = 14, GUARD_X = 18;

export interface SequenceHead { node: ModelNode; text: string; /** The lifeline's x; its head's box (an actor: figure and name). */ x: number; left: number; top: number; width: number; height: number }
export interface SequenceMessage {
  edge: ModelEdge; index: number; text: string;
  /** The arrow from x1 to x2 at y; a message to oneself goes out to `loop` and comes back `drop` lower. */
  x1: number; x2: number; y: number; loop?: number; drop: number;
  label: { x: number; y: number; anchor: 'start' | 'middle' };
}
export interface SequenceFrame { fragment: ModelFragment; left: number; top: number; width: number; height: number; guards: { text: string; x: number; y: number; /** The dashed line above this part (none above the first). */ line?: number }[] }
export interface SequenceBar { left: number; top: number; width: number; height: number }
export interface SequenceLayout { width: number; height: number; /** Where the lifelines end. */ bottom: number; heads: SequenceHead[]; messages: SequenceMessage[]; frames: SequenceFrame[]; bars: SequenceBar[] }

/** What a message's arrow says: 「3. 借書(書號)」, 「5. «create» 借閱紀錄」. */
const arrowText = (e: ModelEdge, i: number) => `${i + 1}.${e.kind === 'create' ? ' «create»' : ''}${e.label?.trim() ? ` ${e.label.trim()}` : ''}`;

export function layoutSequence(d: ModelDiagram): SequenceLayout {
  const rows = sequenceRows(d), placed = placeFragments(d).filter(p => p.from >= 0);
  const column = new Map(d.nodes.map((n, i) => [n.id, i]));
  // A message whose end is not on the diagram is drawn at the first column, so a mistake still shows.
  const col = (id: string) => column.get(id) ?? 0;

  // ---- columns: centres far enough apart for the heads and for the text of the messages between them
  const texts = d.nodes.map(lifelineText), widths = texts.map(t => Math.max(MIN_HEAD, Math.ceil(textWidth(t)) + 2 * PAD));
  const gaps = widths.slice(1).map((w, i) => (widths[i] + w) / 2 + GAP);
  const extent = (e: ModelEdge, i: number) => Math.ceil(textWidth(arrowText(e, i)));
  const needs = d.edges.map((e, i) => ({ a: Math.min(col(e.from), col(e.to)), b: Math.max(col(e.from), col(e.to)), e, w: extent(e, i) }));
  for (const { a, b, e, w } of needs) {
    if (a === b) { if (a < gaps.length) gaps[a] = Math.max(gaps[a], LOOP + w + 24); continue; }
    const want = w + 2 * GAP + (e.kind === 'create' ? widths[col(e.to)] / 2 : 0), have = gaps.slice(a, b).reduce((x, y) => x + y, 0);
    for (let i = a; have < want && i < b; i++) gaps[i] += (want - have) / (b - a);
  }
  const x = widths.map((w, i) => Math.round(w / 2 + gaps.slice(0, i).reduce((p, q) => p + q, 0)));

  // ---- rows, from top to bottom
  const tall = d.nodes.some(n => n.kind === 'actor') ? FIGURE + NAME : HEAD;
  let y = MARGIN + tall + 14;
  const at: { y: number }[] = [], starts = new Map<ModelFragment, number>(), ends = new Map<ModelFragment, number>(), splits = new Map<ModelFragment, Map<number, number>>();
  for (const r of rows) {
    const top = y;
    if (r.row === 'message') {
      const e = d.edges[r.message], height = e.from === e.to ? ROW.self : e.kind === 'create' ? ROW.create : ROW.message;
      y += height;
      at[r.message] = { y: top + (e.from === e.to ? 26 : 30) };
    } else if (r.row === 'start') { y += ROW.start; starts.set(r.fragment, top); }
    else if (r.row === 'part') { y += ROW.part; splits.set(r.fragment, (splits.get(r.fragment) ?? new Map()).set(r.part, top + 4)); }
    else { y += ROW.end; ends.set(r.fragment, top + 4); }
  }
  const bottom = y + TAIL;

  // ---- activations, and how far from the lifeline an arrow stops because of them
  const bars = control(d).activations.filter(a => column.has(a.lifeline) && at[a.from]).map(a => {
    const self = a.self ? LOOP_DROP : 0, top = at[a.from].y + self, shift = a.depth * NEST;
    const end = a.to !== undefined ? at[a.to].y : a.self ? top + 16 : bottom - 8;
    return { lifeline: a.lifeline, left: x[col(a.lifeline)] - BAR / 2 + shift, top, width: BAR, height: Math.max(end - top, 14), reach: BAR / 2 + shift };
  });
  // The right and left side of the innermost bar on a lifeline at that height (the lifeline itself without one).
  const right = (id: string, yy: number) => Math.max(0, ...bars.filter(b => b.lifeline === id && b.top <= yy + 1 && yy - 1 <= b.top + b.height).map(b => b.reach));
  const left = (id: string, yy: number) => { const r = right(id, yy); return r ? r - BAR : 0; };

  // ---- messages, and the lifelines' heads (a created lifeline's is where it is created)
  const created = new Map<string, number>();
  d.edges.forEach((e, i) => { if (e.kind === 'create' && e.from !== e.to && !created.has(e.to)) created.set(e.to, i); });
  const heads = d.nodes.map((node, i): SequenceHead => {
    const actor = node.kind === 'actor', height = actor ? FIGURE + NAME : HEAD, when = created.get(node.id);
    const top = when === undefined ? MARGIN + tall - height : at[when].y - HEAD / 2;
    return { node, text: texts[i], x: x[i], left: x[i] - widths[i] / 2, top, width: widths[i], height };
  });
  const messages = d.edges.map((edge, index): SequenceMessage => {
    const a = x[col(edge.from)] ?? 0, b = x[col(edge.to)] ?? 0, yy = at[index].y, text = arrowText(edge, index);
    if (edge.from === edge.to) {
      return { edge, index, text, x1: a + right(edge.from, yy), x2: a + right(edge.from, yy + LOOP_DROP), y: yy, loop: a + LOOP, drop: LOOP_DROP, label: { x: a + LOOP + 6, y: yy + LOOP_DROP / 2, anchor: 'start' } };
    }
    const way = b >= a ? 1 : -1, made = edge.kind === 'create' && created.get(edge.to) === index;
    const x1 = a + (way > 0 ? right(edge.from, yy) : left(edge.from, yy));
    const x2 = made ? b - way * widths[col(edge.to)] / 2 : b + (way > 0 ? left(edge.to, yy) : right(edge.to, yy));
    return { edge, index, text, x1, x2, y: yy, drop: 0, label: { x: (x1 + x2) / 2, y: yy - 10, anchor: 'middle' } };
  });

  // ---- fragments: inner ones first, so that each is at least as wide as what is in it
  const frames: SequenceFrame[] = [];
  const level = new Map<ModelFragment, number>();
  for (const p of [...placed].sort((a, b) => (a.to - a.from) - (b.to - b.from) || b.index - a.index)) {
    const inner = frames.filter(f => { const q = placed.find(v => v.fragment === f.fragment)!; return p.from <= q.from && q.to <= p.to; });
    const h = inner.length ? Math.max(...inner.map(f => level.get(f.fragment)! + 1)) : 0;
    level.set(p.fragment, h);
    const run = messages.slice(p.from, p.to + 1), first = Math.min(...run.flatMap(m => [x[col(m.edge.from)], x[col(m.edge.to)]]));
    const edge = first - FRAME_SIDE - FRAME_STEP * h;
    const guards = p.fragment.operands.map((o, k) => ({ o, k, top: k === 0 ? starts.get(p.fragment)! + 4 : splits.get(p.fragment)?.get(k) })).filter(g => g.top !== undefined)
      .map(({ o, k, top }) => ({ text: `[${o.guard}]`, x: first + GUARD_X, y: top! + (k === 0 ? TAG_H / 2 : 12), ...k > 0 ? { line: top! } : {} }));
    const end = Math.max(...run.map(m => m.loop !== undefined ? m.loop + extent(m.edge, m.index) + 14 : Math.max(x[col(m.edge.from)], x[col(m.edge.to)]) + FRAME_RIGHT),
      ...guards.map(g => g.x + Math.ceil(textWidth(g.text)) + 14), ...inner.map(f => f.left + f.width + FRAME_STEP));
    const top = starts.get(p.fragment)! + 4;
    frames.push({ fragment: p.fragment, left: edge, top, width: end - edge, height: (ends.get(p.fragment) ?? bottom) - top, guards });
  }
  frames.reverse();

  // ---- everything moved right by what stands left of the first column
  const shift = Math.round(MARGIN - Math.min(0, ...frames.map(f => f.left)));
  for (const h of heads) { h.x += shift; h.left += shift; }
  for (const m of messages) { m.x1 += shift; m.x2 += shift; if (m.loop !== undefined) m.loop += shift; m.label.x += shift; }
  for (const f of frames) { f.left += shift; for (const g of f.guards) g.x += shift; }
  const boxes = bars.map(b => ({ left: b.left + shift, top: b.top, width: b.width, height: b.height }));
  const width = Math.max(0, ...heads.map(h => h.left + h.width), ...frames.map(f => f.left + f.width), ...messages.map(m => m.loop !== undefined ? m.label.x + extent(m.edge, m.index) : 0)) + MARGIN;
  return { width: Math.ceil(width), height: bottom + 6, bottom, heads, messages, frames, bars: boxes };
}
