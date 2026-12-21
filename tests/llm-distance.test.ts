import { describe, expect, it } from 'vitest';
import { batchesOf, binsOf, distance, distanceProblems, mean, sameNumbers, spread, wholeDistance, type DistanceExplorer } from '@/lib/llm/distance';

/* GE12, by hand: the numbers below were worked out on paper first. */
const base: DistanceExplorer = {
  view: 'distance', id: 'd', title: 't', description: 'd', feature: 'f', size: 2, sizes: [2, 4, 8],
  cases: [
    // 8 numbers each. The first: both sets have mean 50 and spread 20, so the distance is 0, though one is a bell and the other two heaps.
    { id: 'same', label: 'a', note: 'a', real: [20, 40, 40, 40, 50, 50, 70, 90], made: [30, 70, 30, 70, 30, 70, 30, 70] },
    // Means 20 and 50, the same spread 10: 900.
    { id: 'shift', label: 'b', note: 'b', real: [10, 30, 10, 30, 10, 30, 10, 30], made: [40, 60, 40, 60, 40, 60, 40, 60] },
    // The same mean 50, spreads 20 and 0: 400.
    { id: 'flat', label: 'c', note: 'c', real: [30, 70, 30, 70, 30, 70, 30, 70], made: [50, 50, 50, 50, 50, 50, 50, 50] },
  ],
};
describe('GE12 by hand', () => {
  it('mean and spread: [2,4,4,4,5,5,7,9] has 5 and 2; [1,3] has 2 and 1', () => {
    expect(mean([2, 4, 4, 4, 5, 5, 7, 9])).toBe(5); expect(spread([2, 4, 4, 4, 5, 5, 7, 9])).toBe(2); expect(mean([1, 3])).toBe(2); expect(spread([1, 3])).toBe(1);
  });
  it('the distance: 9 for means 2 and 5 with one spread; 4 for spreads 2 and 0; 17 for (2, 1) and (6, 2)', () => {
    expect(distance([1, 3], [4, 6])).toBe(9); expect(distance([3, 7], [5, 5])).toBe(4); expect(distance([1, 3], [4, 8])).toBe(17); expect(distance([1, 3], [1, 3])).toBe(0);
  });
  it('different shapes, distance 0: a bell of eight against two heaps of four', () => {
    expect(distance([2, 4, 4, 4, 5, 5, 7, 9], [3, 7, 3, 7, 3, 7, 3, 7])).toBe(0); expect(sameNumbers(base.cases[0])).toBe(true); expect(sameNumbers(base.cases[1])).toBe(false);
    // Bins of 10: the bell has two in the 20s... (20 | 40 40 40 | 50 50 | 70 | 90), the heaps have four in the 30s and four in the 70s.
    expect(binsOf(base.cases[0].real)).toEqual([0, 0, 1, 0, 3, 2, 0, 1, 0, 1]); expect(binsOf(base.cases[0].made)).toEqual([0, 0, 0, 4, 0, 0, 0, 4, 0, 0]); expect(binsOf([0, 10, 19, 20, 100])).toEqual([1, 2, 1, 0, 0, 0, 0, 0, 0, 1]);
  });
  it('batches: [1,3,5,7] against [2,2,6,6], two at a time, are (2,1) with (2,0) and (6,1) with (6,0): 1 and 1; one batch of four is mean 4 and spread √5 against 4 and 2', () => {
    expect(batchesOf({ real: [1, 3, 5, 7], made: [2, 2, 6, 6] }, 2).map(b => b.distance)).toEqual([1, 1]);
    const [whole] = batchesOf({ real: [1, 3, 5, 7], made: [2, 2, 6, 6] }, 4); expect(whole.distance).toBeCloseTo((Math.sqrt(5) - 2) ** 2, 12);
    // A small batch can be far while the whole is near: 1,5 against 3,3 are (3, 2) and (3, 0): 4, and 5,1 against 3,3 too; the whole: [1,5,5,1] (3, 2) against (3, 0): 4.
    expect(batchesOf({ real: [1, 5, 5, 1], made: [3, 3, 3, 3] }, 2).map(b => b.distance)).toEqual([4, 4]);
    expect(() => batchesOf({ real: [1, 2, 3], made: [1, 2, 3] }, 2)).toThrow('do not divide');
  });
  it('the whole pool of each comparison', () => { expect(base.cases.map(wholeDistance)).toEqual([0, 900, 400]); });
  it('a sound explorer has no problem; the unsound ones are stopped', () => {
    expect(distanceProblems(base)).toEqual([]);
    const bad = (f: (x: DistanceExplorer) => DistanceExplorer) => distanceProblems(f(structuredClone(base)));
    expect(bad(x => ({ ...x, cases: x.cases.slice(0, 2) }))).toContain('there are three to five comparisons, each with its own id');
    expect(bad(x => { x.cases[1].made[0] = NaN; return x; }).join()).toContain('every number is from 0 to 100');
    expect(bad(x => { x.cases[1].made[0] = 101; return x; }).join()).toContain('every number is from 0 to 100');
    expect(bad(x => { x.cases[1].made.pop(); return x; }).join()).toContain('as long as the first one');
    expect(bad(x => { x.cases[1].real = [5, 5, 5, 5, 5, 5, 5, 5]; return x; }).join()).toContain('all the same');
    expect(bad(x => ({ ...x, sizes: [2, 3, 8] }))).toContain('the batch sizes go up from 2 or more, each divides the pool, and the last is the whole pool');
    expect(bad(x => ({ ...x, sizes: [2, 4] }))[0]).toContain('batch sizes');
    expect(bad(x => ({ ...x, size: 3 }))).toContain('the size shown first is one of the sizes');
    // No comparison of different shape with distance 0: the first one's heaps become a different spread.
    expect(bad(x => { x.cases[0].made = [3, 7, 3, 7, 3, 7, 3, 8]; return x; })).toContain('at least one comparison has a different shape and a distance of exactly 0');
    // Same numbers and the same shape is not a different shape.
    expect(bad(x => { x.cases[0].made = [...x.cases[0].real]; return x; })).toContain('at least one comparison has a different shape and a distance of exactly 0');
  });
  it('batches that all give one distance show nothing of the wobble', () => {
    // The heaps repeat every two numbers, so each batch of two (and of four) is the same as the next: the distance is the same in every batch.
    const same = { real: [20, 60, 20, 60, 20, 60, 20, 60], made: [20, 60, 20, 60, 20, 60, 20, 60] }, shift = { real: [10, 30, 10, 30, 10, 30, 10, 30], made: [40, 60, 40, 60, 40, 60, 40, 60] };
    const flat: DistanceExplorer = { ...base, size: 2, cases: [{ id: 'z', label: 'z', note: 'z', real: [20, 60, 20, 60, 20, 60, 20, 60], made: [30, 50, 30, 50, 30, 50, 30, 50] }, { id: 'p', label: 'p', note: 'p', ...shift }, { id: 'q', label: 'q', note: 'q', ...same }] };
    expect(distanceProblems(flat)).toContain('the smallest batches give different distances for at least one comparison');
  });
});
