import { exp, log } from './strict';

/*
 * DE1 (ENG-DL1, docs/curriculum/DL1A_NETWORK_SURFACE_ENGINE.md): a small network of neurons whose weights a lesson, or
 * the reader, sets: what each neuron adds up and answers, layer by layer; the activation functions and their slopes;
 * softmax and the losses. Only + − × ÷ and strict.ts's e^x and ln x (strict.ts's rule). Training comes with DL05.
 */
/** step: 1 from 0 on, else 0 (the perceptron's threshold). gelu: x times the share of a normal distribution below x. */
export const ACTIVATIONS = ['identity', 'step', 'sigmoid', 'tanh', 'relu', 'gelu'] as const;
export type Activation = typeof ACTIVATIONS[number];
/** One layer: a row of weights and a bias for each neuron. */
export interface NetLayer { weights: number[][]; bias: number[]; activation: Activation }
/** The layers in order; the softmax, if any, is over the last layer's answers. */
export interface NetSpec { inputs: string[]; layers: NetLayer[]; softmax?: boolean }
export const MAX_NEURONS = 8, MAX_LAYERS = 6;

/** The share of a standard normal distribution below x (about 1e-15): a series near 0, a continued fraction far out. */
export function normalShare(x: number): number {
  if (Number.isNaN(x)) return NaN;
  const a = x < 0 ? -x : x, density = exp(-a * a / 2) / 2.5066282746310002;
  let beyond: number;
  if (a < 3) {
    let term = a, sum = a;
    for (let k = 1; k < 60; k++) { term = term * a * a / (2 * k + 1); sum += term; }
    beyond = 0.5 - density * sum;
  } else {
    let f = 0;
    for (let k = 60; k >= 1; k--) f = k / (a + f);
    beyond = density / (a + f);
  }
  return x < 0 ? beyond : 1 - beyond;
}

export function activate(kind: Activation, x: number): number {
  switch (kind) {
    case 'identity': return x;
    case 'step': return x >= 0 ? 1 : 0;
    case 'sigmoid': return x >= 0 ? 1 / (1 + exp(-x)) : 1 - 1 / (1 + exp(x));
    case 'tanh': { const a = x < 0 ? -x : x, t = 1 - 2 / (exp(2 * a) + 1); return x < 0 ? -t : t; }
    case 'relu': return x > 0 ? x : 0;
    case 'gelu': return x * normalShare(x);
  }
}
/** The slope of the curve; at the corner of relu and the jump of step, 0, as the libraries take it. */
export function slopeOf(kind: Activation, x: number): number {
  switch (kind) {
    case 'identity': return 1;
    case 'step': return 0;
    case 'sigmoid': { const s = activate('sigmoid', x); return s * (1 - s); }
    case 'tanh': { const t = activate('tanh', x); return 1 - t * t; }
    case 'relu': return x > 0 ? 1 : 0;
    case 'gelu': return normalShare(x) + x * exp(-x * x / 2) / 2.5066282746310002;
  }
}

/** Scores into shares that add up to 1. The largest score is taken off first, so none overflows. */
export function softmax(scores: readonly number[]): number[] {
  let top = -Infinity;
  for (const s of scores) if (s > top) top = s;
  const parts = scores.map(s => exp(s - top)), sum = parts.reduce((a, b) => a + b, 0);
  return parts.map(p => p / sum);
}
/** −ln of the share given to the true class. */
export const crossEntropy = (share: number) => share === 1 ? 0 : -log(share);
/** The same straight from the scores: it stays finite when the share itself rounds to 0. */
export function scoresLoss(scores: readonly number[], truth: number): number {
  let top = -Infinity;
  for (const s of scores) if (s > top) top = s;
  return top - scores[truth] + log(scores.reduce((sum, s) => sum + exp(s - top), 0));
}
export function meanSquaredError(answers: readonly number[], truths: readonly number[]): number {
  if (!answers.length || answers.length !== truths.length) throw new Error('needs an answer for every truth');
  return answers.reduce((sum, a, i) => sum + (a - truths[i]) * (a - truths[i]), 0) / answers.length;
}

/** What a neuron added up, and what it answered. */
export interface LayerRun { sums: number[]; answers: number[] }
export interface NetRun { layers: LayerRun[]; /** The last layer's answers, after the softmax if there is one. */ output: number[] }
/** `after` may change a layer's answers in place before the next layer takes them: dropout does (train.ts). */
export function forward(net: NetSpec, x: readonly number[], after?: (answers: number[], layer: number) => void): NetRun {
  if (x.length !== net.inputs.length) throw new Error(`the network takes ${net.inputs.length} inputs`);
  const layers: LayerRun[] = [];
  let a = x;
  // Plain loops: a training runs this tens of thousands of times.
  for (const { weights, bias, activation } of net.layers) {
    const sums: number[] = [], answers: number[] = [];
    for (let i = 0; i < weights.length; i++) {
      const row = weights[i]; let sum = 0;
      for (let j = 0; j < row.length; j++) sum += row[j] * a[j];
      sums.push(sum + bias[i]); answers.push(activate(activation, sums[i]));
    }
    after?.(answers, layers.length); a = answers; layers.push({ sums, answers });
  }
  const last = layers.length ? layers[layers.length - 1].answers : [...x];
  return { layers, output: net.softmax ? softmax(last) : last };
}
/** Weights and biases. */
export const parameterCount = (net: NetSpec) => net.layers.reduce((n, l) => n + l.weights.length * l.weights[0].length + l.bias.length, 0);
/** Layers without a curve between them are one layer: its weights and biases. Undefined when a layer does bend. */
export function asOneLayer(net: NetSpec): NetLayer | undefined {
  if (net.layers.some(l => l.activation !== 'identity')) return undefined;
  return net.layers.reduce<NetLayer>((before, l) => ({
    weights: l.weights.map(row => before.weights[0].map((_, k) => row.reduce((sum, w, j) => sum + w * before.weights[j][k], 0))),
    bias: l.bias.map((b, i) => b + l.weights[i].reduce((sum, w, j) => sum + w * before.bias[j], 0)), activation: 'identity',
  }), { weights: net.inputs.map((_, i) => net.inputs.map((_, j) => i === j ? 1 : 0)), bias: net.inputs.map(() => 0), activation: 'identity' });
}
/** The class a network says: of one output, 1 when it is at least a half; of several, the largest. */
export function saysOf(output: readonly number[]): number {
  if (output.length === 1) return output[0] >= 0.5 ? 1 : 0;
  return output.reduce((best, v, i) => v > output[best] ? i : best, 0);
}
/** A class that rounding could change. */
export function saysDoubt(output: readonly number[]): string | undefined {
  const close = output.length === 1 ? Math.abs(output[0] - 0.5) : (([a, b]) => a - b)([...output].sort((a, b) => b - a));
  return close < 1e-9 ? 'two classes are as likely' : undefined;
}
/** A sum on the threshold of a step, which a rounding could move across: an exact 0 made of whole numbers is no doubt. */
export function stepDoubt(net: NetSpec, x: readonly number[]): string | undefined {
  const whole = net.layers.every(l => [...l.weights.flat(), ...l.bias].every(Number.isInteger)) && x.every(Number.isInteger);
  if (whole) return undefined;
  const run = forward(net, x);
  return net.layers.some((l, i) => l.activation === 'step' && run.layers[i].sums.some(z => Math.abs(z) < 1e-9)) ? 'a neuron is right on its threshold' : undefined;
}

export function netProblems(net: NetSpec): string[] {
  const problems: string[] = [];
  if (!net.inputs.length || net.inputs.length > MAX_NEURONS || new Set(net.inputs).size !== net.inputs.length || net.inputs.some(n => !n.trim())) problems.push(`a network takes 1 to ${MAX_NEURONS} inputs with names of their own`);
  if (!net.layers.length || net.layers.length > MAX_LAYERS) return [...problems, `a network has 1 to ${MAX_LAYERS} layers`];
  let width = net.inputs.length;
  net.layers.forEach((l, i) => {
    const at = `layer ${i + 1}`;
    if (!l.weights.length || l.weights.length > MAX_NEURONS) problems.push(`${at}: 1 to ${MAX_NEURONS} neurons`);
    if (l.bias.length !== l.weights.length) problems.push(`${at}: a bias for every neuron`);
    if (l.weights.some(row => row.length !== width)) problems.push(`${at}: every neuron needs ${width} weights`);
    if (![...l.weights.flat(), ...l.bias].every(Number.isFinite)) problems.push(`${at}: weights and biases are numbers`);
    if (!ACTIVATIONS.includes(l.activation)) problems.push(`${at}: unknown activation ${l.activation}`);
    width = l.weights.length;
  });
  if (net.softmax && width < 2) problems.push('a softmax needs two outputs or more');
  return problems;
}

export interface Labelled { x: readonly number[]; label: 0 | 1 }
/**
 * Whether one neuron can tell the two classes apart, for points of two numbers: some line has every 1 strictly on one
 * side and every 0 on the other. The widest such gap lies across two points, one of each class, or square to a side of
 * one class's outline, so those directions are the only ones to try.
 */
export function separable(points: readonly Labelled[]): boolean {
  const ones = points.filter(p => p.label === 1), zeros = points.filter(p => p.label === 0);
  if (!ones.length || !zeros.length) return true;
  const gap = (a: number, b: number) => Math.min(...ones.map(p => a * p.x[0] + b * p.x[1])) - Math.max(...zeros.map(p => a * p.x[0] + b * p.x[1]));
  const ways: [number, number][] = [[1, 0], [0, 1]];
  for (const p of points) for (const q of points) {
    const dx = q.x[0] - p.x[0], dy = q.x[1] - p.x[1];
    if (dx || dy) ways.push([dx, dy], [-dy, dx]);
  }
  return ways.some(([a, b]) => gap(a, b) > 0 || gap(-a, -b) > 0);
}
