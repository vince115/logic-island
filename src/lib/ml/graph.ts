import { exp, log } from './strict';
import { activate, slopeOf } from './net';

/*
 * DE3 (ENG-DL2, docs/curriculum/DL2A_GRAPH_TRAINING_ENGINE.md): an expression as a graph. Each node holds one number;
 * each edge, the slope of the node it goes to by the node it comes from. The reverse mode sends the slope of the last
 * node back along the edges, once for all the inputs; the forward mode carries one input's slope along, once for each.
 */
export const GRAPH_OPS = ['add', 'sub', 'mul', 'square', 'exp', 'ln', 'sigmoid', 'tanh', 'relu'] as const;
export type GraphOp = typeof GRAPH_OPS[number];
/** Number of nodes an operation takes. */
export const TAKES: Record<GraphOp, 1 | 2> = { add: 2, sub: 2, mul: 2, square: 1, exp: 1, ln: 1, sigmoid: 1, tanh: 1, relu: 1 };
/** An input has a value; any other node, an operation on nodes before it. */
export type GraphNode = { id: string; value: number } | { id: string; op: GraphOp; from: string[] };
/** In an order in which every node comes after those it uses. The last one is the answer. */
export interface GraphSpec { nodes: GraphNode[] }
export const MAX_NODES = 16;
export const isInput = (n: GraphNode): n is Extract<GraphNode, { value: number }> => 'value' in n;

const apply = (op: GraphOp, a: number, b: number): number => {
  switch (op) {
    case 'add': return a + b;
    case 'sub': return a - b;
    case 'mul': return a * b;
    case 'square': return a * a;
    case 'exp': return exp(a);
    case 'ln': return log(a);
    case 'sigmoid': case 'tanh': case 'relu': return activate(op, a);
  }
};
/** The slopes of an operation by each of the nodes it takes. */
function slopes(op: GraphOp, a: number, b: number): number[] {
  switch (op) {
    case 'add': return [1, 1];
    case 'sub': return [1, -1];
    case 'mul': return [b, a];
    case 'square': return [2 * a];
    case 'exp': return [exp(a)];
    case 'ln': return [1 / a];
    case 'sigmoid': case 'tanh': case 'relu': return [slopeOf(op, a)];
  }
}
const placesOf = (g: GraphSpec) => new Map(g.nodes.map((n, i) => [n.id, i]));
export function placeOf(g: GraphSpec, id: string): number {
  const i = g.nodes.findIndex(n => n.id === id);
  if (i < 0) throw new Error(`there is no node ${id}`);
  return i;
}

/** An edge: from a node to one that uses it, with the local slope. */
export interface Edge { from: number; to: number; slope: number }
export interface GraphRun { values: number[]; /** In the order of the nodes they go to. */ edges: Edge[] }
/** `inputs` takes the place of the inputs' own values. */
export function runGraph(g: GraphSpec, inputs: Readonly<Record<string, number>> = {}): GraphRun {
  const at = placesOf(g), values: number[] = [], edges: Edge[] = [];
  g.nodes.forEach((n, to) => {
    if (isInput(n)) { values.push(inputs[n.id] ?? n.value); return; }
    const from = n.from.map(id => at.get(id)!), [a, b = 0] = from.map(i => values[i]);
    values.push(apply(n.op, a, b));
    slopes(n.op, a, b).forEach((slope, k) => edges.push({ from: from[k], to, slope }));
  });
  return { values, edges };
}

/** One edge walked back: what came to its node, what it sends on, and the sum so far where it arrives. */
export interface BackStep { edge: Edge; arrived: number; sent: number; total: number }
export interface Backward { /** The slope of the answer by every node. */ grads: number[]; steps: BackStep[] }
/** Reverse mode. A node has all of its slope before it sends any on, because whatever uses it comes after it. */
export function backwardGraph({ values, edges }: GraphRun): Backward {
  const grads = values.map(() => 0), steps: BackStep[] = [];
  grads[grads.length - 1] = 1;
  for (let to = values.length - 1; to >= 0; to--) for (const edge of edges) if (edge.to === to) {
    const sent = grads[to] * edge.slope;
    grads[edge.from] += sent;
    steps.push({ edge, arrived: grads[to], sent, total: grads[edge.from] });
  }
  return { grads, steps };
}
/** Forward mode: the slope of every node by one input. */
export function tangents({ values, edges }: GraphRun, input: number): number[] {
  const t = values.map((_, i) => i === input ? 1 : 0);
  for (const { from, to, slope } of edges) t[to] += t[from] * slope;
  return t;
}
/** The slope of the answer by an input, from two runs a little to each side. */
export function measuredSlope(g: GraphSpec, input: string, h = 1e-5): number {
  const n = g.nodes[placeOf(g, input)];
  if (!isInput(n)) throw new Error(`${input} is not an input`);
  const last = (x: number) => runGraph(g, { [input]: x }).values[g.nodes.length - 1];
  return (last(n.value + h) - last(n.value - h)) / (2 * h);
}
/** Every way from one node to the last, as the edges it takes: the chain rule multiplies along each and adds them up. */
export function pathsFrom({ values, edges }: GraphRun, from: number): Edge[][] {
  if (from === values.length - 1) return [[]];
  return edges.filter(e => e.from === from).flatMap(e => pathsFrom({ values, edges }, e.to).map(rest => [e, ...rest]));
}

export function graphProblems(g: GraphSpec): string[] {
  const problems: string[] = [], seen = new Set<string>(), used = new Set<string>();
  if (g.nodes.length < 2 || g.nodes.length > MAX_NODES) return [`a graph has 2 to ${MAX_NODES} nodes`];
  for (const n of g.nodes) {
    if (!n.id.trim() || seen.has(n.id)) problems.push(`a node needs a name of its own (${n.id})`);
    if (isInput(n)) { if (!Number.isFinite(n.value)) problems.push(`${n.id}: an input is a number`); }
    else if (!GRAPH_OPS.includes(n.op)) problems.push(`${n.id}: unknown operation ${n.op}`);
    else {
      if (n.from.length !== TAKES[n.op]) problems.push(`${n.id}: ${n.op} takes ${TAKES[n.op]}`);
      for (const id of n.from) { if (!seen.has(id)) problems.push(`${n.id}: ${id} must come before it`); used.add(id); }
    }
    seen.add(n.id);
  }
  g.nodes.slice(0, -1).forEach(n => { if (!used.has(n.id)) problems.push(`${n.id}: nothing uses it`); });
  if (isInput(g.nodes[g.nodes.length - 1])) problems.push('the last node is the answer, not an input');
  if (problems.length) return problems;
  const { values } = runGraph(g), at = placesOf(g);
  for (const n of g.nodes) if (!isInput(n)) {
    const a = values[at.get(n.from[0])!];
    if (n.op === 'ln' && !(a > 0)) problems.push(`${n.id}: ln needs a number above 0`);
    if (n.op === 'relu' && Math.abs(a) < 1e-9) problems.push(`${n.id}: relu has no slope at its corner`);
  }
  if (!values.every(Number.isFinite)) problems.push('a node has no number');
  return problems;
}
