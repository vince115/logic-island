import { describe, expect, it } from 'vitest';
import { mulberry32 } from '@/lib/llm/prng';
import { clusterProblems, clusteringDoubt, elbow, elbowSpec, finalOf, kMeans, lloyd, meanOf, plusSeed, plusStart, samePartition, silhouettes, spaceOf, squared, toUnits, type ClusterSpec } from '@/lib/ml/cluster';
import { rowsOf, type MlDataset } from '@/lib/ml/data';
import { mlContentProblems, mlQueryValue, type ClusterExplorer, type MlLessonContent, type MlQuery } from '@/lib/ml/lesson';
import { shoppers, shopping } from './support/ml-fixture';

/*
 * ENG-ML7a (docs/curriculum/ML7A_CLUSTERING_EXPLORER.md): k-means round by round, k-means++, standardization, inertia,
 * silhouettes and the elbow; the queries and what they refuse; the cluster explorer's rules. tests/python-science.test.ts
 * compares the same numbers with scikit-learn.
 */
const line = (xs: number[]) => xs.map(x => [x]);
/** A query without its dataset, each kind of query keeping its own fields. */
type Asked = MlQuery extends infer Q ? Q extends MlQuery ? Omit<Q, 'dataset'> : never : never;
const table = (rows: number[][]): MlDataset => ({ id: 't', title: 't', note: 'n', columns: rows[0].map((_, j) => ({ id: `c${j}`, label: `c${j}`, type: 'number' as const })), rows });

describe('lloyd', () => {
  it('assigns, then updates, round by round, until a round assigns as the one before', () => {
    const run = lloyd(line([0, 1, 4, 5, 10]), line([0, 1]));
    expect(run.settled).toBe(true);
    expect(run.rounds.map(r => r.assign)).toEqual([[0, 1, 1, 1, 1], [0, 0, 1, 1, 1], [0, 0, 1, 1, 1]]);
    // Round 1: to the start 0 and 1, then the centers 0 and 5; round 2: to 0 and 5, then 0.5 and 19/3.
    expect(run.rounds.map(r => [r.assigned, r.updated])).toEqual([[106, 42], [27, expect.closeTo(0.5 + 1 / 9 * (49 + 16 + 121), 12)], expect.any(Array)]);
    expect(finalOf(run).centers).toEqual([[0.5], [19 / 3]]);
    expect(run.rounds.every(r => !r.tied.length && !r.empty.length)).toBe(true);
  });
  it('gives a point as near to two centers to the lower one, and keeps an empty cluster\'s center', () => {
    expect(lloyd(line([0, 2, 4]), line([0, 4])).rounds[0]).toMatchObject({ assign: [0, 0, 1], tied: [1] });
    const empty = lloyd(line([0, 0, 5]), line([0, 0])).rounds[0];
    expect(empty).toMatchObject({ assign: [0, 0, 0], empty: [1] });
    expect(empty.centers[1]).toEqual([0]);
  });
  it('never lets the inertia grow', () => {
    const d = shoppers(), space = spaceOf(d, shopping());
    for (const seed of [1, 2, 3, 4, 5]) {
      const r = lloyd(space.points, plusStart(space.points, 4, seed)).rounds;
      for (const [i, x] of r.entries()) {
        expect(x.updated).toBeLessThanOrEqual(x.assigned + 1e-12);
        if (i) expect(x.assigned).toBeLessThanOrEqual(r[i - 1].updated + 1e-12);
      }
    }
  });
});

describe('k-means++ and restarts', () => {
  it('draws the first center evenly, then by squared distance, from the seed alone', () => {
    const points = line([0, 1, 2, 3, 50, 51, 52, 100]), n = points.length;
    expect(plusStart(points, 3, 7)).toEqual(plusStart(points, 3, 7));
    expect(plusStart(points, 1, 7)).toEqual([points[Math.floor(mulberry32(7)() * n)]]);
    // Far rows carry nearly all the weight: in 20 seeds the three centers always come from the three groups.
    for (let seed = 0; seed < 20; seed++) expect(new Set(plusStart(points, 3, seed).map(([x]) => x < 10 ? 'a' : x < 60 ? 'b' : 'c')).size).toBe(3);
  });
  it('keeps the restart with the least inertia, the first of equals', () => {
    const d = shoppers(), spec = shopping({ k: 4, init: { plus: 2 }, restarts: 10 }), c = kMeans(d, spec);
    const ends = c.runs.map(r => finalOf(r).updated);
    expect(c.runs).toHaveLength(10);
    expect(finalOf(c.run).updated).toBe(Math.min(...ends));
    expect(c.restart).toBe(ends.indexOf(Math.min(...ends)));
    expect(c.runs[0].start).toEqual(plusStart(c.space.points, 4, plusSeed(2, 0)));
  });
  it('starts from the lesson\'s rows, in their order', () => {
    const d = shoppers(), c = kMeans(d, shopping({ init: { rows: [5, 1, 9] } }));
    expect(c.run.start).toEqual([5, 1, 9].map(r => c.space.points[r - 1]));
    expect(c.runs).toHaveLength(1);
  });
});

describe('the space and the scores', () => {
  it('standardizes with the population standard deviation, and goes back to the columns\' units', () => {
    const d = table([[1, 100], [3, 300], [5, 200]]), s = spaceOf(d, { features: ['c0', 'c1'], scale: 'standard' });
    expect(s.mean).toEqual([3, 200]);
    expect(s.scale[0]).toBeCloseTo(Math.sqrt(8 / 3), 14);
    expect(s.points[0][0]).toBeCloseTo(-2 / Math.sqrt(8 / 3), 14);
    expect(toUnits(s, s.points[1])).toEqual([3, 300]);
    expect(spaceOf(d, { features: ['c0', 'c1'], scale: 'none' }).points).toEqual(rowsOf(d));
  });
  it('silhouettes: (b − a) / max(a, b), and 0 for a point alone', () => {
    const points = line([0, 1, 5, 6, 20]), s = silhouettes(points, [0, 0, 1, 1, 2], 3);
    expect(s[0]).toBeCloseTo((5.5 - 1) / 5.5, 14);
    expect(s[3]).toBeCloseTo((5.5 - 1) / 5.5, 14);
    expect(s[4]).toBe(0);
    expect(silhouettes(line([0, 1, 2]), [0, 0, 1], 2)[1]).toBeCloseTo((1 - 1) / 1, 14);
    expect(meanOf([1, 2, 3])).toBe(2);
  });
  it('the elbow: k = 1…8, inertia falling, a silhouette from k = 2; rows given, seed 1 with ten restarts', () => {
    const d = shoppers(), list = elbow(d, shopping());
    expect(list.map(e => e.k)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect(list[0].silhouette).toBeUndefined();
    for (let i = 1; i < list.length; i++) expect(list[i].inertia).toBeLessThan(list[i - 1].inertia);
    expect(elbowSpec(shopping())).toMatchObject({ init: { plus: 1 }, restarts: 10 });
    expect(list[2].inertia).toBe(finalOf(kMeans(d, elbowSpec(shopping()), 3).run).updated);
    expect(Math.max(...list.flatMap(e => e.silhouette ?? []))).toBe(list[2].silhouette);
  });
  it('samePartition ignores the numbers', () => {
    expect(samePartition([0, 0, 1, 2], [2, 2, 0, 1])).toBe(true);
    expect(samePartition([0, 0, 1, 2], [0, 1, 1, 2])).toBe(false);
    expect(samePartition([0, 1], [0, 0])).toBe(false);
  });
});

describe('doubts', () => {
  const at = (rows: number[][], spec: Partial<ClusterSpec>) => clusteringDoubt(kMeans(table(rows), { features: ['c0'], scale: 'none', k: 2, init: { rows: [1, 3] }, ...spec }));
  it('a tie, an empty cluster, or two restarts that end apart at the same inertia', () => {
    expect(at([[0], [2], [4]], {})).toMatch(/round 1, row 2 is as near to two centers/);
    // An empty cluster: the engine never starts one (start points differ), so the run is made by hand.
    const space = spaceOf(table([[0], [0], [5]]), { features: ['c0'], scale: 'none' }), run = lloyd(space.points, line([0, 0]));
    expect(clusteringDoubt({ space, run, runs: [run], k: 2, restart: 0 })).toMatch(/round 1, row 1 is as near to two centers/);
    const lone = lloyd(line([0, 1, 9, 10]), line([0, 100]));
    expect(clusteringDoubt({ space, run: lone, runs: [lone], k: 2, restart: 0 })).toMatch(/round 1, 群 2 has no point/);
    expect(at([[0], [1], [4], [5], [10]], { init: { rows: [1, 2] } })).toBeUndefined();
    // Four corners of a square, two clusters: cutting it across or down is the same inertia.
    const square = { id: 's', title: 's', note: 'n', columns: [{ id: 'x', label: 'x', type: 'number' as const }, { id: 'y', label: 'y', type: 'number' as const }], rows: [[0, 0], [0, 1], [1, 0], [1, 1]] };
    const both = Array.from({ length: 10 }, (_, seed) => kMeans(square, { features: ['x', 'y'], scale: 'none', k: 2, init: { plus: seed }, restarts: 10 }));
    expect(both.some(c => /nearly the same inertia but different clusters/.test(clusteringDoubt(c) ?? ''))).toBe(true);
  });
});

describe('clusterProblems', () => {
  const d = shoppers();
  it('accepts the fixture and refuses each broken setting', () => {
    expect(clusterProblems(d, shopping())).toEqual([]);
    expect(clusterProblems(d, shopping({ features: ['visits'] }))).toEqual(['clusters 2–6 features, not 1']);
    expect(clusterProblems(d, shopping({ features: ['visits', 'visits'] }))).toEqual(['names a feature twice']);
    expect(clusterProblems(d, shopping({ features: ['visits', 'kind'] }))).toEqual(['kind is not a number column']);
    expect(clusterProblems(d, shopping({ features: ['visits', 'nope'] }))).toEqual(['has no column nope']);
    expect(clusterProblems(d, shopping({ k: 9 }))).toContain('k is 1–8, not 9');
    expect(clusterProblems(d, shopping({ k: 4 }))).toEqual(['starts from 3 rows, fewer than k 4']);
    expect(clusterProblems(d, shopping({ init: { rows: [1, 1, 2] } }))).toEqual(['starts from a row twice']);
    expect(clusterProblems(d, shopping({ init: { rows: [1, 2, 91] } }))).toEqual(['a start row is not among the rows 1–90']);
    expect(clusterProblems(d, shopping({ restarts: 3 }))).toEqual(['restarts are for k-means++ only']);
    expect(clusterProblems(d, shopping({ init: { plus: 1 }, restarts: 11 }))).toEqual(['restarts are 1–10']);
    expect(clusterProblems(d, shopping({ init: { plus: -1 } }))).toEqual(['k-means++ seed -1 is not a seed']);
    const holes: MlDataset = { ...d, recipe: { ...d.recipe!, edits: [{ row: 4, column: 'spend', value: null }] } };
    expect(clusterProblems(holes, shopping())).toEqual(['spend has missing values: k-means needs every row']);
    expect(clusterProblems(table([[1, 1], [1, 2], [1, 3]]), { features: ['c0', 'c1'], scale: 'standard', k: 2, init: { rows: [1, 2] } })).toEqual(['c0 has one value: it cannot be standardized']);
    expect(clusterProblems(table([[1, 1], [1, 1], [2, 3]]), { features: ['c0', 'c1'], scale: 'none', k: 2, init: { rows: [1, 2] } })).toEqual(['two start rows are the same point']);
  });
});

describe('the queries', () => {
  const d = shoppers(), spec = shopping(), c = kMeans(d, spec), last = finalOf(c.run);
  const explorer: ClusterExplorer = { type: 'cluster', id: 'x-shoppers', title: '分群', description: '試試看。', dataset: 'shoppers', views: ['steps', 'elbow', 'silhouette', 'table'], clustering: spec };
  const content: MlLessonContent = { datasets: [d], explorers: [explorer], exercises: [] };
  const value = (q: Asked) => { const v = mlQueryValue({ dataset: 'shoppers', ...q } as MlQuery, content); return v.type === 'number' ? v.value : NaN; };
  it('read the k-means run to the end', () => {
    expect(value({ of: 'cluster-of', clustering: spec, row: 7 })).toBe(last.assign[6] + 1);
    expect(value({ of: 'cluster-size', clustering: spec, cluster: 2 })).toBe(last.assign.filter(a => a === 1).length);
    expect(value({ of: 'cluster-center', clustering: spec, cluster: 3, column: 'spend' })).toBe(toUnits(c.space, last.centers[2])[1]);
    expect(value({ of: 'inertia', clustering: spec })).toBe(last.updated);
    expect(value({ of: 'inertia', clustering: spec, rounds: 0 })).toBe(c.run.rounds[0].assigned);
    expect(value({ of: 'inertia', clustering: spec, rounds: 1 })).toBe(c.run.rounds[0].updated);
    expect(value({ of: 'inertia', clustering: spec, rounds: 99 })).toBe(last.updated);
    expect(value({ of: 'rounds', clustering: spec })).toBe(c.run.rounds.length);
    const s = silhouettes(c.space.points, last.assign, 3);
    expect(value({ of: 'silhouette', clustering: spec })).toBe(meanOf(s));
    expect(value({ of: 'silhouette', clustering: spec, row: 5 })).toBe(s[4]);
    expect(value({ of: 'elbow-inertia', clustering: spec, k: 5 })).toBe(elbow(d, spec)[4].inertia);
    expect(value({ of: 'best-silhouette-k', clustering: spec })).toBe(3);
  });
  it('refuse what the run does not have', () => {
    const refused = (q: Asked) => () => mlQueryValue({ dataset: 'shoppers', ...q } as MlQuery, content);
    expect(refused({ of: 'cluster-of', clustering: spec, row: 91 })).toThrow('there is no row 91');
    expect(refused({ of: 'cluster-size', clustering: spec, cluster: 4 })).toThrow('the clusters are 1…3');
    expect(refused({ of: 'cluster-center', clustering: spec, cluster: 1, column: 'kind' })).toThrow('kind is not one of the clustering\'s features');
    expect(refused({ of: 'inertia', clustering: spec, rounds: -1 })).toThrow('the rounds are a whole number from 0');
    expect(refused({ of: 'silhouette', clustering: shopping({ k: 1 }) })).toThrow('a silhouette needs two clusters');
    expect(refused({ of: 'elbow-inertia', clustering: spec, k: 9 })).toThrow('the elbow\'s k is 1…8');
    expect(refused({ of: 'rounds', clustering: shopping({ k: 9 }) })).toThrow('k is 1–8, not 9');
    const tied: MlLessonContent = { datasets: [table([[0, 0], [2, 0], [4, 0], [9, 0], [10, 0], [11, 0], [12, 0], [13, 0], [14, 0]])], explorers: [], exercises: [] };
    expect(() => mlQueryValue({ dataset: 't', of: 'rounds', clustering: { features: ['c0', 'c1'], scale: 'none', k: 2, init: { rows: [1, 3] } } }, tied)).toThrow(/as near to two centers/);
  });
  it('the explorer\'s rules', () => {
    const problems = (patch: Partial<ClusterExplorer>, data = d) => mlContentProblems({ datasets: [data], explorers: [{ ...explorer, ...patch }], exercises: [] });
    expect(problems({})).toEqual([]);
    expect(problems({ views: [] })).toEqual(['explorer x-shoppers: needs distinct views of steps, elbow, silhouette, table']);
    expect(problems({ clustering: shopping({ k: 1, init: { plus: 1 } }) })).toEqual(['explorer x-shoppers: starts with k ≥ 2: one cluster has nothing to show']);
    expect(problems({ clustering: shopping({ k: 4, init: { plus: 1 } }) })).toEqual(['explorer x-shoppers: the steps view plots k ≤ 3: a scatter plot tells three colours apart']);
    expect(problems({ clustering: shopping({ k: 4, init: { plus: 1 } }), views: ['elbow', 'silhouette'] })).toEqual([]);
    expect(problems({ plot: ['visits', 'visits'] })).toEqual(['explorer x-shoppers: plots two different features of the clustering']);
    const few = table(Array.from({ length: 8 }, (_, i) => [i, i * i]));
    expect(mlContentProblems({ datasets: [few], explorers: [{ ...explorer, dataset: 't', clustering: { features: ['c0', 'c1'], scale: 'none' as const, k: 2, init: { rows: [1, 8] } } }], exercises: [] }))
      .toEqual(['explorer x-shoppers: needs more than 8 rows: the elbow goes to k = 8']);
    expect(squared([1, 2], [4, 6])).toBe(25);
  });
});
