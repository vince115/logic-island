import { kindLabel, normName, profileOf, quote } from './profiles';
import { expand, isElse, placeFragments, sequenceRows } from './sequence';
import type { ModelAssertion, ModelDiagram, ModelFragment, ModelScenario } from './types';

/*
 * MD4: what an exercise asks of a sequence diagram's messages (§5.6.2): that one is there (an `edge` check, told in the
 * words of messages), the order a scenario sends them in (`order`) and the fragments around them (`fragment`). A
 * failure names the learner's own messages and where they go wrong, never the reference's order.
 */
type Of<K extends ModelAssertion['check']> = Extract<ModelAssertion, { check: K }>;
const same = (a: string | undefined, b: string | undefined) => normName(a ?? '') === normName(b ?? '');

/** An `edge` check on a sequence diagram: the message from one lifeline to another (with that text, when `edgeLabel` says one). */
export function messageProblem(a: Of<'edge'>, d: ModelDiagram): string | undefined {
  const p = profileOf(d), name = (id: string) => d.nodes.find(n => n.id === id)?.name ?? id;
  const what = a.edgeLabel === undefined ? `從${quote(a.from)}到${quote(a.to)}的${kindLabel(p, a.kind)}` : `訊息${quote(a.edgeLabel)}`;
  const ends = (e: { from: string; to: string }) => same(name(e.from), a.from) && same(name(e.to), a.to);
  const named = a.edgeLabel === undefined ? d.edges.filter(e => ends(e)) : d.edges.filter(e => same(e.label, a.edgeLabel));
  if (named.some(e => ends(e) && e.kind === a.kind)) return undefined;
  if (!named.length) return a.edgeLabel === undefined || !d.edges.some(e => ends(e) && e.kind === a.kind && !e.label?.trim()) ? `還沒有畫出${what}。`
    : `從${quote(a.from)}到${quote(a.to)}的${kindLabel(p, a.kind)}還沒有寫出訊息。`;
  const kind = named.find(ends);
  if (kind) return `${what}畫成了${kindLabel(p, kind.kind)}，種類不對。`;
  return named.some(e => same(name(e.from), a.to) && same(name(e.to), a.from)) ? `${what}的方向相反。` : `${what}的送出者或接收者不對。`;
}

/** A scenario in words: 在「有庫存」成立、「每一本書」重複 2 次時. */
export function scenarioText(d: ModelDiagram, given: ModelScenario): string {
  const loops = Object.entries(given.times ?? {}).map(([g, n]) => `${quote(g)}重複 ${n} 次`);
  const parts = [...given.holds.length ? [`${given.holds.map(quote).join('、')}成立`] : d.fragments?.some(f => f.kind !== 'loop') ? ['守衛都不成立'] : [], ...loops];
  return parts.length ? `在${parts.join('、')}時` : '照圖上的順序';
}

/** An `order` check: the scenario's messages (or all of them, as drawn) in the order asked for. */
export function orderProblem(a: Of<'order'>, d: ModelDiagram): string | undefined {
  const positions = a.given ? expand(d, a.given) : d.edges.map((_, i) => i);
  const sent = positions.map(i => d.edges[i].label?.trim() ?? '').filter(Boolean), when = a.given ? scenarioText(d, a.given) : '照圖上的順序';
  const list = sent.length ? `（你的圖送出的是：${sent.join(' → ')}）` : '（你的圖沒有送出訊息）';
  if (a.exact) {
    const wrong = a.messages.findIndex((m, i) => !same(m, sent[i]));
    if (wrong < 0 && sent.length === a.messages.length) return undefined;
    if (wrong < 0) return `${when}，多送出了 ${sent.length - a.messages.length} 則訊息${list}。`;
    return sent.length <= wrong ? `${when}，少送出了訊息：只有 ${sent.length} 則${list}。` : `${when}，從送出的第 ${wrong + 1} 則${quote(sent[wrong])}開始，訊息或順序不對${list}。`;
  }
  let at = 0;
  for (const [i, m] of a.messages.entries()) {
    const hit = sent.findIndex((x, k) => k >= at && same(x, m));
    if (hit >= 0) { at = hit + 1; continue; }
    return sent.some(x => same(x, m)) && i > 0 ? `${when}，${quote(m)}沒有排在${quote(a.messages[i - 1])}之後${list}。` : `${when}，沒有送出${quote(m)}${list}。`;
  }
  return undefined;
}

/** The labelled messages that one part of a fragment covers, in order. */
const coveredBy = (d: ModelDiagram, f: ModelFragment, part: number): string[] => {
  const run = placeFragments(d).find(x => x.fragment === f)?.parts[part];
  return run ? d.edges.slice(run[0], run[1] + 1).map(e => e.label?.trim() ?? '').filter(Boolean) : [];
};

/** A `fragment` check: a fragment of the kind with exactly these parts. */
export function fragmentProblem(a: Of<'fragment'>, d: ModelDiagram): string | undefined {
  const ofKind = (d.fragments ?? []).filter(f => f.kind === a.kind);
  if (!ofKind.length) return `還沒有畫出 ${a.kind} 片段。`;
  const guards = ofKind.filter(f => f.operands.length === a.parts.length && a.parts.every(x => f.operands.some(o => same(o.guard, x.guard))));
  if (!guards.length) return `沒有一個 ${a.kind} 片段的操作數與守衛都對（要求的是 ${a.parts.length} 個操作數）。`;
  const wrong = (f: ModelFragment) => a.parts.find(x => x.messages && coveredBy(d, f, f.operands.findIndex(o => same(o.guard, x.guard))).map(normName).join('\n') !== x.messages.map(normName).join('\n'));
  if (guards.some(f => !wrong(f))) return undefined;
  return `${a.kind} 片段的操作數 [${wrong(guards[0])!.guard}] 包住的訊息不對。`;
}

/** What a reference sequence diagram implies besides its elements and messages: the order of its messages, and its fragments. */
export function sequenceReference(reference: ModelDiagram): ModelAssertion[] {
  const out: ModelAssertion[] = [];
  for (const [i, f] of (reference.fragments ?? []).entries()) out.push({ id: `ref:fragment:${i + 1}`, label: `參考模型的 ${f.kind} 片段`, check: 'fragment', kind: f.kind,
    parts: f.operands.map((o, k) => ({ guard: o.guard, messages: coveredBy(reference, f, k) })) });
  const labels = reference.edges.map(e => e.label?.trim() ?? '').filter(Boolean);
  if (labels.length) out.push({ id: 'ref:order', label: '訊息的順序與參考模型相同', check: 'order', messages: labels, exact: true });
  return out;
}

/** The guards a sequence diagram writes, else left out (validate-sequence.ts: they come from the exercise's list). */
export const guardsWritten = (d: ModelDiagram): string[] => (d.fragments ?? []).flatMap(f => f.operands.map(o => o.guard)).filter(g => !isElse(g));
/** How deep the fragments of a diagram nest. */
export const nestingOf = (d: ModelDiagram): number => Math.max(0, ...sequenceRows(d).map(r => r.row === 'start' ? r.depth + 1 : 0));
