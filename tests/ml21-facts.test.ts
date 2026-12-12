import { describe, expect, it } from 'vitest';
import { ML21 } from '@/content/curriculum/content/ML21';
import { classWeights } from '@/lib/ml/balance';
import { classOf, confusionAt, type ClassificationSpec } from '@/lib/ml/classification';
import { cvParts, foldAucs, foldsOf, outOfFold, resampledFirst, trainedOn } from '@/lib/ml/cv';
import { balanceOf, datasetOf, type BalanceExplorer, type BalanceWay } from '@/lib/ml/lesson';
import { rateOf, type Rate } from '@/lib/ml/metrics';

/* ML21's prose against the engine: the numbers its tables and sentences quote. The exercises' answers are recomputed by mlContentProblems. */
const ml = ML21.ml!, d = datasetOf(ml, 'ml21-meters'), x = ml.explorers.find(e => e.id === 'ml21-x-compare') as BalanceExplorer, [logistic, five, one] = x.models.map(m => m.classification);
const { learning: rows, held } = cvParts(d, { type: 'classification', spec: logistic }), leaks = (r: number) => classOf(d, logistic, r), folds = foldsOf(rows, { kind: 'stratified', k: 5, seed: 1 }, leaks);
const way = (w: BalanceWay, spec: ClassificationSpec = logistic) => ({ ...spec, balance: balanceOf(w, 3, 1) }), inside = (w: BalanceWay, spec?: ClassificationSpec) => outOfFold(d, way(w, spec), folds);
const rates = (list: { y: number; p: number }[], names: Rate[], threshold = 0.5) => names.map(r => rateOf(confusionAt(list, threshold), r)!.toFixed(3));

describe('ML21 says what the engine computes', () => {
  it('140 learning rows with 14 leaks, 60 test rows with 6; the lazy answer and the plain model', () => {
    expect([rows.length, rows.filter(leaks).length, held.length, held.filter(leaks).length]).toEqual([140, 14, 60, 6]);
    expect(rates(inside('none'), ['accuracy', 'recall'], 2)).toEqual(['0.900', '0.000']);
    expect(confusionAt(inside('none'), 0.5)).toEqual({ tp: 5, fp: 3, fn: 9, tn: 123 });
    expect(rates(inside('none'), ['accuracy', 'recall'])).toEqual(['0.914', '0.357']);
  });
  it('the weights and the rows after resampling', () => {
    expect(classWeights(trainedOn(d, way('weight'), rows)).map(w => w.toFixed(3))).toEqual(['0.556', '5.000']);
    const sizes = (w: BalanceWay) => { const t = trainedOn(d, way(w), rows); return [0, 1].map(y => t.filter(r => r.y === y).length); };
    expect([sizes('over'), sizes('under'), sizes('smote')]).toEqual([[126, 126], [14, 14], [126, 126]]);
    expect(trainedOn(d, way('smote'), rows).filter(t => t.from)).toHaveLength(112);
  });
  it('the ways at 50%, the threshold at 10%, the mean probabilities', () => {
    const line = (w: BalanceWay) => { const s = inside(w), c = confusionAt(s, 0.5); return [c.tp, c.fp, ...rates(s, ['precision', 'recall']), foldAucs(folds, s).mean!.toFixed(3)]; };
    expect((['none', 'weight', 'over', 'under', 'smote'] as const).map(line)).toEqual([[5, 3, '0.625', '0.357', '0.950'], [12, 18, '0.400', '0.857', '0.950'], [12, 18, '0.400', '0.857', '0.950'], [11, 20, '0.355', '0.786', '0.955'], [11, 18, '0.379', '0.786', '0.950']]);
    expect(confusionAt(inside('none'), 0.1)).toMatchObject({ tp: 13, fp: 19 });
    expect((['none', 'weight'] as const).map(w => (inside(w).reduce((a, s) => a + s.p, 0) / 140).toFixed(3))).toEqual(['0.105', '0.257']);
    expect((['none', 'over'] as const).map(w => confusionAt(inside(w, five), 0.5).tp)).toEqual([3, 11]);
    expect(confusionAt(inside('over', one), 0.5)).toEqual(confusionAt(inside('none', one), 0.5));
  });
  it('resampling first, inside the folds, and the test part', () => {
    const early = resampledFirst(d, way('over', one), rows, 5, 1), test = (spec: ClassificationSpec) => outOfFold(d, spec, [{ train: rows, test: held }]);
    expect([early.scored.length, early.seen]).toEqual([252, 126]);
    expect([early.scored, inside('over', one), test(way('over', one))].map(s => rates(s, ['recall', 'precision']))).toEqual([['1.000', '0.926'], ['0.500', '0.467'], ['0.500', '0.600']]);
    expect(confusionAt(test(way('weight')), 0.5)).toMatchObject({ tp: 5, fp: 3, fn: 1 });
  });
});
