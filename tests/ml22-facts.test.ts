import { describe, expect, it } from 'vitest';
import { ML22 } from '@/content/curriculum/content/ML22';
import { classAtOf, finalScore, foldsOf, heldRows } from '@/lib/ml/cv';
import { rowsOf, type MlDataset } from '@/lib/ml/data';
import { datasetOf, tuneFolds, type TuneExplorer } from '@/lib/ml/lesson';
import { bestOf, bestSoFar, fitsOf, gridOf, modelWith, nested, nestedFits, randomOf, search, searchRows, type Trial } from '@/lib/ml/tune';

/* ML22's prose against the engine: the numbers its tables and sentences quote. The exercises' answers are recomputed by mlContentProblems. */
const ml = ML22.ml!, explorer = (id: string) => ml.explorers.find(e => e.id === id) as TuneExplorer;
const grid = explorer('ml22-x-grid'), few = explorer('ml22-x-random'), luck = explorer('ml22-x-luck');
const dough = datasetOf(ml, 'ml22-dough'), raffle = datasetOf(ml, 'ml22-raffle');
const folds = (d: MlDataset, x: TuneExplorer, k = x.k, seed = x.seed) => foldsOf(searchRows(d, x.space), tuneFolds(x.space, k, seed), classAtOf(d, x.space.model));
const tried = (d: MlDataset, x: TuneExplorer, k = x.k, seed = x.seed) => search(d, x.space, gridOf(x.space), folds(d, x, k, seed), x.metric);
const top = (trials: Trial[], x: TuneExplorer) => trials[bestOf(trials, x.metric)!];
const text = (v: number | undefined) => v!.toFixed(3);
const drawn = (n: number, draw = few.draw) => search(dough, few.space, randomOf(few.space, n, draw), folds(dough, few), few.metric);

describe('ML22 says what the engine computes', () => {
  it('the grid of the dough: the sizes, the fits, the best and its neighbours', () => {
    const trials = tried(dough, grid), best = top(trials, grid), mean = (degree: number) => trials.filter(t => t.values[0] === degree).map(t => t.scores.mean!);
    expect([searchRows(dough, grid.space).length, heldRows(dough, grid.space.model).length, trials.length, fitsOf(30, 5), fitsOf(1000, 5)]).toEqual([48, 12, 30, 151, 5001]);
    expect([best.values, text(best.scores.mean), text(best.scores.sd)]).toEqual([[5, 0.1], '6.615', '1.653']);
    expect(text(finalScore(dough, modelWith(grid.space, best.values), 'rmse'))).toBe('7.322');
    expect(Math.min(...trials.filter(t => t.values[1] === 100).map(t => t.scores.mean!))).toBeGreaterThan(12.6);
    expect(text(Math.min(...mean(1)))).toBe('10.592');
    expect(trials.filter(t => t !== best && t.scores.mean! < best.scores.mean! + 0.1)).toHaveLength(5);
    expect(text(trials.find(t => t.values[0] === 3 && t.values[1] === 0.01)!.scores.mean! - best.scores.mean!)).toBe('0.105');
    const three = tried(dough, grid, 3); trials.forEach((t, i) => expect(three[i].scores.mean!).toBeGreaterThan(t.scores.mean!));
    expect([folds(dough, grid, 3), folds(dough, grid)].map(f => [...new Set(f.map(x => x.train.length))].sort())).toEqual([[32], [38, 39]]);
  });
  it('nine settings two ways, twenty draws, and forty tries', () => {
    const list = tried(dough, few), own = drawn(9);
    expect([0, 1].map(i => [list, own].map(t => new Set(t.map(x => x.values[i])).size))).toEqual([[3, 6], [3, 9]]);
    expect([top(list, few), top(own, few)].map(t => text(t.scores.mean))).toEqual(['6.673', '6.668']);
    const gains = Array.from({ length: 20 }, (_, i) => top(list, few).scores.mean! - top(drawn(9, i + 1), few).scores.mean!);
    expect(gains.filter(g => g > 0)).toHaveLength(18);
    expect(Math.max(...gains)).toBeGreaterThan(0.055); expect(Math.max(...gains)).toBeLessThan(0.065);
    const line = bestSoFar(drawn(40), 'rmse');
    expect([line[0], line[39]].map(text)).toEqual(['6.748', '6.618']);
    expect((line[0]! - line[39]!).toFixed(2)).toBe('0.13');
  });
  it('the raffle: the search, the nested score and the test part', () => {
    const trials = tried(raffle, luck), best = top(trials, luck), means = trials.map(t => t.scores.mean!);
    expect([trials.length, searchRows(raffle, luck.space).length, heldRows(raffle, luck.space.model).length]).toEqual([16, 70, 30]);
    expect([best.values, text(best.scores.mean), text(Math.min(...means)), text(finalScore(raffle, modelWith(luck.space, best.values), 'accuracy'))]).toEqual([[5, 'manhattan'], '0.600', '0.400', '0.400']);
    const n = nested(raffle, luck.space, gridOf(luck.space), folds(raffle, luck), tuneFolds(luck.space, luck.inner, luck.seed), 'accuracy');
    expect([text(n.scores.mean), ...n.picks.map(p => p.values[0])]).toEqual(['0.457', 21, 1, 3, 3, 9]);
    expect([fitsOf(16, 3), nestedFits(16, 5, 3), fitsOf(16, 5)]).toEqual([49, 245, 81]);
  });
  it('forty raffles on average', () => {
    const sums = [0, 0, 0];
    for (let seed = 1; seed <= 40; seed++) {
      const d: MlDataset = { ...raffle, recipe: { ...raffle.recipe!, seed } }, own = folds(d, luck), best = top(search(d, luck.space, gridOf(luck.space), own, 'accuracy'), luck);
      [best.scores.mean!, nested(d, luck.space, gridOf(luck.space), own, tuneFolds(luck.space, 3, 1), 'accuracy').scores.mean!, finalScore(d, modelWith(luck.space, best.values), 'accuracy')!].forEach((v, i) => { sums[i] += v / 40; });
    }
    expect(sums.map(text)).toEqual(['0.601', '0.533', '0.502']);
  });
  it('the lesson explains its data as they are made', () => {
    expect([rowsOf(dough).length, rowsOf(raffle).length]).toEqual([60, 100]);
  });
});
