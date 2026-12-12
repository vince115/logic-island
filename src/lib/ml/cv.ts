import { isSeed, mulberry32 } from '@/lib/llm/prng';
import { balanceDoubt, resamples, type Example } from './balance';
import { classificationProblems, classificationSplit, classify, classifyRow, classOf, confusionAt, fitClassifier, settle, type ClassificationSpec, type Classifier } from './classification';
import { columnIndex, columnOf, rowsOf, type MlDataset } from './data';
import { aucOf, rateOf, type Scored } from './metrics';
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

/**
 * The test part, kept out of cross-validation, and the rows cross-validation may use: both in table order. With `time`
 * (the column the rows are in order of), the test part is the last rows; otherwise it is the split's.
 */
export function cvParts(d: MlDataset, m: CvModel, time?: string): { held: number[]; learning: number[] } {
  const split = m.type === 'regression' ? regressionSplit(d, m.spec) : classificationSplit(d, m.spec);
  if (time === undefined) return { held: [...split.test].sort(ascending), learning: [...split.train, ...split.validation].sort(ascending) };
  const rows = [...split.test, ...split.train, ...split.validation].sort(ascending), from = rows.length - split.test.length;
  return { held: rows.slice(from), learning: rows.slice(0, from) };
}
export const learningRows = (d: MlDataset, m: CvModel, time?: string) => cvParts(d, m, time).learning;
export const heldRows = (d: MlDataset, m: CvModel, time?: string) => cvParts(d, m, time).held;
/** Each row's class by index; undefined for a regression. */
export const classAtOf = (d: MlDataset, m: CvModel) => m.type === 'classification' ? (r: number) => classOf(d, m.spec, r) : undefined;
/** The test part's score of the model trained on every other row: what is looked at once, at the end. */
export const finalScore = (d: MlDataset, m: CvModel, metric: CvMetric, time?: string) => { const { held, learning } = cvParts(d, m, time); return scoreFold(d, m, { train: learning, test: held }, metric); };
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
/** How much better a score is than another: errors are better when smaller. */
export const betterBy = (metric: CvMetric, a: number, b: number) => metric === 'rmse' || metric === 'mae' ? b - a : a - b;
export interface Scores { folds: (number | undefined)[]; /** Undefined when a fold has no score. */ mean?: number; /** Over the folds, dividing by their number (NumPy's std). */ sd?: number }
export function summary(folds: (number | undefined)[]): Scores {
  const known = folds.filter(v => v !== undefined);
  return known.length === folds.length && folds.length ? { folds, mean: mean(known), sd: sd(known) } : { folds };
}
export const crossValidate = (d: MlDataset, m: CvModel, folds: readonly Fold[], metric: CvMetric): Scores => summary(folds.map(f => scoreFold(d, m, f, metric)));
/** Everything wrong with cross-validating this model with these folds (empty when every fold can be trained). */
export function cvProblems(d: MlDataset, m: CvModel, spec: FoldSpec, time?: string): string[] {
  const problems = m.type === 'regression' ? regressionProblems(d, m.spec) : classificationProblems(d, m.spec);
  if (m.type === 'regression' && spec.kind === 'stratified') problems.push('the stratified cut needs classes');
  if (spec.kind === 'time' && time === undefined) problems.push('a cut by time needs the column the rows are in order of');
  if (time !== undefined) problems.push(...timeProblems(d, time));
  if (problems.length) return problems;
  const rows = learningRows(d, m, time), classAt = classAtOf(d, m), bad = foldProblems(rows, spec, classAt);
  if (bad.length) return bad;
  for (const [i, f] of foldsOf(rows, spec, classAt).entries()) { const why = untrainable(d, m, f, rows); if (why) return [`fold ${i + 1} ${why}`]; }
  return [];
}
/** What a model needs of its training rows that a fold can fail to give, seen without training it. */
function lacking(d: MlDataset, m: CvModel, f: Fold, rows: readonly number[]): string | undefined {
  if (m.type === 'regression') return undefined;
  const classAt = classAtOf(d, m)!;
  if (new Set(f.train.map(classAt)).size < new Set(rows.map(classAt)).size) return 'trains without one of the classes';
  return m.spec.model.kind === 'knn' && m.spec.model.k > f.train.length ? 'trains on fewer than k rows' : undefined;
}
/** Why a fold's training rows do not make this model; undefined when they do. */
export function untrainable(d: MlDataset, m: CvModel, f: Fold, rows: readonly number[]): string | undefined {
  const why = lacking(d, m, f, rows);
  if (why) return why;
  try { if (m.type === 'regression') fitRegression(d, m.spec, f.train); else fitClassifier(d, m.spec, f.train); } catch (err) { return `does not train: ${(err as Error).message}`; }
  return undefined;
}
/** For the page, where a reader may choose folds no lesson would: a fold that cannot be trained has no score. */
export function tryFolds(d: MlDataset, m: CvModel, folds: readonly Fold[], rows: readonly number[], metric: CvMetric): Scores & { /** Folds (from 0) whose model could not be trained. */ untrained: number[] } {
  const untrained: number[] = [];
  const scores = folds.map((f, i) => {
    if (!lacking(d, m, f, rows)) try { return scoreFold(d, m, f, metric); } catch { /* the rows do not decide a model */ }
    untrained.push(i);
    return undefined;
  });
  return { ...summary(scores), untrained };
}
function timeProblems(d: MlDataset, time: string): string[] {
  if (!d.columns.some(c => c.id === time) || columnOf(d, time).type !== 'number') return [`the time column ${time} must be a number column`];
  const at = columnIndex(d, time), values = rowsOf(d).map(r => r[at]);
  return values.some((v, i) => v === null || (i > 0 && !((v as number) > (values[i - 1] as number)))) ? [`the rows must be in order of ${time}`] : [];
}
/** A classifier's fold where rounding could decide a row's class: a probability at one half. No lesson may ask about it. */
export function cvDoubt(d: MlDataset, m: CvModel, folds: readonly Fold[]): string | undefined {
  if (m.type === 'regression' || m.spec.model.kind !== 'logistic') return undefined;
  for (const [i, f] of folds.entries()) {
    const clf = fitClassifier(d, m.spec, f.train);
    for (const r of f.test) {
      const [first, second] = [...classifyRow(d, clf, r).probabilities!].sort((a, b) => b - a);
      if (first - second <= 2e-9) return `fold ${i + 1}: row ${r + 1} is as likely one class as another`;
    }
  }
  return undefined;
}

// ---- one answer per row (ENG-ML8c) ----------------------------------------------------------------------------------------
const secondClass = (clf: Classifier, x: readonly number[]): number => {
  const p = classify(clf, x).probabilities;
  if (!p || clf.classes.length !== 2) throw new Error('needs two classes and a model that gives probabilities');
  return p[1];
};
/** Every row of these folds, in table order, with the second class's probability from the model that did not train on it. */
export function outOfFold(d: MlDataset, spec: ClassificationSpec, folds: readonly Fold[]): (Scored & { row: number })[] {
  return folds.flatMap(f => {
    const clf = fitClassifier(d, spec, f.train), at = spec.features.map(id => columnIndex(d, id));
    return f.test.map(row => ({ row, y: classOf(d, spec, row), p: secondClass(clf, at.map(j => rowsOf(d)[row][j] as number)) }));
  }).sort((a, b) => a.row - b.row);
}
/** Each fold's area under the ROC curve. */
export const foldAucs = (folds: readonly Fold[], scored: readonly (Scored & { row: number })[]): Scores =>
  summary(folds.map(f => { const own = new Set(f.test); return aucOf(scored.filter(s => own.has(s.row))); }));
/** The rows a model is trained on when it learns from all of `rows`, after balancing. */
export const trainedOn = (d: MlDataset, spec: ClassificationSpec, rows: readonly number[]): Example[] => fitClassifier(d, spec, rows).train;

/**
 * The mistake: all the learning rows are scaled and resampled first, and only then cut into folds. Rows drawn twice, and
 * the two ends of a SMOTE point, fall on both sides; `seen` counts the scored ones the model met in training.
 */
export function resampledFirst(d: MlDataset, spec: ClassificationSpec, rows: readonly number[], k: number, seed: number): { scored: Scored[]; seen: number } {
  if (!resamples(spec.balance)) throw new Error('only resampling can be done too early');
  const whole = fitClassifier(d, { ...spec, model: { kind: 'knn', k: 1, metric: 'euclidean' } }, rows), list = whole.train, still = spec.features.map(() => 0), plain = spec.features.map(() => 1);
  const origins = (t: Example) => t.from ?? [t.row], folds = foldsOf(list.map((_, i) => i), { kind: 'stratified', k, seed }, i => list[i].y);
  let seen = 0;
  const scored = folds.flatMap(f => {
    const train = f.train.map(i => list[i]), met = new Set(train.flatMap(origins)), clf = settle({ ...whole, spec: { ...spec, balance: undefined }, center: still, spread: plain, train });
    return f.test.map(i => { if (origins(list[i]).some(r => met.has(r))) seen++; return { y: list[i].y, p: secondClass(clf, list[i].x) }; });
  });
  return { scored, seen };
}
/** Why a resampled model is not settled on these folds (see balanceDoubt). */
export function foldsBalanceDoubt(d: MlDataset, spec: ClassificationSpec, folds: readonly Fold[]): string | undefined {
  if (spec.balance?.kind !== 'smote') return undefined;
  for (const [i, f] of folds.entries()) { const doubt = balanceDoubt(fitClassifier(d, { ...spec, balance: undefined, model: { kind: 'knn', k: 1, metric: 'euclidean' } }, f.train).train, spec.balance); if (doubt) return `fold ${i + 1}: ${doubt}`; }
  return undefined;
}
