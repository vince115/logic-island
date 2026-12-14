import { classOf, classesOf, classify, fitLogistic, settle, sigmoid, type Distance } from './classification';
import { foldProblems, foldsOf, summary, type Fold, type FoldSpec, type Scores } from './cv';
import { columnIndex, columnOf, rowsOf, type Cell, type MlDataset } from './data';
import { fitColumn, splitRows, type Fitted, type PrepSpec } from './prep';
import { mean } from './stats';
import { evenQuestion, growTree, leafOf, type TreeNode } from './tree';

/*
 * ENG-ML9a (ME7, docs/curriculum/ML9A_PIPELINE.md): a pipeline. Gaps are filled, numbers scaled, categories made columns
 * of 0 and 1, the columns that go with the target most are kept, and a model is trained; every step learns from the same
 * rows and from no other. Scored with the steps inside the folds or, the mistake, learned before the folds are cut; and
 * several pipelines answering together: by votes, by the mean of their probabilities, or by a model trained on them.
 * The definitions are scikit-learn's (Pipeline, ColumnTransformer, SelectKBest, VotingClassifier, StackingClassifier).
 */
export type PipeModel = { kind: 'knn'; k: number; metric: Distance } | { kind: 'logistic'; c: number } | { kind: 'tree'; depth: number; /** The fewest rows a leaf may have; 1 by default. */ leaf?: number };
export interface PipeSpec {
  /** A category column of two values; the second is the positive class. */
  target: string;
  split: PrepSpec['split'];
  numbers: string[]; fill: 'mean' | 'median'; scale: 'none' | 'standard';
  /** One column of 0 and 1 for each value seen; a value never seen gets zeros. */
  categories: string[];
  /** Keep this many of the prepared columns: the ones whose correlation with the target is the largest, by size. */
  keep?: number;
  model: PipeModel;
}
export interface Learned {
  /** How many rows it learned from. */
  rows: number;
  fitted: Fitted[];
  /** The columns the preparation makes. */
  columns: { id: string; label: string }[];
  /** With `keep`: each column's correlation with the target, by size; 0 for one that never varies. */
  strengths?: number[];
  /** The places in `columns` of those the model gets. */
  kept: number[];
}

const yOf = (d: MlDataset, s: PipeSpec, row: number) => classOf(d, s, row);
/** The prepared columns of a row of cells, in the table's column order, before any are dropped. */
function cellsOf(d: MlDataset, fitted: readonly Fitted[], cells: readonly Cell[]): number[] {
  return fitted.flatMap(f => {
    const raw = cells[columnIndex(d, f.column)];
    if (f.type === 'number') return [((typeof raw === 'number' ? raw : f.fill) - f.center) / f.spread];
    const v = typeof raw === 'string' ? raw : f.fill;
    return f.categories.map(k => k === v ? 1 : 0);
  });
}
/** Pearson's correlation by size; 0 when either never varies. */
function strength(x: readonly number[], y: readonly number[]): number {
  const mx = mean(x), my = mean(y);
  let xy = 0, xx = 0, yy = 0;
  for (let i = 0; i < x.length; i++) { const a = x[i] - mx, b = y[i] - my; xy += a * b; xx += a * a; yy += b * b; }
  return xx > 1e-12 && yy > 0 ? Math.abs(xy) / Math.sqrt(xx * yy) : 0;
}
const inTableOrder = (rows: readonly number[]) => [...rows].sort((a, b) => a - b);
const byStrength = (strengths: readonly number[]) => strengths.map((_, i) => i).sort((a, b) => strengths[b] - strengths[a] || a - b);

/** Everything the steps before the model learn, from these rows alone. */
export function learn(d: MlDataset, s: PipeSpec, on: readonly number[]): Learned {
  const rows = inTableOrder(on), how = { missing: s.fill, scale: s.scale } as const;
  const fitted = [...s.numbers, ...s.categories].map(id => fitColumn(columnOf(d, id), rows.map(r => rowsOf(d)[r][columnIndex(d, id)]), how));
  const columns = fitted.flatMap(f => { const { label } = columnOf(d, f.column); return f.type === 'number' ? [{ id: f.column, label }] : f.categories.map(v => ({ id: `${f.column}=${v}`, label: `${label}＝${v}` })); });
  if (s.keep === undefined) return { rows: rows.length, fitted, columns, kept: columns.map((_, i) => i) };
  const x = rows.map(r => cellsOf(d, fitted, rowsOf(d)[r])), y = rows.map(r => yOf(d, s, r)), strengths = columns.map((_, j) => strength(x.map(v => v[j]), y));
  return { rows: rows.length, fitted, columns, strengths, kept: inTableOrder(byStrength(strengths).slice(0, s.keep)) };
}
/** The numbers the model gets for a row. */
export const preparedRow = (d: MlDataset, l: Learned, row: number): number[] => prepared(d, l, rowsOf(d)[row]);
function prepared(d: MlDataset, l: Learned, cells: readonly Cell[]): number[] { const all = cellsOf(d, l.fitted, cells); return l.kept.map(j => all[j]); }

export interface Verdict { /** The class, by index. */ said: number; /** The probability of the second class. */ p: number }
export interface Pipe {
  spec: PipeSpec; learned: Learned;
  /** Its answer for a row of the table. */ answer: (row: number) => Verdict;
  /** Its answer for cells of the reader's own, in the table's column order. */ ask: (cells: readonly Cell[]) => Verdict;
  /** What it trained: a logistic regression's weights, one for each column kept, and its bias; a tree. */ linear?: { weights: number[]; bias: number }; tree?: TreeNode;
}
/** The pipeline trained on these rows. `learned`: the steps before the model, when they learned elsewhere (the mistake a lesson shows). */
export function fitPipe(d: MlDataset, s: PipeSpec, on: readonly number[], learned = learn(d, s, on)): Pipe {
  const rows = inTableOrder(on), train = rows.map(row => ({ row, x: preparedRow(d, learned, row), y: yOf(d, s, row) })), classes = classesOf(d, s), m = s.model;
  if (new Set(train.map(t => t.y)).size < classes.length) throw new Error('every class needs a training row');
  if (m.kind === 'tree') {
    const tree = growTree(train.map(t => t.x), train.map(t => t.y), { classes: classes.length, criterion: 'gini', maxDepth: m.depth, minLeaf: m.leaf ?? 1 });
    const ask = (cells: readonly Cell[]) => { const leaf = leafOf(tree, prepared(d, learned, cells)); return { said: leaf.value, p: leaf.counts[1] / leaf.at.length }; };
    return { spec: s, learned, tree, ask, answer: row => ask(rowsOf(d)[row]) };
  }
  const still = learned.kept.map(() => 0), plain = learned.kept.map(() => 1), features = learned.kept.map(j => learned.columns[j].id);
  const clf = settle({ spec: { features, target: s.target, split: s.split, scale: 'none', model: m }, split: { train: rows, validation: [], test: [] }, classes, center: still, spread: plain, train });
  const ask = (cells: readonly Cell[]) => { const v = classify(clf, prepared(d, learned, cells)); return { said: v.said, p: v.probabilities![1] }; };
  return { spec: s, learned, linear: clf.linear?.[1], ask, answer: row => ask(rowsOf(d)[row]) };
}

/** The rows that have the target: the test part, kept out, and the rest; both in table order. Gaps in a feature are filled, so they stay. */
export function pipeParts(d: MlDataset, s: PipeSpec): { held: number[]; learning: number[] } {
  const at = columnIndex(d, s.target), split = splitRows(rowsOf(d).flatMap((r, i) => r[at] === null ? [] : [i]), s.split);
  return { held: inTableOrder(split.test), learning: inTableOrder([...split.train, ...split.validation]) };
}
export const pipeFolds = (d: MlDataset, s: PipeSpec, k: number, seed: number): Fold[] => foldsOf(pipeParts(d, s).learning, { kind: 'stratified', k, seed }, r => yOf(d, s, r));
const share = (d: MlDataset, s: PipeSpec, rows: readonly number[], said: (row: number) => number) => rows.filter(r => said(r) === yOf(d, s, r)).length / rows.length;
export type Where = 'inside' | 'outside';
/** Each fold's share of right answers. inside: the whole pipeline learns from the fold's training rows. outside: the steps before the model learned from every row of the folds, the scored ones too. */
export function pipeScores(d: MlDataset, s: PipeSpec, folds: readonly Fold[], where: Where): Scores & { learned: Learned[] } {
  const whole = where === 'outside' ? learn(d, s, [...folds[0].train, ...folds[0].test]) : undefined;
  const pipes = folds.map(f => fitPipe(d, s, f.train, whole));
  return { ...summary(folds.map((f, i) => share(d, s, f.test, r => pipes[i].answer(r).said))), learned: pipes.map(p => p.learned) };
}
/** The test part's share of right answers, the pipeline trained on every other row. */
export function pipeFinal(d: MlDataset, s: PipeSpec): number { const { held, learning } = pipeParts(d, s), pipe = fitPipe(d, s, learning); return share(d, s, held, r => pipe.answer(r).said); }

// ---- several pipelines answering together ------------------------------------------------------------------------------------
/** How many pipelines a lesson's team has. */
export const PIPE_MEMBERS = 3;
export const TEAM_WAYS = ['hard', 'soft', 'stack'] as const;
export type TeamWay = typeof TEAM_WAYS[number];
interface Together {
  /** Each member's answer. */ members: Verdict[];
  /** The class most members say. */ hard: number;
  /** From the mean of the members' probabilities. */ soft: Verdict;
  /** From a logistic regression on the members' probabilities; only when the team was given inner folds. */ stack?: Verdict;
}
export interface TeamRow extends Together { row: number; y: number }
export interface Team { answer: (row: number) => Together; /** The stack's logistic regression: a weight for each member, and the bias. */ meta?: { weights: number[]; bias: number } }
/** The stack's model: a logistic regression on the probabilities each member gave for rows it did not train on. */
function metaOf(d: MlDataset, members: readonly PipeSpec[], rows: readonly number[], inner: FoldSpec): { weights: number[]; bias: number } {
  const y = (r: number) => yOf(d, members[0], r), given = new Map<number, number[]>();
  for (const f of foldsOf(rows, inner, y)) { const own = members.map(m => fitPipe(d, m, f.train)); for (const r of f.test) given.set(r, own.map(p => p.answer(r).p)); }
  const linear = fitLogistic(rows.map(r => given.get(r)!), rows.map(y), 2, 1);
  if (!linear) throw new Error('the stack does not settle on these rows');
  return linear[1];
}
/** The members trained on these rows; with `inner`, a stack too. An odd number of members, so votes cannot tie. */
export function fitTeam(d: MlDataset, members: readonly PipeSpec[], on: readonly number[], inner?: FoldSpec): Team {
  if (members.length % 2 === 0) throw new Error('a team needs an odd number of members');
  const rows = inTableOrder(on), full = members.map(m => fitPipe(d, m, rows)), meta = inner && metaOf(d, members, rows, inner), verdict = (p: number): Verdict => ({ said: p > 0.5 ? 1 : 0, p });
  return { meta, answer: row => {
    const own = full.map(p => p.answer(row));
    return { members: own, hard: own.filter(v => v.said === 1).length > own.length / 2 ? 1 : 0, soft: verdict(mean(own.map(v => v.p))),
      ...meta && { stack: verdict(sigmoid(own.reduce((s, v, j) => s + v.p * meta.weights[j], meta.bias))) } };
  } };
}
/** Every row of the folds, answered by a team that did not train on it; in table order. */
export function teamAnswers(d: MlDataset, members: readonly PipeSpec[], folds: readonly Fold[], inner?: FoldSpec): TeamRow[] {
  return folds.flatMap(f => { const team = fitTeam(d, members, f.train, inner); return f.test.map(row => ({ row, y: yOf(d, members[0], row), ...team.answer(row) })); }).sort((a, b) => a.row - b.row);
}
/** What a member (by place) or a way of answering together says of a row. */
export function saidBy(t: TeamRow, who: number | TeamWay): number {
  if (typeof who === 'number') return t.members[who].said;
  if (who === 'hard') return t.hard;
  const v = t[who];
  if (!v) throw new Error('this team has no stack');
  return v.said;
}
/** Each fold's share of right answers of one member (by place) or of one way of answering together. */
export function teamScores(folds: readonly Fold[], answers: readonly TeamRow[], who: number | TeamWay): Scores {
  const by = new Map(answers.map(a => [a.row, a]));
  return summary(folds.map(f => f.test.filter(r => { const a = by.get(r)!; return saidBy(a, who) === a.y; }).length / f.test.length));
}

// ---- what may be asked -------------------------------------------------------------------------------------------------------
export const MAX_TREE_DEPTH = 6;
/** Everything wrong with this pipeline on these folds (empty when every fold trains). */
export function pipeProblems(d: MlDataset, s: PipeSpec, folds: FoldSpec): string[] {
  const problems: string[] = [], m = s.model, all = [...s.numbers, ...s.categories];
  for (const id of [...all, s.target]) if (!d.columns.some(c => c.id === id)) problems.push(`there is no column ${id}`);
  if (!all.length || new Set([...all, s.target]).size !== all.length + 1) problems.push('needs distinct features other than the target');
  if (problems.length) return problems;
  if (s.numbers.some(id => columnOf(d, id).type !== 'number') || s.categories.some(id => columnOf(d, id).type !== 'category')) return ['number features must be number columns, category features category columns'];
  const target = columnOf(d, s.target);
  if (target.type !== 'category' || target.values.length !== 2) return [`the target ${s.target} must be a category column of two values`];
  if (m.kind === 'knn' && (!Number.isInteger(m.k) || m.k < 1 || m.k % 2 === 0)) return ['k must be odd, so two classes cannot tie'];
  if (m.kind === 'logistic' && !(m.c > 0)) return ['c must be above 0'];
  if (m.kind === 'tree' && !(Number.isInteger(m.depth) && m.depth >= 1 && m.depth <= MAX_TREE_DEPTH)) return [`a tree's depth is 1…${MAX_TREE_DEPTH}`];
  if (m.kind === 'tree' && m.leaf !== undefined && !(Number.isInteger(m.leaf) && m.leaf >= 1)) return ['a leaf needs at least one row'];
  if (s.keep !== undefined && !(Number.isInteger(s.keep) && s.keep >= 1)) return ['keep must be a whole number from 1'];
  if (!(s.split.test > 0 && s.split.test < 1)) return ['the test share is between 0 and 1'];
  const { held, learning } = pipeParts(d, s), classAt = (r: number) => yOf(d, s, r), bad = foldProblems(learning, folds, classAt);
  if (!held.length) return ['the test part needs a row'];
  if (bad.length) return bad;
  for (const [i, f] of foldsOf(learning, folds, classAt).entries()) {
    for (const id of all) if (f.train.every(r => rowsOf(d)[r][columnIndex(d, id)] === null)) return [`fold ${i + 1}: ${id} has no value to learn from`];
    const l = learn(d, s, f.train);
    if (s.keep !== undefined && s.keep > l.columns.length) return [`fold ${i + 1}: only ${l.columns.length} columns to keep ${s.keep} of`];
    if (m.kind === 'knn' && m.k > f.train.length) return [`fold ${i + 1} trains on fewer than k rows`];
    try { fitPipe(d, s, f.train, l); } catch (err) { return [`fold ${i + 1}: ${(err as Error).message}`]; }
  }
  return [];
}
/** Why rounding could decide which columns are kept: the last one kept goes with the target as much as the first one dropped. */
export function keepDoubt(l: Learned): string | undefined {
  if (!l.strengths || l.kept.length === l.columns.length) return undefined;
  const order = byStrength(l.strengths), [a, b] = [order[l.kept.length - 1], order[l.kept.length]];
  return l.strengths[a] - l.strengths[b] <= 1e-9 ? `${l.columns[a].id} and ${l.columns[b].id} go with the target as much` : undefined;
}
/** Why rounding could decide an answer of this pipeline on these folds: what is kept, or a probability of one half. No lesson may ask for it. */
export function pipeDoubt(d: MlDataset, s: PipeSpec, folds: readonly Fold[], where: Where): string | undefined {
  const whole = where === 'outside' ? learn(d, s, [...folds[0].train, ...folds[0].test]) : undefined;
  for (const [i, f] of folds.entries()) {
    const pipe = fitPipe(d, s, f.train, whole), why = keepDoubt(pipe.learned) ?? knnDoubt(d, pipe, f) ?? treeDoubt(d, pipe, f);
    if (why) return `fold ${i + 1}: ${why}`;
    for (const r of f.test) if (Math.abs(pipe.answer(r).p - 0.5) <= 1e-9) return `fold ${i + 1}: row ${r + 1} is as likely one class as the other`;
  }
  return undefined;
}
/** k-NN: the k-th nearest row and the next are as far, and of different classes. */
function knnDoubt(d: MlDataset, pipe: Pipe, f: Fold): string | undefined {
  const m = pipe.spec.model;
  if (m.kind !== 'knn' || m.k >= f.train.length) return undefined;
  const train = f.train.map(r => ({ x: preparedRow(d, pipe.learned, r), y: yOf(d, pipe.spec, r) }));
  for (const r of f.test) {
    const x = preparedRow(d, pipe.learned, r), far = train.map(t => ({ y: t.y, d: t.x.reduce((s, v, j) => s + (m.metric === 'euclidean' ? (v - x[j]) * (v - x[j]) : Math.abs(v - x[j])), 0) })).sort((a, b) => a.d - b.d);
    if (far[m.k].d - far[m.k - 1].d <= 1e-9 && new Set(far.filter(t => Math.abs(t.d - far[m.k].d) <= 1e-9).map(t => t.y)).size > 1) return `row ${r + 1} has two rows as far at the k-th place`;
  }
  return undefined;
}
/** A tree: two questions as pure as each other, of which another program may ask the other. */
function treeDoubt(d: MlDataset, pipe: Pipe, f: Fold): string | undefined {
  const m = pipe.spec.model;
  if (m.kind !== 'tree') return undefined;
  // A category of two values makes two columns that ask the same question of every row: that is no doubt, so one of them will do.
  const all = rowsOf(d).map((_, r) => preparedRow(d, pipe.learned, r)), own = all[0].map((_, j) => j).filter(j => !all[0].some((_, i) => i < j && all.every(x => (x[i] === 0 || x[i] === 1) && x[i] + x[j] === 1)));
  const rows = inTableOrder(f.train), X = rows.map(r => own.map(j => all[r][j])), y = rows.map(r => yOf(d, pipe.spec, r));
  const even = evenQuestion(X, y, 2, m.leaf ?? 1, growTree(X, y, { classes: 2, criterion: 'gini', maxDepth: m.depth, minLeaf: m.leaf ?? 1 }));
  return even && `a node of ${even.at.length} rows has two questions as pure as each other`;
}
/** The same for a team: any member's doubt, in the folds and (for a stack) in the inner ones; or a mean or a stack of one half. */
export function teamDoubt(d: MlDataset, members: readonly PipeSpec[], folds: readonly Fold[], answers: readonly TeamRow[], inner?: FoldSpec): string | undefined {
  for (const [i, m] of members.entries()) {
    const why = pipeDoubt(d, m, folds, 'inside') ?? (inner && folds.map(f => pipeDoubt(d, m, foldsOf(f.train, inner, r => yOf(d, m, r)), 'inside')).find(w => w));
    if (why) return `member ${i + 1}, ${why}`;
  }
  for (const a of answers) if (Math.abs(a.soft.p - 0.5) <= 1e-9 || (a.stack && Math.abs(a.stack.p - 0.5) <= 1e-9)) return `row ${a.row + 1} is as likely one class as the other`;
  return undefined;
}
