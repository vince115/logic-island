import { describe, expect, it } from 'vitest';
import { classOf } from '@/lib/ml/classification';
import { crossValidate, finalScore, foldsOf, scoreFold, type CvModel } from '@/lib/ml/cv';
import { rowsOf, type MlDataset } from '@/lib/ml/data';
import { bestOf, bestSoFar, drawProblems, fitsOf, gridOf, modelWith, nested, nestedDoubt, nestedFits, randomOf, search, searchRows, tuneDoubt, tuneProblems, withSetting, type Space, type Trial } from '@/lib/ml/tune';
import { mlContentProblems, mlQueryValue, TUNE_VIEWS, tuneFolds, type MlQuery, type TuneExplorer } from '@/lib/ml/lesson';
import { bend, curve, members, renewal } from './support/ml-fixture';

/* ENG-ML8d (docs/curriculum/ML8D_TUNING.md). scikit-learn's side is in python-science.test.ts. */
const knn = (): Space => ({ model: { type: 'classification', spec: renewal({ model: { kind: 'knn', k: 1, metric: 'euclidean' } }) }, axes: [{ setting: 'k', values: [1, 5, 15], range: { lo: 1, hi: 30, scale: 'linear' } }, { setting: 'distance', values: ['euclidean', 'manhattan'] }] });
const poly = (): Space => ({ model: { type: 'regression', spec: bend({ scale: 'standard', model: { kind: 'ridge', alpha: 1 } }) }, axes: [{ setting: 'degree', values: [1, 3, 8], range: { lo: 1, hi: 10, scale: 'linear' } }, { setting: 'alpha', values: [0.01, 1, 100], range: { lo: 0.001, hi: 1000, scale: 'log' } }] });
const c = curve(), m = members(), space = searchRows(c, poly()), people = searchRows(m, knn()), folds = foldsOf(space, { kind: 'kfold', k: 5, seed: 2 }), votes = foldsOf(people, { kind: 'stratified', k: 4, seed: 2 }, r => classOf(m, renewal(), r));
const trial = (values: number[], mean?: number): Trial => ({ values, scores: { folds: [mean], mean } });

describe('the candidates', () => {
  it('a grid pairs every value with every other, the last axis fastest', () => {
    expect(gridOf(knn())).toEqual([[1, 'euclidean'], [1, 'manhattan'], [5, 'euclidean'], [5, 'manhattan'], [15, 'euclidean'], [15, 'manhattan']]);
  });
  it('random draws stay in their range, whole where they count; the same seed draws the same', () => {
    const draws = randomOf(poly(), 60, 3);
    expect(randomOf(poly(), 60, 3)).toEqual(draws);
    expect(randomOf(poly(), 60, 4)).not.toEqual(draws);
    for (const [degree, alpha] of draws as [number, number][]) { expect(Number.isInteger(degree) && degree >= 1 && degree <= 10).toBe(true); expect(alpha >= 0.001 && alpha <= 1000).toBe(true); }
    expect(new Set(draws.map(d => d[0])).size).toBe(10);
    for (const [, distance] of randomOf(knn(), 20, 1)) expect(['euclidean', 'manhattan']).toContain(distance);
  });
  it('a log scale gives each power of ten its share; an even scale hardly sees the small ones', () => {
    const alphas = (scale: 'log' | 'linear') => Array.from({ length: 20 }, (_, seed) => randomOf({ ...poly(), axes: [{ setting: 'alpha', values: [1], range: { lo: 0.001, hi: 1000, scale } }] }, 60, seed)).flat(2) as number[];
    const small = (list: number[]) => list.filter(a => a < 1).length / list.length;
    expect(small(alphas('log'))).toBeGreaterThan(0.45); expect(small(alphas('log'))).toBeLessThan(0.55);
    expect(small(alphas('linear'))).toBeLessThan(0.01);
    const decades = [0.001, 0.01, 0.1, 1, 10, 100].map(lo => alphas('log').filter(a => a >= lo && a < 10 * lo).length / 1200);
    for (const share of decades) expect(Math.abs(share - 1 / 6)).toBeLessThan(0.05);
  });
  it('changes one setting, and refuses one the model does not have', () => {
    expect(modelWith(poly(), [4, 10])).toMatchObject({ type: 'regression', spec: { degree: 4, model: { kind: 'ridge', alpha: 10 } } });
    const svm: CvModel = { type: 'classification', spec: renewal({ model: { kind: 'svm', c: 1, kernel: { type: 'rbf', gamma: 1 } } }) };
    expect(withSetting(withSetting(svm, 'c', 10)!, 'gamma', 0.5)).toMatchObject({ spec: { model: { c: 10, kernel: { gamma: 0.5 } } } });
    expect([withSetting(svm, 'k', 3), withSetting(knn().model, 'c', 1), withSetting(poly().model, 'k', 3), withSetting({ type: 'regression', spec: bend() }, 'alpha', 1)]).toEqual([undefined, undefined, undefined, undefined]);
    expect(() => modelWith({ model: knn().model, axes: [{ setting: 'alpha', values: [1] }] }, [1])).toThrow(/no setting alpha/);
  });
});

describe('the search', () => {
  it('scores every candidate as cross-validating it alone does, on the same folds', () => {
    const trials = search(c, poly(), gridOf(poly()), folds, 'rmse');
    for (const t of trials) expect(t.scores).toEqual(crossValidate(c, modelWith(poly(), t.values), folds, 'rmse'));
  });
  it('the best: the lowest error, the highest accuracy, the first of equals, never one without a score', () => {
    const list = [trial([1], 0.8), trial([2], undefined), trial([3], 0.9), trial([4], 0.9)];
    expect([bestOf(list, 'accuracy'), bestOf(list, 'rmse'), bestOf([trial([1])], 'accuracy')]).toEqual([2, 0, undefined]);
    expect(bestSoFar(list, 'accuracy')).toEqual([0.8, 0.8, 0.9, 0.9]);
    expect(bestSoFar([trial([1]), trial([2], 5), trial([3], 3), trial([4], 4)], 'rmse')).toEqual([undefined, 5, 3, 3]);
  });
  it('counts the models it trains', () => { expect([fitsOf(9, 5), nestedFits(9, 5, 3)]).toEqual([46, 140]); });
  it('more neighbours than rows: no score, so it cannot win, and a lesson may not offer it', () => {
    const s: Space = { ...knn(), axes: [{ setting: 'k', values: [1, 50] }] }, trials = search(m, s, gridOf(s), votes, 'accuracy');
    expect(trials[1].scores.mean).toBeUndefined();
    expect(bestOf(trials, 'accuracy')).toBe(0);
    expect(tuneProblems(m, s, gridOf(s), { kind: 'stratified', k: 4, seed: 2 }).join()).toMatch(/50: .*fewer than k rows/);
  });
  it('never touches the test part', () => {
    const changed: MlDataset = { ...c, recipe: undefined, rows: rowsOf(c).map((r, i) => space.includes(i) ? [...r] : r.map(v => typeof v === 'number' ? v + 1000 : v)) };
    expect(search(changed, poly(), gridOf(poly()), folds, 'rmse')).toEqual(search(c, poly(), gridOf(poly()), folds, 'rmse'));
    expect(finalScore(changed, poly().model, 'rmse')).not.toBe(finalScore(c, poly().model, 'rmse'));
  });
});

describe('nested cross-validation', () => {
  const inner = { kind: 'kfold' as const, k: 3, seed: 5 };
  it('each outer fold: the search of its training rows alone, then one score on the rest', () => {
    const found = nested(c, poly(), gridOf(poly()), folds, inner, 'rmse');
    found.picks.forEach((p, i) => {
      const trials = search(c, poly(), gridOf(poly()), foldsOf(folds[i].train, inner), 'rmse'), b = trials[bestOf(trials, 'rmse')!];
      expect(p).toEqual({ values: b.values, inner: b.scores.mean, score: scoreFold(c, modelWith(poly(), b.values), folds[i], 'rmse') });
    });
  });
  it('what an outer fold is scored on has no say in its pick', () => {
    const at = folds[0].test, changed: MlDataset = { ...c, recipe: undefined, rows: rowsOf(c).map((r, i) => at.includes(i) ? r.map(v => typeof v === 'number' ? -5 * v : v) : [...r]) };
    const before = nested(c, poly(), gridOf(poly()), [folds[0]], inner, 'rmse').picks[0], after = nested(changed, poly(), gridOf(poly()), [folds[0]], inner, 'rmse').picks[0];
    expect([after.values, after.inner]).toEqual([before.values, before.inner]);
    expect(after.score).not.toBe(before.score);
  });
  it('no candidate an inner fold can train: an error, not a score', () => {
    const s: Space = { ...knn(), axes: [{ setting: 'k', values: [people.length - 2] }] };
    expect(() => nested(m, s, gridOf(s), votes, { kind: 'stratified', k: 3, seed: 1 }, 'accuracy')).toThrow(/no candidate has a score/);
  });
  it('on classes that follow nothing, the best of many looks better than chance and the nested score does not', () => {
    const noise = (seed: number): MlDataset => ({ id: 'noise', title: '', note: '', columns: [{ id: 'a', label: 'a', type: 'number', decimals: 3 }, { id: 'b', label: 'b', type: 'number', decimals: 3 }, { id: 'y', label: 'y', type: 'category', values: ['否', '是'] }],
      recipe: { seed, count: 60, columns: { a: { kind: 'uniform', min: 0, max: 10 }, b: { kind: 'uniform', min: 0, max: 10 }, y: { kind: 'pick', weights: { 否: 1, 是: 1 } } } } });
    const s: Space = { model: { type: 'classification', spec: { features: ['a', 'b'], target: 'y', split: { test: 0.2, seed: 1 }, scale: 'none', model: { kind: 'knn', k: 1, metric: 'euclidean' } } }, axes: [{ setting: 'k', values: [1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 13, 15] }, { setting: 'distance', values: ['euclidean', 'manhattan'] }] };
    let best = 0, honest = 0;
    for (let seed = 1; seed <= 12; seed++) {
      const d = noise(seed), rows = searchRows(d, s), at = (r: number) => classOf(d, (s.model as Extract<CvModel, { type: 'classification' }>).spec, r), outer = foldsOf(rows, { kind: 'stratified', k: 5, seed: 1 }, at), trials = search(d, s, gridOf(s), outer, 'accuracy');
      best += trials[bestOf(trials, 'accuracy')!].scores.mean! / 12; honest += nested(d, s, gridOf(s), outer, { kind: 'stratified', k: 4, seed: 1 }, 'accuracy').scores.mean! / 12;
    }
    expect(best).toBeGreaterThan(0.56);
    expect(Math.abs(honest - 0.5)).toBeLessThan(0.06);
    expect(best - honest).toBeGreaterThan(0.05);
  });
});

describe('what a search refuses', () => {
  const cut = { kind: 'kfold' as const, k: 5, seed: 2 }, why = (patch: Partial<Space>, list?: (number | string)[][]) => { const s = { ...poly(), ...patch }; return tuneProblems(c, s, (list ?? gridOf(s)) as Trial['values'][], cut).join(); };
  it('axes and candidates that make no search', () => {
    expect(why({})).toBe('');
    expect(tuneProblems(m, knn(), gridOf(knn()), { kind: 'stratified', k: 4, seed: 2 })).toEqual([]);
    const [degree, alpha] = poly().axes;
    expect(why({ axes: [] })).toMatch(/one or two axes/);
    expect(why({ axes: [degree, degree] })).toMatch(/searched once/);
    expect(why({ axes: [{ ...alpha, values: [1, 1] }] })).toMatch(/distinct values/);
    expect(why({ axes: [{ setting: 'distance', values: [3] }] })).toMatch(/wrong kind/);
    expect(why({ axes: [{ setting: 'gamma', values: [1] }] })).toMatch(/no setting gamma/);
    for (const range of [{ lo: 2, hi: 1, scale: 'log' }, { lo: 0, hi: 1, scale: 'log' }] as const) expect(why({ axes: [{ ...alpha, range }] })).toMatch(/not one to draw from/);
    expect(why({ axes: [{ ...degree, range: { lo: 1.5, hi: 4, scale: 'linear' } }] })).toMatch(/not one to draw from/);
    expect(why({}, [])).toMatch(/1…60 candidates/);
    expect(why({}, [[13, 1]])).toMatch(/13, 1: .*degree/);
    expect([drawProblems(0, 1), drawProblems(61, 1), drawProblems(5, -1), drawProblems(5, 1)].map(p => p.length)).toEqual([1, 1, 1, 0]);
  });
  it('a winner that rounding could change', () => {
    const trials = search(c, poly(), gridOf(poly()), folds, 'rmse');
    expect(tuneDoubt(c, poly(), trials, folds, 'rmse')).toBeUndefined();
    const b = bestOf(trials, 'rmse')!, tied = trials.map((t, i) => i === (b + 1) % trials.length ? { ...t, scores: trials[b].scores } : t);
    expect(tuneDoubt(c, poly(), tied, folds, 'rmse')).toMatch(/are as good/);
    expect(tuneDoubt(c, poly(), [trial([1, 1])], folds, 'rmse')).toMatch(/no candidate/);
    expect(nestedDoubt(c, poly(), gridOf(poly()), folds, { kind: 'kfold', k: 3, seed: 5 }, 'rmse')).toBeUndefined();
    const twins: Space = { ...knn(), axes: [{ setting: 'distance', values: ['euclidean', 'manhattan'] }] };
    expect(nestedDoubt(m, twins, [['euclidean'], ['manhattan']], votes, { kind: 'stratified', k: 3, seed: 1 }, 'accuracy')).toMatch(/outer fold \d: .* are as good/);
  });
});

describe('the queries', () => {
  const tune = { space: poly(), k: 5, seed: 2, metric: 'rmse' as const }, ask = (q: object, d: MlDataset = c) => { const v = mlQueryValue({ dataset: d.id, ...q } as MlQuery, { datasets: [c, m] }); return v.type === 'number' ? v.value : v; };
  const trials = search(c, poly(), gridOf(poly()), folds, 'rmse'), best = trials[bestOf(trials, 'rmse')!];
  it('give what the engine computes', () => {
    expect([ask({ of: 'tune-fits', tune }), ask({ of: 'tune-fits', tune, inner: 3 })]).toEqual([46, 140]);
    expect(ask({ of: 'tune-score', tune, values: [3, 1] })).toBe(trials[4].scores.mean);
    expect([ask({ of: 'tune-best', tune, what: 'score' }), ask({ of: 'tune-best', tune, what: 'degree' }), ask({ of: 'tune-best', tune, what: 'alpha' })]).toEqual([best.scores.mean, ...best.values]);
    const own = nested(c, poly(), gridOf(poly()), folds, tuneFolds(poly(), 3, 2), 'rmse');
    expect(ask({ of: 'nested-mean', tune, inner: 3 })).toBe(own.scores.mean);
    expect(ask({ of: 'nested-pick', tune, inner: 3, fold: 2, what: 'alpha' })).toBe(own.picks[1].values[1]);
  });
  it('refuse a candidate, an axis or a fold that is not there, and a tie', () => {
    expect(() => ask({ of: 'tune-score', tune, values: [4, 1] })).toThrow(/does not try/);
    expect(() => ask({ of: 'tune-best', tune, what: 'gamma' })).toThrow(/no axis gamma/);
    expect(() => ask({ of: 'nested-pick', tune, inner: 3, fold: 6, what: 'alpha' })).toThrow(/folds are 1…5/);
    const twins = { space: { ...knn(), axes: [{ setting: 'k', values: [5] }, { setting: 'distance', values: ['euclidean', 'manhattan'] }] }, k: 4, seed: 2, metric: 'accuracy' }, both = search(m, twins.space as Space, gridOf(twins.space as Space), votes, 'accuracy').map(t => t.scores.mean);
    if (both[0] === both[1]) expect(() => ask({ of: 'tune-best', tune: twins, what: 'score' }, m)).toThrow(/as good/);
    else expect(ask({ of: 'tune-best', tune: twins, what: 'score' }, m)).toBe(Math.max(both[0]!, both[1]!));
  });
});

describe('the explorer says what is wrong with it', () => {
  const x: TuneExplorer = { type: 'tune', id: 'x-tune', title: '搜尋', description: '試試看。', dataset: c.id, views: [...TUNE_VIEWS], space: poly(), k: 5, inner: 3, seed: 2, draw: 1, metric: 'rmse' };
  const added = (patch: Partial<TuneExplorer>) => mlContentProblems({ datasets: [c], explorers: [{ ...x, ...patch }], exercises: [] }).join('\n');
  it('fits, or not', () => {
    const [degree, alpha] = poly().axes;
    expect(added({})).toBe('');
    expect(added({ space: { ...poly(), axes: [alpha] } })).toMatch(/two axes/);
    expect(added({ space: { ...poly(), axes: [degree, { ...alpha, range: undefined }] } })).toMatch(/both have a range/);
    expect(added({ k: 7 })).toMatch(/k and inner are of/);
    expect(added({ metric: 'accuracy' })).toMatch(/no score accuracy/);
    expect(added({ draw: -1 })).toMatch(/seed must be/);
    expect(added({ space: { ...poly(), axes: [{ ...degree, range: { lo: 1, hi: 20, scale: 'linear' } }, alpha] } })).toMatch(/degree/);
  });
});
