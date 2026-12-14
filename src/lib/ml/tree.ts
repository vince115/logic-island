import { isSeed, mulberry32 } from '@/lib/llm/prng';
import { classesOf, MAX_CLASSES } from './classification';
import { columnIndex, columnOf, rowsOf, rowsWhere, type Condition, type MlDataset } from './data';
import { PARTS, splitRows, type Part, type PrepSpec, type Split } from './prep';
import { mean } from './stats';
import { log } from './strict';

/*
 * ME3 (ENG-ML4a, docs/curriculum/ML4A_TREE_EXPLORER.md): decision trees on number features, and two ways to put many of
 * them together: a random forest (each tree on its own bootstrap sample, then a vote) and gradient boosting (each tree
 * on what is left of the error). A tree asks "is the feature at most t?", as scikit-learn's do; tests/python-science.test.ts
 * compares the two. Where two splits are equally good, the earlier feature and the smaller t are taken; scikit-learn
 * draws lots for the feature.
 */
export const CRITERIA = ['gini', 'entropy'] as const;
export type Criterion = typeof CRITERIA[number];
interface Data { features: string[]; target: string; split: PrepSpec['split'] }
interface Limits { /** The most questions on the way to a leaf. */ maxDepth: number; /** The fewest training rows in a leaf. */ minLeaf: number }
/** A decision tree on a category column of two or three values. */
export interface TreeSpec extends Data, Limits { criterion: Criterion }
/** A random forest, its trees grown with Gini. `maxFeatures`: how many features, drawn afresh at every node, a split may choose from. */
export interface ForestSpec extends Data, Limits { kind: 'forest'; trees: number; maxFeatures: number; /** Of the bootstrap samples and the feature draws. */ seed: number }
/** Gradient boosting on a number column: from the training mean, each round adds `rate` times a tree grown on the residuals. */
export interface BoostSpec extends Data, Limits { kind: 'boosting'; rounds: number; rate: number }
export type EnsembleSpec = ForestSpec | BoostSpec;
/** 40 trees: the stability view grows eight forests in one move of a slider, within 100 ms on a phone six times slower than a desk. */
export const MAX_DEPTH = 12, MAX_TREES = 40, MAX_ROUNDS = 200;

// ---- impurity -----------------------------------------------------------------------------------------------------
const LN2 = 0.6931471805599453;
/** Gini: 1 − the sum of squared shares. Entropy: − the sum of share × log₂ share, in bits. 0 when the rows are all of one class. */
export function impurity(counts: readonly number[], criterion: Criterion): number {
  const n = counts.reduce((a, b) => a + b, 0);
  if (!n) return 0;
  if (criterion === 'gini') return 1 - counts.reduce((s, c) => s + (c / n) * (c / n), 0);
  return counts.reduce((s, c) => c && c < n ? s - c / n * (log(c / n) / LN2) : s, 0);
}

// ---- growing a tree -----------------------------------------------------------------------------------------------
export interface TreeNode {
  /** The training rows here, by their place in the list the tree was grown on. */
  at: number[];
  depth: number;
  /** Classification: the rows of each class. Regression: empty. */
  counts: number[];
  /** Classification: the class most rows have, the first on a tie. Regression: the mean. */
  value: number;
  /** Classification: the impurity. Regression: the variance. */
  impurity: number;
  /** A question: rows whose feature is at most the threshold go left. Absent in a leaf. */
  question?: { feature: number; threshold: number; left: TreeNode; right: TreeNode };
}
interface Grow extends Limits {
  /** The number of classes; 0 for a regression tree. */
  classes: number;
  criterion: Criterion;
  /** The features a node may ask about; every one by default. */
  choose?: () => readonly number[];
}
export interface SplitChoice { feature: number; threshold: number; /** The weighted mean of the impurities of the two sides. */ after: number }

/** The purest split of the rows among these features, or undefined when none keeps `minLeaf` rows on both sides. `sorted[j]` has the rows in order of feature j. */
function purest(X: readonly (readonly number[])[], y: readonly number[], sorted: readonly (readonly number[])[], g: Grow, features: readonly number[]): SplitChoice | undefined {
  const n = sorted[0].length, classes = g.classes, left = new Array<number>(classes), right = new Array<number>(classes), total = new Array<number>(classes).fill(0);
  let sum = 0, squares = 0, best: SplitChoice | undefined;
  for (const i of sorted[0]) if (classes) total[y[i]]++; else { sum += y[i]; squares += y[i] * y[i]; }
  // Written out in loops: a forest comes here hundreds of times for every move of a slider.
  for (const j of features) {
    const order = sorted[j];
    let leftSum = 0;
    for (let k = 0; k < classes; k++) { left[k] = 0; right[k] = total[k]; }
    for (let i = 0; i + 1 < n; i++) {
      const row = order[i], v = X[row][j], next = X[order[i + 1]][j], m = i + 1;
      if (classes) { left[y[row]]++; right[y[row]]--; } else leftSum += y[row];
      if (v === next || m < g.minLeaf || n - m < g.minLeaf) continue;
      let after: number;
      if (!classes) after = (squares - leftSum * leftSum / m - (sum - leftSum) * (sum - leftSum) / (n - m)) / n;
      else if (g.criterion === 'gini') {
        let l = 0, r = 0;
        for (let k = 0; k < classes; k++) { l += left[k] * left[k]; r += right[k] * right[k]; }
        after = 1 - (l / m + r / (n - m)) / n;
      } else after = (m * impurity(left, g.criterion) + (n - m) * impurity(right, g.criterion)) / n;
      // An improvement smaller than rounding can make is a tie: the one found first stays.
      if (!best || after < best.after - 1e-12 * (1 + Math.abs(best.after))) best = { feature: j, threshold: (v + next) / 2, after };
    }
  }
  return best;
}

/** The rows in the order of each feature. */
const ordersOf = (X: readonly (readonly number[])[]): number[][] => X[0].map((_, j) => X.map((_, i) => i).sort((a, b) => X[a][j] - X[b][j] || a - b));
/** Grows a tree on rows of features X and classes (or numbers) y. `orders`: ordersOf(X), when many trees grow on it. */
export function growTree(X: readonly (readonly number[])[], y: readonly number[], g: Grow, orders = ordersOf(X)): TreeNode {
  const every = X[0].map((_, j) => j), side = new Uint8Array(X.length);
  const node = (sorted: number[][], at: number[], depth: number): TreeNode => {
    const counts = new Array<number>(g.classes).fill(0);
    let value = 0, spread = 0;
    if (g.classes) { for (const i of at) counts[y[i]]++; value = elected(counts); spread = impurity(counts, g.criterion); }
    else { for (const i of at) value += y[i]; value /= at.length; for (const i of at) spread += (y[i] - value) * (y[i] - value); spread /= at.length; }
    const here: TreeNode = { at, depth, counts, value, impurity: spread };
    if (depth >= g.maxDepth || here.impurity <= 1e-12 || at.length < 2 * g.minLeaf) return here;
    const best = purest(X, y, sorted, g, g.choose?.() ?? every);
    if (!best) return here;
    for (const i of at) side[i] = X[i][best.feature] <= best.threshold ? 1 : 0;
    const keep = (want: number) => sorted.map(order => order.filter(i => side[i] === want)), [l, r] = [keep(1), keep(0)], [atLeft, atRight] = [at.filter(i => side[i]), at.filter(i => !side[i])];
    const left = node(l, atLeft, depth + 1);
    return { ...here, question: { feature: best.feature, threshold: best.threshold, left, right: node(r, atRight, depth + 1) } };
  };
  return node(orders, X.map((_, i) => i), 0);
}
/** The first node of a Gini classification tree where another question is as pure as the one asked, so that another program may ask that one (scikit-learn draws the order it looks in). */
export function evenQuestion(X: readonly (readonly number[])[], y: readonly number[], classes: number, minLeaf: number, tree: TreeNode): TreeNode | undefined {
  if (!tree.question) return undefined;
  const { at, question: { left, right } } = tree, gini = (counts: readonly number[]) => impurity(counts, 'gini'), asked = (left.at.length * gini(left.counts) + right.at.length * gini(right.counts)) / at.length;
  let even = 0;
  for (let j = 0; j < X[0].length; j++) {
    const order = [...at].sort((a, b) => X[a][j] - X[b][j]), l = new Array<number>(classes).fill(0), r = [...tree.counts];
    for (let m = 1; m < order.length; m++) {
      l[y[order[m - 1]]]++; r[y[order[m - 1]]]--;
      if (X[order[m - 1]][j] === X[order[m]][j] || m < minLeaf || order.length - m < minLeaf) continue;
      if (Math.abs((m * gini(l) + (order.length - m) * gini(r)) / order.length - asked) <= 1e-9) even++;
    }
  }
  return even > 1 ? tree : evenQuestion(X, y, classes, minLeaf, left) ?? evenQuestion(X, y, classes, minLeaf, right);
}
/** The nodes from the root to the leaf that a point ends in. */
export function pathOf(tree: TreeNode, x: readonly number[]): TreeNode[] {
  const path = [tree];
  for (let t = tree; t.question; path.push(t)) t = x[t.question.feature] <= t.question.threshold ? t.question.left : t.question.right;
  return path;
}
export function leafOf(tree: TreeNode, x: readonly number[]): TreeNode {
  let t = tree;
  while (t.question) t = x[t.question.feature] <= t.question.threshold ? t.question.left : t.question.right;
  return t;
}
export const leavesOf = (t: TreeNode): TreeNode[] => t.question ? [...leavesOf(t.question.left), ...leavesOf(t.question.right)] : [t];
export const depthOf = (t: TreeNode): number => t.question ? 1 + Math.max(depthOf(t.question.left), depthOf(t.question.right)) : 0;

// ---- a tree on a dataset ------------------------------------------------------------------------------------------
/** The rows that have the target and every feature, split by the seed; the training rows in table order. */
export function treeSplit(d: MlDataset, spec: Data): Split {
  const at = [...spec.features, spec.target].map(id => columnIndex(d, id));
  const split = splitRows(rowsOf(d).flatMap((row, i) => at.every(j => row[j] !== null) ? [i] : []), spec.split);
  return { ...split, train: [...split.train].sort((a, b) => a - b) };
}
export const featuresOf = (d: MlDataset, spec: Data, row: number): number[] => spec.features.map(f => rowsOf(d)[row][columnIndex(d, f)] as number);
const classAt = (d: MlDataset, spec: Data, row: number) => classesOf(d, spec).indexOf(rowsOf(d)[row][columnIndex(d, spec.target)] as string);
const numberAt = (d: MlDataset, spec: Data, row: number) => rowsOf(d)[row][columnIndex(d, spec.target)] as number;

export interface FittedTree { spec: TreeSpec; split: Split; classes: string[]; tree: TreeNode }
export function fitTree(d: MlDataset, spec: TreeSpec): FittedTree {
  const split = treeSplit(d, spec), classes = classesOf(d, spec);
  return { spec, split, classes, tree: growTree(split.train.map(r => featuresOf(d, spec, r)), split.train.map(r => classAt(d, spec, r)), { classes: classes.length, criterion: spec.criterion, maxDepth: spec.maxDepth, minLeaf: spec.minLeaf }) };
}
export interface Share { n: number; correct: number; accuracy: number }
const share = (truth: readonly number[], said: readonly number[]): Share => { const correct = truth.filter((t, i) => t === said[i]).length; return { n: truth.length, correct, accuracy: correct / truth.length }; };
export const scoreTree = (d: MlDataset, f: FittedTree, part: Part): Share => share(f.split[part].map(r => classAt(d, f.spec, r)), f.split[part].map(r => leafOf(f.tree, featuresOf(d, f.spec, r)).value));

export type PartValue = Partial<Record<Part, number>>;
const partsIn = (split: Split) => PARTS.filter(p => split[p].length);
/** Each part's accuracy, and the leaves, by the greatest depth allowed: 0 (a single leaf) to max. */
export function accuracyByDepth(d: MlDataset, spec: TreeSpec, max: number): { depth: number; leaves: number; accuracy: PartValue }[] {
  return Array.from({ length: max + 1 }, (_, depth) => {
    const f = fitTree(d, { ...spec, maxDepth: depth });
    return { depth, leaves: leavesOf(f.tree).length, accuracy: Object.fromEntries(partsIn(f.split).map(p => [p, scoreTree(d, f, p).accuracy])) };
  });
}

// ---- one split, by hand -------------------------------------------------------------------------------------------
export interface SplitReport { before: number; counts: number[]; left: { counts: number[]; impurity: number }; right: { counts: number[]; impurity: number }; /** Weighted by rows. */ after: number; gain: number }
const countsOf = (d: MlDataset, target: string, rows: readonly number[]) => { const at = columnIndex(d, target); return classesOf(d, { target }).map(c => rows.filter(r => rowsOf(d)[r][at] === c).length); };
/** The classes, and their impurity, of the rows that meet the conditions (every row without any). */
export const impurityOf = (d: MlDataset, target: string, criterion: Criterion, where?: readonly Condition[]): number => impurity(countsOf(d, target, rowsWhere(d, where)), criterion);
/** What "is the feature at most the threshold?" does to rows; undefined when they all answer alike. */
export function reportSplit(d: MlDataset, target: string, criterion: Criterion, feature: string, threshold: number, rows: readonly number[]): SplitReport | undefined {
  const at = columnIndex(d, feature), known = rows.filter(r => typeof rowsOf(d)[r][at] === 'number'), l = known.filter(r => (rowsOf(d)[r][at] as number) <= threshold), r = known.filter(x => (rowsOf(d)[x][at] as number) > threshold);
  if (!l.length || !r.length) return undefined;
  const side = (list: readonly number[]) => { const counts = countsOf(d, target, list); return { counts, impurity: impurity(counts, criterion) }; };
  const left = side(l), right = side(r), counts = countsOf(d, target, known), before = impurity(counts, criterion), after = (l.length * left.impurity + r.length * right.impurity) / known.length;
  return { before, counts, left, right, after, gain: before - after };
}
/** The places a feature can be cut: half-way between each value and the next. */
export function cutsOf(d: MlDataset, feature: string, rows: readonly number[]): number[] {
  const at = columnIndex(d, feature), values = [...new Set(rows.flatMap(r => { const v = rowsOf(d)[r][at]; return typeof v === 'number' ? [v] : []; }))].sort((a, b) => a - b);
  return values.slice(1).map((v, i) => (values[i] + v) / 2);
}
/** Every possible first question of these rows, the purest first; ties in the features' order. */
export function rankedSplits(d: MlDataset, target: string, criterion: Criterion, features: readonly string[], rows: readonly number[]): { feature: string; threshold: number; gain: number }[] {
  return features.flatMap(f => cutsOf(d, f, rows).flatMap(threshold => { const s = reportSplit(d, target, criterion, f, threshold, rows); return s ? [{ feature: f, threshold, gain: s.gain }] : []; })).sort((a, b) => Math.abs(a.gain - b.gain) <= 1e-12 ? 0 : b.gain - a.gain);
}

// ---- random forest ------------------------------------------------------------------------------------------------
export interface Forest {
  spec: ForestSpec; split: Split; classes: string[];
  trees: { tree: TreeNode; /** How many times each training row (by its place in the list) was drawn. */ drawn: number[] }[];
}
export function fitForest(d: MlDataset, spec: ForestSpec): Forest {
  const split = treeSplit(d, spec), classes = classesOf(d, spec), n = split.train.length, p = spec.features.length;
  const X = split.train.map(r => featuresOf(d, spec, r)), y = split.train.map(r => classAt(d, spec, r)), orders = ordersOf(X);
  return { spec, split, classes, trees: Array.from({ length: spec.trees }, (_, t) => {
    // A seed of its own for every tree, so more trees leave the earlier ones as they are.
    const u = mulberry32((spec.seed * 1000 + t) % 4294967296), picks = Array.from({ length: n }, () => Math.floor(u() * n)).sort((a, b) => a - b), drawn = new Array<number>(n).fill(0);
    for (const i of picks) drawn[i]++;
    // Where each row's copies are in picks, so that their orders come from the rows' without sorting again.
    const from: number[] = [];
    drawn.reduce((at, k, i) => { from[i] = at; return at + k; }, 0);
    const own = orders.map(order => { const list: number[] = []; for (const i of order) for (let k = 0; k < drawn[i]; k++) list.push(from[i] + k); return list; });
    const choose = () => {
      const left = Array.from({ length: p }, (_, j) => j), taken: number[] = [];
      while (taken.length < spec.maxFeatures) taken.push(left.splice(Math.floor(u() * left.length), 1)[0]);
      return taken.sort((a, b) => a - b);
    };
    return { drawn, tree: growTree(picks.map(i => X[i]), picks.map(i => y[i]), { classes: classes.length, criterion: 'gini', maxDepth: spec.maxDepth, minLeaf: spec.minLeaf, ...spec.maxFeatures < p ? { choose } : {} }, own) };
  }) };
}
/** How many of the trees say each class. */
export function votesOf(f: Forest, x: readonly number[]): number[] {
  const votes = f.classes.map(() => 0);
  for (const { tree } of f.trees) votes[leafOf(tree, x).value]++;
  return votes;
}
/** The class with the most votes, the first on a tie. */
export const elected = (votes: readonly number[]) => votes.reduce((best, v, k) => v > votes[best] ? k : best, 0);
export const scoreForest = (d: MlDataset, f: Forest, part: Part): Share => share(f.split[part].map(r => classAt(d, f.spec, r)), f.split[part].map(r => elected(votesOf(f, featuresOf(d, f.spec, r)))));
export const outOfBag = (f: Forest, tree: number) => f.trees[tree].drawn.filter(n => n === 0).length;
/**
 * Out-of-bag: each training row is put to the trees that did not draw it. Rows every tree drew are left out. After 1
 * tree, 2 trees, … the accuracy of the parts and of the out-of-bag rows (NaN when there are none).
 */
export function accuracyByTrees(d: MlDataset, f: Forest): { trees: number; accuracy: PartValue; oob: number }[] {
  const parts = partsIn(f.split), rows = Object.fromEntries(parts.map(p => [p, f.split[p].map(r => ({ x: featuresOf(d, f.spec, r), y: classAt(d, f.spec, r), votes: f.classes.map(() => 0) }))]));
  const bag = f.split.train.map(r => ({ x: featuresOf(d, f.spec, r), y: classAt(d, f.spec, r), votes: f.classes.map(() => 0), any: false }));
  return f.trees.map(({ tree, drawn }, t) => {
    const accuracy: PartValue = {};
    for (const p of parts) { for (const r of rows[p]) r.votes[leafOf(tree, r.x).value]++; accuracy[p] = rows[p].filter(r => elected(r.votes) === r.y).length / rows[p].length; }
    bag.forEach((r, i) => { if (!drawn[i]) { r.votes[leafOf(tree, r.x).value]++; r.any = true; } });
    const asked = bag.filter(r => r.any);
    return { trees: t + 1, accuracy, oob: asked.length ? asked.filter(r => elected(r.votes) === r.y).length / asked.length : NaN };
  });
}
/** The accuracy on the test rows of one tree grown on all the training rows, and of the forest, when the rows are split by each seed. */
export const STABILITY_SEEDS = [1, 2, 3, 4, 5, 6, 7, 8];
export function stability(d: MlDataset, spec: ForestSpec): { seed: number; tree: number; forest: number }[] {
  return STABILITY_SEEDS.map(seed => {
    const s = { ...spec, split: { ...spec.split, seed } }, one: TreeSpec = { features: spec.features, target: spec.target, split: s.split, criterion: 'gini', maxDepth: spec.maxDepth, minLeaf: spec.minLeaf };
    return { seed, tree: scoreTree(d, fitTree(d, one), 'test').accuracy, forest: scoreForest(d, fitForest(d, s), 'test').accuracy };
  });
}

// ---- gradient boosting --------------------------------------------------------------------------------------------
export interface Boosted { spec: BoostSpec; split: Split; /** The training mean: the prediction before any tree. */ start: number; trees: TreeNode[] }
export function fitBoosting(d: MlDataset, spec: BoostSpec): Boosted {
  const split = treeSplit(d, spec), X = split.train.map(r => featuresOf(d, spec, r)), y = split.train.map(r => numberAt(d, spec, r)), start = mean(y), said = y.map(() => start), orders = ordersOf(X);
  const trees = Array.from({ length: spec.rounds }, () => {
    const tree = growTree(X, y.map((v, i) => v - said[i]), { classes: 0, criterion: 'gini', maxDepth: spec.maxDepth, minLeaf: spec.minLeaf }, orders);
    X.forEach((x, i) => { said[i] += spec.rate * leafOf(tree, x).value; });
    return tree;
  });
  return { spec, split, start, trees };
}
/** The prediction for a point after the first `rounds` trees. */
export const boostedAt = (b: Boosted, x: readonly number[], rounds = b.trees.length) => { let s = b.start; for (let t = 0; t < rounds; t++) s += b.spec.rate * leafOf(b.trees[t], x).value; return s; };
/** The mean squared error of each part after 0, 1, 2, … rounds. */
export function errorsByRound(d: MlDataset, b: Boosted): { round: number; errors: PartValue }[] {
  const parts = partsIn(b.split), rows = Object.fromEntries(parts.map(p => [p, b.split[p].map(r => ({ x: featuresOf(d, b.spec, r), y: numberAt(d, b.spec, r), said: b.start }))]));
  const errors = (): PartValue => Object.fromEntries(parts.map(p => [p, mean(rows[p].map(r => (r.y - r.said) * (r.y - r.said)))]));
  return [{ round: 0, errors: errors() }, ...b.trees.map((tree, t) => {
    for (const p of parts) for (const r of rows[p]) r.said += b.spec.rate * leafOf(tree, r.x).value;
    return { round: t + 1, errors: errors() };
  })];
}
/** Each training row after some rounds: its value, the prediction and what is left of the error. */
export function residualsAt(d: MlDataset, b: Boosted, rounds: number): { row: number; x: number[]; y: number; said: number; residual: number }[] {
  return b.split.train.map(row => { const x = featuresOf(d, b.spec, row), y = numberAt(d, b.spec, row), said = boostedAt(b, x, rounds); return { row, x, y, said, residual: y - said }; });
}

// ---- validation ---------------------------------------------------------------------------------------------------
function dataProblems(d: MlDataset, spec: Data & Limits): string[] {
  const problems: string[] = [], { test, validation = 0, seed } = spec.split;
  for (const id of [...spec.features, spec.target]) if (!d.columns.some(c => c.id === id)) problems.push(`there is no column ${id}`);
  if (!spec.features.length || new Set(spec.features).size !== spec.features.length) problems.push('needs distinct features');
  if (problems.length) return problems;
  for (const id of spec.features) if (columnOf(d, id).type !== 'number') problems.push(`the feature ${id} must be a number column`);
  if (spec.features.includes(spec.target)) problems.push('the target is not a feature');
  if (!isSeed(seed)) problems.push(`seed ${seed} must be an integer 0…4294967295`);
  if (!(test > 0) || !(validation >= 0) || !(test + validation < 1)) problems.push('the test share is above 0, the validation share at least 0, and together below 1');
  if (!Number.isInteger(spec.maxDepth) || spec.maxDepth < 0 || spec.maxDepth > MAX_DEPTH) problems.push(`the greatest depth is 0…${MAX_DEPTH}`);
  if (!Number.isInteger(spec.minLeaf) || spec.minLeaf < 1) problems.push('a leaf keeps at least 1 row');
  if (problems.length) return problems;
  const split = treeSplit(d, spec);
  if (split.train.length < 2 || split.test.length < 2 || (validation > 0 && split.validation.length < 2)) problems.push('every part of the split needs at least two rows');
  return problems;
}
function classProblems(d: MlDataset, spec: Data): string[] {
  const target = columnOf(d, spec.target);
  return target.type !== 'category' || target.values.length < 2 || target.values.length > MAX_CLASSES ? [`the target ${spec.target} must be a category column of 2…${MAX_CLASSES} values`] : [];
}
/** Everything wrong with a decision tree on this dataset (empty when it can be grown and scored). */
export function treeProblems(d: MlDataset, spec: TreeSpec): string[] {
  const problems = dataProblems(d, spec);
  if (problems.length) return problems;
  return [...classProblems(d, spec), ...CRITERIA.includes(spec.criterion) ? [] : [`there is no criterion ${spec.criterion}`]];
}
/** Likewise for a forest or boosting. */
export function ensembleProblems(d: MlDataset, spec: EnsembleSpec): string[] {
  const problems = dataProblems(d, spec);
  if (problems.length) return problems;
  if (spec.maxDepth < 1) problems.push('the trees need a depth of at least 1');
  if (spec.kind === 'forest') {
    problems.push(...classProblems(d, spec));
    if (!Number.isInteger(spec.trees) || spec.trees < 1 || spec.trees > MAX_TREES) problems.push(`a forest has 1…${MAX_TREES} trees`);
    if (!Number.isInteger(spec.maxFeatures) || spec.maxFeatures < 1 || spec.maxFeatures > spec.features.length) problems.push(`a split chooses from 1…${spec.features.length} features`);
    if (!isSeed(spec.seed)) problems.push(`seed ${spec.seed} must be an integer 0…4294967295`);
  } else {
    if (columnOf(d, spec.target).type !== 'number') problems.push(`boosting predicts a number column, which ${spec.target} is not`);
    if (!Number.isInteger(spec.rounds) || spec.rounds < 1 || spec.rounds > MAX_ROUNDS) problems.push(`boosting takes 1…${MAX_ROUNDS} rounds`);
    if (!(spec.rate > 0 && spec.rate <= 1)) problems.push('the learning rate is above 0 and at most 1');
  }
  return problems;
}
