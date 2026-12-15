/*
 * ENG-DL4 (docs/curriculum/DL4A_TRAINING_LOOP_OPTIMIZERS.md §2.3): batch and layer normalization of a small table, whose
 * rows are data and whose columns are features, with the divisors PyTorch uses: n for what is normalized now, n − 1 for
 * the variance batch normalization keeps for later.
 */
/** columns: batch normalization, every feature over the batch; rows: layer normalization, every row over its own features. */
export const NORM_WAYS = ['columns', 'rows'] as const;
export type NormWay = typeof NORM_WAYS[number];
export const MAX_NORM_ROWS = 8, MAX_NORM_FEATURES = 6, NORM_EPS = 1e-5, NORM_MOMENTUM = 0.1;
export type Rows = readonly (readonly number[])[];

export const normProblems = (rows: Rows): string[] => [
  ...rows.length >= 2 && rows.length <= MAX_NORM_ROWS ? [] : [`2…${MAX_NORM_ROWS} rows: one number has no spread`],
  ...rows[0]?.length >= 2 && rows[0].length <= MAX_NORM_FEATURES && rows.every(r => r.length === rows[0].length) ? [] : [`2…${MAX_NORM_FEATURES} features, the same in every row`],
  ...rows.flat().every(Number.isFinite) ? [] : ['every value is a number']];

export interface Spread { mean: number; /** The squared distances from the mean, added up and divided by n, or by n − 1. */ variance: number }
export function spreadOf(values: readonly number[], divisor: 'n' | 'n-1' = 'n'): Spread {
  const n = values.length, mean = values.reduce((s, v) => s + v, 0) / n;
  return { mean, variance: values.reduce((s, v) => s + (v - mean) * (v - mean), 0) / (divisor === 'n' ? n : n - 1) };
}
const columnsOf = (rows: Rows) => rows[0].map((_, j) => rows.map(r => r[j]));
/** ε keeps the divisor above 0 where every value is the same. */
const placed = (v: number, { mean, variance }: Spread, scale: number, shift: number) => (v - mean) / Math.sqrt(variance + NORM_EPS) * scale + shift;
export interface Normed { /** One for every column, or one for every row. */ spreads: Spread[]; out: number[][] }
/** Then multiplied by `scale` and moved by `shift`, the two numbers a layer learns for every feature; here one pair for all. */
export function normalized(rows: Rows, way: NormWay, scale = 1, shift = 0): Normed {
  const spreads = (way === 'columns' ? columnsOf(rows) : rows).map(v => spreadOf(v));
  return { spreads, out: rows.map((r, i) => r.map((v, j) => placed(v, spreads[way === 'columns' ? j : i], scale, shift))) };
}
/** What batch normalization keeps for later: mean 0 and variance 1 at first, then a tenth of every batch's. */
export const atStart = (features: number): Spread[] => Array.from({ length: features }, () => ({ mean: 0, variance: 1 }));
export function afterBatch(kept: readonly Spread[], rows: Rows): Spread[] {
  return columnsOf(rows).map((values, j) => { const now = spreadOf(values, 'n-1'); return { mean: (1 - NORM_MOMENTUM) * kept[j].mean + NORM_MOMENTUM * now.mean, variance: (1 - NORM_MOMENTUM) * kept[j].variance + NORM_MOMENTUM * now.variance }; });
}
/** `batches`, again and again from the first, `times` of them in all. */
export const afterBatches = (batches: readonly Rows[], times: number): Spread[] => Array.from({ length: times }, (_, k) => batches[k % batches.length]).reduce<Spread[]>(afterBatch, atStart(batches[0][0].length));
/** One row by what was kept: how the layer answers when it is used, whatever else is in the batch. */
export const byKept = (row: readonly number[], kept: readonly Spread[]): number[] => row.map((v, j) => placed(v, kept[j], 1, 0));
