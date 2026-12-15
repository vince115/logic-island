import { describe, expect, it } from 'vitest';
import { mulberry32 } from '@/lib/llm/prng';
import { accumulated, afterPass, beginning, comparedWith, forgetting, rateAt, resumed, runProblems, type Kept, type RunSpec, type State } from '@/lib/ml/checkpoint';
import { drawNet, meanGradient, updated, type Example } from '@/lib/ml/train';

const next = mulberry32(21), table: Example[] = Array.from({ length: 72 }, () => { const x = [Math.round((2 * next() - 1) * 100) / 100, Math.round((2 * next() - 1) * 100) / 100]; return { x, t: [x[0] * x[0] + x[1] * x[1] < 0.5 ? 1 : 0] }; });
const learned = table.slice(0, 48), held = table.slice(48), rows = { learned, held };
const net = (seed: number) => drawNet({ inputs: ['a', 'b'], hidden: [8], activation: 'tanh', outputs: 1, loss: 'entropy' }, 'xavier', seed);
const spec: RunSpec = { rate: 0.2, half: 10, momentum: 0.9, batch: 8, epochs: 30, seed: 5 };
const ALL: Kept = { optim: true, sched: true, rng: true }, STARTS = Array.from({ length: 16 }, (_, i) => i + 1);

describe('a training whose whole state is data', () => {
  it('takes the steps of SGD with momentum, at a rate that halves', () => {
    expect([0, 9, 10, 19, 20].map(p => rateAt(spec, p))).toEqual([0.2, 0.2, 0.1, 0.1, 0.05]);
    // Every row at once: no order is drawn, and two passes are two steps that can be written out.
    const whole = { ...spec, batch: 48, half: 1 }, a = net(1), g1 = meanGradient(a, learned, 'entropy'), one = afterPass(beginning(a), learned, whole);
    expect(one.net).toEqual(updated(a, g1, 0.2)); expect(one).toMatchObject({ passes: 1, drawn: 0 });
    const g2 = meanGradient(one.net, learned, 'entropy'), two = afterPass(one, learned, whole), v = 0.9 * g1.weights[0][3][1] + g2.weights[0][3][1];
    expect(two.speed.weights[0][3][1]).toBeCloseTo(v, 14); expect(two.net.layers[0].weights[3][1]).toBeCloseTo(one.net.layers[0].weights[3][1] - 0.1 * v, 14);
  });
  it('comes back from a file as it was, and changes nothing it was given', () => {
    let s: State = beginning(net(2)); for (let k = 0; k < 7; k++) s = afterPass(s, learned, spec);
    const file = JSON.stringify(s), after = afterPass(s, learned, spec);
    expect(JSON.stringify(s)).toBe(file); expect(afterPass(JSON.parse(file) as State, learned, spec)).toEqual(after);
  });
  it('forgets what was not saved, and only that', () => {
    let s: State = beginning(net(2)); for (let k = 0; k < 3; k++) s = afterPass(s, learned, spec);
    expect(forgetting(s, ALL)).toEqual(s); expect(s.drawn).toBe(3 * 47);
    expect(forgetting(s, { ...ALL, optim: false })).toEqual({ ...s, speed: beginning(s.net).speed });
    expect(forgetting(s, { ...ALL, sched: false })).toEqual({ ...s, passes: 0 });
    expect(forgetting(s, { ...ALL, rng: false })).toEqual({ ...s, drawn: 0 });
  });
});

describe('going on from a checkpoint', () => {
  it.each([5, 15, 25])('with everything saved after pass %i it is the same training to the last bit, from 16 starts', cut => {
    for (const seed of STARTS) { const r = resumed(net(seed), rows, { ...spec, seed }, cut, ALL); expect(r.again).toEqual(r.whole); expect(r).toMatchObject({ first: 0, gap: 0 }); expect(r.whole).toHaveLength(31); }
  });
  it.each(['optim', 'sched', 'rng'] as const)('without %s it is another training, from every start', part => {
    for (const seed of STARTS) {
      const r = resumed(net(seed), rows, { ...spec, seed }, 15, { ...ALL, [part]: false });
      expect(r.first, String(seed)).toBe(16); expect(r.gap).toBeGreaterThan(0.005); expect(r.again.slice(0, 16)).toEqual(r.whole.slice(0, 16));
    }
  });
  it('a schedule that was not saved shows only where the rate would have fallen', () => {
    for (const seed of STARTS) expect(resumed(net(seed), rows, { ...spec, seed }, 5, { ...ALL, sched: false }).first).toBe(11);
  });
  it('is no proof of a worse result: without the schedule most starts end better here', () => {
    // More learning at the first rate. On other rows some starts end worse; a lesson that says so shows it on its own table.
    const better = STARTS.filter(seed => { const r = resumed(net(seed), rows, { ...spec, seed }, 15, { ...ALL, sched: false }); return r.again[30] < r.whole[30] - 0.005; });
    expect(better.length).toBeGreaterThan(8);
  });
  it('refuses what cannot be run', () => {
    expect(runProblems(spec, 48)).toEqual([]);
    for (const bad of [{ rate: 0 }, { half: 0 }, { half: 1.5 }, { momentum: 1 }, { momentum: -0.1 }, { batch: 0 }, { batch: 49 }, { epochs: 0 }, { seed: -1 }]) expect(runProblems({ ...spec, ...bad }, 48), JSON.stringify(bad)).toHaveLength(1);
    for (const cut of [0, 30, 2.5]) expect(() => resumed(net(1), rows, spec, cut, ALL)).toThrow('1…29');
  });
});

describe('a batch in parts', () => {
  const a = net(1), compare = (n: number, size: number, how: 'none' | 'parts' | 'rows') => { const part = learned.slice(0, n); return comparedWith(meanGradient(a, part, 'entropy'), accumulated(a, part, size, how)); };
  it('parts of one size: not divided it is as many times the whole as there are parts, divided it is the whole', () => {
    for (const [n, size, parts] of [[12, 4, 3], [12, 3, 4], [48, 8, 6]]) {
      expect(compare(n, size, 'none').times).toBeCloseTo(parts, 12);
      for (const how of ['parts', 'rows'] as const) { expect(compare(n, size, how).times).toBeCloseTo(1, 12); expect(compare(n, size, how).off).toBeLessThan(1e-12); }
    }
  });
  it('a smaller last part: dividing by the parts is wrong, by the rows is right', () => {
    for (const [n, size] of [[10, 4], [9, 8]]) { expect(compare(n, size, 'parts').off).toBeGreaterThan(0.1); expect(compare(n, size, 'rows').off).toBeLessThan(1e-12); }
  });
  it('one part is the batch itself', () => { for (const how of ['none', 'parts', 'rows'] as const) expect(compare(8, 8, how)).toEqual({ times: 1, off: 0 }); });
  it('refuses a part of no rows', () => { for (const size of [0, 1.5, 49]) expect(() => accumulated(a, learned, size, 'rows')).toThrow('1…48'); });
});
