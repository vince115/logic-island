import { isSeed, mulberry32 } from '@/lib/llm/prng';
import { log } from './strict';

/*
 * ENG-DL10 (docs/curriculum/DL6C_INTERPRET_SERVING_ENGINE.md §2.2): one worker that answers requests in batches. Its two
 * costs are numbers the lesson sets, not measured ones. Pure arithmetic over a list of times, with nothing of a network in
 * it: a lesson on serving can use it as it is. Times are in milliseconds.
 */
export interface Costs { /** What a batch takes whatever its size. */ fixed: number; /** And for each one in it. */ each: number }
export interface Rules extends Costs { /** A batch has so many at most. */ most: number; /** The first in line waits at most so long for others. */ wait: number }
export interface Batch { start: number; end: number; /** The first in it, from 0. */ first: number; size: number }
export interface Served { batches: Batch[]; /** From arriving to the answer, in order of arriving. */ late: number[] }
export const MAX_REQUESTS = 1000;
const whole = (v: number, low: number, high: number) => Number.isInteger(v) && v >= low && v <= high;
export const ruleProblems = ({ fixed, each, most, wait }: Rules): string[] => [...[fixed, each, wait].every(v => v >= 0 && Number.isFinite(v)) && fixed + each > 0 ? [] : ['times are 0 or more, and an answer takes some'], ...whole(most, 1, 64) ? [] : ['a batch has 1…64 at most']];

/** Each comes by itself, whatever the others do: the gaps are exponential, `every` ms on average. */
export function arrivals(every: number, count: number, seed: number): number[] {
  if (!(every > 0) || !Number.isFinite(every) || !whole(count, 1, MAX_REQUESTS) || !isSeed(seed)) throw new Error(`1…${MAX_REQUESTS} requests, some time apart, and a seed`);
  const next = mulberry32(seed); let now = 0;
  return Array.from({ length: count }, () => now -= log(1 - next()) * every);
}
/**
 * The worker takes a batch when it is free and someone is there, and then as soon as the batch is full or its first has
 * waited long enough. Whoever has come by then is in it, up to `most`.
 */
export function serve(at: readonly number[], rules: Rules): Served {
  const problems = [...ruleProblems(rules), ...at.length && at.every((t, i) => Number.isFinite(t) && (!i || t >= at[i - 1])) ? [] : ['needs times in order']]; if (problems.length) throw new Error(problems.join('; '));
  const { fixed, each, most, wait } = rules, batches: Batch[] = [], late: number[] = []; let free = 0;
  for (let first = 0; first < at.length;) {
    const full = first + most <= at.length ? at[first + most - 1] : Infinity, start = Math.max(free, at[first], Math.min(full, at[first] + wait));
    let size = 1; while (size < most && first + size < at.length && at[first + size] <= start) size++;
    const end = start + fixed + each * size; for (let i = first; i < first + size; i++) late.push(end - at[i]);
    batches.push({ start, end, first, size }); free = end; first += size;
  }
  return { batches, late };
}
/** The smallest value that at least `share` of them do not go over. */
export function percentile(values: readonly number[], share: number): number {
  if (!values.length || !(share > 0 && share <= 1)) throw new Error('needs values, and a share above 0');
  return [...values].sort((a, b) => a - b)[Math.max(1, Math.ceil(share * values.length - 1e-9)) - 1];
}
export interface Measures { p50: number; p95: number; /** Answers a second, from the first arriving to the last answer. */ second: number; /** How many a batch has on average. */ size: number }
export function measures(at: readonly number[], { batches, late }: Served): Measures {
  return { p50: percentile(late, 0.5), p95: percentile(late, 0.95), second: at.length / (batches[batches.length - 1].end - at[0]) * 1000, size: at.length / batches.length };
}
/** The most answers a second there can be, every batch full. */
export const capacity = ({ fixed, each, most }: Rules) => most / (fixed + each * most) * 1000;
/** The share of that the arrivals need. At 1 or more the line grows for as long as they keep coming, and p50 and p95 only say how many were counted. */
export const load = (every: number, rules: Rules) => 1000 / every / capacity(rules);
