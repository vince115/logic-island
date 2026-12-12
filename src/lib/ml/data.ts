import { isSeed, mulberry32 } from '@/lib/llm/prng';
import { gaussian, MAX_DECIMALS, roundTo } from './strict';

/*
 * ME0 (ENG-ML1a): the small tables the machine-learning lessons work on. A dataset is written in the lesson (`rows`) or
 * made by a seeded recipe, so the server, the browser and the tests always see the same table. Every dataset is
 * illustrative: made-up names, no real person. A missing value is null.
 */
export type Cell = number | string | null;
export type MlColumn = { id: string; label: string } & (
  | { type: 'number'; unit?: string; /** Places shown (and rounded to, by a recipe); default 0. */ decimals?: number }
  /** `values` in their natural order, which ordinal encoding uses. */
  | { type: 'category'; values: string[] }
  /** Free text, its words apart by spaces (ENG-ML3a: the messages a naive Bayes classifier reads). Written in `rows`, never by a recipe. */
  | { type: 'text' }
);
/** A sum over earlier columns: a number column times its weight, or a category's own amount; plus normal noise. */
export interface LinearRecipe { intercept: number; terms: Record<string, number | Record<string, number>>; noise?: number }
/** How a recipe fills one column. Every row draws its columns in order, so a recipe may refer to earlier columns only. */
export type ColumnRecipe =
  | { kind: 'normal'; mean: number; sd: number; min?: number; max?: number }
  | { kind: 'uniform'; min: number; max: number }
  /** The row's number from 1 (a day, a week): rows in order of time (ME6). Draws nothing. */
  | { kind: 'row' }
  | { kind: 'pick'; weights: Record<string, number> }
  | ({ kind: 'linear'; min?: number; max?: number } & LinearRecipe)
  /** c₀ + c₁x + c₂x² + … of an earlier number column, plus normal noise (ME1: a curve for polynomial regression). */
  | { kind: 'polynomial'; of: string; coefficients: number[]; noise?: number }
  /** `above` when the linear sum is at least `at`, otherwise `below` (a label the features explain). */
  | ({ kind: 'threshold'; at: number; above: string; below: string } & LinearRecipe);
export interface Recipe {
  seed: number; count: number;
  columns: Record<string, ColumnRecipe>;
  /** Cells set afterwards: the missing values and entry errors a lesson wants found. `row` counts from 1. */
  edits?: { row: number; column: string; value: Cell }[];
  /** Rows replaced by a copy of another row (a record entered twice). Both count from 1. */
  copies?: { row: number; of: number }[];
}
export interface MlDataset {
  id: string; title: string; /** What a row is, and that the data is made up. */ note: string;
  columns: MlColumn[];
  rows?: Cell[][];
  recipe?: Recipe;
}

export const MAX_ROWS = 200, MAX_COLUMNS = 12;
export const decimalsOf = (c: MlColumn) => c.type === 'number' ? c.decimals ?? 0 : 0;
export const columnIndex = (d: MlDataset, id: string): number => {
  const i = d.columns.findIndex(c => c.id === id);
  if (i < 0) throw new Error(`dataset ${d.id} has no column ${id}`);
  return i;
};
export const columnOf = (d: MlDataset, id: string): MlColumn => d.columns[columnIndex(d, id)];
/** A number column, or an error that says so. */
export function numberColumn(d: MlDataset, id: string): MlColumn {
  const c = columnOf(d, id);
  if (c.type !== 'number') throw new Error(`column ${id} is not a number column`);
  return c;
}
export function categoryColumn(d: MlDataset, id: string): MlColumn & { type: 'category' } {
  const c = columnOf(d, id);
  if (c.type !== 'category') throw new Error(`column ${id} is not a category column`);
  return c;
}

const clamp = (x: number, min = -Infinity, max = Infinity) => x < min ? min : x > max ? max : x;

function made(d: MlDataset, r: Recipe): Cell[][] {
  const u = mulberry32(r.seed);
  const sum = (l: LinearRecipe, row: Cell[]) => {
    let s = l.intercept;
    for (const [id, w] of Object.entries(l.terms)) {
      const v = row[columnIndex(d, id)];
      s += typeof w === 'number' ? w * (v as number) : w[v as string];
    }
    // Drawn even without noise, so adding noise later does not move the other columns.
    const e = gaussian(u);
    return s + e * (l.noise ?? 0);
  };
  const cell = (c: MlColumn, row: Cell[], i: number): Cell => {
    const g = r.columns[c.id];
    switch (g.kind) {
      case 'row': return i + 1;
      case 'normal': return roundTo(clamp(g.mean + g.sd * gaussian(u), g.min, g.max), decimalsOf(c));
      case 'uniform': return roundTo(g.min + (g.max - g.min) * u(), decimalsOf(c));
      case 'polynomial': {
        const x = row[columnIndex(d, g.of)] as number;
        let s = 0;
        for (let i = g.coefficients.length - 1; i >= 0; i--) s = s * x + g.coefficients[i];
        return roundTo(s + gaussian(u) * (g.noise ?? 0), decimalsOf(c));
      }
      case 'linear': return roundTo(clamp(sum(g, row), g.min, g.max), decimalsOf(c));
      case 'threshold': return sum(g, row) >= g.at ? g.above : g.below;
      case 'pick': {
        const entries = Object.entries(g.weights), total = entries.reduce((t, [, w]) => t + w, 0);
        let x = u() * total;
        for (const [value, w] of entries) { if (x < w) return value; x -= w; }
        return entries[entries.length - 1][0];
      }
    }
  };
  const rows = Array.from({ length: r.count }, (_, i) => {
    const row: Cell[] = [];
    for (const c of d.columns) row.push(cell(c, row, i));
    return row;
  });
  for (const e of r.edits ?? []) rows[e.row - 1][columnIndex(d, e.column)] = e.value;
  for (const k of r.copies ?? []) rows[k.row - 1] = [...rows[k.of - 1]];
  return rows;
}

const cache = new WeakMap<MlDataset, Cell[][]>();
/** The dataset's rows (built once per dataset object). Do not change them. */
export function rowsOf(d: MlDataset): readonly (readonly Cell[])[] {
  let rows = cache.get(d);
  if (!rows) { rows = d.rows ?? made(d, d.recipe!); cache.set(d, rows); }
  return rows;
}

/** A cell as the page shows it. */
export function shownCell(c: MlColumn, v: Cell): string {
  if (v === null) return '（缺）';
  return typeof v === 'number' ? v.toFixed(decimalsOf(c)) : v;
}

function recipeProblems(d: MlDataset, r: Recipe): string[] {
  const problems: string[] = [];
  if (!isSeed(r.seed)) problems.push(`seed ${r.seed} must be an integer 0…4294967295`);
  if (!Number.isInteger(r.count) || r.count < 1 || r.count > MAX_ROWS) { problems.push(`a recipe makes 1…${MAX_ROWS} rows`); return problems; }
  for (const id of Object.keys(r.columns)) if (!d.columns.some(c => c.id === id)) problems.push(`the recipe fills ${id}, which is not a column`);
  d.columns.forEach((c, at) => {
    const g = r.columns[c.id];
    if (c.type === 'text') { problems.push(`column ${c.id} is a text column, which a recipe cannot fill`); return; }
    if (!g) { problems.push(`the recipe does not fill ${c.id}`); return; }
    if ((g.kind === 'pick' || g.kind === 'threshold') !== (c.type === 'category')) { problems.push(`column ${c.id} is a ${c.type} column, so it cannot be filled by ${g.kind}`); return; }
    if (g.kind === 'pick') {
      const w = Object.entries(g.weights);
      if (!w.length || w.some(([v, x]) => !(x > 0) || !(c.type === 'category' && c.values.includes(v)))) problems.push(`column ${c.id}: weights must be positive and for its own values`);
    }
    if (g.kind === 'normal' && !(g.sd >= 0)) problems.push(`column ${c.id}: the standard deviation must not be negative`);
    if (g.kind === 'uniform' && !(g.max > g.min)) problems.push(`column ${c.id}: max must be above min`);
    if (g.kind === 'polynomial') {
      const j = d.columns.findIndex(x => x.id === g.of);
      if (j < 0 || j >= at || d.columns[j].type !== 'number') problems.push(`column ${c.id} is a polynomial of ${g.of}, which is not an earlier number column`);
      if (!g.coefficients.length || g.coefficients.some(k => !Number.isFinite(k)) || !((g.noise ?? 0) >= 0)) problems.push(`column ${c.id} needs coefficients, and noise of at least 0`);
    }
    if (g.kind === 'threshold' && c.type === 'category' && (!c.values.includes(g.above) || !c.values.includes(g.below))) problems.push(`column ${c.id}: ${g.above} and ${g.below} must be among its values`);
    if (g.kind === 'linear' || g.kind === 'threshold') for (const [id, w] of Object.entries(g.terms)) {
      const j = d.columns.findIndex(x => x.id === id), t = d.columns[j];
      if (j < 0 || j >= at) problems.push(`column ${c.id} depends on ${id}, which is not an earlier column`);
      else if ((typeof w === 'number') !== (t.type === 'number')) problems.push(`column ${c.id}: ${id} is a ${t.type} column, so its term is ${t.type === 'number' ? 'a weight' : 'an amount per value'}`);
      else if (t.type === 'category' && t.values.some(v => typeof (w as Record<string, number>)[v] !== 'number')) problems.push(`column ${c.id}: the term ${id} needs an amount for every value`);
    }
  });
  const inRange = (row: number) => Number.isInteger(row) && row >= 1 && row <= r.count;
  for (const e of r.edits ?? []) if (!inRange(e.row) || !d.columns.some(c => c.id === e.column)) problems.push(`the edit of row ${e.row}, column ${e.column} is outside the table`);
  for (const k of r.copies ?? []) if (!inRange(k.row) || !inRange(k.of) || k.row === k.of) problems.push(`row ${k.row} cannot copy row ${k.of}`);
  return problems;
}

/** Everything wrong with a dataset (empty when it is sound). */
export function datasetProblems(d: MlDataset): string[] {
  const problems: string[] = [];
  if (!d.title.trim() || !d.note.trim()) problems.push('needs a title and a note');
  if (!d.columns.length || d.columns.length > MAX_COLUMNS) problems.push(`needs 1…${MAX_COLUMNS} columns`);
  if (new Set(d.columns.map(c => c.id)).size !== d.columns.length || new Set(d.columns.map(c => c.label)).size !== d.columns.length) problems.push('column ids and labels must be distinct');
  for (const c of d.columns) {
    if (!c.id.trim() || !c.label.trim()) problems.push('a column needs an id and a label');
    if (c.type === 'number' && (!Number.isInteger(decimalsOf(c)) || decimalsOf(c) < 0 || decimalsOf(c) > MAX_DECIMALS)) problems.push(`column ${c.id}: decimals must be 0…${MAX_DECIMALS}`);
    if (c.type === 'category' && (!c.values.length || new Set(c.values).size !== c.values.length)) problems.push(`column ${c.id} needs distinct values`);
  }
  if (!d.rows === !d.recipe) problems.push('needs either rows or a recipe');
  if (problems.length) return problems;
  if (d.recipe) problems.push(...recipeProblems(d, d.recipe));
  else if (!d.rows!.length || d.rows!.length > MAX_ROWS) problems.push(`needs 1…${MAX_ROWS} rows`);
  if (problems.length) return problems;
  rowsOf(d).forEach((row, i) => {
    if (row.length !== d.columns.length) { problems.push(`row ${i + 1} has ${row.length} cells for ${d.columns.length} columns`); return; }
    row.forEach((v, j) => {
      const c = d.columns[j];
      if (v === null) return;
      if (c.type === 'number' ? typeof v !== 'number' || !Number.isFinite(v) : typeof v !== 'string' || (c.type === 'category' ? !c.values.includes(v) : !v.trim())) problems.push(`row ${i + 1}: ${JSON.stringify(v)} does not belong in column ${c.id}`);
    });
  });
  return problems;
}

// ---- choosing rows ------------------------------------------------------------------------------------------------
export interface Condition { column: string; op: '=' | '≠' | '<' | '≤' | '>' | '≥'; value: number | string }
/** The 0-based indices of the rows that meet every condition (a missing value meets none). */
export function rowsWhere(d: MlDataset, where: readonly Condition[] = []): number[] {
  const tests = where.map(w => {
    const c = columnOf(d, w.column), at = columnIndex(d, w.column);
    if ((c.type === 'number') !== (typeof w.value === 'number')) throw new Error(`column ${w.column} is a ${c.type} column, but the condition compares it with ${JSON.stringify(w.value)}`);
    if (c.type !== 'number' && w.op !== '=' && w.op !== '≠') throw new Error(`column ${w.column} is a ${c.type} column, so it is compared with = or ≠`);
    return (row: readonly Cell[]) => {
      const v = row[at];
      if (v === null) return false;
      switch (w.op) {
        case '=': return v === w.value;
        case '≠': return v !== w.value;
        case '<': return v < w.value;
        case '≤': return v <= w.value;
        case '>': return v > w.value;
        case '≥': return v >= w.value;
      }
    };
  });
  return rowsOf(d).flatMap((row, i) => tests.every(t => t(row)) ? [i] : []);
}
