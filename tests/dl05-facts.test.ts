import { describe, expect, it } from 'vitest';
import { DL05 } from '@/content/curriculum/content/DL05';
import type { BackpropExplorer } from '@/lib/ml/learn';
import { forward } from '@/lib/ml/net';
import { backprop, meanGradient, meanLoss, measuredGradient, updated, workOfSizes, type Gradient } from '@/lib/ml/train';

/* DL05's prose against the engine: the numbers its tables and sentences quote. The exercises' answers are recomputed by mlContentProblems. */
const of = (id: string) => DL05.ml!.explorers.find(e => e.id === id) as BackpropExplorer, four = (v: number) => Number(v.toFixed(4)) + 0;
const { net: robot, rows: trips } = of('dl05-x-passes'), { net: late, rows: lates } = of('dl05-x-check');
const flat = (g: Gradient) => g.weights.flatMap((l, i) => l.flatMap((r, j) => [...r, g.bias[i][j]]));
const run = (rate: number, steps: number) => { let net = robot; for (let i = 0; i < steps; i++) net = updated(net, meanGradient(net, trips, 'squared'), rate); return net; };

describe('DL05 says what the engine computes', () => {
  it('the first trip: sums, answer, signals and nine gradients', () => {
    const b = backprop(robot, trips[0], 'squared');
    expect([b.run.layers[0].sums, b.run.output, b.loss, b.signals]).toEqual([[2, -2], [5], 1, [[4, 0], [2]]]);
    expect(flat(b.gradient).map(four)).toEqual([4, 8, 4, 0, 0, 0, 4, 0, 2]);
  });
  it('the second trip, and the mean of the two', () => {
    const b = backprop(robot, trips[1], 'squared'), mean = meanGradient(robot, trips, 'squared');
    expect([b.run.output, b.gradient.weights[0][0], mean.weights[0][0].map(four), meanLoss(robot, trips, 'squared')]).toEqual([[11], [-24, -8], [-10, 0], 2.5]);
  });
  it('three learning rates, and the two neurons that die at 0.05', () => {
    const losses = (rate: number) => [1, 10, 100].map(n => four(meanLoss(run(rate, n), trips, 'squared')));
    expect([losses(0.001), losses(0.01), losses(0.05)]).toEqual([[2.2796, 1.2502, 0.0644], [1.1084, 0.0509, 0], [17.9345, 38.3326, 20.25]]);
    expect(trips.map(r => four(forward(run(0.01, 100), r.x).output[0]))).toEqual([4, 13]);
    const dead = run(0.05, 100);
    expect(trips.map(r => forward(dead, r.x)).map(f => [f.layers[0].answers, f.output[0].toFixed(1)])).toEqual([[[0, 0], '8.5'], [[0, 0], '8.5']]);
  });
  it('the entropy net: p − t, and the check that a slip cannot pass', () => {
    const b = backprop(late, lates[3], 'entropy');
    expect([four(backprop(late, lates[0], 'entropy').run.output[0]), four(b.run.output[0]), four(b.signals[1][0]), four(b.signals[0][0]), four(b.loss)]).toEqual([0.6817, 0.929, -0.071, -0.0256, 0.0736]);
    const places = late.layers.flatMap((l, layer) => l.weights.flatMap((r, neuron) => [...r.keys(), -1].map(input => ({ layer, neuron, input }))));
    const wrong = (slip: boolean) => { const g = meanGradient(late, lates, 'entropy', slip); return places.filter(p => { const ours = p.input < 0 ? g.bias[p.layer][p.neuron] : g.weights[p.layer][p.neuron][p.input]; return Math.abs(ours - measuredGradient(late, lates, 'entropy', p)) > 1e-6; }).length; };
    expect([places.length, wrong(false), wrong(true)]).toEqual([9, 0, 6]);
  });
  it('the multiplications of three networks', () => {
    expect(workOfSizes([2, 2, 1])).toEqual({ forward: 6, backward: 8, measured: 108, parameters: 9 });
    const wide = workOfSizes([2, 100, 1]), digits = workOfSizes([784, 100, 10]);
    expect([wide, Math.round(wide.measured / (wide.forward + wide.backward))]).toEqual([{ forward: 300, backward: 400, measured: 240600, parameters: 401 }, 344]);
    expect([digits.parameters, digits.forward + digits.backward, digits.measured]).toEqual([79510, 159800, 12626188000]);
  });
});
