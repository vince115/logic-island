import { parseNumber } from '@/lib/number-answer';
import { columnIndex, columnOf, datasetProblems, rowsOf, rowsWhere, type Condition, type MlDataset } from './data';
import { PARTS, prepare, prepProblems, score, type Part, type PrepSpec } from './prep';
import { ALPHAS, descend, errorsByDegree, fitRegression, isPenalized, lineError, MAX_DEGREE, MAX_STEPS, METRICS, penaltyPath, predictWith, regressionProblems, sampledFrom, scorePart, standardize, type Fit, type Metric, type RegressionSpec } from './regression';
import { boxPlot, correlation, duplicateRows, groupsOf, histogram, MAX_BINS, mostCommon, pairsOf, stat, valuesOf, type Stat } from './stats';

/*
 * ENG-ML1a (2026-12-11, docs/curriculum/ML1A_DATA_EXPLORER.md): the ml-explorer lesson capability, stage ME0; ENG-ML2a
 * added ME1, regression (docs/curriculum/ML2A_REGRESSION_EXPLORER.md). A lesson carries small datasets and data explorers over them (`content.ml`), shown in its sections by id like any example, and
 * exercises. Everything is computed in the browser from the lesson's own data; there is no recorded training result.
 *
 * Every computed exercise writes its answer and the query it comes from; mlContentProblems recomputes each one, and
 * checks that every typical mistake is rejected. A classify exercise (is this regression or clustering?) is a judgement,
 * so its key is authored, with a reason for every item.
 */

// ---- explorers ----------------------------------------------------------------------------------------------------
/** table: the rows; summary: statistics by column; distribution: histogram and box plot; groups: a column by category; relation: scatter plot; prep: split, fill, scale, encode and score. */
export const DATA_VIEWS = ['table', 'summary', 'distribution', 'groups', 'relation', 'prep'] as const;
export type DataView = typeof DATA_VIEWS[number];
export interface DataExplorer {
  id: string; title: string; description: string;
  /** The id of one of the lesson's datasets. */
  dataset: string;
  /** The views offered; the first is open at the start. */
  views: DataView[];
  /** What the views show at first (defaults: the first columns that fit). */
  start?: { column?: string; bins?: number; by?: string; x?: string; y?: string; color?: string };
  /** The preparation the prep view starts from; needed when `views` has prep. */
  prep?: PrepSpec;
}
export const DEFAULT_BINS = 8;
/**
 * ME1 (ENG-ML2a): regression. table: the rows; line: a line set by hand; descent: gradient descent step by step; model:
 * fit and score; degrees: errors by polynomial degree; learning: by the number of training rows; variance: the same model
 * on fresh samples; penalty: ridge, lasso and elastic net by α.
 */
export const REGRESSION_VIEWS = ['table', 'line', 'descent', 'model', 'degrees', 'learning', 'variance', 'penalty'] as const;
export type RegressionView = typeof REGRESSION_VIEWS[number];
export interface SliderRange { min: number; max: number; step: number; start: number }
export interface RegressionExplorer {
  type: 'regression';
  id: string; title: string; description: string; dataset: string;
  views: RegressionView[];
  /** The regression the views start from; line and descent use its only feature and its target, over every row. */
  regression: RegressionSpec;
  /** The sliders of the line view; needed when `views` has line. */
  line?: { slope: SliderRange; intercept: SliderRange };
  /** The descent view's learning rates, and whether it starts with the feature standardized; needed when `views` has descent. */
  descent?: { rates: number[]; standardized: boolean };
  /** The highest degree offered; default 10. */
  maxDegree?: number;
}
export const DEFAULT_MAX_DEGREE = 10;
export type MlExplorer = (DataExplorer & { type?: undefined }) | RegressionExplorer;
export const isRegression = (x: MlExplorer): x is RegressionExplorer => x.type === 'regression';

// ---- exercises ----------------------------------------------------------------------------------------------------
/** Where an answer comes from: a computation on one of the lesson's datasets. Rows and bins count from 1, as on the page. */
export type MlQuery = { dataset: string } & (
  | { of: 'rows'; where?: Condition[] }
  | { of: 'stat'; column: string; stat: Stat; where?: Condition[] }
  | { of: 'correlation'; x: string; y: string; where?: Condition[] }
  /** How many values fall in a histogram's bin. */
  | { of: 'bin'; column: string; bins: number; bin: number }
  | { of: 'most-common'; column: string; where?: Condition[] }
  /** The category whose rows have the highest (or lowest) statistic. */
  | { of: 'best-group'; by: string; column: string; stat: Stat; order: 'highest' | 'lowest' }
  /** Row numbers (a set): beyond the box plot's fences; repeating an earlier row; missing this column. */
  | { of: 'outliers'; column: string }
  | { of: 'duplicates' }
  | { of: 'missing-rows'; column: string }
  /** The labels of the columns that have missing values (a set). */
  | { of: 'missing-columns' }
  | { of: 'part-size'; prep: PrepSpec; part: Part }
  /** What a number feature learned: the value that fills a gap, what is subtracted, what it is divided by. */
  | { of: 'fitted'; prep: PrepSpec; column: string; value: 'fill' | 'center' | 'spread' }
  /** A row's value in a prepared column (`sales`, or `weather=晴` after one-hot encoding). */
  | { of: 'prepared'; prep: PrepSpec; row: number; column: string }
  | { of: 'score'; prep: PrepSpec; part: Part }
  /** ME1. The mean squared error of a line over every row that has both columns. */
  | { of: 'line-error'; x: string; y: string; slope: number; intercept: number }
  /** Where gradient descent on that error is after some steps. */
  | { of: 'descent'; x: string; y: string; rate: number; steps: number; standardized: boolean; value: 'slope' | 'intercept' | 'loss' }
  /** A fitted weight by its term (`area`, `area^2`, `kind=咖啡`), as the page shows it; or the intercept. */
  | { of: 'weight'; regression: RegressionSpec; term: string }
  | { of: 'regression-score'; regression: RegressionSpec; part: Part; metric: Metric }
  | { of: 'prediction'; regression: RegressionSpec; at: Record<string, number | string> }
  /** The degree (1…max), or the α of the list on the page, with the least mean squared error on a part. */
  | { of: 'best-degree'; regression: RegressionSpec; max: number; part: Part }
  | { of: 'best-alpha'; regression: RegressionSpec; part: Part }
  /** The labels of the terms whose weight is exactly 0 (a set). */
  | { of: 'zero-weights'; regression: RegressionSpec }
);
export type MlValue = { type: 'number'; value: number } | { type: 'text'; value: string } | { type: 'set'; items: string[] };

/** A blank to fill: a number compared within `tolerance`, a text, or a set written with 、 or spaces between its items. */
export interface MlBlank { id: string; label: string; query: MlQuery; answer: string | number; tolerance?: number }
export type MlExercise = {
  id: string; title: string; statement: string; hints: string[]; explanation: string;
  /** Typical wrong answers, in the same shape as the learner's (see answerKeys); each must fail the check. */
  mistakes: { answer: Record<string, string>; why: string }[];
} & (
  | { kind: 'value'; blank: MlBlank }
  | { kind: 'table'; blanks: MlBlank[] }
  | { kind: 'choice'; query: MlQuery; options: string[]; answer: number; tolerance?: number }
  /** Each item belongs to one category (by index). The key is authored; `why` says the reason, shown once the item is wrong. */
  | { kind: 'classify'; categories: string[]; items: { id: string; text: string; answer: number; why: string }[] }
);
export interface MlLessonContent { datasets: MlDataset[]; explorers: MlExplorer[]; exercises: MlExercise[] }

/** The keys of a learner's answer: `value`, `choice` (an option's index), each blank's id, or each item's id (a category's index). */
export const answerKeys = (e: MlExercise): string[] => e.kind === 'table' ? e.blanks.map(b => b.id) : e.kind === 'classify' ? e.items.map(i => i.id) : [e.kind === 'choice' ? 'choice' : 'value'];
export const blanksOf = (e: MlExercise): MlBlank[] => e.kind === 'table' ? e.blanks : e.kind === 'value' ? [e.blank] : [];
export function datasetOf(c: Pick<MlLessonContent, 'datasets'>, id: string): MlDataset {
  const d = c.datasets.find(x => x.id === id);
  if (!d) throw new Error(`no dataset ${id}`);
  return d;
}

const SETS: readonly MlQuery['of'][] = ['outliers', 'duplicates', 'missing-rows', 'missing-columns', 'zero-weights'];
/** Whether the query gives a number, a text or a set: known without the data. */
export const shapeOf = (q: MlQuery): MlValue['type'] => SETS.includes(q.of) ? 'set' : q.of === 'most-common' || q.of === 'best-group' ? 'text' : 'number';

/** A query's value; throws when it names something the data does not have, or when there is no answer. */
export function mlQueryValue(q: MlQuery, c: Pick<MlLessonContent, 'datasets'>): MlValue {
  const d = datasetOf(c, q.dataset), unfit = checkedQuery(q);
  if (unfit.length) throw new Error(unfit.join('; '));
  const number = (value: number): MlValue => { if (!Number.isFinite(value)) throw new Error('the data gives no number'); return { type: 'number', value }; };
  const rowNumbers = (rows: readonly number[]): MlValue => ({ type: 'set', items: rows.map(r => String(r + 1)) });
  const fitted = (spec: RegressionSpec): Fit => { const p = regressionProblems(d, spec); if (p.length) throw new Error(p.join('; ')); return fitRegression(d, spec); };
  const pairs = (x: string, y: string) => { const list = pairsOf(d, x, y); return { xs: list.map(p => p.x), ys: list.map(p => p.y) }; };
  const least = <T extends { errors: Partial<Record<Part, number>> }>(list: readonly T[], part: Part): T => {
    const known = list.filter(x => x.errors[part] !== undefined).sort((a, b) => a.errors[part]! - b.errors[part]!);
    if (!known.length) throw new Error(`there is no error on the ${part} rows to compare`);
    if (known[1] && known[1].errors[part]! - known[0].errors[part]! <= 1e-9 * known[0].errors[part]!) throw new Error('the two best are too close to tell apart');
    return known[0];
  };
  const sound = (prep: PrepSpec) => { const p = prepProblems(d, prep); if (p.length) throw new Error(p.join('; ')); return prepare(d, prep); };
  switch (q.of) {
    case 'rows': return number(rowsWhere(d, q.where).length);
    case 'stat': return number(stat(d, q.column, q.stat, rowsWhere(d, q.where)));
    case 'correlation': return number(correlation(d, q.x, q.y, rowsWhere(d, q.where)));
    case 'bin': {
      const bin = histogram(valuesOf(d, q.column).map(v => v.value), q.bins)[q.bin - 1];
      if (!bin) throw new Error(`there is no bin ${q.bin} of ${q.bins}`);
      return number(bin.count);
    }
    case 'most-common': {
      const value = mostCommon(d, q.column, rowsWhere(d, q.where));
      if (value === undefined) throw new Error('there is no value to count');
      return { type: 'text', value };
    }
    case 'best-group': {
      const groups = groupsOf(d, q.by).map(g => ({ value: g.value, at: stat(d, q.column, q.stat, g.rows) })).filter(g => Number.isFinite(g.at));
      const sign = q.order === 'highest' ? -1 : 1, sorted = groups.sort((a, b) => sign * (a.at - b.at));
      if (!sorted.length) throw new Error('there is no group');
      if (sorted[1]?.at === sorted[0].at) throw new Error(`${sorted[0].value} and ${sorted[1].value} tie`);
      return { type: 'text', value: sorted[0].value };
    }
    case 'outliers': return rowNumbers(boxPlot(valuesOf(d, q.column))?.outliers.map(o => o.row) ?? []);
    case 'duplicates': return rowNumbers(duplicateRows(d));
    case 'missing-rows': { const at = columnIndex(d, q.column); return rowNumbers(rowsOf(d).flatMap((r, i) => r[at] === null ? [i] : [])); }
    case 'missing-columns': return { type: 'set', items: d.columns.filter((_, at) => rowsOf(d).some(r => r[at] === null)).map(x => x.label) };
    case 'part-size': return number(sound(q.prep).split[q.part].length);
    case 'fitted': {
      const f = sound(q.prep).fitted.find(x => x.column === q.column);
      if (f?.type !== 'number') throw new Error(`${q.column} is not a number feature`);
      return number(f[q.value]);
    }
    case 'prepared': {
      const p = sound(q.prep), at = p.columns.findIndex(x => x.id === q.column), x = p.x.get(q.row - 1);
      if (at < 0) throw new Error(`there is no prepared column ${q.column}`);
      if (!x) throw new Error(`row ${q.row} is not among the prepared rows`);
      return number(x[at]);
    }
    case 'score': return number(score(d, q.prep, q.part, sound(q.prep)).value);
    case 'line-error': { const { xs, ys } = pairs(q.x, q.y); return number(lineError(xs, ys, q.slope, q.intercept)); }
    case 'descent': {
      const { xs, ys } = pairs(q.x, q.y), steps = descend(q.standardized ? standardize(xs) : xs, ys, q.rate, q.steps);
      if (steps.length <= q.steps) throw new Error(`gradient descent runs away before step ${q.steps}`);
      return number(steps[q.steps][q.value]);
    }
    case 'weight': {
      const fit = fitted(q.regression), at = fit.terms.findIndex(t => t.id === q.term);
      if (q.term !== 'intercept' && at < 0) throw new Error(`there is no term ${q.term}`);
      return number(q.term === 'intercept' ? fit.intercept : fit.weights[at]);
    }
    case 'regression-score': return number(scorePart(d, fitted(q.regression), q.part)[q.metric]);
    case 'prediction': {
      for (const f of q.regression.features) {
        const c = columnOf(d, f), v = q.at[f];
        if (c.type === 'number' ? typeof v !== 'number' : !c.values.includes(v as string)) throw new Error(`the prediction needs a value of ${f}`);
      }
      return number(predictWith(fitted(q.regression), id => q.at[id]));
    }
    case 'best-degree': fitted(q.regression); return number(least(errorsByDegree(d, q.regression, q.max), q.part).degree);
    case 'best-alpha': fitted(q.regression); return number(least(penaltyPath(d, q.regression), q.part).alpha);
    case 'zero-weights': { const fit = fitted(q.regression); return { type: 'set', items: fit.terms.filter((_, j) => fit.weights[j] === 0).map(t => t.label) }; }
  }
}

// ---- checking -----------------------------------------------------------------------------------------------------
const normText = (s: string) => s.normalize('NFKC').replace(/\s+/g, ' ').trim();
/** A set as typed: items apart by spaces, commas or 、; a set with nothing in it is written 無. */
export function splitSet(text: string): string[] {
  const items = text.normalize('NFKC').split(/[\s,、;]+/).filter(Boolean);
  return items.length === 1 && items[0] === '無' ? [] : [...new Set(items)].sort();
}
/** Whether a typed answer gives the value. */
export function matchesValue(want: MlValue, text: string, tolerance = 0): boolean {
  if (want.type === 'number') { const x = parseNumber(text); return x !== undefined && Math.abs(x - want.value) <= tolerance + 1e-12; }
  if (want.type === 'text') return normText(text) === normText(want.value);
  if (!text.trim()) return false;
  const got = splitSet(text), items = want.items.map(i => i.normalize('NFKC')).sort();
  return got.length === items.length && got.every((g, i) => g === items[i]);
}
const written = (b: MlBlank): MlValue => typeof b.answer === 'number' ? { type: 'number', value: b.answer }
  : shapeOf(b.query) === 'set' ? { type: 'set', items: splitSet(b.answer) } : { type: 'text', value: b.answer };

const checkedQuery = (q: MlQuery): string[] => [
  ...q.of === 'descent' && !(Number.isInteger(q.steps) && q.steps >= 0 && q.steps <= MAX_STEPS) ? [`gradient descent takes 0…${MAX_STEPS} steps`] : [],
  ...q.of === 'regression-score' && !METRICS.includes(q.metric) ? [`there is no metric ${q.metric}`] : []];
export interface MlResult { ok: boolean; messages: string[] }
/** Checks a learner's answer against the exercise's written one (mlContentProblems proves that it follows from the data). */
export function checkMlAnswer(e: MlExercise, answer: Record<string, string>): MlResult {
  const messages: string[] = [];
  if (e.kind === 'choice') {
    const chosen = answer.choice?.trim();
    if (!chosen) messages.push('還沒有選擇答案。');
    else if (Number(chosen) !== e.answer) messages.push(`「${e.options[Number(chosen)] ?? chosen}」不對：回到探索器，用題目的設定再看一次。`);
  } else if (e.kind === 'classify') {
    const open = e.items.filter(i => !answer[i.id]?.trim());
    if (open.length) messages.push(`還有 ${open.length} 項沒有分類。`);
    for (const i of e.items) if (answer[i.id]?.trim() && Number(answer[i.id]) !== i.answer) messages.push(`「${i.text}」不是「${e.categories[Number(answer[i.id])] ?? answer[i.id]}」：${i.why}`);
  } else for (const b of blanksOf(e)) {
    const got = answer[e.kind === 'table' ? b.id : 'value'] ?? '', label = b.label.replace(/`/g, '');
    if (!got.trim()) { messages.push(`還沒有填「${label}」。`); continue; }
    const want = written(b);
    if (want.type === 'number' && parseNumber(got) === undefined) messages.push(`「${label}」要填一個數字（可以用小數，例如 0.25，或百分比 25%）。`);
    else if (!matchesValue(want, got, b.tolerance)) messages.push(`「${label}」不對：回到探索器，照題目的設定再看一次。`);
  }
  return { ok: !messages.length, messages };
}
/** The reference answer as the learner would give it. */
export function referenceAnswer(e: MlExercise): Record<string, string> {
  if (e.kind === 'choice') return { choice: String(e.answer) };
  if (e.kind === 'classify') return Object.fromEntries(e.items.map(i => [i.id, String(i.answer)]));
  return Object.fromEntries(blanksOf(e).map(b => [e.kind === 'table' ? b.id : 'value', String(b.answer)]));
}

// ---- validation ---------------------------------------------------------------------------------------------------
function explorerProblems(x: MlExplorer, c: MlLessonContent): string[] {
  const problems: string[] = [];
  if (!x.title.trim() || !x.description.trim()) problems.push('needs a title and a description');
  const d = c.datasets.find(s => s.id === x.dataset);
  if (!d) return [...problems, `there is no dataset ${x.dataset}`];
  return [...problems, ...isRegression(x) ? regressionExplorerProblems(x, d) : dataExplorerProblems(x, d)];
}

function regressionExplorerProblems(x: RegressionExplorer, d: MlDataset): string[] {
  const problems: string[] = [], has = (v: RegressionView) => x.views.includes(v), { regression: spec, maxDegree = DEFAULT_MAX_DEGREE } = x;
  if (!x.views.length || new Set(x.views).size !== x.views.length || x.views.some(v => !REGRESSION_VIEWS.includes(v))) problems.push(`needs distinct views of ${REGRESSION_VIEWS.join(', ')}`);
  problems.push(...regressionProblems(d, spec));
  if (problems.length) return problems;
  const single = spec.features.length === 1 && columnOf(d, spec.features[0]).type === 'number';
  for (const v of ['line', 'descent', 'degrees', 'learning', 'variance'] as const) if (has(v) && !single) problems.push(`the ${v} view needs a single number feature`);
  if (has('line') !== !!x.line) problems.push('has slider ranges exactly when it has the line view');
  for (const [name, r] of Object.entries(x.line ?? {})) if (!(r.max > r.min) || !(r.step > 0) || !(r.start >= r.min && r.start <= r.max)) problems.push(`the ${name} slider needs min < max, a step and a start between them`);
  if (has('descent') !== !!x.descent) problems.push('has learning rates exactly when it has the descent view');
  if (x.descent && (!x.descent.rates.length || new Set(x.descent.rates).size !== x.descent.rates.length || x.descent.rates.some(r => !(r > 0)))) problems.push('the learning rates must be distinct and above 0');
  if (!Number.isInteger(maxDegree) || maxDegree < 2 || maxDegree > MAX_DEGREE) problems.push(`the highest degree is 2…${MAX_DEGREE}`);
  if (has('variance') && !sampledFrom(d, spec)) problems.push('the variance view needs a recipe: a uniform feature and a polynomial target of it');
  if (has('penalty') && !(isPenalized(spec.model) && ALPHAS.includes(spec.model.alpha))) problems.push(`the penalty view starts from ridge, lasso or elastic net, with α one of ${ALPHAS.join(', ')}`);
  return problems;
}

function dataExplorerProblems(x: DataExplorer, d: MlDataset): string[] {
  const problems: string[] = [];
  if (!x.views.length || new Set(x.views).size !== x.views.length || x.views.some(v => !DATA_VIEWS.includes(v))) problems.push(`needs distinct views of ${DATA_VIEWS.join(', ')}`);
  const count = (type: 'number' | 'category') => d.columns.filter(k => k.type === type).length;
  if (x.views.includes('distribution') && count('number') < 1) problems.push('the distribution view needs a number column');
  if (x.views.includes('groups') && (count('number') < 1 || count('category') < 1)) problems.push('the groups view needs a number column and a category column');
  if (x.views.includes('relation') && count('number') < 2) problems.push('the relation view needs two number columns');
  if (x.views.includes('prep') !== !!x.prep) problems.push('has a preparation exactly when it has the prep view');
  if (x.prep) problems.push(...prepProblems(d, x.prep));
  const { column, x: ax, y, by, color, bins } = x.start ?? {};
  for (const [id, type] of [[column, 'number'], [ax, 'number'], [y, 'number'], [by, 'category'], [color, 'category']] as const) {
    if (id === undefined) continue;
    const found = d.columns.find(k => k.id === id);
    if (found?.type !== type) problems.push(`starts with ${id}, which is not a ${type} column`);
  }
  if (ax !== undefined && ax === y) problems.push('starts with the same column on both axes');
  if (bins !== undefined && (!Number.isInteger(bins) || bins < 1 || bins > MAX_BINS)) problems.push(`starts with ${bins} bins, not 1…${MAX_BINS}`);
  return problems;
}

/** Everything the validator checks in `content.ml`. */
export function mlContentProblems(c: MlLessonContent): string[] {
  const problems: string[] = [], ids = new Set<string>();
  const unique = (id: string) => { if (ids.has(id)) problems.push(`duplicate id ${id}`); ids.add(id); };
  if (!c.explorers.length) problems.push('an ml-explorer lesson needs at least one explorer');
  for (const d of c.datasets) {
    unique(d.id);
    problems.push(...datasetProblems(d).map(p => `dataset ${d.id}: ${p}`));
    if (!c.explorers.some(x => x.dataset === d.id)) problems.push(`dataset ${d.id}: no explorer shows it`);
  }
  if (problems.length) return problems;
  for (const x of c.explorers) { unique(x.id); problems.push(...explorerProblems(x, c).map(p => `explorer ${x.id}: ${p}`)); }
  for (const e of c.exercises) { unique(e.id); problems.push(...exerciseProblems(e, c).map(p => `exercise ${e.id}: ${p}`)); }
  return problems;
}

function blankProblems(b: MlBlank, c: MlLessonContent): string[] {
  if (!b.label.trim()) return ['needs a label'];
  let derived: MlValue;
  try { derived = mlQueryValue(b.query, c); } catch (err) { return [(err as Error).message]; }
  if ((typeof b.answer === 'number') !== (derived.type === 'number')) return [`the query gives a ${derived.type}, so the answer is ${derived.type === 'number' ? 'a number' : 'text'}`];
  if (derived.type === 'number') {
    const tolerance = b.tolerance ?? 0;
    if (!(tolerance >= 0) || (!Number.isInteger(derived.value) && !(tolerance > 0))) return ['a non-integer answer needs a tolerance > 0'];
    // Half the tolerance, so a learner who rounds the true value once more still passes.
    if (!(Math.abs((b.answer as number) - derived.value) <= tolerance / 2 + 1e-12)) return [`the answer ${b.answer} does not follow from the data (${derived.value}; it must be within half the tolerance ${tolerance})`];
  } else if (!matchesValue(derived, String(b.answer))) return [`the answer "${b.answer}" does not follow from the data (${derived.type === 'set' ? derived.items.join('、') || '無' : derived.value})`];
  return [];
}

function exerciseProblems(e: MlExercise, c: MlLessonContent): string[] {
  const problems: string[] = [];
  if (!e.title.trim() || !e.statement.trim()) problems.push('needs a title and a statement');
  if (!e.hints.length || e.hints.some(h => !h.trim())) problems.push('needs hints');
  if (!e.explanation.trim()) problems.push('needs an explanation');
  if (!e.mistakes.length) problems.push('needs at least one typical mistake (it shows the check rejects it)');
  const keys = answerKeys(e);
  if (!keys.length || new Set(keys).size !== keys.length || ((e.kind === 'table' || e.kind === 'classify') && keys.some(k => k === 'value' || k === 'choice'))) problems.push('needs distinct blanks or items (not called value or choice)');
  const sound: string[] = [];
  for (const b of blanksOf(e)) sound.push(...blankProblems(b, c).map(p => `blank ${b.id}: ${p}`));
  if (e.kind === 'choice') {
    try {
      const derived = mlQueryValue(e.query, c);
      if (e.options.length < 2 || new Set(e.options.map(normText)).size !== e.options.length) sound.push('needs at least two distinct options');
      const right = e.options.flatMap((o, i) => matchesValue(derived, o, e.tolerance) ? [i] : []);
      if (right.length !== 1 || right[0] !== e.answer) sound.push(`the data makes ${right.length ? right.map(i => `"${e.options[i]}"`).join(', ') : 'no option'} right, not only "${e.options[e.answer]}"`);
    } catch (err) { sound.push((err as Error).message); }
  }
  if (e.kind === 'classify') {
    if (e.categories.length < 2 || new Set(e.categories).size !== e.categories.length) sound.push('needs at least two distinct categories');
    for (const i of e.items) {
      if (!i.text.trim() || !i.why.trim()) sound.push(`item ${i.id} needs its text and its reason`);
      if (!Number.isInteger(i.answer) || i.answer < 0 || i.answer >= e.categories.length) sound.push(`item ${i.id}: the answer is not one of the categories`);
    }
    if (new Set(e.items.map(i => i.answer)).size < 2) sound.push('the items must not all belong to one category');
  }
  problems.push(...sound);
  if (sound.length) return problems;
  if (!checkMlAnswer(e, referenceAnswer(e)).ok) problems.push('the reference answer fails its own check');
  for (const m of e.mistakes) {
    const unknown = Object.keys(m.answer).filter(k => !keys.includes(k)), missing = keys.filter(k => !m.answer[k]?.trim());
    if (!m.why.trim()) problems.push('a typical mistake needs its reason');
    if (unknown.length) problems.push(`the typical mistake "${m.why}" answers ${unknown.join(', ')}, which the exercise does not ask`);
    // A partly empty answer would fail for being unfinished, which proves nothing about the mistake.
    else if (missing.length) problems.push(`the typical mistake "${m.why}" leaves ${missing.join(', ')} empty`);
    else if (checkMlAnswer(e, m.answer).ok) problems.push(`the typical mistake "${m.why}" passes the check`);
  }
  return problems;
}

/** The parts a preparation makes, for the page. */
export const partsOf = (spec: PrepSpec): Part[] => PARTS.filter(p => p !== 'validation' || (spec.split.validation ?? 0) > 0);
export const labelOf = (d: MlDataset, id: string) => columnOf(d, id).label;
