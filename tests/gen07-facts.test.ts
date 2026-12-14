import { describe, expect, it } from 'vitest';
import { GEN07 } from '@/content/curriculum/content/GEN07';
import { shownNumber } from '@/lib/ml/chart';
import { levelsOf, sample, stepDown } from '@/lib/ml/diffusion';
import { endOf, kindAt, missBy, sameEnds, sourceOf, type DiffusionExplorer } from '@/lib/ml/generate';
import { tableAt, textOf } from './support/lesson-facts';

/* GEN07's prose and tables, worked out again by the engine the page runs. */
const [walk, seeds] = GEN07.ml!.explorers as DiffusionExplorer[], source = sourceOf(seeds), names = (seeds.source as { kinds: string[] }).kinds, prose = textOf(GEN07);
const linear = levelsOf({ name: 'linear', levels: 100 }), three = (v: number) => shownNumber(v, 1), two = (v: number) => shownNumber(v).replace('-', '−'), schedule = (name: 'linear' | 'cosine') => ({ name, levels: 100 });

describe('GEN07', () => {
  it('splits the noise of a DDPM step as the sampler does', () => {
    const part = (at: number, to: number, old: number, fresh: number) => stepDown({ clean: [0], noise: [old], shares: [] }, linear[at], linear[to], 1, [fresh])[0];
    expect(tableAt(GEN07, 'gen07-two', 0)).toEqual([[50, 45], [50, 25]].map(([a, b]) => [`第 ${a} 級走到第 ${b} 級`, three(linear[b].noise), three(part(a, b, 1, 0)), three(part(a, b, 0, 1))]));
    expect(part(50, 45, 1, 0) ** 2 + part(50, 45, 0, 1) ** 2).toBeCloseTo(linear[45].noise ** 2, 12);
  });
  it('has the ends of seed 1, and how many of 60 seeds keep their island', () => {
    expect(tableAt(GEN07, 'gen07-seed', 0)).toEqual([5, 10, 20, 50].map(steps => [`${steps} 步`, ...[0, 1].map(stir => { const e = endOf(source, { schedule: schedule('linear'), steps, stir, seed: 1 }); return `${names[kindAt(source, e)]}（${two(e[0])}，${two(e[1])}）`; })]));
    expect(tableAt(GEN07, 'gen07-seed', 1)).toEqual([5, 10, 20].map(steps => [`${steps} 步`, ...[0, 1].map(stir => `${sameEnds(source, { schedule: schedule('linear'), stir }, [steps], 50, 1)[0]}／60`)]));
  });
  it.each([1, 100, 200, 300, 400])('from seed %s: DDIM keeps the island when the steps change, DDPM does no better than about half', seed => {
    for (const steps of [5, 10, 20]) { const same = (stir: number) => sameEnds(source, { schedule: schedule('linear'), stir }, [steps], 50, seed)[0]; expect(same(0), `${steps}`).toBeGreaterThanOrEqual(54); expect(same(1), `${steps}`).toBeLessThanOrEqual(36); }
  });
  it('repeats a DDPM run exactly from its seed', () => {
    const run = () => sample(source, { schedule: schedule('linear'), steps: 20, stir: 1, seed: 9 }); expect(run()).toEqual(run());
  });
  it('has the table of steps, and the times beside it', () => {
    expect(tableAt(GEN07, 'gen07-steps', 0)).toEqual([3, 5, 10, 20, 50].map(steps => [String(steps), ...(['linear', 'cosine'] as const).map(name => three(missBy(source, { schedule: schedule(name), steps, stir: 0 }, 1))), `${steps / 10} 秒`]));
    expect(prose).toContain(`第 50 級，訊號只剩 ${three(linear[50].signal)}`);
  });
  it('lets the reader compare both samplers', () => { expect([walk.stirs, seeds.stirs]).toEqual([[1, 0], [0, 1]]); });
});
