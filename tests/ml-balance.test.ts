import { describe, expect, it } from 'vitest';
import { balanceDoubt, balanceProblems, classWeights, MADE_UP, rebalance, type Example } from '@/lib/ml/balance';
import { classificationProblems, classOf, fitClassifier, type ClassificationSpec } from '@/lib/ml/classification';
import { foldAucs, foldsOf, learningRows, outOfFold, resampledFirst, trainedOn } from '@/lib/ml/cv';
import { BALANCE_WAYS, balanceOf, mlContentProblems, mlQueryValue, type BalanceExplorer, type MlQuery } from '@/lib/ml/lesson';
import { aucOf } from '@/lib/ml/metrics';
import { rare, rareSpec as spec } from './support/ml-fixture';

/* ENG-ML8c: balancing two unequal classes (docs/curriculum/ML8C_IMBALANCE.md). scikit-learn's side is in python-science.test.ts. */
const line = (y: number[]): Example[] => y.map((c, row) => ({ row, x: [row * row, -row], y: c }));
const few = line([0, 1, 0, 0, 1, 0, 0, 1, 0, 0]), of = (list: Example[], y: number) => list.filter(t => t.y === y);

describe('balancing the training rows', () => {
  it('weights: n / (2 × the rows of the class), so both classes weigh the same', () => {
    const w = classWeights(few);
    expect(w).toEqual([10 / 14, 10 / 6]);
    expect(w[0] * 7).toBeCloseTo(w[1] * 3, 12);
    expect(rebalance(few, { kind: 'weight' })).toEqual(few);
  });
  it('oversampling keeps every row and draws the smaller class again', () => {
    const more = rebalance(few, { kind: 'over', seed: 4 });
    expect(more.slice(0, 10)).toEqual(few);
    expect([of(more, 0).length, of(more, 1).length]).toEqual([7, 7]);
    for (const t of more.slice(10)) expect(few).toContainEqual(t);
    expect(rebalance(few, { kind: 'over', seed: 4 })).toEqual(more);
    expect(new Set([1, 2, 3, 4, 5].map(seed => JSON.stringify(rebalance(few, { kind: 'over', seed })))).size).toBeGreaterThan(1);
  });
  it('undersampling keeps the smaller class whole, and leaves rows of the larger out, none twice', () => {
    const less = rebalance(few, { kind: 'under', seed: 4 });
    expect(of(less, 1)).toEqual(of(few, 1));
    expect(new Set(of(less, 0).map(t => t.row)).size).toBe(3);
    for (const t of less) expect(few).toContainEqual(t);
  });
  it('SMOTE puts new points between a row and one of its nearest of the same class', () => {
    const more = rebalance(few, { kind: 'smote', k: 1, seed: 4 }), made = more.slice(10);
    expect(made).toHaveLength(4);
    for (const t of made) {
      expect([t.row, t.y]).toEqual([MADE_UP, 1]);
      const [a, b] = t.from!.map(r => few[r].x), s = (t.x[0] - a[0]) / (b[0] - a[0]);
      expect(s).toBeGreaterThanOrEqual(0); expect(s).toBeLessThan(1);
      expect(t.x[1]).toBeCloseTo(a[1] + s * (b[1] - a[1]), 9);
      // Rows 1, 4 and 7 stand at 1, 16 and 49: the nearest of 1 is 4, of 4 is 1, of 7 is 4.
      expect(t.from![1]).toBe({ 1: 4, 4: 1, 7: 4 }[t.from![0]]);
    }
  });
  it('the smaller class may be the first; equal classes are left alone', () => {
    const flipped = few.map(t => ({ ...t, y: 1 - t.y }));
    for (const how of [{ kind: 'over', seed: 1 }, { kind: 'smote', k: 2, seed: 1 }] as const) expect([0, 1].map(y => of(rebalance(flipped, how), y).length)).toEqual([7, 7]);
    const even = line([0, 1, 0, 1]);
    for (const how of [{ kind: 'over', seed: 1 }, { kind: 'under', seed: 1 }, { kind: 'smote', k: 1, seed: 1 }] as const) expect(rebalance(even, how)).toEqual(even);
  });
  it('says what cannot be done', () => {
    expect(balanceProblems(few, { kind: 'smote', k: 3, seed: 1 }).join()).toMatch(/more than 3 rows of the smaller class \(3\)/);
    expect(balanceProblems(few, { kind: 'over', seed: -1 }).join()).toMatch(/seed/);
    expect(balanceProblems(line([0, 0]), { kind: 'over', seed: 1 }).join()).toMatch(/both classes/);
    expect(balanceProblems(line([0, 1, 2]), { kind: 'over', seed: 1 }).join()).toMatch(/two classes/);
    expect(() => rebalance(few, { kind: 'smote', k: 3, seed: 1 })).toThrow(/more than 3/);
    expect(balanceDoubt(few, { kind: 'smote', k: 1, seed: 1 })).toBeUndefined();
    const close: Example[] = [[0], [1], [-1 - 1e-12], [9]].map((x, row) => ({ row, x, y: row < 3 ? 1 : 0 }));
    expect(balanceDoubt([...close, { row: 4, x: [8], y: 0 }, { row: 5, x: [7], y: 0 }, { row: 6, x: [6], y: 0 }], { kind: 'smote', k: 1, seed: 1 })).toMatch(/row 1 has two neighbours almost as near/);
    expect(classificationProblems(rare(), spec({ model: { kind: 'knn', k: 3, metric: 'euclidean' }, balance: { kind: 'weight' } })).join()).toMatch(/for logistic regression/);
  });
});

const d = rare(), rows = learningRows(d, { type: 'classification', spec: spec() }), classAt = (r: number) => classOf(d, spec(), r), folds = foldsOf(rows, { kind: 'stratified', k: 5, seed: 1 }, classAt);
const recall = (list: { y: number; p: number }[]) => list.filter(s => s.y === 1 && s.p >= 0.5).length / list.filter(s => s.y === 1).length;
const nearest = (balance: ClassificationSpec['balance']) => spec({ model: { kind: 'knn', k: 1, metric: 'euclidean' }, balance });

describe('models on balanced rows', () => {
  it('scaling is learned before the rows are balanced, and the classes come out even', () => {
    const plain = fitClassifier(d, spec(), rows);
    for (const way of BALANCE_WAYS) {
      const clf = fitClassifier(d, spec({ balance: balanceOf(way, 3, 2) }), rows), n = [0, 1].map(y => clf.train.filter(t => t.y === y).length);
      expect([clf.center, clf.spread]).toEqual([plain.center, plain.spread]);
      if (way !== 'none' && way !== 'weight') expect(n[0]).toBe(n[1]); else expect(clf.train).toEqual(plain.train);
    }
  });
  it('balancing finds more of the rare class; the order of the rows hardly changes', () => {
    const at = (way: typeof BALANCE_WAYS[number]) => outOfFold(d, spec({ balance: balanceOf(way, 3, 2) }), folds), none = at('none');
    expect(none.map(s => s.row)).toEqual(rows);
    for (const way of ['weight', 'over', 'smote'] as const) { expect(recall(at(way)), way).toBeGreaterThan(recall(none) + 0.1); expect(Math.abs(aucOf(at(way))! - aucOf(none)!), way).toBeLessThan(0.05); }
  });
  it('a fold\'s model never sees its rows; resampling first lets it, and the score is too good', () => {
    const inside = outOfFold(d, nearest({ kind: 'over', seed: 1 }), folds), early = resampledFirst(d, nearest({ kind: 'over', seed: 1 }), rows, 5, 1);
    for (const f of folds) for (const t of fitClassifier(d, nearest({ kind: 'smote', k: 3, seed: 1 }), f.train).train) for (const r of t.from ?? [t.row]) expect(f.test).not.toContain(r);
    expect(early.scored).toHaveLength(trainedOn(d, nearest({ kind: 'over', seed: 1 }), rows).length);
    expect(early.seen).toBeGreaterThan(0);
    expect(recall(early.scored)).toBeGreaterThan(recall(inside) + 0.3);
    expect(resampledFirst(d, nearest({ kind: 'under', seed: 1 }), rows, 5, 1).seen).toBe(0);
    expect(() => resampledFirst(d, spec(), rows, 5, 1)).toThrow(/only resampling/);
  });
  it('counts the scored rows that came from a training row: a made-up point does when either of its parents is there', () => {
    // Few points are made up here, so a parent is often on the scored side only.
    const small = rows.filter(r => classOf(d, spec(), r)), some = [...small, ...rows.filter(r => !classOf(d, spec(), r)).slice(0, small.length + 4)].sort((a, b) => a - b), both = { either: 0, each: 0 };
    for (let seed = 1; seed <= 20; seed++) {
      const how = nearest({ kind: 'smote', k: 3, seed }), list = trainedOn(d, how, some), parents = (t: Example) => t.from ?? [t.row];
      let seen = 0;
      for (const f of foldsOf(list.map((_, i) => i), { kind: 'stratified', k: 5, seed }, i => list[i].y)) for (const i of f.test) {
        const there = parents(list[i]).map(r => list.some((t, j) => !f.test.includes(j) && parents(t).includes(r)));
        if (there.some(Boolean)) seen++;
        both.either += Number(there.some(Boolean)); both.each += Number(there.every(Boolean));
      }
      expect(resampledFirst(d, how, some, 5, seed).seen, `seed ${seed}`).toBe(seen);
    }
    expect(both.either).toBeGreaterThan(both.each);
  });
  it('ranks each fold by itself: two models\' scores are not mixed', () => {
    const folds = [{ train: [2, 3], test: [0, 1] }, { train: [0, 1], test: [2, 3] }], scored = [[0, 0.1], [1, 0.2], [0, 0.8], [1, 0.9]].map(([y, p], row) => ({ row, y, p }));
    expect(foldAucs(folds, scored).folds).toEqual([1, 1]);
    expect(aucOf(scored)).toBe(0.75);
  });
});

describe('what a lesson can ask', () => {
  const ask = (q: object) => { const v = mlQueryValue({ dataset: d.id, ...q } as MlQuery, { datasets: [d] }); return v.type === 'number' ? v.value : v; };
  const n = [0, 1].map(y => rows.filter(r => classAt(r) === y).length), oof = { classification: spec({ balance: { kind: 'weight' } }), k: 5, seed: 1 };
  it('rows, weights, counts, rates, the AUC, leaks and the test part', () => {
    expect(ask({ of: 'balanced-rows', classification: spec({ balance: { kind: 'over', seed: 1 } }), value: '臨時取消' })).toBe(n[0]);
    expect(ask({ of: 'balanced-rows', classification: spec({ balance: { kind: 'under', seed: 1 } }), value: '照常' })).toBe(n[1]);
    expect(ask({ of: 'mistake-weight', classification: oof.classification, value: '臨時取消' })).toBeCloseTo(rows.length / (2 * n[1]), 12);
    const [tp, fn] = ['tp', 'fn'].map(cell => ask({ of: 'oof-count', oof, threshold: 0.5, cell }) as number);
    expect(tp + fn).toBe(n[1]);
    expect(ask({ of: 'oof-rate', oof, threshold: 0.5, rate: 'recall' })).toBeCloseTo(tp / n[1], 12);
    expect(ask({ of: 'oof-auc', oof })).toBeGreaterThan(0.5);
    const first = { classification: nearest({ kind: 'over', seed: 1 }), k: 5, seed: 1, first: true };
    expect(ask({ of: 'leaked-rows', oof: first, only: 'scored' })).toBe(2 * n[0]);
    expect(ask({ of: 'leaked-rows', oof: first, only: 'seen' })).toBe(resampledFirst(d, first.classification, rows, 5, 1).seen);
    expect(ask({ of: 'held-rate', classification: oof.classification, threshold: 0.5, rate: 'recall' })).toBeGreaterThan(0);
  });
  it('refuses what has no answer', () => {
    expect(() => ask({ of: 'mistake-weight', classification: spec(), value: '照常' })).toThrow(/no class weights/);
    expect(() => ask({ of: 'oof-count', oof: { classification: spec(), k: 5, seed: 1, first: true }, threshold: 0.5, cell: 'tp' })).toThrow(/only resampling/);
    expect(() => ask({ of: 'oof-rate', oof: { ...oof, k: 60 }, threshold: 0.5, rate: 'recall' })).toThrow(/k is 2/);
    expect(() => ask({ of: 'balanced-rows', classification: spec(), value: '不存在' })).toThrow(/no class/);
  });
  it('checks the explorer', () => {
    const x: BalanceExplorer = { type: 'balance', id: 'x', title: '取消', description: '試試看。', dataset: d.id, views: ['points', 'compare', 'leak', 'table'], models: [{ label: '邏輯迴歸', classification: spec() }, { label: '1-NN', classification: nearest(undefined) }], ways: [...BALANCE_WAYS], k: 5, neighbors: 3, seed: 1, threshold: 0.5 };
    const wrong = (patch: Partial<BalanceExplorer>) => mlContentProblems({ datasets: [d], explorers: [{ ...x, ...patch }], exercises: [] }).join('\n');
    expect(wrong({})).not.toMatch(/explorer x|: x/);
    const clean = wrong({});
    for (const [patch, why] of [[{ ways: ['none', 'none'] }, /distinct ways/], [{ ways: ['none', 'weight'] }, /leak needs a way that resamples/], [{ k: 7 }, /k is one of/], [{ threshold: 0.52 }, /multiple of 5%/], [{ neighbors: 40 }, /SMOTE/], [{ models: [{ label: 'a', classification: spec({ balance: { kind: 'weight' } }) }] }, /no balance of their own/], [{ ways: ['weight', 'over'] }, /cannot come first/]] as [Partial<BalanceExplorer>, RegExp][]) {
      expect(clean).not.toMatch(why);
      expect(wrong(patch)).toMatch(why);
    }
  });
});
