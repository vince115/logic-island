import { describe, expect, it } from 'vitest';
import { GEN06 } from '@/content/curriculum/content/GEN06';
import { shownNumber } from '@/lib/ml/chart';
import { bell, crossings, detour, pairsOf, randomPairs, unwarp, warp, warpedDensity, type Way } from '@/lib/ml/flow';
import { missOf, sourceOf, waysFrom, type FlowExplorer, type WarpExplorer } from '@/lib/ml/generate';
import { tableAt, textOf } from './support/lesson-facts';

/* GEN06's prose and tables, worked out again by the engine the page runs. */
const explorers = GEN06.ml!.explorers, layers = (explorers[0] as WarpExplorer).layers.map(l => l.layer), source = sourceOf(explorers[2] as FlowExplorer), prose = textOf(GEN06), pairs = pairsOf(source);
const three = (v: number) => shownNumber(v, 1).replace('-', '−'), run = (way: Way, steps: number, seed = 1) => waysFrom(source, pairs, way, steps, seed);

describe('GEN06', () => {
  it('takes numbers through the layers and back', () => {
    expect(tableAt(GEN06, 'gen06-invertible', 0)).toEqual([-1, 0, 0.2, 1].map(z => [z, warp(layers.slice(0, 1), z).value, warp(layers, z).value, unwarp(layers, warp(layers, z).value)].map(three)));
  });
  it('has the densities', () => {
    expect(tableAt(GEN06, 'gen06-change', 0)).toEqual([0, 0.5, 1, 1.5].map(z => { const at = warp(layers, z); return [z, bell(z), at.slope, at.value, warpedDensity(layers, at.value)].map(three); }));
    expect(warpedDensity(layers, 0)).toBeLessThan(warpedDensity(layers, warp(layers, 0.5).value)); // two humps
  });
  it('counts the crossings of seed 1, and finds fewer after pairing again for other seeds', () => {
    expect(prose).toContain(`相交了 ${crossings(randomPairs(source, 12, 1))} 次`); expect(prose).toContain(`只相交 ${crossings(pairsOf(source, 12, 1))} 次`);
    for (const seed of [2, 3, 4, 5, 100, 200, 300, 400]) expect(crossings(pairsOf(source, 12, seed)) * 2, `${seed}`).toBeLessThan(crossings(randomPairs(source, 12, seed)));
  });
  it('has how far each way goes', () => {
    expect(tableAt(GEN06, 'gen06-rectified', 0).map(r => r[1])).toEqual((['ddpm', 'ddim', 'flow', 'rectified'] as const).map(w => three(detour(run(w, 10)))));
  });
  it('has the table of steps', () => {
    expect(tableAt(GEN06, 'gen06-steps', 0)).toEqual([1, 2, 3, 5, 10, 50].map(n => [String(n), ...(['flow', 'rectified', 'ddim'] as const).map(w => three(missOf(source, run(w, n))))]));
  });
  // The lesson's claims, for other noises than the table's.
  it.each([100, 200, 300, 400])('says what holds from seed %s too', seed => {
    const miss = (way: Way, steps: number) => missOf(source, run(way, steps, seed));
    expect(miss('rectified', 1) * 3).toBeLessThan(miss('flow', 1)); for (const n of [2, 3]) expect(miss('flow', n)).toBeLessThan(miss('ddim', n));
    expect(miss('rectified', 50)).toBeGreaterThan(miss('flow', 50)); expect(detour(run('flow', 10, seed))).toBeGreaterThan(detour(run('ddim', 10, seed)));
  });
});
