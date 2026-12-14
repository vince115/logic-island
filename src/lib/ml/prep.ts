import { isSeed, mulberry32 } from '@/lib/llm/prng';
import { columnIndex, columnOf, rowsOf, type Cell, type MlColumn, type MlDataset } from './data';
import { duplicateRows, mean, median, sd } from './stats';

/*
 * ME0: preparing a table for training, step by step: drop repeated rows, split with a seed, fill in or drop missing
 * values, scale numbers, encode categories; then score a simple model, so that the effect of a step shows as a number.
 * `fitOn: 'all'` learns the fills and scales from every row, test rows included: the data leak the lessons warn about.
 */
export interface PrepSpec {
  features: string[];
  target: string;
  split: { test: number; validation?: number; seed: number };
  dropDuplicates?: boolean;
  /** drop: rows with a missing feature are dropped; otherwise numbers get the mean or median, categories the most common value. */
  missing: 'drop' | 'mean' | 'median';
  scale: 'none' | 'standard' | 'minmax';
  encode: 'one-hot' | 'ordinal';
  fitOn: 'train' | 'all';
  model: { kind: 'baseline' } | { kind: 'knn'; k: number };
}
export const PARTS = ['train', 'validation', 'test'] as const;
export type Part = typeof PARTS[number];
export type Split = Record<Part, number[]>;

/** The rows in a seeded random order (Fisher–Yates), cut into test, validation and training rows. */
export function splitRows(rows: readonly number[], spec: PrepSpec['split']): Split {
  const order = [...rows], u = mulberry32(spec.seed);
  for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(u() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  const test = Math.round(order.length * spec.test), validation = Math.round(order.length * (spec.validation ?? 0));
  return { test: order.slice(0, test), validation: order.slice(test, test + validation), train: order.slice(test + validation) };
}

/** What one feature learned from the rows it was fitted on. */
export type Fitted =
  | { column: string; type: 'number'; /** What a missing value becomes. */ fill: number; /** Subtracted, then divided by. */ center: number; spread: number }
  | { column: string; type: 'category'; fill: string; categories: string[] };
export interface Prepared {
  split: Split;
  fitted: Fitted[];
  /** The feature columns after encoding: a number column, an ordinal code, or one column per category. */
  columns: { id: string; label: string }[];
  /** Each kept row's features, as numbers. */
  x: Map<number, number[]>;
  y: Map<number, Cell>;
  /** Rows left out, and why. */
  dropped: { row: number; why: 'duplicate' | 'missing-target' | 'missing-feature' }[];
}

/** The most common value; on a tie, the first in the column's order. */
const common = (values: readonly Cell[], order: readonly string[]): string => {
  let best = order[0], most = 0;
  for (const v of order) { const n = values.filter(x => x === v).length; if (n > most) { best = v; most = n; } }
  return best;
};

/** What a feature learns from these values of it: the fill, then (for numbers) the scale of the filled values. */
export function fitColumn(c: MlColumn, values: readonly Cell[], spec: Pick<PrepSpec, 'missing' | 'scale'>): Fitted {
  if (c.type === 'category') return { column: c.id, type: 'category', fill: common(values, c.values), categories: c.values.filter(v => values.includes(v)) };
  const known = values.filter((v): v is number => typeof v === 'number');
  const fill = spec.missing === 'median' ? median(known) : mean(known);
  // As in scikit-learn's pipelines: the missing values are filled first, then the scale is learned.
  const filled = values.map(v => typeof v === 'number' ? v : fill);
  if (spec.scale === 'none') return { column: c.id, type: 'number', fill, center: 0, spread: 1 };
  if (spec.scale === 'standard') return { column: c.id, type: 'number', fill, center: mean(filled), spread: sd(filled) || 1 };
  let lo = filled[0], hi = filled[0];
  for (const v of filled) { if (v < lo) lo = v; if (v > hi) hi = v; }
  return { column: c.id, type: 'number', fill, center: lo, spread: hi - lo || 1 };
}

export function prepare(d: MlDataset, spec: PrepSpec): Prepared {
  const rows = rowsOf(d), at = (id: string) => columnIndex(d, id);
  const dropped: Prepared['dropped'] = [], repeated = new Set(spec.dropDuplicates ? duplicateRows(d) : []);
  const kept: number[] = [];
  for (let row = 0; row < rows.length; row++) {
    const why = repeated.has(row) ? 'duplicate' : rows[row][at(spec.target)] === null ? 'missing-target'
      : spec.missing === 'drop' && spec.features.some(f => rows[row][at(f)] === null) ? 'missing-feature' : undefined;
    if (why) dropped.push({ row, why }); else kept.push(row);
  }
  const split = splitRows(kept, spec.split);
  // Fitted in table order, so the sums do not depend on the shuffle.
  const source = [...spec.fitOn === 'all' ? kept : split.train].sort((a, b) => a - b);
  const fitted = spec.features.map(f => fitColumn(columnOf(d, f), source.map(r => rows[r][at(f)]), spec));
  const columns = fitted.flatMap(f => {
    const label = columnOf(d, f.column).label;
    return f.type === 'number' || spec.encode === 'ordinal' ? [{ id: f.column, label }] : f.categories.map(v => ({ id: `${f.column}=${v}`, label: `${label}＝${v}` }));
  });
  const x = new Map(kept.map(row => [row, fitted.flatMap(f => {
    const raw = rows[row][at(f.column)];
    if (f.type === 'number') return [((typeof raw === 'number' ? raw : f.fill) - f.center) / f.spread];
    const v = typeof raw === 'string' ? raw : f.fill;
    // A category the fit never saw has no column (all zeros), or the code −1.
    return spec.encode === 'ordinal' ? [f.categories.indexOf(v)] : f.categories.map(k => k === v ? 1 : 0);
  })]));
  return { split, fitted, columns, x, y: new Map(kept.map(row => [row, rows[row][at(spec.target)]])), dropped };
}

/** The k training rows nearest to `x` (Euclidean distance; on a tie, the earlier row in the table). */
function nearest(p: Prepared, train: readonly number[], x: readonly number[], k: number): number[] {
  const best: { row: number; distance: number }[] = [];
  for (const row of train) {
    const t = p.x.get(row)!;
    let distance = 0;
    for (let j = 0; j < x.length; j++) distance += (x[j] - t[j]) * (x[j] - t[j]);
    let i = best.length;
    while (i > 0 && (best[i - 1].distance > distance || (best[i - 1].distance === distance && best[i - 1].row > row))) i--;
    if (i < k) { best.splice(i, 0, { row, distance }); if (best.length > k) best.pop(); }
  }
  return best.map(b => b.row);
}

/** The model's prediction for a row. */
export function predict(d: MlDataset, spec: PrepSpec, p: Prepared, row: number): Cell {
  const target = columnOf(d, spec.target);
  const from = spec.model.kind === 'baseline' ? p.split.train : nearest(p, p.split.train, p.x.get(row)!, spec.model.k);
  const values = from.map(r => p.y.get(r)!);
  if (target.type === 'number') return mean(values as number[]);
  if (spec.model.kind === 'baseline') return common(values, (target as MlColumn & { type: 'category' }).values);
  // k-NN votes; on a tie, the class of the nearest of the tied neighbours.
  let best: Cell = null, most = 0;
  for (const v of values) { const n = values.filter(o => o === v).length; if (n > most) { best = v; most = n; } }
  return best;
}

export interface Score { metric: 'accuracy' | 'mae'; value: number; n: number; correct?: number }
/** The model's score on a part: the share right for a category target, the mean absolute error for a number. */
export function score(d: MlDataset, spec: PrepSpec, part: Part, p: Prepared = prepare(d, spec)): Score {
  const rows = [...p.split[part]].sort((a, b) => a - b), numeric = columnOf(d, spec.target).type === 'number';
  const pairs = rows.map(r => ({ truth: p.y.get(r)!, said: predict(d, spec, p, r) }));
  if (numeric) return { metric: 'mae', value: mean(pairs.map(q => Math.abs((q.truth as number) - (q.said as number)))), n: rows.length };
  const correct = pairs.filter(q => q.truth === q.said).length;
  return { metric: 'accuracy', value: rows.length ? correct / rows.length : NaN, n: rows.length, correct };
}

/** Everything wrong with a preparation of this dataset. */
export function prepProblems(d: MlDataset, spec: PrepSpec): string[] {
  const problems: string[] = [], { test, validation = 0, seed } = spec.split;
  for (const id of [...spec.features, spec.target]) if (!d.columns.some(c => c.id === id)) problems.push(`there is no column ${id}`);
  if (!spec.features.length || new Set(spec.features).size !== spec.features.length) problems.push('needs distinct features');
  if (spec.features.includes(spec.target)) problems.push(`the target ${spec.target} cannot be a feature`);
  for (const c of d.columns) if (c.type === 'text' && [...spec.features, spec.target].includes(c.id)) problems.push(`${c.id} is a text column, which the preparation cannot use`);
  if (!isSeed(seed)) problems.push(`seed ${seed} must be an integer 0…4294967295`);
  if (!(test > 0) || !(validation >= 0) || !(test + validation < 1)) problems.push('the test share is above 0, the validation share at least 0, and together below 1');
  if (problems.length) return problems;
  const { split } = prepare(d, spec);
  if (!split.train.length || !split.test.length || (validation > 0 && !split.validation.length)) problems.push('every part of the split needs at least one row');
  const k = spec.model.kind === 'knn' ? spec.model.k : 1;
  if (!Number.isInteger(k) || k < 1 || k > split.train.length) problems.push(`k must be 1…${split.train.length} (the training rows)`);
  // Number features with no known value among the training rows would have nothing to fill with.
  const rows = rowsOf(d);
  for (const f of spec.features) if (!split.train.some(r => rows[r][columnIndex(d, f)] !== null)) problems.push(`feature ${f} has no known value among the training rows`);
  return problems;
}
