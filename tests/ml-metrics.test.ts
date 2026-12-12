import { describe, expect, it } from 'vitest';
import { confusionAt, fitClassifier, positives } from '@/lib/ml/classification';
import { mlContentProblems, mlQueryValue, type ErrorExplorer, type MetricExplorer, type MlLessonContent, type MlQuery } from '@/lib/ml/lesson';
import { aucOf, averagePrecision, cheapest, costOf, curveOf, fBeta, RATES, rankDoubt, rateOf, residualsOf, scoreOfResiduals, thresholdDoubt, THRESHOLDS, withOutlier, worstOf, type Scored } from '@/lib/ml/metrics';
import { fitRegression, scorePart } from '@/lib/ml/regression';
import { members, renewal, rent, rooms } from './support/ml-fixture';

/* ENG-ML8a (docs/curriculum/ML8A_METRIC_EXPLORER.md). tests/python-science.test.ts compares with scikit-learn. */
const list = (s: string): Scored[] => s.split(' ').map(x => ({ y: x[0] === '+' ? 1 : 0, p: Number(x.slice(1)) }));
const six = list('+0.9 -0.8 +0.7 +0.6 -0.3 -0.1');
/** The area counted the slow way: pair by pair. */
const byPairs = (l: Scored[]) => { let s = 0, n = 0; for (const a of l) for (const b of l) if (a.y === 1 && b.y === 0) { n++; s += a.p > b.p ? 1 : a.p === b.p ? 0.5 : 0; } return s / n; };

describe('the rates of a confusion matrix', () => {
  it('by hand: 30 caught, 10 false alarms, 20 missed, 140 left alone', () => {
    const c = { tp: 30, fp: 10, fn: 20, tn: 140 };
    expect(RATES.map(r => rateOf(c, r))).toEqual([0.85, 0.75, 0.6, 140 / 150, 10 / 150, 60 / 90]);
    expect(fBeta(c, 2)).toBeCloseTo(5 * 0.75 * 0.6 / (4 * 0.75 + 0.6), 12);
    expect(fBeta(c, 0.5)).toBeCloseTo(1.25 * 0.75 * 0.6 / (0.25 * 0.75 + 0.6), 12);
    expect(costOf(c, { fp: 1, fn: 10 })).toBe(210);
  });
  it('no denominator, no number', () => {
    const silent = { tp: 0, fp: 0, fn: 5, tn: 95 };
    expect(rateOf(silent, 'accuracy')).toBe(0.95);
    expect(rateOf(silent, 'precision')).toBeUndefined();
    expect([rateOf(silent, 'recall'), rateOf(silent, 'f1')]).toEqual([0, 0]);
    expect(rateOf({ tp: 0, fp: 3, fn: 0, tn: 7 }, 'recall')).toBeUndefined();
    expect(rateOf({ tp: 0, fp: 0, fn: 0, tn: 7 }, 'f1')).toBeUndefined();
    expect(() => fBeta(silent, 0)).toThrow('β is more than 0');
  });
});

describe('the curves', () => {
  it('one point per distinct probability, from nothing to everything, each the counts at its threshold', () => {
    const tied = list('+0.9 -0.5 +0.5 -0.5 -0.2');
    for (const l of [six, tied]) {
      const points = curveOf(l);
      expect(points[0]).toEqual({ tp: 0, fp: 0, fn: l.filter(x => x.y).length, tn: l.filter(x => !x.y).length });
      for (const { threshold, ...c } of points.slice(1)) expect(c).toEqual(confusionAt(l, threshold!));
      expect(points.at(-1)).toMatchObject({ fn: 0, tn: 0 });
    }
    expect(curveOf(tied).map(p => p.threshold)).toEqual([undefined, 0.9, 0.5, 0.2]);
  });
  it('AUC is the share of pairs in the right order, a tie counting half', () => {
    expect(aucOf(six)).toBe(7 / 9);
    expect(aucOf(list('+0.9 +0.8 -0.2 -0.1'))).toBe(1);
    expect(aucOf(list('-0.9 +0.2'))).toBe(0);
    expect(aucOf(list('+0.5 -0.5 +0.5 -0.5'))).toBe(0.5);
    for (const l of [six, list('+0.9 -0.5 +0.5 -0.5 -0.2 +0.2 +0.1')]) expect(aucOf(l)).toBeCloseTo(byPairs(l), 12);
    expect(aucOf(list('+0.9 +0.5'))).toBeUndefined();
  });
  it('only the order matters: squeezing the probabilities changes neither area', () => {
    const squeezed = six.map(x => ({ ...x, p: x.p * x.p * 0.1 }));
    expect([aucOf(squeezed), averagePrecision(squeezed)]).toEqual([aucOf(six), averagePrecision(six)]);
  });
  it('average precision: precision where recall grows, so rare positives pull it down while AUC stays', () => {
    expect(averagePrecision(six)).toBeCloseTo((1 + 2 / 3 + 3 / 4) / 3, 12);
    expect(averagePrecision(list('-0.4'))).toBeUndefined();
    const rare = [...six, ...Array.from({ length: 9 }, () => six.filter(x => !x.y)).flat()];
    expect(aucOf(rare)).toBeCloseTo(aucOf(six)!, 12);
    expect(averagePrecision(rare)!).toBeLessThan(averagePrecision(six)! - 0.2);
  });
});

describe('the threshold a cost asks for', () => {
  const at = [0.2, 0.5, 0.75];
  it('expensive misses lower it, expensive alarms raise it, equal costs are all named', () => {
    expect(cheapest(six, at, { fp: 1, fn: 10 })).toEqual({ thresholds: [0.5], cost: 1 });
    expect(cheapest(six, [0.5, 0.65, 0.85], { fp: 10, fn: 1 })).toEqual({ thresholds: [0.85], cost: 2 });
    expect(cheapest(six, [0.65, 0.85], { fp: 1, fn: 1 })).toEqual({ thresholds: [0.65, 0.85], cost: 2 });
    expect(() => cheapest(six, [], { fp: 1, fn: 1 })).toThrow('no thresholds');
  });
});

describe('what rounding could change', () => {
  it('almost equal probabilities of different classes, and a probability on the threshold', () => {
    const near = [{ y: 1, p: 0.3 }, { y: 0, p: 0.1 + 0.2 }];
    expect(rankDoubt(near)).toMatch(/almost the same/);
    expect(rankDoubt([{ y: 1, p: 0.3 }, { y: 1, p: 0.1 + 0.2 }])).toBeUndefined();
    expect(rankDoubt([{ y: 1, p: 0.3 }, { y: 1, p: 0.3 + 2e-10 }, { y: 0, p: 0.3 + 4e-10 }])).toMatch(/almost the same/);
    expect(rankDoubt(list('+0.5 -0.5'))).toBeUndefined();
    expect(thresholdDoubt(near, 0.3)).toMatch(/0.3/);
    expect(thresholdDoubt(six, 0.5)).toBeUndefined();
  });
  it('a trained model: the curve ends where it should and nothing is in doubt', () => {
    const d = members(), l = positives(d, fitClassifier(d, renewal()), 'test');
    expect(rankDoubt(l)).toBeUndefined();
    expect(aucOf(l)).toBeCloseTo(byPairs(l), 12);
    expect(curveOf(l).at(-1)).toMatchObject({ fn: 0, tn: 0 });
  });
});

describe('one bad row and a regression\'s metrics', () => {
  const d = rooms(), fit = fitRegression(d, rent()), list = residualsOf(d, fit, 'test');
  it('the same scores as the regression explorer, the worst row, and what moving it does', () => {
    const { n, mae, rmse, r2 } = scorePart(d, fit, 'test'), was = scoreOfResiduals(list);
    expect(was).toMatchObject({ n, mae: expect.closeTo(mae, 10), rmse: expect.closeTo(rmse, 10), r2: expect.closeTo(r2, 10) });
    const worst = worstOf(list)!, off = list.map(r => Math.abs(r.truth - r.said));
    expect(Math.abs(worst.truth - worst.said)).toBe(Math.max(...off));
    const moved = withOutlier(list, 500), is = scoreOfResiduals(moved);
    expect(moved.filter((r, i) => r.truth !== list[i].truth).map(r => r.row)).toEqual([worst.row]);
    expect(is.mae - was.mae).toBeCloseTo(500 / n, 8);
    expect(is.rmse - was.rmse).toBeGreaterThan(is.mae - was.mae);
    expect(withOutlier(list, 0)).toEqual(list);
  });
  it('two rows missed by the same amount: neither is the worst', () => {
    const even = [{ row: 0, truth: 1, said: 2 }, { row: 1, truth: 3, said: 2 }];
    expect(worstOf(even)).toBeUndefined();
    expect(() => withOutlier(even, 1)).toThrow('none is the worst');
  });
});

describe('the queries and the explorers\' rules', () => {
  type Asked = MlQuery extends infer Q ? Q extends MlQuery ? Omit<Q, 'dataset'> : never : never;
  const d = members(), spec = renewal(), l = positives(d, fitClassifier(d, spec), 'test'), flats = rooms();
  const content: MlLessonContent = { datasets: [d, flats], explorers: [], exercises: [] }, on = { classification: spec, part: 'test' } as const;
  const ask = (q: Asked, dataset = d.id) => { const v = mlQueryValue({ dataset, ...q } as MlQuery, content); return v.type === 'number' ? v.value : NaN; };
  it('read what the engine computes', () => {
    const c = confusionAt(l, 0.6);
    for (const rate of RATES) expect(ask({ of: 'rate', ...on, threshold: 0.6, rate })).toBe(rateOf(c, rate));
    expect(ask({ of: 'f-beta', ...on, threshold: 0.6, beta: 2 })).toBe(fBeta(c, 2));
    expect(ask({ of: 'mistake-cost', ...on, threshold: 0.6, cost: { fp: 1, fn: 5 } })).toBe(costOf(c, { fp: 1, fn: 5 }));
    expect(ask({ of: 'auc', ...on })).toBe(aucOf(l));
    expect(ask({ of: 'average-precision', ...on })).toBe(averagePrecision(l));
    const list = residualsOf(flats, fitRegression(flats, rent()), 'test');
    expect(ask({ of: 'worst-row', regression: rent() }, flats.id)).toBe(worstOf(list)!.row + 1);
    expect(ask({ of: 'outlier-error', regression: rent(), extra: 300, metric: 'rmse' }, flats.id)).toBe(scoreOfResiduals(withOutlier(list, 300)).rmse);
  });
  it('the cheapest threshold: one of those offered, refused when several cost the same', () => {
    let one = 0, many = 0;
    for (const fp of [1, 2, 5, 10]) for (const fn of [1, 2, 5, 10]) {
      const { thresholds } = cheapest(l, THRESHOLDS, { fp, fn }), q: Asked = { of: 'cheapest-threshold', ...on, cost: { fp, fn } };
      if (thresholds.length === 1) { one++; expect(ask(q)).toBe(thresholds[0]); } else { many++; expect(() => ask(q)).toThrow('cost the same'); }
    }
    expect(one + many).toBe(16);
    expect(many).toBeGreaterThan(0);
  });
  it('refuse what has no value or is not settled', () => {
    expect(() => ask({ of: 'rate', ...on, threshold: 0.999999, rate: 'precision' })).toThrow('divides by 0');
    expect(() => ask({ of: 'rate', ...on, threshold: l[0].p, rate: 'recall' })).toThrow('almost exactly');
    expect(() => ask({ of: 'outlier-error', regression: rent(), extra: -1, metric: 'mae' }, flats.id)).toThrow('not back');
  });
  it('the explorers', () => {
    const x: MetricExplorer = { type: 'metric', id: 'x-m', title: '續約', description: '試試看。', dataset: d.id, views: ['matrix', 'roc', 'pr', 'cost', 'table'], classification: spec, threshold: 0.5, cost: { fp: 1, fn: 5 } };
    const e: ErrorExplorer = { type: 'errors', id: 'x-e', title: '房租', description: '試試看。', dataset: flats.id, views: ['errors', 'table'], regression: rent(), extra: { max: 1000, step: 100 } };
    const metric = (patch: Partial<MetricExplorer>) => mlContentProblems({ datasets: [d], explorers: [{ ...x, ...patch }], exercises: [] }), errors = (patch: Partial<ErrorExplorer>) => mlContentProblems({ datasets: [flats], explorers: [{ ...e, ...patch }], exercises: [] });
    expect(metric({})).toEqual([]);
    expect(metric({ threshold: 0.52 })).toEqual(['explorer x-m: the threshold starts at a multiple of 5% from 5% to 95%']);
    expect(metric({ cost: undefined })).toEqual(['explorer x-m: has costs exactly when it has the cost view']);
    expect(metric({ cost: { fp: 3, fn: 1 } })).toEqual(['explorer x-m: each cost is one of 1, 2, 5, 10, 20, 50']);
    expect(metric({ classification: { ...spec, model: { kind: 'knn', k: 3, metric: 'euclidean' } } })).toEqual(['explorer x-m: the metrics need logistic regression and two classes']);
    expect(errors({})).toEqual([]);
    expect(errors({ extra: { max: 1000, step: 300 } })).toEqual(['explorer x-e: the extra error goes from 0 to max in at most 200 whole steps']);
  });
});
