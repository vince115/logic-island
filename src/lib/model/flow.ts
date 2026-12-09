import { normName } from './profiles';
import type { FlowSpec, NotationProfile } from './profiles';
import type { ModelDiagram, ModelEdge, ModelNode } from './types';

/*
 * MD2: the flow core (docs/curriculum/SA0_MODEL_DIAGRAM_CAPABILITY.md §5.6.3, §5.6.4): the graph of a process diagram's
 * flow edges between its flow elements, and the analyses the rules (flow-rules.ts), the `path` assertions and the
 * layered layout share. Everything walks in model order, so the results (which edge is a back edge, which split pairs
 * with which merge) are the same every time. Pure functions; diagrams have at most 30 elements, so the plain iterative
 * dominator sets are cheap.
 *  - back edges: a depth-first search from the start events (then from any element not reached yet), in model order;
 *    an edge to an element still on the search's stack closes a cycle and is a back edge.
 *  - dominators: an element d dominates n when every path from the start events to n passes d; post-dominators are the
 *    same on the reversed graph without back edges, from a virtual exit every sink leads to.
 *  - pairing (§5.6.4): every split's immediate post-dominator is its merge. An exclusive split pairs with an exclusive
 *    merge, or with the virtual exit (its branches end separately); a parallel split pairs with a parallel merge of as
 *    many branches. Every merge is the merge of exactly one split. This is the site's simplification, not BPMN's
 *    complete semantics (the rules say 「本課的規則」).
 */

export type FlowRole = 'start' | 'end' | 'task' | 'xor' | 'and';
const ROLES: readonly FlowRole[] = ['start', 'end', 'task', 'xor', 'and'];
export const roleOf = (spec: FlowSpec, kind: string): FlowRole | undefined => ROLES.find(r => spec[r].includes(kind));

export interface FlowGraph {
  /** The flow elements, in model order. */
  nodes: ModelNode[];
  role: (id: string) => FlowRole | undefined;
  /** The flow edges between two different flow elements, in model order (a self-loop is model.ends's to report). */
  edges: ModelEdge[];
  out: (id: string) => ModelEdge[];
  in: (id: string) => ModelEdge[];
  starts: string[]; ends: string[];
}

export function flowGraph(d: ModelDiagram, spec: FlowSpec): FlowGraph {
  const roles = new Map<string, FlowRole>();
  for (const n of d.nodes) { const r = roleOf(spec, n.kind); if (r) roles.set(n.id, r); }
  const nodes = d.nodes.filter(n => roles.has(n.id));
  const edges = d.edges.filter(e => e.kind === spec.edge && roles.has(e.from) && roles.has(e.to) && e.from !== e.to);
  const outs = new Map<string, ModelEdge[]>(), ins = new Map<string, ModelEdge[]>();
  for (const e of edges) { outs.set(e.from, [...outs.get(e.from) ?? [], e]); ins.set(e.to, [...ins.get(e.to) ?? [], e]); }
  const ofRole = (r: FlowRole) => nodes.filter(n => roles.get(n.id) === r).map(n => n.id);
  return { nodes, role: id => roles.get(id), edges, out: id => outs.get(id) ?? [], in: id => ins.get(id) ?? [], starts: ofRole('start'), ends: ofRole('end') };
}
export const flowOf = (d: ModelDiagram, p: NotationProfile): FlowGraph | undefined => p.flow ? flowGraph(d, p.flow) : undefined;

/** Everything reached from `roots` (themselves included) along `next`, never entering `blocked`. */
export function reach(roots: readonly string[], next: (id: string) => readonly string[], blocked: ReadonlySet<string> = new Set()): Set<string> {
  const seen = new Set<string>(), queue = roots.filter(r => !blocked.has(r));
  for (const r of queue) seen.add(r);
  while (queue.length) for (const to of next(queue.shift()!)) if (!seen.has(to) && !blocked.has(to)) { seen.add(to); queue.push(to); }
  return seen;
}

/**
 * The back edges of a directed graph: a depth-first search from `roots` first, then from every element of `order` not
 * reached yet, each in order, following each element's out-edges in order. Removing them leaves a graph without cycles.
 */
export function backEdges(order: readonly string[], roots: readonly string[], out: (id: string) => readonly ModelEdge[]): Set<string> {
  const back = new Set<string>(), state = new Map<string, 'open' | 'done'>();
  const visit = (id: string) => {
    state.set(id, 'open');
    for (const e of out(id)) {
      if (e.to === e.from) continue;
      if (state.get(e.to) === 'open') back.add(e.id);
      else if (!state.has(e.to)) visit(e.to);
    }
    state.set(id, 'done');
  };
  for (const id of [...roots, ...order]) if (!state.has(id)) visit(id);
  return back;
}

/** The dominator set of every element reached from `entry` along `next` (each set includes the element itself). */
export function dominators(entry: string, next: (id: string) => readonly string[]): Map<string, Set<string>> {
  const order = [...reach([entry], next)], preds = new Map<string, string[]>();
  for (const a of order) for (const b of next(a)) preds.set(b, [...preds.get(b) ?? [], a]);
  const dom = new Map(order.map(n => [n, new Set(n === entry ? [entry] : order)]));
  for (let changed = true; changed;) {
    changed = false;
    for (const n of order) {
      if (n === entry) continue;
      const sets = (preds.get(n) ?? []).map(p => dom.get(p)!);
      const next = new Set([n, ...[...sets[0] ?? []].filter(x => sets.every(s => s.has(x)))]);
      if (next.size !== dom.get(n)!.size) { dom.set(n, next); changed = true; }
    }
  }
  return dom;
}
/** The closest strict dominator (dominators form a chain, so the one with the most dominators of its own). */
export function immediate(dom: ReadonlyMap<string, ReadonlySet<string>>, n: string): string | undefined {
  const strict = [...dom.get(n) ?? []].filter(x => x !== n);
  return strict.sort((a, b) => dom.get(b)!.size - dom.get(a)!.size)[0];
}

export const ENTRY = '\u0000entry';
export const EXIT = '\u0000exit';

/** A flow graph's structure: back edges, the graph without them, splits, merges and every split's immediate post-dominator. */
export interface FlowStructure {
  back: Set<string>;
  dagOut: (id: string) => ModelEdge[];
  dagIn: (id: string) => ModelEdge[];
  /** Gateways with two or more out-edges (and at most one in-edge) once back edges are removed. */
  splits: string[];
  /** Gateways with two or more in-edges (and at most one out-edge) once back edges are removed. */
  merges: string[];
  /** A split's immediate post-dominator: an element id, or EXIT. */
  ipdom: Map<string, string>;
  /** Dominators on the whole graph (back edges included), from the start events. */
  dom: Map<string, Set<string>>;
}

export function flowStructure(g: FlowGraph): FlowStructure {
  const order = g.nodes.map(n => n.id);
  const back = backEdges(order, g.starts, g.out);
  const dagOut = (id: string) => g.out(id).filter(e => !back.has(e.id)), dagIn = (id: string) => g.in(id).filter(e => !back.has(e.id));
  const gateway = (id: string) => g.role(id) === 'xor' || g.role(id) === 'and';
  const splits = order.filter(id => gateway(id) && dagOut(id).length >= 2 && dagIn(id).length <= 1);
  const merges = order.filter(id => gateway(id) && dagIn(id).length >= 2 && dagOut(id).length <= 1);
  // Post-dominators: the reversed graph without back edges, from a virtual exit every sink leads to.
  const sinks = order.filter(id => !dagOut(id).length);
  const pdom = dominators(EXIT, id => id === EXIT ? sinks : dagIn(id).map(e => e.from));
  const ipdom = new Map(splits.map(s => [s, immediate(pdom, s) ?? EXIT]));
  const dom = dominators(ENTRY, id => id === ENTRY ? g.starts : g.out(id).map(e => e.to));
  return { back, dagOut, dagIn, splits, merges, ipdom, dom };
}

/** The relationships a path follows (the profile's `pathEdges`), from each element. */
export function pathNext(d: ModelDiagram, p: NotationProfile): (id: string) => string[] {
  const kinds = p.pathEdges ?? [], next = new Map<string, string[]>();
  for (const e of d.edges) if (kinds.includes(e.kind)) next.set(e.from, [...next.get(e.from) ?? [], e.to]);
  return id => next.get(id) ?? [];
}

/**
 * Whether some path leads from an element named `from` to one named `to` (through one named `via`, never entering one
 * named `avoid`). A path from an element to itself needs at least one step.
 */
export function hasPath(d: ModelDiagram, p: NotationProfile, from: string, to: string, opts: { via?: string; avoid?: string } = {}): boolean {
  const ids = (name: string) => d.nodes.filter(n => normName(n.name) === normName(name)).map(n => n.id);
  const next = pathNext(d, p), blocked = new Set(opts.avoid ? ids(opts.avoid) : []);
  const leads = (a: readonly string[], b: readonly string[]) => {
    const targets = new Set(b);
    return [...reach(a.flatMap(next), next, blocked)].some(id => targets.has(id));
  };
  const A = ids(from).filter(id => !blocked.has(id)), B = ids(to).filter(id => !blocked.has(id));
  if (opts.via === undefined) return leads(A, B);
  const V = ids(opts.via).filter(id => !blocked.has(id));
  return V.some(v => leads(A, [v]) && leads([v], B));
}
