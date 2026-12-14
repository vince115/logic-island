import { describe, expect, it } from 'vitest';
import { mulberry32 } from '@/lib/llm/prng';
import { guess, levelsOf, sample, type Source } from '@/lib/ml/diffusion';
import { bell, crossings, detour, lengthOf, pairsOf, pairVelocity, pathOf, randomPairs, unwarp, warp, warpedDensity, WAYS, type Layer, type Pair } from '@/lib/ml/flow';
import { generateExplorerProblems, generateQueryValue, missOf, waysFrom, type FlowExplorer, type GenerateQuery, type WarpExplorer } from '@/lib/ml/generate';
import { normal } from '@/lib/ml/strict';

/* ENG-GEN3 (GE5, docs/curriculum/GEN2_GENERATIVE_ENGINES.md §6): invertible changes of a number, and flows on the plane. */
const humps: Layer[] = [{ scale: 3, shift: 0 }, { bend: -1, below: 0.3, above: 1 }, { bend: 1, below: 1, above: 0.3 }];
const points = [[1.2, 0.4], [-1, 1.1], [0.1, -1.4]].flatMap((h, kind) => [-0.15, 0, 0.15].map(d => ({ kind, at: [h[0] + d, h[1] - d / 2] as [number, number] })));
const source: Source = { spread: 0.1, examples: points.map(p => ({ kind: p.kind, values: p.at })) };
const none = () => { throw new Error('no dataset'); };
const value = (q: GenerateQuery) => { const v = generateQueryValue(q, none); return v.type === 'number' ? v.value : NaN; };

describe('an invertible change', () => {
  it('comes back to where it started, whatever the layers', () => {
    for (let k = 0; k <= 3; k++) for (let z = -3; z <= 3; z += 0.25) expect(unwarp(humps.slice(0, k), warp(humps.slice(0, k), z).value)).toBeCloseTo(z, 12);
    expect(unwarp([{ scale: 2, shift: 1 }], 5)).toBe(2);
  });
  it('knows its slope: the same as two runs a little apart', () => {
    for (let z = -2.95; z < 3; z += 0.3) expect(warp(humps, z).slope).toBeCloseTo((warp(humps, z + 1e-6).value - warp(humps, z - 1e-6).value) / 2e-6, 6);
  });
  it('leaves a density whose whole area is 1, and the share between two places is what it was', () => {
    const area = (layers: Layer[], from: number, to: number) => { const n = 40_000, w = (to - from) / n; let sum = 0; for (let i = 0; i < n; i++) sum += warpedDensity(layers, from + (i + 0.5) * w) * w; return sum; };
    for (let k = 0; k <= 3; k++) expect(area(humps.slice(0, k), -20, 20)).toBeCloseTo(1, 4);
    expect(area(humps, warp(humps, -0.7).value, warp(humps, 1.3).value)).toBeCloseTo(area([], -0.7, 1.3), 4);
    expect(bell(0)).toBeCloseTo(1 / Math.sqrt(2 * Math.PI), 12);
  });
});

describe('flows', () => {
  it('a step of the first flow is an Euler step along noise − clean', () => {
    const x = sample(source, { schedule: { name: 'straight', levels: 100 }, steps: 4, stir: 0, seed: 3 }), at = levelsOf({ name: 'straight', levels: 100 })[75], g = guess(source, x[1].values, at);
    x[2].values.forEach((v, i) => expect(v).toBeCloseTo(x[1].values[i] - 0.25 * (g.noise[i] - g.clean[i]), 10));
  });
  it('the velocity of one pair is its noise less its end, and of two it leans to the nearer line', () => {
    const a: Pair = { noise: [2, 0], end: [0, 0] }, b: Pair = { noise: [0, 2], end: [0, -2] };
    expect(pairVelocity([a], [5, 5], 0.5)).toEqual([2, 0]);
    expect(pairVelocity([a, b], [1, 0], 0.5).map(v => Math.round(v * 1e6) / 1e6)).toEqual([2, 0]);
    expect(pairVelocity([a, b], [0.5, 0], 0.5)).toEqual([1, 2]);
  });
  it('starts every way from the noise of the seed', () => {
    const next = mulberry32(9), start = [normal(next), normal(next)], pairs = pairsOf(source, 40);
    for (const way of WAYS) { const path = pathOf(source, pairs, way, 5, 9); expect(path).toHaveLength(6); path[0].forEach((v, i) => expect(v, way).toBeCloseTo(start[i], 2)); }
  });
  it('measures a way and counts crossings', () => {
    expect(lengthOf([[0, 0], [3, 4], [3, 0]])).toEqual({ walked: 9, apart: 3 });
    expect(detour([[[0, 0], [3, 4], [3, 0]], [[0, 0], [1, 0]]])).toBe(2.5);
    const line = (a: number[], b: number[]): Pair => ({ noise: a, end: b });
    expect(crossings([line([0, 0], [2, 2]), line([0, 2], [2, 0]), line([3, 0], [3, 2])])).toBe(1);
  });
  // What GEN06 says, on other points than the lesson's: each claim for five seeds.
  it.each([1, 100, 200, 300, 400])('from seed %s: pairs made by the flow hardly cross, the ways are straight, and one step is enough', seed => {
    const pairs = pairsOf(source), run = (way: (typeof WAYS)[number], steps: number) => waysFrom(source, pairs, way, steps, seed);
    // Sixty lines: of a dozen, chance decides too much.
    expect(crossings(pairsOf(source, 60, seed)) * 4).toBeLessThan(crossings(randomPairs(source, 60, seed)));
    expect(detour(run('rectified', 20))).toBeLessThan(1.03); expect(detour(run('flow', 20))).toBeGreaterThan(1.2); expect(detour(run('ddpm', 20))).toBeGreaterThan(5);
    expect(missOf(source, run('rectified', 1)) * 3).toBeLessThan(missOf(source, run('flow', 1)));
  });
});

describe('in a lesson', () => {
  const warped: WarpExplorer = { type: 'warp', id: 'w', title: 't', description: 'd', views: ['map', 'density'], layers: humps.map((layer, i) => ({ label: `l${i}`, layer })), start: 0.5 };
  const flow: FlowExplorer = { type: 'flow', id: 'f', title: 't', description: 'd', views: ['lines', 'paths', 'counts'], source: { points, kinds: ['a', 'b', 'c'] }, spread: 0.1, ways: ['flow', 'rectified'], steps: [10, 1], seed: 1 };
  const problems = (x: WarpExplorer | FlowExplorer) => generateExplorerProblems(x, none).join('; ');
  it('accepts sound explorers and says what is wrong with others', () => {
    expect([problems(warped), problems(flow)]).toEqual(['', '']);
    expect(problems({ ...warped, layers: [{ label: 'x', layer: { scale: -1, shift: 0 } }] })).toMatch(/slopes are above 0/);
    expect(problems({ ...warped, layers: [] })).toMatch(/needs layers/); expect(problems({ ...warped, start: 9 })).toMatch(/within ±3/);
    expect(problems({ ...flow, ways: [] })).toMatch(/distinct ways/); expect(problems({ ...flow, steps: [101] })).toMatch(/no more than there are levels/); expect(problems({ ...flow, views: [] })).toMatch(/distinct views/);
    expect(problems({ ...flow, source: { points: [{ at: [9, 0], kind: 0 }, { at: [0, 0], kind: 0 }], kinds: ['a'] } })).toMatch(/within ±3/);
  });
  it('answers its queries, and refuses what has no answer', () => {
    expect(value({ of: 'warped', layers: [{ scale: 2, shift: 1 }], z: 0, what: 'value' })).toBe(1); expect(value({ of: 'warped', layers: humps, z: 1, what: 'slope' })).toBeCloseTo(0.9, 12);
    expect(value({ of: 'warped', layers: [{ scale: 2, shift: 1 }], z: 0, what: 'density' })).toBeCloseTo(0.39894228 / 2, 7);
    expect(value({ of: 'unwarped', layers: [{ scale: 2, shift: 1 }], x: 5 })).toBe(2); expect(value({ of: 'flowed', x: 1, velocity: 2, time: 0.25 })).toBe(0.5);
    const explorer = { source: flow.source, spread: 0.1, seed: 1 };
    expect(value({ of: 'way', explorer, way: 'rectified', steps: 1, what: 'miss' })).toBeLessThan(value({ of: 'way', explorer, way: 'flow', steps: 1, what: 'miss' }));
    expect(value({ of: 'way', explorer, way: 'flow', steps: 10, what: 'detour' })).toBeGreaterThan(1);
    for (const q of [{ of: 'warped', layers: [{ scale: 0, shift: 1 }], z: 0, what: 'value' }, { of: 'flowed', x: 1, velocity: 2, time: 0 }, { of: 'way', explorer, way: 'flow', steps: 0, what: 'miss' }] as GenerateQuery[]) expect(() => value(q)).toThrow();
  });
});
