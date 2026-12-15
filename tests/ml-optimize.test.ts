import { describe, expect, it } from 'vitest';
import { freshMemory, MOMENTUM, optimize, OPTIMIZERS, optimizerProblems, optimizerStep, scheduleProblems, shareAt, TINY, type OptimizerSpec } from '@/lib/ml/optimize';
import { outcomeOf, walk, type SurfaceSpec } from '@/lib/ml/surface';

/** A long valley: 25 times steeper along b. */
const VALLEY: SurfaceSpec = { terms: [{ c: 0.2, i: 2 }, { c: 5, i: 0, j: 2 }], axes: [{ name: 'a', min: -10, max: 10 }, { name: 'b', min: -3, max: 3 }] };
const close = (a: number, b: number) => expect(Math.abs(a - b)).toBeLessThanOrEqual(1e-12 + 1e-12 * Math.max(Math.abs(a), Math.abs(b)));

describe('optimizers (DE2 for DL11)', () => {
  it('sgd is the walk DL03 draws, bit for bit', () => {
    const a = walk(VALLEY, [-8, 2], 0.15, 60), b = optimize(VALLEY, [-8, 2], { kind: 'sgd', rate: 0.15 }, 60);
    expect(b.map(p => [p.at, p.loss, p.gradient])).toEqual(a.map(p => [p.at, p.loss, p.gradient]));
  });
  it('momentum by hand: gradients 4 then 4 move 4 and then 7.6 times the rate', () => {
    const o: OptimizerSpec = { kind: 'momentum', rate: 0.5 }, one = optimizerStep(o, [10], [4], freshMemory(1)), two = optimizerStep(o, one.at, [4], one.memory);
    expect(one.at).toEqual([8]); close(two.at[0], 8 - 0.5 * (MOMENTUM * 4 + 4)); close(two.memory.mean[0], 7.6);
  });
  it('adam\'s first step is as long as the rate whatever the gradient, and only thanks to the correction', () => {
    for (const g of [1e-3, 1, 5000]) { const { change, memory } = optimizerStep({ kind: 'adam', rate: 0.01 }, [3], [g], freshMemory(1)); expect(Math.abs(change[0] + 0.01)).toBeLessThan(1e-6); expect(memory.mean[0]).toBeCloseTo(g / 10, 12); }
    // Without it the first step would be 0.1 g / √(0.001 g²) = 3.16 times as long.
    const raw = 0.01 * (0.1 * 5) / (Math.sqrt(0.001 * 25) + TINY); expect(raw / 0.01).toBeCloseTo(3.162, 3);
  });
  it('rmsprop\'s first step is ten times the rate: its mean starts at 0 and is not corrected', () => { for (const g of [0.5, 5]) expect(optimizerStep({ kind: 'rmsprop', rate: 0.01 }, [3], [g], freshMemory(1)).change[0] / -0.01).toBeCloseTo(10, 5); });
  it('a weight decay: L2 and decoupled are the same for sgd and not for adam', () => {
    const l2 = optimizerStep({ kind: 'sgd', rate: 0.1, decay: 0.5 }, [4], [2], freshMemory(1)).at[0]; close(l2, 4 * (1 - 0.05) - 0.2);
    const at = (kind: 'adam' | 'adamw', g: number) => optimizerStep({ kind, rate: 0.1, decay: 0.5 }, [4], [g], freshMemory(1)).at[0];
    // adam divides the decay away with the gradient: the first step is the rate, whatever λ is; adamw shrinks first.
    close(at('adam', 2), optimizerStep({ kind: 'adam', rate: 0.1 }, [4], [4], freshMemory(1)).at[0]); expect(at('adam', 2)).toBeCloseTo(3.9, 6); expect(at('adamw', 2)).toBeCloseTo(4 * 0.95 - 0.1, 6);
  });
  it('schedules: a straight warmup, then half a cosine down to 0', () => {
    expect([1, 2, 3, 4, 9].map(t => shareAt({ kind: 'warmup', warmup: 4 }, t))).toEqual([0.25, 0.5, 0.75, 1, 1]);
    const s = { kind: 'cosine', warmup: 2, total: 12 } as const, shares = Array.from({ length: 14 }, (_, i) => shareAt(s, i + 1));
    expect(shares.slice(0, 2)).toEqual([0.5, 1]); expect(shares[2]).toBeCloseTo(1, 15); expect(shares[7]).toBeCloseTo(0.5, 15); expect(shares.slice(12)).toEqual([0, 0]);
    for (let i = 3; i < 13; i++) expect(shares[i]).toBeLessThan(shares[i - 1]);
    for (let i = 2; i < 12; i++) expect(shares[i]).toBeCloseTo((1 + Math.cos(Math.PI * (i - 2) / 10)) / 2, 14);
  });
  it('over the valley every optimizer gets lower than it began, and a rate too large for sgd is not for adam', () => {
    for (const kind of OPTIMIZERS) { const path = optimize(VALLEY, [-8, 2], { kind, rate: 0.1 }, 100); expect(path).toHaveLength(101); expect(path[100].loss, kind).toBeLessThan(path[0].loss); }
    expect(outcomeOf(optimize(VALLEY, [-8, 2], { kind: 'sgd', rate: 0.3 }, 60))).toBe('diverged'); expect(outcomeOf(optimize(VALLEY, [-8, 2], { kind: 'adam', rate: 0.3 }, 60))).not.toBe('diverged');
  });
  it('refuses what has no meaning', () => {
    expect(optimizerProblems({ kind: 'adam', rate: 0.1, decay: 0.01, schedule: { kind: 'cosine', warmup: 5, total: 50 } })).toEqual([]);
    expect(optimizerProblems({ kind: 'adam', rate: 0 })).toHaveLength(1); expect(optimizerProblems({ kind: 'sgd', rate: 1, decay: -1 })).toHaveLength(1); expect(optimizerProblems({ kind: 'lion' as 'sgd', rate: 1 })).toHaveLength(1);
    expect(scheduleProblems({ kind: 'cosine', warmup: 5, total: 5 })).toHaveLength(1); expect(scheduleProblems({ kind: 'warmup', warmup: 0 })).toHaveLength(1);
  });
});
