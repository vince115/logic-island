import { describe, expect, it } from 'vitest';
import { DL07 } from '@/content/curriculum/content/DL07';
import { examplesOf, rightOf, shapeOfRows, type TrainingExplorer } from '@/lib/ml/learn';
import { datasetOf } from '@/lib/ml/lesson';
import { forward, type Activation } from '@/lib/ml/net';
import { clipped, drawNet, initLimit, layerSizes, lengthOf, meanGradient, train, type Init } from '@/lib/ml/train';

/* DL07's prose against the engine: the numbers its tables and sentences quote. The exercises' answers are recomputed by mlContentProblems. */
const ml = DL07.ml!, of = (id: string) => ml.explorers.find(e => e.id === id) as TrainingExplorer, x = of('dl07-x-zero'), rows = examplesOf(datasetOf(ml, x.dataset), x);
const four = (v: number) => Number(v.toFixed(4)), start = (hidden: number[], a: Activation, init: Init, seed = 1) => drawNet(shapeOfRows(['a', 'b'], hidden, a), init, seed);
const run = (hidden: number[], a: Activation, init: Init, rate: number, epochs: number, seed = 1, clip?: number) => train(start(hidden, a, init, seed), rows, 'entropy', { rate, batch: 20, epochs, seed, ...clip ? { clip } : {} });
const sizes = (hidden: number[], a: Activation, init: Init) => { const g = meanGradient(start(hidden, a, init), rows, 'entropy'), z = layerSizes(g); return { first: z[0], last: z[z.length - 1], ratio: z[z.length - 1] / z[0], length: lengthOf(g) }; };
const deep = Array<number>(8).fill(8), three = [8, 8, 8];

describe('DL07 says what the engine computes', () => {
  it('100 trays, 37 of them good', () => { expect([rows.length, rows.filter(r => r.t[0] === 1).length]).toEqual([100, 37]); });
  it('four neurons from zeros stay one neuron; from Xavier they part', () => {
    const at = (init: Init, a: Activation) => { const t = run([4], a, init, 0.5, 300), l = t.net.layers[0]; return [new Set(l.weights.map((r, i) => JSON.stringify([...r, l.bias[i]]))).size, four(t.losses[300]), rightOf(t.net, rows)]; };
    expect([at('zero', 'sigmoid'), at('zero', 'tanh'), at('xavier', 'sigmoid'), at('xavier', 'tanh')]).toEqual([[1, 0.6023, 48], [1, 0.659, 63], [4, 0.1467, 95], [4, 0.1453, 92]]);
    expect(run([4], 'tanh', 'zero', 0.5, 300).net.layers[0].weights.flat().every(w => w === 0)).toBe(true);
  });
  it('the gradient of every layer, before any training', () => {
    const s = [['sigmoid', 'xavier'], ['sigmoid', 'he'], ['tanh', 'xavier'], ['relu', 'he'], ['relu', 'large']].map(([a, i]) => sizes(deep, a as Activation, i as Init));
    expect([s[0].first.toExponential(2), s[1].first.toExponential(2)]).toEqual(['9.03e-8', '9.55e-7']);
    expect(s.slice(2).map(v => four(v.first))).toEqual([0.0033, 0.0433, 47.7795]);
    expect(s.map(v => four(v.last))).toEqual([0.1354, 0.1426, 0.0074, 0.324, 173.2087]);
    expect([Math.round(s[0].ratio / 1e4), Math.round(s[1].ratio / 1e4), ...s.slice(2).map(v => Number(v.ratio.toFixed(2)))]).toEqual([150, 15, 2.23, 7.48, 3.63]);
    expect([Math.round(s[4].length), sizes([8, 8], 'relu', 'large').length.toFixed(2)]).toEqual([918, '5.87']);
  });
  it('the ranges of Xavier and He', () => {
    expect([[2, 8], [8, 8], [300, 100]].map(([a, b]) => [four(initLimit('xavier', a, b)), four(initLimit('he', a, b))])).toEqual([[0.7746, 1.7321], [0.6124, 0.866], [0.1225, 0.1414]]);
  });
  it('three starts, 150 passes', () => {
    const at = (init: Init) => { const t = run(three, 'relu', init, 0.3, 150); return [...[0, 10, 50, 150].map(k => four(t.losses[k])), rightOf(t.net, rows)]; };
    expect([at('small'), at('he'), at('large')]).toEqual([[0.6931, 0.659, 0.659, 0.659, 63], [0.6881, 0.4315, 0.0748, 0.0098, 99], [3.8194, 0.5293, 0.4882, 0.0465, 98]]);
    // Where a network that says the same of every tray stops: the entropy of 37 good trays in 100.
    expect(four(-(0.37 * Math.log(0.37) + 0.63 * Math.log(0.63)))).toBe(0.659);
  });
  // One test a start: eight trainings each, so that no single test comes near the time limit.
  const overSeeds = (init: Init) => [1, 2, 3, 4, 5, 6, 7, 8].map(seed => { const t = run(three, 'relu', init, 0.3, 150, seed); return { first: t.losses[0], last: four(t.losses[150]), right: rightOf(t.net, rows) }; });
  it('the seeds 1 to 8, from small weights: every one stops at 0.659', () => { expect(overSeeds('small').map(r => r.last)).toEqual(Array<number>(8).fill(0.659)); });
  it('the seeds 1 to 8, from He: at least 99 trays right', () => { expect(Math.min(...overSeeds('he').map(r => r.right))).toBe(99); });
  it('the seeds 1 to 8, from large weights: where they begin and how many trays they get right', () => {
    const large = overSeeds('large');
    expect([Math.min(...large.map(r => r.first)).toFixed(1), Math.max(...large.map(r => r.first)).toFixed(1)]).toEqual(['2.4', '15.3']);
    expect(large.map(r => r.right).sort((a, b) => a - b)).toEqual([92, 98, 98, 99, 99, 99, 100, 100]);
  });
  it('clipping: the arrow keeps its direction, and the first steps stay short', () => {
    expect([clipped({ weights: [[[3, 4]]], bias: [[0]] }, 1).weights[0][0].map(four), clipped({ weights: [[[3, 4]]], bias: [[0]] }, 10).weights[0][0]]).toEqual([[0.6, 0.8], [3, 4]]);
    const at = (clip?: number) => { const t = run(three, 'relu', 'large', 1, 150, 1, clip); return [...[1, 10, 150].map(k => four(t.losses[k])), rightOf(t.net, rows)]; };
    expect([at(), at(1), at(0.5)]).toEqual([[0.6726, 0.6603, 0.659, 63], [1.1065, 0.5522, 0.0126, 100], [0.7843, 0.6106, 0.0252, 98]]);
    // Without clipping the ReLUs are dead soon: some layer sends 0 for every tray, so every tray gets the same answer.
    const dead = (epochs: number, clip?: number) => { const net = run(three, 'relu', 'large', 1, epochs, 1, clip).net, outs = rows.map(r => forward(net, r.x)); return [three.some((_, l) => outs.every(o => o.layers[l].answers.every(v => v === 0))), new Set(outs.map(o => o.output[0])).size === 1]; };
    expect([dead(5), dead(150), dead(150, 1)]).toEqual([[true, true], [true, true], [false, false]]);
  });
});
