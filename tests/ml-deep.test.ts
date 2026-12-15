import { describe, expect, it } from 'vitest';
import { DL01 } from '@/content/curriculum/content/DL01';
import { DL02 } from '@/content/curriculum/content/DL02';
import { DL03 } from '@/content/curriculum/content/DL03';
import { DL11 } from '@/content/curriculum/content/DL11';
import type { MlDataset } from '@/lib/ml/data';
import { deepExplorerProblems, deepQueryValue, deepShapeOf, isDeepQuery, throughLayers, type ActivationExplorer, type DeepExplorer, type DeepQuery, type NetworkExplorer, type SurfaceExplorer } from '@/lib/ml/deep';
import { mlQueryValue } from '@/lib/ml/lesson';
import type { NetSpec } from '@/lib/ml/net';
import type { SurfaceSpec } from '@/lib/ml/surface';

// ENG-DL1 (docs/curriculum/DL1A_NETWORK_SURFACE_ENGINE.md): the deep-learning lessons' queries and what their explorers must hold.
const datasets = [DL01, DL03].flatMap(l => l.ml!.datasets), dataset = (id: string): MlDataset => { const d = datasets.find(x => x.id === id); if (!d) throw new Error(`no dataset ${id}`); return d; };
const value = (q: DeepQuery) => { const v = deepQueryValue(q, dataset); return v.type === 'set' ? v.items : v.value; };
const xor: NetSpec = { inputs: ['a', 'b'], layers: [{ weights: [[1, 1], [1, 1]], bias: [-0.5, -1.5], activation: 'step' }, { weights: [[1, -1]], bias: [-0.5], activation: 'step' }] };
const flat: NetSpec = { inputs: ['x'], layers: [{ weights: [[2], [-1]], bias: [1, 0], activation: 'identity' }, { weights: [[3, 4]], bias: [5], activation: 'identity' }] };
const bowl: SurfaceSpec = { axes: [{ name: 'w', min: -2, max: 8 }], terms: [{ c: 1, i: 2 }, { c: -6, i: 1 }, { c: 9, i: 0 }] };
const saddle: SurfaceSpec = { axes: [{ name: 'a', min: -2, max: 2 }, { name: 'b', min: -2, max: 2 }], terms: [{ c: 1, i: 2 }, { c: -1, i: 0, j: 2 }] };

describe('deepQueryValue', () => {
  it('answers about a network as by hand', () => {
    expect(value({ of: 'neuron', net: xor, x: [1, 0], layer: 1, neuron: 2, what: 'sum' })).toBe(-0.5);
    expect(value({ of: 'neuron', net: xor, x: [1, 0], layer: 1, neuron: 2, what: 'answer' })).toBe(0);
    expect(value({ of: 'net-output', net: xor, x: [1, 0], output: 1 })).toBe(1);
    expect(value({ of: 'net-parameters', net: xor })).toBe(9);
    // 3(2x + 1) + 4(−x) + 5 = 2x + 8
    expect([value({ of: 'one-layer', net: flat, neuron: 1, input: 1 }), value({ of: 'one-layer', net: flat, neuron: 1, input: 0 })]).toEqual([2, 8]);
    expect(value({ of: 'net-right', net: xor, columns: ['a', 'b'], target: 'lamp', dataset: 'dl01-flat' })).toBe(4);
    expect(value({ of: 'net-right', net: xor, columns: ['a', 'b'], target: 'bell', dataset: 'dl01-flat' })).toBe(3);
    expect(['safe', 'bell', 'lamp'].map(target => value({ of: 'separable', columns: ['a', 'b'], target, dataset: 'dl01-flat' }))).toEqual(['可以', '可以', '不可以']);
  });
  it('answers about curves, shares and losses', () => {
    expect(value({ of: 'activation', kind: 'sigmoid', x: 0, what: 'value' })).toBe(0.5);
    expect(value({ of: 'activation', kind: 'sigmoid', x: 0, what: 'slope', layers: 3 })).toBe(1 / 64);
    expect(throughLayers(0.5, 0)).toBe(1);
    expect(value({ of: 'softmax', scores: [1, 1, 1, 1], at: 3 })).toBeCloseTo(0.25, 14);
    expect(value({ of: 'scores-loss', scores: [0, 0], truth: 2 })).toBeCloseTo(Math.LN2, 14);
    expect(value({ of: 'cross-entropy', share: 0.25 })).toBeCloseTo(Math.log(4), 14);
    expect(value({ of: 'mean-squared', answers: [1, 5], truths: [2, 3] })).toBe(2.5);
  });
  it('answers about a descent', () => {
    expect([value({ of: 'surface-at', surface: bowl, at: [0], what: 'loss' }), value({ of: 'surface-at', surface: bowl, at: [0], what: 1 })]).toEqual([9, -6]);
    expect(value({ of: 'surface-step', surface: bowl, start: [0], rate: 0.5, steps: 1, what: 1 })).toBe(3);
    expect([0.1, 1, 1.1, 0.001].map(rate => value({ of: 'surface-outcome', surface: bowl, start: [0], rate, steps: 100 }))).toEqual(['收斂', '震盪', '發散', '還在路上']);
    expect([value({ of: 'surface-flat', surface: bowl, at: [3] }), value({ of: 'surface-flat', surface: saddle, at: [0, 0] })]).toEqual(['極小值', '鞍點']);
    expect([value({ of: 'updates', rows: 64, batch: 8, epochs: 10 }), value({ of: 'updates', rows: 10, batch: 4, epochs: 2 })]).toEqual([80, 6]);
  });
  it('is reached through the lessons\' mlQueryValue, with the right kind of answer', () => {
    const q: DeepQuery = { of: 'separable', columns: ['a', 'b'], target: 'lamp', dataset: 'dl01-flat' };
    expect([isDeepQuery(q), isDeepQuery({ of: 'mean' }), isDeepQuery({ of: 'toString' })]).toEqual([true, false, false]);
    expect([deepShapeOf(q), deepShapeOf({ of: 'net-parameters', net: xor })]).toEqual(['text', 'number']);
    expect(mlQueryValue(q, { datasets })).toEqual({ type: 'text', value: '不可以' });
  });
  it.each<[string, DeepQuery, RegExp]>([
    ['a layer that is not there', { of: 'neuron', net: xor, x: [0, 0], layer: 3, neuron: 1, what: 'sum' }, /layer is 1…2/],
    ['a neuron counted from 0', { of: 'neuron', net: xor, x: [0, 0], layer: 1, neuron: 0, what: 'sum' }, /neuron is 1…2/],
    ['a sum on the threshold', { of: 'net-output', net: xor, x: [0.25, 0.25], output: 1 }, /./],
    ['a network whose layers do not fit', { of: 'net-parameters', net: { ...xor, inputs: ['a'] } }, /./],
    ['a network that bends as one layer', { of: 'one-layer', net: xor, neuron: 1, input: 1 }, /bends/],
    ['a target of numbers', { of: 'separable', columns: ['a', 'b'], target: 'a', dataset: 'dl01-flat' }, /two values/],
    ['a value through several layers', { of: 'activation', kind: 'relu', x: 1, what: 'value', layers: 2 }, /slope goes through/],
    ['a share of 0', { of: 'cross-entropy', share: 0 }, /above 0/],
    ['a class that is not there', { of: 'softmax', scores: [1, 2], at: 3 }, /class is 1…2/],
    ['a rate of 0', { of: 'surface-step', surface: bowl, start: [0], rate: 0, steps: 1, what: 'loss' }, /above 0/],
    ['a start off the surface', { of: 'surface-step', surface: bowl, start: [9], rate: 0.1, steps: 1, what: 'loss' }, /./],
    ['a descent out of control', { of: 'surface-step', surface: bowl, start: [0], rate: 3, steps: 200, what: 'loss' }, /out of control/],
    ['an axis that is not there', { of: 'surface-at', surface: bowl, at: [0], what: 2 }, /axis is 1…1/],
    ['a batch above the rows', { of: 'updates', rows: 8, batch: 9, epochs: 1 }, /1…8 rows/],
  ])('refuses %s', (_, q, message) => { expect(() => deepQueryValue(q, dataset)).toThrow(message); });
});

describe('deepExplorerProblems', () => {
  const all = [DL01, DL02, DL03, DL11].flatMap(l => l.ml!.explorers) as DeepExplorer[], problems = (x: DeepExplorer) => deepExplorerProblems(x, dataset).join('\n');
  const of = <T extends DeepExplorer>(id: string, over: Partial<T> = {}) => ({ ...all.find(x => x.id === id) as T, ...over });
  it('accepts every explorer of DL01–DL03 and DL11', () => { expect(all.length).toBeGreaterThan(10); for (const x of all) expect(problems(x), x.id).toBe(''); });
  it.each<[string, DeepExplorer, RegExp]>([
    ['a view twice', of<NetworkExplorer>('dl01-x-cafe', { views: ['forward', 'forward'] }), /distinct views/],
    ['an unknown dataset', of<NetworkExplorer>('dl01-x-neuron', { dataset: 'none' }), /no dataset none/],
    ['a neuron to set without its view', of<NetworkExplorer>('dl01-x-neuron', { views: ['table'] }), /a neuron to set exactly when/],
    ['a start outside its range', of<NetworkExplorer>('dl01-x-cafe', { at: [7, 1] }), /start inside it/],
    ['one range for two inputs', of<NetworkExplorer>('dl01-x-cafe', { input: [{ min: -6, max: 6, step: 1 }] }), /a range of every input/],
    ['two networks of one name', of<NetworkExplorer>('dl01-x-stairs', { nets: [1, 2].map(() => ({ label: '同名', net: xor })) }), /names of their own/],
    ['a boundary without rows', of<NetworkExplorer>('dl01-x-cafe', { views: ['boundary'] }), /a dataset exactly when/],
    ['a function twice', of<ActivationExplorer>('dl02-x-shape', { kinds: ['relu', 'relu'] }), /distinct functions/],
    ['softmax without scores', of<ActivationExplorer>('dl02-x-softmax', { scores: undefined }), /scores exactly when/],
    ['a true class that is not there', of<ActivationExplorer>('dl02-x-softmax', { scores: { classes: ['甲', '乙'], start: [1, 0], truth: 2 } }), /the true one/],
    ['rates that nothing uses', of<SurfaceExplorer>('dl03-x-batches', { rates: [0.1] }), /learning rates exactly when/],
    ['a slope view of two parameters', of<SurfaceExplorer>('dl03-x-valley', { views: ['slope'] }), /one parameter/],
    ['a rate twice', of<SurfaceExplorer>('dl03-x-slope', { rates: [0.1, 0.1] }), /distinct and above 0/],
    ['a batch above the rows', of<SurfaceExplorer>('dl03-x-batches', { batches: { x: 'wind', y: 'minutes', sizes: [65], rates: [0.05], epochs: 1, seed: 1 } }), /1…64 rows/],
    ['optimizers without their view', of<SurfaceExplorer>('dl11-x-walks', { views: ['schedule'] }), /optimizers exactly when/],
    ['optimizers on a curve', of<SurfaceExplorer>('dl11-x-walks', { surfaces: [{ label: '曲線', surface: bowl, start: [0] }] }), /two parameters/],
    ['an optimizer twice', of<SurfaceExplorer>('dl11-x-walks', { optimizers: { kinds: ['sgd', 'sgd'], rates: [0.1], steps: 5 } }), /distinct optimizers/],
    ['one weight decay to choose from', of<SurfaceExplorer>('dl11-x-walks', { optimizers: { kinds: ['sgd'], rates: [0.1], steps: 5, decays: [0.1] } }), /two weight decays/],
    ['a decay below 0', of<SurfaceExplorer>('dl11-x-walks', { optimizers: { kinds: ['sgd'], rates: [0.1], steps: 5, decays: [0, -1] } }), /./],
    ['no steps', of<SurfaceExplorer>('dl11-x-walks', { optimizers: { kinds: ['sgd'], rates: [0.1], steps: 0 } }), /walks 1…/],
    ['one schedule', of<SurfaceExplorer>('dl11-x-schedule', { schedules: { runs: [{ kind: 'sgd', rate: 0.1 }], steps: 5, choices: [{ label: '固定', schedule: { kind: 'constant' } }] } }), /two schedules/],
    ['a run twice', of<SurfaceExplorer>('dl11-x-schedule', { schedules: { ...(all.find(x => x.id === 'dl11-x-schedule') as SurfaceExplorer).schedules!, runs: [1, 2].map(() => ({ kind: 'sgd' as const, rate: 0.1 })) } }), /distinct optimizers and rates/],
  ])('reports %s', (_, x, message) => { expect(problems(x)).toMatch(message); });
});
