import { describe, expect, it } from 'vitest';
import { mulberry32 } from '@/lib/llm/prng';
import { forward, parameterCount, type Activation, type NetSpec } from '@/lib/ml/net';
import { backprop, clipped, drawKept, drawNet, dropping, droppedGradient, initLimit, INITS, layerSizes, lengthOf, lossProblems, lowestAt, meanGradient, meanLoss, measuredGradient, shapeProblems, train, training, trainProblems, updated, withDecay, workOf, type Example, type Kept, type Loss, type Place, type TrainSpec } from '@/lib/ml/train';

// DE3 and DE4 (docs/curriculum/DL2A_GRAPH_TRAINING_ENGINE.md)
const XOR: Example[] = [[0, 0], [0, 1], [1, 0], [1, 1]].map(x => ({ x, t: [x[0] ^ x[1]] }));
const placesOf = (net: NetSpec): Place[] => net.layers.flatMap((l, layer) => l.weights.flatMap((r, neuron) => [-1, ...r.keys()].map(input => ({ layer, neuron, input }))));
/** The largest gap between a gradient and the one measured by differences. */
const gap = (net: NetSpec, rows: Example[], loss: Loss, g = meanGradient(net, rows, loss)) => Math.max(...placesOf(net).map(p => Math.abs(measuredGradient(net, rows, loss, p) - (p.input < 0 ? g.bias[p.layer][p.neuron] : g.weights[p.layer][p.neuron][p.input]))));

describe('backpropagation', () => {
  it('gives what is worked out by hand', () => {
    // z = 2·1 − 1·2 + 1 = 1, relu 1; answer 3·1 − 1 = 2; target 5: loss 9, signal 2·(2 − 5) = −6, back −6·3 = −18
    const net: NetSpec = { inputs: ['a', 'b'], layers: [{ weights: [[2, -1]], bias: [1], activation: 'relu' }, { weights: [[3]], bias: [-1], activation: 'identity' }] };
    const b = backprop(net, { x: [1, 2], t: [5] }, 'squared');
    expect([b.loss, b.signals, b.gradient]).toEqual([9, [[-18], [-6]], { weights: [[[-18, -36]], [[-6]]], bias: [[-18], [-6]] }]);
    expect(updated(net, b.gradient, 0.01).layers.map(l => l.bias[0])).toEqual([1.18, -0.94]);
    expect(workOf(net)).toEqual({ forward: 3, backward: 4, measured: 30, parameters: 5 });
    expect(parameterCount(net)).toBe(5);
  });
  it('agrees with differences for every weight and bias, every bending function and both losses', () => {
    for (const activation of ['identity', 'sigmoid', 'tanh', 'relu', 'gelu'] as Activation[]) for (const [loss, outputs] of [['squared', 2], ['entropy', 1], ['entropy', 3]] as [Loss, number][]) {
      const net = drawNet({ inputs: ['a', 'b', 'c'], hidden: [4, 3], activation, outputs, loss }, 'he', 5);
      const rows: Example[] = [[0.3, -1.2, 0.8], [1.1, 0.4, -0.7], [-0.6, 0.9, 1.3]].map((x, i) => ({ x, t: outputs === 1 ? [i % 2] : loss === 'entropy' ? [0, 1, 2].map(k => +(k === i)) : [i - 1, 0.5] }));
      expect(lossProblems(net, loss)).toEqual([]);
      expect(gap(net, rows, loss), `${activation} ${loss} ${outputs}`).toBeLessThan(1e-7);
    }
  });
  it('is caught when the signals skip a layer’s slope', () => {
    const net = drawNet({ inputs: ['a', 'b'], hidden: [3], activation: 'tanh', outputs: 1, loss: 'entropy' }, 'xavier', 2), g = meanGradient(net, XOR, 'entropy');
    expect(gap(net, XOR, 'entropy', { ...g, weights: g.weights.map((l, i) => i ? l : l.map(r => r.map(v => v * 1.01))) })).toBeGreaterThan(1e-5);
    expect(gap(net, XOR, 'entropy', meanGradient(net, XOR, 'entropy', true))).toBeGreaterThan(1e-2);
  });
  it('keeps the entropy finite where the share itself rounds to 0 or 1', () => {
    const net: NetSpec = { inputs: ['a'], layers: [{ weights: [[1]], bias: [0], activation: 'sigmoid' }] };
    expect(forward(net, [800]).output[0]).toBe(1);
    expect(backprop(net, { x: [800], t: [0] }, 'entropy').loss).toBe(800);
    expect(backprop(net, { x: [-800], t: [1] }, 'entropy').loss).toBe(800);
  });
});

describe('the first weights', () => {
  it('stay inside their limits, and repeat with the seed', () => {
    const shape = { inputs: ['a', 'b'], hidden: [16, 16], activation: 'relu' as const, outputs: 1, loss: 'entropy' as const };
    for (const init of INITS) {
      const net = drawNet(shape, init, 9);
      expect(drawNet(shape, init, 9)).toEqual(net);
      net.layers.forEach((l, i) => { const limit = initLimit(init, [2, 16, 16][i], [16, 16, 1][i]), all = l.weights.flat(); expect(all.every(w => Math.abs(w) <= limit)).toBe(true); if (limit && all.length > 100) expect(Math.max(...all.map(Math.abs))).toBeGreaterThan(limit * 0.9); expect(l.bias.every(b => b === 0)).toBe(true); });
    }
    expect([initLimit('xavier', 2, 4), initLimit('he', 6, 99)]).toEqual([1, 1]);
  });
  it('of nothing but zeros leave the neurons of a layer the same for ever', () => {
    const shape = { inputs: ['a', 'b'], hidden: [4], activation: 'sigmoid' as const, outputs: 1, loss: 'entropy' as const };
    const same = (net: NetSpec) => net.layers[0].weights.every((r, i) => r.every((w, j) => w === net.layers[0].weights[0][j]) && net.layers[0].bias[i] === net.layers[0].bias[0]);
    const rows: Example[] = [...XOR, { x: [0.3, 0.9], t: [1] }], spec = { rate: 0.5, batch: 2, epochs: 60, seed: 3 };
    const zero = train(drawNet(shape, 'zero', 1), rows, 'entropy', spec).net;
    expect(same(zero)).toBe(true); expect(zero.layers[0].weights[0].some(w => w !== 0)).toBe(true);
    expect(same(train(drawNet(shape, 'xavier', 1), rows, 'entropy', spec).net)).toBe(false);
  });
});

describe('training', () => {
  const shape = { inputs: ['a', 'b'], hidden: [4], activation: 'tanh' as const, outputs: 1, loss: 'entropy' as const };
  it('learns XOR from most seeds, and its loss falls', () => {
    const right = (net: NetSpec) => XOR.filter(r => +(forward(net, r.x).output[0] >= 0.5) === r.t[0]).length;
    const ends = [1, 2, 3, 4, 5, 6].map(seed => train(drawNet(shape, 'xavier', seed), XOR, 'entropy', { rate: 0.5, batch: 4, epochs: 800, seed }));
    expect(ends.filter(t => right(t.net) === 4).length).toBeGreaterThanOrEqual(5);
    for (const t of ends) { expect(t.losses).toHaveLength(801); expect(t.losses[800]).toBeLessThan(t.losses[0]); expect(t.diverged).toBe(false); }
  });
  it('goes the same way a few passes at a time as all at once', () => {
    const spec = { rate: 0.3, batch: 3, epochs: 50, seed: 8 }, start = drawNet(shape, 'xavier', 4), whole = train(start, XOR, 'entropy', spec), parts = training(start, XOR, 'entropy', spec);
    while (!parts.done) parts.go(7);
    expect(parts.losses).toEqual(whole.losses); expect(parts.net).toEqual(whole.net);
  });
  it('takes one step of the whole data as the mean gradient says', () => {
    const start = drawNet(shape, 'he', 4);
    expect(train(start, XOR, 'entropy', { rate: 0.1, batch: 4, epochs: 1, seed: 1 }).net).toEqual(updated(start, meanGradient(start, XOR, 'entropy'), 0.1));
  });
  it('stops out of control, unless the gradient is cut', () => {
    const deep = drawNet({ inputs: ['a', 'b'], hidden: [8, 8, 8, 8], activation: 'relu', outputs: 1, loss: 'squared' }, 'large', 3), spec = { rate: 0.01, batch: 4, epochs: 30, seed: 1 };
    expect(train(deep, XOR, 'squared', spec).diverged).toBe(true);
    expect(train(deep, XOR, 'squared', { ...spec, clip: 1 }).diverged).toBe(false);
    const g = meanGradient(deep, XOR, 'squared'), short = clipped(g, 1), k = lengthOf(g);
    expect(k).toBeGreaterThan(1); expect(lengthOf(short)).toBeCloseTo(1, 12);
    expect(short.weights[2][1][3] * k).toBeCloseTo(g.weights[2][1][3], 9); expect(clipped(g, k + 1)).toBe(g);
  });
  it('shows the gradient fading towards the first layers of a deep sigmoid network', () => {
    const net = drawNet({ inputs: ['a', 'b'], hidden: Array(8).fill(8), activation: 'sigmoid', outputs: 1, loss: 'entropy' }, 'xavier', 1), sizes = layerSizes(meanGradient(net, XOR, 'entropy'));
    expect(sizes).toHaveLength(9); expect(sizes[0]).toBeLessThan(sizes[7] / 1000);
  });
  it('only looks at validation rows: the same network and losses as without them', () => {
    const start = drawNet(shape, 'xavier', 4), spec = { rate: 0.3, batch: 2, epochs: 60, seed: 8 }, held = [{ x: [0.2, 0.1], t: [1] }, { x: [0.9, 0.2], t: [1] }];
    const alone = train(start, XOR, 'entropy', spec), seen = train(start, XOR, 'entropy', spec, held);
    expect(seen.net).toEqual(alone.net); expect(seen.losses).toEqual(alone.losses); expect(alone.held).toEqual([]);
    expect(seen.held).toHaveLength(61); expect([seen.held[0], seen.held[60]]).toEqual([meanLoss(start, held, 'entropy'), meanLoss(seen.net, held, 'entropy')]);
    // Learning from them as well, the mistake a validation set is there to avoid, is another network.
    expect(train(start, [...XOR, ...held], 'entropy', spec).losses).not.toEqual(alone.losses);
  });
  it('finds the lowest loss, the first of equals', () => { expect([lowestAt([3, 1, 2]), lowestAt([2, 1, 1]), lowestAt([1]), lowestAt([1, Infinity])]).toEqual([1, 1, 0, 0]); });
  it('refuses a training that makes no sense', () => {
    expect(trainProblems({ rate: 0, batch: 9, epochs: 0, seed: 1, clip: 0 }, 4)).toHaveLength(4);
    expect(shapeProblems({ ...shape, activation: 'step' })).toHaveLength(1);
    expect(lossProblems(drawNet({ ...shape, loss: 'squared' }, 'he', 1), 'entropy')).toHaveLength(1);
    expect(meanLoss(drawNet(shape, 'zero', 1), XOR, 'entropy')).toBeCloseTo(Math.log(2), 14);
  });
});

// DL4A_TRAINING_LOOP_OPTIMIZERS.md §2.1
describe('weight decay, dropout and early stopping', () => {
  const shape = { inputs: ['a', 'b'], hidden: [5, 4], activation: 'tanh' as const, outputs: 1, loss: 'entropy' as const }, start = drawNet(shape, 'xavier', 4), held = [{ x: [0.2, 0.1], t: [1] }, { x: [0.9, 0.2], t: [0] }, { x: [0.1, 0.8], t: [0] }];
  const spec: TrainSpec = { rate: 0.3, batch: 2, epochs: 40, seed: 8 }, run = (more: Partial<TrainSpec>) => train(start, XOR, 'entropy', { ...spec, ...more }, held);
  it('of 0 change nothing, not even the last bit', () => { const plain = run({}); for (const more of [{ decay: 0 }, { dropout: 0 }, { decay: 0, dropout: 0, patience: 40 }]) { const t = run(more); expect([t.net, t.losses, t.held]).toEqual([plain.net, plain.losses, plain.held]); } });
  it('decay adds λ times every weight and bias to its slope, after the gradient is cut', () => {
    const g = meanGradient(start, XOR, 'entropy'), one = { ...spec, batch: 4, epochs: 1 }, biased = updated(start, g, 1);
    expect(withDecay(g, biased, 0.5).bias[1][2]).toBe(g.bias[1][2] + 0.5 * biased.layers[1].bias[2]); expect(withDecay(g, start, 0.5).weights[0][1][1]).toBe(g.weights[0][1][1] + 0.5 * start.layers[0].weights[1][1]);
    expect(train(start, XOR, 'entropy', { ...one, decay: 0.5, clip: 0.01 }).net).toEqual(updated(start, withDecay(clipped(g, 0.01), start, 0.5), 0.3));
    const size = (net: NetSpec) => Math.sqrt(net.layers.flatMap(l => l.weights.flat()).reduce((s, w) => s + w * w, 0)); expect(size(run({ decay: 0.1 }).net)).toBeLessThan(size(run({}).net) * 0.7);
  });
  it('the gradient with some neurons off agrees with differences of the same network with the same neurons off', () => {
    const next = mulberry32(3), kept: Kept[] = XOR.map(() => drawKept(start, 0.4, next)), g = droppedGradient(start, XOR, 'entropy', 0.4, kept), off = kept.flat(2).filter(k => !k).length; expect(off).toBeGreaterThan(5);
    // The loss with those neurons off, written out: −ln of the share given to the truth.
    const loss = (net: NetSpec) => XOR.reduce((s, r, i) => { const p = forward(net, r.x, dropping(kept[i], 0.4)).output[0]; return s - Math.log(r.t[0] ? p : 1 - p); }, 0) / 4;
    const nudged = (p: Place, by: number): NetSpec => ({ ...start, layers: start.layers.map((l, k) => k !== p.layer ? l : { ...l, weights: l.weights.map((r, i) => r.map((w, j) => i === p.neuron && j === p.input ? w + by : w)), bias: l.bias.map((b, i) => i === p.neuron && p.input < 0 ? b + by : b) }) });
    const apart = (one: typeof g) => Math.max(...placesOf(start).map(p => Math.abs((loss(nudged(p, 1e-5)) - loss(nudged(p, -1e-5))) / 2e-5 - (p.input < 0 ? one.bias[p.layer][p.neuron] : one.weights[p.layer][p.neuron][p.input]))));
    expect(apart(g)).toBeLessThan(1e-8); expect(apart(meanGradient(start, XOR, 'entropy'))).toBeGreaterThan(0.01);
    expect(droppedGradient(start, XOR, 'entropy', 0, kept.map(k => k.map(l => l.map(() => true))))).toEqual(meanGradient(start, XOR, 'entropy'));
  });
  it('switches off the share asked for, leaves the output alone, and keeps what a layer adds up on average', () => {
    const next = mulberry32(7), draws = Array.from({ length: 4000 }, () => drawKept(start, 0.4, next)), share = draws.flat(2).filter(k => !k).length / (4000 * 9); expect(draws[0].map(l => l.length)).toEqual([5, 4]);
    // 36000 draws: five standard deviations are 0.013.
    expect(Math.abs(share - 0.4)).toBeLessThan(0.013);
    const mean = draws.reduce((s, k) => { const v = [1, 1, 1, 1, 1]; dropping(k, 0.4)(v, 0); return s + v.reduce((a, b) => a + b, 0) / 5; }, 0) / 4000; expect(Math.abs(mean - 1)).toBeLessThan(0.03);
    const last = [2]; dropping(draws[0], 0.4)(last, 2); expect(last).toEqual([2]);
  });
  it('works out both losses with every neuron, and draws the same batches', () => {
    const t = run({ dropout: 0.5 }); expect(t.losses[40]).toBe(meanLoss(t.net, XOR, 'entropy')); expect(t.held[40]).toBe(meanLoss(t.net, held, 'entropy')); expect(t.losses).not.toEqual(run({}).losses); expect(run({ dropout: 0.5 }).losses).toEqual(t.losses);
  });
  it('stops when the patience runs out, and keeps the network of the best pass, not of the last', () => {
    const long = run({ epochs: 400 }), best = lowestAt(long.held), t = run({ epochs: 400, patience: 10 }), at = t.held.length - 1; expect(best).toBeLessThan(380);
    const first = long.held.findIndex((_, k) => k >= 10 && lowestAt(long.held.slice(0, k + 1)) <= k - 10);
    expect([t.early, t.done, t.diverged, at]).toEqual([true, true, false, first]); expect(t.best.pass).toBe(lowestAt(t.held)); expect(at - t.best.pass).toBe(10); expect(t.held).toEqual(long.held.slice(0, at + 1));
    expect(meanLoss(t.best.net, held, 'entropy')).toBe(t.held[t.best.pass]); expect(t.held[at]).toBeGreaterThan(t.held[t.best.pass]);
    expect(run({ patience: 40 }).early).toBe(false); expect(train(start, XOR, 'entropy', spec).best).toEqual({ net: start, pass: 0 });
  });
  it('refuses what makes no sense', () => { for (const more of [{ decay: -0.1 }, { decay: 2 }, { dropout: 0.9 }, { dropout: NaN }, { patience: 0 }, { patience: 41 }, { patience: 1.5 }]) expect(trainProblems({ ...spec, ...more }, 4), JSON.stringify(more)).toHaveLength(1); expect(trainProblems({ ...spec, decay: 1, dropout: 0.8, patience: 40 }, 4)).toEqual([]); });
});
// DL6A_TRANSFER_WINDOWS_ENGINE.md §2.1
describe('frozen layers', () => {
  const shape = { inputs: ['a', 'b'], hidden: [5, 4], activation: 'tanh' as const, outputs: 1, loss: 'entropy' as const }, start = drawNet(shape, 'xavier', 4);
  const spec: TrainSpec = { rate: 0.3, batch: 2, epochs: 40, seed: 8 }, run = (more: Partial<TrainSpec>) => train(start, XOR, 'entropy', { ...spec, ...more });
  it('none change nothing, not even the last bit', () => { const plain = run({}), none = run({ frozen: 0 }); expect([none.net, none.losses]).toEqual([plain.net, plain.losses]); });
  it('keep every weight and bias, weight decay or not, while the layers after them learn', () => {
    for (const frozen of [1, 2]) for (const more of [{}, { decay: 0.1 }, { clip: 0.05 }, { dropout: 0.3 }]) {
      const { net } = run({ frozen, ...more });
      expect(net.layers.slice(0, frozen), JSON.stringify(more)).toEqual(start.layers.slice(0, frozen));
      for (let l = frozen; l < 3; l++) { expect(net.layers[l].weights).not.toEqual(start.layers[l].weights); expect(net.layers[l].bias).not.toEqual(start.layers[l].bias); }
    }
  });
  it('learn as the layers after them would alone, fed with what the frozen ones answer', () => {
    const fed = XOR.map(r => ({ x: forward(start, r.x).layers[1].answers, t: r.t })), head: NetSpec = { inputs: ['a', 'b', 'c', 'd'], layers: [start.layers[2]] };
    // The gradient is cut to a length: the frozen layers' part of it must not count.
    for (const more of [{}, { decay: 0.1 }, { clip: 0.05 }]) { const whole = run({ frozen: 2, ...more }), alone = train(head, fed, 'entropy', { ...spec, ...more }); expect(whole.net.layers[2]).toEqual(alone.net.layers[0]); expect(whole.losses).toEqual(alone.losses); }
  });
  it('are fewer than the layers there are', () => {
    for (const frozen of [-1, 1.5, NaN]) expect(trainProblems({ ...spec, frozen }, 4), String(frozen)).toHaveLength(1);
    expect(trainProblems({ ...spec, frozen: 2 }, 4, 3)).toEqual([]); expect(trainProblems({ ...spec, frozen: 3 }, 4, 3)).toHaveLength(1);
    expect(() => run({ frozen: 3 })).toThrow('a layer that learns');
  });
});
