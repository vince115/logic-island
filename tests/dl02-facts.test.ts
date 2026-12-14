import { describe, expect, it } from 'vitest';
import { DL01 } from '@/content/curriculum/content/DL01';
import { DL02 } from '@/content/curriculum/content/DL02';
import { throughLayers, type ActivationExplorer, type NetworkExplorer } from '@/lib/ml/deep';
import { activate, asOneLayer, crossEntropy, forward, meanSquaredError, parameterCount, scoresLoss, slopeOf, softmax, type Activation, type NetSpec } from '@/lib/ml/net';

/* DL02's prose against the engine: the numbers its tables and sentences quote. The exercises' answers are recomputed by mlContentProblems. */
const four = (v: number) => Number(v.toFixed(4)), three = (v: number) => Number(v.toPrecision(3));
const { scores } = DL02.ml!.explorers.find(e => e.id === 'dl02-x-softmax') as ActivationExplorer;
const cafe = (DL01.ml!.explorers.find(e => e.id === 'dl01-x-cafe') as NetworkExplorer).nets[0].net, straight: NetSpec = { ...cafe, layers: cafe.layers.map(l => ({ ...l, activation: 'identity' })) };

describe('DL02 says what the engine computes', () => {
  it('the café without its ReLU is 15t + 15h + 45, three parameters', () => {
    const flat = asOneLayer(straight)!;
    expect([flat.weights, flat.bias, parameterCount(cafe), flat.weights[0].length + flat.bias.length]).toEqual([[[15, 15]], [45], 9, 3]);
    expect(asOneLayer(cafe)).toBeUndefined();
    expect([forward(cafe, [-4, 0]).output, forward(straight, [-4, 0]).output]).toEqual([[25], [-15]]);
  });
  it('the slopes of the four functions', () => {
    const row = (z: number) => (['sigmoid', 'tanh', 'relu', 'gelu'] as const).map(k => four(slopeOf(k, z)));
    expect([row(0), row(2), row(4), row(-2)]).toEqual([[0.25, 1, 0, 0.5], [0.105, 0.0707, 1, 1.0852], [0.0177, 0.0013, 1, 1.0005], [0.105, 0.0707, 0, -0.0852]]);
  });
  it('the ranges: GELU goes down to about −0.17, the others as the table says', () => {
    const at = Array.from({ length: 1201 }, (_, i) => -6 + i / 100), least = (k: Activation) => Math.min(...at.map(z => activate(k, z))), most = (k: Activation) => Math.max(...at.map(z => activate(k, z)));
    expect(least('gelu').toFixed(2)).toBe('-0.17'); expect(least('relu')).toBe(0);
    expect([least('sigmoid') > 0, most('sigmoid') < 1, least('tanh') > -1, most('tanh') < 1]).toEqual([true, true, true, true]);
    // The quiz: at 8 a sigmoid answers 0.9997 with a slope of 0.0003.
    expect([four(activate('sigmoid', 8)), four(slopeOf('sigmoid', 8))]).toEqual([0.9997, 0.0003]);
  });
  it('a slope through five and ten layers', () => {
    const row = (k: Activation, z: number) => [1, 5, 10].map(n => three(throughLayers(slopeOf(k, z), n)));
    expect([row('sigmoid', 0), row('tanh', 1), row('relu', 1)]).toEqual([[0.25, 0.000977, 9.54e-7], [0.42, 0.0131, 0.000171], [1, 1, 1]]);
    expect([four(slopeOf('gelu', 1)), four(throughLayers(slopeOf('gelu', 1), 10))]).toEqual([1.0833, 2.2261]);
    // The third exercise: "a hundred and fifty times" between z of 0.5 and of 1.
    const gap = throughLayers(slopeOf('tanh', 0.5), 8) / throughLayers(slopeOf('tanh', 1), 8); expect(gap).toBeGreaterThan(145); expect(gap).toBeLessThan(155);
  });
  it('the three animals: powers of e, shares, losses, a shift and a doubling', () => {
    const s = scores!.start, e = s.map(Math.exp);
    expect([s, e.map(four), four(e.reduce((a, b) => a + b)), softmax(s).map(four)]).toEqual([[2, 1, -1], [7.3891, 2.7183, 0.3679], 10.4752, [0.7054, 0.2595, 0.0351]]);
    expect([0, 2].map(t => scoresLoss(s, t).toFixed(3))).toEqual(['0.349', '3.349']);
    softmax(s.map(v => v + 10)).forEach((p, i) => expect(p).toBeCloseTo(softmax(s)[i], 12));
    expect(four(softmax(s.map(v => 2 * v))[0])).toBe(0.8789);
    // Two classes: a softmax with one score fixed at 0 is a sigmoid.
    for (const z of [-3, 0, 1.5]) expect(softmax([z, 0])[0]).toBeCloseTo(activate('sigmoid', z), 12);
  });
  it('the mean squared error, and the two losses of a yes-or-no answer', () => {
    expect(four(meanSquaredError([28, 35, 20], [30, 30, 20]))).toBe(9.6667);
    const row = (z: number) => { const p = activate('sigmoid', z); return [p, 2 * (p - 1) * slopeOf('sigmoid', z), p - 1].map(three); };
    expect([row(-4), row(0), row(4)]).toEqual([[0.018, -0.0347, -0.982], [0.5, -0.25, -0.5], [0.982, -0.000635, -0.018]]);
    // The slopes above are the losses' own, by central differences.
    for (const z of [-4, 0, 4]) { const h = 1e-5, of = (f: (p: number) => number) => (f(activate('sigmoid', z + h)) - f(activate('sigmoid', z - h))) / (2 * h); expect(of(p => (p - 1) ** 2)).toBeCloseTo(row(z)[1], 3); expect(of(crossEntropy)).toBeCloseTo(row(z)[2], 3); }
    expect(three(crossEntropy(0.6))).toBe(0.511);
  });
});
