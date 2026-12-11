import { isSeed } from '@/lib/llm/prng';
import { superscript } from './chart';
import { columnIndex, columnOf, rowsOf, type Cell, type MlDataset } from './data';
import { leastSquares } from './linalg';
import { PARTS, splitRows, type Part, type PrepSpec, type Split } from './prep';
import { mean, median, sd } from './stats';

/*
 * ME1 (ENG-ML2a, docs/curriculum/ML2A_REGRESSION_EXPLORER.md): linear models. Ordinary least squares, polynomials of one
 * feature, ridge, lasso and elastic net; gradient descent one step at a time; and what a lesson on overfitting looks at:
 * errors by degree, by the number of training rows, by the penalty, and over many fresh samples. The definitions are
 * scikit-learn's (LinearRegression, Ridge, Lasso, ElasticNet, StandardScaler), so a lesson's Python gives the same
 * numbers for the same rows; tests/python-science.test.ts checks that against scikit-learn itself.
 */
export type RegressionModel =
  | { kind: 'ols' }
  /** Least: the sum of squared errors + α × the sum of squared weights. */
  | { kind: 'ridge'; alpha: number }
  /** Least: half the mean squared error + α × the sum of absolute weights. */
  | { kind: 'lasso'; alpha: number }
  /** Lasso's, with α × l1Ratio on the absolute weights and α × (1 − l1Ratio) / 2 on the squares. */
  | { kind: 'elastic-net'; alpha: number; l1Ratio: number };
export interface RegressionSpec {
  /** Number columns, and category columns as one column per value but the first seen, which the others are compared with. */
  features: string[];
  target: string;
  split: PrepSpec['split'];
  /** The powers x, x², … of a single number feature; default 1. */
  degree?: number;
  /** standard: each number term less its training mean, over its training standard deviation. */
  scale: 'none' | 'standard';
  model: RegressionModel;
}
export const MAX_DEGREE = 12;
export const degreeOf = (spec: RegressionSpec) => spec.degree ?? 1;
export const isPenalized = (m: RegressionModel): m is Exclude<RegressionModel, { kind: 'ols' }> => m.kind !== 'ols';

/** One column of the model's table: a number column (or a power of it), or one value of a category column. */
export interface Term { id: string; label: string; column: string; power: number; /** A category's value. */ value?: string }
export interface Fit {
  spec: RegressionSpec; split: Split; terms: Term[];
  intercept: number;
  /** One per term, for the term less `center` over `spread`. */
  weights: number[]; center: number[]; spread: number[];
  /** A polynomial's own coefficients, in (x − mid) / half: the powers of x themselves would lose digits. */
  smooth?: { mid: number; half: number; a: number[] };
}

export function power(x: number, n: number): number { let p = 1; for (let i = 0; i < n; i++) p *= x; return p; }
/** 1, x, x², … up to the power n: the same products as `power`, one multiplication each. */
function powers(x: number, n: number): number[] { const out = [1]; for (let i = 1; i <= n; i++) out.push(out[i - 1] * x); return out; }
/** A polynomial's value, its coefficients from the constant up. */
export function polynomial(a: readonly number[], x: number): number { let s = 0; for (let i = a.length - 1; i >= 0; i--) s = s * x + a[i]; return s; }

/** The rows that have the target and every feature, split by the seed. Rows with a gap are left out. */
export function regressionSplit(d: MlDataset, spec: RegressionSpec): Split {
  const at = [...spec.features, spec.target].map(id => columnIndex(d, id));
  return splitRows(rowsOf(d).flatMap((row, i) => at.every(j => row[j] !== null) ? [i] : []), spec.split);
}
function termsOf(d: MlDataset, spec: RegressionSpec, train: readonly number[]): Term[] {
  return spec.features.flatMap((id): Term[] => {
    const c = columnOf(d, id);
    if (c.type === 'number') return Array.from({ length: degreeOf(spec) }, (_, i) => ({ id: i ? `${id}^${i + 1}` : id, label: i ? `${c.label}${superscript(i + 1)}` : c.label, column: id, power: i + 1 }));
    if (c.type === 'text') throw new Error(`${id} is a text column, which a regression cannot use`);
    const at = columnIndex(d, id), seen = c.values.filter(v => train.some(r => rowsOf(d)[r][at] === v));
    return seen.slice(1).map(v => ({ id: `${id}=${v}`, label: `${c.label}＝${v}`, column: id, power: 1, value: v }));
  });
}
const termValue = (t: Term, cell: Cell) => t.value === undefined ? power(cell as number, t.power) : cell === t.value ? 1 : 0;
export const targetOf = (d: MlDataset, spec: RegressionSpec, row: number) => rowsOf(d)[row][columnIndex(d, spec.target)] as number;

/** The fitted weights of centred columns, by coordinate descent (lasso, elastic net), starting from `start`. */
function descendCoordinates(X: readonly (readonly number[])[], y: readonly number[], l1: number, l2: number, start?: readonly number[]): number[] {
  const n = X.length, p = X[0].length, w = start ? [...start] : new Array<number>(p).fill(0);
  const z = w.map((_, j) => { let s = 0; for (const row of X) s += row[j] * row[j]; return s / n; });
  const r = y.map((v, i) => { let s = v; for (let j = 0; j < p; j++) s -= X[i][j] * w[j]; return s; });
  const small = 1e-10 * (sd(y) || 1);
  for (let sweep = 0; sweep < 5000; sweep++) {
    let moved = 0;
    for (let j = 0; j < p; j++) {
      if (!(z[j] > 0)) continue;
      let rho = 0;
      for (let i = 0; i < n; i++) rho += X[i][j] * r[i];
      rho = rho / n + z[j] * w[j];
      const next = (rho > l1 ? rho - l1 : rho < -l1 ? rho + l1 : 0) / (z[j] + l2), change = next - w[j];
      if (change === 0) continue;
      for (let i = 0; i < n; i++) r[i] -= X[i][j] * change;
      w[j] = next;
      moved = Math.max(moved, Math.abs(change) * Math.sqrt(z[j]));
    }
    if (moved <= small) break;
  }
  return w;
}

/** The fit on `train` (by default the split's training rows); throws when the rows do not decide one. */
export function fitRegression(d: MlDataset, spec: RegressionSpec, train?: readonly number[], start?: readonly number[]): Fit {
  const split = regressionSplit(d, spec), rows = [...train ?? split.train].sort((a, b) => a - b), all = rowsOf(d);
  const terms = termsOf(d, spec, rows), cells = terms.map(t => columnIndex(d, t.column)), p = terms.length;
  const y = rows.map(r => targetOf(d, spec, r)), m = spec.model, bends = m.kind === 'ols' && degreeOf(spec) > 1;
  // A polynomial's least squares works on x itself: unless its terms are to be scaled, their own statistics are not
  // needed, and the learning curve makes 200 such fits at a time.
  const raw = bends && spec.scale === 'none' ? [] : rows.map(r => terms.map((t, j) => termValue(t, all[r][cells[j]])));
  const ybar = mean(y), yc = y.map(v => v - ybar);
  const column = (j: number) => raw.map(row => row[j]), used = raw.length ? terms : [];
  const means = used.map((_, j) => mean(column(j))), sds = used.map((_, j) => sd(column(j)));
  const scaled = (j: number) => spec.scale === 'standard' && terms[j].value === undefined;
  const center = terms.map((_, j) => scaled(j) ? means[j] : 0), spread = terms.map((_, j) => scaled(j) ? sds[j] || 1 : 1);
  if (m.kind === 'ols' && rows.length <= p) throw new Error(`least squares needs more than ${p} training rows for ${p} terms`);
  const dependent = () => new Error('the features repeat each other, or one never varies among the training rows');
  /** Weights of the terms themselves, as weights of the scaled terms. */
  const fitted = (weights: number[], intercept: number, smooth?: Fit['smooth']): Fit => ({ spec, split, terms, center, spread,
    weights: weights.map((w, j) => w * spread[j]), intercept: weights.reduce((s, w, j) => s + w * center[j], intercept), smooth });
  if (m.kind === 'ols') {
    if (bends) {
      const xs = rows.map(r => all[r][cells[0]] as number), lo = xs.reduce((a, b) => Math.min(a, b), Infinity), hi = xs.reduce((a, b) => Math.max(a, b), -Infinity);
      const mid = (lo + hi) / 2, half = (hi - lo) / 2;
      const a = half > 0 ? leastSquares(xs.map(x => powers((x - mid) / half, p)), y) : undefined;
      if (!a) throw dependent();
      // The same polynomial in x: Horner's rule, multiplying by (x − mid) / half.
      let c = [a[p]];
      for (let k = p - 1; k >= 0; k--) c = [...c, 0].map((_, i) => (i ? c[i - 1] / half : 0) - (i < c.length ? c[i] * mid / half : 0) + (i ? 0 : a[k]));
      return fitted(c.slice(1), c[0], { mid, half, a });
    }
    if (sds.some(s => !(s > 0))) throw dependent();
    const w = p ? leastSquares(raw.map(row => row.map((v, j) => (v - means[j]) / sds[j])), yc) : [];
    if (!w) throw dependent();
    const weights = w.map((v, j) => v / sds[j]);
    return fitted(weights, ybar - weights.reduce((s, v, j) => s + v * means[j], 0));
  }
  // Penalized: the weights of the terms as scaled, all columns centred so that the intercept is left out of the penalty.
  const X = raw.map(row => row.map((v, j) => (v - means[j]) / spread[j]));
  let w: number[] | undefined;
  if (m.kind === 'ridge') {
    const root = Math.sqrt(m.alpha);
    w = leastSquares([...X, ...terms.map((_, i) => terms.map((_, j) => i === j ? root : 0))], [...yc, ...terms.map(() => 0)]);
  } else {
    const ratio = m.kind === 'lasso' ? 1 : m.l1Ratio;
    w = descendCoordinates(X, yc, m.alpha * ratio, m.alpha * (1 - ratio), start);
  }
  if (!w) throw dependent();
  return { spec, split, terms, center, spread, weights: w, intercept: ybar - w.reduce((s, v, j) => s + v * (means[j] - center[j]) / spread[j], 0) };
}

/** The prediction for a feature table's row: a value for every feature column. */
export function predictWith(fit: Fit, cell: (column: string) => Cell): number {
  if (fit.smooth) return polynomial(fit.smooth.a, ((cell(fit.terms[0].column) as number) - fit.smooth.mid) / fit.smooth.half);
  return fit.terms.reduce((s, t, j) => s + fit.weights[j] * (termValue(t, cell(t.column)) - fit.center[j]) / fit.spread[j], fit.intercept);
}
export const predictRow = (d: MlDataset, fit: Fit, row: number) => predictWith(fit, id => rowsOf(d)[row][columnIndex(d, id)]);

export const METRICS = ['mse', 'rmse', 'mae', 'r2'] as const;
export type Metric = typeof METRICS[number];
export type RegressionScore = Record<Metric, number> & { n: number };
/** How far the predictions are from the truth; R² is 1 less the squared error over that of always saying the mean. */
export function errorsOf(truth: readonly number[], said: readonly number[]): RegressionScore {
  const mse = mean(truth.map((t, i) => (t - said[i]) * (t - said[i]))), m = mean(truth), spread = mean(truth.map(t => (t - m) * (t - m)));
  return { n: truth.length, mse, rmse: Math.sqrt(mse), mae: mean(truth.map((t, i) => Math.abs(t - said[i]))), r2: spread > 0 ? 1 - mse / spread : NaN };
}
export function scoreRows(d: MlDataset, fit: Fit, rows: readonly number[]): RegressionScore {
  const sorted = [...rows].sort((a, b) => a - b);
  return errorsOf(sorted.map(r => targetOf(d, fit.spec, r)), sorted.map(r => predictRow(d, fit, r)));
}
export const scorePart = (d: MlDataset, fit: Fit, part: Part) => scoreRows(d, fit, fit.split[part]);
/** The terms whose weight the penalty made exactly 0. */
export const droppedTerms = (fit: Fit) => fit.terms.filter((_, j) => fit.weights[j] === 0);

// ---- a line by hand, and gradient descent -------------------------------------------------------------------------
export const lineError = (xs: readonly number[], ys: readonly number[], slope: number, intercept: number) => mean(xs.map((x, i) => (slope * x + intercept - ys[i]) * (slope * x + intercept - ys[i])));
export interface DescentStep { slope: number; intercept: number; loss: number }
export const MAX_STEPS = 1000;
/** Beyond this the loss has run away: the rate is too large. */
const DIVERGED = 1e12;
/** Gradient descent on the mean squared error of a line, from slope 0 and intercept 0: step 0 and then each step. Stops early once the loss runs away. */
export function descend(xs: readonly number[], ys: readonly number[], rate: number, steps: number): DescentStep[] {
  const out: DescentStep[] = [{ slope: 0, intercept: 0, loss: lineError(xs, ys, 0, 0) }], first = out[0].loss;
  for (let t = 0; t < steps; t++) {
    const { slope, intercept } = out[out.length - 1];
    let gs = 0, gi = 0;
    for (let i = 0; i < xs.length; i++) { const e = slope * xs[i] + intercept - ys[i]; gs += e * xs[i]; gi += e; }
    const next = { slope: slope - rate * 2 * gs / xs.length, intercept: intercept - rate * 2 * gi / xs.length };
    const loss = lineError(xs, ys, next.slope, next.intercept);
    out.push({ ...next, loss });
    if (!(loss <= DIVERGED * (first + 1))) break;
  }
  return out;
}
export const diverged = (steps: readonly DescentStep[]) => !(steps[steps.length - 1].loss <= steps[0].loss);
/** A column's values less their mean, over their standard deviation. */
export function standardize(xs: readonly number[]): number[] { const m = mean(xs), s = sd(xs) || 1; return xs.map(x => (x - m) / s); }

// ---- what overfitting looks like ----------------------------------------------------------------------------------
const works = (d: MlDataset, spec: RegressionSpec) => !regressionProblems(d, spec).length;
export type PartErrors = Partial<Record<Part, number>>;
const partErrors = (d: MlDataset, fit: Fit): PartErrors => Object.fromEntries(PARTS.filter(p => fit.split[p].length).map(p => [p, scorePart(d, fit, p).mse]));
/** The MSE of every degree from 1, on each part. */
export function errorsByDegree(d: MlDataset, spec: RegressionSpec, max: number): { degree: number; errors: PartErrors }[] {
  return Array.from({ length: max }, (_, i) => ({ ...spec, degree: i + 1 })).filter(s => works(d, s)).map(s => ({ degree: s.degree, errors: partErrors(d, fitRegression(d, s)) }));
}
/** Splits the learning curve is drawn over: one split's curve jumps about, the median of many does not. */
export const CURVE_SPLITS = 20;
/** Training with the first few training rows, then more and more: the median MSE over CURVE_SPLITS splits (the seed, seed + 1, …). */
export function learningCurve(d: MlDataset, spec: RegressionSpec): { rows: number; train: number; test: number }[] {
  const total = regressionSplit(d, spec).train.length, least = degreeOf(spec) * spec.features.length + 2, sizes: number[] = [];
  for (let i = 0; i < 10; i++) { const n = Math.round(least + (total - least) * i / 9); if (n <= total && sizes[sizes.length - 1] !== n) sizes.push(n); }
  return sizes.flatMap(rows => {
    const train: number[] = [], test: number[] = [];
    for (let k = 0; k < CURVE_SPLITS; k++) {
      const split = regressionSplit(d, { ...spec, split: { ...spec.split, seed: spec.split.seed + k } }), some = split.train.slice(0, rows);
      try { const fit = fitRegression(d, spec, some); train.push(scoreRows(d, fit, some).mse); test.push(scoreRows(d, fit, split.test).mse); } catch { /* these few rows do not decide a fit */ }
    }
    return train.length > CURVE_SPLITS / 2 ? [{ rows, train: median(train), test: median(test) }] : [];
  });
}
/** The α values a lesson compares. */
export const ALPHAS = [0.001, 0.003, 0.01, 0.03, 0.1, 0.3, 1, 3, 10, 30, 100, 300, 1000];
/** The fit and its errors at every α, from the largest (so each one starts near its answer), returned smallest first. */
export function penaltyPath(d: MlDataset, spec: RegressionSpec): { alpha: number; fit: Fit; errors: PartErrors }[] {
  const model = spec.model;
  if (!isPenalized(model)) return [];
  let last: number[] | undefined;
  return [...ALPHAS].reverse().map(alpha => {
    const fit = fitRegression(d, { ...spec, model: { ...model, alpha } }, undefined, last);
    last = fit.weights;
    return { alpha, fit, errors: partErrors(d, fit) };
  }).reverse();
}

// ---- bias and variance ----------------------------------------------------------------------------------------------
export const SAMPLES = 20;
export interface Spread { grid: number[]; /** What the recipe makes the target from, without its noise. */ truth: number[]; curves: number[][]; average: number[]; bias2: number; variance: number; noise2: number }
/** The recipe a bias–variance view needs: a uniform feature, and a target that is a polynomial of it with noise. */
export function sampledFrom(d: MlDataset, spec: Pick<RegressionSpec, 'features' | 'target'>) {
  const x = d.recipe?.columns[spec.features[0]], y = d.recipe?.columns[spec.target];
  return spec.features.length === 1 && x?.kind === 'uniform' && y?.kind === 'polynomial' && y.of === spec.features[0] ? { recipe: d.recipe!, x, y } : undefined;
}
/** The same model on SAMPLES fresh tables from the dataset's recipe (seed + 1, + 2, …): how far their average is from the truth, and how far they are from their average. */
export function biasAndVariance(d: MlDataset, spec: RegressionSpec): Spread {
  const from = sampledFrom(d, spec);
  if (!from) throw new Error('needs a dataset made by a recipe: a uniform feature and a polynomial target of it');
  const { recipe, x, y } = from, grid = Array.from({ length: 41 }, (_, i) => x.min + (x.max - x.min) * i / 40);
  const curves = Array.from({ length: SAMPLES }, (_, i) => {
    const fresh: MlDataset = { ...d, recipe: { ...recipe, seed: recipe.seed + i + 1, edits: [], copies: [] } };
    const fit = fitRegression(fresh, spec, rowsOf(fresh).map((_, r) => r));
    return grid.map(v => predictWith(fit, () => v));
  });
  const average = grid.map((_, g) => mean(curves.map(c => c[g]))), truth = grid.map(v => polynomial(y.coefficients, v));
  return { grid, truth, curves, average, noise2: (y.noise ?? 0) * (y.noise ?? 0),
    bias2: mean(average.map((a, g) => (a - truth[g]) * (a - truth[g]))),
    variance: mean(grid.map((_, g) => mean(curves.map(c => (c[g] - average[g]) * (c[g] - average[g]))))) };
}

// ---- validation ---------------------------------------------------------------------------------------------------
/** Everything wrong with a regression on this dataset (empty when it can be fitted and scored). */
export function regressionProblems(d: MlDataset, spec: RegressionSpec): string[] {
  const problems: string[] = [], { test, validation = 0, seed } = spec.split, degree = degreeOf(spec), m = spec.model;
  for (const id of [...spec.features, spec.target]) if (!d.columns.some(c => c.id === id)) problems.push(`there is no column ${id}`);
  if (!spec.features.length || new Set(spec.features).size !== spec.features.length) problems.push('needs distinct features');
  if (spec.features.includes(spec.target)) problems.push(`the target ${spec.target} cannot be a feature`);
  if (problems.length) return problems;
  for (const id of spec.features) if (columnOf(d, id).type === 'text') problems.push(`${id} is a text column, which a regression cannot use`);
  if (columnOf(d, spec.target).type !== 'number') problems.push(`the target ${spec.target} must be a number column`);
  if (!isSeed(seed)) problems.push(`seed ${seed} must be an integer 0…4294967295`);
  if (!(test > 0) || !(validation >= 0) || !(test + validation < 1)) problems.push('the test share is above 0, the validation share at least 0, and together below 1');
  if (!Number.isInteger(degree) || degree < 1 || degree > MAX_DEGREE) problems.push(`the degree is 1…${MAX_DEGREE}`);
  else if (degree > 1 && (spec.features.length > 1 || columnOf(d, spec.features[0]).type !== 'number')) problems.push('a degree above 1 needs a single number feature');
  // Powers of a feature differ by orders of magnitude: unscaled, the penalty would be about their sizes alone.
  else if (degree > 1 && isPenalized(m) && spec.scale !== 'standard') problems.push('a penalized polynomial needs its terms scaled');
  if (isPenalized(m) && !(m.alpha > 0)) problems.push('α must be above 0');
  if (m.kind === 'elastic-net' && !(m.l1Ratio > 0 && m.l1Ratio < 1)) problems.push('the L1 ratio must be between 0 and 1');
  if (problems.length) return problems;
  const split = regressionSplit(d, spec);
  if (split.train.length < 2 || split.test.length < 2 || (validation > 0 && split.validation.length < 2)) return ['every part of the split needs at least two rows'];
  try { if (!fitRegression(d, spec).terms.length) return ['the features never vary among the training rows']; } catch (err) { return [(err as Error).message]; }
  return [];
}
