import type { ModelDiagram, ModelEdge, ModelFragment, ModelGroup, ModelMember, ModelMemberTerm, ModelNode, ModelVisibility } from './types';

/*
 * Builders for lesson content (SA07 on, MIS04, MIS08): a diagram written with names instead of ids. The engine, the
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

/** MD3: a class relationship by names: [kind, from, to, the multiplicities at the two ends, name]. */
export type ClassLink = [kind: string, from: string, to: string, ends?: [from: string, to: string], label?: string];

/** MD3: a member as it is written: 「-學號：String」, 「+選課(課程)：boolean」, 「+計算() {abstract}」; an enumeration's value with `literal`. */
export function member(text: string, literal = false): ModelMember {
  const abstract = text.endsWith('{abstract}'), plain = (abstract ? text.slice(0, -'{abstract}'.length) : text).trim();
  const mark = '+-#~'.includes(plain[0]) && !literal ? plain[0] as ModelVisibility : undefined, body = (mark ? plain.slice(1) : plain).trim();
  if (literal) return { kind: 'literal', name: body };
  const m = /^([^(：:]+)(\(([^)]*)\))?\s*(?:[：:](.+))?$/.exec(body);
  if (!m) throw new Error(`not a member: ${text}`);
  return { kind: m[2] ? 'operation' : 'attribute', name: m[1].trim(), ...m[2] ? { params: m[3].trim() } : {}, ...m[4] ? { type: m[4].trim() } : {}, ...abstract ? { abstract: true } : {}, ...mark ? { visibility: mark } : {} };
}

/** MD3: an exercise's member bank, as members are written (a visibility is the learner's to choose, so it is left out). */
export const memberBank = (members: readonly string[], values: readonly string[] = []): ModelMemberTerm[] =>
  [...members.map(text => member(text)), ...values.map(text => member(text, true))].map(m => ({ kind: m.kind, name: m.name,
    ...m.params !== undefined ? { params: m.params } : {}, ...m.type ? { type: m.type } : {}, ...m.abstract ? { abstract: true } : {} }));

/** MD3: a class diagram from names: elements [kind, name, members] and relationships (ids `${prefix}n1…`, `${prefix}e1…`). */
export function classes(spec: { nodes: [kind: string, name: string, members?: string[]][]; links?: ClassLink[] }, prefix = ''): ModelDiagram {
  const nodes: ModelNode[] = spec.nodes.map(([kind, name, members], i) => ({ id: `${prefix}n${i + 1}`, kind, name, ...members ? { members: members.map(t => member(t, kind === 'enumeration')) } : {} }));
  const list = spec.links ?? [], edges = links(nodes, list.map(([kind, from, to, , label]): Link => [kind, from, to, label]), prefix);
  return { notation: 'class', nodes, edges: edges.map((e, i) => { const ends = list[i][3]; return ends ? { ...e, ends: { from: ends[0], to: ends[1] } } : e; }) };
}

/**
 * MD4: a sequence diagram from names: actors and lifelines [kind, name, class] from left to right, messages [kind, from,
 * to, text] in order, and fragments [kind, parts], each part [guard, first, last] by message number (from 1). Ids:
 * `${prefix}n1…`, `${prefix}e1…`, `${prefix}f1…`.
 */
export function sequence(spec: { nodes: [kind: string, name: string, type?: string][]; messages?: Link[]; fragments?: [kind: string, parts: [guard: string, first: number, last: number][]][] }, prefix = ''): ModelDiagram {
  const nodes: ModelNode[] = spec.nodes.map(([kind, name, type], i) => ({ id: `${prefix}n${i + 1}`, kind, name, ...type ? { type } : {} }));
  const fragments = (spec.fragments ?? []).map(([kind, parts], i): ModelFragment => ({ id: `${prefix}f${i + 1}`, kind, operands: parts.map(([guard, first, last]) => ({ guard, first: `${prefix}e${first}`, last: `${prefix}e${last}` })) }));
  return { notation: 'sequence', nodes, edges: links(nodes, spec.messages ?? [], prefix), ...fragments.length ? { fragments } : {} };
}

/** MD5: an activity diagram from names: partitions, elements [kind, name, the partition it is in] and control flows [from, to, guard]. */
export function activity(spec: { partitions?: string[]; nodes: [kind: string, name: string, where?: string][]; flows?: [from: string, to: string, guard?: string][] }, prefix = ''): ModelDiagram {
  const groups: ModelGroup[] = (spec.partitions ?? []).map((name, i) => ({ id: `${prefix}g${i + 1}`, kind: 'partition', name }));
  const nodes: ModelNode[] = spec.nodes.map(([kind, name, where], i) => ({ id: `${prefix}n${i + 1}`, kind, name, ...where ? { in: groups.find(g => g.name === where)?.id ?? `missing:${where}` } : {} }));
  return { notation: 'activity', nodes, edges: links(nodes, (spec.flows ?? []).map(([from, to, guard]): Link => ['flow', from, to, guard]), prefix), ...groups.length ? { groups } : {} };
}

/**
 * MD6: an architecture diagram from names: layers from top to bottom (or the boundary of the system a container diagram
 * opens), elements [kind, name, the layer or boundary it is in] and relationships [kind, from, to, words on the line].
 */
export function architecture(spec: { layers?: string[]; boundary?: string; nodes: [kind: string, name: string, where?: string][]; links?: Link[]; view?: ModelDiagram['view']; refines?: ModelDiagram['refines'] }, prefix = ''): ModelDiagram {
  const groups: ModelGroup[] = [...(spec.layers ?? []).map(name => ['layer', name]), ...spec.boundary ? [['boundary', spec.boundary]] : []].map(([kind, name], i) => ({ id: `${prefix}g${i + 1}`, kind, name }));
  const nodes: ModelNode[] = spec.nodes.map(([kind, name, where], i) => ({ id: `${prefix}n${i + 1}`, kind, name, ...where ? { in: groups.find(g => g.name === where)?.id ?? `missing:${where}` } : {} }));
  return { notation: 'component', nodes, edges: links(nodes, spec.links ?? [], prefix), ...groups.length ? { groups } : {}, ...spec.view ? { view: spec.view } : {}, ...spec.refines ? { refines: spec.refines } : {} };
}

/** MD7: a page of a site map: its label, or its label and the pages under it (['首頁', '活動', ['找書', '館藏查詢']]). */
export type SitePage = string | SiteBranch;
export interface SiteBranch extends ReadonlyArray<SitePage> { readonly 0: string }

/** MD7: a site map as an outline; `links` adds relationships by label (a lesson's mistakes: a page under two others, a circle). */
export function sitemap(spec: { pages: SitePage[]; links?: [from: string, to: string][] }, prefix = ''): ModelDiagram {
  const nodes: ModelNode[] = [], edges: ModelEdge[] = [];
  const edge = (from: string, to: string) => edges.push({ id: `${prefix}e${edges.length + 1}`, kind: 'child', from, to });
  const add = (page: SitePage, above?: string) => {
    const id = `${prefix}n${nodes.length + 1}`;
    nodes.push({ id, kind: 'page', name: typeof page === 'string' ? page : page[0] });
    if (above) edge(above, id);
    if (typeof page !== 'string') for (const x of page.slice(1)) add(x, id);
  };
  for (const page of spec.pages) add(page);
  const id = (name: string) => nodes.find(n => n.name === name)?.id ?? `missing:${name}`;
  for (const [from, to] of spec.links ?? []) edge(id(from), id(to));
  return { notation: 'sitemap', nodes, edges };
}

/** MD5: a transition's text as it is written: 「付款 [金額正確] / 寄收據」. */
function transition(text: string): Pick<ModelEdge, 'label' | 'guard' | 'action'> {
  const m = /^([^[\]/]*)(?:\[([^\]]*)\])?\s*(?:\/(.*))?$/.exec(text);
  if (!m) throw new Error(`not a transition: ${text}`);
  const [event, guard, action] = m.slice(1).map(x => x?.trim());
  return { ...event ? { label: event } : {}, ...guard ? { guard } : {}, ...action ? { action } : {} };
}
/** MD5: a state machine from names: elements [kind, name], transitions [from, to, 「事件 [守衛] / 動作」], its events, and the events each state ignores. */
export function machine(spec: { nodes: [kind: string, name: string][]; transitions?: [from: string, to: string, text?: string][]; events?: string[]; ignores?: [state: string, events: string[]][] }, prefix = ''): ModelDiagram {
  const nodes: ModelNode[] = spec.nodes.map(([kind, name], i) => ({ id: `${prefix}n${i + 1}`, kind, name })), list = spec.transitions ?? [];
  const edges = links(nodes, list.map(([from, to]): Link => ['transition', from, to]), prefix).map((e, i) => ({ ...e, ...transition(list[i][2] ?? '') }));
  const ignores = (spec.ignores ?? []).flatMap(([name, events]) => events.map(event => ({ node: nodes.find(n => n.name === name)?.id ?? `missing:${name}`, event })));
  return { notation: 'state', nodes, edges, ...spec.events ? { events: spec.events } : {}, ...ignores.length ? { ignores } : {} };
}
