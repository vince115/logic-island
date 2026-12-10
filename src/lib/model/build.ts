import type { ModelDiagram, ModelEdge, ModelGroup, ModelNode } from './types';

/*
 * Builders for lesson content (SA07, MIS04, MIS08): a diagram written with names instead of ids. The engine, the
 * drawing and the editor never import this module; a lesson's content calls it once, when the content is loaded.
 */

/** A relationship by names: [kind, from, to, label]. */
export type Link = [kind: string, from: string, to: string, label?: string];

/** Relationships by element names (each name once in the diagram); ids `${prefix}e1…`. */
export function links(nodes: readonly ModelNode[], list: readonly Link[], prefix: string): ModelEdge[] {
  const id = (name: string) => nodes.find(n => n.name === name)?.id ?? `missing:${name}`;
  return list.map(([kind, from, to, label], i) => ({ id: `${prefix}e${i + 1}`, kind, from: id(from), to: id(to), ...label ? { label } : {} }));
}

/** A DFD from names: elements [kind, name] and data flows [kind, from, to, data] (ids `${prefix}n1…`, `${prefix}e1…`). */
export function dfd(spec: { nodes: [kind: string, name: string][]; links?: Link[]; refines?: { diagram: string; node: string }; view?: 'context' }, prefix = ''): ModelDiagram {
  const nodes: ModelNode[] = spec.nodes.map(([kind, name], i) => ({ id: `${prefix}n${i + 1}`, kind, name }));
  return { notation: 'dfd', nodes, edges: links(nodes, spec.links ?? [], prefix), ...spec.refines ? { refines: spec.refines } : {}, ...spec.view ? { view: spec.view } : {} };
}

/**
 * A BPMN diagram from names: pools (each with its lanes, or none), elements [kind, name, the lane or pool they are in]
 * and flows. Ids: groups `${prefix}g1…` (a pool, then its lanes), elements `${prefix}n1…`, flows `${prefix}e1…`.
 */
export function bpmn(spec: { pools?: [name: string, lanes?: string[]][]; nodes: [kind: string, name: string, where?: string][]; links?: Link[] }, prefix = ''): ModelDiagram {
  const groups: ModelGroup[] = [];
  const group = (g: Omit<ModelGroup, 'id'>) => { const x = { id: `${prefix}g${groups.length + 1}`, ...g }; groups.push(x); return x; };
  for (const [name, lanes] of spec.pools ?? []) { const pool = group({ kind: 'pool', name }); for (const lane of lanes ?? []) group({ kind: 'lane', name: lane, in: pool.id }); }
  const groupId = (name: string) => groups.find(g => g.name === name)?.id ?? `missing:${name}`;
  const nodes: ModelNode[] = spec.nodes.map(([kind, name, where], i) => ({ id: `${prefix}n${i + 1}`, kind, name, ...where ? { in: groupId(where) } : {} }));
  return { notation: 'bpmn', nodes, edges: links(nodes, spec.links ?? [], prefix), ...groups.length ? { groups } : {} };
}
