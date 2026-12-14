import { describe, expect, it } from 'vitest';
import { DL03 } from '@/content/curriculum/content/DL03';
import type { SurfaceExplorer } from '@/lib/ml/deep';
import { datasetOf } from '@/lib/ml/lesson';
import { leastSquares } from '@/lib/ml/linalg';
import { lineError } from '@/lib/ml/regression';
import { pairsOf } from '@/lib/ml/stats';
import { batchWalk, gradientAt, kindOfFlat, lossAt, outcomeOf, updatesPerEpoch, walk, type SurfaceSpec } from '@/lib/ml/surface';

/* DL03's prose against the engine: the numbers its tables and sentences quote. The exercises' answers are recomputed by mlContentProblems. */
const ml = DL03.ml!, of = (id: string) => ml.explorers.find(e => e.id === id) as SurfaceExplorer, four = (v: number) => Number(v.toFixed(4)) + 0;
const bowl = of('dl03-x-slope').surfaces[0].surface, valley = of('dl03-x-valley').surfaces[0], [wells, saddle] = of('dl03-x-traps').surfaces.map(s => s.surface);
const end = (s: SurfaceSpec, start: number[], rate: number, steps: number) => { const path = walk(s, start, rate, steps), last = path[path.length - 1]; return { at: last.at.map(four), loss: four(last.loss), outcome: outcomeOf(path), steps: path.length - 1 }; };

describe('DL03 says what the engine computes', () => {
  it('the bowl is (w − 3)², and its first three steps', () => {
    for (const w of [-2, 0, 1.2, 3, 8]) { expect(lossAt(bowl, [w])).toBeCloseTo((w - 3) ** 2, 12); expect(gradientAt(bowl, [w])[0]).toBeCloseTo(2 * (w - 3), 12); }
    expect(walk(bowl, [0], 0.1, 3).map(p => [...p.at, ...p.gradient, p.loss].map(four))).toEqual([[0, -6, 9], [0.6, -4.8, 5.76], [1.08, -3.84, 3.6864], [1.464, -3.072, 2.3593]]);
  });
  it('six learning rates: the factor of every step, and where 40 steps end', () => {
    const rates = [0.01, 0.1, 0.5, 0.9, 1, 1.1], factor = (r: number) => { const [a, b] = walk(bowl, [0], r, 1); return Number(((b.at[0] - 3) / (a.at[0] - 3)).toFixed(6)) + 0; };
    expect([...of('dl03-x-rates').rates].sort((a, b) => a - b)).toEqual(rates);
    expect(rates.map(factor)).toEqual([0.98, 0.8, 0, -0.8, -1, -1.2]);
    expect(rates.map(r => end(bowl, [0], r, 40).outcome)).toEqual(['moving', 'settled', 'settled', 'settled', 'swinging', 'diverged']);
    expect(rates.slice(0, 5).map(r => end(bowl, [0], r, 40).at[0])).toEqual([1.6629, 2.9996, 3, 2.9996, 0]);
    expect(end(bowl, [0], 1.1, 40).at[0]).toBeGreaterThan(3000);
    expect(walk(bowl, [0], 1, 3).map(p => p.at[0])).toEqual([0, 6, 0, 6]);
  });
  it('the valley: ten times as bent along b, and three learning rates', () => {
    expect([valley.start, lossAt(valley.surface, valley.start), gradientAt(valley.surface, [1, 1])]).toEqual([[5, 2], 32.5, [1, 10]]);
    const [a, b, c] = [0.05, 0.2, 0.21].map(r => end(valley.surface, valley.start, r, 40));
    expect([a.at, b.at, b.loss, c.at]).toEqual([[0.6426, 0], [0.0007, 2], 20, [0.0004, 90.5185]]);
    expect(c.loss).toBeGreaterThan(40000); expect([b.outcome, c.outcome]).toEqual(['swinging', 'diverged']);
    expect(end(valley.surface, valley.start, 0.19, 40).at[1]).toBeLessThan(2);
  });
  it('the two valleys: the top between them, where each start ends, and what a large step does', () => {
    expect([[0.1], [0.15], [1.5]].map(s => { const e = end(wells, s, 0.1, 50); return [...e.at, e.loss]; })).toEqual([[-1.0467, 0.5905], [0.9456, 1.3894], [0.9456, 1.3894]]);
    // The loss goes up until 0.101 and down after it.
    expect([gradientAt(wells, [0.1005])[0] > 0, gradientAt(wells, [0.1015])[0] < 0]).toEqual([true, true]);
    expect([four(walk(wells, [1.5], 0.2, 1)[1].at[0]), end(wells, [1.5], 0.2, 50).loss, end(wells, [-1.6], 0.2, 50).loss]).toEqual([-0.08, 0.5905, 1.3894]);
  });
  it('the saddle: flat at the origin, and the way down from beside it', () => {
    expect([gradientAt(saddle, [0, 0]).map(four), lossAt(saddle, [0, 0]), kindOfFlat(saddle, [0, 0]), kindOfFlat(saddle, [0, 2]), lossAt(saddle, [0, -2])]).toEqual([[0, 0], 2, 'saddle', 'minimum', 0]);
    expect([10, 20, 30].map(n => [0, 0.05].map(b => end(saddle, [2, b], 0.1, n).loss))).toEqual([[2.0461, 1.9531], [2.0005, 0.4501], [2, 0.0001]]);
  });
  it('the ferries: the best line, and three batch sizes at two learning rates', () => {
    const b = of('dl03-x-batches').batches!, rows = pairsOf(datasetOf(ml, 'dl03-ferry'), b.x, b.y), xs = rows.map(p => p.x), ys = rows.map(p => p.y), best = leastSquares(xs.map(x => [1, x]), ys)!;
    expect([rows.length, four(lineError(xs, ys, best[1], best[0])), b.sizes, b.rates, b.epochs]).toEqual([64, 8.4665, [64, 8, 1], [0.05, 0.2], 10]);
    const run = (rate: number, batch: number) => { const path = batchWalk(xs, ys, { rate, batch, epochs: b.epochs, seed: b.seed }), last = path.slice(-updatesPerEpoch(64, batch)).map(p => p.loss); return [path.length - 1, path[path.length - 1].loss, Math.min(...last), Math.max(...last)].map(four); };
    expect([run(0.05, 64).slice(0, 2), run(0.05, 8), run(0.05, 1)]).toEqual([[10, 85.7265], [80, 8.4742, 8.4738, 8.5294], [640, 9.0969, 8.4678, 11.5318]]);
    expect([run(0.2, 64)[1], run(0.2, 1)[3]]).toEqual([8.4893, 37.4335]);
  });
  it('the counts of updates', () => {
    expect([updatesPerEpoch(1000, 64), 1000 - 15 * 64, updatesPerEpoch(10000, 100) * 3, updatesPerEpoch(2000, 64), 2000 - 31 * 64]).toEqual([16, 40, 300, 32, 16]);
    expect(Math.log(10).toFixed(3)).toBe('2.303');
  });
});
