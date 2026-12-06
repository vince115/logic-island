import { normName, quote } from './profiles';
import type { ModelDiagram, ModelGroup, ModelNode } from './types';

/*
 * MD1: small graph helpers shared by the rules and the assertions: elements by id and by name, and the cycles of one
 * kind of relationship (found in model order, so the result is the same every time).
 */

export const nodeMap = (d: ModelDiagram) => new Map(d.nodes.map(n => [n.id, n]));
export const groupMap = (d: ModelDiagram) => new Map((d.groups ?? []).map(g => [g.id, g]));
/** An element's name for a message, 「借書」 (its id if it is not in the diagram). */
export const nameIn = (d: ModelDiagram) => { const nodes = nodeMap(d); return (id: string) => quote(nodes.get(id)?.name ?? id); };

/** The elements and groups whose name matches (normalized, §5.3). */
export function named(d: ModelDiagram, name: string): (ModelNode | ModelGroup)[] {
  const n = normName(name);
  return [...d.nodes, ...d.groups ?? []].filter(x => normName(x.name) === n);
}
export const nodesNamed = (d: ModelDiagram, name: string): ModelNode[] => { const n = normName(name); return d.nodes.filter(x => normName(x.name) === n); };

/**
 * The cycles of the relationships of `kind` (edges joining an element to itself are not cycles here: model.ends reports
 * them). Each cycle once, as the ids along it with the first repeated at the end, found by a depth-first search in model
 * order.
 */
export function cyclesOf(d: ModelDiagram, kind: string): string[][] {
  const out = new Map<string, string[]>();
  const next = new Map<string, string[]>();
  for (const e of d.edges) if (e.kind === kind && e.from !== e.to) next.set(e.from, [...next.get(e.from) ?? [], e.to]);
  const state = new Map<string, 'open' | 'done'>(), stack: string[] = [];
  const visit = (id: string) => {
    state.set(id, 'open'); stack.push(id);
    for (const to of next.get(id) ?? []) {
      if (state.get(to) === 'open') {
        const cycle = [...stack.slice(stack.indexOf(to)), to];
        const key = [...new Set(cycle)].sort().join('|');
        if (!out.has(key)) out.set(key, cycle);
      } else if (!state.has(to)) visit(to);
    }
    stack.pop(); state.set(id, 'done');
  };
  for (const n of d.nodes) if (!state.has(n.id)) visit(n.id);
  return [...out.values()];
}
