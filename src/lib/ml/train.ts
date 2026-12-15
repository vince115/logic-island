import { mulberry32 } from '@/lib/llm/prng';
import { forward, scoresLoss, slopeOf, type Activation, type NetRun, type NetSpec } from './net';
import { log, exp } from './strict';
import { OUT_OF_CONTROL } from './surface';

/*
 * DE3 and DE4 (ENG-DL2, docs/curriculum/DL2A_GRAPH_TRAINING_ENGINE.md): the gradient of a small network by
 * backpropagation, its check by differences, the ways to draw the first weights, and training, all in the browser.
 *
 * squared: (a − t)², added up over the outputs, with no half in front. entropy: −ln of the share of the true class, of
 * one sigmoid output (t is 0 or 1) or of a softmax (t is 1 for the true class); taken from the sums, so that it stays finite.
 */
export const LOSSES = ['squared', 'entropy'] as const;
export type Loss = typeof LOSSES[number];
export interface Example { x: readonly number[]; t: readonly number[] }
/** For every layer, a number for every weight and every bias. */
export interface Gradient { weights: number[][][]; bias: number[][] }
export const MAX_DEPTH = 12, MAX_WIDTH = 16, MAX_EPOCHS = 2000;

export function lossProblems(net: NetSpec, loss: Loss): string[] {
  const last = net.layers[net.layers.length - 1];
  if (!LOSSES.includes(loss)) return [`unknown loss ${loss}`];
  if (loss === 'squared') return net.softmax ? ['the squared loss is for a network without softmax'] : [];
  return net.softmax ? last.activation === 'identity' ? [] : ['a softmax takes the sums of the last layer as they are']
    : last.activation === 'sigmoid' && last.weights.length === 1 ? [] : ['the entropy loss needs a softmax, or one sigmoid output'];
}
/** ln(1 + e^x), also where e^x overflows. */
const softplus = (x: number) => x > 0 ? x + log(1 + exp(-x)) : log(1 + exp(x));
export function lossOf(net: NetSpec, run: NetRun, t: readonly number[], loss: Loss): number {
  if (loss === 'squared') return run.output.reduce((sum, a, i) => sum + (a - t[i]) * (a - t[i]), 0);
  const { sums } = run.layers[run.layers.length - 1];
  if (net.softmax) return scoresLoss(sums, t.indexOf(1));
  return t[0] === 1 ? softplus(-sums[0]) : softplus(sums[0]);
}
export const meanLoss = (net: NetSpec, rows: readonly Example[], loss: Loss) => rows.reduce((sum, r) => sum + lossOf(net, forward(net, r.x), r.t, loss), 0) / rows.length;

/** What comes back through a network: the slope of some loss by what each neuron added up, by each weight, and by each input. */
export interface Pull { signals: number[][]; gradient: Gradient; input: number[] }
/** The signals of the neurons before a layer, from the layer's own: each goes back through its weights. */
function before(weights: readonly number[][], signal: readonly number[]): number[] {
  const back = weights[0].map(() => 0);
  for (let k = 0; k < weights.length; k++) { const row = weights[k], d = signal[k]; for (let i = 0; i < row.length; i++) back[i] += row[i] * d; }
  return back;
}
/** `signal` is the slope of the loss by what the last layer added up; whoever asks knows the loss. `slip` leaves out the slopes of the hidden layers, the mistake a check by differences finds. */
export function pullBack(net: NetSpec, x: readonly number[], run: NetRun, signal: number[], slip = false): Pull {
  const gradient = noGradient(net); return { ...pullInto(gradient, net, x, run, signal, slip), gradient };
}
/** The same, its gradient added into `sum` in place: a training adds up tens of thousands, and needs none of them alone. `after` is what forward() was given: what comes back to a layer goes through it too. */
export function pullInto(sum: Gradient, { layers }: NetSpec, x: readonly number[], run: NetRun, signal: number[], slip = false, after?: (back: number[], layer: number) => void): Pick<Pull, 'signals' | 'input'> {
  const signals: number[][] = []; let d = signal;
  for (let l = layers.length - 1; ; l--) {
    signals[l] = d;
    const from = l ? run.layers[l - 1].answers : x, weights = sum.weights[l], bias = sum.bias[l];
    for (let k = 0; k < d.length; k++) { const row = weights[k], v = d[k]; for (let i = 0; i < from.length; i++) row[i] += v * from[i]; bias[k] += v; }
    const back = before(layers[l].weights, d);
    if (!l) return { signals, input: back };
    after?.(back, l - 1);
    if (!slip) { const { activation } = layers[l - 1], { sums } = run.layers[l - 1]; for (let i = 0; i < back.length; i++) back[i] *= slopeOf(activation, sums[i]); }
    d = back;
  }
}
export interface Backprop { run: NetRun; loss: number; /** The slope of the loss by what each neuron added up, layer by layer. */ signals: number[][]; gradient: Gradient }
const lastSignal = ({ layers }: NetSpec, run: NetRun, t: readonly number[], loss: Loss) => { const last = layers.length - 1;
  return run.layers[last].answers.map((a, i) => loss === 'entropy' ? run.output[i] - t[i] : 2 * (a - t[i]) * slopeOf(layers[last].activation, run.layers[last].sums[i])); };
/** One forward pass, whose sums and answers are kept, and one back: each layer's signals come from the next layer's. */
export function backprop(net: NetSpec, { x, t }: Example, loss: Loss, slip = false): Backprop {
  const run = forward(net, x), { signals, gradient } = pullBack(net, x, run, lastSignal(net, run, t, loss), slip);
  return { run, loss: lossOf(net, run, t, loss), signals, gradient };
}
/** The mean of the rows' gradients. */
export function meanGradient(net: NetSpec, rows: readonly Example[], loss: Loss, slip = false): Gradient {
  if (!rows.length) throw new Error('needs a row');
  const sum = noGradient(net);
  for (const { x, t } of rows) { const run = forward(net, x); pullInto(sum, net, x, run, lastSignal(net, run, t, loss), slip); }
  return scaled(sum, 1 / rows.length);
}
/** For every hidden layer, which neurons stay. */
export type Kept = readonly (readonly boolean[])[];
/** Dropout as PyTorch has it: the neurons that stay are divided by the share that stays, so that the next layer adds up as much as before on average. Only while learning: a loss is always worked out with every neuron. */
export const dropping = (kept: Kept, dropout: number) => (values: number[], layer: number) => { const stay = kept[layer]; if (stay) for (let i = 0; i < values.length; i++) values[i] = stay[i] ? values[i] / (1 - dropout) : 0; };
export const drawKept = (net: NetSpec, dropout: number, next: () => number): Kept => net.layers.slice(0, -1).map(l => l.bias.map(() => next() >= dropout));
/** The mean of the rows' gradients, each row with neurons of its own switched off. */
export function droppedGradient(net: NetSpec, rows: readonly Example[], loss: Loss, dropout: number, kept: readonly Kept[]): Gradient {
  if (!rows.length) throw new Error('needs a row');
  const sum = noGradient(net);
  rows.forEach(({ x, t }, i) => { const drop = dropping(kept[i], dropout), run = forward(net, x, drop); pullInto(sum, net, x, run, lastSignal(net, run, t, loss), false, drop); });
  return scaled(sum, 1 / rows.length);
}
/** λ times every weight and every bias added to its slope, as torch.optim.SGD(weight_decay=λ) does by itself. */
export const withDecay = (g: Gradient, net: NetSpec, decay: number): Gradient => ({ weights: g.weights.map((l, k) => l.map((r, i) => r.map((v, j) => v + decay * net.layers[k].weights[i][j]))), bias: g.bias.map((l, k) => l.map((v, i) => v + decay * net.layers[k].bias[i])) });
export const noGradient = (net: NetSpec): Gradient => ({ weights: net.layers.map(l => l.weights.map(r => r.map(() => 0))), bias: net.layers.map(l => l.bias.map(() => 0)) });
export const scaled = (g: Gradient, by: number): Gradient => ({ weights: g.weights.map(l => l.map(r => r.map(v => v * by))), bias: g.bias.map(l => l.map(v => v * by)) });
/** A new network, one step against the gradient. */
export const updated = (net: NetSpec, g: Gradient, rate: number): NetSpec => ({ ...net, layers: net.layers.map((layer, l) => ({ ...layer,
  weights: layer.weights.map((r, i) => r.map((w, j) => w - rate * g.weights[l][i][j])), bias: layer.bias.map((b, i) => b - rate * g.bias[l][i]) })) });

/** Where a weight (or, input −1, a bias) is; all count from 0. */
export interface Place { layer: number; neuron: number; input: number }
const moved = (net: NetSpec, p: Place, by: number): NetSpec => ({ ...net, layers: net.layers.map((layer, l) => l !== p.layer ? layer : { ...layer,
  weights: layer.weights.map((r, i) => r.map((w, j) => i === p.neuron && j === p.input ? w + by : w)), bias: layer.bias.map((b, i) => i === p.neuron && p.input < 0 ? b + by : b) }) });
/** The same slope from two runs of the network with that one weight a little to each side. */
export function measuredGradient(net: NetSpec, rows: readonly Example[], loss: Loss, place: Place, h = 1e-5): number {
  return (meanLoss(moved(net, place, h), rows, loss) - meanLoss(moved(net, place, -h), rows, loss)) / (2 * h);
}
/**
 * The multiplications of weights: of a forward pass, of backpropagation after it (a signal back through every weight but
 * the first layer's, then one for every weight), and of checking every weight and bias by two forward passes each.
 */
export interface Work { forward: number; backward: number; measured: number; /** Weights and biases. */ parameters: number }
export const workOf = (net: NetSpec): Work => workOfSizes([net.inputs.length, ...net.layers.map(l => l.bias.length)]);
/** `sizes`: the inputs, then the neurons of every layer. */
export function workOfSizes(sizes: readonly number[]): Work {
  const weights = sizes.slice(1).map((n, l) => n * sizes[l]), all = weights.reduce((a, b) => a + b, 0), parameters = all + sizes.slice(1).reduce((a, b) => a + b, 0);
  return { forward: all, backward: 2 * all - weights[0], measured: 2 * parameters * all, parameters };
}

// ---- the first weights ----------------------------------------------------------------------------------------------
/** Evenly drawn between −limit and limit; small and large have a limit of their own whatever the layer. */
export const INITS = ['zero', 'small', 'large', 'xavier', 'he'] as const;
export type Init = typeof INITS[number];
export const initLimit = (init: Init, inputs: number, outputs: number): number =>
  init === 'zero' ? 0 : init === 'small' ? 0.01 : init === 'large' ? 2 : init === 'xavier' ? Math.sqrt(6 / (inputs + outputs)) : Math.sqrt(6 / inputs);
/** The hidden layers bend by `activation`; biases start at 0. */
export interface Shape { inputs: string[]; hidden: number[]; activation: Activation; outputs: number; loss: Loss }
export const shapeProblems = (s: Shape): string[] => [
  ...!s.inputs.length || s.inputs.length > MAX_WIDTH ? [`1 to ${MAX_WIDTH} inputs`] : [],
  ...s.hidden.length >= MAX_DEPTH ? [`at most ${MAX_DEPTH} layers`] : [],
  ...[...s.hidden, s.outputs].some(n => !Number.isInteger(n) || n < 1 || n > MAX_WIDTH) ? [`1 to ${MAX_WIDTH} neurons in a layer`] : [],
  ...s.activation === 'step' ? ['a step has no slope to learn by'] : []];
export function drawNet(shape: Shape, init: Init, seed: number): NetSpec {
  const next = mulberry32(seed), sizes = [shape.inputs.length, ...shape.hidden, shape.outputs], last = sizes.length - 2, softmax = shape.loss === 'entropy' && shape.outputs > 1;
  return { inputs: [...shape.inputs], ...softmax ? { softmax } : {}, layers: sizes.slice(1).map((size, l) => {
    const limit = initLimit(init, sizes[l], size);
    return { weights: Array.from({ length: size }, () => Array.from({ length: sizes[l] }, () => limit ? (2 * next() - 1) * limit : 0)), bias: Array.from({ length: size }, () => 0),
      activation: l < last ? shape.activation : shape.loss === 'entropy' && !softmax ? 'sigmoid' as const : 'identity' as const };
  }) };
}

// ---- training -------------------------------------------------------------------------------------------------------
/** The length of a gradient taken as one long row of numbers. */
export const lengthOf = (g: Gradient) => Math.sqrt([...g.weights.flat(2), ...g.bias.flat()].reduce((sum, v) => sum + v * v, 0));
/** No longer than `most`, and in the same direction. */
export function clipped(g: Gradient, most: number): Gradient { const length = lengthOf(g); return length > most ? scaled(g, most / length) : g; }
/** For every layer, the typical size (root of the mean square) of its weights' gradients. */
export const layerSizes = (g: Gradient) => g.weights.map(l => { const all = l.flat(); return Math.sqrt(all.reduce((sum, v) => sum + v * v, 0) / all.length); });

export interface TrainSpec {
  rate: number; batch: number; epochs: number; seed: number;
  /** The longest gradient taken. */
  clip?: number;
  /** λ of the weight decay, biases included. */
  decay?: number;
  /** The share of the hidden neurons switched off, drawn anew for every row of every step. */
  dropout?: number;
  /** Stops when the validation loss has not been below its lowest for this many passes. */
  patience?: number;
  /** The first so many layers keep their weights and biases: transfer learning (DL6A_TRANSFER_WINDOWS_ENGINE.md). */
  frozen?: number;
}
export const MOST_DROPOUT = 0.8;
/** `layers`: how many the network has, where it is known. */
export const trainProblems = (s: TrainSpec, rows: number, layers = MAX_DEPTH): string[] => [
  ...s.frozen === undefined || Number.isInteger(s.frozen) && s.frozen >= 0 && s.frozen < layers ? [] : ['the frozen layers leave a layer that learns'],
  ...s.rate > 0 && Number.isFinite(s.rate) ? [] : ['the learning rate is above 0'],
  ...Number.isInteger(s.batch) && s.batch >= 1 && s.batch <= rows ? [] : [`a batch has 1…${rows} rows`],
  ...Number.isInteger(s.epochs) && s.epochs >= 1 && s.epochs <= MAX_EPOCHS ? [] : [`1…${MAX_EPOCHS} passes`],
  ...s.clip === undefined || s.clip > 0 ? [] : ['a gradient is cut to a length above 0'],
  ...s.decay === undefined || s.decay >= 0 && s.decay <= 1 ? [] : ['a weight decay is 0…1'],
  ...s.dropout === undefined || s.dropout >= 0 && s.dropout <= MOST_DROPOUT ? [] : [`dropout is 0…${MOST_DROPOUT}`],
  ...s.patience === undefined || Number.isInteger(s.patience) && s.patience >= 1 && s.patience <= s.epochs ? [] : ['the patience is a pass or more, and no longer than the training']];
/** No slope in the first `frozen` layers: what torch has after requires_grad_(False), whose gradients are neither cut nor decayed. */
const thawed = (g: Gradient, frozen: number): Gradient => frozen ? { weights: g.weights.map((l, k) => k < frozen ? l.map(r => r.map(() => 0)) : l), bias: g.bias.map((l, k) => k < frozen ? l.map(() => 0) : l) } : g;
/** A training that can stop and go on: the page runs a few passes at a time. `losses[k]` is over every row, after k passes; `held[k]` over the validation rows, which no step is taken on (none: empty). `best`: the network after the pass with the lowest validation loss so far, the first of equals (no validation rows: the start). */
export interface Training { net: NetSpec; losses: number[]; held: number[]; best: { net: NetSpec; pass: number }; diverged: boolean; /** The patience ran out. */ early: boolean; done: boolean; go: (passes: number) => void }
export function training(start: NetSpec, rows: readonly Example[], loss: Loss, spec: TrainSpec, held: readonly Example[] = []): Training {
  // Dropout draws from a generator of its own: the batches are the same with it and without.
  const next = mulberry32(spec.seed), drop = mulberry32((spec.seed ^ 0x5bd1e995) >>> 0), { dropout = 0, decay = 0, frozen = 0 } = spec, n = rows.length, first = meanLoss(start, rows, loss), limit = OUT_OF_CONTROL * (1 + first);
  if (!(frozen < start.layers.length)) throw new Error('the frozen layers leave a layer that learns');
  const order = rows.map((_, i) => i);
  const t: Training = { net: start, losses: [first], held: held.length ? [meanLoss(start, held, loss)] : [], best: { net: start, pass: 0 }, diverged: false, early: false, done: false, go(passes) {
    for (let p = 0; p < passes && !t.done; p++) {
      // Every row at once: their order says nothing, and none is drawn.
      if (spec.batch < n) for (let i = n - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
      for (let from = 0; from < n; from += spec.batch) {
        const part = order.slice(from, from + spec.batch).map(i => rows[i]), net = t.net;
        const g = thawed(dropout ? droppedGradient(net, part, loss, dropout, part.map(() => drawKept(net, dropout, drop))) : meanGradient(net, part, loss), frozen), cut = spec.clip === undefined ? g : clipped(g, spec.clip);
        t.net = updated(net, decay ? thawed(withDecay(cut, net, decay), frozen) : cut, spec.rate);
      }
      const now = meanLoss(t.net, rows, loss);
      if (held.length) { const v = meanLoss(t.net, held, loss), pass = t.held.length; t.held.push(v); if (v < t.held[t.best.pass]) t.best = { net: t.net, pass }; t.early = spec.patience !== undefined && pass - t.best.pass >= spec.patience; }
      t.losses.push(now); t.diverged = !(now <= limit); t.done = t.diverged || t.early || t.losses.length > spec.epochs;
    }
  } };
  return t;
}
export function train(start: NetSpec, rows: readonly Example[], loss: Loss, spec: TrainSpec, held: readonly Example[] = []): Training { const t = training(start, rows, loss, spec, held); t.go(spec.epochs); return t; }
/** After which pass a loss is the lowest; the first of equals. */
export const lowestAt = (losses: readonly number[]) => losses.reduce((best, v, k) => v < losses[best] ? k : best, 0);
