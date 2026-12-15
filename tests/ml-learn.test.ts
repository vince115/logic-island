import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { resumed } from '@/lib/ml/checkpoint';
import { examined, visit } from '@/lib/ml/clinic';
import { isDeepQuery } from '@/lib/ml/deep';
import { isGenerateQuery } from '@/lib/ml/generate';
import { GRAPH_COLUMNS, isLearn, keptRows, learnExplorerProblems, learnQueryValue, learnShapeOf, isLearnQuery, partsOf, placesProblems, shapeOfRows, thinned, transferRows, type LearnExplorer, type LearnQuery, type NamedGraph } from '@/lib/ml/learn';
import { isSequentialQuery } from '@/lib/ml/sequential';
import { drawNet, lowestAt, train } from '@/lib/ml/train';
import { mostRight, resultOf, transfer, WAYS } from '@/lib/ml/transfer';
import { isVisionQuery } from '@/lib/ml/vision';
import { BACKPROP, CHECKPOINT, CLINIC, GRAPH, HELD, HELD_DATA, TRAINING, TRANSFER, TRANSFER_DATA, XOR_DATA } from './support/learn-examples';

// ENG-DL2 (docs/curriculum/DL2A_GRAPH_TRAINING_ENGINE.md): the queries and the checks of what a lesson may ask for.
const dataset = (id: string) => { const d = [XOR_DATA, ...TRANSFER_DATA].find(d => d.id === id); if (!d) throw new Error(`there is no dataset ${id}`); return d; };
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

describe('rows kept back for validation', () => {
  const from = { dataset: 'held', columns: ['a', 'b'] as [string, string], target: 'lamp', hidden: [6], activation: 'tanh' as const, init: 'xavier' as const, weightSeed: 3, held: HELD.held }, spec = { rate: 0.3, batch: 4, epochs: 150, seed: 3 };
  const rowsAt = (at: number[]) => at.map(i => ({ x: HELD_DATA.rows![i].slice(0, 2) as number[], t: [+(HELD_DATA.rows![i][2] === '亮')] }));
  it('are drawn once, by their own seed, and every row is in one part alone', () => {
    const p = partsOf(24, { rows: 8, seed: 2 });
    expect([p.learned.length, p.held.length]).toEqual([16, 8]); expect([...p.learned, ...p.held].sort((a, b) => a - b)).toEqual(Array.from({ length: 24 }, (_, i) => i));
    expect(partsOf(24, { rows: 8, seed: 2 })).toEqual(p); expect(partsOf(24, { rows: 8, seed: 3 })).not.toEqual(p);
    expect(partsOf(3)).toEqual({ learned: [0, 1, 2], held: [] });
    for (let n = 2; n < 60; n++) for (let k = 1; k < n; k++) expect(partsOf(n, { rows: k, seed: 1 }).held).toHaveLength(k);
  });
  it('answer for the rows the network did not learn from', () => {
    const p = partsOf(24, HELD.held), net = drawNet({ inputs: ['甲', '乙'], hidden: [6], activation: 'tanh', outputs: 1, loss: 'entropy' }, 'xavier', 3), own = train(net, rowsAt(p.learned), 'entropy', spec, rowsAt(p.held));
    const q = (what: 'loss' | 'right' | 'held-loss' | 'held-right' | 'held-best') => ask({ of: 'trained', ...from, spec, what });
    expect([q('loss'), q('held-loss'), q('held-best')]).toEqual([own.losses[150], own.held[150], lowestAt(own.held)]);
    // Rows told wrong are learned by heart: the loss of the others turns before the end.
    expect(q('held-best')).toBeLessThan(150); expect(q('held-loss')).toBeGreaterThan(Math.min(...own.held)); expect(q('loss')).toBeLessThan(q('held-loss'));
    expect(q('right')).toBeLessThanOrEqual(16); expect(q('held-right')).toBeLessThanOrEqual(8);
  });
  it('are refused when there are none, or too many, and where no line shows them', () => {
    expect(() => ask({ of: 'trained', ...from, held: undefined, spec, what: 'held-loss' })).toThrow('no rows are kept back');
    expect(() => ask({ of: 'trained', ...from, held: { rows: 24, seed: 1 }, spec, what: 'loss' })).toThrow('1…23 rows are kept back');
    // Nothing learned in one pass of a network of zeros: two passes are equally good.
    expect(() => ask({ of: 'trained', ...from, init: 'zero', held: { rows: 8, seed: 2 }, spec: { ...spec, rate: 1e-300, epochs: 2 }, what: 'held-best' })).toThrow('as good as each other');
    expect(problems(HELD)).toEqual([]);
    expect(problems({ ...HELD, held: { rows: 0, seed: 1 } })).toContain('1…23 rows are kept back');
    expect(problems({ ...HELD, choices: { ...HELD.choices, batches: [17] } }).length).toBeGreaterThan(0);
    expect(problems({ ...HELD, views: ['inits'], choices: { ...HELD.choices, inits: ['he' as const, 'zero' as const] } })).toContain('the comparison of first weights has no validation line');
    expect(problems({ ...HELD, held: { rows: 1, seed: 1 } })).toContain('the rows have both classes');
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

// ENG-DL7 (DL6A_TRANSFER_WINDOWS_ENGINE.md §2.1)
describe('a new task after an old one', () => {
  type Asked = Extract<LearnQuery, { of: 'transfer' }>;
  const of = 'transfer' as const, { columns, target, held, spec, tasks } = TRANSFER, q = { of, columns, target, dataset: 'held', task: 'like', held, size: 8, spec: { ...spec, tuneRate: 0.1 } }, asked = (way: Asked['way'], what: Asked['what'], size = 8) => ask({ ...q, size, way, what }), rows = transferRows(TRANSFER, HELD_DATA, tasks[0].data, held, 8);
  const end = () => { const t = transfer([...columns], q.spec, rows); t.go(Infinity); return t; };
  it('asks for what transfer works out, and what a guess has right', () => {
    const t = end(); for (const way of WAYS) { const r = resultOf(t, way, rows)!; expect(asked(way, 'held-right')).toBe(r.heldRight); expect(asked(way, 'old-right')).toBe(r.oldRight); expect(asked(way, 'learns')).toBe(r.learns); if (way !== 'scratch') expect(asked(way, 'moved')).toBe(r.moved); }
    expect(asked('most', 'held-right')).toBe(mostRight(rows)); expect(() => asked('scratch', 'moved')).toThrow('no old layers'); expect(() => asked('most', 'learns')).toThrow('a guess only');
    expect(() => asked('tune', 'held-right', 13)).toThrow('not so many rows');
  });
  it('a larger table to learn from keeps the smaller one, and never a validation row', () => {
    const more = transferRows(TRANSFER, HELD_DATA, tasks[0].data, held, 12); expect(more.learned.slice(0, 8)).toEqual(rows.learned); expect(more.held).toEqual(rows.held); expect(more.learned.length + more.held.length).toBe(24); expect(new Set([...more.learned, ...more.held].map(r => r.x.join())).size).toBe(24);
  });
  it('accepts the example, and finds what is wrong', () => {
    expect(problems(TRANSFER)).toEqual([]); const with_ = (over: Partial<typeof TRANSFER>) => problems({ ...TRANSFER, ...over }).join('\n');
    expect(with_({ tasks: [{ label: '抄', data: { ...tasks[0].data } }] })).toContain('抄: is a table of the lesson'); expect(with_({ sizes: [13] })).toContain('cannot learn from 13 rows'); expect(with_({ sizes: [8, 8] })).toContain('distinct sizes'); expect(with_({ tuneRates: [0] })).toContain('the learning rate is above 0');
    expect(with_({ spec: { ...spec, hidden: [] } })).toContain('a backbone has a hidden layer'); expect(with_({ dataset: 'none' })).toContain('no dataset none'); expect(with_({ held: { rows: 24, seed: 1 } })).toContain('rows are kept back');
  });
});

// ENG-DL8, ENG-DL9 (DL6B_PIPELINE_CLINIC_ENGINE.md §2)
describe('a training that stops, and trainings with one thing wrong', () => {
  type Stop = Extract<LearnQuery, { of: 'resumed' }>; type Parts = Extract<LearnQuery, { of: 'accumulated' }>; type Sick = Extract<LearnQuery, { of: 'patient' }>;
  const { columns, target, held, hidden, activation, spec } = CHECKPOINT, from = { columns, target, dataset: 'held', held }, all = { optim: true, sched: true, rng: true };
  it('asks for what checkpoint.ts works out', () => {
    const rows = keptRows(CHECKPOINT, HELD_DATA, held), net = drawNet(shapeOfRows([...columns], hidden, activation), 'xavier', 3), stop = (kept: Stop['kept'], what: Stop['what'], cut = 6) => ask({ of: 'resumed', ...from, hidden, activation, spec, cut, kept, what });
    expect([stop(all, 'first'), stop(all, 'gap')]).toEqual([0, 0]);
    const r = resumed(net, rows, spec, 6, { ...all, optim: false }); expect([stop({ ...all, optim: false }, 'first'), stop({ ...all, optim: false }, 'gap')]).toEqual([7, r.gap]);
    expect(() => stop(all, 'first', 12)).toThrow('1…11');
    const part = (batch: number, size: number, share: Parts['share'], what: Parts['what']) => ask({ of: 'accumulated', ...from, hidden, activation, seed: 3, batch, size, share, what }) as number;
    expect(part(12, 4, 'none', 'times')).toBeCloseTo(3, 12); expect(part(12, 4, 'rows', 'times')).toBeCloseTo(1, 12); expect(part(10, 4, 'parts', 'off')).toBeGreaterThan(0.01); expect(() => part(17, 4, 'rows', 'times')).toThrow('1…16 rows');
  });
  it('asks for a patient\'s signs', () => {
    const rows = keptRows(CLINIC, HELD_DATA, held), sick = (ill: Sick['ill'], what: Sick['what']) => ask({ of: 'patient', ...from, spec: CLINIC.spec, ill, what });
    for (const ill of ['healthy', 'raw', 'uncleared'] as const) { const v = visit(['a', 'b'], rows, CLINIC.spec, ill); expect([sick(ill, 'loss'), sick(ill, 'held-loss'), sick(ill, 'first-length'), sick(ill, 'last-length'), sick(ill, 'jumps'), sick(ill, 'still')]).toEqual([v.losses[20], v.held[20], v.lengths[0], v.lengths[19], v.jumps, v.still]); }
    expect(sick('zero', { rows: 6, passes: 50 })).toBe(examined(['a', 'b'], rows, CLINIC.spec, 'zero', 6, 50)[50]); expect(() => sick('few', { rows: 7, passes: 50 })).toThrow('1…6 rows'); expect(() => sick('none' as 'raw', 'loss')).toThrow('unknown patient');
  });
  it('accepts the examples, and finds what is wrong', () => {
    expect(problems(CHECKPOINT)).toEqual([]); expect(problems(CLINIC)).toEqual([]);
    const c = (over: Partial<typeof CHECKPOINT>) => problems({ ...CHECKPOINT, ...over }).join('\n'), k = (over: Partial<typeof CLINIC>) => problems({ ...CLINIC, ...over }).join('\n');
    expect(c({ cuts: [12] })).toContain('1…11'); expect(c({ cuts: [6, 6] })).toContain('distinct passes'); expect(c({ parts: undefined })).toContain('exactly when'); expect(c({ parts: { batches: [17], sizes: [4] } })).toContain('2…16 rows'); expect(c({ parts: { batches: [12], sizes: [13] } })).toContain('no larger'); expect(c({ spec: { ...spec, momentum: 1 } })).toContain('a momentum');
    expect(c({ held: { rows: 24, seed: 1 } })).toContain('rows are kept back'); expect(c({ dataset: 'none' })).toContain('no dataset none');
    expect(k({ patients: [{ name: '甲', ill: 'raw' }, { name: '甲', ill: 'zero' }] })).toContain('distinct names'); expect(k({ patients: [{ name: '甲', ill: 'raw' }, { name: '乙', ill: 'raw' }] })).toContain('distinct patients'); expect(k({ patients: [{ name: '甲', ill: 'flu' as 'raw' }] })).toContain('healthy or one of');
    expect(k({ test: { rows: 7, passes: 50 } })).toContain('which every patient has'); expect(k({ spec: { ...CLINIC.spec, wrong: { ...CLINIC.spec.wrong, big: 0.01 } } })).toContain('one above');
  });
});

// lesson.ts asks these five modules, one after another, whether they know a query's name (generate.ts asks its own parts in turn): a name two of them know would go to the first, and only a lesson would show it.
it('no two modules know a query by the same name', () => {
  const names = new Set(readdirSync('src/lib/ml').flatMap(f => [...readFileSync(`src/lib/ml/${f}`, 'utf8').matchAll(/\bof: '([\w-]+)'/g)].map(m => m[1]))), guards = { isLearnQuery, isDeepQuery, isGenerateQuery, isVisionQuery, isSequentialQuery };
  const known = [...names].map(of => [of, Object.entries(guards).filter(([, is]) => is({ of })).map(([name]) => name)] as const);
  expect(known.filter(([, by]) => by.length > 1)).toEqual([]); for (const name of Object.keys(guards)) expect(known.some(([, by]) => by.includes(name)), name).toBe(true);
});
