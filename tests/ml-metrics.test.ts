import { describe, expect, it } from 'vitest';
import { confusionAt, fitClassifier, positives } from '@/lib/ml/classification';
import { aucOf, averagePrecision, cheapest, costOf, curveOf, fBeta, RATES, rankDoubt, rateOf, thresholdDoubt, type Scored } from '@/lib/ml/metrics';
import { members, renewal } from './support/ml-fixture';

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
