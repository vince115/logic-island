import { isSeed } from '@/lib/llm/prng';
import { columnOf, rowsOf, type MlDataset } from './data';
import type { MlValue } from './lesson';
import { ACTIVATIONS, activate, asOneLayer, crossEntropy, forward, meanSquaredError, netProblems, parameterCount, saysDoubt, saysOf, scoresLoss, separable, slopeOf, softmax, stepDoubt, type Activation, type Labelled, type NetSpec } from './net';
import { pairsOf } from './stats';
import { optimize, optimizerProblems, scheduleProblems, shareAt, type Optimizer, type OptimizerSpec, type Schedule } from './optimize';
import { batchWalk, gradientAt, kindOfFlat, lossAt, MAX_DESCENT, outcomeOf, startProblems, surfaceProblems, updatesPerEpoch, walk, type BatchSpec, type Outcome, type SurfaceSpec } from './surface';

/*
 * ENG-DL1 (docs/curriculum/DL1A_NETWORK_SURFACE_ENGINE.md): what the deep-learning lessons put in `content.ml`: three
 * explorers (a network, activation functions and losses, a loss surface) and the queries their exercises are checked by.
 * Most need no dataset: the network or the surface is the lesson's own. lesson.ts takes them in beside its own.
 */
export interface Slider { min: number; max: number; step: number }
export interface NamedNet { label: string; net: NetSpec }
/**
 * neuron: one neuron's weights and bias by hand, on labelled points; forward: what every neuron adds up and answers;
 * matrix: a layer as a matrix product; boundary: where the network says which class; table: the rows.
 */
export const NETWORK_VIEWS = ['neuron', 'forward', 'matrix', 'boundary', 'table'] as const;
export type NetworkView = typeof NETWORK_VIEWS[number];
export interface NetworkExplorer {
  type: 'network'; id: string; title: string; description: string;
  views: NetworkView[];
  /** The networks to choose from; all take the same inputs. */
  nets: NamedNet[];
  /** The inputs at first, and what each can be set to. */
  at: number[]; input: Slider[];
  /** Exactly with the neuron view: where the two weights and the bias start, and their range. */
  neuron?: { weights: [number, number]; bias: number; range: Slider };
  /** Rows of the two inputs (number columns named by `columns`) and the labels to learn (category columns of two values, the second being 1). Needed by neuron, boundary and table. */
  dataset?: string; columns?: [string, string]; targets?: string[];
}
/** shape: the curves and their slopes; deep: the slope through many layers; softmax: scores into shares; loss: two losses of one yes-or-no answer by its score. */
export const ACTIVATION_VIEWS = ['shape', 'deep', 'softmax', 'loss'] as const;
export type ActivationView = typeof ACTIVATION_VIEWS[number];
export interface ActivationExplorer {
  type: 'activation'; id: string; title: string; description: string;
  views: ActivationView[];
  /** The functions offered, for shape and deep. */
  kinds: Activation[];
  /** Exactly with the softmax view: the classes, their scores at first, and the true one. */
  scores?: { classes: string[]; start: number[]; truth: number };
  dataset?: undefined;
}
/** slope: the tangent at a place on a curve; path: step by step down a curve or a map; rates: learning rates compared; batches: batch sizes compared, on a line through a dataset; optimizers: ways of taking a step compared on one map; schedule: learning rates that change on the way (DL4A_TRAINING_LOOP_OPTIMIZERS.md §2.2). */
export const SURFACE_VIEWS = ['slope', 'path', 'rates', 'optimizers', 'schedule', 'batches', 'table'] as const;
export type SurfaceView = typeof SURFACE_VIEWS[number];
export interface NamedSurface { label: string; surface: SurfaceSpec; start: number[] }
export interface SurfaceExplorer {
  type: 'surface'; id: string; title: string; description: string;
  views: SurfaceView[];
  /** The slope view offers those of one parameter. Surfaces exactly with a view that draws one; rates exactly with the slope, path or rates view. */
  surfaces: NamedSurface[];
  rates: number[];
  /** Exactly with the batches view: the two number columns, the sizes compared, the passes and the seed. */
  batches?: { x: string; y: string; sizes: number[]; rates: number[]; epochs: number; seed: number };
  /** Exactly with the optimizers view, which needs two parameters: the walks compared, and the λ of a weight decay to choose from (none: no decay). */
  optimizers?: { kinds: Optimizer[]; rates: number[]; steps: number; decays?: number[] };
  /** Exactly with the schedule view: optimizers with their full learning rate to choose from, and the schedules compared. */
  schedules?: { runs: { kind: Optimizer; rate: number }[]; steps: number; choices: { label: string; schedule: Schedule }[] };
  dataset?: string;
}
export type DeepExplorer = NetworkExplorer | ActivationExplorer | SurfaceExplorer;
export const isDeep = (x: { type?: string }): x is DeepExplorer => x.type === 'network' || x.type === 'activation' || x.type === 'surface';
/** Whether it belongs to the nn-forward activity. */
export const isNetwork = (x: { type?: string }): x is NetworkExplorer | ActivationExplorer => x.type === 'network' || x.type === 'activation';
/** Whether it belongs to the gradient-descent activity. */
export const isSurface = (x: { type?: string }): x is SurfaceExplorer => x.type === 'surface';
/** The layers and neurons a phone has room to draw. */
export const DRAWN_LAYERS = 3, DRAWN_NEURONS = 4, DEEPEST = 20, RATE_STEPS = 40;

// ---- queries ------------------------------------------------------------------------------------------------------
/** Layers, neurons, inputs, outputs, classes and axes count from 1, as on the page. `dataset` only where rows are read. */
export type DeepQuery =
  /** What a neuron adds up, or answers. */
  | { of: 'neuron'; net: NetSpec; x: number[]; layer: number; neuron: number; what: 'sum' | 'answer'; dataset?: undefined }
  | { of: 'net-output'; net: NetSpec; x: number[]; output: number; dataset?: undefined }
  | { of: 'net-parameters'; net: NetSpec; dataset?: undefined }
  /** Of a network that never bends, as one layer: a weight, or (input 0) a bias. */
  | { of: 'one-layer'; net: NetSpec; neuron: number; input: number; dataset?: undefined }
  /** How many rows the network labels as the target column does. */
  | { of: 'net-right'; net: NetSpec; columns: [string, string]; target: string; dataset: string }
  /** 可以 or 不可以: whether a line can part the target's two labels. */
  | { of: 'separable'; columns: [string, string]; target: string; dataset: string }
  | { of: 'activation'; kind: Activation; x: number; what: 'value' | 'slope'; /** The slope this many times over. */ layers?: number; dataset?: undefined }
  | { of: 'softmax'; scores: number[]; at: number; dataset?: undefined }
  | { of: 'scores-loss'; scores: number[]; truth: number; dataset?: undefined }
  | { of: 'cross-entropy'; share: number; dataset?: undefined }
  | { of: 'mean-squared'; answers: number[]; truths: number[]; dataset?: undefined }
  | { of: 'surface-at'; surface: SurfaceSpec; at: number[]; /** The loss, or the slope along an axis. */ what: 'loss' | number; dataset?: undefined }
  | { of: 'surface-step'; surface: SurfaceSpec; start: number[]; rate: number; steps: number; what: 'loss' | number; dataset?: undefined }
  /** One of OUTCOME_NAMES. */
  | { of: 'surface-outcome'; surface: SurfaceSpec; start: number[]; rate: number; steps: number; dataset?: undefined }
  /** 極小值, 極大值 or 鞍點. */
  | { of: 'surface-flat'; surface: SurfaceSpec; at: number[]; dataset?: undefined }
  /** After so many steps: the loss, or where it is along an axis. */
  | { of: 'optimized'; surface: SurfaceSpec; start: number[]; optimizer: OptimizerSpec; steps: number; what: 'loss' | number; dataset?: undefined }
  /** How far step `step` goes along an axis, whichever way. */
  | { of: 'optimizer-move'; surface: SurfaceSpec; start: number[]; optimizer: OptimizerSpec; step: number; axis: number; dataset?: undefined }
  /** The learning rate that step `step` uses. */
  | { of: 'scheduled-rate'; rate: number; schedule: Schedule; step: number; dataset?: undefined }
  | { of: 'updates'; rows: number; batch: number; epochs: number; dataset?: undefined }
  /** The line after the last batch, its loss over every row. */
  | { of: 'batch-end'; x: string; y: string; batches: BatchSpec; what: 'loss' | 'slope' | 'intercept'; dataset: string };
const DEEP: Record<DeepQuery['of'], 'number' | 'text'> = { neuron: 'number', 'net-output': 'number', 'net-parameters': 'number', 'one-layer': 'number', 'net-right': 'number', separable: 'text', activation: 'number', softmax: 'number', 'scores-loss': 'number',
  'cross-entropy': 'number', 'mean-squared': 'number', 'surface-at': 'number', 'surface-step': 'number', 'surface-outcome': 'text', 'surface-flat': 'text', optimized: 'number', 'optimizer-move': 'number', 'scheduled-rate': 'number', updates: 'number', 'batch-end': 'number' };
export const isDeepQuery = (q: { of: string }): q is DeepQuery => Object.hasOwn(DEEP, q.of);
export const deepShapeOf = (q: DeepQuery) => DEEP[q.of];
export const OUTCOME_NAMES: Record<Outcome, string> = { settled: '收斂', swinging: '震盪', diverged: '發散', moving: '還在路上' };
export const FLAT_NAMES = { minimum: '極小值', maximum: '極大值', saddle: '鞍點', unclear: '看不出來' } as const;

/** The rows as points with a label: 1 for the target column's second value. */
export function labelledRows(d: MlDataset, columns: readonly [string, string], target: string): Labelled[] {
  const t = columnOf(d, target), [x, y, at] = [...columns, target].map(c => d.columns.findIndex(k => k.id === c));
  if (columns.some(c => columnOf(d, c).type !== 'number') || t.type !== 'category' || t.values.length !== 2) throw new Error('needs two number columns and a category column of two values');
  return rowsOf(d).map(r => { if (r[x] === null || r[y] === null || r[at] === null) throw new Error('a row misses a value'); return { x: [r[x] as number, r[y] as number], label: r[at] === t.values[1] ? 1 : 0 }; });
}
const sound = (problems: string[]) => { if (problems.length) throw new Error(problems.join('; ')); };
const within = (n: number, size: number, what: string) => { if (!Number.isInteger(n) || n < 1 || n > size) throw new Error(`the ${what} is 1…${size}`); return n - 1; };
const stepsOk = (rate: number, steps: number) => sound([...rate > 0 && Number.isFinite(rate) ? [] : ['the learning rate is above 0'], ...Number.isInteger(steps) && steps >= 0 && steps <= MAX_DESCENT ? [] : [`0…${MAX_DESCENT} steps`]]);
export const batchProblems = (b: BatchSpec, rows: number) => [...b.rate > 0 ? [] : ['the learning rate is above 0'], ...Number.isInteger(b.batch) && b.batch >= 1 && b.batch <= rows ? [] : [`a batch has 1…${rows} rows`],
  ...Number.isInteger(b.epochs) && b.epochs >= 1 && b.epochs <= 100 ? [] : ['1…100 passes'], ...isSeed(b.seed) ? [] : ['a seed must be an integer 0…4294967295']];

/** A query's value; throws when it names something that is not there, or when rounding could decide the answer. */
export function deepQueryValue(q: DeepQuery, dataset: (id: string) => MlDataset): MlValue {
  const number = (value: number): MlValue => { if (!Number.isFinite(value)) throw new Error('it gives no number'); return { type: 'number', value }; }, text = (value: string): MlValue => ({ type: 'text', value });
  const run = (net: NetSpec, x: number[]) => { sound(netProblems(net)); const doubt = stepDoubt(net, x); if (doubt) throw new Error(doubt); return forward(net, x); };
  switch (q.of) {
    case 'neuron': { const { layers } = run(q.net, q.x), l = layers[within(q.layer, layers.length, 'layer')]; return number((q.what === 'sum' ? l.sums : l.answers)[within(q.neuron, l.sums.length, 'neuron')]); }
    case 'net-output': { const { output } = run(q.net, q.x); return number(output[within(q.output, output.length, 'output')]); }
    case 'net-parameters': sound(netProblems(q.net)); return number(parameterCount(q.net));
    case 'one-layer': {
      sound(netProblems(q.net)); const one = asOneLayer(q.net); if (!one) throw new Error('a layer bends, so the network is not one layer');
      const i = within(q.neuron, one.bias.length, 'neuron'); return number(q.input === 0 ? one.bias[i] : one.weights[i][within(q.input, one.weights[i].length, 'input')]);
    }
    case 'net-right': return number(labelledRows(dataset(q.dataset), q.columns, q.target).filter(p => { const { output } = run(q.net, [...p.x]), doubt = saysDoubt(output); if (doubt) throw new Error(doubt); return saysOf(output) === p.label; }).length);
    case 'separable': return text(separable(labelledRows(dataset(q.dataset), q.columns, q.target)) ? '可以' : '不可以');
    case 'activation': {
      if (!ACTIVATIONS.includes(q.kind)) throw new Error(`unknown activation ${q.kind}`);
      const layers = q.layers ?? 1; if (!Number.isInteger(layers) || layers < 1 || layers > DEEPEST || (q.what === 'value' && layers !== 1)) throw new Error(`a slope goes through 1…${DEEPEST} layers`);
      return number(q.what === 'value' ? activate(q.kind, q.x) : throughLayers(slopeOf(q.kind, q.x), layers));
    }
    case 'softmax': return number(softmax(q.scores)[within(q.at, q.scores.length, 'class')]);
    case 'scores-loss': return number(scoresLoss(q.scores, within(q.truth, q.scores.length, 'class')));
    case 'cross-entropy': if (!(q.share > 0 && q.share <= 1)) throw new Error('a share is above 0 and at most 1'); return number(crossEntropy(q.share));
    case 'mean-squared': return number(meanSquaredError(q.answers, q.truths));
    case 'surface-at': case 'surface-step': case 'surface-outcome': case 'surface-flat': {
      sound(surfaceProblems(q.surface));
      if (q.of === 'surface-flat') { const kind = kindOfFlat(q.surface, q.at); if (kind === 'unclear') throw new Error('the second derivatives do not tell what it is'); return text(FLAT_NAMES[kind]); }
      if (q.of === 'surface-at') { sound(startProblems(q.surface, q.at)); return number(q.what === 'loss' ? lossAt(q.surface, q.at) : gradientAt(q.surface, q.at)[within(q.what, q.surface.axes.length, 'axis')]); }
      sound(startProblems(q.surface, q.start)); stepsOk(q.rate, q.steps);
      const path = walk(q.surface, q.start, q.rate, q.steps);
      if (q.of === 'surface-outcome') return text(OUTCOME_NAMES[outcomeOf(path)]);
      if (path.length <= q.steps) throw new Error('it is out of control before the last step');
      const last = path[path.length - 1]; return number(q.what === 'loss' ? last.loss : last.at[within(q.what, q.surface.axes.length, 'axis')]);
    }
    case 'optimized': case 'optimizer-move': {
      sound([...surfaceProblems(q.surface), ...optimizerProblems(q.optimizer)]); sound(startProblems(q.surface, q.start));
      const steps = q.of === 'optimized' ? q.steps : q.step; stepsOk(q.optimizer.rate, steps); if (q.of === 'optimizer-move' && steps < 1) throw new Error('steps count from 1');
      const path = optimize(q.surface, q.start, q.optimizer, steps); if (path.length <= steps) throw new Error('it is out of control before the last step');
      const last = path[steps]; if (q.of === 'optimized') return number(q.what === 'loss' ? last.loss : last.at[within(q.what, q.surface.axes.length, 'axis')]);
      const k = within(q.axis, q.surface.axes.length, 'axis'); return number(Math.abs(last.at[k] - path[steps - 1].at[k]));
    }
    case 'scheduled-rate': sound(scheduleProblems(q.schedule)); stepsOk(q.rate, q.step); if (q.step < 1) throw new Error('steps count from 1'); return number(q.rate * shareAt(q.schedule, q.step));
    case 'updates': sound(batchProblems({ rate: 1, batch: q.batch, epochs: q.epochs, seed: 0 }, q.rows)); return number(updatesPerEpoch(q.rows, q.batch) * q.epochs);
    case 'batch-end': {
      const pairs = pairsOf(dataset(q.dataset), q.x, q.y); sound(batchProblems(q.batches, pairs.length));
      const path = batchWalk(pairs.map(p => p.x), pairs.map(p => p.y), q.batches); if (path.length <= updatesPerEpoch(pairs.length, q.batches.batch) * q.batches.epochs) throw new Error('it is out of control before the last batch');
      return number(path[path.length - 1][q.what]);
    }
  }
}
/** A slope multiplied once for every layer (weights of 1). */
export const throughLayers = (slope: number, layers: number) => { let r = 1; for (let k = 0; k < layers; k++) r *= slope; return r; };

// ---- validation ---------------------------------------------------------------------------------------------------
const viewsOk = (views: readonly string[], all: readonly string[]) => !views.length || new Set(views).size !== views.length || views.some(v => !all.includes(v)) ? [`needs distinct views of ${all.join(', ')}`] : [];
const rangeOk = (r: Slider, values: readonly number[], what: string) => !(r.max > r.min) || !(r.step > 0) || values.some(v => !(v >= r.min && v <= r.max)) ? [`the ${what} need a range with a step, and start inside it`] : [];
const named = (labels: string[], what: string) => !labels.length || new Set(labels).size !== labels.length || labels.some(l => !l.trim()) ? [`needs ${what} with names of their own`] : [];

export function deepExplorerProblems(x: DeepExplorer, dataset: (id: string) => MlDataset): string[] {
  const problems: string[] = [...!x.title.trim() || !x.description.trim() ? ['needs a title and a description'] : []];
  let d: MlDataset | undefined;
  if (x.dataset !== undefined) try { d = dataset(x.dataset); } catch { return [...problems, `there is no dataset ${x.dataset}`]; }
  const only = (needed: boolean, has: boolean, what: string) => { if (needed !== has) problems.push(`has ${what} exactly when a view needs it`); };
  if (x.type === 'network') {
    problems.push(...viewsOk(x.views, NETWORK_VIEWS), ...named(x.nets.map(n => n.label), 'networks'));
    for (const { label, net } of x.nets) problems.push(...netProblems(net).map(p => `${label}: ${p}`));
    if (problems.length) return problems;
    const has = (v: NetworkView) => x.views.includes(v), inputs = x.nets[0].net.inputs;
    if (x.nets.some(n => n.net.inputs.join() !== inputs.join())) problems.push('the networks take the same inputs');
    if (x.nets.some(({ net }) => net.layers.length > DRAWN_LAYERS || inputs.length > DRAWN_NEURONS || net.layers.some(l => l.weights.length > DRAWN_NEURONS))) problems.push(`a network drawn has at most ${DRAWN_LAYERS} layers of ${DRAWN_NEURONS}`);
    if (x.at.length !== inputs.length || x.input.length !== inputs.length) problems.push('needs a value and a range of every input');
    else x.input.forEach((r, j) => problems.push(...rangeOk(r, [x.at[j]], 'inputs')));
    only(has('neuron'), !!x.neuron, 'a neuron to set');
    if (x.neuron) problems.push(...rangeOk(x.neuron.range, [...x.neuron.weights, x.neuron.bias], 'weights'));
    only(has('neuron') || has('boundary') || has('table'), !!d, 'a dataset');
    only(!!d, !!x.columns && !!x.targets?.length, 'the columns of its dataset');
    if ((has('neuron') || has('boundary')) && inputs.length !== 2) problems.push('the plane needs two inputs');
    if (has('boundary') && x.nets.some(({ net }) => net.layers[net.layers.length - 1].weights.length !== 1 && !(net.softmax && net.layers[net.layers.length - 1].weights.length === 2))) problems.push('the boundary is between two classes: one output, or a softmax of two');
    if (d && x.columns) for (const t of x.targets ?? []) try { labelledRows(d, x.columns, t); } catch (err) { problems.push(`${t}: ${(err as Error).message}`); }
  } else if (x.type === 'activation') {
    problems.push(...viewsOk(x.views, ACTIVATION_VIEWS));
    if (!x.kinds.length || new Set(x.kinds).size !== x.kinds.length || x.kinds.some(k => !ACTIVATIONS.includes(k))) problems.push(`offers distinct functions of ${ACTIVATIONS.join(', ')}`);
    only(x.views.includes('softmax'), !!x.scores, 'scores');
    if (x.scores) {
      problems.push(...named(x.scores.classes, 'classes'));
      if (x.scores.classes.length < 2 || x.scores.classes.length > DRAWN_NEURONS || x.scores.start.length !== x.scores.classes.length || x.scores.start.some(s => !(Math.abs(s) <= 10)) || !x.scores.classes[x.scores.truth]) problems.push(`needs a score from −10 to 10 for each of 2…${DRAWN_NEURONS} classes, and the true one`);
    }
  } else {
    const has = (v: SurfaceView) => x.views.includes(v);
    const rated = has('slope') || has('path') || has('rates'), drawn = rated || has('optimizers') || has('schedule');
    problems.push(...viewsOk(x.views, SURFACE_VIEWS), ...drawn ? named(x.surfaces.map(s => s.label), 'surfaces') : []);
    only(drawn, x.surfaces.length > 0, 'a surface');
    only(rated, x.rates.length > 0, 'learning rates');
    for (const { label, surface, start } of x.surfaces) { const p = surfaceProblems(surface); problems.push(...(p.length ? p : startProblems(surface, start)).map(m => `${label}: ${m}`)); }
    if (new Set(x.rates).size !== x.rates.length || x.rates.some(r => !(r > 0))) problems.push('the learning rates are distinct and above 0');
    if (has('slope') && !x.surfaces.some(s => s.surface.axes.length === 1)) problems.push('the slope view needs a surface of one parameter');
    only(has('optimizers'), !!x.optimizers, 'optimizers'); only(has('schedule'), !!x.schedules, 'schedules');
    const walks = (steps: number) => Number.isInteger(steps) && steps >= 1 && steps <= MAX_DESCENT ? [] : [`walks 1…${MAX_DESCENT} steps`];
    if (x.optimizers) {
      const { kinds, rates, steps, decays = [] } = x.optimizers;
      if (x.surfaces.some(s => s.surface.axes.length !== 2)) problems.push('optimizers are compared on a map: two parameters');
      if (!kinds.length || new Set(kinds).size !== kinds.length) problems.push('compares distinct optimizers');
      if (!rates.length || new Set(rates).size !== rates.length) problems.push('offers distinct learning rates');
      if (decays.length === 1 || new Set(decays).size !== decays.length) problems.push('offers two weight decays or more, or none');
      problems.push(...walks(steps), ...new Set(kinds.flatMap(kind => rates.flatMap(rate => optimizerProblems({ kind, rate })))), ...decays.flatMap(decay => optimizerProblems({ kind: 'sgd', rate: 1, decay })));
    }
    if (x.schedules) {
      const { runs, steps, choices } = x.schedules;
      if (choices.length < 2) problems.push('compares two schedules or more');
      if (!runs.length || new Set(runs.map(r => `${r.kind} ${r.rate}`)).size !== runs.length) problems.push('offers distinct optimizers and rates');
      problems.push(...walks(steps), ...named(choices.map(c => c.label), 'schedules'), ...runs.flatMap(r => optimizerProblems(r)), ...choices.flatMap(c => scheduleProblems(c.schedule)));
    }
    only(has('batches'), !!x.batches, 'batches');
    only(has('batches') || has('table'), !!d, 'a dataset');
    if (x.batches && d) {
      const { x: a, y: b, sizes, rates, epochs, seed } = x.batches;
      try {
        const rows = pairsOf(d, a, b).length;
        if (!rates.length || !sizes.length || sizes.length > 3 || new Set(sizes).size !== sizes.length) problems.push('compares one to three batch sizes');
        for (const rate of rates) for (const batch of sizes) problems.push(...batchProblems({ rate, batch, epochs, seed }, rows));
      } catch (err) { problems.push((err as Error).message); }
    }
  }
  return problems;
}
