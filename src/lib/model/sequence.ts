import { nameIn } from './graph';
import { normName, quote } from './profiles';
import type { ModelDiagram, ModelEdge, ModelFragment, ModelNode, ModelScenario } from './types';

/*
 * MD4: what a sequence diagram means (§5.6.3, §5.6.4): the structure its fragments give the messages, who has control
 * when each message is sent, and the messages a scenario really sends. Messages are the diagram's relationships in
 * order; a fragment's parts cover runs of them. Pure functions; the rules are in sequence-rules.ts.
 */

/** The guard of an alt's last part: it happens when none of the others does. */
export const ELSE = 'else';
export const isElse = (guard: string) => normName(guard) === ELSE;
const same = (a: string, b: string) => normName(a) === normName(b);

/** A lifeline as its head writes it: 「櫃台:借閱服務」 (its name alone when it has no class, or is an actor). */
export const lifelineText = (n: ModelNode) => n.kind === 'lifeline' && n.type ? `${n.name}:${n.type}` : n.name;
/** The operation a message calls: its text before the parameters. */
export const operationName = (label: string) => label.split(/[(（]/)[0].trim();
/** A message in a sentence: 第 3 則「借書()」 (第 3 則回覆, when it has no text). */
export function messageText(d: ModelDiagram, index: number): string {
  const e = d.edges[index], label = e?.label?.trim();
  return `第 ${index + 1} 則${label ? quote(label) : e?.kind === 'reply' ? '回覆' : '訊息'}`;
}

// ---- the fragments' structure ------------------------------------------------------------------------------------

/** A fragment with its parts as message positions: [first, last], or undefined when a part names no message or ends before it starts. */
export interface Placed { fragment: ModelFragment; index: number; parts: ([number, number] | undefined)[]; from: number; to: number }
/** What is wrong with a fragment's structure. */
export interface FragmentProblem { kind: 'range' | 'gap' | 'cross'; fragments: ModelFragment[]; part?: number }

export function placeFragments(d: ModelDiagram): Placed[] {
  const at = new Map(d.edges.map((e, i) => [e.id, i]));
  return (d.fragments ?? []).map((fragment, index) => {
    const parts = fragment.operands.map(o => { const a = at.get(o.first), b = at.get(o.last); return a === undefined || b === undefined || a > b ? undefined : [a, b] as [number, number]; });
    const ends = fragment.operands.flatMap(o => [at.get(o.first), at.get(o.last)]).filter(x => x !== undefined);
    return { fragment, index, parts, from: ends.length ? Math.min(...ends) : -1, to: ends.length ? Math.max(...ends) : -1 };
  });
}

/** Outer fragments first: by where they start, the longer one first, then in the order they were added. */
const outerFirst = (a: Placed, b: Placed) => a.from - b.from || b.to - a.to || a.index - b.index;
const inside = (inner: Placed, outer: Placed) => outer.parts.some(p => p && p[0] <= inner.from && inner.to <= p[1]);

/** The fragments whose structure is wrong: a part that is no run of messages, parts that do not follow each other, or two fragments that cross. */
export function fragmentProblems(d: ModelDiagram): FragmentProblem[] {
  const placed = placeFragments(d), out: FragmentProblem[] = [];
  for (const p of placed) {
    const bad = p.parts.findIndex(x => !x);
    if (bad >= 0 || !p.parts.length) { out.push({ kind: 'range', fragments: [p.fragment], part: Math.max(bad, 0) }); continue; }
    const gap = p.parts.findIndex((x, i) => i > 0 && x![0] !== p.parts[i - 1]![1] + 1);
    if (gap > 0) out.push({ kind: 'gap', fragments: [p.fragment], part: gap });
  }
  const sound = placed.filter(p => !out.some(x => x.fragments.includes(p.fragment)));
  for (const [i, a] of sound.entries()) for (const b of sound.slice(i + 1))
    if (a.from <= b.to && b.from <= a.to && !inside(a, b) && !inside(b, a)) out.push({ kind: 'cross', fragments: [a.fragment, b.fragment] });
  return out;
}

/** The messages as the fragments structure them: message positions, and fragments with the items of each part. */
export type SequenceItem = { message: number } | { fragment: ModelFragment; parts: SequenceItem[][] };

/** The structure of the diagram's messages. Fragments with a wrong structure are left out (seq.operands, seq.nesting report them). */
export function structure(d: ModelDiagram): SequenceItem[] {
  const wrong = new Set(fragmentProblems(d).flatMap(p => p.fragments));
  const sound = placeFragments(d).filter(p => !wrong.has(p.fragment)).sort(outerFirst);
  const build = (from: number, to: number, list: readonly Placed[]): SequenceItem[] => {
    const out: SequenceItem[] = [];
    for (let i = from; i <= to; i++) {
      const p = list.find(x => x.from === i && x.to <= to);
      if (!p) { out.push({ message: i }); continue; }
      const rest = list.filter(x => x !== p);
      out.push({ fragment: p.fragment, parts: p.parts.map(x => build(x![0], x![1], rest)) });
      i = p.to;
    }
    return out;
  };
  return build(0, d.edges.length - 1, sound);
}

/** One row of the diagram from top to bottom, as the drawing and the text version walk it. `depth`: how many fragments are open around it. */
export type SequenceRow = { depth: number } & (
  | { row: 'message'; message: number }
  | { row: 'start' | 'end'; fragment: ModelFragment }
  | { row: 'part'; fragment: ModelFragment; part: number });

/** The rows of the diagram as it is drawn: every fragment that covers messages, even where fragments cross. */
export function sequenceRows(d: ModelDiagram): SequenceRow[] {
  const placed = placeFragments(d).filter(p => p.from >= 0).sort(outerFirst), open: Placed[] = [], rows: SequenceRow[] = [];
  d.edges.forEach((_, i) => {
    for (const p of placed) {
      if (p.from === i) { rows.push({ row: 'start', fragment: p.fragment, depth: open.length }); open.push(p); }
      else if (open.includes(p)) {
        const part = p.parts.findIndex((x, k) => k > 0 && x?.[0] === i);
        if (part > 0) rows.push({ row: 'part', fragment: p.fragment, part, depth: open.indexOf(p) });
      }
    }
    rows.push({ row: 'message', message: i, depth: open.length });
    for (const p of [...open].reverse()) if (p.to === i) { open.splice(open.indexOf(p), 1); rows.push({ row: 'end', fragment: p.fragment, depth: open.length }); }
  });
  return rows;
}

/** Whether two messages can never both be sent: they are in different parts of the same alt. */
export function exclusive(d: ModelDiagram): (a: number, b: number) => boolean {
  const alts = placeFragments(d).filter(p => p.fragment.kind === 'alt');
  const partOf = (p: Placed, i: number) => p.parts.findIndex(x => x && x[0] <= i && i <= x[1]);
  return (a, b) => alts.some(p => { const x = partOf(p, a), y = partOf(p, b); return x >= 0 && y >= 0 && x !== y; });
}

// ---- control -----------------------------------------------------------------------------------------------------

/** A message that breaks the flow of control, and the rule it breaks (seq.control, seq.reply, seq.unanswered, seq.balance). */
export interface ControlIssue { rule: 'control' | 'reply' | 'unanswered' | 'balance'; message: number; text: string }
/** A call's activation: the lifeline that carries it out, from the call to its reply (undefined: never answered). `depth`: how many of its own are open already. */
export interface Activation { lifeline: string; from: number; to?: number; depth: number; self: boolean }
export interface Control { issues: ControlIssue[]; activations: Activation[]; /** Who has control after each message of the walk, in order (an element id). */ holders: string[] }

/**
 * Follows control through the messages (§5.6.4): it starts with the first message's sender and belongs to the receiver
 * of the innermost call not answered yet. Calls, asynchronous messages and creation are sent by whoever has it; a call
 * passes it on and the reply gives it back. A call to oneself needs no reply. Each part of a fragment starts from the
 * calls open where the fragment starts, and must end with the same ones.
 */
export function control(d: ModelDiagram, items: readonly SequenceItem[] = structure(d)): Control {
  const issues: ControlIssue[] = [], activations: Activation[] = [], holders: string[] = [];
  const name = nameIn(d), text = (i: number) => messageText(d, i);
  let stack: { message: number; edge: ModelEdge; bar: Activation }[] = [];
  const firstOf = (list: readonly SequenceItem[]): number | undefined => { const x = list[0]; return !x ? undefined : 'message' in x ? x.message : x.parts.map(firstOf).find(v => v !== undefined); };
  const first = firstOf(items), start = first === undefined ? '' : d.edges[first].from;
  const has = () => stack.at(-1)?.edge.to ?? start;
  const issue = (rule: ControlIssue['rule'], message: number, what: string) => issues.push({ rule, message, text: what });
  // Calls answered only inside a fragment's part: seq.balance reports that, so seq.unanswered does not say they have no reply.
  const answeredInPart = new Set<number>();
  // Open calls to oneself end by themselves when their lifeline goes on to answer its own caller.
  const dropSelf = (floor: number) => { while (stack.length > floor && stack.at(-1)!.bar.self) stack.pop(); };

  function reply(i: number, e: ModelEdge, floor: number) {
    if (e.from !== e.to) dropSelf(floor);
    const top = stack.at(-1);
    const answers = (c: { edge: ModelEdge }) => c.edge.to === e.from && c.edge.from === e.to;
    if (!top || stack.length <= floor) {
      if (top && answers(top)) { answeredInPart.add(top.message); issue('balance', i, `${text(i)}回覆的是片段外面的${text(top.message)}。`); }
      else issue('reply', i, `${text(i)}沒有可以回覆的呼叫：這時沒有還在等待回覆的同步呼叫。`);
      return;
    }
    const close = (from: number) => { for (const c of stack.splice(from)) c.bar.to = i; };
    if (answers(top)) return close(stack.length - 1);
    const deeper = stack.findLastIndex(answers);
    const inner = `${text(top.message)}（由${name(top.edge.to)}執行）`;
    if (deeper >= floor) { issue('reply', i, `${text(i)}送得太早：更裡面的${inner}還沒有回覆，要先回覆最內層的呼叫。`); return close(deeper); }
    if (top.edge.from === e.from && top.edge.to === e.to) { issue('reply', i, `${text(i)}的方向和呼叫相同：回覆由被呼叫的${name(top.edge.to)}送回給${name(top.edge.from)}。`); return close(stack.length - 1); }
    if (top.edge.to === e.from) { issue('reply', i, `${text(i)}送給了${name(e.to)}，但${text(top.message)}是${name(top.edge.from)}呼叫的：回覆要送回給呼叫者。`); return close(stack.length - 1); }
    issue('reply', i, `${text(i)}由${name(e.from)}送出，但這時等待回覆的是${inner}。`);
  }

  function walk(list: readonly SequenceItem[], floor: number) {
    for (const item of list) {
      if ('message' in item) {
        const i = item.message, e = d.edges[i];
        if (e.kind === 'reply') reply(i, e, floor);
        else {
          if (e.from !== has()) issue('control', i, `${text(i)}由${name(e.from)}送出，但這時控制權在${name(has())}。`);
          if (e.kind === 'sync') {
            const bar: Activation = { lifeline: e.to, from: i, depth: stack.filter(c => c.edge.to === e.to).length, self: e.from === e.to };
            activations.push(bar); stack.push({ message: i, edge: e, bar });
          }
        }
        holders.push(has());
        continue;
      }
      for (const [k, part] of item.parts.entries()) {
        const before = [...stack], last = d.edges.findIndex(e => e.id === item.fragment.operands[k].last);
        walk(part, before.length);
        dropSelf(before.length);
        for (const c of stack.slice(before.length)) { c.bar.to = last; issue('balance', c.message, `${text(c.message)}在${item.fragment.kind}片段的操作數裡，但它的回覆不在同一個操作數裡。`); }
        stack = before;
      }
    }
  }
  walk(items, 0);
  dropSelf(0);
  for (const c of stack) if (!answeredInPart.has(c.message)) issue('unanswered', c.message, `${text(c.message)}還沒有回覆。`);
  return { issues, activations, holders };
}

// ---- scenarios ---------------------------------------------------------------------------------------------------

/** A loop repeated often inside another one is still short enough to read. */
export const EXPANSION_LIMIT = 200;

/**
 * The messages a scenario sends, as positions in the diagram (§5.6.3): an alt sends its first part whose guard holds (or
 * its else), an opt its part only when the guard holds, a loop its part as often as the scenario says (once when it
 * does not say).
 */
export function expand(d: ModelDiagram, given: ModelScenario, items: readonly SequenceItem[] = structure(d)): number[] {
  const holds = (guard: string) => given.holds.some(g => same(g, guard));
  const out: number[] = [];
  const walk = (list: readonly SequenceItem[]) => {
    for (const item of list) {
      if (out.length >= EXPANSION_LIMIT) return;
      if ('message' in item) { out.push(item.message); continue; }
      const { kind, operands } = item.fragment;
      if (kind === 'loop') {
        const times = Object.entries(given.times ?? {}).find(([g]) => same(g, operands[0].guard))?.[1] ?? 1;
        for (let n = 0; n < times; n++) walk(item.parts[0]);
      } else {
        let k = operands.findIndex(o => !isElse(o.guard) && holds(o.guard));
        if (k < 0 && kind === 'alt') k = operands.findIndex(o => isElse(o.guard));
        if (k >= 0) walk(item.parts[k]);
      }
    }
  };
  walk(items);
  return out;
}

/** The guards a scenario decides: those that hold or not (alt and opt, without else), and those of loops; each once. */
export function guardsOf(d: ModelDiagram): { choices: string[]; loops: string[] } {
  const list = (loop: boolean) => [...new Map((d.fragments ?? []).filter(f => (f.kind === 'loop') === loop)
    .flatMap(f => f.operands.map(o => o.guard)).filter(g => !isElse(g) || loop).map(g => [normName(g), g])).values()];
  return { choices: list(false), loops: list(true) };
}
