/*
 * A flow that a learner draws (AG11, docs/curriculum/AG0_AGENT_CAPABILITY.md §5 AE2): where each step leads. The drawing is tried out on the lesson's
 * cases: any one that takes them all where they belong, without doing anything again for nothing, is right.
 */
/** work: one way on; decide: yes or no, as the case has it, and yes in any case from the visit `after` on; end: nothing follows. `needs`: a step that has to come before it. */
export type WiringNode = { id: string; label: string; needs?: string } & ({ kind: 'work' } | { kind: 'decide'; asks: string; after?: number } | { kind: 'end' });
export interface WiringData { start: string; nodes: readonly WiringNode[]; cases: readonly { id: string; label: string; facts: Readonly<Record<string, boolean>>; /** Where it belongs, and the steps that it passes just so many times on the way. */ end: string; visits?: Readonly<Record<string, number>> }[] }
export type WiringTrouble = { kind: 'early'; at: string; needs: string } | { kind: 'open'; at: string } | { kind: 'round' };
export interface WiringRun { path: string[]; end?: string; trouble?: WiringTrouble }
/** Every way out of a step, by the key that an answer has for it. */
export const exitsOf = (x: WiringData) => x.nodes.flatMap(n => n.kind === 'end' ? [] : n.kind === 'work' ? [{ key: n.id, label: `「${n.label}」之後` }] : [{ key: `${n.id}.yes`, label: `「${n.label}」：是` }, { key: `${n.id}.no`, label: `「${n.label}」：否` }]);
const MOST = 30;
export function wiringRun(x: WiringData, wires: Readonly<Record<string, string>>, id: string): WiringRun {
  const c = x.cases.find(k => k.id === id); if (!c) throw new Error(`no case ${id}`);
  const path: string[] = []; let at = x.start;
  for (;;) {
    const node = x.nodes.find(n => n.id === at); if (!node) throw new Error(`no step ${at}`);
    const early = node.needs !== undefined && !path.includes(node.needs); path.push(at); const stop = (trouble?: WiringTrouble): WiringRun => ({ path, end: trouble ? undefined : at, trouble });
    if (early) return stop({ kind: 'early', at, needs: node.needs! }); if (node.kind === 'end') return stop(); if (path.length >= MOST) return stop({ kind: 'round' });
    const next = wires[node.kind === 'work' ? at : `${at}.${c.facts[node.asks] || path.filter(p => p === at).length >= (node.after ?? Infinity) ? 'yes' : 'no'}`]; if (!next) return stop({ kind: 'open', at }); at = next;
  }
}
export function wiringDataProblems(x: WiringData): string[] {
  const problems: string[] = [], ids = x.nodes.map(n => n.id), known = (id: string) => { if (!ids.includes(id)) problems.push(`no step ${id}`); }, again = (list: readonly string[]) => new Set(list).size !== list.length;
  if (again(ids) || again(x.cases.map(c => c.id)) || again(x.nodes.map(n => n.label))) problems.push('two steps or two cases have the same id or name'); known(x.start); for (const n of x.nodes) { if (n.needs) known(n.needs); if (!n.label.trim()) problems.push(`step ${n.id} has no name`); }
  for (const c of x.cases) { for (const id of Object.keys(c.visits ?? {})) known(id); const end = x.nodes.find(n => n.id === c.end); if (!end) known(c.end); else if (end.kind !== 'end') problems.push(`case ${c.id}: ${c.end} is no end`); for (const n of x.nodes) if (n.kind === 'decide' && c.facts[n.asks] === undefined) problems.push(`case ${c.id}: nothing says whether ${n.asks}`); }
  for (const n of x.nodes) if (n.kind === 'end' && !x.cases.some(c => c.end === n.id)) problems.push(`no case ends at ${n.id}`);
  return problems;
}
