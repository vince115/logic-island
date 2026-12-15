import { describe, expect, it } from 'vitest';
import { GEN10 } from '@/content/curriculum/content/GEN10';
import { mulberry32 } from '@/lib/llm/prng';
import { shownNumber } from '@/lib/ml/chart';
import { guess, levelsOf, noised } from '@/lib/ml/diffusion';
import { endsSummary, guidedEnds, sourceOf, type GuideExplorer } from '@/lib/ml/generate';
import { normal } from '@/lib/ml/strict';
import { tableAt } from './support/lesson-facts';

/* GEN10's prose and tables, worked out again by the engine the page runs. */
const [mix, scales, negative] = GEN10.ml!.explorers as GuideExplorer[], source = sourceOf(scales), three = (v: number) => shownNumber(v, 1);
const end = (scale: number, seed = 1, against?: number) => endsSummary(source, guidedEnds(scales, { kind: 0, scale, against }, seed), 0);

describe('GEN10', () => {
  it('has the two guesses of seed 1 at level 60, and two scales', () => {
    const level = levelsOf({ name: mix.schedule, levels: mix.levels })[60], next = mulberry32(1), now = noised([0, 0], level, [normal(next), normal(next)]);
    const from = guess(source, now, level).clean, to = guess(source, now, level, 0).clean, at = (s: number) => `（${from.map((v, i) => shownNumber(v + s * (to[i] - v), 0)).join('，')}）`;
    expect(tableAt(GEN10, 'gen10-mix', 0).map(r => r[1])).toEqual([at(0), at(1), at(2), at(5)]);
  });
  it('has the table of scales', () => {
    expect(tableAt(GEN10, 'gen10-scale', 0)).toEqual([0, 1, 2, 3, 5, 8].map(s => { const e = end(s); return [String(s), `${e.right}／60`, three(e.spread), three(e.miss)]; }));
  });
  it('has the table of the negative prompt', () => {
    expect(negative.source).toBe(scales.source); expect([1, 1.5, 2, 3].every(s => negative.scales.includes(s))).toBe(true);
    expect(tableAt(GEN10, 'gen10-negative', 0)).toEqual([1, 1.5, 2, 3].map(s => [String(s), three(end(s).miss), three(end(s, 1, 1).miss)]));
  });
  it.each([1, 100, 200, 300, 400])('from seed %i: nearer the wish up to 2, ever more alike, and ever further from the examples from 2 on', seed => {
    const [zero, one, two, ...high] = [0, 1, 2, 3, 5, 8].map(s => end(s, seed));
    expect(zero.right).toBeLessThan(25); expect(one.right).toBeGreaterThan(40); expect(one.right).toBeLessThan(60); expect([two, ...high].map(e => e.right)).toEqual([60, 60, 60, 60]);
    const all = [zero, one, two, ...high]; for (let i = 1; i < all.length; i++) expect(all[i].spread).toBeLessThan(all[i - 1].spread);
    for (let i = 3; i < all.length; i++) expect(all[i].miss).toBeGreaterThan(all[i - 1].miss);
    // At 1 the guess to avoid cancels out (but for the last digits); above it, it drives the ends away.
    expect(end(1, seed, 1).miss).toBeCloseTo(one.miss, 9); expect(end(3, seed, 1).miss).toBeGreaterThan(4 * high[0].miss);
  });
});
