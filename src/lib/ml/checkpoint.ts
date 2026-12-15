import { isSeed, mulberry32 } from '@/lib/llm/prng';
import type { NetSpec } from './net';
import { lengthOf, MAX_EPOCHS, meanGradient, meanLoss, noGradient, scaled, updated, type Example, type Gradient } from './train';

/*
 * ENG-DL8 (docs/curriculum/DL6B_PIPELINE_CLINIC_ENGINE.md §2.1): a training whose whole state between two passes is plain
 * data, as a checkpoint file holds it, so that it can be stopped, stored with or without some of its parts, and gone on
 * with. The steps are those of torch.optim.SGD(momentum) with StepLR(half, gamma=0.5). And a batch's gradient in parts.
 */
export interface RunSpec { rate: number; /** The rate halves after every so many passes. */ half: number; momentum: number; batch: number; epochs: number; seed: number }
/** At the end of a pass. `speed`: what the momentum keeps of the gradients so far; `passes`: where the schedule is; `drawn`: how many random numbers the orders have used. */
export interface State { net: NetSpec; speed: Gradient; passes: number; drawn: number }
/** What is in the file besides the weights, which always are. */
export const PARTS = ['optim', 'sched', 'rng'] as const;
export type Kept = Readonly<Record<typeof PARTS[number], boolean>>;

export const runProblems = (s: RunSpec, rows: number): string[] => [
  ...s.rate > 0 && Number.isFinite(s.rate) ? [] : ['the learning rate is above 0'],
  ...Number.isInteger(s.half) && s.half >= 1 ? [] : ['the rate halves after a pass or more'],
  ...s.momentum >= 0 && s.momentum < 1 ? [] : ['a momentum is 0 or more, and below 1'],
  ...Number.isInteger(s.batch) && s.batch >= 1 && s.batch <= rows ? [] : [`a batch has 1…${rows} rows`],
  ...Number.isInteger(s.epochs) && s.epochs >= 1 && s.epochs <= MAX_EPOCHS ? [] : [`1…${MAX_EPOCHS} passes`],
  ...isSeed(s.seed) ? [] : ['a seed must be an integer 0…4294967295']];
/** The rate of the pass after `passes` others. */
export function rateAt({ rate, half }: Pick<RunSpec, 'rate' | 'half'>, passes: number): number { let now = rate; for (let k = half; k <= passes; k += half) now /= 2; return now; }
const combined = (a: Gradient, times: number, b: Gradient): Gradient => ({ weights: a.weights.map((l, k) => l.map((r, i) => r.map((v, j) => times * v + b.weights[k][i][j]))), bias: a.bias.map((l, k) => l.map((v, i) => times * v + b.bias[k][i])) });

export const beginning = (net: NetSpec): State => ({ net, speed: noGradient(net), passes: 0, drawn: 0 });
/** The state one pass later; the one given stays as it is. */
export function afterPass(state: State, rows: readonly Example[], spec: RunSpec): State {
  const next = mulberry32(spec.seed), order = rows.map((_, i) => i), rate = rateAt(spec, state.passes);
  let { net, speed, drawn } = state;
  for (let i = 0; i < drawn; i++) next();
  if (spec.batch < rows.length) for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); drawn++; [order[i], order[j]] = [order[j], order[i]]; }
  for (let from = 0; from < rows.length; from += spec.batch) { speed = combined(speed, spec.momentum, meanGradient(net, order.slice(from, from + spec.batch).map(i => rows[i]), 'entropy')); net = updated(net, speed, rate); }
  return { net, speed, passes: state.passes + 1, drawn };
}
/** What a program has after loading a file without some parts: these are as at the beginning of a training. */
export const forgetting = (s: State, kept: Kept): State => ({ net: s.net, speed: kept.optim ? s.speed : noGradient(s.net), passes: kept.sched ? s.passes : 0, drawn: kept.rng ? s.drawn : 0 });

export interface Resumed {
  /** The validation loss after 0, 1, 2… passes: never stopped, and stopped once. */ whole: number[]; again: number[];
  /** The first pass after which the two losses are not the same number; 0 when all are. */ first: number;
  /** The largest difference of a weight or bias at the end. */ gap: number;
}
const numbers = (net: NetSpec) => net.layers.flatMap(l => [...l.weights.flat(), ...l.bias]);
/** A training without a stop, and the same one stopped after pass `cut` and gone on with from a file. */
export function resumed(net: NetSpec, { learned, held }: { learned: readonly Example[]; held: readonly Example[] }, spec: RunSpec, cut: number, kept: Kept): Resumed {
  const wrong = [...runProblems(spec, learned.length), ...Number.isInteger(cut) && cut >= 1 && cut < spec.epochs ? [] : [`it stops after pass 1…${spec.epochs - 1}`]]; if (wrong.length) throw new Error(wrong.join('; '));
  const loss = (s: State) => meanLoss(s.net, held, 'entropy'), on = (s: State, passes: number, curve: number[]) => { for (let k = 0; k < passes; k++) { s = afterPass(s, learned, spec); curve.push(loss(s)); } return s; };
  const start = beginning(net), whole = [loss(start)], saved = on(start, cut, whole), again = [...whole], a = on(saved, spec.epochs - cut, whole), b = on(forgetting(saved, kept), spec.epochs - cut, again), x = numbers(a.net), y = numbers(b.net);
  return { whole, again, first: Math.max(0, whole.findIndex((v, k) => v !== again[k])), gap: x.reduce((most, v, i) => Math.max(most, Math.abs(v - y[i])), 0) };
}

/** none: the parts' mean gradients are only added up; parts: and divided by how many there are; rows: each counts as much as it has rows. */
export const SHARES = ['none', 'parts', 'rows'] as const;
export type Share = typeof SHARES[number];
/** The gradient of a batch that was too big for the memory, worked out `size` rows at a time and added up. */
export function accumulated(net: NetSpec, batch: readonly Example[], size: number, share: Share): Gradient {
  if (!Number.isInteger(size) || size < 1 || size > batch.length) throw new Error(`a part has 1…${batch.length} rows`);
  const parts: Example[][] = []; for (let from = 0; from < batch.length; from += size) parts.push(batch.slice(from, from + size));
  return parts.reduce((sum, part) => combined(sum, 1, scaled(meanGradient(net, part, 'entropy'), share === 'none' ? 1 : share === 'parts' ? 1 / parts.length : part.length / batch.length)), noGradient(net));
}
/** `times`: how many times as long as the whole batch's gradient; `off`: the length of the difference, in lengths of the whole's. */
export function comparedWith(whole: Gradient, other: Gradient): { times: number; off: number } { const length = lengthOf(whole); return { times: lengthOf(other) / length, off: lengthOf(combined(whole, -1, other)) / length }; }
