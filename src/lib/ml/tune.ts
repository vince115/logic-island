import { isSeed, mulberry32 } from '@/lib/llm/prng';
import type { ClassificationSpec, ClassifierModel, Distance } from './classification';
import { betterBy, classAtOf, cvDoubt, cvProblems, foldsOf, learningRows, scoreFold, summary, tryFolds, untrainable, type CvMetric, type CvModel, type Fold, type FoldSpec, type Scores } from './cv';
import type { MlDataset } from './data';
import { exp, log } from './strict';

/*
 * ENG-ML8d (ME6, docs/curriculum/ML8D_TUNING.md): choosing the settings a model is given before it trains. Every candidate
 * is scored on the same folds; the search never sees the test part. scikit-learn's GridSearchCV, with our folds; the random
 * candidates are our own seeded draws. Trying more never lowers the best score, which is why that score flatters.
 */
export const SETTINGS = ['k', 'distance', 'c', 'gamma', 'degree', 'alpha'] as const;
export type Setting = typeof SETTINGS[number];
export type Value = number | Distance;
/** One setting and where to look for it: the values a grid pairs up, and the range a random search draws from. */
export interface Axis { setting: Setting; values: Value[]; range?: { lo: number; hi: number; scale: 'linear' | 'log' } }
export interface Space { model: CvModel; axes: Axis[] }
export const MAX_CANDIDATES = 60;

/** The model with a setting changed; undefined when it has no such setting. */
export function withSetting(m: CvModel, setting: Setting, value: Value): CvModel | undefined {
  if (m.type === 'regression') {
    if (setting === 'degree') return { ...m, spec: { ...m.spec, degree: value as number } };
    return setting === 'alpha' && m.spec.model.kind !== 'ols' ? { ...m, spec: { ...m.spec, model: { ...m.spec.model, alpha: value as number } } } : undefined;
  }
  const own = m.spec.model, as = (model: ClassifierModel): CvModel => ({ type: 'classification', spec: { ...m.spec, model } as ClassificationSpec });
  if (setting === 'k' && own.kind === 'knn') return as({ ...own, k: value as number });
  if (setting === 'distance' && own.kind === 'knn') return as({ ...own, metric: value as Distance });
  if (setting === 'c' && own.kind !== 'knn') return as({ ...own, c: value as number });
  if (setting === 'gamma' && own.kind === 'svm' && own.kernel.type === 'rbf') return as({ ...own, kernel: { ...own.kernel, gamma: value as number } });
  return undefined;
}
export const modelWith = (s: Space, values: readonly Value[]): CvModel => s.axes.reduce<CvModel>((m, a, i) => {
  const next = withSetting(m, a.setting, values[i]);
  if (!next) throw new Error(`the model has no setting ${a.setting}`);
  return next;
}, s.model);

/** Every pairing of the axes' values, the last axis changing fastest (as scikit-learn's ParameterGrid with the names in this order). */
export const gridOf = (s: Space): Value[][] => s.axes.reduce<Value[][]>((rows, a) => rows.flatMap(r => a.values.map(v => [...r, v])), [[]]);
/** The settings that are counted in whole numbers. */
export const isWhole = (setting: Setting) => setting === 'k' || setting === 'degree';
/** `n` candidates, each setting drawn for itself: from the range (evenly, or evenly in its powers of ten), else from the values. To three digits, as the page shows them. */
export function randomOf(s: Space, n: number, seed: number): Value[][] {
  const u = mulberry32(seed);
  return Array.from({ length: n }, () => s.axes.map((a): Value => {
    const v = u();
    if (!a.range) return a.values[Math.floor(v * a.values.length)];
    const { lo, hi, scale } = a.range;
    if (isWhole(a.setting)) return lo + Math.floor(v * (hi - lo + 1));
    return Math.min(hi, Math.max(lo, Number((scale === 'log' ? exp(log(lo) + v * (log(hi) - log(lo))) : lo + v * (hi - lo)).toPrecision(3))));
  }));
}

export interface Trial { values: Value[]; scores: Scores }
/** Every candidate on the same folds, in the order given. One that a fold cannot train (k-NN with more neighbours than rows) has no score there, so no mean. */
export function search(d: MlDataset, s: Space, candidates: readonly Value[][], folds: readonly Fold[], metric: CvMetric): Trial[] {
  const rows = folds.length ? [...folds[0].train, ...folds[0].test] : [];
  return candidates.map(values => ({ values, scores: summary(tryFolds(d, modelWith(s, values), folds, rows, metric).folds) }));
}
/** The trial with the best mean; the first of equals, as scikit-learn. A trial with a fold that has no score cannot win. */
export function bestOf(trials: readonly Trial[], metric: CvMetric): number | undefined {
  let best: number | undefined;
  trials.forEach((t, i) => { if (t.scores.mean !== undefined && (best === undefined || betterBy(metric, t.scores.mean, trials[best].scores.mean!) > 0)) best = i; });
  return best;
}
/** After each trial, the best mean so far. */
export const bestSoFar = (trials: readonly Trial[], metric: CvMetric): (number | undefined)[] => trials.map((_, i) => { const own = trials.slice(0, i + 1), b = bestOf(own, metric); return b === undefined ? undefined : own[b].scores.mean; });

/** How many models a search trains: every candidate on every fold, and the chosen one again on all the rows. */
export const fitsOf = (candidates: number, folds: number) => candidates * folds + 1;
/** The same for a search inside every outer fold. */
export const nestedFits = (candidates: number, outer: number, inner: number) => outer * fitsOf(candidates, inner);

export interface Nested { picks: { values: Value[]; /** The inner folds' mean of the pick. */ inner: number; /** Its score on the outer fold's rows. */ score?: number }[]; scores: Scores }
/**
 * Nested cross-validation: each outer fold is scored by a model whose settings were searched for on that fold's training
 * rows alone, in inner folds of their own. It scores the searching, not one setting.
 */
export function nested(d: MlDataset, s: Space, candidates: readonly Value[][], outer: readonly Fold[], inner: FoldSpec, metric: CvMetric): Nested {
  const classAt = classAtOf(d, s.model), picks = outer.map(f => {
    const trials = search(d, s, candidates, foldsOf(f.train, inner, classAt), metric), b = bestOf(trials, metric);
    if (b === undefined) throw new Error('no candidate has a score on every inner fold');
    return { values: trials[b].values, inner: trials[b].scores.mean!, score: scoreFold(d, modelWith(s, trials[b].values), f, metric) };
  });
  return { picks, scores: summary(picks.map(p => p.score)) };
}

/** Everything wrong with searching here (empty when every candidate can be trained on every fold). */
export function tuneProblems(d: MlDataset, s: Space, candidates: readonly Value[][], folds: FoldSpec, time?: string): string[] {
  if (!s.axes.length || s.axes.length > 2) return ['a search has one or two axes'];
  if (new Set(s.axes.map(a => a.setting)).size < s.axes.length) return ['each setting is searched once'];
  for (const a of s.axes) {
    if (!a.values.length || new Set(a.values).size < a.values.length) return [`${a.setting} needs distinct values`];
    if (a.values.some(v => (typeof v === 'string') !== (a.setting === 'distance'))) return [`${a.setting} has a value of the wrong kind`];
    if (!withSetting(s.model, a.setting, a.values[0])) return [`the model has no setting ${a.setting}`];
    const r = a.range;
    if (r && (a.setting === 'distance' || !(r.lo < r.hi) || (r.scale === 'log' && !(r.lo > 0)) || (isWhole(a.setting) && !(Number.isInteger(r.lo) && Number.isInteger(r.hi) && r.scale === 'linear')))) return [`the range of ${a.setting} is not one to draw from`];
  }
  if (!candidates.length || candidates.length > MAX_CANDIDATES) return [`a search tries 1…${MAX_CANDIDATES} candidates`];
  for (const values of candidates) { const bad = cvProblems(d, modelWith(s, values), folds, time); if (bad.length) return [`${values.join(', ')}: ${bad[0]}`]; }
  return [];
}
export const drawProblems = (n: number, seed: number): string[] => !Number.isInteger(n) || n < 1 || n > MAX_CANDIDATES ? [`a search tries 1…${MAX_CANDIDATES} candidates`] : isSeed(seed) ? [] : [`seed ${seed} must be an integer 0…4294967295`];
/** Why rounding could decide the winner: another setting is as good, or a row is as likely one class as another. No lesson may ask for it. */
export function tuneDoubt(d: MlDataset, s: Space, trials: readonly Trial[], folds: readonly Fold[], metric: CvMetric): string | undefined {
  const b = bestOf(trials, metric);
  if (b === undefined) return 'no candidate has a score on every fold';
  const top = trials[b], rival = trials.find(t => t.values.some((v, i) => v !== top.values[i]) && t.scores.mean !== undefined && Math.abs(t.scores.mean - top.scores.mean!) <= 1e-9 * Math.max(1, Math.abs(top.scores.mean!)));
  if (rival) return `${top.values.join(', ')} and ${rival.values.join(', ')} are as good`;
  for (const t of trials) { const doubt = cvDoubt(d, modelWith(s, t.values), folds); if (doubt) return `${t.values.join(', ')}: ${doubt}`; }
  return undefined;
}
/** Why an inner search does not settle on these outer folds: a fold that cannot train a candidate, or two as good. */
export function nestedDoubt(d: MlDataset, s: Space, candidates: readonly Value[][], outer: readonly Fold[], inner: FoldSpec, metric: CvMetric): string | undefined {
  const classAt = classAtOf(d, s.model);
  for (const [i, f] of outer.entries()) {
    const folds = foldsOf(f.train, inner, classAt);
    for (const values of candidates) for (const g of folds) { const why = untrainable(d, modelWith(s, values), g, f.train); if (why) return `outer fold ${i + 1}, ${values.join(', ')}: ${why}`; }
    const doubt = tuneDoubt(d, s, search(d, s, candidates, folds, metric), folds, metric);
    if (doubt) return `outer fold ${i + 1}: ${doubt}`;
  }
  return undefined;
}
/** The rows a search may use: everything but the test part. */
export const searchRows = (d: MlDataset, s: Space, time?: string) => learningRows(d, s.model, time);
