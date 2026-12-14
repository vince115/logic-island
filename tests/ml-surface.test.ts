import { describe, expect, it } from 'vitest';
import { mulberry32 } from '@/lib/llm/prng';
import { descend } from '@/lib/ml/regression';
import { batchWalk, gradientAt, kindOfFlat, lossAt, outcomeOf, startProblems, surfaceProblems, updatesPerEpoch, walk, type SurfaceSpec } from '@/lib/ml/surface';

// DE2 (docs/curriculum/DL1A_NETWORK_SURFACE_ENGINE.md).
const bowl: SurfaceSpec = { axes: [{ name: 'w', min: -4, max: 4 }], terms: [{ c: 1, i: 2 }] };
// (a² − 1)² + b² + 0.3a: two valleys, the left one deeper, and a saddle between them.
const wells: SurfaceSpec = { axes: [{ name: 'a', min: -2, max: 2 }, { name: 'b', min: -2, max: 2 }], terms: [{ c: 1, i: 4 }, { c: -2, i: 2 }, { c: 1, i: 0 }, { c: 1, i: 0, j: 2 }, { c: 0.3, i: 1 }] };
const mixed: SurfaceSpec = { ...wells, terms: [{ c: 0.5, i: 2, j: 1 }, { c: -1, i: 1, j: 3 }, { c: 2, i: 0, j: 2 }] };

describe('descent on a surface', () => {
  it('follows the gradient, which is what small steps measure', () => {
    for (const s of [wells, mixed]) for (const at of [[0.3, -1.2], [-1.7, 0.4], [0, 0]]) gradientAt(s, at).forEach((g, k) => {
      const h = 1e-5, moved = (d: number) => lossAt(s, at.map((v, n) => n === k ? v + d : v));
      expect(g).toBeCloseTo((moved(h) - moved(-h)) / (2 * h), 7);
    });
    expect(gradientAt(bowl, [3])).toEqual([6]);
  });
  it('on w², multiplies w by 1 − 2 × rate at every step', () => {
    for (const rate of [0.1, 0.45, 0.8, 1, 1.1]) walk(bowl, [3], rate, 8).forEach((s, t) => expect(s.at[0]).toBeCloseTo(3 * (1 - 2 * rate) ** t, 10));
  });
  it('tells a path that settles from one that swings, diverges or is on its way', () => {
    const said = (rate: number, steps = 60) => outcomeOf(walk(bowl, [3], rate, steps));
    expect([said(0.1), said(0.5), said(0.9), said(1), said(1.1), said(0.001), said(0.95, 20)]).toEqual(['settled', 'settled', 'settled', 'swinging', 'diverged', 'moving', 'swinging']);
    const wild = walk(bowl, [3], 3, 400); expect(wild.length).toBeLessThan(20); expect(wild.every(s => Number.isFinite(s.loss))).toBe(true);
  });
  it('ends in the valley it starts above, and stays where it is flat', () => {
    const left = walk(wells, [-0.5, 1], 0.05, 300).at(-1)!, right = walk(wells, [0.5, 1], 0.05, 300).at(-1)!;
    expect(left.at[0]).toBeLessThan(-0.9); expect(right.at[0]).toBeGreaterThan(0.9); expect(left.loss).toBeLessThan(right.loss);
    expect([left, right].map(s => kindOfFlat(wells, s.at))).toEqual(['minimum', 'minimum']);
    const saddle: SurfaceSpec = { ...wells, terms: [{ c: 1, i: 2 }, { c: -1, i: 0, j: 2 }] };
    expect(kindOfFlat(saddle, [0, 0])).toBe('saddle');
    expect(walk(saddle, [0, 0], 0.1, 5).every(s => s.at.every(v => v === 0))).toBe(true);
    expect(kindOfFlat(bowl, [0])).toBe('minimum');
    expect(kindOfFlat({ ...bowl, terms: [{ c: -1, i: 2 }] }, [0])).toBe('maximum');
    expect(kindOfFlat({ ...bowl, terms: [{ c: 1, i: 3 }] }, [0])).toBe('unclear');
    expect(() => kindOfFlat(bowl, [1])).toThrow('not flat');
  });
  it('is checked', () => {
    expect([bowl, wells, mixed].flatMap(surfaceProblems)).toEqual([]);
    expect(surfaceProblems({ ...bowl, terms: [{ c: 1, i: 2, j: 1 }] }).join()).toContain('no power of a second');
    expect(surfaceProblems({ ...bowl, terms: [{ c: 0, i: 2 }] }).join()).toContain('other than 0');
    expect(surfaceProblems({ ...bowl, terms: [{ c: 1, i: 1.5 }] }).join()).toContain('whole powers');
    expect(surfaceProblems({ ...bowl, axes: [{ name: 'w', min: 1, max: 1 }] }).join()).toContain('range');
    expect(startProblems(bowl, [5])).toHaveLength(1); expect(startProblems(wells, [1])).toHaveLength(1); expect(startProblems(wells, [1, 1])).toEqual([]);
  });
});

describe('batches', () => {
  const next = mulberry32(9), xs = Array.from({ length: 40 }, () => next() * 2 - 1), ys = xs.map(x => 3 * x + 1 + (next() - 0.5));
  it('every row at once is the descent of ML05', () => {
    const a = batchWalk(xs, ys, { rate: 0.2, batch: 40, epochs: 25, seed: 1 }), b = descend(xs, ys, 0.2, 25);
    expect(a).toHaveLength(26); a.forEach((s, i) => { expect(s.slope).toBeCloseTo(b[i].slope, 12); expect(s.intercept).toBeCloseTo(b[i].intercept, 12); expect(s.loss).toBeCloseTo(b[i].loss, 12); });
  });
  it('a pass takes rows ÷ batch steps, the last one smaller, and uses every row once', () => {
    expect([updatesPerEpoch(40, 40), updatesPerEpoch(40, 8), updatesPerEpoch(40, 1), updatesPerEpoch(40, 16)]).toEqual([1, 5, 40, 3]);
    for (const batch of [1, 8, 16]) expect(batchWalk(xs, ys, { rate: 0.05, batch, epochs: 3, seed: 1 })).toHaveLength(1 + 3 * updatesPerEpoch(40, batch));
    // With a rate this small the line hardly moves in a pass, so its change is the sum of the batches' gradients at 0.
    const tiny = 1e-9, s = batchWalk(xs, ys, { rate: tiny, batch: 1, epochs: 1, seed: 4 }).at(-1)!;
    expect(s.slope / tiny).toBeCloseTo(2 * xs.reduce((sum, x, i) => sum + x * ys[i], 0), 4);
  });
  it('is the same again with its seed, and another with another', () => {
    const run = (seed: number) => batchWalk(xs, ys, { rate: 0.05, batch: 4, epochs: 4, seed });
    expect(run(7)).toEqual(run(7)); expect(run(7)).not.toEqual(run(8));
  });
  it('small batches keep shaking about the bottom, more than large ones', () => {
    const best = batchWalk(xs, ys, { rate: 0.3, batch: 40, epochs: 400, seed: 1 }).at(-1)!.loss;
    const over = (batch: number) => { const all = [1, 2, 3, 4, 5].flatMap(seed => batchWalk(xs, ys, { rate: 0.1, batch, epochs: 60, seed }).slice(-100)); return all.reduce((sum, s) => sum + s.loss - best, 0) / all.length; };
    expect(over(1)).toBeGreaterThan(3 * over(8)); expect(over(8)).toBeGreaterThan(0);
  });
});
