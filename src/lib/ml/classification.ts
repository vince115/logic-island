import { isSeed, mulberry32 } from '@/lib/llm/prng';
import { columnIndex, columnOf, rowsOf, type MlDataset } from './data';
import { leastSquares } from './linalg';
import { PARTS, splitRows, type Part, type PrepSpec, type Split } from './prep';
import { mean, sd } from './stats';
import { exp, gaussian, log } from './strict';

/*
 * ME2 (ENG-ML3a, docs/curriculum/ML3A_CLASSIFICATION_EXPLORER.md): classifiers on number features. k-nearest neighbours,
 * and logistic regression for two classes (sigmoid) or three (softmax); the regions a classifier cuts the plane into,
 * its accuracy by k and with columns of noise added, and the counts at a threshold. The definitions are scikit-learn's
 * (KNeighborsClassifier, LogisticRegression, StandardScaler); tests/python-science.test.ts compares the two.
 */
export const DISTANCES = ['euclidean', 'manhattan'] as const;
export type Distance = typeof DISTANCES[number];
export type ClassifierModel =
  /** The k nearest training rows vote; on a tie, the class of the nearest of the tied. */
  | { kind: 'knn'; k: number; metric: Distance }
  /** Least: the sum of cross-entropies + the sum of squared weights / (2c). A larger c is a weaker penalty. */
  | { kind: 'logistic'; c: number };
export interface ClassificationSpec {
  /** Number columns. */
  features: string[];
  /** A category column of two or three values. With two, the second is the positive class. */
  target: string;
  split: PrepSpec['split'];
  /** standard: each feature less its training mean, over its training standard deviation. */
  scale: 'none' | 'standard';
  model: ClassifierModel;
}
export const MAX_CLASSES = 3;
/** The c values a lesson compares. */
export const PENALTIES = [0.001, 0.01, 0.1, 1, 10, 100, 1000];

export interface Classifier {
  spec: ClassificationSpec; split: Split; classes: string[];
  center: number[]; spread: number[];
  /** The training rows in table order: their scaled features, and their class by index. */
  train: { row: number; x: number[]; y: number }[];
  /** Logistic: weights and bias per class, for scaled features. With two classes, the first class's are all 0. */
  linear?: { weights: number[]; bias: number }[];
}

// ---- probabilities ------------------------------------------------------------------------------------------------
export const sigmoid = (z: number) => 1 / (1 + exp(-z));
/** Scores as probabilities: e^z over the sum of e^z. The largest score is taken out first, so nothing overflows. */
export function softmax(scores: readonly number[]): number[] {
  const top = scores.reduce((a, b) => Math.max(a, b), -Infinity), e = scores.map(z => exp(z - top)), total = e.reduce((a, b) => a + b, 0);
  return e.map(v => v / total);
}
/** −ln of the probability given to class `y`; from the scores, so a tiny probability keeps its digits. */
export function crossEntropy(scores: readonly number[], y: number): number {
  const top = scores.reduce((a, b) => Math.max(a, b), -Infinity);
  return log(scores.reduce((s, z) => s + exp(z - top), 0)) - (scores[y] - top);
}

// ---- fitting ------------------------------------------------------------------------------------------------------
/**
 * The weights and bias per class that make the cross-entropy least, with half of `penalty` on the squared weights, by
 * Newton's method; undefined when there is no least (without a penalty, classes a line separates want infinite weights).
 */
export function fitLogistic(X: readonly (readonly number[])[], y: readonly number[], classes: number, penalty: number): { weights: number[]; bias: number }[] | undefined {
  const p = X[0]?.length ?? 0, q = p + 1, free = classes === 2 ? [1] : Array.from({ length: classes }, (_, k) => k), size = free.length * q;
  let theta = new Array<number>(size).fill(0);
  const scores = (t: readonly number[], x: readonly number[]) => {
    const z = new Array<number>(classes).fill(0);
    free.forEach((k, f) => { let s = t[f * q + p]; for (let j = 0; j < p; j++) s += t[f * q + j] * x[j]; z[k] = s; });
    return z;
  };
  const biases = (t: readonly number[]) => free.reduce((s, _, f) => s + t[f * q + p], 0);
  const loss = (t: readonly number[]) => {
    let s = 0;
    X.forEach((x, i) => { s += crossEntropy(scores(t, x), y[i]); });
    for (let i = 0; i < size; i++) if (i % q !== p) s += penalty * t[i] * t[i] / 2;
    // With every class free, adding a number to every bias changes nothing: this picks the biases that add up to 0.
    return free.length > 1 ? s + biases(t) * biases(t) / 2 : s;
  };
  let now = loss(theta);
  for (let round = 0; round < 100; round++) {
    const g = new Array<number>(size).fill(0), H = Array.from({ length: size }, () => new Array<number>(size).fill(0));
    X.forEach((x, i) => {
      const pr = softmax(scores(theta, x));
      free.forEach((k, a) => {
        const e = pr[k] - (y[i] === k ? 1 : 0);
        for (let j = 0; j < q; j++) g[a * q + j] += e * (j < p ? x[j] : 1);
        free.forEach((l, b) => {
          const c = pr[k] * ((k === l ? 1 : 0) - pr[l]);
          for (let j = 0; j < q; j++) for (let m = 0; m < q; m++) H[a * q + j][b * q + m] += c * (j < p ? x[j] : 1) * (m < p ? x[m] : 1);
        });
      });
    });
    const all = free.length > 1 ? biases(theta) : 0;
    for (let i = 0; i < size; i++) if (i % q !== p) { g[i] += penalty * theta[i]; H[i][i] += penalty; } else if (free.length > 1) {
      g[i] += all;
      for (let m = p; m < size; m += q) H[i][m] += 1;
    }
    const step = leastSquares(H, g);
    if (!step) return undefined;
    let t = 1, next = theta, then = now;
    for (let half = 0; half < 40; half++, t /= 2) {
      next = theta.map((v, i) => v - t * step[i]);
      then = loss(next);
      if (then <= now) break;
    }
    const moved = theta.reduce((a, v, i) => Math.max(a, Math.abs(next[i] - v)), 0), large = next.reduce((a, v) => Math.max(a, Math.abs(v)), 1);
    if (then <= now) { theta = next; now = then; }
    // A loss of nothing at all: every row is certain, and the weights would only grow for ever.
    if (!penalty && now < 1e-6) return undefined;
    if (moved <= 1e-9 * large || then > now) return Array.from({ length: classes }, (_, k) => {
      const f = free.indexOf(k);
      return f < 0 ? { weights: new Array<number>(p).fill(0), bias: 0 } : { weights: theta.slice(f * q, f * q + p), bias: theta[f * q + p] };
    });
  }
  return undefined;
}

/** The rows that have the target and every feature, split by the seed. Rows with a gap are left out. */
export function classificationSplit(d: MlDataset, spec: ClassificationSpec): Split {
  const at = [...spec.features, spec.target].map(id => columnIndex(d, id));
  return splitRows(rowsOf(d).flatMap((row, i) => at.every(j => row[j] !== null) ? [i] : []), spec.split);
}
export function classesOf(d: MlDataset, spec: Pick<ClassificationSpec, 'target'>): string[] {
  const c = columnOf(d, spec.target);
  if (c.type !== 'category') throw new Error(`column ${spec.target} is not a category column`);
  return c.values;
}
const cellsOf = (d: MlDataset, spec: ClassificationSpec, row: number) => spec.features.map(f => rowsOf(d)[row][columnIndex(d, f)] as number);
export const classOf = (d: MlDataset, spec: ClassificationSpec, row: number) => classesOf(d, spec).indexOf(rowsOf(d)[row][columnIndex(d, spec.target)] as string);

/** The classifier trained on the split's training rows; throws when they do not decide one. */
export function fitClassifier(d: MlDataset, spec: ClassificationSpec): Classifier {
  const split = classificationSplit(d, spec), rows = [...split.train].sort((a, b) => a - b), raw = rows.map(r => cellsOf(d, spec, r)), classes = classesOf(d, spec);
  const column = (j: number) => raw.map(x => x[j]), scaled = spec.scale === 'standard';
  const center = spec.features.map((_, j) => scaled ? mean(column(j)) : 0), spread = spec.features.map((_, j) => scaled ? sd(column(j)) || 1 : 1);
  const train = rows.map((row, i) => ({ row, x: raw[i].map((v, j) => (v - center[j]) / spread[j]), y: classOf(d, spec, row) }));
  const clf: Classifier = { spec, split, classes, center, spread, train };
  if (spec.model.kind === 'knn') return clf;
  const linear = fitLogistic(train.map(t => t.x), train.map(t => t.y), classes.length, 1 / spec.model.c);
  if (!linear) throw new Error('logistic regression does not settle on these training rows');
  return { ...clf, linear };
}

// ---- classifying --------------------------------------------------------------------------------------------------
export interface Neighbor { row: number; y: number; distance: number }
const scale = (clf: Classifier, x: readonly number[]) => x.map((v, j) => (v - clf.center[j]) / clf.spread[j]);
/**
 * Keeps the k nearest of the training rows offered, nearest first. They come in table order, so one as far as the last
 * kept does not displace it. Plain numbers in fixed arrays: a map of regions asks 3,600 points, each about every row.
 */
function keepNearest(k: number) {
  const distance = new Float64Array(k), index = new Int32Array(k);
  let n = 0, worst = Infinity;
  return { distance, index, count: () => n, clear: () => { n = 0; worst = Infinity; }, offer: (at: number, d: number) => {
    if (d >= worst) return;
    let i = n < k ? n++ : k - 1;
    for (; i > 0 && distance[i - 1] > d; i--) { distance[i] = distance[i - 1]; index[i] = index[i - 1]; }
    distance[i] = d; index[i] = at;
    if (n === k) worst = distance[k - 1];
  } };
}
type Kept = ReturnType<typeof keepNearest>;
function findNearest(clf: Classifier, x: readonly number[], metric: Distance, kept: Kept): void {
  const { train } = clf, n = x.length, straight = metric === 'euclidean';
  kept.clear();
  for (let a = 0; a < train.length; a++) {
    const t = train[a].x;
    let d = 0;
    for (let j = 0; j < n; j++) { const e = x[j] - t[j]; d += straight ? e * e : e < 0 ? -e : e; }
    kept.offer(a, d);
  }
}
/** The class most of the k nearest kept have; on a tie, the nearest of the tied. */
function vote(clf: Classifier, kept: Pick<Kept, 'index' | 'count'>, k = kept.count()): number {
  const n = clf.classes.map(() => 0), { index } = kept;
  for (let i = 0; i < k; i++) n[clf.train[index[i]].y]++;
  let best = clf.train[index[0]].y;
  for (let i = 1; i < k; i++) { const y = clf.train[index[i]].y; if (n[y] > n[best]) best = y; }
  return best;
}
/** The neighbours a k-NN classifier asks about a point (its own features' values, unscaled). */
export function neighborsOf(clf: Classifier, x: readonly number[]): Neighbor[] {
  const m = clf.spec.model;
  if (m.kind !== 'knn') throw new Error('only k-NN has neighbours');
  const kept = keepNearest(m.k);
  findNearest(clf, scale(clf, x), m.metric, kept);
  return Array.from({ length: kept.count() }, (_, i) => { const t = clf.train[kept.index[i]]; return { row: t.row, y: t.y, distance: m.metric === 'euclidean' ? Math.sqrt(kept.distance[i]) : kept.distance[i] }; });
}
/** A logistic classifier's score for each class: its weights times the scaled features, plus its bias. */
export const scoresOf = (clf: Classifier, x: readonly number[]): number[] => { const u = scale(clf, x); return clf.linear!.map(l => l.weights.reduce((s, w, j) => s + w * u[j], l.bias)); };
export interface Verdict { /** The class, by index. */ said: number; /** k-NN: the share of the votes. Logistic: sigmoid or softmax of the scores. */ probabilities: number[] }
export function classify(clf: Classifier, x: readonly number[]): Verdict {
  const m = clf.spec.model;
  if (m.kind === 'knn') {
    const kept = keepNearest(m.k), near = () => Array.from(kept.index.subarray(0, kept.count()), i => clf.train[i].y);
    findNearest(clf, scale(clf, x), m.metric, kept);
    return { said: vote(clf, kept), probabilities: clf.classes.map((_, k) => near().filter(y => y === k).length / kept.count()) };
  }
  const probabilities = softmax(scoresOf(clf, x));
  return { said: probabilities.reduce((best, p, k) => p > probabilities[best] ? k : best, 0), probabilities };
}
export const classifyRow = (d: MlDataset, clf: Classifier, row: number) => classify(clf, cellsOf(d, clf.spec, row));

export interface ClassScore { n: number; correct: number; accuracy: number; /** Logistic only: the mean cross-entropy. */ loss?: number }
export function scoreClassifier(d: MlDataset, clf: Classifier, part: Part): ClassScore {
  const rows = [...clf.split[part]].sort((a, b) => a - b), truth = rows.map(r => classOf(d, clf.spec, r));
  const correct = rows.filter((r, i) => classifyRow(d, clf, r).said === truth[i]).length;
  return { n: rows.length, correct, accuracy: correct / rows.length, ...clf.linear ? { loss: mean(rows.map((r, i) => crossEntropy(scoresOf(clf, cellsOf(d, clf.spec, r)), truth[i]))) } : {} };
}

// ---- what the lessons look at ---------------------------------------------------------------------------------------
export const REGION_CELLS = 60;
/** The class at the middle of each cell of a grid over a rectangle of two features; row 0 is at the bottom. */
export function regionsOf(clf: Classifier, x: { lo: number; hi: number }, y: { lo: number; hi: number }, cells = REGION_CELLS): number[][] {
  const middle = (a: { lo: number; hi: number }, i: number) => a.lo + (a.hi - a.lo) * (i + 0.5) / cells, m = clf.spec.model, kept = keepNearest(m.kind === 'knn' ? m.k : 1);
  return Array.from({ length: cells }, (_, j) => Array.from({ length: cells }, (_, i) => {
    const point = [middle(x, i), middle(y, j)];
    if (m.kind !== 'knn') return classify(clf, point).said;
    findNearest(clf, scale(clf, point), m.metric, kept);
    return vote(clf, kept);
  }));
}

export type PartAccuracy = Partial<Record<Part, number>>;
/** The accuracy of k-NN for every k from 1, on each part. */
export function accuracyByK(d: MlDataset, spec: ClassificationSpec, max: number): { k: number; accuracy: PartAccuracy }[] {
  const m = spec.model;
  if (m.kind !== 'knn') return [];
  const clf = fitClassifier(d, spec), most = Math.min(max, clf.train.length), parts = PARTS.filter(p => clf.split[p].length);
  const kept = keepNearest(most), right = parts.map(() => new Array<number>(most).fill(0));
  parts.forEach((p, at) => { for (const r of clf.split[p]) {
    const y = classOf(d, spec, r);
    findNearest(clf, scale(clf, cellsOf(d, spec, r)), m.metric, kept);
    for (let k = 1; k <= most; k++) if (vote(clf, kept, k) === y) right[at][k - 1]++;
  } });
  return Array.from({ length: most }, (_, i) => ({ k: i + 1, accuracy: Object.fromEntries(parts.map((p, at) => [p, right[at][i] / clf.split[p].length])) }));
}

export const NOISE_COLUMNS = [0, 1, 2, 5, 10, 20, 50];
/** How many times the noise is drawn: the results are the mean over them. */
export const NOISE_DRAWS = 3;
/**
 * The curse of dimensionality: k-NN on the scaled features and more and more columns of standard normal noise. For each
 * number of extra columns, the accuracy on the test rows, and how far their nearest training row is next to the
 * farthest (towards 1, every row is about as far as any other).
 */
export function withNoise(d: MlDataset, spec: ClassificationSpec): { extra: number; accuracy: number; ratio: number }[] {
  const m = spec.model;
  if (m.kind !== 'knn') return [];
  const clf = fitClassifier(d, { ...spec, scale: 'standard' }), test = clf.split.test.map(r => ({ x: scale(clf, cellsOf(d, spec, r)), y: classOf(d, spec, r) }));
  const most = NOISE_COLUMNS[NOISE_COLUMNS.length - 1], straight = m.metric === 'euclidean', sums = NOISE_COLUMNS.map(() => ({ right: 0, ratio: 0 })), kept = keepNearest(m.k);
  for (let draw = 0; draw < NOISE_DRAWS; draw++) {
    const u = mulberry32(spec.split.seed + draw + 1), noise = (n: number) => Array.from({ length: n }, () => Array.from({ length: most }, () => gaussian(u)));
    const extra = noise(clf.train.length), own = noise(test.length);
    test.forEach((t, i) => {
      const far = clf.train.map(() => 0);
      let from = 0;
      const add = (e: number) => straight ? e * e : Math.abs(e);
      clf.train.forEach((r, a) => { for (let j = 0; j < t.x.length; j++) far[a] += add(t.x[j] - r.x[j]); });
      NOISE_COLUMNS.forEach((n, at) => {
        for (let a = 0; a < far.length; a++) { const e = extra[a]; let s = far[a]; for (let j = from; j < n; j++) s += add(own[i][j] - e[j]); far[a] = s; }
        from = n;
        let end = 0;
        kept.clear();
        for (let a = 0; a < far.length; a++) { kept.offer(a, far[a]); if (far[a] > end) end = far[a]; }
        if (vote(clf, kept) === t.y) sums[at].right++;
        sums[at].ratio += end > 0 ? straight ? Math.sqrt(kept.distance[0] / end) : kept.distance[0] / end : 1;
      });
    });
  }
  const times = test.length * NOISE_DRAWS;
  return NOISE_COLUMNS.map((extra, at) => ({ extra, accuracy: sums[at].right / times, ratio: sums[at].ratio / times }));
}

// ---- two classes --------------------------------------------------------------------------------------------------
/** The positive class's probability for each row of a part, in table order. */
export function positives(d: MlDataset, clf: Classifier, part: Part): { row: number; y: number; p: number }[] {
  return [...clf.split[part]].sort((a, b) => a - b).map(row => ({ row, y: classOf(d, clf.spec, row), p: classifyRow(d, clf, row).probabilities[1] }));
}
export interface Confusion { tp: number; fp: number; fn: number; tn: number }
export const CONFUSION = ['tp', 'fp', 'fn', 'tn'] as const;
/** The counts when everything at or above the threshold is said to be positive. */
export function confusionAt(list: readonly { y: number; p: number }[], threshold: number): Confusion {
  const c: Confusion = { tp: 0, fp: 0, fn: 0, tn: 0 };
  for (const { y, p } of list) c[p >= threshold ? y === 1 ? 'tp' : 'fp' : y === 1 ? 'fn' : 'tn']++;
  return c;
}
export const accuracyOf = (c: Confusion) => (c.tp + c.tn) / (c.tp + c.fp + c.fn + c.tn);

/** One feature and two classes, over every row that has both: x, and 1 for the positive class. */
export function binaryPoints(d: MlDataset, feature: string, target: string): { row: number; x: number; y: number }[] {
  const at = columnIndex(d, feature), to = columnIndex(d, target), [, positive] = classesOf(d, { target });
  return rowsOf(d).flatMap((r, row) => typeof r[at] === 'number' && r[to] !== null ? [{ row, x: r[at], y: r[to] === positive ? 1 : 0 }] : []);
}
/** The mean cross-entropy of the curve sigmoid(weight × x + bias). */
export const curveLoss = (points: readonly { x: number; y: number }[], weight: number, bias: number) => mean(points.map(p => crossEntropy([0, weight * p.x + bias], p.y)));
/** The curve with the least cross-entropy, without a penalty; undefined when the feature separates the classes. */
export function bestCurve(points: readonly { x: number; y: number }[]): { weight: number; bias: number } | undefined {
  const m = mean(points.map(p => p.x)), s = sd(points.map(p => p.x)) || 1;
  const fit = fitLogistic(points.map(p => [(p.x - m) / s]), points.map(p => p.y), 2, 0);
  return fit && { weight: fit[1].weights[0] / s, bias: fit[1].bias - fit[1].weights[0] * m / s };
}

// ---- validation ---------------------------------------------------------------------------------------------------
/** Everything wrong with a classification of this dataset (empty when it can be trained and scored). */
export function classificationProblems(d: MlDataset, spec: ClassificationSpec): string[] {
  const problems: string[] = [], { test, validation = 0, seed } = spec.split, m = spec.model;
  for (const id of [...spec.features, spec.target]) if (!d.columns.some(c => c.id === id)) problems.push(`there is no column ${id}`);
  if (!spec.features.length || new Set(spec.features).size !== spec.features.length) problems.push('needs distinct features');
  if (problems.length) return problems;
  for (const id of spec.features) if (columnOf(d, id).type !== 'number') problems.push(`the feature ${id} must be a number column`);
  const target = columnOf(d, spec.target);
  if (target.type !== 'category' || target.values.length < 2 || target.values.length > MAX_CLASSES) problems.push(`the target ${spec.target} must be a category column of 2…${MAX_CLASSES} values`);
  if (!isSeed(seed)) problems.push(`seed ${seed} must be an integer 0…4294967295`);
  if (!(test > 0) || !(validation >= 0) || !(test + validation < 1)) problems.push('the test share is above 0, the validation share at least 0, and together below 1');
  if (m.kind === 'logistic' && !(m.c > 0)) problems.push('c must be above 0');
  if (m.kind === 'knn' && !DISTANCES.includes(m.metric)) problems.push(`there is no distance ${m.metric}`);
  if (problems.length) return problems;
  const split = classificationSplit(d, spec);
  if (split.train.length < 2 || split.test.length < 2 || (validation > 0 && split.validation.length < 2)) return ['every part of the split needs at least two rows'];
  if (m.kind === 'knn' && (!Number.isInteger(m.k) || m.k < 1 || m.k > split.train.length)) return [`k must be 1…${split.train.length} (the training rows)`];
  const seen = new Set(split.train.map(r => classOf(d, spec, r)));
  if (seen.size < classesOf(d, spec).length) return ['every class needs a training row'];
  try { fitClassifier(d, spec); } catch (err) { return [(err as Error).message]; }
  return [];
}
