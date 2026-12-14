import { describe, expect, it } from 'vitest';
import { GRAPH_COLUMNS, isLearn, learnExplorerProblems, learnQueryValue, learnShapeOf, isLearnQuery, placesProblems, thinned, type LearnExplorer, type LearnQuery, type NamedGraph } from '@/lib/ml/learn';
import { drawNet, train } from '@/lib/ml/train';
import { BACKPROP, GRAPH, TRAINING, XOR_DATA } from './support/learn-examples';

// ENG-DL2 (docs/curriculum/DL2A_GRAPH_TRAINING_ENGINE.md): the queries and the checks of what a lesson may ask for.
const dataset = (id: string) => { if (id !== XOR_DATA.id) throw new Error(`there is no dataset ${id}`); return XOR_DATA; };
const ask = (q: LearnQuery) => { const v = learnQueryValue(q, dataset); if (v.type !== 'number') throw new Error('a number'); return v.value; };
const problems = (x: LearnExplorer) => learnExplorerProblems(x, dataset);
const graph = GRAPH.graphs[0].graph, { net, rows } = BACKPROP;

describe('queries of a graph', () => {
  it('give values, local slopes and slopes of the answer', () => {
    // a = 2, b = 3: ab 6, s 8, y 64; dy/ds 16, ds/da = b + 1 = 4, so dy/da 64, dy/db 16·2 = 32
    expect([ask({ of: 'graph-value', graph, node: 's' }), ask({ of: 'graph-value', graph, node: 'y' })]).toEqual([8, 64]);
    expect([ask({ of: 'graph-local', graph, from: 'a', to: 'ab' }), ask({ of: 'graph-local', graph, from: 's', to: 'y' })]).toEqual([3, 16]);
    expect([ask({ of: 'graph-slope', graph, node: 'a' }), ask({ of: 'graph-slope', graph, node: 'b' }), ask({ of: 'graph-slope', graph, node: 'y' })]).toEqual([64, 32, 1]);
  });
  it('refuse what is not there', () => {
    expect(() => ask({ of: 'graph-value', graph, node: 'z' })).toThrow();
    expect(() => ask({ of: 'graph-local', graph, from: 'b', to: 'y' })).toThrow('y uses b 0 times');
    // x × x is two edges between the same nodes: neither is "the" local slope
    expect(() => ask({ of: 'graph-local', graph: { nodes: [{ id: 'x', value: 3 }, { id: 'y', op: 'mul', from: ['x', 'x'] }] }, from: 'x', to: 'y' })).toThrow('y uses x 2 times');
  });
});

describe('queries of backpropagation', () => {
  const one = [rows[0]], loss = 'squared' as const;
  it('give what is worked out by hand', () => {
    expect(ask({ of: 'net-loss', net, loss, rows: one })).toBe(9);
    expect([ask({ of: 'signal', net, loss, row: rows[0], layer: 1, neuron: 1 }), ask({ of: 'signal', net, loss, row: rows[0], layer: 2, neuron: 1 })]).toEqual([-18, -6]);
    expect([0, 1, 2].map(input => ask({ of: 'weight-slope', net, loss, rows: one, layer: 1, neuron: 1, input }))).toEqual([-18, -18, -36]);
    expect(ask({ of: 'new-weight', net, loss, rows: one, rate: 0.01, layer: 1, neuron: 1, input: 1 })).toBeCloseTo(2.18, 12);
    expect((['forward', 'backward', 'measured', 'parameters'] as const).map(what => ask({ of: 'work', net, what }))).toEqual([3, 4, 30, 5]);
  });
  it('take the mean over rows, and follow the steps', () => {
    const each = rows.map(r => ask({ of: 'weight-slope', net, loss, rows: [r], layer: 2, neuron: 1, input: 1 }));
    expect(ask({ of: 'weight-slope', net, loss, rows, layer: 2, neuron: 1, input: 1 })).toBeCloseTo((each[0] + each[1]) / 2, 12);
    const at = [0, 1, 5].map(steps => ask({ of: 'net-loss', net, loss, rows, step: { rate: 0.005, steps } }));
    expect(at[1]).toBeLessThan(at[0]); expect(at[2]).toBeLessThan(at[1]);
  });
  it('refuse a place, a target or a slope that is not one', () => {
    expect(() => ask({ of: 'signal', net, loss, row: rows[0], layer: 3, neuron: 1 })).toThrow('the layer is 1…2');
    expect(() => ask({ of: 'weight-slope', net, loss, rows: one, layer: 1, neuron: 1, input: 3 })).toThrow('the input is 1…2');
    expect(() => ask({ of: 'net-loss', net, loss, rows: [{ x: [1], t: [5] }] })).toThrow('a row has 2 inputs and 1 targets');
    expect(() => ask({ of: 'net-loss', net, loss, rows: [] })).toThrow('needs a row');
    expect(() => ask({ of: 'new-weight', net, loss, rows: one, rate: 0, layer: 1, neuron: 1, input: 1 })).toThrow('above 0');
    // 2·0.5 − 1·2 + 1 = 0: the relu is at its corner, where its slope is only a convention
    expect(() => ask({ of: 'weight-slope', net, loss, rows: [{ x: [0.5, 2], t: [5] }], layer: 1, neuron: 1, input: 1 })).toThrow('right at its corner');
  });
});

describe('queries of training', () => {
  const from = { dataset: 'xor', columns: ['a', 'b'] as [string, string], target: 'lamp', hidden: [4], activation: 'tanh' as const, init: 'xavier' as const, weightSeed: 3 }, spec = { rate: 0.5, batch: 4, epochs: 400, seed: 3 };
  it('train anew, and say the loss and the rows right', () => {
    const own = train(drawNet({ inputs: ['a', 'b'], hidden: [4], activation: 'tanh', outputs: 1, loss: 'entropy' }, 'xavier', 3), [[0, 0, 0], [0, 1, 1], [1, 0, 1], [1, 1, 0]].map(([a, b, t]) => ({ x: [a, b], t: [t] })), 'entropy', spec);
    expect(ask({ of: 'trained', ...from, spec, what: 'loss' })).toBe(own.losses[own.losses.length - 1]);
    expect(ask({ of: 'trained', ...from, spec, what: 'right' })).toBe(4);
  });
  it('refuse to count rows the network does not decide on', () => {
    // all weights 0 and half of the rows lit: the answer stays at 0.5 exactly
    expect(() => ask({ of: 'trained', ...from, init: 'zero', spec, what: 'right' })).toThrow();
    expect(() => ask({ of: 'fading', ...from, init: 'zero' })).toThrow('needs two layers with a slope');
  });
  it('give the limits, the cut and how a gradient fades', () => {
    expect([ask({ of: 'init-limit', init: 'xavier', inputs: 2, outputs: 4 }), ask({ of: 'init-limit', init: 'he', inputs: 6, outputs: 9 })]).toEqual([1, 1]);
    expect([1, 2].map(at => ask({ of: 'clip', gradient: [3, 4], most: 1, at }))).toEqual([expect.closeTo(0.6, 12), expect.closeTo(0.8, 12)]);
    expect(ask({ of: 'clip', gradient: [3, 4], most: 10, at: 2 })).toBe(4);
    const fading = (activation: 'sigmoid' | 'relu', init: 'xavier' | 'he') => ask({ of: 'fading', ...from, hidden: Array(8).fill(12), activation, init });
    expect(fading('sigmoid', 'xavier')).toBeGreaterThan(1000);
    expect(fading('relu', 'he')).toBeLessThan(20);
  });
  it('are numbers, and are told from other queries', () => {
    expect(learnShapeOf({ of: 'clip', gradient: [1], most: 1, at: 1 })).toBe('number');
    expect([isLearnQuery({ of: 'signal' }), isLearnQuery({ of: 'net-right' }), isLearnQuery({ of: 'toString' })]).toEqual([true, false, false]);
  });
});

describe('a long line', () => {
  it('keeps its ends and every jump when it is thinned', () => {
    const values = Array.from({ length: 2001 }, (_, i) => i === 760 ? 9 : i === 1303 ? -1 : 1 / (i + 1)), points = thinned(values, 300);
    expect(points.length).toBeLessThanOrEqual(302);
    expect([points[0], points[points.length - 1]]).toEqual([{ x: 0, y: 1 }, { x: 2000, y: 1 / 2001 }]);
    expect(points).toContainEqual({ x: 760, y: 9 }); expect(points).toContainEqual({ x: 1303, y: -1 });
    expect(points.every((p, i) => p.y === values[p.x] && (!i || p.x > points[i - 1].x))).toBe(true);
    expect(thinned([3, 1, 2], 300)).toEqual([{ x: 0, y: 3 }, { x: 1, y: 1 }, { x: 2, y: 2 }]);
  });
  it('is drawn off the chart, not broken, where the loss is no number', () => { expect(thinned([1, 2, Infinity], 300)[2].y).toBe(Infinity); });
});

describe('what an explorer may be', () => {
  const g = GRAPH.graphs[0], withGraph = (over: Partial<NamedGraph>) => problems({ ...GRAPH, graphs: [{ ...g, ...over }] });
  it('accepts the examples', () => { for (const x of [GRAPH, BACKPROP, TRAINING]) { expect(problems(x), x.id).toEqual([]); expect(isLearn(x)).toBe(true); } expect(isLearn({ type: 'network' })).toBe(false); });
  it('finds a graph that cannot be drawn clearly', () => {
    expect(placesProblems({ ...g, places: { ...g.places, b: [0, 0] } })).toContain('b lies on another node');
    expect(placesProblems({ ...g, places: { ...g.places, ab: [0, 1] } })).toContain('a → ab does not go to the right');
    expect(placesProblems({ ...g, places: { ...g.places, y: [GRAPH_COLUMNS, 1] } })[0]).toContain('y is outside');
    expect(placesProblems({ ...g, places: { ...g.places, ab: [1, 0.5] } })).toContain('a → s runs over ab');
    expect(placesProblems({ ...g, places: { a: [0, 0], b: [0, 2], ab: [1, 2], s: [2, 1] } })).toEqual(['y has no place']);
    const long: NamedGraph = { label: '長', graph: { nodes: [{ id: '很長的名字', value: 1 }, { id: 'y', op: 'square', from: ['很長的名字'] }] }, places: { 很長的名字: [0, 0], y: [1, 0] }, input: { 很長的名字: { min: 0, max: 2, step: 1 } } };
    expect(placesProblems(long)).toEqual(['很長的名字 is too long a name to draw']);
  });
  it('finds a slider that leads to no number, or does not hold the start', () => {
    expect(withGraph({ input: { a: g.input.a } })[0]).toContain('needs a range for every input');
    expect(withGraph({ input: { ...g.input, a: { min: 3, max: 5, step: 1 } } })[0]).toContain('starts inside it');
    const ln: NamedGraph = { label: 'ln', graph: { nodes: [{ id: 'x', value: 1 }, { id: 'y', op: 'ln', from: ['x'] }] }, places: { x: [0, 0], y: [1, 0] }, input: { x: { min: 0, max: 2, step: 1 } } };
    expect(problems({ ...GRAPH, graphs: [ln] })[0]).toContain('x ＝ 0: a node has no number');
  });
  it('finds wrong networks, rates and views', () => {
    expect(problems({ ...BACKPROP, rates: [0.1, 0.1] })).toContain('needs distinct learning rates');
    expect(problems({ ...BACKPROP, rates: [-1] })).toContain('the learning rate is above 0');
    expect(problems({ ...BACKPROP, loss: 'entropy' }).length).toBeGreaterThan(0);
    expect(problems({ ...BACKPROP, views: [] })[0]).toContain('needs distinct views');
    expect(problems({ ...BACKPROP, title: ' ' })).toContain('needs a title and a description');
  });
  it('finds wrong choices of a training', () => {
    const { choices: c } = TRAINING, with_ = (over: Partial<typeof c>) => problems({ ...TRAINING, choices: { ...c, ...over } });
    expect(problems({ ...TRAINING, dataset: 'none' })).toContain('there is no dataset none');
    expect(with_({ inits: ['he'] })).toContain('compares two or three ways to draw the weights');
    expect(with_({ inits: ['he', 'zero', 'small', 'large'] })).toContain('compares two or three ways to draw the weights');
    expect(with_({ batches: [5] }).length).toBeGreaterThan(0);
    expect(with_({ epochs: 99999 }).length).toBeGreaterThan(0);
    expect(with_({ hidden: [[99]] }).length).toBeGreaterThan(0);
    expect(with_({ seed: -1 })).toContain('a seed must be an integer 0…4294967295');
    expect(problems({ ...TRAINING, target: 'a' })).toContain('needs two number columns and a category column of two values');
  });
});
