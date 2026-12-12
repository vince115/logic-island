import { describe, expect, it } from 'vitest';
import { ML19 } from '@/content/curriculum/content/ML19';
import { confusionAt, fitClassifier, positives, type ClassificationSpec } from '@/lib/ml/classification';
import { rowsOf } from '@/lib/ml/data';
import { datasetOf } from '@/lib/ml/lesson';
import { aucOf, averagePrecision, cheapest, costOf, curveOf, fBeta, rateOf, residualsOf, scoreOfResiduals, THRESHOLDS, withOutlier, worstOf, type Scored } from '@/lib/ml/metrics';
import { fitRegression } from '@/lib/ml/regression';

/*
 * ML19's prose (the calculation lesson on evaluation metrics) against the engine: the numbers its tables and sentences
 * quote. The exercises' answers are recomputed by mlContentProblems; these are the ones only the text says. Counts are
 * exact; rates and errors are compared at the decimals the page prints.
 */
const ml = ML19.ml!, ice = datasetOf(ml, 'ml19-ice'), ride = datasetOf(ml, 'ml19-ride');
const x = ml.explorers[0]; if (x.type !== 'metric') throw new Error('the first explorer is the metric explorer');
const spec: ClassificationSpec = x.classification, clf = fitClassifier(ice, spec);
const test = positives(ice, clf, 'test'), validation = positives(ice, clf, 'validation');
const counts = (l: Scored[], t: number) => { const c = confusionAt(l, t); return [c.tp, c.fp, c.fn, c.tn]; };

describe('ML19 says what the engine computes', () => {
  it('section 1 and 2: the machines, the matrices and the lazy model', () => {
    expect(rowsOf(ice).filter(r => r[2] === '故障')).toHaveLength(28);
    expect([clf.split.train.length, validation.length, test.length]).toEqual([80, 60, 60]);
    expect(counts(test, 0.5)).toEqual([4, 2, 5, 49]);
    expect(counts(test, 0.15)).toEqual([8, 7, 1, 44]);
    expect(counts(test, 0.95)).toEqual([0, 0, 9, 51]);
    expect(rateOf(confusionAt(test, 0.95), 'precision')).toBeUndefined();
    // 門檻 65% has the best accuracy of the 19 on the test part, and misses 6 of 9 (exercise 2).
    expect(counts(test, 0.65)).toEqual([3, 0, 6, 51]);
    const right = THRESHOLDS.map(t => { const [tp, , , tn] = counts(test, t); return tp + tn; });
    expect(Math.max(...right)).toBe(54);
    expect(right[THRESHOLDS.indexOf(0.65)]).toBe(54);
    expect(fBeta(confusionAt(test, 0.15), 2)).toBeCloseTo(40 / 51, 12);
    expect(fBeta({ tp: 9, fp: 51, fn: 0, tn: 0 }, 1)).toBeCloseTo(0.261, 3);
  });
  it('section 3: the ten machines by hand, and the curves of the test part', () => {
    const ten: Scored[] = [[0.9, 1], [0.8, 1], [0.7, 0], [0.6, 1], [0.5, 0], [0.4, 0], [0.3, 1], [0.2, 0], [0.15, 0], [0.1, 0]].map(([p, y]) => ({ p, y }));
    const points = curveOf(ten).map(p => [p.threshold, p.tp, p.fp]);
    expect([0, 1, 2, 3, 4, 5, 6, 7, 10].map(i => points[i])).toEqual([[undefined, 0, 0], [0.9, 1, 0], [0.8, 2, 0], [0.7, 2, 1], [0.6, 3, 1], [0.5, 3, 2], [0.4, 3, 3], [0.3, 4, 3], [0.1, 4, 6]]);
    expect(aucOf(ten)).toBeCloseTo(20 / 24, 12);
    expect(averagePrecision(ten)).toBeCloseTo(0.83, 3);
    expect(aucOf(test)).toBeCloseTo(429 / 459, 12);
    const pairs = test.filter(a => a.y === 1).flatMap(a => test.filter(b => b.y !== 1).map(b => a.p - b.p));
    expect([pairs.length, pairs.filter(d => d > 0).length, pairs.filter(d => d === 0).length]).toEqual([459, 428, 2]);
    expect(averagePrecision(test)).toBeCloseTo(0.72, 3);
    // Dividing every probability by 10 keeps the order, so the AUC, and nothing reaches 50% any more.
    const tenth = test.map(p => ({ ...p, p: p.p / 10 }));
    expect(aucOf(tenth)).toBe(aucOf(test));
    expect(counts(tenth, 0.5).slice(0, 2)).toEqual([0, 0]);
  });
  it('section 4: the cost table, the thresholds chosen on validation and what they cost on the test part', () => {
    const row = (t: number) => { const c = confusionAt(validation, t); return [c.fp, c.fn, rateOf(c, 'accuracy')!.toFixed(3), rateOf(c, 'f1')!.toFixed(3), costOf(c, { fp: 1, fn: 10 }), costOf(c, { fp: 10, fn: 1 })]; };
    expect([0.05, 0.15, 0.35, 0.5, 0.7].map(row)).toEqual([[18, 1, '0.683', '0.486', 28, 181], [5, 1, '0.900', '0.750', 15, 51], [1, 2, '0.950', '0.842', 21, 12], [1, 7, '0.867', '0.429', 71, 17], [0, 9, '0.850', '0.182', 90, 9]]);
    expect(cheapest(validation, THRESHOLDS, { fp: 1, fn: 10 })).toEqual({ thresholds: [0.15], cost: 15 });
    expect(cheapest(validation, THRESHOLDS, { fp: 10, fn: 1 })).toEqual({ thresholds: [0.7], cost: 9 });
    for (const rate of ['accuracy', 'f1'] as const) { const values = THRESHOLDS.map(t => rateOf(confusionAt(validation, t), rate)!); expect(THRESHOLDS.filter((_, i) => values[i] === Math.max(...values)), rate).toEqual([0.35]); }
    const onTest = (t: number, cost: { fp: number; fn: number }) => costOf(confusionAt(test, t), cost);
    expect([onTest(0.15, { fp: 1, fn: 10 }), onTest(0.5, { fp: 1, fn: 10 }), onTest(0.7, { fp: 10, fn: 1 }), onTest(0.5, { fp: 10, fn: 1 })]).toEqual([17, 52, 7, 25]);
    expect(cheapest(test, THRESHOLDS, { fp: 1, fn: 10 })).toEqual({ thresholds: [0.1], cost: 9 }); // the peek the callout warns of
  });
  it('section 5: the four trips and two methods by hand, and the trip that comes late', () => {
    const of = (errors: number[], truth = errors.map(() => 30)) => scoreOfResiduals(errors.map((e, row) => ({ row, truth: truth[row], said: truth[row] - e })));
    const hand = of([-2, 3, -4, 3], [20, 30, 40, 50]);
    expect([hand.mae, hand.mse]).toEqual([3, 9.5]);
    expect(hand.r2).toBeCloseTo(0.924, 12);
    const even = [20, 25, 30, 35, 40], a = of([4, 4, 4, 4, 4], even), b = of([1, 1, 1, 1, 11], even);
    expect([a.mae, a.rmse, b.mae, b.rmse]).toEqual([4, 4, 3, 5]);
    const errors = ml.explorers[3]; if (errors.type !== 'errors') throw new Error('the fourth explorer is the error explorer');
    const first = residualsOf(ride, fitRegression(ride, errors.regression), 'test');
    expect(first).toHaveLength(20);
    expect(worstOf(first)!.row + 1).toBe(49);
    expect([0, 30, 60].map(e => { const s = scoreOfResiduals(withOutlier(first, e)); return [s.mae, s.rmse, s.r2].map(v => v!.toFixed(3)); })).toEqual([['2.756', '3.666', '0.833'], ['4.256', '9.118', '0.362'], ['5.756', '15.583', '0.086']]);
  });
});
