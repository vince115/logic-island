import { describe, expect, it } from 'vitest';
import { spaceOf } from '@/lib/ml/cluster';
import type { MlDataset } from '@/lib/ml/data';
import { componentsFor, covariance, DIRECTIONS, eigen, kept, pca, pcaDoubt, pcaOf, pcaProblems, rebuildError, rebuilt, rebuiltUnits, shareDoubt, varianceAlong, type PcaSpec } from '@/lib/ml/pca';
import { walkers } from './support/ml-fixture';

/*
 * ENG-ML7c (docs/curriculum/ML7C_PCA_EXPLORER.md): PCA by Jacobi rotations, the shares of variance, rebuilding, a
 * direction turned by hand, and what the data does not settle. tests/python-science.test.ts compares with scikit-learn.
 */
const flat = (points: number[][]) => ({ points, mean: points[0].map(() => 0), scale: points[0].map(() => 1) });
const table = (rows: number[][]): MlDataset => ({ id: 't', title: 't', note: 'n', columns: rows[0].map((_, j) => ({ id: `c${j}`, label: `c${j}`, type: 'number' as const })), rows });
const spec: PcaSpec = { features: ['x', 'y'], scale: 'none' }, d = walkers();

describe('eigen', () => {
  it('a symmetric matrix: values largest first, unit vectors, A v = λ v', () => {
    const a = [[4, 1, 0.5], [1, 3, -1], [0.5, -1, 2]], { values, vectors } = eigen(a);
    expect([...values].sort((x, y) => y - x)).toEqual(values);
    expect(values[0] + values[1] + values[2]).toBeCloseTo(9, 12);
    vectors.forEach((v, c) => {
      expect(v.reduce((s, x) => s + x * x, 0)).toBeCloseTo(1, 12);
      a.forEach((row, i) => expect(row.reduce((s, x, j) => s + x * v[j], 0)).toBeCloseTo(values[c] * v[i], 12));
      vectors.slice(c + 1).forEach(w => expect(v.reduce((s, x, j) => s + x * w[j], 0)).toBeCloseTo(0, 12));
    });
    expect(eigen([[2, 1], [1, 2]]).values).toEqual([expect.closeTo(3, 12), expect.closeTo(1, 12)]);
    expect(eigen([[1, 0], [0, 5]])).toEqual({ values: [5, 1], vectors: [[0, 1], [1, 0]] });
  });
});

describe('pca', () => {
  it('points on a line: one component holds everything, along the line', () => {
    const r = pcaOf(flat([[0, 0], [3, 4], [6, 8], [9, 12]]));
    expect(r.axes[0]).toEqual([expect.closeTo(0.6, 12), expect.closeTo(0.8, 12)]);
    expect(r.ratios).toEqual([expect.closeTo(1, 12), expect.closeTo(0, 12)]);
    expect(r.scores.map(s => s[0])).toEqual([-7.5, -2.5, 2.5, 7.5].map(v => expect.closeTo(v, 12)));
    expect(r.variances[0]).toBeCloseTo(125 / 3, 12);
  });
  it('keeps the total variance; scores are uncorrelated with the components\' variances', () => {
    for (const scale of ['none', 'standard'] as const) {
      const r = pca(d, { ...spec, scale }), c = covariance(r.scores), before = covariance(r.space.points.map(x => x.map((v, j) => v - r.center[j])));
      expect(r.total).toBeCloseTo(before[0][0] + before[1][1], 12);
      expect(c[0][0]).toBeCloseTo(r.variances[0], 12); expect(c[1][1]).toBeCloseTo(r.variances[1], 12); expect(c[0][1]).toBeCloseTo(0, 12);
      expect(kept(r, 1) + r.ratios[1]).toBeCloseTo(1, 12);
      for (const a of r.axes) expect(Math.max(...a)).toBe(Math.max(...a.map(Math.abs)));
    }
  });
  it('rebuilds from k scores: the error is the dropped variance (over n), none with every component', () => {
    const r = pca(d, spec), n = d.rows!.length;
    expect(rebuildError(r, 2)).toBeCloseTo(0, 12);
    expect(rebuildError(r, 1)).toBeCloseTo(r.variances[1] * (n - 1) / n, 12);
    expect(rebuildError(r, 0)).toBeCloseTo(r.total * (n - 1) / n, 12);
    expect(rebuilt(r, 0)[5]).toEqual(r.center);
    const s = pca(d, { ...spec, scale: 'standard' });
    rebuiltUnits(s, 2).forEach((x, i) => x.forEach((v, j) => expect(v).toBeCloseTo(d.rows![i][j] as number, 10)));
  });
  it('the fewest components for a share, and a share met exactly is up to rounding', () => {
    const r = { ...pca(d, spec), ratios: [0.6, 0.3, 0.1] };
    expect([0.5, 0.6, 0.61, 0.89, 0.95, 1].map(s => componentsFor(r, s))).toEqual([1, 1, 2, 2, 3, 3]);
    expect(shareDoubt(r, 0.9)).toMatch(/2 components keep exactly 0.9/);
    expect(shareDoubt(r, 0.8)).toBeUndefined();
  });
  it('no direction has more variance than PC1, nor less than PC2; opposite pairs add up to the total', () => {
    const r = pca(d, spec);
    expect(DIRECTIONS).toHaveLength(36);
    expect(DIRECTIONS[18][0]).toBeCloseTo(0, 12); expect(DIRECTIONS[9][0]).toBeCloseTo(Math.SQRT1_2, 12);
    for (let a = 0; a < 180; a += 5) {
      const v = varianceAlong(r, a);
      expect(v).toBeLessThanOrEqual(r.variances[0] + 1e-12); expect(v).toBeGreaterThanOrEqual(r.variances[1] - 1e-12);
      expect(v + varianceAlong(r, (a + 90) % 180)).toBeCloseTo(r.total, 12);
    }
  });
});

describe('what the data does not settle, and problems', () => {
  it('equal variances and tied loadings are doubts; the fixture has none', () => {
    const r = pca(d, spec);
    expect([pcaDoubt(r, 0), pcaDoubt(r, 1)]).toEqual([undefined, undefined]);
    expect(pcaDoubt(pcaOf(flat([[1, 0], [-1, 0], [0, 1], [0, -1]])), 0)).toMatch(/PC1 and PC2 have the same variance/);
    // Two standardized columns: the loadings are ±√½, so one of the two components has opposite signs of one size.
    expect(pcaDoubt(pca(d, { ...spec, scale: 'standard' }), 0) ?? pcaDoubt(pca(d, { ...spec, scale: 'standard' }), 1)).toMatch(/opposite signs/);
  });
  it('refuses each broken setting', () => {
    expect(pcaProblems(d, spec)).toEqual([]);
    expect(pcaProblems(d, { ...spec, features: ['x'] })).toEqual(['takes 2–8 features, not 1']);
    expect(pcaProblems(d, { ...spec, features: ['x', 'x'] })).toEqual(['names a feature twice']);
    expect(pcaProblems(d, { ...spec, features: ['x', 'z'] })).toEqual(['no column z']);
    expect(pcaProblems(d, { ...spec, scale: 'minmax' as 'none' })).toEqual(['no scale minmax']);
    expect(pcaProblems(table([[1, 0], [1, 1], [1, 2]]), { features: ['c0', 'c1'], scale: 'none' })).toEqual(['c0 has one value: it has no variance']);
    expect(spaceOf(d, spec).points).toHaveLength(68);
  });
});
