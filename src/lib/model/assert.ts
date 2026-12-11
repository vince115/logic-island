import { MEMBER_LABELS, memberText, sameMember, VISIBILITY_NAMES } from './class';
import { hasPath } from './flow';
import { groupMap, named, nodesNamed } from './graph';
import { impactProblem } from './impact';
import { sameMultiplicity } from './multiplicity';
import { kindLabel, normName, profileOf, quote, spaced } from './profiles';
import { ruleFailures } from './rules';
import { fragmentProblem, messageProblem, orderProblem, sequenceReference } from './sequence-assert';
import { depthProblem } from './sitemap';
import { runProblem, transitionProblem } from './state-assert';
import type { ModelAssertion, ModelContext, ModelDiagram, ModelEdge, ModelExercise, ModelGroup, ModelMemberTerm, ModelNode, ModelTerm } from './types';

/*
 * MD1: the exercise's assertions (§5.6.2) and fromReference. Assertions name elements by their names (terms), so any
 * ids the learner's diagram has will do. A failure says which aspect is wrong (missing, kind, group, direction, kind of
 * relationship, label) in the learner's own terms, never the reference answer. fromReference turns a reference diagram
 * into node and edge checks and an exact count per kind of relationship; the term bank's distractors (terms that no
 * correct diagram uses) always become no-node checks. MD2: path and no-path along the notation's directed flows (a lane
 * is `in` its pool like an element is in its group; relationships told apart by label get the label in their id). MD3:
 * members of a class, and the multiplicities at a relationship's ends; fromReference also checks every member the
 * reference's classes have and how many each class has, and the member bank's distractors become no-member checks.
 * MD4: messages, their order in a scenario and the fragments around them (sequence-assert.ts). MD5: a transition's
 * guard and action, and what a state machine does with a sequence of events (state-assert.ts). MD6: what a change
 * affects (impact.ts). MD7: how deep a site map's page is (sitemap.ts).
 */

const unit = (of: 'node' | 'edge' | 'group' | 'member', edge = '條') => of === 'edge' ? edge : '個';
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

/**
 * MD3: what is wrong with the multiplicities of the relationships `edges` (any one that has them all will do), read
 * from the assertion's side: `ends.from` is the one at the element the assertion calls `from`, however the line was drawn.
 */
function endsMessage(a: Extract<ModelAssertion, { check: 'edge' }>, edges: readonly ModelEdge[], forward: (e: ModelEdge) => boolean, what: string): string | undefined {
  const written = (e: ModelEdge, flip: boolean) => flip ? { from: e.ends?.to, to: e.ends?.from } : { from: e.ends?.from, to: e.ends?.to };
  const self = normName(a.from) === normName(a.to);
  const sides = [['from', a.from, a.to], ['to', a.to, a.from]] as const;
  const wrong = (w: { from?: string; to?: string }) => sides.find(([side]) => a.ends?.[side] !== undefined && !sameMultiplicity(a.ends[side], w[side]));
  // An element's relationship with itself reads either way round.
  const readings = edges.flatMap(e => self ? [written(e, false), written(e, true)] : [written(e, !forward(e))]);
  if (readings.some(w => !wrong(w))) return undefined;
  const w = readings[0], [side, here, other] = wrong(w)!, text = w[side]?.trim();
  if (self) return `${quote(a.from)}與自己的${what}，兩端的多重性${text ? '不對' : '還沒有都寫出來'}。`;
  return `${quote(a.from)}與${quote(a.to)}的${what}，${quote(here)}那一端${text ? `的多重性不對（你寫的是 ${text}）` : '還沒有寫出多重性'}：它說的是每個${quote(other)}對應幾個${quote(here)}。`;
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
      if (missing.length) return `要先畫出${[...new Set(missing)].map(quote).join('與')}，才能檢查${quote(a.from)}與${quote(a.to)}之間的${p.relation ?? '關係'}。`;
      if (d.notation === 'sequence') return messageProblem(a, d);
      const info = p.edges[a.kind], { edges, forward } = between(d, a.from, a.to);
      const same = edges.filter(e => e.kind === a.kind), right = info?.directed === false ? same : same.filter(forward);
      if (right.length) {
        const labelled = a.edgeLabel === undefined ? right : right.filter(e => normName(e.label ?? '') === normName(a.edgeLabel!));
        if (labelled.length) return a.ends ? endsMessage(a, labelled, forward, kindLabel(p, a.kind)) : transitionProblem(a, labelled);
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
      const holders = a.of !== 'member' ? [] : a.in === undefined ? d.nodes : nodesNamed(d, a.in);
      // MD3: a class not drawn yet is a node check's failure, not a wrong count of its members.
      if (a.of === 'member' && a.in !== undefined && !holders.length) return undefined;
      const pool: { kind: string }[] = a.of === 'member' ? holders.flatMap(x => x.members ?? []) : a.of === 'node' ? d.nodes : a.of === 'edge' ? d.edges : [...d.groups ?? [], ...d.fragments ?? []];
      const n = pool.filter(x => !a.kind || x.kind === a.kind).length;
      if ((a.min === undefined || n >= a.min) && (a.max === undefined || n <= a.max)) return undefined;
      const member = a.of === 'member' ? `${a.in !== undefined ? `${quote(a.in)}的` : ''}${MEMBER_LABELS[a.kind as keyof typeof MEMBER_LABELS] ?? '成員'}` : '';
      const what = member || (a.kind ? kindLabel(p, a.kind) : a.of === 'node' ? '元素' : a.of === 'edge' ? p.relation ?? '關係' : p.fragments ? '片段' : '群組'), u = unit(a.of, p.relationUnit);
      return `${what}有 ${n} ${u}，要求${range(a.min, a.max, u)}。`;
    }
    case 'rule': {
      const failures = ruleFailures(d, [a.rule], ctx);
      return failures.length ? failures.map(f => f.message).join('') : undefined;
    }
    case 'member': case 'no-member': {
      const is = (m: ModelMemberTerm) => sameMember(m, { kind: a.member, name: a.name, params: a.params });
      const what = `${MEMBER_LABELS[a.member]}${quote(memberText({ kind: a.member, name: a.name, params: a.params }))}`;
      if (a.check === 'no-member') {
        const hit = (a.of === undefined ? d.nodes : nodesNamed(d, a.of)).find(n => n.members?.some(is));
        return hit ? `${quote(hit.name)}不應該有${what}。` : undefined;
      }
      const owners = nodesNamed(d, a.of);
      if (!owners.length) return `要先畫出${quote(a.of)}，才能檢查它的${MEMBER_LABELS[a.member]}。`;
      const found = owners.flatMap(n => n.members ?? []).filter(is);
      if (!found.length) {
        const other = d.nodes.find(n => n.members?.some(is));
        return other ? `${what}不應該放在${quote(other.name)}裡。` : `還沒有把${what}放進類別裡。`;
      }
      if (a.visibility === undefined || found.some(m => m.visibility === a.visibility)) return undefined;
      const chosen = found[0].visibility;
      return `${quote(a.of)}的${what}${chosen ? `可見性不對（你選的是${VISIBILITY_NAMES[chosen]}）` : '還沒有寫出可見性'}。`;
    }
    case 'run': return runProblem(a, d);
    case 'impact': return impactProblem(a, d);
    case 'depth': return depthProblem(a, d);
    case 'order': return orderProblem(a, d);
    case 'fragment': return fragmentProblem(a, d);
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
    // MD5: a state machine's transitions with the same event are told apart by their guards.
    const state = reference.notation === 'state', by = `${p.edges[e.kind]?.byLabel && e.label ? `:${e.label}` : ''}${e.guard ? ` [${e.guard}]` : ''}`;
    // MD4: a message drawn twice (in two parts of a fragment) is one check; ref:order asks for both.
    if (out.some(x => x.id === `ref:edge:${e.kind}:${from}>${to}${by}`)) continue;
    out.push({ id: `ref:edge:${e.kind}:${from}>${to}${by}`, label: spaced(`參考模型的${kindLabel(p, e.kind)}`), check: 'edge', kind: e.kind, from, to, ...e.label ? { edgeLabel: e.label } : {},
      ...e.ends?.from || e.ends?.to ? { ends: from === a ? e.ends : { from: e.ends.to, to: e.ends.from } } : {}, ...state ? { guard: e.guard ?? '', action: e.action ?? '' } : {} });
  }
  // MD3: what each class holds, and exactly that many members (only when the reference writes members at all).
  if (reference.nodes.some(n => n.members?.length)) for (const n of reference.nodes) {
    for (const m of n.members ?? []) out.push({ id: `ref:member:${n.name}.${memberText({ ...m, type: undefined })}`, label: '參考模型的成員', check: 'member', of: n.name, member: m.kind, name: m.name,
      ...m.params !== undefined ? { params: m.params } : {}, ...m.visibility ? { visibility: m.visibility } : {} });
    out.push({ id: `ref:members:${n.name}`, label: '成員的數量與參考模型相同', check: 'count', of: 'member', in: n.name, min: n.members?.length ?? 0, max: n.members?.length ?? 0 });
  }
  if (reference.notation === 'sequence') out.push(...sequenceReference(reference));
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
/** MD3: the members of the bank that no correct diagram gives to any class. */
export function memberDistractors(e: Pick<ModelExercise, 'members' | 'solution' | 'alternatives'>): ModelMemberTerm[] {
  const used = [e.solution, ...e.alternatives ?? []].flatMap(d => d.nodes.flatMap(n => n.members ?? []));
  return (e.members ?? []).filter(m => !used.some(u => sameMember(u, m)));
}
const distractorChecks = (e: ModelExercise): ModelAssertion[] => [
  ...distractors(e).map((t): ModelAssertion => ({ id: `distractor:${t.name}`, label: '詞庫中不需要的詞', check: 'no-node', name: t.name })),
  ...memberDistractors(e).map((m): ModelAssertion => ({ id: `distractor:member:${memberText({ ...m, type: undefined })}`, label: '成員庫中不需要的成員', check: 'no-member', member: m.kind, name: m.name,
    ...m.params !== undefined ? { params: m.params } : {} })),
];

/** Everything an exercise checks besides its rules: its own checks, the reference's (fromReference) and the distractors'. */
export const effectiveChecks = (e: ModelExercise): ModelAssertion[] =>
  [...e.checks, ...e.fromReference ? fromReference(e.solution) : [], ...distractorChecks(e)];
