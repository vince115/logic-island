import { describe, expect, it } from 'vitest';
import { axisFor, logAxisFor, shownLarge } from '@/lib/ml/chart';
import { datasetProblems, rowsOf, type MlDataset } from '@/lib/ml/data';
import { leastSquares } from '@/lib/ml/linalg';
import { mlContentProblems, mlQueryValue, type MlLessonContent, type MlQuery, type RegressionExplorer } from '@/lib/ml/lesson';
import { ALPHAS, biasAndVariance, descend, diverged, droppedTerms, errorsByDegree, errorsOf, fitRegression, learningCurve, lineError, penaltyPath, polynomial, predictRow, regressionProblems, regressionSplit, scorePart, standardize } from '@/lib/ml/regression';
import { log10 } from '@/lib/ml/strict';
import { bend, curve, regressionContent, rent, rooms } from './support/ml-fixture';

/*
 * ENG-ML2a (ME1, docs/curriculum/ML2A_REGRESSION_EXPLORER.md): the regression engine. Hand-checked lines, recipes whose
 * true coefficients are known, and the shapes the lessons teach (training error only falls with the degree, the test
 * error does not; lasso makes weights exactly 0, ridge does not). tests/python-science.test.ts compares it with scikit-learn.
 */
const line = (rows: (number | null)[][]): MlDataset => ({ id: 'l', title: 't', note: 'n', columns: [{ id: 'x', label: 'x', type: 'number' }, { id: 'y', label: 'y', type: 'number' }], rows });
const exact = () => line([[0, 1], [1, 3], [2, 5], [3, 7], [4, 9], [5, 11], [6, null], [null, 4], [7, 15], [8, 17]]);
const simple = { features: ['x'], target: 'y', split: { test: 0.25, seed: 1 }, scale: 'none' as const, model: { kind: 'ols' as const } };

describe('least squares', () => {
  it('solves exactly, in the least-squares sense, and not at all when a column adds nothing', () => {
    expect(leastSquares([[1, 1], [1, 2], [1, 3]], [3, 5, 7])!.map(v => Math.round(v * 1e12) / 1e12)).toEqual([1, 2]);
    // y = 1, 2, 4 at x = 0, 1, 2: slope 1.5, intercept 5/6.
    const [b, m] = leastSquares([[1, 0], [1, 1], [1, 2]], [1, 2, 4])!;
    expect(m).toBeCloseTo(1.5, 12);
    expect(b).toBeCloseTo(5 / 6, 12);
    expect(leastSquares([[1, 2], [2, 4], [3, 6]], [1, 2, 3])).toBeUndefined();
    expect(leastSquares([[1, 0], [1, 0]], [1, 2])).toBeUndefined();
    expect(leastSquares([[1, 2]], [1])).toBeUndefined();
  });
});

describe('fitting', () => {
  it('finds a line exactly, leaving out the rows with a gap', () => {
    const fit = fitRegression(exact(), simple);
    expect([...fit.split.train, ...fit.split.test].sort()).toEqual([0, 1, 2, 3, 4, 5, 8, 9]);
    expect(fit.weights[0]).toBeCloseTo(2, 12);
    expect(fit.intercept).toBeCloseTo(1, 12);
    expect(scorePart(exact(), fit, 'test')).toMatchObject({ n: 2, r2: 1 });
  });
  it('recovers the recipe\'s coefficients, a category as the difference from its first value', () => {
    const fit = fitRegression(rooms(), rent());
    expect(fit.terms.map(t => t.label)).toEqual(['坪數', '屋齡', '房型＝雅房', '房型＝整層']);
    [600, -80, -2500, 4000].forEach((w, j) => expect(Math.abs(fit.weights[j] / w - 1), fit.terms[j].id).toBeLessThan(0.1));
    expect(regressionSplit(rooms(), rent()).train).not.toContain(2);
  });
  it('gives scaled and unscaled least squares the same predictions, and their weights a standard deviation apart', () => {
    const a = fitRegression(rooms(), rent()), b = fitRegression(rooms(), rent({ scale: 'standard' }));
    for (const row of a.split.test) expect(predictRow(rooms(), b, row)).toBeCloseTo(predictRow(rooms(), a, row), 6);
    expect(b.weights[0] / a.weights[0]).toBeCloseTo(b.spread[0], 8);
    expect([b.center[2], b.spread[2]]).toEqual([0, 1]);
  });
  it('writes a polynomial\'s weights in powers of x, whose value is its prediction', () => {
    for (const degree of [2, 3, 9]) {
      const fit = fitRegression(curve(), bend({ degree }));
      expect(fit.terms).toHaveLength(degree);
      for (const row of fit.split.test) expect(polynomial([fit.intercept, ...fit.weights], rowsOf(curve())[row][0] as number)).toBeCloseTo(predictRow(curve(), fit, row), 7);
    }
    expect(fitRegression(curve(), bend({ degree: 3 })).terms.map(t => t.label)).toEqual(['x', 'x²', 'x³']);
  });
  it('shrinks with ridge, drops with lasso, and leaves the intercept out of the penalty', () => {
    const spec = (model: ReturnType<typeof rent>['model']) => rent({ features: ['area', 'age', 'lamps'], scale: 'standard', model });
    const plain = fitRegression(rooms(), spec({ kind: 'ols' })), size = (f: typeof plain) => f.weights.reduce((s, w) => s + w * w, 0);
    const ridge = fitRegression(rooms(), spec({ kind: 'ridge', alpha: 100 })), lasso = fitRegression(rooms(), spec({ kind: 'lasso', alpha: 500 })), gone = fitRegression(rooms(), spec({ kind: 'lasso', alpha: 1e6 }));
    expect(size(ridge)).toBeLessThan(size(plain));
    expect(droppedTerms(ridge)).toEqual([]);
    expect(droppedTerms(lasso).map(t => t.id)).toEqual(['lamps']);
    expect(gone.weights).toEqual([0, 0, 0]);
    // With every weight gone, the model says the training mean.
    expect(scorePart(rooms(), gone, 'train').r2).toBeCloseTo(0, 10);
    // A vanishing penalty is least squares.
    const tiny = fitRegression(rooms(), spec({ kind: 'lasso', alpha: 1e-6 }));
    plain.weights.forEach((w, j) => expect(tiny.weights[j]).toBeCloseTo(w, 3));
  });
  it('scores by hand-checked definitions', () => {
    expect(errorsOf([1, 2, 3], [1, 2, 6])).toEqual({ n: 3, mse: 3, rmse: Math.sqrt(3), mae: 1, r2: 1 - 3 / (2 / 3) });
    expect(errorsOf([5, 5], [5, 5]).r2).toBeNaN();
    expect(lineError([0, 1], [1, 5], 2, 1)).toBe(2);
  });
  it('reports what cannot be fitted', () => {
    const bad = (patch: Parameters<typeof rent>[0], d = rooms()) => regressionProblems(d, rent(patch)).join('\n');
    expect(bad({})).toBe('');
    expect(bad({ features: ['nope'] })).toMatch(/no column nope/);
    expect(bad({ features: [] })).toMatch(/distinct features/);
    expect(bad({ features: ['rent'] })).toMatch(/cannot be a feature/);
    expect(bad({ target: 'kind', features: ['area'] })).toMatch(/must be a number column/);
    expect(bad({ degree: 2 })).toMatch(/single number feature/);
    expect(bad({ features: ['area'], degree: 13 })).toMatch(/degree is 1…12/);
    expect(bad({ features: ['area'], degree: 3, model: { kind: 'ridge', alpha: 1 } })).toMatch(/terms scaled/);
    expect(bad({ model: { kind: 'ridge', alpha: 0 } })).toMatch(/α must be above 0/);
    expect(bad({ model: { kind: 'elastic-net', alpha: 1, l1Ratio: 1 } })).toMatch(/L1 ratio/);
    expect(bad({ split: { test: 0, seed: 1 } })).toMatch(/test share/);
    expect(bad({ split: { test: 0.01, seed: 1 } })).toMatch(/at least two rows/);
    expect(bad({ split: { test: 0.2, seed: -1 } })).toMatch(/seed -1/);
    expect(regressionProblems(exact(), { ...simple, degree: 6 }).join()).toMatch(/more than 6 training rows/);
    expect(regressionProblems(line([[1, 1], [1, 2], [1, 3], [1, 4], [1, 5]]), { ...simple, split: { test: 0.4, seed: 1 } }).join()).toMatch(/never varies/);
  });
});

describe('gradient descent', () => {
  it('takes one hand-worked step', () => {
    // x = 1, 2; y = 2, 4; from (0, 0): d/dslope = (2/2)(−2·1 − 4·2) = −10, d/dintercept = −6.
    const [start, one] = descend([1, 2], [2, 4], 0.1, 1);
    expect(start).toEqual({ slope: 0, intercept: 0, loss: 10 });
    expect(one.slope).toBeCloseTo(1, 12);
    expect(one.intercept).toBeCloseTo(0.6, 12);
  });
  it('reaches the least-squares line, and runs away with too large a rate', () => {
    const xs = rowsOf(rooms()).map(r => r[0] as number), ys = rowsOf(rooms()).map(r => r[4] as number), z = standardize(xs);
    const [b, m] = leastSquares(z.map(v => [1, v]), ys)!, far = descend(z, ys, 0.1, 200), end = far[far.length - 1];
    expect(end.slope).toBeCloseTo(m, 4);
    expect(end.intercept).toBeCloseTo(b, 4);
    expect(far.every((s, i) => !i || s.loss <= far[i - 1].loss + 1e-6)).toBe(true);
    expect(diverged(far)).toBe(false);
    const wild = descend(z, ys, 1.2, 1000);
    expect(wild.length).toBeLessThan(100);
    expect(diverged(wild)).toBe(true);
    // Unscaled, a rate that was fine runs away.
    expect(diverged(descend(xs, ys, 0.1, 100))).toBe(true);
  });
});

describe('what overfitting looks like', () => {
  it('the training error only falls with the degree', () => {
    const list = errorsByDegree(curve(), bend(), 12);
    expect(list.map(l => l.degree)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    list.forEach((l, i) => { if (i) expect(l.errors.train!).toBeLessThanOrEqual(list[i - 1].errors.train! + 1e-9); });
    expect(list[0].errors.train!).toBeGreaterThan(4 * list[2].errors.train!);
    expect(list[0].errors.validation).toBeUndefined();
  });
  it('the learning curve closes: with more rows the training error rises and the test error falls', () => {
    const list = learningCurve(curve(), bend({ degree: 9 })), first = list[0], last = list[list.length - 1];
    expect(last.rows).toBe(28);
    expect(first.train).toBeLessThan(last.train);
    expect(first.test).toBeGreaterThan(last.test);
    expect(first.test - first.train).toBeGreaterThan(last.test - last.train);
  });
  it('a straight line is biased, a high degree varies', () => {
    const at = (degree: number) => biasAndVariance(curve(), bend({ degree }));
    expect(at(1).bias2).toBeGreaterThan(50 * at(3).bias2);
    expect(at(9).variance).toBeGreaterThan(10 * at(3).variance);
    expect(at(3)).toMatchObject({ noise2: 0.09 });
    expect(at(3).truth[40]).toBeCloseTo(2, 12);
    expect(() => biasAndVariance(rooms(), rent())).toThrow(/recipe/);
  });
  it('a stronger penalty never fits the training rows better', () => {
    for (const kind of ['ridge', 'lasso'] as const) {
      const path = penaltyPath(curve(), bend({ degree: 8, scale: 'standard', model: { kind, alpha: 1 } }));
      expect(path.map(p => p.alpha)).toEqual(ALPHAS);
      path.forEach((p, i) => { if (i) expect(p.errors.train!, `${kind} ${p.alpha}`).toBeGreaterThanOrEqual(path[i - 1].errors.train! - 1e-6); });
    }
    expect(penaltyPath(rooms(), rent())).toEqual([]);
  });
});

describe('regression in a lesson', () => {
  const ask = (q: MlQuery) => { const v = mlQueryValue(q, regressionContent()); return v.type === 'set' ? v.items : v.value; };
  it('answers each kind of query', () => {
    const area = rent({ features: ['area'] }), lasso = rent({ features: ['area', 'age', 'lamps'], scale: 'standard', model: { kind: 'lasso', alpha: 500 } });
    expect(ask({ of: 'line-error', dataset: 'rooms', x: 'area', y: 'rent', slope: 600, intercept: 3000 })).toBeGreaterThan(0);
    expect(ask({ of: 'descent', dataset: 'rooms', x: 'area', y: 'rent', rate: 0.1, steps: 0, standardized: true, value: 'slope' })).toBe(0);
    expect(ask({ of: 'weight', dataset: 'rooms', regression: area, term: 'area' })).toBeCloseTo(fitRegression(rooms(), area).weights[0], 12);
    expect(ask({ of: 'weight', dataset: 'rooms', regression: area, term: 'intercept' })).toBeCloseTo(fitRegression(rooms(), area).intercept, 12);
    expect(ask({ of: 'regression-score', dataset: 'rooms', regression: rent(), part: 'test', metric: 'r2' })).toBeGreaterThan(0.9);
    expect(ask({ of: 'prediction', dataset: 'rooms', regression: rent(), at: { area: 10, age: 0, kind: '套房' } })).toBeCloseTo(10143, -1);
    expect(ask({ of: 'best-degree', dataset: 'curve', regression: bend(), max: 3, part: 'test' })).toBe(3);
    expect(ALPHAS).toContain(ask({ of: 'best-alpha', dataset: 'curve', regression: bend({ degree: 8, scale: 'standard', model: { kind: 'ridge', alpha: 1 } }), part: 'test' }));
    expect(ask({ of: 'zero-weights', dataset: 'rooms', regression: lasso })).toEqual(['路燈數']);
  });
  it('refuses what cannot be answered', () => {
    expect(() => ask({ of: 'descent', dataset: 'rooms', x: 'area', y: 'rent', rate: 5, steps: 900, standardized: true, value: 'loss' })).toThrow(/runs away/);
    expect(() => ask({ of: 'descent', dataset: 'rooms', x: 'area', y: 'rent', rate: 0.1, steps: 1.5, standardized: true, value: 'loss' })).toThrow(/0…1000 steps/);
    expect(() => ask({ of: 'weight', dataset: 'rooms', regression: rent(), term: 'kind=套房' })).toThrow(/no term/);
    expect(() => ask({ of: 'prediction', dataset: 'rooms', regression: rent(), at: { area: 10, age: 0, kind: '別墅' } })).toThrow(/a value of kind/);
    expect(() => ask({ of: 'best-degree', dataset: 'curve', regression: bend(), max: 3, part: 'validation' })).toThrow(/no error on the validation rows/);
    expect(() => ask({ of: 'best-alpha', dataset: 'curve', regression: bend(), part: 'test' })).toThrow(/no error/);
    expect(() => ask({ of: 'regression-score', dataset: 'rooms', regression: rent({ degree: 2 }), part: 'test', metric: 'mse' })).toThrow(/single number feature/);
  });
  it('accepts the fixture, and reports unsound explorers', () => {
    expect(mlContentProblems(regressionContent())).toEqual([]);
    const bad = (i: number, change: (x: RegressionExplorer, c: MlLessonContent) => void) => { const c = regressionContent(); change(c.explorers[i] as RegressionExplorer, c); return mlContentProblems(c).join('\n'); };
    expect(bad(0, x => { x.views = []; })).toMatch(/distinct views/);
    expect(bad(0, x => { x.regression = rent(); })).toMatch(/line view needs a single number feature/);
    expect(bad(0, x => { delete x.line; })).toMatch(/slider ranges exactly when/);
    expect(bad(0, x => { x.line!.slope.start = 9999; })).toMatch(/slope slider/);
    expect(bad(0, x => { x.descent!.rates = [0.1, 0.1]; })).toMatch(/learning rates/);
    expect(bad(1, x => { x.regression = rent(); })).toMatch(/penalty view starts from/);
    expect(bad(1, x => { x.regression.model = { kind: 'ridge', alpha: 2 }; })).toMatch(/α one of/);
    expect(bad(2, x => { x.maxDegree = 13; })).toMatch(/highest degree/);
    expect(bad(2, (_, c) => { c.datasets[1].recipe!.columns.x = { kind: 'normal', mean: 0, sd: 1 }; c.exercises = []; })).toMatch(/variance view needs a recipe/);
    expect(bad(2, x => { x.regression.target = 'nope'; })).toMatch(/explorer bend-fit: there is no column nope/);
  });
  it('checks a polynomial recipe', () => {
    const bad = (change: (d: MlDataset) => void) => { const d = curve(); change(d); return datasetProblems(d).join('\n'); };
    expect(bad(() => {})).toBe('');
    expect(bad(d => { d.recipe!.columns.y = { kind: 'polynomial', of: 'y', coefficients: [1] }; })).toMatch(/not an earlier number column/);
    expect(bad(d => { d.recipe!.columns.y = { kind: 'polynomial', of: 'x', coefficients: [] }; })).toMatch(/needs coefficients/);
  });
});

describe('charts of errors', () => {
  it('ticks powers of ten, and writes huge numbers short', () => {
    expect(logAxisFor(0.03, 161).ticks.map(t => t.label)).toEqual(['0.01', '0.1', '1', '10', '100', '1000']);
    expect(logAxisFor(1e-6, 1e7).ticks.map(t => t.label)).toEqual(['10⁻⁶', '0.001', '1', '1000', '10⁶']);
    expect(logAxisFor(5, 5)).toMatchObject({ lo: 0, hi: 1 });
    expect(logAxisFor(1e-3, 1e9).ticks.length).toBeLessThanOrEqual(8);
    expect(log10(1000)).toBeCloseTo(3, 14);
    expect([shownLarge(1234567), shownLarge(5.1e9), shownLarge(-2e30), shownLarge(0.5)]).toEqual(['1234567', '5100000000', '-2.00 × 10³⁰', '0.5']);
    expect(axisFor(1, 12).ticks[0].value).toBe(0);
  });
});
