import { mulberry32 } from '@/lib/llm/prng';
import { exp, log, normal } from './strict';

/*
 * GE3 (ENG-GEN2, docs/curriculum/GEN2_GENERATIVE_ENGINES.md): diffusion on examples a page can show: points of a plane or
 * small pictures. Nothing is trained. The examples are taken as narrow normal clouds, so the best guess of the clean
 * example behind a noisy one, which a real model learns from data, is a weighted mean and is worked out on the spot.
 *
 * A noisy example is x = signal × clean + noise × draw. A schedule gives signal and noise for every level 0…levels;
 * level 0 is clean. Everything is written with these two numbers, so one step serves every kind: `stir` 0 is DDIM (and,
 * on the straight schedule, an Euler step of flow matching), 1 is DDPM. strict.ts's rule.
 */
export const SCHEDULES = ['linear', 'cosine', 'straight'] as const;
/** linear: the share of noise added per level grows evenly (DDPM's); cosine: the clean part fades more slowly; straight: signal + noise = 1 (flow matching). */
export type ScheduleName = typeof SCHEDULES[number];
export interface Schedule { name: ScheduleName; levels: number }
export interface Level { signal: number; noise: number }
/** sin(x) for 0 ≤ x ≤ π/2, by its Taylor series. */
const sine = (x: number) => { let term = x, sum = x; for (let k = 1; k < 14; k++) { term = -term * x * x / ((2 * k) * (2 * k + 1)); sum += term; } return sum; };
const HALF_PI = 1.5707963267948966, TWO_PI = 6.283185307179586;
export function levelsOf({ name, levels }: Schedule): Level[] {
  if (name === 'straight') return Array.from({ length: levels + 1 }, (_, i) => ({ signal: 1 - i / levels, noise: i / levels }));
  // cosine: signal² = cos²(…) with the usual small offset 0.008; the very last level keeps a trace, so that the clean part can still be told.
  if (name === 'cosine') {
    const at = (i: number) => { const c = sine(HALF_PI - (i / levels + 0.008) / 1.008 * HALF_PI); return c * c; }, first = at(0);
    return Array.from({ length: levels + 1 }, (_, i) => { const kept = Math.max(1e-4, at(i) / first); return { signal: Math.sqrt(kept), noise: Math.sqrt(1 - kept) }; });
  }
  // linear: DDPM's 1e-4…0.02 over 1000 levels, scaled so that any number of levels ends about as noisy.
  const out: Level[] = [{ signal: 1, noise: 0 }]; let kept = 1;
  for (let i = 1; i <= levels; i++) { kept *= 1 - Math.min(0.999, 1000 / levels * (1e-4 + (0.02 - 1e-4) * (levels > 1 ? (i - 1) / (levels - 1) : 1))); out.push({ signal: Math.sqrt(kept), noise: Math.sqrt(1 - kept) }); }
  return out;
}

/**
 * The examples, each a cloud as wide as `spread`. `kind` counts from 0: what a prompt or a class asks for. `prior`: ln of how
 * much more often an example is drawn than one without (ENG-GEN5: what part of a clip is already known says so); none: 0.
 */
export interface Source { examples: { values: number[]; kind?: number; prior?: number }[]; spread: number }
/** `shares`: how likely each example is to be the one behind it. `clean` and `noise` say the same thing: x = signal × clean + noise level × noise. */
export interface Guess { clean: number[]; noise: number[]; shares: number[] }
/** An example whose part is below e^-FAR of the largest adds nothing to a sum of doubles (2^-53 is e^-37), so it is left out. */
export const FAR = 60;
/** The best guess at a level. With `kind`, only the examples of that kind count. Plain loops: a page takes thousands of these at once. */
export function guess({ examples, spread }: Source, x: readonly number[], { signal, noise }: Level, kind?: number): Guess {
  const wide = signal * signal * spread * spread + noise * noise;
  if (!(wide > 0)) throw new Error('needs some noise or a spread');
  const shares: number[] = []; let top = -Infinity, all = 0;
  for (const e of examples) {
    let score = -Infinity;
    if (kind === undefined || e.kind === kind) { let sum = 0; for (let i = 0; i < e.values.length; i++) { const d = x[i] - signal * e.values[i]; sum += d * d; } score = -sum / (2 * wide) + (e.prior ?? 0); }
    if (score > top) top = score;
    shares.push(score);
  }
  for (let k = 0; k < shares.length; k++) { const part = shares[k] < top - FAR ? 0 : exp(shares[k] - top); shares[k] = part; all += part; }
  for (let k = 0; k < shares.length; k++) shares[k] /= all;
  const pull = signal * spread * spread / wide;
  const clean = x.map((v, i) => examples.reduce((sum, e, k) => shares[k] ? sum + shares[k] * (e.values[i] + pull * (v - signal * e.values[i])) : sum, 0));
  return { clean, noise: noise ? x.map((v, i) => (v - signal * clean[i]) / noise) : x.map(() => 0), shares };
}
/** What steers a guess: asked for a kind, away from another or from no kind at all, `scale` times as far (1: just the kind). */
export interface Steer { kind: number; scale: number; against?: number }
export function steered(source: Source, x: readonly number[], level: Level, steer?: Steer): Guess {
  if (!steer) return guess(source, x, level);
  const to = guess(source, x, level, steer.kind); if (steer.scale === 1 || !level.noise) return to;
  const from = guess(source, x, level, steer.against), noise = to.noise.map((v, i) => from.noise[i] + steer.scale * (v - from.noise[i]));
  return { noise, shares: to.shares, clean: level.signal ? x.map((v, i) => (v - level.noise * noise[i]) / level.signal) : to.clean.map((v, i) => from.clean[i] + steer.scale * (v - from.clean[i])) };
}
export const noised = (clean: readonly number[], { signal, noise }: Level, draw: readonly number[]) => clean.map((v, i) => signal * v + noise * draw[i]);
/** From one level to a lower one. `stir`: how much of the noise is drawn anew: 0 none (DDIM), 1 as much as DDPM. */
export function stepDown(g: Guess, from: Level, to: Level, stir: number, draw: readonly number[]): number[] {
  const ratio = from.signal ? from.signal / to.signal : 0;
  const fresh = stir && to.noise ? stir * to.noise / from.noise * Math.sqrt(Math.max(0, 1 - ratio * ratio)) : 0, kept = Math.sqrt(Math.max(0, to.noise * to.noise - fresh * fresh));
  return g.clean.map((c, i) => to.signal * c + kept * g.noise[i] + (fresh ? fresh * draw[i] : 0));
}

export interface SampleSpec {
  schedule: Schedule; /** How many of the levels are visited, evenly. */ steps: number; stir: number; seed: number; steer?: Steer;
  /** Start from this example, noised up to a level, instead of pure noise. */ start?: { values: number[]; level: number };
  /** These values are given: at every level they are put back, noised as much as the rest. */ given?: { values: number[]; mask: boolean[] };
}
/** The levels visited, from the highest down to 0. */
export function visits(steps: number, top: number): number[] { return Array.from({ length: steps + 1 }, (_, i) => Math.round(top * (steps - i) / steps)); }
/** One stop: the noisy example at a level, and the guess made there (none at the end). */
export interface Stop { level: number; values: number[]; guess?: Guess }
export function sample(source: Source, spec: SampleSpec, levels: readonly Level[] = levelsOf(spec.schedule)): Stop[] {
  const next = mulberry32(spec.seed), size = source.examples[0].values.length, draw = () => Array.from({ length: size }, () => normal(next));
  const path = visits(spec.steps, spec.start?.level ?? spec.schedule.levels), first = levels[path[0]];
  const keep = (x: number[], at: Level) => { if (!spec.given) return x; const { values, mask } = spec.given, put = noised(values, at, draw()); return x.map((v, i) => mask[i] ? put[i] : v); };
  let x = keep(spec.start ? noised(spec.start.values, first, draw()) : draw().map(v => v * first.noise), first); const stops: Stop[] = [];
  for (let i = 0; i < path.length - 1; i++) {
    const at = levels[path[i]], to = levels[path[i + 1]], g = steered(source, x, at, spec.steer);
    stops.push({ level: path[i], values: x, guess: g });
    x = keep(stepDown(g, at, to, spec.stir, spec.stir && to.noise ? draw() : []), to);
  }
  return [...stops, { level: path[path.length - 1], values: x }];
}
/** ln of the chance density at x on a level: for checking the guess against a slope. */
export function density({ examples, spread }: Source, x: readonly number[], { signal, noise }: Level): number {
  const wide = signal * signal * spread * spread + noise * noise, scores = examples.map(e => -e.values.reduce((sum, v, i) => sum + (x[i] - signal * v) * (x[i] - signal * v), 0) / (2 * wide) + (e.prior ?? 0));
  let top = -Infinity; for (const s of scores) if (s > top) top = s;
  const sum = scores.reduce((all, s) => all + exp(s - top), 0), gauss = x.length / 2 * log(TWO_PI * wide);
  if (!examples.some(e => e.prior !== undefined)) return top + log(sum / examples.length) - gauss;
  // With priors, each example is drawn in proportion to e^prior.
  let most = -Infinity; for (const e of examples) if ((e.prior ?? 0) > most) most = e.prior ?? 0;
  return top + log(sum) - most - log(examples.reduce((all, e) => all + exp((e.prior ?? 0) - most), 0)) - gauss;
}
