import { describe, expect, it } from 'vitest';
import { classesOf, classOf } from '@/lib/ml/classification';
import { crossValidate, cvDoubt, cvProblems, finalScore, foldsOf, heldRows, learningRows, scoreFold, summary, type CvModel, type FoldSpec } from '@/lib/ml/cv';
import { classificationSplit } from '@/lib/ml/classification';
import type { MlDataset } from '@/lib/ml/data';
import { mlQueryValue, type MlQuery } from '@/lib/ml/lesson';
import { members, renewal, rent, rooms } from './support/ml-fixture';

/* ENG-ML8b (docs/curriculum/ML8B_CROSS_VALIDATION.md). */
const ten = Array.from({ length: 10 }, (_, i) => i), tests = (spec: FoldSpec, rows = ten, classAt?: (r: number) => number) => foldsOf(rows, spec, classAt).map(f => f.test);

describe('the cuts', () => {
  it('k-fold: every row is scored once, the first n mod k folds have one more, no row trains the model that scores it', () => {
    expect(tests({ kind: 'kfold', k: 3 })).toEqual([[0, 1, 2, 3], [4, 5, 6], [7, 8, 9]]);
    for (const spec of [{ kind: 'kfold', k: 4, seed: 7 }, { kind: 'stratified', k: 3, seed: 7 }, { kind: 'loo' }] as FoldSpec[]) {
      const folds = foldsOf(ten, spec, r => r % 3 ? 0 : 1);
      expect(folds.flatMap(f => f.test).sort((a, b) => a - b), spec.kind).toEqual(ten);
      for (const f of folds) { expect(f.test.some(r => f.train.includes(r))).toBe(false); expect(f.train.length + f.test.length).toBe(10); }
    }
    expect(tests({ kind: 'kfold', k: 5, seed: 1 })).toEqual(tests({ kind: 'kfold', k: 5, seed: 1 }));
    expect(tests({ kind: 'kfold', k: 5, seed: 1 })).not.toEqual(tests({ kind: 'kfold', k: 5, seed: 2 }));
  });
  it('stratified: each class is spread evenly, where plain consecutive folds leave some without it', () => {
    const rows = Array.from({ length: 20 }, (_, i) => i), rare = (r: number) => r < 4 ? 1 : 0, count = (list: number[][]) => list.map(t => t.filter(r => rare(r)).length);
    expect(count(tests({ kind: 'kfold', k: 4 }, rows, rare))).toEqual([4, 0, 0, 0]);
    for (const seed of [undefined, 1, 2, 3]) expect(count(tests({ kind: 'stratified', k: 4, seed }, rows, rare))).toEqual([1, 1, 1, 1]);
    expect(() => foldsOf(rows, { kind: 'stratified', k: 5 }, rare)).toThrow(/every class needs at least 5 rows/);
  });
  it('time: the model never sees a row from the block it is scored on or after it', () => {
    const folds = foldsOf(ten, { kind: 'time', k: 3 });
    expect(folds).toEqual([{ train: [0, 1, 2, 3], test: [4, 5] }, { train: [0, 1, 2, 3, 4, 5], test: [6, 7] }, { train: [0, 1, 2, 3, 4, 5, 6, 7], test: [8, 9] }]);
    for (const f of folds) expect(Math.max(...f.train)).toBeLessThan(Math.min(...f.test));
  });
  it('refuses cuts that cannot be made', () => {
    for (const k of [1, 2.5, 21]) expect(() => foldsOf(ten, { kind: 'kfold', k }), String(k)).toThrow(/k is 2…20/);
    expect(() => foldsOf(ten, { kind: 'kfold', k: 11 })).toThrow(/at least 11 rows/);
    expect(() => foldsOf(ten, { kind: 'time', k: 5 })).toThrow(/at least 12 rows/);
    expect(() => foldsOf(ten, { kind: 'kfold', k: 2, seed: -1 })).toThrow(/seed/);
  });
});

describe('the scores', () => {
  const clf: CvModel = { type: 'classification', spec: renewal() }, reg: CvModel = { type: 'regression', spec: rent() }, d = members();
  it('never uses the test part, and averages the folds', () => {
    const rows = learningRows(d, clf), held = classificationSplit(d, clf.spec as ReturnType<typeof renewal>).test;
    expect(rows.some(r => held.includes(r))).toBe(false);
    expect(rows.length + held.length).toBe(80);
    const folds = foldsOf(rows, { kind: 'stratified', k: 5, seed: 1 }, r => classOf(d, renewal(), r)), s = crossValidate(d, clf, folds, 'accuracy');
    expect(s.folds).toHaveLength(5);
    expect(s.mean).toBeCloseTo(s.folds.reduce<number>((a, v) => a + v!, 0) / 5, 12);
    expect(summary([0.5, 0.7, 0.9])).toMatchObject({ mean: expect.closeTo(0.7, 12), sd: expect.closeTo(0.163299, 6) });
  });
  it('a fold that cannot have the score has none, and then there is no mean', () => {
    const rows = learningRows(d, clf), none = rows.filter(r => classOf(d, renewal(), r) === 0).slice(0, 4), fold = { train: rows.filter(r => !none.includes(r)), test: none };
    expect(scoreFold(d, clf, fold, 'recall')).toBeUndefined();
    expect(scoreFold(d, clf, fold, 'accuracy')).toBeDefined();
    expect(summary([0.5, undefined]).mean).toBeUndefined();
    expect(() => scoreFold(d, clf, fold, 'rmse')).toThrow(/not a score of a classification model/);
  });
  it('says what is wrong before anything is trained', () => {
    expect(cvProblems(d, clf, { kind: 'stratified', k: 5, seed: 1 })).toEqual([]);
    expect(cvProblems(rooms(), reg, { kind: 'kfold', k: 5, seed: 1 })).toEqual([]);
    expect(cvProblems(rooms(), reg, { kind: 'stratified', k: 5 }).join()).toMatch(/needs classes/);
    expect(cvProblems(d, { type: 'classification', spec: renewal({ model: { kind: 'knn', k: 50, metric: 'euclidean' } }) }, { kind: 'kfold', k: 2 }).join()).toMatch(/fewer than k rows/);
  });
  it('with time, the test part is the last rows, and the rows must be in order', () => {
    const daily: MlDataset = { id: 'daily', title: '每日', note: '示意；', columns: [{ id: 'day', label: '天', type: 'number' }, { id: 'sold', label: '售出', type: 'number' }], recipe: { seed: 5, count: 40, columns: { day: { kind: 'row' }, sold: { kind: 'polynomial', of: 'day', coefficients: [20, 1], noise: 3 } } } };
    const line: CvModel = { type: 'regression', spec: { features: ['day'], target: 'sold', split: { test: 0.25, seed: 1 }, scale: 'none', model: { kind: 'ols' } } };
    expect(heldRows(daily, line, 'day')).toEqual(Array.from({ length: 10 }, (_, i) => 30 + i));
    expect(learningRows(daily, line, 'day')).toEqual(Array.from({ length: 30 }, (_, i) => i));
    expect(cvProblems(daily, line, { kind: 'time', k: 4 }, 'day')).toEqual([]);
    expect(cvProblems(daily, line, { kind: 'time', k: 4 }).join()).toMatch(/needs the column/);
    expect(cvProblems(daily, line, { kind: 'time', k: 4 }, 'sold').join()).toMatch(/in order of sold/);
    expect(finalScore(daily, line, 'rmse', 'day')).toBeCloseTo(scoreFold(daily, line, { train: learningRows(daily, line, 'day'), test: heldRows(daily, line, 'day') }, 'rmse')!, 12);
  });
  it('names a row that rounding could put in either class', () => {
    const even: MlDataset = { id: 'even', title: '對稱', note: '示意；', columns: [{ id: 'x', label: '值', type: 'number' }, { id: 'c', label: '類別', type: 'category', values: ['甲', '乙'] }], rows: [[-2, '甲'], [-1, '甲'], [1, '乙'], [2, '乙'], [0, '甲']] };
    const m: CvModel = { type: 'classification', spec: { features: ['x'], target: 'c', split: { test: 0.2, seed: 1 }, scale: 'none', model: { kind: 'logistic', c: 1 } } };
    expect(cvDoubt(even, m, [{ train: [0, 1, 2, 3], test: [4] }])).toMatch(/row 5/);
    expect(cvDoubt(even, m, [{ train: [0, 1, 2, 3], test: [0, 3] }])).toBeUndefined();
  });
});

describe('the queries', () => {
  const d = members(), c = { datasets: [d] }, model: CvModel = { type: 'classification', spec: renewal() }, knn: CvModel = { type: 'classification', spec: renewal({ model: { kind: 'knn', k: 5, metric: 'euclidean' } }) };
  const folds: FoldSpec = { kind: 'stratified', k: 5, seed: 1 }, cv = { model, folds }, list = foldsOf(learningRows(d, model), folds, r => classOf(d, renewal(), r)), ask = (q: object) => mlQueryValue({ dataset: d.id, ...q } as MlQuery, c);
  it('give what the engine computes', () => {
    const s = crossValidate(d, model, list, 'accuracy'), other = crossValidate(d, knn, list, 'accuracy'), yes = classesOf(d, renewal())[1];
    expect(ask({ of: 'fold-rows', cv, fold: 2, part: 'train' })).toEqual({ type: 'number', value: list[1].train.length });
    expect(ask({ of: 'fold-rows', cv, fold: 2, part: 'test', value: yes })).toEqual({ type: 'number', value: list[1].test.filter(r => classOf(d, renewal(), r) === 1).length });
    expect(ask({ of: 'cv-fold', cv, metric: 'accuracy', fold: 3 })).toEqual({ type: 'number', value: s.folds[2] });
    expect(ask({ of: 'cv-mean', cv, metric: 'accuracy' })).toEqual({ type: 'number', value: s.mean });
    expect(ask({ of: 'cv-sd', cv, metric: 'accuracy' })).toEqual({ type: 'number', value: s.sd });
    expect(ask({ of: 'cv-test', cv, metric: 'accuracy' })).toEqual({ type: 'number', value: finalScore(d, model, 'accuracy') });
    expect(ask({ of: 'cv-wins', cv, other: knn, metric: 'accuracy' })).toEqual({ type: 'number', value: s.folds.filter((v, i) => v! > other.folds[i]!).length });
  });
  it('refuse a fold, a class or a score that is not there', () => {
    expect(() => ask({ of: 'cv-fold', cv, metric: 'accuracy', fold: 6 })).toThrow(/folds are 1…5/);
    expect(() => ask({ of: 'fold-rows', cv, fold: 1, part: 'test', value: '沒有這一類' })).toThrow(/no class/);
    expect(() => ask({ of: 'cv-mean', cv, metric: 'rmse' })).toThrow(/not a score/);
    expect(() => ask({ of: 'cv-mean', cv: { model, folds: { kind: 'time', k: 3 } }, metric: 'accuracy' })).toThrow(/needs the column/);
  });
});
