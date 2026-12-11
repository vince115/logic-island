import { isSeed } from '@/lib/llm/prng';
import { columnIndex, decimalsOf, rowsOf, type Cell, type MlColumn, type MlDataset } from './data';
import { splitRows, type PrepSpec, type Split } from './prep';
import { fitRegression, regressionProblems, scorePart, type RegressionSpec } from './regression';
import { correlation, mean, quantile } from './stats';
import { MAX_DECIMALS } from './strict';

/*
 * ME4 (ENG-ML6a, docs/curriculum/ML6A_FEATURE_EXPLORER.md): feature engineering. A feature set adds columns to a table,
 * step by step: parts of a date, counts and words of a text, bins of a number, products of two factors, and a category's
 * target mean (target encoding). What a step learns from the data (bin edges, category means) comes from the training
 * rows only, unless `fitOn` is 'all', which is the leak a lesson shows. The result is a table like any other, so every
 * query and model works on the new columns; and two ways to choose features, by correlation and step by step.
 */
export type DatePart = 'month' | 'weekday' | 'weekend';
/** A number column, or `column=value`: 1 where a category (or text) column has the value, otherwise 0. */
export type Factor = string;
export type FeatureStep = { id: string; label: string } & (
  /** A text column of dates written YYYY-MM-DD. */
  | { kind: 'date'; from: string; part: DatePart }
  /** How many words (apart by spaces) a text column has. */
  | { kind: 'words'; from: string }
  /** Whether one of a text's words is `word`. */
  | { kind: 'contains'; from: string; word: string }
  /** A number column cut into `bins` groups: of equal width between the least and the greatest, or of about equal counts (quantiles). */
  | { kind: 'bins'; from: string; method: 'width' | 'quantile'; bins: number }
  | { kind: 'product'; of: [Factor, Factor] }
  /** A category's mean of the target, pulled towards the mean of every row by `smoothing` rows' worth of it. */
  | { kind: 'target'; from: string; smoothing: number }
);
export interface FeatureSet {
  target: string;
  split: PrepSpec['split'];
  /** train: bins and target means come from the training rows; all: from every row, test rows too (a leak). */
  fitOn: 'train' | 'all';
  steps: FeatureStep[];
}
export const WEEKDAYS = ['週一', '週二', '週三', '週四', '週五', '週六', '週日'];
export const WEEKEND = ['平日', '週末'];
export const CONTAINS = ['沒有', '有'];
export const binName = (i: number) => `第${i + 1}組`;
export const MAX_FEATURE_COLUMNS = 16, MIN_BINS = 2, MAX_FEATURE_BINS = 10;

// ---- dates --------------------------------------------------------------------------------------------------------
/** Days since 1970-01-01 of a date of the proleptic Gregorian calendar, by integer arithmetic (no date object, so no time zone). */
export function dayNumber(year: number, month: number, day: number): number {
  const y = month <= 2 ? year - 1 : year, era = Math.floor(y / 400), yoe = y - era * 400;
  const doy = Math.floor((153 * (month + (month > 2 ? -3 : 9)) + 2) / 5) + day - 1;
  return era * 146097 + yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy - 719468;
}
const leap = (y: number) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
const MONTH_DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
/** A date written YYYY-MM-DD, or undefined when it is not one. */
export function readDay(text: string): { year: number; month: number; day: number } | undefined {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text.trim());
  if (!m) return undefined;
  const [year, month, day] = [Number(m[1]), Number(m[2]), Number(m[3])];
  if (month < 1 || month > 12 || day < 1 || day > MONTH_DAYS[month - 1] + (month === 2 && leap(year) ? 1 : 0)) return undefined;
  return { year, month, day };
}
/** Monday 0 … Sunday 6, as pandas' dt.day_of_week; 1970-01-01 was a Thursday. */
export const weekdayOf = (year: number, month: number, day: number) => ((dayNumber(year, month, day) + 3) % 7 + 7) % 7;

// ---- what a step learns -------------------------------------------------------------------------------------------
/** The edges e₀ < e₁ < … < e_k of `bins` groups over the values; undefined when two of them coincide. */
export function binEdges(values: readonly number[], method: 'width' | 'quantile', bins: number): number[] | undefined {
  if (!values.length) return undefined;
  let lo = values[0], hi = values[0];
  for (const v of values) { if (v < lo) lo = v; if (v > hi) hi = v; }
  const edges = Array.from({ length: bins + 1 }, (_, i) => i === 0 ? lo : i === bins ? hi : method === 'width' ? lo + (hi - lo) * i / bins : quantile(values, i / bins));
  for (let i = 1; i < edges.length; i++) if (!(edges[i] > edges[i - 1])) return undefined;
  return edges;
}
/** The group (from 0) of a value: [eᵢ, eᵢ₊₁), the last one closed; below the first edge the first, above the last the last. */
export function binOf(edges: readonly number[], x: number): number {
  let i = 0;
  for (let j = 1; j < edges.length - 1; j++) if (x >= edges[j]) i = j;
  return i;
}
export interface Encoding { overall: number; smoothing: number; table: { value: string; n: number; mean: number; encoded: number }[] }
/** A category's value: (its targets' sum + m × the overall mean) / (its count + m); a category never seen gets the overall mean. */
export function encodingOf(values: readonly string[], categories: readonly string[], targets: readonly number[], smoothing: number): Encoding {
  const overall = mean(targets);
  const table = categories.map(value => {
    let n = 0, sum = 0;
    values.forEach((v, i) => { if (v === value) { n++; sum += targets[i]; } });
    return { value, n, mean: n ? sum / n : NaN, encoded: n + smoothing > 0 ? (sum + smoothing * overall) / (n + smoothing) : overall };
  });
  return { overall, smoothing, table };
}
export type Learned = { step: string } & ({ kind: 'bins'; edges: number[] } | { kind: 'target'; encoding: Encoding });

// ---- the new table ------------------------------------------------------------------------------------------------
export interface Derived {
  dataset: MlDataset;
  split: Split;
  /** The rows the steps learned from: the training rows, or every row. */
  fitRows: number[];
  learned: Learned[];
}
const columnIn = (columns: readonly MlColumn[], id: string) => { const c = columns.find(k => k.id === id); if (!c) throw new Error(`there is no column ${id}`); return c; };
/** A factor's column, and the value it is 1 at (when it is one). */
export function factorOf(columns: readonly MlColumn[], f: Factor): { column: MlColumn; value?: string } {
  const at = f.indexOf('=');
  return at < 0 ? { column: columnIn(columns, f) } : { column: columnIn(columns, f.slice(0, at)), value: f.slice(at + 1) };
}
export const factorLabel = (columns: readonly MlColumn[], f: Factor) => { const { column, value } = factorOf(columns, f); return value === undefined ? column.label : `[${column.label}＝${value}]`; };

/** The table with the set's columns added after the source's. Throws when a step cannot be made (featureProblems says why first). */
export function derive(base: MlDataset, set: FeatureSet, id = base.id, title = base.title, note = base.note): Derived {
  const source = rowsOf(base), columns: MlColumn[] = [...base.columns], rows: Cell[][] = source.map(r => [...r]);
  const target = columnIndex(base, set.target);
  const split = splitRows(source.flatMap((r, i) => r[target] === null ? [] : [i]), set.split);
  const fitRows = set.fitOn === 'all' ? [...split.train, ...split.validation, ...split.test].sort((a, b) => a - b) : [...split.train].sort((a, b) => a - b);
  const learned: Learned[] = [];
  const at = (id: string) => { const i = columns.findIndex(c => c.id === id); if (i < 0) throw new Error(`there is no column ${id}`); return i; };
  for (const step of set.steps) {
    let column: MlColumn, values: Cell[];
    switch (step.kind) {
      case 'date': {
        const i = at(step.from);
        const dates = rows.map(r => { const d = typeof r[i] === 'string' ? readDay(r[i] as string) : undefined; if (!d) throw new Error(`${JSON.stringify(r[i])} in ${step.from} is not a date YYYY-MM-DD`); return d; });
        if (step.part === 'month') { column = { id: step.id, label: step.label, type: 'number' }; values = dates.map(d => d.month); }
        else {
          const days = dates.map(d => weekdayOf(d.year, d.month, d.day));
          column = { id: step.id, label: step.label, type: 'category', values: step.part === 'weekday' ? WEEKDAYS : WEEKEND };
          values = days.map(k => step.part === 'weekday' ? WEEKDAYS[k] : WEEKEND[k >= 5 ? 1 : 0]);
        }
        break;
      }
      case 'words': case 'contains': {
        const i = at(step.from), words = rows.map(r => { if (typeof r[i] !== 'string') throw new Error(`${step.from} is not a text column`); return (r[i] as string).normalize('NFKC').split(/\s+/).filter(Boolean); });
        if (step.kind === 'words') { column = { id: step.id, label: step.label, type: 'number' }; values = words.map(w => w.length); }
        else { const w = step.word.normalize('NFKC'); column = { id: step.id, label: step.label, type: 'category', values: CONTAINS }; values = words.map(list => CONTAINS[list.includes(w) ? 1 : 0]); }
        break;
      }
      case 'bins': {
        const i = at(step.from), edges = binEdges(fitRows.map(r => rows[r][i] as number), step.method, step.bins);
        if (!edges) throw new Error(`${step.from} cannot be cut into ${step.bins} groups: two edges coincide`);
        learned.push({ step: step.id, kind: 'bins', edges });
        const names = Array.from({ length: step.bins }, (_, k) => binName(k));
        column = { id: step.id, label: step.label, type: 'category', values: names };
        values = rows.map(r => names[binOf(edges, r[i] as number)]);
        break;
      }
      case 'product': {
        const parts = step.of.map(f => { const { column: c, value } = factorOf(columns, f), i = at(c.id); return { c, value, i }; });
        const factor = (p: typeof parts[number], r: readonly Cell[]) => p.value === undefined ? r[p.i] as number : r[p.i] === p.value ? 1 : 0;
        const places = parts.reduce((s, p) => s + (p.value === undefined ? decimalsOf(p.c) : 0), 0);
        column = { id: step.id, label: step.label, type: 'number', decimals: Math.min(MAX_DECIMALS, places) };
        values = rows.map(r => factor(parts[0], r) * factor(parts[1], r));
        break;
      }
      case 'target': {
        const i = at(step.from), c = columns[i];
        if (c.type !== 'category') throw new Error(`${step.from} is not a category column`);
        const encoding = encodingOf(fitRows.map(r => rows[r][i] as string), c.values, fitRows.map(r => rows[r][target] as number), step.smoothing);
        learned.push({ step: step.id, kind: 'target', encoding });
        column = { id: step.id, label: step.label, type: 'number', decimals: Math.min(MAX_DECIMALS, decimalsOf(base.columns[target]) + 2) };
        values = rows.map(r => encoding.table.find(t => t.value === r[i])?.encoded ?? encoding.overall);
        break;
      }
    }
    columns.push(column);
    rows.forEach((r, k) => r.push(values[k]));
  }
  return { dataset: { id, title, note, columns, rows }, split, fitRows, learned };
}

/** Whether a step learns from the data, so that a model on the new table must split the rows the same way. */
export const learns = (set: FeatureSet) => set.steps.some(s => s.kind === 'bins' || s.kind === 'target');

/** Everything wrong with a feature set on this table. */
/** The column a step makes, without its values: what a later step of the same set may ask of it (derive makes the same types). */
function shapeOfStep(s: FeatureStep): MlColumn {
  const named = { id: s.id, label: s.label };
  switch (s.kind) {
    case 'date': return s.part === 'month' ? { ...named, type: 'number' } : { ...named, type: 'category', values: s.part === 'weekday' ? WEEKDAYS : WEEKEND };
    case 'contains': return { ...named, type: 'category', values: CONTAINS };
    case 'bins': return { ...named, type: 'category', values: Array.from({ length: Number.isInteger(s.bins) && s.bins > 0 ? s.bins : 0 }, (_, i) => binName(i)) };
    default: return { ...named, type: 'number' };
  }
}
export function featureProblems(base: MlDataset, set: FeatureSet): string[] {
  const problems: string[] = [], { test, validation = 0, seed } = set.split;
  const source = rowsOf(base);
  if (source.some(r => r.some(v => v === null))) problems.push('the source table has missing values: a feature set needs a table without them, so that its split is every model\'s');
  const t = base.columns.find(c => c.id === set.target);
  if (!t) problems.push(`there is no column ${set.target}`);
  else if (t.type !== 'number') problems.push(`the target ${set.target} must be a number column`);
  if (!isSeed(seed)) problems.push(`seed ${seed} must be an integer 0…4294967295`);
  if (!(test > 0) || !(validation >= 0) || !(test + validation < 1)) problems.push('the test share is above 0, the validation share at least 0, and together below 1');
  if (set.fitOn !== 'train' && set.fitOn !== 'all') problems.push('fitOn is train or all');
  if (!set.steps.length) problems.push('needs at least one step');
  if (base.columns.length + set.steps.length > MAX_FEATURE_COLUMNS) problems.push(`the table and its new columns are at most ${MAX_FEATURE_COLUMNS} columns`);
  if (problems.length) return problems;
  const columns: MlColumn[] = [...base.columns];
  const typed = (id: string, ...types: MlColumn['type'][]) => {
    const c = columns.find(k => k.id === id);
    if (!c) return `there is no column ${id}`;
    if (id === set.target) return `a feature cannot be made from the target ${id}: it is not known when predicting`;
    return types.includes(c.type) ? undefined : `${id} is a ${c.type} column, not ${types.join(' or ')}`;
  };
  for (const s of set.steps) {
    const own: (string | undefined)[] = [];
    if (!s.id.trim() || !s.label.trim()) own.push('needs an id and a label');
    if (columns.some(c => c.id === s.id || c.label === s.label)) own.push('its id and label must differ from every earlier column\'s');
    switch (s.kind) {
      case 'date': own.push(typed(s.from, 'text'), ['month', 'weekday', 'weekend'].includes(s.part) ? undefined : `there is no date part ${s.part}`); break;
      case 'words': own.push(typed(s.from, 'text')); break;
      case 'contains': own.push(typed(s.from, 'text'), s.word.trim() && !/\s/.test(s.word.trim()) ? undefined : 'the word is one word, without spaces'); break;
      case 'bins':
        own.push(typed(s.from, 'number'), s.method === 'width' || s.method === 'quantile' ? undefined : `there is no method ${s.method}`,
          Number.isInteger(s.bins) && s.bins >= MIN_BINS && s.bins <= MAX_FEATURE_BINS ? undefined : `the groups are ${MIN_BINS}…${MAX_FEATURE_BINS}`);
        break;
      case 'product':
        if (s.of.length !== 2) own.push('a product has two factors');
        else for (const f of s.of) {
          const eq = f.indexOf('='), id = eq < 0 ? f : f.slice(0, eq), problem = eq < 0 ? typed(id, 'number') : typed(id, 'category', 'text');
          own.push(problem);
          const c = columns.find(k => k.id === id);
          if (!problem && eq >= 0 && c?.type === 'category' && !c.values.includes(f.slice(eq + 1))) own.push(`${f.slice(eq + 1)} is not a value of ${id}`);
        }
        break;
      case 'target': own.push(typed(s.from, 'category'), Number.isFinite(s.smoothing) && s.smoothing >= 0 ? undefined : 'the smoothing is at least 0'); break;
      default: own.push(`there is no kind of step ${(s as { kind: string }).kind}`);
    }
    problems.push(...own.filter((p): p is string => !!p).map(p => `step ${s.id}: ${p}`));
    columns.push(shapeOfStep(s));
  }
  if (problems.length) return problems;
  let made: Derived;
  try { made = derive(base, set); } catch (err) { return [(err as Error).message]; }
  if (made.split.train.length < 2 || made.split.test.length < 2 || (validation > 0 && made.split.validation.length < 2)) problems.push('every part of the split needs at least two rows');
  return problems;
}

// ---- choosing features --------------------------------------------------------------------------------------------
/** The correlation of two columns over the training rows only. */
export const trainCorrelation = (d: MlDataset, x: string, y: string, split: Split) => correlation(d, x, y, split.train);
export interface Ranked { column: string; r: number }
/** The filter method: every number candidate's correlation with the target (training rows), by its size, the largest first; on a tie, the earlier candidate. */
export function filterRanking(d: MlDataset, candidates: readonly string[], target: string, split: Split): Ranked[] {
  return candidates.filter(c => d.columns.find(k => k.id === c)?.type === 'number').map(column => ({ column, r: trainCorrelation(d, column, target, split) }))
    .filter(x => Number.isFinite(x.r)).sort((a, b) => Math.abs(b.r) - Math.abs(a.r));
}
export interface ForwardStep {
  /** The features after this step, in the order added. */
  chosen: string[];
  added?: string;
  /** The validation RMSE (step 0: of always saying the training rows' mean). */
  error: number;
  /** How much worse the second best candidate of this step was (Infinity when there was one candidate). */
  lead: number;
}
const rootMean = (xs: readonly number[]) => Math.sqrt(mean(xs.map(x => x * x)));
/**
 * The wrapper method, forward selection: from no feature, add at each step the candidate (spec.features) whose model has
 * the least validation RMSE, until every candidate is in. A candidate whose model cannot be fitted is passed over.
 */
export function forwardPath(d: MlDataset, spec: RegressionSpec): ForwardStep[] {
  const t = columnIndex(d, spec.target), rows = rowsOf(d), split = splitRows(rows.flatMap((r, i) => r[t] === null ? [] : [i]), spec.split);
  const train = mean(split.train.map(r => rows[r][t] as number));
  const path: ForwardStep[] = [{ chosen: [], error: rootMean(split.validation.map(r => (rows[r][t] as number) - train)), lead: Infinity }];
  const left = [...spec.features];
  while (left.length) {
    const tried = left.flatMap(c => {
      const s = { ...spec, features: [...path[path.length - 1].chosen, c] };
      return regressionProblems(d, s).length ? [] : [{ c, error: scorePart(d, fitRegression(d, s), 'validation').rmse }];
    });
    if (!tried.length) break;
    const sorted = [...tried].sort((a, b) => a.error - b.error), best = sorted[0];
    path.push({ chosen: [...path[path.length - 1].chosen, best.c], added: best.c, error: best.error, lead: sorted[1] ? sorted[1].error - best.error : Infinity });
    left.splice(left.indexOf(best.c), 1);
  }
  return path;
}
/** The step (from 0) with the least validation error; on a tie, the fewer features. */
export const bestStep = (path: readonly ForwardStep[]) => path.reduce((best, s, i) => s.error < path[best].error ? i : best, 0);
