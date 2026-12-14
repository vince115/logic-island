import { mulberry32 } from '@/lib/llm/prng';
import { FAR, levelsOf, sample, type Source } from './diffusion';
import { exp, normal } from './strict';

/*
 * GE5 (ENG-GEN3, docs/curriculum/GEN2_GENERATIVE_ENGINES.md §6): flows. Two things a page can show: an invertible
 * change of one number with the exact density it leaves, and the ways from noise to an example on the plane, with how
 * straight they are. Nothing is trained: the first flow's velocity is worked out from the examples (diffusion.ts), the
 * rectified one's from pairs the first flow has made. strict.ts's rule.
 */
/** One invertible layer on a number: stretch and move, or another slope on each side of a place. Every slope is above 0. */
export type Layer = { scale: number; shift: number; bend?: undefined } | { bend: number; below: number; above: number };
const slopeAt = (l: Layer, v: number) => l.bend === undefined ? l.scale : v < l.bend ? l.below : l.above;
const forth = (l: Layer, v: number) => l.bend === undefined ? l.scale * v + l.shift : l.bend + (v - l.bend) * slopeAt(l, v);
/** A bend keeps its own place and the order, so the side is the same before and after. */
const back = (l: Layer, v: number) => l.bend === undefined ? (v - l.shift) / l.scale : l.bend + (v - l.bend) / slopeAt(l, v);
/** Where the layers take z, and how much they stretch there: the slopes multiplied. */
export function warp(layers: readonly Layer[], z: number) { let value = z, slope = 1; for (const l of layers) { slope *= slopeAt(l, value); value = forth(l, value); } return { value, slope }; }
export const unwarp = (layers: readonly Layer[], x: number) => [...layers].reverse().reduce((v, l) => back(l, v), x);
const ROOT_TWO_PI = 2.5066282746310002;
export const bell = (z: number) => exp(-z * z / 2) / ROOT_TWO_PI;
/** The exact density of x when z is standard normal: the bell at the z behind it, over the slope there. */
export function warpedDensity(layers: readonly Layer[], x: number) { const z = unwarp(layers, x); return bell(z) / warp(layers, z).slope; }

/** ddpm, ddim: diffusion on the linear schedule, with and without new noise; flow: flow matching; rectified: the flow learnt again from the pairs the first one made. */
export const WAYS = ['ddpm', 'ddim', 'flow', 'rectified'] as const;
export type Way = typeof WAYS[number];
export interface Pair { noise: number[]; end: number[] }
/** The first flow's pairs: this many starts, taken to the end in so many steps. WIDTH: how near a pair must be to count. */
export const PAIRS = 400, PAIR_STEPS = 20, PAIR_SEED = 1000, WIDTH = 0.1;
export function pairsOf(source: Source, count = PAIRS, seed = PAIR_SEED): Pair[] {
  const schedule = { name: 'straight', levels: 100 } as const, levels = levelsOf(schedule);
  return Array.from({ length: count }, (_, k) => { const stops = sample(source, { schedule, steps: PAIR_STEPS, stir: 0, seed: seed + k }, levels); return { noise: stops[0].values, end: stops[stops.length - 1].values }; });
}
/** A noise and an example that have nothing to do with each other: what flow matching is first trained on. */
export const randomPairs = (source: Source, count: number, seed = PAIR_SEED): Pair[] => { const next = mulberry32(seed); return Array.from({ length: count }, () => { const end = source.examples[Math.min(source.examples.length - 1, Math.floor(next() * source.examples.length))].values; return { noise: end.map(() => normal(next)), end }; }); };
/** The velocity at x and time t (1 noise, 0 clean): the mean of noise − end over the pairs whose straight line passes near x at t. */
export function pairVelocity(pairs: readonly Pair[], x: readonly number[], t: number, width = WIDTH): number[] {
  const scores = new Float64Array(pairs.length), sums = x.map(() => 0); let top = -Infinity, all = 0;
  for (let k = 0; k < pairs.length; k++) {
    const { noise, end } = pairs[k]; let sum = 0;
    for (let i = 0; i < x.length; i++) { const d = x[i] - (1 - t) * end[i] - t * noise[i]; sum += d * d; }
    scores[k] = -sum / (2 * width * width); if (scores[k] > top) top = scores[k];
  }
  for (let k = 0; k < pairs.length; k++) {
    if (scores[k] < top - FAR) continue;
    const part = exp(scores[k] - top), { noise, end } = pairs[k]; all += part;
    for (let i = 0; i < x.length; i++) sums[i] += part * (noise[i] - end[i]);
  }
  return sums.map(s => s / all);
}
/** Every place on the way from the noise of a seed to the end, in so many steps. All ways start from the same noise. */
export function pathOf(source: Source, pairs: readonly Pair[], way: Way, steps: number, seed: number): number[][] {
  if (way !== 'rectified') return sample(source, { schedule: { name: way === 'flow' ? 'straight' : 'linear', levels: 100 }, steps, stir: way === 'ddpm' ? 1 : 0, seed }).map(s => s.values);
  const next = mulberry32(seed), path = [source.examples[0].values.map(() => normal(next))];
  for (let i = 0; i < steps; i++) { const x = path[i], v = pairVelocity(pairs, x, 1 - i / steps); path.push(x.map((c, d) => c - v[d] / steps)); }
  return path;
}
const apart = (a: readonly number[], b: readonly number[]) => Math.sqrt(a.reduce((sum, v, i) => sum + (v - b[i]) * (v - b[i]), 0));
/** How long a way is, and how far apart its two ends are. */
export const lengthOf = (path: readonly number[][]) => ({ walked: path.reduce((sum, p, i) => i ? sum + apart(p, path[i - 1]) : 0, 0), apart: apart(path[0], path[path.length - 1]) });
/** Over many ways: everything walked over everything that had to be walked. 1 is straight. Adding up first keeps one short way from deciding it. */
export function detour(paths: readonly number[][][]) { const all = paths.map(lengthOf); return all.reduce((s, l) => s + l.walked, 0) / all.reduce((s, l) => s + l.apart, 0); }
/** How many pairs of lines, each from a noise to its end, cross on the plane. */
export function crossings(pairs: readonly Pair[]): number {
  const side = (a: readonly number[], b: readonly number[], c: readonly number[]) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  let count = 0;
  for (let i = 0; i < pairs.length; i++) for (let j = 0; j < i; j++) { const { noise: a, end: b } = pairs[i], { noise: c, end: d } = pairs[j]; if (side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0) count++; }
  return count;
}
