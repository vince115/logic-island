import { isSeed, mulberry32 } from '@/lib/llm/prng';
import { classificationProblems, classificationSplit, classifyRow, classOf, confusionAt, fitClassifier, type ClassificationSpec } from './classification';
import type { MlDataset } from './data';
import { rateOf } from './metrics';
import { fitRegression, regressionProblems, regressionSplit, scoreRows, type RegressionSpec } from './regression';
import { mean, sd } from './stats';

/*
 * ENG-ML8b (ME6, docs/curriculum/ML8B_CROSS_VALIDATION.md): cross-validation. The learning rows are cut into folds, the
 * model is trained once per fold on the others and scored on that fold. The cuts are scikit-learn's (KFold,
 * StratifiedKFold, LeaveOneOut, TimeSeriesSplit); only the shuffle is our own seeded one. The test part stays out of it.
 */
export type FoldSpec =
  /** k consecutive blocks, of the rows in a seeded order when there is a seed; the first n mod k have one row more. */
  | { kind: 'kfold'; k: number; seed?: number }
  /** The same, every class spread over the folds as evenly as it goes. */
  | { kind: 'stratified'; k: number; seed?: number }
  /** Every row is a fold of its own. */
  | { kind: 'loo' }
  /** The rows are in order of time: each of the k blocks is scored by a model trained on everything before it. */
  | { kind: 'time'; k: number };
export interface Fold { train: number[]; test: number[] }
export const MAX_FOLDS = 20;

function shuffled<T>(list: readonly T[], u: () => number): T[] {
  const order = [...list];
  for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(u() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  return order;
}
const ascending = (a: number, b: number) => a - b;

/** The folds of these rows (given in table order); `classAt` is each row's class, for the stratified cut. */
export function foldsOf(rows: readonly number[], spec: FoldSpec, classAt?: (row: number) => number): Fold[] {
  const problems = foldProblems(rows, spec, classAt);
  if (problems.length) throw new Error(problems.join('; '));
  if (spec.kind === 'loo') return rows.map(row => ({ train: rows.filter(r => r !== row), test: [row] }));
  if (spec.kind === 'time') {
    const size = Math.floor(rows.length / (spec.k + 1)), first = rows.length - spec.k * size;
    return Array.from({ length: spec.k }, (_, i) => ({ train: rows.slice(0, first + i * size), test: rows.slice(first + i * size, first + (i + 1) * size) }));
  }
  const k = spec.k, at = new Map<number, number>(), u = spec.seed === undefined ? undefined : mulberry32(spec.seed);
  if (spec.kind === 'kfold') {
    const order = u ? shuffled(rows, u) : rows, size = Math.floor(rows.length / k), more = rows.length % k;
    let from = 0;
    for (let f = 0; f < k; f++) { const to = from + size + (f < more ? 1 : 0); for (const r of order.slice(from, to)) at.set(r, f); from = to; }
  } else {
    // As scikit-learn counts it: the classes in order of appearance, the sorted rows dealt out one by one to the folds.
    const classes = [...new Set(rows.map(classAt!))], groups = classes.map(c => rows.filter(r => classAt!(r) === c)), dealt = groups.flatMap((g, c) => g.map(() => c));
    groups.forEach((group, c) => {
      const folds = Array.from({ length: k }, (_, f) => dealt.filter((x, i) => i % k === f && x === c).map(() => f)).flat(), given = u ? shuffled(folds, u) : folds;
      group.forEach((r, i) => at.set(r, given[i]));
    });
  }
  return Array.from({ length: k }, (_, f) => ({ train: rows.filter(r => at.get(r) !== f), test: rows.filter(r => at.get(r) === f) }));
}
export function foldProblems(rows: readonly number[], spec: FoldSpec, classAt?: (row: number) => number): string[] {
  if (spec.kind === 'loo') return rows.length < 3 ? ['leave-one-out needs at least three rows'] : [];
  if (!Number.isInteger(spec.k) || spec.k < 2 || spec.k > MAX_FOLDS) return [`k is 2…${MAX_FOLDS}`];
  if (spec.kind === 'time') return rows.length < 2 * (spec.k + 1) ? [`${spec.k} blocks of time need at least ${2 * (spec.k + 1)} rows`] : [];
  if (spec.seed !== undefined && !isSeed(spec.seed)) return [`seed ${spec.seed} must be an integer 0…4294967295`];
  if (rows.length < spec.k) return [`${spec.k} folds need at least ${spec.k} rows`];
  if (spec.kind === 'stratified') {
    if (!classAt) return ['the stratified cut needs classes'];
    const counts = new Map<number, number>();
    for (const r of rows) counts.set(classAt(r), (counts.get(classAt(r)) ?? 0) + 1);
    if ([...counts.values()].some(n => n < spec.k)) return [`every class needs at least ${spec.k} rows, one for each fold`];
  }
  return [];
}

export const CV_METRICS = ['accuracy', 'precision', 'recall', 'f1', 'rmse', 'mae', 'r2'] as const;
export type CvMetric = typeof CV_METRICS[number];
export type CvModel = { type: 'classification'; spec: ClassificationSpec } | { type: 'regression'; spec: RegressionSpec };
export const metricsFor = (m: CvModel): readonly CvMetric[] => m.type === 'regression' ? ['rmse', 'mae', 'r2'] : ['accuracy', 'precision', 'recall', 'f1'];

/** The rows cross-validation may use, in table order: everything outside the test part. */
export function learningRows(d: MlDataset, m: CvModel): number[] {
  const split = m.type === 'regression' ? regressionSplit(d, m.spec) : classificationSplit(d, m.spec);
  return [...split.train, ...split.validation].sort(ascending);
}
/** A fold's score; undefined when it divides by 0, or R² of a single row. Scaling is learned from the fold's training rows. */
export function scoreFold(d: MlDataset, m: CvModel, fold: Fold, metric: CvMetric): number | undefined {
  if (!metricsFor(m).includes(metric)) throw new Error(`${metric} is not a score of a ${m.type} model`);
  if (m.type === 'regression') {
    if (metric === 'r2' && fold.test.length < 2) return undefined;
    return scoreRows(d, fitRegression(d, m.spec, fold.train), fold.test)[metric as 'rmse' | 'mae' | 'r2'];
  }
  const clf = fitClassifier(d, m.spec, fold.train), said = fold.test.map(r => ({ y: classOf(d, m.spec, r), p: classifyRow(d, clf, r).said }));
  if (metric === 'accuracy') return said.filter(x => x.y === x.p).length / said.length;
  if (clf.classes.length !== 2) throw new Error(`${metric} needs two classes`);
  return rateOf(confusionAt(said, 0.5), metric as 'precision' | 'recall' | 'f1');
}
export interface Scores { folds: (number | undefined)[]; /** Undefined when a fold has no score. */ mean?: number; /** Over the folds, dividing by their number (NumPy's std). */ sd?: number }
export function summary(folds: (number | undefined)[]): Scores {
  const known = folds.filter(v => v !== undefined);
  return known.length === folds.length && folds.length ? { folds, mean: mean(known), sd: sd(known) } : { folds };
}
export const crossValidate = (d: MlDataset, m: CvModel, folds: readonly Fold[], metric: CvMetric): Scores => summary(folds.map(f => scoreFold(d, m, f, metric)));
/** Everything wrong with cross-validating this model with these folds (empty when every fold can be trained). */
export function cvProblems(d: MlDataset, m: CvModel, spec: FoldSpec): string[] {
  const problems = m.type === 'regression' ? regressionProblems(d, m.spec) : classificationProblems(d, m.spec);
  if (m.type === 'regression' && spec.kind === 'stratified') problems.push('the stratified cut needs classes');
  if (problems.length) return problems;
  const rows = learningRows(d, m), classAt = m.type === 'classification' ? (r: number) => classOf(d, m.spec, r) : undefined, bad = foldProblems(rows, spec, classAt);
  if (bad.length) return bad;
  for (const [i, f] of foldsOf(rows, spec, classAt).entries()) {
    if (m.type === 'classification' && new Set(f.train.map(classAt!)).size < new Set(rows.map(classAt!)).size) return [`fold ${i + 1} trains without one of the classes`];
    if (m.type === 'classification' && m.spec.model.kind === 'knn' && m.spec.model.k > f.train.length) return [`fold ${i + 1} trains on fewer than k rows`];
    try { if (m.type === 'regression') fitRegression(d, m.spec, f.train); else fitClassifier(d, m.spec, f.train); } catch (err) { return [`fold ${i + 1}: ${(err as Error).message}`]; }
  }
  return [];
}
