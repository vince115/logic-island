import { categoryColumn, columnIndex, numberColumn, rowsOf, rowsWhere, type MlDataset } from './data';

/*
 * ME0: descriptive statistics, as NumPy and pandas define them: quantiles interpolate linearly, the standard deviation
 * divides by n (NumPy, StandardScaler) and the sample standard deviation by n − 1 (pandas). Missing values are left out.
 */
/** The numbers of a column (missing ones left out) in the given rows, with their row index. */
export function valuesOf(d: MlDataset, column: string, rows: readonly number[] = rowsWhere(d)): { row: number; value: number }[] {
  numberColumn(d, column);
  const at = columnIndex(d, column), all = rowsOf(d);
  return rows.flatMap(row => { const value = all[row][at]; return typeof value === 'number' ? [{ row, value }] : []; });
}
export const numbers = (d: MlDataset, column: string, rows?: readonly number[]) => valuesOf(d, column, rows).map(v => v.value);

export const sum = (xs: readonly number[]) => { let s = 0; for (const x of xs) s += x; return s; };
export const mean = (xs: readonly number[]) => xs.length ? sum(xs) / xs.length : NaN;
const sorted = (xs: readonly number[]) => [...xs].sort((a, b) => a - b);
/** The q-quantile (0…1), interpolated between the two nearest values. */
export function quantile(xs: readonly number[], q: number): number {
  if (!xs.length) return NaN;
  const s = sorted(xs), at = (s.length - 1) * q, i = Math.floor(at);
  return i + 1 < s.length ? s[i] + (s[i + 1] - s[i]) * (at - i) : s[i];
}
export const median = (xs: readonly number[]) => quantile(xs, 0.5);
const squares = (xs: readonly number[]) => { const m = mean(xs); return sum(xs.map(x => (x - m) * (x - m))); };
export const sd = (xs: readonly number[]) => xs.length ? Math.sqrt(squares(xs) / xs.length) : NaN;
export const sampleSd = (xs: readonly number[]) => xs.length > 1 ? Math.sqrt(squares(xs) / (xs.length - 1)) : NaN;
const least = (xs: readonly number[]) => xs.length ? sorted(xs)[0] : NaN;
const most = (xs: readonly number[]) => xs.length ? sorted(xs)[xs.length - 1] : NaN;

export const STATS = ['count', 'missing', 'sum', 'mean', 'median', 'sd', 'sample-sd', 'min', 'q1', 'q3', 'max', 'range', 'iqr'] as const;
export type Stat = typeof STATS[number];
/** One statistic of a column over some rows; NaN when there is nothing to compute it from. */
export function stat(d: MlDataset, column: string, which: Stat, rows: readonly number[] = rowsWhere(d)): number {
  if (which === 'missing') { const at = columnIndex(d, column), all = rowsOf(d); return rows.filter(r => all[r][at] === null).length; }
  if (which === 'count') { const at = columnIndex(d, column), all = rowsOf(d); return rows.filter(r => all[r][at] !== null).length; }
  const xs = numbers(d, column, rows);
  switch (which) {
    case 'sum': return sum(xs);
    case 'mean': return mean(xs);
    case 'median': return median(xs);
    case 'sd': return sd(xs);
    case 'sample-sd': return sampleSd(xs);
    case 'min': return least(xs);
    case 'max': return most(xs);
    case 'q1': return quantile(xs, 0.25);
    case 'q3': return quantile(xs, 0.75);
    case 'range': return most(xs) - least(xs);
    case 'iqr': return quantile(xs, 0.75) - quantile(xs, 0.25);
  }
}

/** Pearson's correlation of two columns, over the rows that have both; NaN when either never varies. */
export function correlation(d: MlDataset, x: string, y: string, rows: readonly number[] = rowsWhere(d)): number {
  const pairs = pairsOf(d, x, y, rows), mx = mean(pairs.map(p => p.x)), my = mean(pairs.map(p => p.y));
  let xy = 0, xx = 0, yy = 0;
  for (const p of pairs) { const a = p.x - mx, b = p.y - my; xy += a * b; xx += a * a; yy += b * b; }
  return xx > 0 && yy > 0 ? xy / (Math.sqrt(xx) * Math.sqrt(yy)) : NaN;
}
/** The rows that have both values. */
export function pairsOf(d: MlDataset, x: string, y: string, rows: readonly number[] = rowsWhere(d)): { row: number; x: number; y: number }[] {
  const ys = new Map(valuesOf(d, y, rows).map(v => [v.row, v.value]));
  return valuesOf(d, x, rows).flatMap(v => { const b = ys.get(v.row); return b === undefined ? [] : [{ row: v.row, x: v.value, y: b }]; });
}

export interface Bin { from: number; to: number; count: number }
export const MAX_BINS = 30;
/** Equal-width bins from the least to the greatest value; a bin includes its left edge, the last one its right edge too. */
export function histogram(xs: readonly number[], bins: number): Bin[] {
  if (!xs.length || !Number.isInteger(bins) || bins < 1 || bins > MAX_BINS) return [];
  const lo = least(xs), hi = most(xs);
  if (lo === hi) return [{ from: lo, to: hi, count: xs.length }];
  const width = (hi - lo) / bins;
  const out = Array.from({ length: bins }, (_, i): Bin => ({ from: lo + i * width, to: i === bins - 1 ? hi : lo + (i + 1) * width, count: 0 }));
  for (const x of xs) {
    let i = Math.min(bins - 1, Math.floor((x - lo) / width));
    // Keep the rule exact at the edges the page shows, whatever the division rounded to.
    if (i > 0 && x < out[i].from) i--; else if (i < bins - 1 && x >= out[i].to) i++;
    out[i].count++;
  }
  return out;
}

export interface BoxPlot { n: number; q1: number; median: number; q3: number; iqr: number; lowFence: number; highFence: number; low: number; high: number; outliers: { row: number; value: number }[] }
/** Tukey's box plot: whiskers end at the last values within 1.5 IQR of the box; values beyond the fences are outliers. */
export function boxPlot(values: readonly { row: number; value: number }[]): BoxPlot | undefined {
  if (!values.length) return undefined;
  const xs = values.map(v => v.value), q1 = quantile(xs, 0.25), q3 = quantile(xs, 0.75), iqr = q3 - q1;
  const lowFence = q1 - 1.5 * iqr, highFence = q3 + 1.5 * iqr;
  const inside = xs.filter(x => x >= lowFence && x <= highFence);
  return { n: xs.length, q1, median: median(xs), q3, iqr, lowFence, highFence, low: least(inside), high: most(inside), outliers: values.filter(v => v.value < lowFence || v.value > highFence) };
}

/** How often each value of a category column appears, in the column's own order. */
export function counts(d: MlDataset, column: string, rows: readonly number[] = rowsWhere(d)): { value: string; count: number }[] {
  const c = categoryColumn(d, column), at = columnIndex(d, column), all = rowsOf(d);
  return c.values.map(value => ({ value, count: rows.filter(r => all[r][at] === value).length }));
}
/** The most common value; on a tie, the first in the column's order. */
export function mostCommon(d: MlDataset, column: string, rows?: readonly number[]): string | undefined {
  let best: { value: string; count: number } | undefined;
  for (const c of counts(d, column, rows)) if (c.count > (best?.count ?? 0)) best = c;
  return best?.value;
}
/** The rows of each value of a category column, in the column's order (values no row has are left out). */
export function groupsOf(d: MlDataset, by: string, rows: readonly number[] = rowsWhere(d)): { value: string; rows: number[] }[] {
  const c = categoryColumn(d, by), at = columnIndex(d, by), all = rowsOf(d);
  return c.values.map(value => ({ value, rows: rows.filter(r => all[r][at] === value) })).filter(g => g.rows.length);
}
/** The rows (0-based) that repeat an earlier row cell for cell. */
export function duplicateRows(d: MlDataset): number[] {
  const seen = new Set<string>();
  return rowsOf(d).flatMap((row, i) => { const key = JSON.stringify(row); if (seen.has(key)) return [i]; seen.add(key); return []; });
}
