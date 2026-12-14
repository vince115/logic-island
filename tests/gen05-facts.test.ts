import { describe, expect, it } from 'vitest';
import { GEN05 } from '@/content/curriculum/content/GEN05';
import { mulberry32 } from '@/lib/llm/prng';
import { shownNumber } from '@/lib/ml/chart';
import { guess, levelsOf, noised, sample, stepDown, visits } from '@/lib/ml/diffusion';
import { missBy, sourceOf, type DiffusionExplorer } from '@/lib/ml/generate';
import { normal } from '@/lib/ml/strict';
import { tableAt, textOf } from './support/lesson-facts';

/* GEN05's prose and tables, worked out again by the engine the page runs. */
const [, , walk, plane] = GEN05.ml!.explorers as DiffusionExplorer[], pictures = sourceOf(walk), points = sourceOf(plane), prose = textOf(GEN05);
const linear = levelsOf({ name: 'linear', levels: 100 }), cosine = levelsOf({ name: 'cosine', levels: 100 });
const three = (v: number) => shownNumber(v, 1).replace('-', '−'), two = (v: number) => shownNumber(v).replace('-', '−'), percents = (shares: number[]) => shares.map(v => `${shownNumber(100 * v)}%`);
const run = (seed: number, steps = 20) => sample(pictures, { schedule: { name: 'linear', levels: 100 }, steps, stir: 0, seed });

describe('GEN05', () => {
  it('has the levels of both schedules', () => {
    expect(tableAt(GEN05, 'gen05-forward', 0)).toEqual([0, 10, 30, 50, 100].map(k => [String(k), three(linear[k].signal), three(linear[k].noise), two(noised([1], linear[k], [-0.5])[0])]));
    expect(tableAt(GEN05, 'gen05-schedule', 0)).toEqual([25, 50, 60, 75, 90].map(k => [String(k), three(linear[k].signal), three(cosine[k].signal)]));
    expect(prose).toContain(`訊號只剩 ${three(linear[60].signal)}`);
  });
  it('has the guesses behind the noisy 0', () => {
    const next = mulberry32(1), clean = pictures.examples[0].values, draw = clean.map(() => normal(next));
    expect(tableAt(GEN05, 'gen05-predict', 0)).toEqual([30, 50, 60, 80, 100].map(k => { const g = guess(pictures, noised(clean, linear[k], draw), linear[k]); return [`第 ${k} 級`, ...percents(g.shares), three(Math.sqrt(g.clean.reduce((s, v, i) => s + (v - clean[i]) ** 2, 0)))]; }));
  });
  it('walks from noise to the 0, and to others from other seeds', () => {
    const stops = run(1);
    expect(tableAt(GEN05, 'gen05-reverse', 0)).toEqual([0, 5, 8, 10, 12, 15].map(i => [`第 ${i} 步`, String(stops[i].level), ...percents(stops[i].guess!.shares)]));
    const ends = [1, 2, 3, 4].map(seed => { const s = run(seed)[19].guess!.shares; expect(Math.max(...s)).toBeGreaterThan(0.999); return s.indexOf(Math.max(...s)); });
    expect(ends).toEqual([0, 3, 2, 1]); // 0, the cross, 5, 1
  });
  it('has the table of steps', () => {
    const miss = (name: 'linear' | 'cosine', steps: number) => three(missBy(points, { schedule: { name, levels: 100 }, steps, stir: 0 }, 1));
    expect(tableAt(GEN05, 'gen05-steps', 0)).toEqual([1, 2, 3, 5, 10, 20, 50].map(n => [String(n), miss('linear', n), miss('cosine', n)]));
    expect(visits(10, 100).slice(0, 3)).toEqual([100, 90, 80]);
  });
  it('lands between the islands in one step', () => {
    const [x, y] = [0, 1].map(i => points.examples.reduce((s, e) => s + e.values[i], 0) / points.examples.length);
    const s = sample(points, { schedule: { name: 'linear', levels: 100 }, steps: 1, stir: 0, seed: 1 })[1].values;
    expect(Math.hypot(s[0] - x, s[1] - y)).toBeLessThan(0.05);
  });
  it('uses the noise and the levels that the exercises do', () => {
    expect(stepDown({ clean: [1], noise: [0.5], shares: [] }, { signal: 0.6, noise: 0.8 }, { signal: 0.8, noise: 0.6 }, 0, [])[0]).toBeCloseTo(1.1, 12);
  });
});
