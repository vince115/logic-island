import { describe, expect, it } from 'vitest';
import { DL01 } from '@/content/curriculum/content/DL01';
import { labelledRows, type NetworkExplorer } from '@/lib/ml/deep';
import { datasetOf } from '@/lib/ml/lesson';
import { forward, parameterCount, saysOf, separable, type NetLayer, type NetSpec } from '@/lib/ml/net';

/* DL01's prose against the engine: the numbers its tables and sentences quote. The exercises' answers are recomputed by mlContentProblems. */
const ml = DL01.ml!, d = datasetOf(ml, 'dl01-flat'), nets = (id: string) => (ml.explorers.find(e => e.id === id) as NetworkExplorer).nets.map(n => n.net);
const [one, stairs] = nets('dl01-x-stairs'), [cafe] = nets('dl01-x-cafe'), corners = [[0, 0], [0, 1], [1, 0], [1, 1]];
const neuron = (weights: number[], bias: number): NetSpec => ({ inputs: weights.map((_, i) => `x${i}`), layers: [{ weights: [weights], bias: [bias], activation: 'step' }] });
const says = (net: NetSpec) => corners.map(x => saysOf(forward(net, x).output)), labels = (t: string) => labelledRows(d, ['a', 'b'], t).map(p => p.label);

describe('DL01 says what the engine computes', () => {
  it('closing early: three forecasts, and the same rule as a threshold of 9', () => {
    const shop = neuron([1, 2], -9), run = (x: number[]) => { const { layers: [l] } = forward(shop, x); return [l.sums[0], l.answers[0]]; };
    expect([run([5, 1]), run([5, 3]), run([8, 0])]).toEqual([[-2, 0], [2, 1], [-1, 0]]);
    for (let wind = 0; wind <= 12; wind++) for (let rain = 0; rain <= 8; rain++) expect(run([wind, rain])[1]).toBe(wind + 2 * rain >= 9 ? 1 : 0);
    // The quiz: −6 closes on more days, −12 on fewer.
    const days = (bias: number) => Array.from({ length: 63 }, (_, i) => forward(neuron([1, 2], bias), [i % 9, Math.floor(i / 9)]).output[0]).reduce((a, b) => a + b);
    expect([days(-6) > days(-9), days(-12) < days(-9)]).toEqual([true, true]);
  });
  it('the safe, the bell and the light: the table, the weights given, and which a line can part', () => {
    expect([labels('safe'), labels('bell'), labels('lamp')]).toEqual([[0, 0, 0, 1], [0, 1, 1, 1], [0, 1, 1, 0]]);
    expect([says(neuron([1, 1], -1.5)), says(neuron([1, 1], -0.5))]).toEqual([labels('safe'), labels('bell')]);
    expect(['safe', 'bell', 'lamp'].map(t => separable(labelledRows(d, ['a', 'b'], t)))).toEqual([true, true, false]);
  });
  it('nothing on the sliders gets more than three rows of the light right, and three can be reached', () => {
    const { range } = (ml.explorers[0] as NetworkExplorer).neuron!, at = Array.from({ length: Math.round((range.max - range.min) / range.step) + 1 }, (_, i) => range.min + i * range.step), lamp = labels('lamp');
    let best = 0; for (const a of at) for (const b of at) for (const c of at) best = Math.max(best, says(neuron([a, b], c)).filter((s, i) => s === lamp[i]).length);
    expect(best).toBe(3);
  });
  it('the two layers: every hidden answer, the output’s sum, and the light', () => {
    expect(corners.map(x => { const { layers: [h, o], output } = forward(stairs, x); return [...h.answers, o.sums[0], ...output]; })).toEqual([[0, 0, -1, 0], [1, 0, 0, 1], [1, 0, 0, 1], [1, 1, -1, 0]]);
    expect(says(stairs)).toEqual(labels('lamp')); expect(says(one)).not.toEqual(labels('lamp'));
  });
  it('the café: three degrees warmer on a holiday, an ordinary working day, and its nine parameters', () => {
    const { layers: [h, o], output } = forward(cafe, [3, 1]);
    expect([h.sums, h.answers, o.sums, output]).toEqual([[5, -3], [5, 0], [90], [90]]);
    expect([forward(cafe, [0, 0]).layers[0].sums, forward(cafe, [0, 0]).output]).toEqual([[0, -1], [40]]);
    expect(parameterCount(cafe)).toBe(9);
  });
  it('counts of parameters', () => {
    const count = (...sizes: number[]) => sizes.slice(1).reduce((n, size, i) => n + size * sizes[i] + size, 0);
    const small = (...sizes: number[]): NetSpec => ({ inputs: Array.from({ length: sizes[0] }, (_, i) => `x${i}`), layers: sizes.slice(1).map((n, i): NetLayer => ({ weights: Array.from({ length: n }, () => Array(sizes[i]).fill(1)), bias: Array(n).fill(0), activation: 'relu' })) });
    // The formula is the engine's, on sizes the engine takes; the prose's networks are larger than it draws.
    for (const s of [[2, 2, 1], [4, 6, 3], [4, 6, 6, 3], [8, 5]]) expect(count(...s)).toBe(parameterCount(small(...s)));
    expect([count(784, 128), count(128, 10), count(784, 128, 10)]).toEqual([100480, 1290, 101770]);
    expect([count(8, 5), count(10, 20, 2), count(10, 40, 2)]).toEqual([45, 262, 522]);
  });
});
