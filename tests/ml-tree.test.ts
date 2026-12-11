import { describe, expect, it } from 'vitest';
import { rowsOf, rowsWhere, type MlDataset } from '@/lib/ml/data';
import { mlContentProblems, mlQueryValue, type EnsembleExplorer, type MlLessonContent, type MlQuery, type TreeExplorer } from '@/lib/ml/lesson';
import { accuracyByDepth, accuracyByTrees, boostedAt, cutsOf, depthOf, elected, ensembleProblems, errorsByRound, featuresOf, fitBoosting, fitForest, fitTree, growTree, impurity, leafOf, leavesOf, MAX_TREES, outOfBag, pathOf, rankedSplits, reportSplit, residualsAt, scoreForest, scoreTree, stability, treeProblems, treeSplit, votesOf, type TreeNode } from '@/lib/ml/tree';
import { boosting, curve, forest, leaves, members, rooms, tree, treeContent } from './support/ml-fixture';

/*
 * ENG-ML4a (ME3, docs/curriculum/ML4A_TREE_EXPLORER.md): the trees. Impurities and splits checked by hand, and what the
 * lessons teach (a deep tree learns its training rows by heart; a forest votes; boosting wears the error down).
 * tests/python-science.test.ts compares them with scikit-learn.
 */
const gini = { classes: 2, criterion: 'gini' as const, maxDepth: 5, minLeaf: 1 };
const nodes = (t: TreeNode): TreeNode[] => t.question ? [t, ...nodes(t.question.left), ...nodes(t.question.right)] : [t];
/** Twelve parcels: the weight decides at 3, except one that was late anyway. */
const parcels = (): MlDataset => ({ id: 'parcels', title: '包裹', note: '每一列是一個包裹；',
  columns: [{ id: 'weight', label: '重量', type: 'number' }, { id: 'far', label: '距離', type: 'number' }, { id: 'late', label: '準時嗎', type: 'category', values: ['準時', '遲到'] }],
  rows: [[1, 5, '準時'], [1, 9, '準時'], [2, 2, '準時'], [2, 7, '準時'], [2, 3, '遲到'], [4, 4, '遲到'], [4, 8, '遲到'], [5, 1, '遲到'], [5, 6, '遲到'], [null, 5, '準時']] });

describe('impurity', () => {
  it('is 0 for one class and largest for an even mix', () => {
    expect(impurity([4, 0], 'gini')).toBe(0);
    expect(impurity([0, 7], 'entropy')).toBe(0);
    expect(impurity([], 'gini')).toBe(0);
    expect(impurity([5, 5], 'gini')).toBe(0.5);
    expect(impurity([5, 5], 'entropy')).toBeCloseTo(1, 12);
    expect(impurity([1, 1, 1], 'gini')).toBeCloseTo(2 / 3, 12);
    expect(impurity([1, 1, 1], 'entropy')).toBeCloseTo(Math.log2(3), 12);
    expect(impurity([9, 5], 'entropy')).toBeCloseTo(0.9402859586706311, 12);
  });
});

describe('one question', () => {
  it('counts both sides and the gain by hand', () => {
    const d = parcels(), all = rowsWhere(d), s = reportSplit(d, 'late', 'gini', 'weight', 3, all)!;
    expect([s.counts, s.left.counts, s.right.counts]).toEqual([[4, 5], [4, 1], [0, 4]]);
    expect(s.before).toBeCloseTo(1 - 16 / 81 - 25 / 81, 12);
    expect(s.left.impurity).toBeCloseTo(0.32, 12);
    expect(s.after).toBeCloseTo(5 / 9 * 0.32, 12);
    expect(s.gain).toBeCloseTo(s.before - s.after, 12);
    expect(reportSplit(d, 'late', 'gini', 'weight', 9, all)).toBeUndefined();
  });
  it('cuts half-way between values, and ranks every question', () => {
    const d = parcels(), all = rowsWhere(d), list = rankedSplits(d, 'late', 'gini', ['weight', 'far'], all);
    expect(cutsOf(d, 'weight', all)).toEqual([1.5, 3, 4.5]);
    expect(list[0]).toMatchObject({ feature: 'weight', threshold: 3 });
    expect(list).toHaveLength(3 + cutsOf(d, 'far', all).length);
    for (let i = 1; i < list.length; i++) expect(list[i].gain).toBeLessThanOrEqual(list[i - 1].gain + 1e-12);
  });
});

describe('growing a tree', () => {
  it('asks the purest question, and stops when a node is pure', () => {
    const t = growTree([[1], [2], [3], [4]], [0, 0, 1, 1], gini);
    expect(t.question).toMatchObject({ feature: 0, threshold: 2.5 });
    expect(depthOf(t)).toBe(1);
    expect([leafOf(t, [2.5]).value, leafOf(t, [2.51]).value]).toEqual([0, 1]);
    expect(pathOf(t, [9])).toEqual([t, t.question!.right]);
  });
  it('splits even when the first question gains nothing, as an XOR needs', () => {
    const X = [[0, 0], [0, 1], [1, 0], [1, 1]], y = [0, 1, 1, 0], t = growTree(X, y, gini);
    expect(X.map(x => leafOf(t, x).value)).toEqual(y);
    expect(t.question!.feature).toBe(0);
  });
  it('keeps to the greatest depth and the fewest rows in a leaf', () => {
    for (const maxDepth of [0, 1, 2, 4, 8]) for (const minLeaf of [1, 3, 10]) {
      const { tree: t } = fitTree(leaves(), tree({ maxDepth, minLeaf }));
      expect(depthOf(t)).toBeLessThanOrEqual(maxDepth);
      for (const leaf of leavesOf(t)) expect(leaf.at.length).toBeGreaterThanOrEqual(minLeaf);
      expect(leavesOf(t).flatMap(l => l.at).sort((a, b) => a - b)).toEqual(t.at);
    }
  });
  it('a node\'s rows are the ones that answered their way to it', () => {
    const f = fitTree(leaves(), tree({ maxDepth: 5 })), X = f.split.train.map(r => featuresOf(leaves(), f.spec, r));
    for (const n of nodes(f.tree)) for (const i of n.at) expect(pathOf(f.tree, X[i])).toContain(n);
    for (const n of nodes(f.tree)) if (n.question) expect(n.question.left.at.length * n.question.left.impurity + n.question.right.at.length * n.question.right.impurity).toBeLessThanOrEqual(n.at.length * n.impurity + 1e-9);
  });
  it('a regression leaf says the mean', () => {
    const t = growTree([[1], [2], [3], [4]], [10, 12, 20, 24], { classes: 0, criterion: 'gini', maxDepth: 1, minLeaf: 1 });
    expect(t.question!.threshold).toBe(2.5);
    expect([leafOf(t, [0]).value, leafOf(t, [9]).value]).toEqual([11, 22]);
    expect(t.value).toBe(16.5);
  });
});

describe('a tree on a dataset', () => {
  it('leaves out rows with a gap, and a depth without a limit knows the training rows by heart', () => {
    const { train, test } = treeSplit(parcels(), tree({ features: ['weight', 'far'], target: 'late' }));
    expect([...train, ...test].sort((a, b) => a - b)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8]);
    const list = accuracyByDepth(leaves(), tree(), 12);
    expect(list.map(l => l.depth)).toEqual(Array.from({ length: 13 }, (_, i) => i));
    expect(list[0].leaves).toBe(1);
    expect(list[12].accuracy.train).toBe(1);
    expect(list[12].accuracy.test!).toBeLessThan(1);
    for (let i = 1; i < list.length; i++) expect(list[i].accuracy.train!).toBeGreaterThanOrEqual(list[i - 1].accuracy.train!);
    expect(list[3].accuracy.test).toBe(scoreTree(leaves(), fitTree(leaves(), tree()), 'test').accuracy);
  });
});

describe('a random forest', () => {
  const f = fitForest(leaves(), forest());
  it('draws as many rows as there are, with replacement, leaving about 37% out', () => {
    const n = f.split.train.length;
    for (const [t, { drawn, tree: grown }] of f.trees.entries()) {
      expect(drawn.reduce((a, b) => a + b, 0)).toBe(n);
      expect(grown.at).toHaveLength(n);
      expect(outOfBag(f, t)).toBe(drawn.filter(k => !k).length);
    }
    const share = f.trees.reduce((s, _, t) => s + outOfBag(f, t) / n, 0) / f.trees.length;
    expect(share).toBeGreaterThan(0.3);
    expect(share).toBeLessThan(0.44);
  });
  it('is the same every time, and more trees leave the first ones alone', () => {
    expect(fitForest(leaves(), forest())).toEqual(f);
    expect(fitForest(leaves(), forest({ trees: 20 })).trees.slice(0, 15)).toEqual(f.trees);
    expect(fitForest(leaves(), forest({ seed: 2 })).trees).not.toEqual(f.trees);
  });
  it('votes, and the first class wins a tie', () => {
    const votes = votesOf(f, [7, 50]);
    expect(votes.reduce((a, b) => a + b)).toBe(15);
    expect(elected([2, 3, 3])).toBe(1);
    expect(elected([1, 1])).toBe(0);
  });
  it('scores by the number of trees, the out-of-bag rows too', () => {
    const list = accuracyByTrees(leaves(), f);
    expect(list).toHaveLength(15);
    for (const n of [1, 7, 15]) expect(list[n - 1].accuracy.test).toBe(scoreForest(leaves(), fitForest(leaves(), forest({ trees: n })), 'test').accuracy);
    // Out-of-bag by hand after the last tree.
    const train = f.split.train.map((row, i) => ({ i, x: featuresOf(leaves(), f.spec, row), kind: rowsOf(leaves())[row][0] }));
    const asked = train.map(r => ({ ...r, trees: f.trees.filter(t => !t.drawn[r.i]) })).filter(r => r.trees.length);
    const right = asked.filter(r => { const v = [0, 0, 0]; for (const t of r.trees) v[leafOf(t.tree, r.x).value]++; return f.classes[elected(v)] === r.kind; });
    expect(list[14].oob).toBe(right.length / asked.length);
  });
  it('wavers less than one tree when the rows are split again', () => {
    const list = stability(leaves(), forest({ trees: 30 })), mean = (xs: number[]) => xs.reduce((a, b) => a + b) / xs.length;
    expect(list).toHaveLength(8);
    expect(mean(list.map(l => l.forest))).toBeGreaterThanOrEqual(mean(list.map(l => l.tree)));
  });
});

describe('gradient boosting', () => {
  const b = fitBoosting(curve(), boosting());
  it('starts at the training mean, and every round wears the training error down', () => {
    const list = errorsByRound(curve(), b), ys = b.split.train.map(r => rowsOf(curve())[r][1] as number);
    expect(b.start).toBeCloseTo(ys.reduce((s, y) => s + y, 0) / ys.length, 12);
    expect(list).toHaveLength(61);
    for (let i = 1; i < list.length; i++) expect(list[i].errors.train!).toBeLessThanOrEqual(list[i - 1].errors.train! + 1e-12);
    expect(list[60].errors.validation!).toBeLessThan(list[0].errors.validation!);
  });
  it('adds rate × the tree, and the residuals are what is left', () => {
    for (const n of [0, 1, 10, 60]) {
      const rows = residualsAt(curve(), b, n);
      for (const r of rows) { expect(r.said).toBe(boostedAt(b, r.x, n)); expect(r.residual).toBe(r.y - r.said); }
      expect(errorsByRound(curve(), b)[n].errors.train).toBeCloseTo(rows.reduce((s, r) => s + r.residual ** 2, 0) / rows.length, 10);
    }
    expect(boostedAt(b, [0.5], 1) - b.start).toBeCloseTo(0.1 * leafOf(b.trees[0], [0.5]).value, 12);
  });
  it('a learning rate of 1 and deep trees fit the training rows at once, and not the others', () => {
    const list = errorsByRound(curve(), fitBoosting(curve(), boosting({ rate: 1, maxDepth: 12, rounds: 5 })));
    expect(list[1].errors.train).toBeCloseTo(0, 12);
    expect(list[1].errors.validation!).toBeGreaterThan(0.05);
  });
});

describe('questions answered from the data', () => {
  const content: MlLessonContent = { ...treeContent(), datasets: [...treeContent().datasets, parcels()] };
  const ask = (dataset: string, q: Omit<MlQuery, 'dataset'> & Record<string, unknown>) => { const v = mlQueryValue({ ...q, dataset } as MlQuery, content); return v.type === 'set' ? v.items.join() : v.value; };
  it('impurity and splits', () => {
    const q = { target: 'late', criterion: 'gini' };
    expect(ask('parcels', { of: 'impurity', ...q, where: [{ column: 'weight', op: '>', value: 3 }] })).toBe(0);
    expect(ask('parcels', { of: 'impurity', ...q })).toBe(0.5);
    for (const [value, want] of [['left', 0.32], ['right', 0], ['after', 5 / 9 * 0.32]] as const) expect(ask('parcels', { of: 'split', ...q, feature: 'weight', threshold: 3, value })).toBeCloseTo(want, 12);
    expect(ask('parcels', { of: 'best-feature', ...q, features: ['weight', 'far'] })).toBe('重量');
    expect(ask('parcels', { of: 'best-threshold', ...q, features: ['weight', 'far'] })).toBe(3);
    expect(() => ask('parcels', { of: 'split', ...q, feature: 'weight', threshold: 99, value: 'gain' })).toThrow(/one side empty/);
    // On parcels of 4 or more every question gains nothing: they tie.
    expect(() => ask('parcels', { of: 'best-feature', ...q, features: ['weight', 'far'], where: [{ column: 'weight', op: '>', value: 3 }] })).toThrow(/tie/);
  });
  it('trees, forests and boosting', () => {
    const t = fitTree(leaves(), tree()), f = fitForest(leaves(), forest()), b = fitBoosting(curve(), boosting());
    expect(ask('leaves', { of: 'tree-size', tree: tree(), value: 'leaves' })).toBe(leavesOf(t.tree).length);
    expect(ask('leaves', { of: 'tree-size', tree: tree(), value: 'depth' })).toBe(3);
    expect(ask('leaves', { of: 'tree-class', tree: tree(), at: { length: 5, width: 50 } })).toBe('圓葉');
    expect(ask('leaves', { of: 'tree-score', tree: tree(), part: 'test' })).toBe(scoreTree(leaves(), t, 'test').accuracy);
    const depths = accuracyByDepth(leaves(), tree(), 8), best = Math.max(...depths.map(x => x.accuracy.test!));
    expect(ask('leaves', { of: 'best-depth', tree: tree(), max: 8, part: 'test' })).toBe(depths.findIndex(x => x.accuracy.test === best));
    expect(ask('leaves', { of: 'forest-score', forest: forest(), part: 'test' })).toBe(scoreForest(leaves(), f, 'test').accuracy);
    expect(ask('leaves', { of: 'forest-score', forest: forest(), part: 'oob' })).toBe(accuracyByTrees(leaves(), f)[14].oob);
    expect(ask('leaves', { of: 'votes', forest: forest(), at: { length: 7, width: 50 }, value: '長葉' })).toBe(votesOf(f, [7, 50])[1]);
    expect(ask('leaves', { of: 'out-of-bag', forest: forest(), tree: 1 })).toBe(outOfBag(f, 0));
    expect(() => ask('leaves', { of: 'out-of-bag', forest: forest(), tree: 16 })).toThrow(/no tree 16/);
    expect(ask('curve', { of: 'boosting-error', boosting: boosting(), rounds: 5, part: 'test' })).toBe(errorsByRound(curve(), b)[5].errors.test);
    expect(ask('curve', { of: 'boosting-prediction', boosting: boosting(), rounds: 0, at: { x: 0 } })).toBe(b.start);
    const rounds = errorsByRound(curve(), b).map(l => l.errors.validation!);
    expect(ask('curve', { of: 'best-round', boosting: boosting(), part: 'validation' })).toBe(rounds.indexOf(Math.min(...rounds)));
    expect(() => ask('curve', { of: 'boosting-error', boosting: boosting(), rounds: 99, part: 'test' })).toThrow(/rounds/);
    expect(() => ask('curve', { of: 'boosting-error', boosting: boosting({ split: { test: 0.3, seed: 3 } }), rounds: 5, part: 'validation' })).toThrow(/no validation rows/);
    expect(() => ask('leaves', { of: 'tree-class', tree: tree(), at: { length: 5 } })).toThrow();
  });
});

describe('validation', () => {
  it('accepts the fixture, and reports unsound explorers', () => {
    expect(mlContentProblems(treeContent())).toEqual([]);
    const bad = (i: number, change: (x: Omit<TreeExplorer, 'type' | 'views'> & Omit<EnsembleExplorer, 'type' | 'views'> & { views: string[] }) => void) => { const c = treeContent(); change(c.explorers[i] as never); return mlContentProblems(c).join('\n'); };
    expect(bad(0, x => { x.views = []; })).toMatch(/distinct views/);
    expect(bad(0, x => { x.views = ['votes']; })).toMatch(/views/);
    expect(bad(0, x => { x.tree.features = ['length']; delete x.point; })).toMatch(/boundary view needs two features/);
    expect(bad(0, x => { x.deepest = 13; })).toMatch(/greatest depth offered is 1…12/);
    expect(bad(0, x => { x.deepest = 2; })).toMatch(/starts with a depth of 3/);
    expect(bad(0, x => { x.point = { length: 3 }; })).toMatch(/point needs a value/);
    expect(bad(1, x => { x.views = ['rounds']; })).toMatch(/views/);
    expect(bad(1, x => { (x.ensemble as { trees: number }).trees = 99; })).toMatch(new RegExp(`1…${MAX_TREES} trees`));
    expect(bad(2, x => { x.ensemble.features = ['x', 'y']; })).toMatch(/target is not a feature/);
    expect(bad(2, x => { (x.ensemble as { rate: number }).rate = 0; })).toMatch(/learning rate/);
  });
  it('the residuals view needs a single feature', () => {
    const c: MlLessonContent = { ...treeContent(), datasets: [rooms()], explorers: [{ type: 'ensemble', id: 'r', title: 't', description: 'd。', dataset: 'rooms', views: ['residuals'], ensemble: boosting({ features: ['area', 'lamps'], target: 'rent' }) }] };
    expect(mlContentProblems(c).join()).toMatch(/residuals view needs a single feature/);
  });
  it('checks the settings', () => {
    const bad = (patch: Parameters<typeof tree>[0]) => treeProblems(leaves(), tree(patch)).join('\n');
    expect(bad({})).toBe('');
    expect(bad({ features: [] })).toMatch(/distinct features/);
    expect(bad({ features: ['kind'], target: 'kind' })).toMatch(/must be a number column/);
    expect(bad({ features: ['nope'] })).toMatch(/no column nope/);
    expect(bad({ maxDepth: 13 })).toMatch(/0…12/);
    expect(bad({ minLeaf: 0 })).toMatch(/at least 1 row/);
    expect(bad({ split: { test: 0.99, seed: 1 } })).toMatch(/at least two rows/);
    expect(bad({ split: { test: 0, seed: 1 } })).toMatch(/above 0/);
    expect(bad({ target: 'width', features: ['length'] })).toMatch(/category column/);
    expect(bad({ criterion: 'mse' as never })).toMatch(/no criterion/);
    const ensemble = (d: MlDataset, spec: Parameters<typeof ensembleProblems>[1]) => ensembleProblems(d, spec).join('\n');
    expect(ensemble(leaves(), forest({ maxFeatures: 3 }))).toMatch(/1…2 features/);
    expect(ensemble(leaves(), forest({ maxDepth: 0 }))).toMatch(/depth of at least 1/);
    expect(ensemble(members(), boosting({ features: ['visits'], target: 'renew' }))).toMatch(/predicts a number column/);
    expect(ensemble(curve(), boosting({ rounds: 999 }))).toMatch(/rounds/);
  });
});
