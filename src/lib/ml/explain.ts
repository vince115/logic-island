import { mulberry32 } from '@/lib/llm/prng';
import { aucOf } from './metrics';
import { classOf } from './classification';
import { columnIndex, columnOf, rowsOf, type Cell, type MlDataset } from './data';
import { pipeParts, type Pipe } from './pipe';
import { mean, sd } from './stats';
import type { TreeNode } from './tree';

/*
 * ENG-ML9b (ME7, docs/curriculum/ML9B_EXPLAIN.md): why a trained pipeline (pipe.ts) answers as it does. For the whole
 * model: a logistic regression's coefficients, a tree's importances, permutation importances. For one answer: exact
 * Shapley values against a background of rows. For one feature: partial dependence, with each row's own line. And the
 * answers compared between groups. A feature is a column of the table, so a category's columns of 0 and 1 count as one.
 * The definitions are scikit-learn's (feature_importances_, permutation_importance, partial_dependence) and, for the
 * Shapley values, shap's interventional ones; the shuffles are our own seeded ones.
 */
/** The pipeline's features, in the table's terms: its number columns, then its category columns. */
export const featuresOfPipe = (pipe: Pipe): string[] => [...pipe.spec.numbers, ...pipe.spec.categories];
/** The feature each column the model gets was made from. */
const madeFrom = (pipe: Pipe): string[] => { const from = pipe.learned.fitted.flatMap(f => f.type === 'number' ? [f.column] : f.categories.map(() => f.column)); return pipe.learned.kept.map(j => from[j]); };

/** A logistic regression's weight for each column it gets, in the columns' scaled units, and the bias. */
export function weightsOf(pipe: Pipe): { columns: { id: string; label: string; feature: string; weight: number }[]; bias: number } {
  if (!pipe.linear) throw new Error('only a logistic regression has coefficients');
  const from = madeFrom(pipe), { weights, bias } = pipe.linear;
  return { columns: pipe.learned.kept.map((j, i) => ({ ...pipe.learned.columns[j], feature: from[i], weight: weights[i] })), bias };
}
/** How much purer each feature's questions make a tree's rows, as shares of 1; all 0 for a tree that asks nothing. */
export function treeImportances(pipe: Pipe): number[] {
  if (!pipe.tree) throw new Error('only a tree has importances of its own');
  const from = madeFrom(pipe), features = featuresOfPipe(pipe), gains = features.map(() => 0);
  const walk = (t: TreeNode) => {
    if (!t.question) return;
    const { feature, left, right } = t.question;
    gains[features.indexOf(from[feature])] += t.at.length * t.impurity - left.at.length * left.impurity - right.at.length * right.impurity;
    walk(left); walk(right);
  };
  walk(pipe.tree);
  const whole = gains.reduce((a, b) => a + b, 0);
  return gains.map(g => whole ? g / whole : 0);
}

export const EXPLAIN_METRICS = ['accuracy', 'auc'] as const;
export type ExplainMetric = typeof EXPLAIN_METRICS[number];
/** The score of answers for these rows; undefined for an AUC without both classes. */
function scoreOf(d: MlDataset, pipe: Pipe, rows: readonly number[], cells: (row: number, i: number) => readonly Cell[], metric: ExplainMetric): number | undefined {
  const list = rows.map((r, i) => { const v = pipe.ask(cells(r, i)); return { y: classOf(d, pipe.spec, r), p: v.p, said: v.said }; });
  return metric === 'auc' ? aucOf(list) : list.filter(x => x.said === x.y).length / list.length;
}
export interface Shuffled { feature: string; /** The score lost in each repeat. */ drops: number[]; mean: number; sd: number }
/** A row with other cells in some columns. */
const withCells = (cells: readonly Cell[], at: readonly number[], other: readonly Cell[]): Cell[] => cells.map((c, j) => at.includes(j) ? other[j] : c);
/**
 * How much of the score is lost when the values of a feature are shuffled between these rows, `repeats` times.
 */
export function permutationImportances(d: MlDataset, pipe: Pipe, rows: readonly number[], how: { repeats: number; seed: number; metric: ExplainMetric }): { base: number; list: Shuffled[] } {
  const table = rowsOf(d), base = scoreOf(d, pipe, rows, r => table[r], how.metric), next = mulberry32(how.seed);
  if (base === undefined) throw new Error('an AUC needs rows of both classes');
  return { base, list: featuresOfPipe(pipe).map(feature => {
    const at = [columnIndex(d, feature)], drops = Array.from({ length: how.repeats }, () => {
      const order = [...rows];
      for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
      return base - scoreOf(d, pipe, rows, (r, i) => withCells(table[r], at, table[order[i]]), how.metric)!;
    });
    return { feature, drops, mean: mean(drops), sd: sd(drops) };
  }) };
}

export interface Shapley { /** The mean answer over the background. */ base: number; /** One value for each feature; with the base they add up to the answer. */ values: number[]; answer: number }
export const MAX_SHAPLEY = 8;
/**
 * Exact Shapley values of the probability for a row: for every set of features, the mean answer when the row keeps those
 * and the rest come from a background row. 2ⁿ sets, so at most MAX_SHAPLEY features.
 */
export function shapleyOf(d: MlDataset, pipe: Pipe, cells: readonly Cell[], background: readonly number[]): Shapley {
  const features = featuresOfPipe(pipe), n = features.length, at = features.map(f => columnIndex(d, f));
  if (n > MAX_SHAPLEY) throw new Error(`at most ${MAX_SHAPLEY} features`);
  if (!background.length) throw new Error('a background needs a row');
  const table = rowsOf(d), worth = Array.from({ length: 1 << n }, (_, set) => { const own = at.filter((_, j) => set >> j & 1); return mean(background.map(b => pipe.ask(withCells(table[b], own, cells)).p)); });
  // The weight of a set of s of the other features: s! (n − s − 1)! / n!.
  const weight = [1 / n]; for (let s = 1; s < n; s++) weight.push(weight[s - 1] * s / (n - s));
  const size = (set: number) => { let s = 0; for (let x = set; x; x &= x - 1) s++; return s; };
  return { base: worth[0], answer: worth[worth.length - 1], values: features.map((_, j) => { let v = 0; for (let set = 0; set < worth.length; set++) if (!(set >> j & 1)) v += weight[size(set)] * (worth[set | 1 << j] - worth[set]); return v; }) };
}

export interface Dependence { /** The feature's values asked about. */ at: Cell[]; /** The mean answer over the rows, at each value. */ mean: number[]; /** Each row's own answers. */ lines: { row: number; p: number[] }[] }
/** The answer when every one of these rows is given a value of the feature, for each value: the mean, and each row's own line. */
export function dependenceOf(d: MlDataset, pipe: Pipe, feature: string, values: readonly Cell[], rows: readonly number[]): Dependence {
  const j = columnIndex(d, feature), lines = rows.map(row => ({ row, p: values.map(v => pipe.ask(rowsOf(d)[row].map((c, i) => i === j ? v : c)).p) }));
  return { at: [...values], lines, mean: values.map((_, i) => mean(lines.map(l => l.p[i]))) };
}
/** Values to ask about: a category's, or at most `count` from a number's smallest to its largest among these rows, evenly spaced; whole ones for a column of whole numbers. */
export function valuesFor(d: MlDataset, feature: string, rows: readonly number[], count: number): Cell[] {
  const c = columnOf(d, feature), j = columnIndex(d, feature);
  if (c.type === 'category') return [...c.values];
  const known = rows.map(r => rowsOf(d)[r][j]).filter((v): v is number => typeof v === 'number'), lo = known.reduce((a, b) => Math.min(a, b)), hi = known.reduce((a, b) => Math.max(a, b));
  const whole = c.type === 'number' && !c.decimals && Number.isInteger(lo) && Number.isInteger(hi), n = whole ? Math.min(count, hi - lo + 1) : count;
  return Array.from({ length: n }, (_, i) => { const v = n > 1 ? lo + (hi - lo) * i / (n - 1) : lo; return whole ? Math.round(v) : v; });
}

export interface GroupReport { group: string; n: number; /** Rows of the second class, really. */ yes: number; /** The share the model says yes to. */ said: number; /** Of those that are yes, the share said yes; undefined without any. */ found?: number; /** Of those that are no, the share said yes. */ wronged?: number }
/** The answers of a trained pipeline on these rows, compared between the values of a category column, whether or not it is a feature. */
export function groupsOf(d: MlDataset, pipe: Pipe, column: string, rows: readonly number[]): GroupReport[] {
  const c = columnOf(d, column), j = columnIndex(d, column);
  if (c.type !== 'category') throw new Error('groups are the values of a category column');
  return c.values.map(group => {
    const own = rows.filter(r => rowsOf(d)[r][j] === group).map(r => ({ y: classOf(d, pipe.spec, r), said: pipe.answer(r).said })), share = (y?: number) => { const of = own.filter(x => y === undefined || x.y === y); return of.length ? of.filter(x => x.said === 1).length / of.length : undefined; };
    return { group, n: own.length, yes: own.filter(x => x.y === 1).length, said: share() ?? 0, found: share(1), wronged: share(0) };
  }).filter(g => g.n > 0);
}
/** The rows a lesson explains on: the test part's, or those the pipeline learned from. */
export const explainRows = (d: MlDataset, pipe: Pipe, part: 'train' | 'test') => pipeParts(d, pipe.spec)[part === 'test' ? 'held' : 'learning'];
