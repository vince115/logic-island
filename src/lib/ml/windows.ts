import { isSeed } from '@/lib/llm/prng';
import { splitRows } from './prep';

/*
 * ENG-DL7 (docs/curriculum/DL6A_TRANSFER_WINDOWS_ENGINE.md §2.2): a series cut into examples, so many numbers in and the
 * next ones to guess, and the examples split for validation. All is counted in whole places, from 0.
 *
 * Two things are kept apart. A validation answer that a training example has shown is a leak: the model has seen what it
 * is asked. A validation input out of the training days is not: when the model is used, the past is known.
 */
export interface WindowSpec { /** How many numbers go in. */ size: number; /** How many after them are the answer. */ ahead: number; /** How far the next window starts. */ stride: number }
export interface Window { /** The first place of the input. */ from: number; /** The first place of the answer. */ answer: number }
/** `share`: of the windows (random) or of the places (time) for validation. `gap`: places after the cut whose answers are used by neither side. */
export type SplitSpec = { way: 'random'; share: number; seed: number } | { way: 'time'; share: number; gap: number };
export type WindowPart = 'train' | 'held' | 'unused';
export interface WindowSplit {
  parts: WindowPart[]; /** For every place, whether a training window has it, in its input or its answer. */ seen: boolean[]; train: number; held: number; unused: number;
  /** Validation windows with an answer that some training window has, in its input or its answer. */
  leaked: number;
  /** Validation windows with an input that some training window has. No fault. */
  past: number;
  /** Split by time: the first place that is no longer for training. */
  cut?: number;
  /** For every window, whether its answer leaks, and whether its input reaches into the training numbers. */
  leaks: boolean[]; reaches: boolean[];
}
export const MIN_SERIES = 12, MAX_SERIES = 60;

const whole = (n: number, least: number) => Number.isInteger(n) && n >= least;
export const windowProblems = (length: number, { size, ahead, stride }: WindowSpec): string[] => !whole(length, 1) || length > MAX_SERIES ? [`a series has at most ${MAX_SERIES} numbers`]
  : ![size, ahead, stride].every(n => whole(n, 1)) ? ['a window, its answer and the step are whole numbers from 1'] : size + ahead > length ? ['no window fits in the series'] : [];
export const cutWindows = (length: number, { size, ahead, stride }: WindowSpec): Window[] => Array.from({ length: Math.floor((length - size - ahead) / stride) + 1 }, (_, i) => ({ from: i * stride, answer: i * stride + size }));

export function splitWindows(length: number, spec: WindowSpec, split: SplitSpec): WindowSplit {
  const all = cutWindows(length, spec), { size, ahead } = spec, cut = split.way === 'time' ? length - Math.round(length * split.share) : undefined;
  let parts: WindowPart[];
  if (split.way === 'time') parts = all.map(w => w.answer + ahead <= cut! ? 'train' : w.answer >= cut! + split.gap ? 'held' : 'unused');
  else { const held = new Set(splitRows(all.map((_, i) => i), { test: split.share, seed: split.seed }).test); parts = all.map((_, i) => held.has(i) ? 'held' : 'train'); }
  const seen = Array.from({ length }, () => false);
  all.forEach((w, i) => { if (parts[i] === 'train') seen.fill(true, w.from, w.answer + ahead); });
  const some = (from: number, count: number) => seen.slice(from, from + count).includes(true), count = (part: WindowPart) => parts.filter(p => p === part).length;
  const leaks = all.map((w, i) => parts[i] === 'held' && some(w.answer, ahead)), reaches = all.map((w, i) => parts[i] === 'held' && some(w.from, size));
  return { parts, seen, train: count('train'), held: count('held'), unused: count('unused'), leaked: leaks.filter(Boolean).length, past: reaches.filter(Boolean).length, leaks, reaches, ...cut === undefined ? {} : { cut } };
}
export function splitProblems(length: number, spec: WindowSpec, split: SplitSpec): string[] {
  const problems = windowProblems(length, spec); if (problems.length) return problems;
  if (!(split.share > 0 && split.share < 1)) return ['a share between 0 and 1 is for validation'];
  if (split.way === 'time' ? !whole(split.gap, 0) : !isSeed(split.seed)) return [split.way === 'time' ? 'a gap is a whole number from 0' : 'a seed must be an integer 0…4294967295'];
  const { train, held } = splitWindows(length, spec, split); return train && held ? [] : ['a split leaves windows on both sides'];
}
