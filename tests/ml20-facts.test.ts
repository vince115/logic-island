import { describe, expect, it } from 'vitest';
import { ML20 } from '@/content/curriculum/content/ML20';
import { classOf, type ClassificationSpec } from '@/lib/ml/classification';
import { crossValidate, finalScore, foldsOf, heldRows, learningRows, type CvMetric, type CvModel, type FoldSpec } from '@/lib/ml/cv';
import { cutSpec, datasetOf, type CvExplorer } from '@/lib/ml/lesson';

/*
 * ML20's prose against the engine: the numbers its tables and sentences quote. The exercises' answers are recomputed by
 * mlContentProblems. Counts are exact; scores are compared at the decimals the page prints.
 */
const ml = ML20.ml!, bookings = datasetOf(ml, 'ml20-bookings'), weeks = datasetOf(ml, 'ml20-weeks');
const explorer = (id: string) => ml.explorers.find(x => x.id === id) as CvExplorer;
const [logistic, one, five, fifteen] = explorer('ml20-x-final').models.map(m => m.model), curves = explorer('ml20-x-time').models.map(m => m.model);
const rows = learningRows(bookings, logistic), cancelled = (r: number) => classOf(bookings, logistic.spec as ClassificationSpec, r), folds = (spec: FoldSpec) => foldsOf(rows, spec, cancelled);
const positives = (spec: FoldSpec) => folds(spec).map(f => f.test.filter(cancelled).length);
const score = (m: CvModel, spec: FoldSpec, metric: CvMetric = 'accuracy') => crossValidate(bookings, m, folds(spec), metric);
const said = (v: number | undefined, digits = 3) => v!.toFixed(digits), strata: FoldSpec = { kind: 'stratified', k: 5, seed: 1 };

describe('ML20 says what the engine computes', () => {
  it('the bookings and their folds', () => {
    expect([rows.length, rows.filter(cancelled).length, heldRows(bookings, logistic).length]).toEqual([96, 17, 24]);
    expect(folds({ kind: 'kfold', k: 5 }).map(f => f.test.length)).toEqual([20, 19, 19, 19, 19]);
    expect([2, 5, 10].map(k => [...new Set(folds({ kind: 'kfold', k }).flatMap(f => [f.train.length, f.test.length]))])).toEqual([[48], [76, 20, 77, 19], [86, 10, 87, 9]]);
    expect(positives({ kind: 'kfold', k: 5 })).toEqual([0, 0, 4, 2, 11]);
    expect(positives({ kind: 'kfold', k: 5, seed: 3 })).toEqual([6, 0, 5, 4, 2]);
    expect(positives(strata)).toEqual([4, 3, 3, 3, 4]);
    expect(score(logistic, { kind: 'kfold', k: 5, seed: 3 }, 'recall').mean).toBeUndefined();
  });
  it('the scores of logistic regression, and one split against five folds', () => {
    const s = score(logistic, strata), recall = score(logistic, strata, 'recall'), loo = score(logistic, { kind: 'loo' });
    expect([...s.folds.map(v => said(v)), said(s.mean), said(s.sd)]).toEqual(['0.900', '0.947', '0.947', '0.789', '0.842', '0.885', '0.062']);
    expect([said(recall.mean), said(recall.sd)]).toEqual(['0.483', '0.343']);
    expect([said(loo.mean), said(loo.sd), loo.folds.length]).toEqual(['0.896', '0.305', 96]);
    const tries = Array.from({ length: 20 }, (_, i) => score(logistic, cutSpec('stratified', 5, 1 + i))), first = tries.map(t => t.folds[0]!), means = tries.map(t => t.mean!);
    expect([Math.min(...first), Math.max(...first), Math.min(...means), Math.max(...means)].map(v => said(v))).toEqual(['0.800', '1.000', '0.875', '0.906']);
    expect([one, five, fifteen].map(m => said(score(m, strata).mean))).toEqual(['0.844', '0.854', '0.834']);
    expect(said(finalScore(bookings, logistic, 'accuracy'))).toBe('0.875');
    expect((79 / 96 * 100).toFixed(1)).toBe('82.3');
  });
  it('the weeks: a shuffle picks degree 4, the cut by time the line, unless it looks only five weeks ahead', () => {
    const past = learningRows(weeks, curves[0], 'week'), by = (spec: FoldSpec) => curves.map(m => crossValidate(weeks, m, foldsOf(past, spec), 'rmse')), means = (spec: FoldSpec) => by(spec).map(s => said(s.mean, 2));
    expect(foldsOf(past, { kind: 'time', k: 3 }).map(f => [f.train.length, f.test[0] + 1, f.test.length])).toEqual([[12, 13, 12], [24, 25, 12], [36, 37, 12]]);
    expect(means({ kind: 'kfold', k: 3, seed: 1 })).toEqual(['5.13', '3.62', '3.61', '2.78']);
    expect(means({ kind: 'time', k: 3 })).toEqual(['9.81', '10.59', '12.40', '28.94']);
    expect(by({ kind: 'time', k: 3 }).slice(0, 2).map(s => said(s.sd, 2))).toEqual(['3.15', '4.63']);
    expect(curves.map(m => said(finalScore(weeks, m, 'rmse', 'week'), 2))).toEqual(['3.65', '15.24', '25.82', '18.39']);
    const short = by({ kind: 'time', k: 8 }).map(s => s.mean!);
    expect(short.indexOf(Math.min(...short))).toBe(1);
  });
});
