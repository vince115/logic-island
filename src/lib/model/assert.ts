import { hasPath } from './flow';
import { groupMap, named, nodesNamed } from './graph';
import { kindLabel, normName, profileOf, quote, spaced } from './profiles';
import { ruleFailures } from './rules';
import type { ModelAssertion, ModelContext, ModelDiagram, ModelEdge, ModelExercise, ModelGroup, ModelNode, ModelTerm } from './types';

/*
 * MD1: the exercise's assertions (§5.6.2) and fromReference. Assertions name elements by their names (terms), so any
 * ids the learner's diagram has will do. A failure says which aspect is wrong (missing, kind, group, direction, kind of
 * relationship, label) in the learner's own terms, never the reference answer. fromReference turns a reference diagram
 * into node and edge checks and an exact count per kind of relationship; the term bank's distractors (terms that no
 * correct diagram uses) always become no-node checks. MD2: path and no-path along the notation's directed flows (a lane
 * is `in` its pool like an element is in its group; relationships told apart by label get the label in their id).
 */

const unit = (of: 'node' | 'edge' | 'group') => of === 'edge' ? '條' : '個';
function range(min: number | undefined, max: number | undefined, u: string) {
  if (min !== undefined && min === max) return `恰好 ${min} ${u}`;
  if (min !== undefined && max !== undefined) return `${min} 到 ${max} ${u}`;
  return min !== undefined ? `至少 ${min} ${u}` : `至多 ${max} ${u}`;
}

/** The relationships between the elements named `a` and `b`, in either direction. */
function between(d: ModelDiagram, a: string, b: string): { edges: ModelEdge[]; forward: (e: ModelEdge) => boolean } {
  const A = new Set(nodesNamed(d, a).map(n => n.id)), B = new Set(nodesNamed(d, b).map(n => n.id));
  return { edges: d.edges.filter(e => (A.has(e.from) && B.has(e.to)) || (B.has(e.from) && A.has(e.to))), forward: e => A.has(e.from) && B.has(e.to) };
}

/** What is wrong, or undefined when the assertion holds. */
export function assertionMessage(a: ModelAssertion, d: ModelDiagram, ctx: ModelContext = {}): string | undefined {
  const message = rawMessage(a, d, ctx);
  return message === undefined ? undefined : spaced(message);
}
function rawMessage(a: ModelAssertion, d: ModelDiagram, ctx: ModelContext): string | undefined {
  const p = profileOf(d);
  switch (a.check) {
    case 'node': {
      const hits = named(d, a.name);
      if (!hits.length) return `${quote(a.name)}還沒有畫進圖裡。`;
      const ofKind = a.kind ? hits.filter(x => x.kind === a.kind) : hits;
      if (!ofKind.length) return `${quote(a.name)}畫成了${kindLabel(p, hits[0].kind)}，種類不對。`;
      if (a.in !== undefined) {
        const groups = groupMap(d);
        // MD2: a lane is in its pool as an element is in its group.
        const inside = (x: ModelNode | ModelGroup) => !!x.in && normName(groups.get(x.in)?.name ?? '') === normName(a.in!);
        if (!ofKind.some(inside)) return `${quote(a.name)}不在${quote(a.in)}裡。`;
      }
      return undefined;
    }
    case 'no-node': {
      const hits = named(d, a.name).filter(x => !a.kind || x.kind === a.kind);
      if (!hits.length) return undefined;
      return a.kind ? `${quote(a.name)}不應該畫成${kindLabel(p, a.kind)}。` : `${quote(a.name)}不需要畫進這張圖。`;
    }
    case 'edge': {
      const missing = [a.from, a.to].filter(n => !nodesNamed(d, n).length);
      if (missing.length) return `要先畫出${[...new Set(missing)].map(quote).join('與')}，才能檢查${quote(a.from)}與${quote(a.to)}之間的關係。`;
      const info = p.edges[a.kind], { edges, forward } = between(d, a.from, a.to);
      const same = edges.filter(e => e.kind === a.kind), right = info?.directed === false ? same : same.filter(forward);
      if (right.length) {
        if (a.edgeLabel === undefined || right.some(e => normName(e.label ?? '') === normName(a.edgeLabel!))) return undefined;
        const what = info?.labelName ?? '標籤';
        return right.some(e => e.label?.trim()) ? `${quote(a.from)} ${kindLabel(p, a.kind)} ${quote(a.to)} 的${what}不對。` : `${quote(a.from)} ${kindLabel(p, a.kind)} ${quote(a.to)} 還沒有寫出${what}。`;
      }
      if (same.length) return `${quote(a.from)}與${quote(a.to)}之間的${kindLabel(p, a.kind)}方向相反。`;
      if (edges.length) return `${quote(a.from)}與${quote(a.to)}之間的關係種類不對（你畫的是${kindLabel(p, edges[0].kind)}）。`;
      return `${quote(a.from)}與${quote(a.to)}之間少了一條關係。`;
    }
    case 'no-edge': {
      const { edges, forward } = between(d, a.from, a.to);
      if (!a.kind) return edges.length ? `${quote(a.from)}與${quote(a.to)}之間不應該有關係（你畫了${kindLabel(p, edges[0].kind)}）。` : undefined;
      const directed = p.edges[a.kind]?.directed !== false, hits = edges.filter(e => e.kind === a.kind && (!directed || forward(e)));
      if (!hits.length) return undefined;
      return directed ? `${quote(a.from)} 不應該 ${kindLabel(p, a.kind)} ${quote(a.to)}。` : `${quote(a.from)}與${quote(a.to)}之間不應該有${kindLabel(p, a.kind)}。`;
    }
    case 'count': {
      const pool: { kind: string }[] = a.of === 'node' ? d.nodes : a.of === 'edge' ? d.edges : d.groups ?? [];
      const n = pool.filter(x => !a.kind || x.kind === a.kind).length;
      if ((a.min === undefined || n >= a.min) && (a.max === undefined || n <= a.max)) return undefined;
      const what = a.kind ? kindLabel(p, a.kind) : a.of === 'node' ? '元素' : a.of === 'edge' ? '關係' : '群組';
      return `${what}有 ${n} ${unit(a.of)}，要求${range(a.min, a.max, unit(a.of))}。`;
    }
    case 'rule': {
      const failures = ruleFailures(d, [a.rule], ctx);
      return failures.length ? failures.map(f => f.message).join('') : undefined;
    }
    case 'path': case 'no-path': {
      const names = [a.from, a.to, ...a.check === 'path' && a.via !== undefined ? [a.via] : [], ...a.avoid !== undefined ? [a.avoid] : []];
      const missing = [...new Set(names.filter(n => !nodesNamed(d, n).length))];
      if (missing.length) return `要先畫出${missing.map(quote).join('與')}，才能檢查從${quote(a.from)}到${quote(a.to)}的路徑。`;
      const found = hasPath(d, p, a.from, a.to, { via: a.check === 'path' ? a.via : undefined, avoid: a.avoid });
      if (a.check === 'path') {
        if (found) return undefined;
        if (a.via !== undefined) return `從${quote(a.from)}到${quote(a.to)}沒有經過${quote(a.via)}的路徑。`;
        return a.avoid !== undefined ? `從${quote(a.from)}到${quote(a.to)}的每條路徑都經過${quote(a.avoid)}。` : `從${quote(a.from)}走不到${quote(a.to)}。`;
      }
      if (!found) return undefined;
      return a.avoid !== undefined ? `從${quote(a.from)}不經過${quote(a.avoid)}也走得到${quote(a.to)}。` : `從${quote(a.from)}走得到${quote(a.to)}，這張圖不應該有這條路徑。`;
    }
  }
}

/** The ids generated checks have: never written by a lesson. */
export const GENERATED_PREFIXES = ['ref:', 'distractor:'] as const;
export const isGenerated = (id: string) => GENERATED_PREFIXES.some(prefix => id.startsWith(prefix));

/**
 * The checks a reference diagram implies (§5.6.2): each element (kind and group) and each relationship (kind,
 * direction, label) it has, and exactly as many relationships of each kind, so an extra one fails too.
 */
export function fromReference(reference: ModelDiagram): ModelAssertion[] {
  const p = profileOf(reference), nodes = new Map(reference.nodes.map(n => [n.id, n])), groups = groupMap(reference);
  const out: ModelAssertion[] = [];
  for (const g of reference.groups ?? []) out.push({ id: `ref:node:${g.name}`, label: spaced(`參考模型的${kindLabel(p, g.kind)}`), check: 'node', name: g.name, kind: g.kind,
    ...g.in && groups.has(g.in) ? { in: groups.get(g.in)!.name } : {} });
  for (const n of reference.nodes) out.push({ id: `ref:node:${n.name}`, label: spaced(`參考模型的${kindLabel(p, n.kind)}`), check: 'node', name: n.name, kind: n.kind,
    ...n.in && groups.has(n.in) ? { in: groups.get(n.in)!.name } : {} });
  for (const e of reference.edges) {
    const a = nodes.get(e.from)?.name ?? e.from, b = nodes.get(e.to)?.name ?? e.to;
    const [from, to] = p.edges[e.kind]?.directed === false ? [a, b].sort() : [a, b];
    const by = p.edges[e.kind]?.byLabel && e.label ? `:${e.label}` : '';
    out.push({ id: `ref:edge:${e.kind}:${from}>${to}${by}`, label: spaced(`參考模型的${kindLabel(p, e.kind)}`), check: 'edge', kind: e.kind, from, to, ...e.label ? { edgeLabel: e.label } : {} });
  }
  for (const kind of Object.keys(p.edges)) {
    const n = reference.edges.filter(e => e.kind === kind).length;
    out.push({ id: `ref:count:${kind}`, label: spaced(`${kindLabel(p, kind)}的數量與參考模型相同`), check: 'count', of: 'edge', kind, min: n, max: n });
  }
  return out;
}

/** The terms no correct diagram (the solution or an alternative) uses: they must not be drawn. */
export function distractors(e: Pick<ModelExercise, 'terms' | 'solution' | 'alternatives'>): ModelTerm[] {
  const used = new Set([e.solution, ...e.alternatives ?? []].flatMap(d => [...d.nodes, ...d.groups ?? []].map(x => normName(x.name))));
  return e.terms.filter(t => !used.has(normName(t.name)));
}
const distractorChecks = (e: ModelExercise): ModelAssertion[] =>
  distractors(e).map(t => ({ id: `distractor:${t.name}`, label: '詞庫中不需要的詞', check: 'no-node', name: t.name }));

/** Everything an exercise checks besides its rules: its own checks, the reference's (fromReference) and the distractors'. */
export const effectiveChecks = (e: ModelExercise): ModelAssertion[] =>
  [...e.checks, ...e.fromReference ? fromReference(e.solution) : [], ...distractorChecks(e)];
