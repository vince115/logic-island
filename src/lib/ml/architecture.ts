import { mulberry32 } from '@/lib/llm/prng';
import { outputSide, type Slide } from './conv';
import { activate } from './net';

/*
 * ENG-DL5 (docs/curriculum/DL5A_CONVOLUTION_ENGINE.md §2.2): the shapes and parameters of a network for pictures, worked out
 * from its layers, and a small demonstration of what a shortcut does to the gradient. tests/python-deep.test.ts builds the
 * same networks in torch.nn.
 */
export interface Shape { channels: number; side: number }
/** The norm after a convolution takes the place of its bias, and learns two numbers for every channel. */
export type LayerSpec =
  | { kind: 'conv'; name: string; out: number; slide: Slide; norm?: boolean }
  | { kind: 'pool'; name: string; slide: Slide }
  /** Every channel's mean: a picture of any side becomes one number a channel. */
  | { kind: 'global-pool'; name: string }
  /** Fully connected: every number of every channel to every output. */
  | { kind: 'dense'; name: string; out: number }
  /** Two 3 × 3 convolutions with a shortcut around them; where the shape changes, the shortcut is a 1 × 1 convolution. */
  | { kind: 'residual'; name: string; out: number; stride: 1 | 2 };
export interface ArchitectureSpec { label: string; input: Shape; layers: LayerSpec[] }
export interface LayerRun { name: string; kind: LayerSpec['kind']; from: Shape; to: Shape; parameters: number }
export const MAX_LAYERS = 24;

export const convParameters = (size: number, from: number, to: number, norm = false) => size * size * from * to + (norm ? 2 * to : to);
export const denseParameters = (from: number, to: number) => (from + 1) * to;
const BLOCK: Slide = { size: 3, stride: 1, padding: 1 };

export function layerRuns({ input, layers }: ArchitectureSpec): LayerRun[] {
  let from = input;
  return layers.map(l => {
    const run = ((): Omit<LayerRun, 'name' | 'kind' | 'from'> => {
      switch (l.kind) {
        case 'conv': return { to: { channels: l.out, side: outputSide(from.side, l.slide) }, parameters: convParameters(l.slide.size, from.channels, l.out, l.norm) };
        case 'pool': return { to: { channels: from.channels, side: outputSide(from.side, l.slide) }, parameters: 0 };
        case 'global-pool': return { to: { channels: from.channels, side: 1 }, parameters: 0 };
        case 'dense': return { to: { channels: l.out, side: 1 }, parameters: denseParameters(from.channels * from.side * from.side, l.out) };
        case 'residual': return { to: { channels: l.out, side: outputSide(from.side, { ...BLOCK, stride: l.stride }) }, parameters: convParameters(3, from.channels, l.out, true) + convParameters(3, l.out, l.out, true) + (reshapes(from, l) ? convParameters(1, from.channels, l.out, true) : 0) };
      }
    })(), whole = { name: l.name, kind: l.kind, from, ...run };
    from = run.to;
    return whole;
  });
}
export const reshapes = (from: Shape, l: { out: number; stride: number }) => l.stride !== 1 || l.out !== from.channels;
export const totalParameters = (a: ArchitectureSpec) => layerRuns(a).reduce((s, r) => s + r.parameters, 0);

const whole = (v: number, low = 1) => Number.isInteger(v) && v >= low;
export function architectureProblems(a: ArchitectureSpec): string[] {
  const problems = [...a.label.trim() ? [] : ['needs a name'], ...whole(a.input.channels) && whole(a.input.side) ? [] : ['the input has channels and a side'],
    ...a.layers.length && a.layers.length <= MAX_LAYERS ? [] : [`1…${MAX_LAYERS} layers`], ...new Set(a.layers.map(l => l.name)).size === a.layers.length && a.layers.every(l => l.name.trim()) ? [] : ['every layer has a name of its own'],
    ...a.layers.flatMap(l => 'out' in l && !whole(l.out) ? [`${l.name}: its output is 1 or more`] : []),
    ...a.layers.flatMap(l => 'slide' in l && !(whole(l.slide.size) && whole(l.slide.stride) && whole(l.slide.padding, 0)) ? [`${l.name}: a size and a stride of 1 or more, a padding of 0 or more`] : []),
    ...a.layers.some((l, i) => l.kind !== 'dense' && a.layers.slice(0, i).some(b => b.kind === 'dense')) ? ['after a fully connected layer there is no picture left'] : []];
  return problems.length ? problems : layerRuns(a).filter(r => r.to.side < 1).map(r => `${r.name}: does not fit what is left`);
}

// ---- what a shortcut does to the gradient ---------------------------------------------------------------------------
/** A demonstration, not a ResNet: `depth` layers of `width` tanh neurons without a bias, the weights drawn by a seed. With a shortcut a layer answers x + tanh(Wx), without one tanh(Wx). */
export interface DeepStack { depth: number; width: number; /** Every weight is within ± this. */ spread: number; seed: number }
export const MAX_DEPTH = 30, MAX_WIDTH = 8;
export const stackedProblems = ({ depth, width, spread }: DeepStack): string[] => [
  ...whole(depth, 2) && depth <= MAX_DEPTH ? [] : [`2…${MAX_DEPTH} layers`], ...whole(width) && width <= MAX_WIDTH ? [] : [`1…${MAX_WIDTH} neurons`], ...spread > 0 && spread <= 2 ? [] : ['the weights are within ± 0…2']];
export interface DrawnStack { weights: number[][][]; input: number[] }
/** The same weights with and without a shortcut: only the shortcut differs. */
export function drawStack({ depth, width, spread, seed }: DeepStack): DrawnStack {
  const next = mulberry32(seed), draw = () => (2 * next() - 1) * spread;
  const input = Array.from({ length: width }, () => 2 * next() - 1);
  return { input, weights: Array.from({ length: depth }, () => Array.from({ length: width }, () => Array.from({ length: width }, draw))) };
}
/**
 * tanh that keeps its digits near 0, where the numbers of a deep stack end up: net.ts takes 1 from a number close to 1
 * there, and at 1e-8 only half the digits are left. Here e^2x − 1 is added up by itself, and tanh x = (e^2x − 1) / (e^2x + 1).
 */
export function closeTanh(x: number): number {
  if (Math.abs(x) >= 0.5) return activate('tanh', x);
  let term = 2 * x, sum = term;
  for (let i = 2; i <= 20; i++) { term = term * 2 * x / i; sum += term; }
  return sum / (sum + 2);
}
/** The length of the gradient of every layer's weights, first layer first, when the loss is the sum of the last layer's answers. */
export function gradientSizes({ weights, input }: DrawnStack, shortcut: boolean): number[] {
  const answers = [input], sums: number[][] = [];
  for (const w of weights) {
    const x = answers[answers.length - 1], z = w.map(row => row.reduce((s, v, j) => s + v * x[j], 0));
    sums.push(z); answers.push(z.map((v, i) => closeTanh(v) + (shortcut ? x[i] : 0)));
  }
  const sizes: number[] = [];
  let signal = input.map(() => 1);
  for (let l = weights.length - 1; l >= 0; l--) {
    const bent = signal.map((s, i) => { const t = closeTanh(sums[l][i]); return s * (1 - t * t); }), x = answers[l];
    sizes[l] = Math.sqrt(bent.reduce((s, b) => s + x.reduce((t, v) => t + b * v * (b * v), 0), 0));
    signal = x.map((_, j) => bent.reduce((s, b, i) => s + b * weights[l][i][j], 0) + (shortcut ? signal[j] : 0));
  }
  return sizes;
}
