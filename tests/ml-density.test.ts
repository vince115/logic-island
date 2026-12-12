import { describe, expect, it } from 'vitest';
import { meanOf, silhouettes, spaceOf } from '@/lib/ml/cluster';
import { rowsOf, type MlDataset } from '@/lib/ml/data';
import { agglomerate, cut, dbscan, densityDoubt, densityProblems, groupsAfter, hierarchyDoubt, hierarchyProblems, kDistances, labelsAfter, leafOrder, LINKAGES, linkSegment, median, type DensitySpec, type HierarchySpec } from '@/lib/ml/density';
import { mlContentProblems, mlQueryValue, type DensityExplorer, type HierarchyExplorer, type MlLessonContent, type MlQuery } from '@/lib/ml/lesson';
import { walkers } from './support/ml-fixture';

/*
 * ENG-ML7b (docs/curriculum/ML7B_HIERARCHY_DENSITY_EXPLORER.md): agglomerative clustering with four linkages, the cut, the
 * leaves' order and the ties that make a tree depend on rounding; DBSCAN's core, border and noise points, eps exactly
 * reached, and the k-distances; the queries and the explorers' rules. tests/python-science.test.ts compares the same
 * numbers with scikit-learn.
 */
type Asked = MlQuery extends infer Q ? Q extends MlQuery ? Omit<Q, 'dataset'> : never : never;
const flat = (points: number[][]) => ({ points, mean: points[0].map(() => 0), scale: points[0].map(() => 1) });
const line = (xs: number[]) => flat(xs.map(x => [x]));
const table = (rows: number[][]): MlDataset => ({ id: 't', title: 't', note: 'n', columns: rows[0].map((_, j) => ({ id: `c${j}`, label: `c${j}`, type: 'number' as const })), rows });
const heights = (xs: number[], linkage: HierarchySpec['linkage']) => agglomerate(line(xs), linkage).merges.map(m => m.height);

describe('agglomerate', () => {
  it('merges the nearest two clusters, the distance between clusters by each linkage (Lance–Williams)', () => {
    const xs = [0, 1, 3, 7];
    expect(heights(xs, 'single')).toEqual([1, 2, 4]);
    expect(heights(xs, 'complete')).toEqual([1, 3, 7]);
    expect(heights(xs, 'average')).toEqual([1, 2.5, 17 / 3]);
    // Ward: √(2 × the growth of the within-cluster sum of squares), as scikit-learn reports it.
    const ward = heights(xs, 'ward');
    expect(ward[0]).toBe(1);
    expect(ward[1]).toBeCloseTo(Math.sqrt(2 * (2 / 3) * 2.5 * 2.5), 12);
    expect(ward[2]).toBeCloseTo(Math.sqrt(2 * (3 / 4) * (7 - 4 / 3) ** 2), 12);
    const h = agglomerate(line(xs), 'single');
    expect(h.merges.map(m => [m.a, m.b, m.size])).toEqual([[0, 1, 2], [0, 2, 3], [0, 3, 4]]);
  });
  it('never merges lower than the merge before, with any linkage', () => {
    const space = spaceOf(walkers(), { features: ['x', 'y'], scale: 'none' });
    for (const l of LINKAGES) {
      const hs = agglomerate(space, l).merges.map(m => m.height);
      expect(hs.length, l).toBe(space.points.length - 1);
      for (let i = 1; i < hs.length; i++) expect(hs[i], `${l} ${i}`).toBeGreaterThanOrEqual(hs[i - 1]);
    }
  });
  it('cuts by undoing the last merges and numbers the clusters by their least row', () => {
    const h = agglomerate(line([10, 0, 11, 1, 30]), 'single');
    expect(cut(h, 5)).toEqual([0, 1, 2, 3, 4]);
    expect(cut(h, 3)).toEqual([0, 1, 0, 1, 2]);
    expect(cut(h, 2)).toEqual([0, 0, 0, 0, 1]);
    expect(cut(h, 1)).toEqual([0, 0, 0, 0, 0]);
    expect(labelsAfter(h, 0)).toEqual(cut(h, 5));
    expect(groupsAfter(h, 2)).toEqual([[0, 2], [1, 3], [4]]);
  });
  it('orders the leaves so that every cut is a run of neighbouring leaves', () => {
    const space = spaceOf(walkers(), { features: ['x', 'y'], scale: 'standard' });
    for (const l of LINKAGES) {
      const h = agglomerate(space, l), order = leafOrder(h);
      expect([...order].sort((a, b) => a - b), l).toEqual(order.map((_, i) => i));
      for (const k of [2, 3, 4, 5, 6]) {
        const labels = cut(h, k), runs = order.map(r => labels[r]).filter((c, i, all) => i === 0 || c !== all[i - 1]);
        expect(runs.length, `${l} k ${k}`).toBe(k);
      }
    }
  });
  it('draws a merge between the nearest two rows (single), the farthest (complete), or the centers', () => {
    const space = flat([[0, 0], [1, 0], [4, 0], [6, 0]]), a = [0, 1], b = [2, 3];
    expect(linkSegment(agglomerate(space, 'single'), a, b)).toEqual([[1, 0], [4, 0]]);
    expect(linkSegment(agglomerate(space, 'complete'), a, b)).toEqual([[0, 0], [6, 0]]);
    expect(linkSegment(agglomerate(space, 'ward'), a, b)).toEqual([[0.5, 0], [5, 0]]);
  });
});

describe('ties', () => {
  it('a tie sharing a cluster makes the whole tree depend on rounding', () => {
    const h = agglomerate(line([0, 1, 2, 10]), 'complete');
    expect(h.merges[0].tie).toBe('shared');
    expect(hierarchyDoubt(h)).toMatch(/merge 1 \(height 1\) ties with another pair that shares a cluster/);
    expect(hierarchyDoubt(h, 2)).toMatch(/merge 1/);
  });
  it('a tie between two pairs apart matters only to the cut between them', () => {
    const h = agglomerate(line([0, 1, 10, 11]), 'average');
    expect(h.merges.map(m => m.tie)).toEqual(['apart', undefined, undefined]);
    expect(hierarchyDoubt(h)).toBeUndefined();
    expect(hierarchyDoubt(h, 3)).toMatch(/the cut into 3 clusters falls between two merges at the same height 1/);
    expect(hierarchyDoubt(h, 2)).toBeUndefined();
    expect(hierarchyDoubt(h, 4)).toBeUndefined();
  });
  it('finds a tie that rounding made, and none where the distances differ', () => {
    // 0.3 − 0 and 10.3 − 10 (0.3000000000000007) are the same gap but for rounding.
    const h = agglomerate(line([0, 0.3, 10, 10 + 0.3, 50]), 'single');
    expect(h.merges[0].height).not.toBe(h.merges[1].height);
    expect(hierarchyDoubt(h, 4)).toMatch(/the cut into 4 clusters falls between two merges/);
    expect(hierarchyDoubt(agglomerate(line([0, 0.3, 10, 10.4, 50]), 'single'), 4)).toBeUndefined();
  });
});

describe('dbscan', () => {
  it('core points have minSamples within eps, themselves counted; border points are near one; the rest is noise', () => {
    const r = dbscan(flat([[0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [3, 1]]), 1, 3);
    expect(r.kinds).toEqual(['border', 'core', 'core', 'core', 'border', 'border']);
    expect(r.labels).toEqual([0, 0, 0, 0, 0, 0]);
    const s = dbscan(line([0, 0.5, 1, 1.5, 5, 5.5, 9]), 1, 3);
    expect(s.kinds).toEqual(['core', 'core', 'core', 'core', 'noise', 'noise', 'noise']);
    expect(s.labels).toEqual([0, 0, 0, 0, -1, -1, -1]);
    expect(s.neighbours[4]).toEqual([4, 5]);
  });
  it('counts a point exactly eps away as a neighbour', () => {
    expect(dbscan(line([0, 2, 4, 7]), 2, 2).labels).toEqual([0, 0, 0, -1]);
    expect(dbscan(line([0, 2, 4, 7]), 1.999, 2).labels).toEqual([-1, -1, -1, -1]);
  });
  it('numbers the clusters by their first core point and gives a border point to the lowest cluster near it', () => {
    const a = [0, 1, 2, 3], c = [21, 22, 23, 24], b = 12;
    const first = dbscan(line([...a, b, ...c]), 9, 4);
    expect(first.kinds[4]).toBe('border');
    expect(first.labels).toEqual([0, 0, 0, 0, 0, 1, 1, 1, 1]);
    // In another order the other cluster is found first, and the border point goes with it: still the lowest number.
    const second = dbscan(line([...c, b, ...a]), 9, 4);
    expect(second.labels).toEqual([0, 0, 0, 0, 0, 1, 1, 1, 1]);
  });
  it('doubts eps when a pair of points is as far apart as eps but for rounding', () => {
    expect(densityDoubt(line([0, 1, 5]), 1)).toMatch(/rows 1 and 2 are 1 apart, as far as eps 1/);
    expect(densityDoubt(line([0, 0.1 + 0.2]), 0.3)).toMatch(/rows 1 and 2/);
    expect(densityDoubt(line([0, 1, 5]), 1.5)).toBeUndefined();
  });
  it('k-distances: the distance to the minSamples-th nearest point, itself first', () => {
    expect(kDistances(line([0, 1, 3, 7]), 1)).toEqual([0, 0, 0, 0]);
    expect(kDistances(line([0, 1, 3, 7]), 2)).toEqual([1, 1, 2, 4]);
    expect(kDistances(line([0, 1, 3, 7]), 3)).toEqual([3, 2, 3, 6]);
    // A point is a core point exactly when its k-distance is at most eps.
    const space = spaceOf(walkers(), { features: ['x', 'y'], scale: 'none' }), r = dbscan(space, 0.6, 4);
    expect(kDistances(space, 4).map(v => v <= 0.6)).toEqual(r.kinds.map(k => k === 'core'));
    expect(median([3, 1, 2])).toBe(2);
    expect(median([4, 1, 3, 2])).toBe(2.5);
  });
});

describe('problems', () => {
  const d = walkers(), tree: HierarchySpec = { features: ['x', 'y'], scale: 'none', linkage: 'ward', k: 3 }, dense: DensitySpec = { features: ['x', 'y'], scale: 'none', eps: 0.6, minSamples: 4 };
  it('accepts the fixture and refuses each broken setting', () => {
    expect(hierarchyProblems(d, tree)).toEqual([]);
    expect(densityProblems(d, dense)).toEqual([]);
    expect(hierarchyProblems(d, { ...tree, features: ['x'] })).toEqual(['clusters 2–6 features, not 1']);
    expect(hierarchyProblems(d, { ...tree, features: ['x', 'x'] })).toEqual(['names a feature twice']);
    expect(hierarchyProblems(d, { ...tree, k: 9 })).toEqual(['k is 1–8, not 9']);
    expect(hierarchyProblems(d, { ...tree, linkage: 'median' as 'ward' })).toEqual(['no linkage median']);
    expect(hierarchyProblems(table([[0, 0], [1, 1]]), { ...tree, features: ['c0', 'c1'], k: 3 })).toEqual(['k 3 is more than the 2 rows']);
    expect(densityProblems(d, { ...dense, eps: 0 })).toEqual(['eps is a positive number, not 0']);
    expect(densityProblems(d, { ...dense, minSamples: 21 })).toEqual(['minSamples is 1–20, not 21']);
    expect(densityProblems(table([[1, 0], [1, 1]]), { ...dense, features: ['c0', 'c1'], scale: 'standard' })).toEqual(['c0 has one value: it cannot be standardized']);
  });
});

describe('the queries', () => {
  const d = walkers(), tree: HierarchySpec = { features: ['x', 'y'], scale: 'none', linkage: 'ward', k: 3 }, dense: DensitySpec = { features: ['x', 'y'], scale: 'none', eps: 0.6, minSamples: 4 };
  const content: MlLessonContent = { datasets: [d], explorers: [], exercises: [] };
  const value = (q: Asked) => { const v = mlQueryValue({ dataset: 'walkers', ...q } as MlQuery, content); return v.type === 'number' ? v.value : NaN; };
  const refused = (q: Asked, c = content, dataset = 'walkers') => () => mlQueryValue({ dataset, ...q } as MlQuery, c);
  const space = spaceOf(d, tree), h = agglomerate(space, 'ward'), labels = cut(h, 3), r = dbscan(space, 0.6, 4);
  it('read the tree, the cut and DBSCAN', () => {
    expect(value({ of: 'merge-height', hierarchy: tree, step: 1 })).toBe(h.merges[0].height);
    expect(value({ of: 'merge-size', hierarchy: tree, step: 67 })).toBe(68);
    expect(value({ of: 'hierarchy-of', hierarchy: tree, row: 40 })).toBe(labels[39] + 1);
    expect(value({ of: 'hierarchy-size', hierarchy: tree, cluster: 2 })).toBe(labels.filter(l => l === 1).length);
    expect(value({ of: 'hierarchy-silhouette', hierarchy: tree })).toBe(meanOf(silhouettes(space.points, labels, 3)));
    expect(value({ of: 'dbscan-count', density: dense, what: 'clusters' })).toBe(r.clusters);
    for (const what of ['core', 'border', 'noise'] as const) expect(value({ of: 'dbscan-count', density: dense, what })).toBe(r.kinds.filter(k => k === what).length);
    expect(value({ of: 'dbscan-of', density: dense, row: 3 })).toBe(r.labels[2] + 1);
    expect(value({ of: 'k-distance', density: dense, row: 3 })).toBe(kDistances(space, 4)[2]);
    expect(value({ of: 'k-distance', density: dense })).toBe(median(kDistances(space, 4)));
    expect(rowsOf(d)).toHaveLength(68);
  });
  it('refuse what the tree or DBSCAN does not have, and a tie or an eps up to rounding', () => {
    expect(refused({ of: 'merge-height', hierarchy: tree, step: 68 })).toThrow('the merges are 1…67');
    expect(refused({ of: 'hierarchy-size', hierarchy: tree, cluster: 4 })).toThrow('the clusters are 1…3');
    expect(refused({ of: 'hierarchy-of', hierarchy: tree, row: 69 })).toThrow('there is no row 69');
    expect(refused({ of: 'hierarchy-silhouette', hierarchy: { ...tree, k: 1 } })).toThrow('a silhouette needs two clusters');
    expect(refused({ of: 'dbscan-of', density: { ...dense, eps: -1 }, row: 1 })).toThrow('eps is a positive number, not -1');
    const tied: MlLessonContent = { datasets: [table([[0, 0], [1, 0], [10, 0], [11, 0], [30, 0]])], explorers: [], exercises: [] };
    const flatTree: HierarchySpec = { features: ['c0', 'c1'], scale: 'none', linkage: 'single', k: 4 };
    expect(refused({ of: 'hierarchy-of', hierarchy: flatTree, row: 1 }, tied, 't')).toThrow(/the cut into 4 clusters falls between two merges/);
    expect(mlQueryValue({ dataset: 't', of: 'hierarchy-size', hierarchy: { ...flatTree, k: 3 }, cluster: 3 }, tied)).toEqual({ type: 'number', value: 1 });
    expect(refused({ of: 'dbscan-count', density: { features: ['c0', 'c1'], scale: 'none', eps: 1, minSamples: 2 }, what: 'clusters' }, tied, 't')).toThrow(/rows 1 and 2 are 1 apart, as far as eps 1/);
  });
});

describe('the explorers\' rules', () => {
  const d = walkers(), tree: HierarchySpec = { features: ['x', 'y'], scale: 'none', linkage: 'ward', k: 3 }, dense: DensitySpec = { features: ['x', 'y'], scale: 'none', eps: 0.6, minSamples: 4 };
  const hx: HierarchyExplorer = { type: 'hierarchy', id: 'x-tree', title: '樹', description: '試試看。', dataset: 'walkers', views: ['linkages', 'table'], hierarchy: tree };
  const dx: DensityExplorer = { type: 'density', id: 'x-dense', title: '密度', description: '試試看。', dataset: 'walkers', views: ['dbscan', 'kdistance', 'table'], density: dense, eps: { min: 0.1, max: 2, step: 0.1 } };
  const problems = (x: HierarchyExplorer | DensityExplorer, data = d) => mlContentProblems({ datasets: [data], explorers: [x], exercises: [] });
  it('the hierarchy explorer', () => {
    expect(problems(hx)).toEqual([]);
    expect(problems({ ...hx, views: ['merges'] })).toEqual(['explorer x-tree: the merges and the dendrogram label 8–40 rows, not 68']);
    expect(problems({ ...hx, hierarchy: { ...tree, k: 4 } })).toEqual(['explorer x-tree: the linkages view plots k ≤ 3: a scatter plot tells three colours apart']);
    expect(problems({ ...hx, hierarchy: { ...tree, k: 1 } })).toEqual(['explorer x-tree: starts with k ≥ 2: one cluster has nothing to show']);
    expect(problems({ ...hx, plot: ['x', 'x'] })).toEqual(['explorer x-tree: plots two different features of the clustering']);
    const small = table([[0, 0], [1, 0], [10, 0], [11, 0], [30, 0], [31, 2], [50, 0], [52, 1]]);
    // Merges 3 and 4 are both √5 high: cutting into 5 falls between them, cutting into 3 does not.
    expect(problems({ ...hx, dataset: 't', views: ['merges', 'dendrogram'], hierarchy: { features: ['c0', 'c1'], scale: 'none', linkage: 'single', k: 5 } }, small))
      .toEqual([expect.stringMatching(/^explorer x-tree: at the start \(single\): the cut into 5 clusters falls between two merges at the same height 2\.236/)]);
    expect(problems({ ...hx, dataset: 't', views: ['merges', 'dendrogram'], hierarchy: { features: ['c0', 'c1'], scale: 'none', linkage: 'single', k: 3 } }, small)).toEqual([]);
  });
  it('the density explorer', () => {
    expect(problems(dx)).toEqual([]);
    expect(problems({ ...dx, density: { ...dense, eps: 2.5 } })).toEqual(['explorer x-dense: eps starts on the slider']);
    expect(problems({ ...dx, eps: { min: 0, max: 2, step: 0.1 } })).toEqual(['explorer x-dense: the eps slider needs 0 < min < max and a step']);
    expect(problems({ ...dx, density: { ...dense, minSamples: 12 } })).toEqual(['explorer x-dense: minSamples starts at one of 2, 3, 4, 5, 6, 7, 8, 9, 10']);
    expect(problems({ ...dx, views: ['dbscan', 'dbscan'] })).toEqual(['explorer x-dense: needs distinct views of dbscan, kdistance, table']);
    const line4 = table([[0, 0], [1, 0], [3, 0], [9, 0]]);
    expect(problems({ ...dx, dataset: 't', density: { features: ['c0', 'c1'], scale: 'none', eps: 1, minSamples: 2 } }, line4))
      .toEqual(['explorer x-dense: at the start: rows 1 and 2 are 1 apart, as far as eps 1: whether they are neighbours is up to rounding']);
  });
});
