import { columnOf, type MlDataset } from './data';
import { labelledRows, type Slider } from './deep';
import { backwardGraph, graphProblems, isInput, placeOf, runGraph, type GraphSpec } from './graph';
import type { MlValue } from './lesson';
import { splitRows } from './prep';
import { afterBatches, byKept, MAX_NORM_FEATURES, normalized, normProblems, type NormWay, type Rows } from './norm';
import { forward, netProblems, saysDoubt, saysOf, type Activation, type NetSpec } from './net';
import { backprop, clipped, drawNet, initLimit, INITS, layerSizes, lossProblems, lowestAt, MAX_EPOCHS, meanGradient, meanLoss, shapeProblems, train, trainProblems, updated, workOf, type Example, type Init, type Loss, type Shape, type TrainSpec } from './train';
import { mostRight, resultOf, transfer, WAYS, type TransferRows, type TransferSpec, type Way } from './transfer';
import { accumulated, comparedWith, resumed, runProblems, SHARES, type Kept, type RunSpec, type Share } from './checkpoint';
import { clinicProblems, examined, ILLS, JUMP, visit, type ClinicSpec, type Ill } from './clinic';
import { isSeed } from '@/lib/llm/prng';

/*
 * ENG-DL2 (docs/curriculum/DL2A_GRAPH_TRAINING_ENGINE.md): what the lessons on computational graphs, backpropagation and
 * training put in `content.ml`: three explorers and the queries their exercises are checked by; DL-4 (DL4A_TRAINING_LOOP_OPTIMIZERS.md) added
 * normalization, DL-6a transfer, DL-6b (DL6B_PIPELINE_CLINIC_ENGINE.md) checkpoints and the clinic. lesson.ts takes them in beside its own and deep.ts's.
 */
/** A graph, and where each node is drawn: its column from the left and row from the top, from 0. */
export interface NamedGraph { label: string; graph: GraphSpec; places: Record<string, [number, number]>; /** What each input can be set to. */ input: Record<string, Slider> }
/** values: the numbers and local slopes; backward: the slope sent back edge by edge; forward: one input's slope carried along; check: against differences. */
export const GRAPH_VIEWS = ['values', 'backward', 'forward', 'check'] as const;
export type GraphView = typeof GRAPH_VIEWS[number];
export interface GraphExplorer { type: 'graph'; id: string; title: string; description: string; views: GraphView[]; graphs: NamedGraph[]; dataset?: undefined }
/** LONGEST_NAME: of a node, in Latin letters; a Chinese character counts for two. With every column used the nodes are narrower: 6. */
export const GRAPH_COLUMNS = 5, GRAPH_ROWS = 5, LONGEST_NAME = 8;

/** passes: forward, loss, signals and gradient; check: every slope against differences; update: step by step on these rows; work: how many multiplications. */
export const BACKPROP_VIEWS = ['passes', 'check', 'update', 'work'] as const;
export type BackpropView = typeof BACKPROP_VIEWS[number];
export interface BackpropExplorer {
  type: 'backprop'; id: string; title: string; description: string; views: BackpropView[];
  net: NetSpec; loss: Loss; rows: Example[]; rates: number[]; dataset?: undefined;
}
/** The rows of a dataset as a network learns them: two number columns and a category column of two values, the second being 1. */
export interface RowsOf { columns: [string, string]; target: string }
/** What can be chosen for a training; the first of each is the one at first. One choice is no choice, and is only told. */
export interface TrainChoices { hidden: number[][]; activations: Activation[]; inits: Init[]; rates: number[]; batches: number[]; clips?: (number | null)[]; /** λ; with 0 for none. */ decays?: number[]; /** The share switched off; with 0 for none. */ dropouts?: number[]; /** Passes to wait for a better validation loss; null: to the end. Needs rows kept back. */ patiences?: (number | null)[]; epochs: number; seed: number }
/** train: the loss falls and the plane is cut as it learns; inits: the loss by the way the first weights are drawn; sizes: the gradient of every layer before the first step; weights: the first layer's neurons after some passes. */
export const TRAINING_VIEWS = ['train', 'inits', 'sizes', 'weights', 'table'] as const;
export type TrainingView = typeof TRAINING_VIEWS[number];
/** How many rows are kept back for validation, drawn with a seed of their own; the network learns from the others alone. */
export interface Held { rows: number; seed: number }
export interface TrainingExplorer extends RowsOf { type: 'training'; id: string; title: string; description: string; views: TrainingView[]; dataset: string; held?: Held; choices: TrainChoices }
/** by: along the columns or the rows, and what one changed number moves; kept: what batch normalization keeps from batch to batch, and how it treats one row later. */
export const NORM_VIEWS = ['by', 'kept'] as const;
export type NormView = typeof NORM_VIEWS[number];
export interface NormExplorer {
  type: 'normalize'; id: string; title: string; description: string; views: NormView[]; dataset?: undefined;
  features: string[]; /** What a row is, and one name for each. */ rows: { label: string; values: number[] }[];
  /** What a value can be set to. */ range: Slider;
  /** Exactly with the kept view: the batches seen one after another, again and again, and the row to treat. */
  later?: { batches: number[][][]; times: number; row: number[] };
}
/** DL6A_TRANSFER_WINDOWS_ENGINE.md §2.1. ways: what a network learned on `dataset`, used in four ways on a few rows of another task. */
export const TRANSFER_VIEWS = ['ways', 'table'] as const;
export type TransferView = typeof TRANSFER_VIEWS[number];
export interface TransferExplorer extends RowsOf {
  type: 'transfer'; id: string; title: string; description: string; views: TransferView[]; /** The old task's table. */ dataset: string;
  /** The new tasks to choose from: tables of the lesson, with the same columns as the old one's and the same two names for the classes. */
  tasks: { label: string; data: MlDataset }[];
  /** Of a new task's table; the rows to learn from are the first of the others. */
  held: Held; sizes: number[]; tuneRates: number[]; spec: Omit<TransferSpec, 'tuneRate'>;
}
/** DL6B_PIPELINE_CLINIC_ENGINE.md §2.1. resume: a training stopped and gone on with from what was saved; accumulate: a batch's gradient in parts. */
export const CHECKPOINT_VIEWS = ['resume', 'accumulate', 'table'] as const;
export type CheckpointView = typeof CHECKPOINT_VIEWS[number];
export interface CheckpointExplorer extends RowsOf {
  type: 'checkpoint'; id: string; title: string; description: string; views: CheckpointView[]; dataset: string; held: Held;
  hidden: number[]; activation: Activation; spec: RunSpec;
  /** After which passes it can stop. */ cuts: number[];
  /** Exactly with the accumulate view: the rows of a batch, and of a part of it, to choose from. */ parts?: { batches: number[]; sizes: number[] };
}
/** §2.2. curves: a patient's losses, gradients and neurons; batch: a few rows over and over; fix: one thing put right, beside what it was. */
export const CLINIC_VIEWS = ['curves', 'batch', 'fix', 'table'] as const;
export type ClinicView = typeof CLINIC_VIEWS[number];
export interface ClinicExplorer extends RowsOf {
  type: 'clinic'; id: string; title: string; description: string; views: ClinicView[]; dataset: string; held: Held; spec: ClinicSpec;
  /** The page shows the names, and never what is wrong. */ patients: { name: string; ill: Ill | 'healthy' }[];
  /** Of the batch view: how many rows, how many times over. */ test: { rows: number; passes: number };
}
export type LearnExplorer = GraphExplorer | BackpropExplorer | TrainingExplorer | NormExplorer | TransferExplorer | CheckpointExplorer | ClinicExplorer;
export const isGraph = (x: { type?: string }): x is GraphExplorer | BackpropExplorer => x.type === 'graph' || x.type === 'backprop';
export const isTraining = (x: { type?: string }): x is TrainingExplorer => x.type === 'training';
export const isNorm = (x: { type?: string }): x is NormExplorer => x.type === 'normalize';
export const isTransfer = (x: { type?: string }): x is TransferExplorer => x.type === 'transfer';
export const isCheckpoint = (x: { type?: string }): x is CheckpointExplorer => x.type === 'checkpoint';
export const isClinic = (x: { type?: string }): x is ClinicExplorer => x.type === 'clinic';
export const isLearn = (x: { type?: string }): x is LearnExplorer => isGraph(x) || isTraining(x) || isNorm(x) || isTransfer(x) || isCheckpoint(x) || isClinic(x);

/** The entropy loss of one sigmoid output: what every training here learns by. */
export const shapeOfRows = (inputs: string[], hidden: number[], activation: Activation): Shape => ({ inputs, hidden, activation, outputs: 1, loss: 'entropy' });
export const examplesOf = (d: MlDataset, { columns, target }: RowsOf): Example[] => labelledRows(d, columns, target).map(p => ({ x: p.x, t: [p.label] }));
/** The places of the rows in two parts, each in the order of the table. Without `held` every row is learned from. */
export function partsOf(count: number, held?: Held): { learned: number[]; held: number[] } {
  const all = Array.from({ length: count }, (_, i) => i);
  if (!held) return { learned: all, held: [] };
  const kept = new Set(splitRows(all, { test: held.rows / count, seed: held.seed }).test);
  return { learned: all.filter(i => !kept.has(i)), held: all.filter(i => kept.has(i)) };
}
const heldProblems = (held: Held | undefined, rows: number) => !held ? [] : [
  ...Number.isInteger(held.rows) && held.rows >= 1 && held.rows < rows ? [] : [`1…${rows - 1} rows are kept back`], ...isSeed(held.seed) ? [] : ['a seed must be an integer 0…4294967295']];
/** The rows of a table learned from and those kept back. */
export function keptRows(of: RowsOf, d: MlDataset, held: Held): { learned: Example[]; held: Example[] } { const all = examplesOf(d, of), parts = partsOf(all.length, held); return { learned: parts.learned.map(i => all[i]), held: parts.held.map(i => all[i]) }; }
/** What the four ways learn from and are judged by. */
export function transferRows(of: RowsOf, old: MlDataset, task: MlDataset, held: Held, size: number): TransferRows {
  const all = examplesOf(task, of), parts = partsOf(all.length, held); return { source: examplesOf(old, of), learned: parts.learned.slice(0, size).map(i => all[i]), held: parts.held.map(i => all[i]) };
}
export function transferProblems(s: TransferSpec, rows: TransferRows): string[] {
  const { before } = s; return [...!s.hidden.length ? ['a backbone has a hidden layer'] : [], ...shapeProblems(shapeOfRows(['a', 'b'], s.hidden, s.activation)), ...isSeed(s.seed) ? [] : ['a seed must be an integer 0…4294967295'],
    ...trainProblems({ ...before, seed: s.seed }, rows.source.length), ...[s.rate, s.tuneRate].flatMap(rate => trainProblems({ rate, batch: rows.learned.length, epochs: s.epochs, seed: s.seed }, rows.learned.length)),
    ...[rows.source, rows.learned, rows.held].every(part => [0, 1].every(t => part.some(r => r.t[0] === t))) ? [] : ['the rows have both classes']];
}
export const rightOf = (net: NetSpec, rows: readonly Example[]) => rows.filter(r => saysOf(forward(net, r.x).output) === r.t[0]).length;

// ---- queries ------------------------------------------------------------------------------------------------------
interface Trained extends RowsOf { hidden: number[]; activation: Activation; init: Init; weightSeed: number; dataset: string; held?: Held }
/** Layers, neurons and inputs count from 1, as on the page; input 0 is the bias. */
export type LearnQuery =
  | { of: 'graph-value'; graph: GraphSpec; node: string; dataset?: undefined }
  /** Of the node `to` by a node it uses. */
  | { of: 'graph-local'; graph: GraphSpec; from: string; to: string; dataset?: undefined }
  /** Of the last node by this one. */
  | { of: 'graph-slope'; graph: GraphSpec; node: string; dataset?: undefined }
  | { of: 'net-loss'; net: NetSpec; loss: Loss; rows: Example[]; /** After this many steps on the mean gradient. */ step?: { rate: number; steps: number }; dataset?: undefined }
  | { of: 'signal'; net: NetSpec; loss: Loss; row: Example; layer: number; neuron: number; dataset?: undefined }
  | { of: 'weight-slope'; net: NetSpec; loss: Loss; rows: Example[]; layer: number; neuron: number; input: number; dataset?: undefined }
  | { of: 'new-weight'; net: NetSpec; loss: Loss; rows: Example[]; rate: number; layer: number; neuron: number; input: number; dataset?: undefined }
  | { of: 'work'; net: NetSpec; what: 'forward' | 'backward' | 'measured' | 'parameters'; dataset?: undefined }
  | { of: 'init-limit'; init: Init; inputs: number; outputs: number; dataset?: undefined }
  /** One number of a gradient after it is cut to a length. */
  | { of: 'clip'; gradient: number[]; most: number; at: number; dataset?: undefined }
  /** Of a training from the drawn weights: the loss or the rows right at the end; with rows kept back, the same of those, or the pass after which their loss is the lowest, that loss, and the rows right with that pass's weights; `stopped`: the pass at which the patience ran out. */
  | Trained & { of: 'trained'; spec: TrainSpec; what: 'loss' | 'right' | 'held-loss' | 'held-right' | 'held-best' | 'best-loss' | 'best-right' | 'stopped' }
  /** One value of a table after normalization. */
  | { of: 'normed'; rows: number[][]; way: NormWay; scale?: number; shift?: number; row: number; column: number; dataset?: undefined }
  /** What batch normalization keeps of a feature after so many batches; with a row, what that row's value becomes by it. */
  | { of: 'kept'; batches: number[][][]; times: number; column: number; what: 'mean' | 'variance' | { row: number[] }; dataset?: undefined }
  /** A new task after an old one: validation or old rows right, parameters that learn, or how far the old layers moved; `most`: always saying what most learned rows are. */
  | RowsOf & { of: 'transfer'; dataset: string; task: string; held: Held; size: number; spec: TransferSpec; way: Way | 'most'; what: 'held-right' | 'old-right' | 'learns' | 'moved' }
  /** A training stopped after pass `cut` and gone on with from a file: the first pass that differs (0: none does), or the largest difference of a weight at the end. */
  | RowsOf & { of: 'resumed'; dataset: string; held: Held; hidden: number[]; activation: Activation; spec: RunSpec; cut: number; kept: Kept; what: 'first' | 'gap' }
  /** The gradient of the first `batch` rows learned from, worked out `size` rows at a time. */
  | RowsOf & { of: 'accumulated'; dataset: string; held: Held; hidden: number[]; activation: Activation; seed: number; batch: number; size: number; share: Share; what: 'times' | 'off' }
  /** A patient's signs; `batch`: the loss at the end of learning the first rows alone. */
  | RowsOf & { of: 'patient'; dataset: string; held: Held; spec: ClinicSpec; ill: Ill | 'healthy'; what: 'loss' | 'held-loss' | 'first-length' | 'last-length' | 'jumps' | 'still' | { rows: number; passes: number } }
  /** How many times the gradient of the last layer's weights is that of the first's, before the first step. */
  | Trained & { of: 'fading' };
const LEARN: Record<LearnQuery['of'], 'number'> = { 'graph-value': 'number', 'graph-local': 'number', 'graph-slope': 'number', 'net-loss': 'number', signal: 'number', 'weight-slope': 'number', 'new-weight': 'number', work: 'number', 'init-limit': 'number', clip: 'number', trained: 'number', transfer: 'number', resumed: 'number', accumulated: 'number', patient: 'number', normed: 'number', kept: 'number', fading: 'number' };
export const isLearnQuery = (q: { of: string }): q is LearnQuery => Object.hasOwn(LEARN, q.of);
export const learnShapeOf = (q: LearnQuery) => LEARN[q.of];

const sound = (problems: string[]) => { if (problems.length) throw new Error(problems.join('; ')); };
const within = (n: number, size: number, what: string) => { if (!Number.isInteger(n) || n < 1 || n > size) throw new Error(`the ${what} is 1…${size}`); return n - 1; };
const exampleProblems = (net: NetSpec, loss: Loss, rows: readonly Example[]) => {
  const outputs = net.layers[net.layers.length - 1].weights.length;
  return !rows.length ? ['needs a row'] : rows.some(r => r.x.length !== net.inputs.length || r.t.length !== outputs || ![...r.x, ...r.t].every(Number.isFinite)) ? [`a row has ${net.inputs.length} inputs and ${outputs} targets`]
    : loss === 'entropy' && rows.some(r => r.t.some(t => t !== 0 && t !== 1) || (net.softmax && r.t.reduce((a, b) => a + b, 0) !== 1)) ? ['the entropy loss needs targets of 0 and 1, one 1 for a softmax'] : [];
};
/** relu at its corner, or a step: the slope there is a convention, not an answer. */
const cornerDoubt = (net: NetSpec, rows: readonly Example[]) => net.layers.some(l => l.activation === 'step') ? ['a step has no slope to learn by']
  : rows.some(r => forward(net, r.x).layers.some((run, l) => net.layers[l].activation === 'relu' && run.sums.some(z => Math.abs(z) < 1e-9))) ? ['a relu is right at its corner'] : [];
export const backpropProblems = (net: NetSpec, loss: Loss, rows: readonly Example[]): string[] => {
  for (const check of [() => netProblems(net), () => lossProblems(net, loss), () => exampleProblems(net, loss, rows), () => cornerDoubt(net, rows)]) { const p = check(); if (p.length) return p; }
  return [];
};
/** Every batch is a table of its own, of the same features. */
export const MOST_BATCHES = 60;
const batchesProblems = (batches: readonly Rows[], times: number) => !batches.length ? ['needs a batch'] : [...batches.flatMap(normProblems), ...batches.some(b => b[0]?.length !== batches[0][0]?.length) ? ['every batch has the same features'] : [], ...Number.isInteger(times) && times >= 1 && times <= MOST_BATCHES ? [] : [`1…${MOST_BATCHES} batches are seen`]];
const rateOk = (rate: number) => rate > 0 && Number.isFinite(rate) ? [] : ['the learning rate is above 0'];

const testProblems = (t: { rows: number; passes: number }, s: ClinicSpec, rows: number) => [...Number.isInteger(t.rows) && t.rows >= 1 && t.rows <= Math.min(rows, s.wrong.few) ? [] : [`a test batch has 1…${Math.min(rows, s.wrong.few)} rows, which every patient has`], ...Number.isInteger(t.passes) && t.passes >= 1 && t.passes <= MAX_EPOCHS ? [] : [`1…${MAX_EPOCHS} passes`]];

/** A query's value; throws when it names something that is not there, or when rounding could decide the answer. */
export function learnQueryValue(q: LearnQuery, dataset: (id: string) => MlDataset): MlValue {
  const number = (value: number): MlValue => { if (!Number.isFinite(value)) throw new Error('it gives no number'); return { type: 'number', value }; };
  const keptOf = (t: RowsOf & { dataset: string; held: Held }) => { const d = dataset(t.dataset); sound(heldProblems(t.held, examplesOf(d, t).length)); return keptRows(t, d, t.held); };
  const start = (t: Trained) => {
    const d = dataset(t.dataset), shape = shapeOfRows([...t.columns], t.hidden, t.activation);
    sound([...shapeProblems(shape), ...INITS.includes(t.init) ? [] : [`unknown init ${t.init}`], ...isSeed(t.weightSeed) ? [] : ['a seed must be an integer 0…4294967295']]);
    const all = examplesOf(d, t); sound(heldProblems(t.held, all.length));
    const parts = partsOf(all.length, t.held);
    return { rows: parts.learned.map(i => all[i]), held: parts.held.map(i => all[i]), net: drawNet(shape, t.init, t.weightSeed) };
  };
  switch (q.of) {
    case 'graph-value': case 'graph-local': case 'graph-slope': {
      sound(graphProblems(q.graph)); const run = runGraph(q.graph);
      if (q.of === 'graph-value') return number(run.values[placeOf(q.graph, q.node)]);
      if (q.of === 'graph-slope') return number(backwardGraph(run).grads[placeOf(q.graph, q.node)]);
      const from = placeOf(q.graph, q.from), to = placeOf(q.graph, q.to), edges = run.edges.filter(e => e.from === from && e.to === to);
      if (edges.length !== 1) throw new Error(`${q.to} uses ${q.from} ${edges.length} times`);
      return number(edges[0].slope);
    }
    case 'net-loss': {
      sound(backpropProblems(q.net, q.loss, q.rows)); let net = q.net; const { rate, steps } = q.step ?? { rate: 1, steps: 0 };
      sound([...rateOk(rate), ...Number.isInteger(steps) && steps >= 0 && steps <= 100 ? [] : ['0…100 steps']]);
      for (let k = 0; k < steps; k++) { net = updated(net, meanGradient(net, q.rows, q.loss), rate); sound(cornerDoubt(net, q.rows)); }
      return number(meanLoss(net, q.rows, q.loss));
    }
    case 'signal': { sound(backpropProblems(q.net, q.loss, [q.row])); const { signals } = backprop(q.net, q.row, q.loss), s = signals[within(q.layer, signals.length, 'layer')]; return number(s[within(q.neuron, s.length, 'neuron')]); }
    case 'weight-slope': case 'new-weight': {
      sound([...backpropProblems(q.net, q.loss, q.rows), ...q.of === 'new-weight' ? rateOk(q.rate) : []]);
      const g = meanGradient(q.net, q.rows, q.loss), l = within(q.layer, q.net.layers.length, 'layer'), { weights, bias } = q.of === 'new-weight' ? updated(q.net, g, q.rate).layers[l] : { weights: g.weights[l], bias: g.bias[l] }, i = within(q.neuron, bias.length, 'neuron');
      return number(q.input === 0 ? bias[i] : weights[i][within(q.input, weights[i].length, 'input')]);
    }
    case 'work': sound(netProblems(q.net)); return number(workOf(q.net)[q.what]);
    case 'init-limit': sound([q.inputs, q.outputs].every(n => Number.isInteger(n) && n > 0) && INITS.includes(q.init) ? [] : ['a layer has inputs and neurons']); return number(initLimit(q.init, q.inputs, q.outputs));
    case 'clip': sound(q.most > 0 && q.gradient.every(Number.isFinite) ? [] : ['a gradient is cut to a length above 0']); return number(clipped({ weights: [], bias: [q.gradient] }, q.most).bias[0][within(q.at, q.gradient.length, 'place')]);
    case 'trained': {
      const { rows, held, net } = start(q); sound([...trainProblems(q.spec, rows.length), ...held.length || q.what === 'loss' || q.what === 'right' ? [] : ['no rows are kept back']]);
      const end = train(net, rows, 'entropy', q.spec, held); if (end.diverged) throw new Error('it is out of control before the last pass');
      if (q.what === 'loss') return number(end.losses[end.losses.length - 1]);
      if (q.what === 'held-loss') return number(end.held[end.held.length - 1]);
      if (q.what !== 'right' && q.what !== 'held-right') {
        const best = lowestAt(end.held), low = end.held[best];
        if (end.held.some((v, k) => k !== best && v - low <= 1e-9 * low)) throw new Error('two passes are as good as each other');
        if (q.what === 'held-best') return number(best);
        if (q.what === 'best-loss') return number(low);
      }
      if (q.what === 'stopped') {
        if (!end.early) throw new Error('the patience does not run out');
        // Every time a pass was held against the lowest so far, one of them was clearly lower.
        end.held.reduce((lowest, v, k) => { if (k && Math.abs(v - lowest) <= 1e-9 * lowest) throw new Error('two passes are as good as each other'); return Math.min(lowest, v); }, Infinity);
        return number(end.held.length - 1);
      }
      const asked = q.what === 'right' ? rows : held, net1 = q.what === 'best-right' ? end.best.net : end.net;
      for (const r of asked) { const doubt = saysDoubt(forward(net1, r.x).output); if (doubt) throw new Error(doubt); }
      return number(rightOf(net1, asked));
    }
    case 'transfer': {
      const old = dataset(q.dataset), task = dataset(q.task); sound(heldProblems(q.held, examplesOf(task, q).length)); const rows = transferRows(q, old, task, q.held, q.size); if (rows.learned.length !== q.size) throw new Error('there are not so many rows to learn from');
      sound(transferProblems(q.spec, rows)); if (q.way === 'most') { if (q.what !== 'held-right') throw new Error('a guess only has validation rows right'); return number(mostRight(rows)); }
      const t = transfer([...q.columns], q.spec, rows); t.go(Infinity); if (!WAYS.includes(q.way)) throw new Error(`unknown way ${q.way}`);
      if (t.backbone.diverged || q.way !== 'asis' && t.ways![q.way].diverged) throw new Error('it is out of control before the last pass');
      const end = resultOf(t, q.way, rows)!; if (q.what === 'learns') return number(end.learns);
      if (q.what === 'moved') { if (end.moved === undefined) throw new Error('it has no old layers'); return number(end.moved); }
      for (const r of q.what === 'held-right' ? rows.held : rows.source) { const doubt = saysDoubt(forward(end.net, r.x).output); if (doubt) throw new Error(doubt); }
      return number(q.what === 'held-right' ? end.heldRight : end.oldRight);
    }
    case 'resumed': { const rows = keptOf(q), names = [...q.columns]; sound([...shapeProblems(shapeOfRows(names, q.hidden, q.activation)), ...runProblems(q.spec, rows.learned.length)]); return number(resumed(drawNet(shapeOfRows(names, q.hidden, q.activation), 'xavier', q.spec.seed), rows, q.spec, q.cut, q.kept)[q.what]); }
    case 'accumulated': {
      const { learned } = keptOf(q), shape = shapeOfRows([...q.columns], q.hidden, q.activation); sound([...shapeProblems(shape), ...isSeed(q.seed) ? [] : ['a seed must be an integer 0…4294967295'], ...SHARES.includes(q.share) ? [] : [`unknown share ${q.share}`], ...Number.isInteger(q.batch) && q.batch >= 1 && q.batch <= learned.length ? [] : [`a batch has 1…${learned.length} rows`]]);
      const net = drawNet(shape, 'xavier', q.seed), batch = learned.slice(0, q.batch); return number(comparedWith(meanGradient(net, batch, 'entropy'), accumulated(net, batch, q.size, q.share))[q.what]);
    }
    case 'patient': {
      const rows = keptOf(q), names = [...q.columns]; sound([...clinicProblems(q.spec, rows), ...q.ill === 'healthy' || ILLS.includes(q.ill) ? [] : [`unknown patient ${q.ill}`]]);
      if (typeof q.what !== 'string') { sound(testProblems(q.what, q.spec, rows.learned.length)); return number(examined(names, rows, q.spec, q.ill, q.what.rows, q.what.passes)[q.what.passes]); }
      const v = visit(names, rows, q.spec, q.ill), last = v.lengths.length - 1;
      if (q.what === 'jumps' && v.losses.some((l, k) => k && Math.abs(l - v.losses[k - 1] - JUMP) < 1e-9)) throw new Error('a rise is right at what counts as a jump');
      return number(q.what === 'loss' ? v.losses[last + 1] : q.what === 'held-loss' ? v.held[last + 1] : q.what === 'first-length' ? v.lengths[0] : q.what === 'last-length' ? v.lengths[last] : v[q.what]);
    }
    case 'normed': sound(normProblems(q.rows)); return number(normalized(q.rows, q.way, q.scale, q.shift).out[within(q.row, q.rows.length, 'row')][within(q.column, q.rows[0].length, 'column')]);
    case 'kept': {
      sound(batchesProblems(q.batches, q.times)); const kept = afterBatches(q.batches, q.times), j = within(q.column, kept.length, 'column'); if (typeof q.what === 'string') return number(kept[j][q.what]);
      if (q.what.row.length !== kept.length) throw new Error(`a row has ${kept.length} values`); return number(byKept(q.what.row, kept)[j]);
    }
    case 'fading': { const { rows, net } = start(q), sizes = layerSizes(meanGradient(net, rows, 'entropy')); if (sizes.length < 2 || !(sizes[0] > 0)) throw new Error('needs two layers with a slope'); return number(sizes[sizes.length - 1] / sizes[0]); }
  }
}

/** At most some `most` points of a long line, with the lowest and the highest of every stretch, so that no jump is lost. */
export function thinned(values: readonly number[], most: number): { x: number; y: number }[] {
  const all = values.map((y, x) => ({ x, y })), size = Math.ceil(2 * values.length / most);
  if (size <= 2) return all;
  const out = [all[0]];
  for (let i = 1; i < all.length - 1; i += size) {
    const part = all.slice(i, Math.min(i + size, all.length - 1)), a = part.reduce((m, p) => p.y < m.y ? p : m), b = part.reduce((m, p) => p.y > m.y ? p : m);
    out.push(...a.x < b.x ? [a, b] : a.x > b.x ? [b, a] : [a]);
  }
  return [...out, all[all.length - 1]];
}

// ---- validation ---------------------------------------------------------------------------------------------------
const viewsOk = (views: readonly string[], all: readonly string[]) => !views.length || new Set(views).size !== views.length || views.some(v => !all.includes(v)) ? [`needs distinct views of ${all.join(', ')}`] : [];
const distinct = (list: readonly unknown[], what: string) => !list.length || new Set(list.map(v => JSON.stringify(v))).size !== list.length ? [`needs distinct ${what}`] : [];
/** Every node in a cell of its own, an edge always to the right, and no edge over a node it does not join. */
export function placesProblems({ graph, places }: Pick<NamedGraph, 'graph' | 'places'>): string[] {
  const problems: string[] = [], cells = new Set<string>(), longest = Object.values(places).some(p => p[0] === GRAPH_COLUMNS - 1) ? 6 : LONGEST_NAME;
  for (const { id } of graph.nodes) {
    const p = places[id]; if (!p) { problems.push(`${id} has no place`); continue; }
    if (!(Number.isInteger(p[0]) && p[0] >= 0 && p[0] < GRAPH_COLUMNS && p[1] >= 0 && p[1] <= GRAPH_ROWS - 1)) problems.push(`${id} is outside ${GRAPH_COLUMNS} columns and ${GRAPH_ROWS} rows`);
    if ([...id].reduce((n, c) => n + (c.charCodeAt(0) > 0x2e7f ? 2 : 1), 0) > longest) problems.push(`${id} is too long a name to draw`);
    if (cells.has(p.join())) problems.push(`${id} lies on another node`); cells.add(p.join());
  }
  if (Object.keys(places).length > graph.nodes.length) problems.push('a place is for a node that is not there');
  if (problems.length) return problems;
  for (const n of graph.nodes) if (!isInput(n)) for (const f of new Set(n.from)) {
    const [a, b] = places[f], [c, d] = places[n.id];
    if (!(c > a)) { problems.push(`${f} → ${n.id} does not go to the right`); continue; }
    for (const { id } of graph.nodes) { const [x, y] = places[id]; if (id !== f && id !== n.id && x > a && x < c && Math.abs(b + (d - b) * (x - a) / (c - a) - y) < 0.45) problems.push(`${f} → ${n.id} runs over ${id}`); }
  }
  return problems;
}
export function learnExplorerProblems(x: LearnExplorer, dataset: (id: string) => MlDataset): string[] {
  const problems: string[] = [...!x.title.trim() || !x.description.trim() ? ['needs a title and a description'] : []];
  if (x.type === 'graph') {
    problems.push(...viewsOk(x.views, GRAPH_VIEWS), ...distinct(x.graphs.map(g => g.label), 'graphs'));
    for (const g of x.graphs) {
      const own = graphProblems(g.graph), inputs = g.graph.nodes.filter(isInput);
      if (!own.length) own.push(...placesProblems(g));
      if (Object.keys(g.input).join() !== inputs.map(n => n.id).join()) own.push('needs a range for every input, in their order');
      else if (!own.length) for (const n of inputs) {
        const r = g.input[n.id];
        if (!(r.max > r.min) || !(r.step > 0) || !(n.value >= r.min && n.value <= r.max)) { own.push(`${n.id} needs a range with a step, and starts inside it`); continue; }
        // Wherever one slider goes, the others at their start, every node has a number.
        for (const v of [r.min, r.max]) if (!runGraph(g.graph, { [n.id]: v }).values.every(Number.isFinite)) own.push(`${n.id} ＝ ${v}: a node has no number`);
      }
      problems.push(...own.map(p => `${g.label}: ${p}`));
    }
    return problems;
  }
  if (x.type === 'backprop') {
    problems.push(...viewsOk(x.views, BACKPROP_VIEWS), ...backpropProblems(x.net, x.loss, x.rows), ...distinct(x.rates, 'learning rates'), ...x.rates.flatMap(rateOk));
    if (x.net.layers.length > 3 || x.net.inputs.length > 4 || x.net.layers.some(l => l.weights.length > 4)) problems.push('a network drawn has at most 3 layers of 4 neurons');
    return problems;
  }
  if (x.type === 'normalize') {
    const values = x.rows.map(r => r.values), { min, max, step } = x.range;
    problems.push(...viewsOk(x.views, NORM_VIEWS), ...normProblems(values), ...distinct(x.features, 'features'), ...distinct(x.rows.map(r => r.label), 'names of the rows'));
    if (values[0]?.length !== x.features.length) problems.push(`a name for every feature, at most ${MAX_NORM_FEATURES}`);
    if (!(max > min) || !(step > 0) || values.flat().some(v => !(v >= min && v <= max))) problems.push('needs a range with a step, and every value inside it');
    if (x.views.includes('kept') !== !!x.later) problems.push('has batches to keep from exactly when it has the kept view');
    if (x.later) { problems.push(...batchesProblems(x.later.batches, x.later.times)); if (x.later.batches[0]?.[0]?.length !== x.features.length || x.later.row.length !== x.features.length || !x.later.row.every(Number.isFinite)) problems.push('the batches and the row to treat have the same features'); }
    return problems;
  }
  if (x.type === 'transfer') {
    problems.push(...viewsOk(x.views, TRANSFER_VIEWS), ...distinct(x.tasks.map(t => t.label), 'tasks'), ...distinct(x.sizes, 'sizes'), ...distinct(x.tuneRates, 'learning rates'));
    try {
      const old = dataset(x.dataset);
      for (const { label, data } of x.tasks) {
        if (dataset(data.id) !== data) problems.push(`${label}: is a table of the lesson`);
        if (JSON.stringify([...x.columns, x.target].map(c => columnOf(data, c))) !== JSON.stringify([...x.columns, x.target].map(c => columnOf(old, c)))) problems.push(`${label}: has the columns of the old task`);
        const wrong = heldProblems(x.held, examplesOf(data, x).length); problems.push(...wrong); if (wrong.length) continue;
        for (const size of x.sizes) { const rows = transferRows(x, old, data, x.held, size); if (!Number.isInteger(size) || size < 2 || rows.learned.length !== size) { problems.push(`${label}: cannot learn from ${size} rows`); continue; } for (const tuneRate of x.tuneRates) problems.push(...transferProblems({ ...x.spec, tuneRate }, rows).map(p => `${label}: ${p}`)); }
      }
    } catch (err) { problems.push((err as Error).message); }
    return [...new Set(problems)];
  }
  if (x.type === 'checkpoint' || x.type === 'clinic') {
    const { views, ...is } = x; problems.push(...is.type === 'checkpoint' ? viewsOk(views, CHECKPOINT_VIEWS) : viewsOk(views, CLINIC_VIEWS));
    try {
      const d = dataset(x.dataset), wrong = heldProblems(x.held, examplesOf(d, x).length); if (wrong.length) return [...problems, ...wrong];
      const rows = keptRows(x, d, x.held), n = rows.learned.length, names = x.columns.map(c => columnOf(d, c).label);
      for (const part of [rows.learned, rows.held]) if (![0, 1].every(t => part.some(r => r.t[0] === t))) problems.push('the rows have both classes');
      if (x.type === 'checkpoint') {
        problems.push(...shapeProblems(shapeOfRows(names, x.hidden, x.activation)), ...runProblems(x.spec, n), ...distinct(x.cuts, 'passes to stop after'), ...x.cuts.some(c => !Number.isInteger(c) || c < 1 || c >= x.spec.epochs) ? [`stops after pass 1…${x.spec.epochs - 1}`] : []);
        if (x.views.includes('accumulate') !== !!x.parts) problems.push('has batches in parts exactly when it has the accumulate view');
        if (x.parts) problems.push(...distinct(x.parts.batches, 'batch sizes'), ...distinct(x.parts.sizes, 'sizes of a part'), ...x.parts.batches.some(b => !Number.isInteger(b) || b < 2 || b > n) ? [`a batch has 2…${n} rows`] : [], ...x.parts.sizes.some(s => !Number.isInteger(s) || s < 1 || x.parts!.batches.some(b => s > b)) ? ['a part is no larger than any batch'] : []);
      } else {
        problems.push(...clinicProblems(x.spec, rows), ...testProblems(x.test, x.spec, n), ...distinct(x.patients.map(p => p.name), 'names'), ...distinct(x.patients.map(p => p.ill), 'patients'));
        if (x.patients.some(p => p.ill !== 'healthy' && !ILLS.includes(p.ill))) problems.push(`a patient is healthy or one of ${ILLS.join(', ')}`);
      }
    } catch (err) { problems.push((err as Error).message); }
    return [...new Set(problems)];
  }
  const c = x.choices; let d: MlDataset;
  problems.push(...viewsOk(x.views, TRAINING_VIEWS));
  try { d = dataset(x.dataset); } catch { return [...problems, `there is no dataset ${x.dataset}`]; }
  problems.push(...distinct(c.hidden, 'shapes'), ...distinct(c.activations, 'activations'), ...distinct(c.inits, 'ways to draw the weights'), ...distinct(c.rates, 'learning rates'), ...distinct(c.batches, 'batch sizes'), ...c.clips ? distinct(c.clips, 'lengths') : [], ...c.decays ? distinct(c.decays, 'weight decays') : [], ...c.dropouts ? distinct(c.dropouts, 'shares switched off') : [], ...c.patiences ? distinct(c.patiences, 'patiences') : []);
  if (c.patiences?.some(p => p !== null) && !x.held) problems.push('a patience needs rows kept back');
  if (c.inits.some(i => !INITS.includes(i))) problems.push(`draws the weights by ${INITS.join(', ')}`);
  if (x.views.includes('inits') && c.inits.length < 2 || c.inits.length > 3) problems.push('compares two or three ways to draw the weights');
  if (!isSeed(c.seed)) problems.push('a seed must be an integer 0…4294967295');
  try {
    const all = examplesOf(d, x), wrong = heldProblems(x.held, all.length), parts = partsOf(all.length, wrong.length ? undefined : x.held), rows = parts.learned.length;
    problems.push(...wrong);
    for (const part of x.held ? [parts.learned, parts.held] : [parts.learned]) if (![0, 1].every(t => part.some(i => all[i].t[0] === t))) problems.push('the rows have both classes');
    if (x.held && x.views.includes('inits')) problems.push('the comparison of first weights has no validation line');
    for (const hidden of c.hidden) for (const activation of c.activations) problems.push(...shapeProblems(shapeOfRows(x.columns.map(k => columnOf(d, k).label), hidden, activation)));
    for (const rate of c.rates) for (const batch of c.batches) for (const clip of c.clips ?? [null]) problems.push(...trainProblems({ rate, batch, epochs: c.epochs, seed: c.seed, ...clip === null ? {} : { clip } }, rows));
    for (const extra of [...(c.decays ?? []).map(decay => ({ decay })), ...(c.dropouts ?? []).map(dropout => ({ dropout })), ...(c.patiences ?? []).flatMap(p => p === null ? [] : [{ patience: p }])]) problems.push(...trainProblems({ rate: c.rates[0], batch: c.batches[0], epochs: c.epochs, seed: c.seed, ...extra }, rows));
  } catch (err) { problems.push((err as Error).message); }
  return [...new Set(problems)];
}
