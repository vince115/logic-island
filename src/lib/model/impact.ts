import { nodesNamed } from './graph';
import { normName, quote, spaced } from './profiles';
import type { ModelAssertion, ModelDiagram, ModelNotation } from './types';

/*
 * MD6: what a change affects (§5.6.3): everything that depends on the changed element, directly or through others.
 * Class diagrams: inheriting, implementing, depending on, knowing (a one-way association) and holding (aggregation,
 * composition) an element is depending on it; an association without a direction counts both ways. Architecture
 * diagrams: using, calling, reading and writing is depending on it; a filter depends on the one before it in its pipe;
 * whoever publishes to or subscribes to a queue depends on the queue, and a subscriber also on whoever publishes what it
 * subscribes to (not the other way round: a publisher does not know who listens). It is what the diagram says may be
 * affected, not a proof that it will be: the wording on the page says so.
 */

export const IMPACT_NOTATIONS: readonly ModelNotation[] = ['class', 'component'];
const FORWARD = ['generalization', 'realization', 'dependency', 'navigable', 'aggregation', 'composition', 'use', 'call', 'read', 'write', 'publish', 'subscribe'];

/** [dependent, what it depends on], by id. */
export function dependencies(d: ModelDiagram): [string, string][] {
  const out: [string, string][] = [];
  for (const e of d.edges) {
    if (e.from === e.to) continue;
    if (FORWARD.includes(e.kind)) out.push([e.from, e.to]);
    if (e.kind === 'association') out.push([e.from, e.to], [e.to, e.from]);
    if (e.kind === 'pipe') out.push([e.to, e.from]);
    if (e.kind !== 'subscribe') continue;
    // A subscriber depends on what is published: all of it, unless both say which event it is.
    const event = normName(e.label ?? '');
    for (const x of d.edges) if (x.kind === 'publish' && x.to === e.to && x.from !== e.from) { const other = normName(x.label ?? ''); if (!event || !other || event === other) out.push([e.from, x.from]); }
  }
  return out;
}

/** What a change of an element may affect: those that depend on it, and those that depend on them (in model order). */
export function impactOf(d: ModelDiagram, id: string): { direct: string[]; indirect: string[] } {
  const pairs = dependencies(d), direct = new Set(pairs.filter(([, on]) => on === id).map(([a]) => a)), seen = new Set([id, ...direct]), queue = [...direct];
  while (queue.length) { const at = queue.shift()!; for (const [a, on] of pairs) if (on === at && !seen.has(a)) { seen.add(a); queue.push(a); } }
  direct.delete(id);
  return { direct: d.nodes.filter(n => direct.has(n.id)).map(n => n.id), indirect: d.nodes.filter(n => n.id !== id && seen.has(n.id) && !direct.has(n.id)).map(n => n.id) };
}

/** The shortest way a change reaches an element, as names from the element back to what changed: 「畫面」→「訂單」→「資料庫」. */
function wayBack(d: ModelDiagram, from: string, changed: string): string {
  const pairs = dependencies(d), before = new Map<string, string>(), queue = [from];
  while (queue.length && !before.has(changed)) { const at = queue.shift()!; for (const [a, on] of pairs) if (a === at && on !== from && !before.has(on)) { before.set(on, at); queue.push(on); } }
  const path = [changed];
  while (path[0] !== from && before.has(path[0])) path.unshift(before.get(path[0])!);
  return path.map(id => quote(d.nodes.find(n => n.id === id)?.name ?? id)).join(' → ');
}

const list = (names: readonly string[]) => names.map(quote).join('、');

/** An example's elements followed through the diagram, one line each. */
export function impactLines(d: ModelDiagram, names: readonly string[]): string[] {
  return names.flatMap(name => {
    const n = nodesNamed(d, name)[0];
    if (!n) return [];
    const { direct, indirect } = impactOf(d, n.id), say = (ids: string[]) => list(d.nodes.filter(x => ids.includes(x.id)).map(x => x.name));
    if (!direct.length) return [spaced(`改動${quote(n.name)}：圖上沒有別的元素依賴它。`)];
    return [spaced(`改動${quote(n.name)}：直接依賴它的是${say(direct)}${indirect.length ? `，再經由它們依賴它的是${say(indirect)}` : ''}，一共 ${direct.length + indirect.length} 個要檢查。`)];
  });
}

/** An `impact` check: what is wrong, read from the learner's own diagram. */
export function impactProblem(a: Extract<ModelAssertion, { check: 'impact' }>, d: ModelDiagram): string | undefined {
  const needed = [a.of, ...a.is ?? [], ...a.spares ?? []].filter(name => !nodesNamed(d, name).length);
  if (needed.length) return `要先畫出${[...new Set(needed)].map(quote).join('與')}，才能檢查改動${quote(a.of)}會影響誰。`;
  const n = nodesNamed(d, a.of)[0], { direct, indirect } = impactOf(d, n.id), hit = d.nodes.filter(x => direct.includes(x.id) || indirect.includes(x.id));
  const has = (names: readonly string[], name: string) => names.some(x => normName(x) === normName(name));
  const wrong = hit.find(x => has(a.spares ?? [], x.name) || (a.is && !has(a.is, x.name)));
  if (wrong) return `依你的圖，改動${quote(a.of)}會影響${quote(wrong.name)}（依賴的順序：${wayBack(d, wrong.id, n.id)}），但它不應該受影響。`;
  const missed = a.is?.find(name => !hit.some(x => normName(x.name) === normName(name)));
  return missed === undefined ? undefined : `依你的圖，改動${quote(a.of)}不會影響${quote(missed)}，但它應該受影響。`;
}
