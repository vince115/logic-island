import { describe, expect, it } from 'vitest';
import { byPenalty, classificationProblems, classify, decisionAt, decisionsOf, fitClassifier, marginOf, regionsOf, scoreClassifier, slackAt, streetAt, streetOf, supportRows, type ClassificationSpec } from '@/lib/ml/classification';
import { mlContentProblems, mlQueryValue, type MarginExplorer, type MlLessonContent, type MlQuery } from '@/lib/ml/lesson';
import { decisionGrid, decisionOf, kernelOf, slackOf, solveSvm, streetAround, streetWidthOf, supportDoubt, weightsOf, type Kernel } from '@/lib/ml/svm';
import { gap, inside, marginContent, members, ring, side, svm } from './support/ml-fixture';

/*
 * ENG-ML5a (docs/curriculum/ML5A_SVM_EXPLORER.md): the support vector machine. Small cases solved by hand, the conditions
 * every solution meets, and the cases whose support vectors are not one set. tests/python-science.test.ts compares the
 * engine with scikit-learn's SVC.
 */
const linear: Kernel = { type: 'linear' };
/** Σ α·y = 0 and 0 ≤ α ≤ C. */
function feasible(y: number[], alpha: number[], c: number) {
  expect(Math.abs(alpha.reduce((s, a, i) => s + a * y[i], 0))).toBeLessThan(1e-9 * Math.max(1, c));
  for (const a of alpha) { expect(a).toBeGreaterThanOrEqual(0); expect(a).toBeLessThanOrEqual(c); }
}

describe('kernels', () => {
  it('are the dot product, (a·b + 1)^d and e^(−γ‖a − b‖²)', () => {
    expect(kernelOf(linear)([1, 2], [3, -1])).toBe(1);
    expect(kernelOf({ type: 'poly', degree: 2 })([1, 2], [3, -1])).toBe(4);
    expect(kernelOf({ type: 'poly', degree: 3 })([1, 2], [3, -1])).toBe(8);
    expect(kernelOf({ type: 'rbf', gamma: 0.5 })([1, 2], [1, 2])).toBe(1);
    expect(kernelOf({ type: 'rbf', gamma: 0.5 })([0, 0], [1, 1])).toBeCloseTo(Math.exp(-1), 15);
  });
});

describe('solving by hand', () => {
  it('two rows: the street is the gap between them', () => {
    const X = [[0, 0], [2, 0]], y = [-1, 1], s = solveSvm(X, y, 100, linear)!;
    expect(s.alpha[0]).toBeCloseTo(0.5, 9);
    expect(s.alpha[1]).toBeCloseTo(0.5, 9);
    expect(s.bias).toBeCloseTo(-1, 9);
    const w = weightsOf(X, y, s);
    expect(w[0]).toBeCloseTo(1, 9);
    expect(w[1]).toBeCloseTo(0, 9);
    expect(streetWidthOf(w)).toBeCloseTo(2, 9);
    expect(decisionOf(X, y, s, linear, [1, 5])).toBeCloseTo(0, 9);
    expect(s.support).toEqual([0, 1]);
  });
  it('a small C: both rows are inside the street, α = C, and b is the middle of what is allowed', () => {
    const X = [[0, 0], [2, 0]], y = [-1, 1], s = solveSvm(X, y, 0.1, linear)!;
    expect(s.alpha).toEqual([0.1, 0.1]);
    // w = (0.2, 0), so f = 0.2x + b; with both α at C, b is the middle of what the two rows allow, (−1 + 0.6) / 2.
    expect(s.bias).toBeCloseTo(-0.2, 9);
    expect(slackOf(1, decisionOf(X, y, s, linear, X[1]))).toBeCloseTo(0.8, 9);
  });
  it('four rows: the far ones are no support vectors', () => {
    const X = [[0, 0], [-2, 3], [3, 1], [5, -2]], y = [-1, -1, 1, 1], c = 100, s = solveSvm(X, y, c, linear)!;
    feasible(y, s.alpha, c);
    expect(s.support).toEqual([0, 2]);
    // The middle of (0, 0) and (3, 1), at right angles to the line between them.
    const w = weightsOf(X, y, s);
    expect(streetWidthOf(w)).toBeCloseTo(Math.sqrt(10), 8);
    expect(supportDoubt(X, y, s, linear, c)).toBeUndefined();
  });
  it('two rows on each edge share their α in many ways: refused', () => {
    const X = [[0, 0], [0, 1], [2, 0], [2, 1]], y = [-1, -1, 1, 1], c = 100, s = solveSvm(X, y, c, linear)!;
    expect(streetWidthOf(weightsOf(X, y, s))).toBeCloseTo(2, 8);
    expect(supportDoubt(X, y, s, linear, c)).toMatch(/depend/);
  });
  it('a row on the edge that is not needed makes the support vectors unsure: refused', () => {
    // (1, 3) is on the edge f = −1 too, though (1, 0) and (3, 0) alone decide the street.
    const X = [[1, 0], [3, 0], [1, 3]], y = [-1, 1, -1], c = 100, s = solveSvm(X, y, c, linear)!;
    expect(streetWidthOf(weightsOf(X, y, s))).toBeCloseTo(2, 8);
    expect(supportDoubt(X, y, s, linear, c)).toMatch(/row 3 lies on the edge/);
  });
});

describe('every solution', () => {
  const cases: [string, ClassificationSpec][] = [
    ['linear, C = 0.01', svm({ model: { kind: 'svm', c: 0.01, kernel: linear } })],
    ['linear, C = 100', svm({ model: { kind: 'svm', c: 100, kernel: linear } })],
    ['poly 3, C = 10', svm({ model: { kind: 'svm', c: 10, kernel: { type: 'poly', degree: 3 } } })],
    ['rbf, γ = 5, C = 100', svm({ model: { kind: 'svm', c: 100, kernel: { type: 'rbf', gamma: 5 } } })],
  ];
  it.each(cases)('%s: is feasible, and the rows outside the street have α = 0, those past it α = C', (_, spec) => {
    const clf = fitClassifier(members(), spec), { solution: s, signs } = clf.svm!, c = (spec.model as { c: number }).c, X = clf.train.map(t => t.x);
    expect(s.rounds).toBeLessThanOrEqual(30);
    feasible(signs, s.alpha, c);
    X.forEach((x, i) => {
      const margin = signs[i] * decisionOf(X, signs, s, (spec.model as { kernel: Kernel }).kernel, x);
      if (margin > 1 + 1e-6) expect(s.alpha[i]).toBe(0);
      if (margin < 1 - 1e-6) expect(s.alpha[i]).toBe(c);
    });
  });
  it('is the same bits each time', () => {
    const a = fitClassifier(members(), svm()), b = fitClassifier(members(), svm());
    expect(a.svm).toEqual(b.svm);
  });
  it('a larger C narrows the street on the training rows', () => {
    const width = (c: number) => { const clf = fitClassifier(members(), svm({ model: { kind: 'svm', c, kernel: linear } })); return streetWidthOf(weightsOf(clf.train.map(t => t.x), clf.svm!.signs, clf.svm!.solution)); };
    const widths = [0.01, 0.1, 1, 10, 100].map(width);
    for (let i = 1; i < widths.length; i++) expect(widths[i]).toBeLessThanOrEqual(widths[i - 1] + 1e-9);
  });
});

describe('classifying with a support vector machine', () => {
  it('says the second class where f > 0, and gives no probabilities', () => {
    const clf = fitClassifier(members(), svm()), v = classify(clf, [15, 2500]);
    expect(v.probabilities).toBeUndefined();
    expect(v.said).toBe(v.decision! > 0 ? 1 : 0);
    expect(decisionAt(clf, [15, 2500])).toBe(v.decision);
  });
  it('the regions on a grid agree with each point, the RBF too', () => {
    for (const spec of [svm(), svm({ model: { kind: 'svm', c: 10, kernel: { type: 'rbf', gamma: 2 } } }), svm({ model: { kind: 'svm', c: 1, kernel: { type: 'poly', degree: 2 } } })]) {
      const clf = fitClassifier(members(), spec), x = { lo: 0, hi: 20 }, y = { lo: 100, hi: 3000 }, cells = 12, f = decisionsOf(clf, x, y, cells), regions = regionsOf(clf, x, y, cells);
      for (let j = 0; j < cells; j++) for (let i = 0; i < cells; i++) {
        const at = [x.lo + (x.hi - x.lo) * (i + 0.5) / cells, y.lo + (y.hi - y.lo) * (j + 0.5) / cells];
        expect(f[j][i]).toBeCloseTo(decisionAt(clf, at), 10);
        expect(regions[j][i]).toBe(classify(clf, at).said);
      }
    }
  });
  it('a ring that no line separates: the RBF kernel does it, the linear does not', () => {
    const d = ring(), rbf = scoreClassifier(d, fitClassifier(d, svm({ features: ['x', 'y'], target: 'inside', model: { kind: 'svm', c: 10, kernel: { type: 'rbf', gamma: 1 } } })), 'test').accuracy;
    const flat = scoreClassifier(d, fitClassifier(d, svm({ features: ['x', 'y'], target: 'inside', model: { kind: 'svm', c: 10, kernel: linear } })), 'test').accuracy;
    expect(rbf).toBeGreaterThan(0.9);
    expect(flat).toBeLessThan(0.75);
  });
  it('the grid of the linear kernel is a plane', () => {
    const X = [[0, 0], [2, 0]], y = [-1, 1], s = solveSvm(X, y, 100, linear)!;
    const g = decisionGrid(X, y, s, linear, [0, 1, 2], [5]);
    expect(g[0].map(v => Math.round(v * 1e9) / 1e9)).toEqual([-1, 0, 1]);
  });
});

describe('a line set by hand', () => {
  const points = [{ x: [0, 0], y: -1 }, { x: [0, 2], y: -1 }, { x: [4, 0], y: 1 }, { x: [4, 2], y: 1 }];
  it('the street around it is twice the distance to the nearest point', () => {
    expect(streetAround(points, [2, -10], [2, 10])).toEqual({ width: 4, nearest: 0 });
    expect(streetAround(points, [1, -10], [1, 10])!.width).toBe(2);
    // Either class may be on either side.
    expect(streetAround(points.map(p => ({ ...p, y: -p.y })), [1, -10], [1, 10])!.width).toBe(2);
  });
  it('none when the line leaves both classes on one side, or goes through a point', () => {
    expect(streetAround(points, [5, -10], [5, 10])).toBeUndefined();
    expect(streetAround(points, [-1, -1], [5, 5])).toBeUndefined();
    expect(streetAround(points, [0, -10], [0, 10])).toBeUndefined();
    expect(streetAround(points, [1, 1], [1, 1])).toBeUndefined();
  });
});

describe('what the validator refuses', () => {
  it('three classes, a C or γ out of range, too many training rows', () => {
    const d = members();
    expect(classificationProblems(d, svm())).toEqual([]);
    expect(classificationProblems(d, svm({ model: { kind: 'svm', c: 1000, kernel: linear } })).join()).toMatch(/c is 0.01…100/);
    expect(classificationProblems(d, svm({ model: { kind: 'svm', c: 100, kernel: { type: 'poly', degree: 2 } } })).join()).toMatch(/c is 0.01…10/);
    expect(classificationProblems(d, svm({ model: { kind: 'svm', c: 1, kernel: { type: 'poly', degree: 4 as 2 } } })).join()).toMatch(/degree 2 or 3/);
    expect(classificationProblems(d, svm({ model: { kind: 'svm', c: 1, kernel: { type: 'rbf', gamma: 20 } } })).join()).toMatch(/γ is 0.1…10/);
    const more = { ...d, recipe: { ...d.recipe!, count: 120 } };
    expect(classificationProblems(more, svm()).join()).toMatch(/at most 80 rows \(84\)/);
  });
});

describe('the margin explorer in a lesson', () => {
  const content = marginContent(), value = (q: MlQuery, c: MlLessonContent = content) => mlQueryValue(q, c);
  const explorer = (patch: Partial<MarginExplorer>, which = 0): MlLessonContent => ({ ...content, explorers: content.explorers.map((x, i) => i === which ? { ...x, ...patch } as MarginExplorer : x) });
  it('a sound content passes', () => { expect(mlContentProblems(content)).toEqual([]); });
  it('refuses a street view no line can serve, a kernels view with a C a kernel does not allow, and views without their settings', () => {
    const d = members(), noisy: MlLessonContent = { ...content, datasets: [...content.datasets, d], explorers: [...content.explorers, { type: 'margin', id: 'm', title: 't', description: 'd', dataset: 'members', views: ['street'], classification: svm(), street: [5, 2000] }] };
    expect(mlContentProblems(noisy).join()).toMatch(/street view needs classes that a line separates/);
    expect(mlContentProblems(explorer({ classification: inside({ model: { kind: 'svm', c: 100, kernel: { type: 'rbf', gamma: 1 } } }) }, 1)).join()).toMatch(/kernels view starts from a C/);
    expect(mlContentProblems(explorer({ street: undefined })).join()).toMatch(/has a line exactly when/);
    expect(mlContentProblems(explorer({ kernels: undefined }, 1)).join()).toMatch(/degree and a γ exactly when/);
    expect(mlContentProblems(explorer({ classification: side({ model: { kind: 'logistic', c: 1 } }) })).join()).toMatch(/shows a support vector machine/);
    const asClassification = { ...content, explorers: [{ type: 'classification' as const, id: 'c', title: 't', description: 'd', dataset: 'gap', views: ['boundary' as const], classification: side() }, ...content.explorers] };
    expect(mlContentProblems(asClassification).join()).toMatch(/shown by a margin explorer/);
  });
  it('answers its queries as the engine does', () => {
    const d = gap(), clf = fitClassifier(d, side()), s = streetOf(d, ['x', 'y'], 'side');
    expect(value({ of: 'svm-score', dataset: 'gap', classification: side(), at: { x: 5, y: 5 } })).toEqual({ type: 'number', value: decisionAt(clf, [5, 5]) });
    expect(value({ of: 'margin-width', dataset: 'gap', classification: side() })).toEqual({ type: 'number', value: marginOf(clf) });
    expect(value({ of: 'street-width', dataset: 'gap', features: ['x', 'y'], target: 'side', heights: [1, 9] })).toEqual({ type: 'number', value: streetAt(s, [1, 9])!.width });
    expect(value({ of: 'widest-street', dataset: 'gap', features: ['x', 'y'], target: 'side' })).toEqual({ type: 'number', value: s.widest!.width });
    const rows = supportRows(clf).map(v => v.row);
    expect(value({ of: 'support-count', dataset: 'gap', classification: side() })).toEqual({ type: 'number', value: rows.length });
    expect(value({ of: 'support-rows', dataset: 'gap', classification: side() })).toEqual({ type: 'set', items: rows.map(r => String(r + 1)) });
    expect(value({ of: 'slack', dataset: 'gap', classification: side(), row: clf.train[0].row + 1 })).toEqual({ type: 'number', value: slackAt(clf, clf.train[0].row) });
    const list = byPenalty(d, side())!, best = list.reduce((b, x) => x.accuracy.test! > b.accuracy.test! ? x : b);
    expect(value({ of: 'best-penalty', dataset: 'gap', classification: side(), part: 'test' })).toEqual({ type: 'number', value: best.c });
  });
  it('refuses what has no answer', () => {
    expect(() => value({ of: 'street-width', dataset: 'gap', features: ['x', 'y'], target: 'side', heights: [9.5, 6] })).toThrow(/two classes on its two sides/);
    expect(() => value({ of: 'margin-width', dataset: 'ring', classification: inside() })).toThrow(/only a linear kernel/);
    expect(() => value({ of: 'svm-score', dataset: 'gap', classification: side({ model: { kind: 'logistic', c: 1 } }), at: { x: 1, y: 1 } })).toThrow(/needs a support vector machine/);
    expect(() => value({ of: 'slack', dataset: 'gap', classification: side(), row: fitClassifier(gap(), side()).split.test[0] + 1 })).toThrow(/not a training row/);
    expect(() => value({ of: 'class-probability', dataset: 'gap', classification: side(), at: { x: 1, y: 1 }, value: '上方' })).toThrow(/no probabilities/);
  });
});
