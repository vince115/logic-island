import { describe, expect, it } from 'vitest';
import { mulberry32 } from '@/lib/llm/prng';
import { ACTIVATIONS, activate, asOneLayer, crossEntropy, forward, meanSquaredError, netProblems, normalShare, parameterCount, saysDoubt, saysOf, scoresLoss, separable, slopeOf, softmax, stepDoubt, type Labelled, type NetSpec } from '@/lib/ml/net';

// DE1 (docs/curriculum/DL1A_NETWORK_SURFACE_ENGINE.md). scipy's numbers are in tests/python-science.test.ts.
const CORNERS = [[0, 0], [0, 1], [1, 0], [1, 1]];
const xor: NetSpec = { inputs: ['a', 'b'], layers: [{ weights: [[1, 1], [1, 1]], bias: [-1, -2], activation: 'step' }, { weights: [[1, -1]], bias: [-1], activation: 'step' }] };
const net: NetSpec = { inputs: ['x', 'y'], softmax: true, layers: [{ weights: [[0.5, -1], [2, 0.25], [-1, 1]], bias: [0.5, -1, 0], activation: 'tanh' }, { weights: [[1, 0, -2], [0.5, 1.5, 1]], bias: [0.25, -0.5], activation: 'identity' }] };

describe('a network', () => {
  it('adds up and answers as by hand', () => {
    // 0.5·2 − 1·1 + 0.5 = 0.5; 2·2 + 0.25·1 − 1 = 3.25; −2 + 1 = −1
    const run = forward(net, [2, 1]), a = [0.5, 3.25, -1].map(Math.tanh);
    expect(run.layers[0].sums).toEqual([0.5, 3.25, -1]);
    run.layers[0].answers.forEach((v, i) => expect(v).toBeCloseTo(a[i], 14));
    expect(run.layers[1].sums[0]).toBeCloseTo(a[0] - 2 * a[2] + 0.25, 13);
    expect(run.layers[1].sums[1]).toBeCloseTo(0.5 * a[0] + 1.5 * a[1] + a[2] - 0.5, 13);
    expect(run.output[0] + run.output[1]).toBeCloseTo(1, 14);
    expect(parameterCount(net)).toBe(3 * 2 + 3 + 2 * 3 + 2);
  });
  it('of two layers does XOR, which no single neuron does', () => {
    expect(CORNERS.map(x => forward(xor, x).output[0])).toEqual([0, 1, 1, 0]);
    const label = (f: (a: number, b: number) => number): Labelled[] => CORNERS.map(x => ({ x, label: f(x[0], x[1]) ? 1 : 0 }));
    expect(separable(label((a, b) => a & b))).toBe(true);
    expect(separable(label((a, b) => a | b))).toBe(true);
    expect(separable(label((a, b) => a ^ b))).toBe(false);
    // Of the 16 ways to label four corners, one neuron can do all but XOR and its opposite.
    const can = Array.from({ length: 16 }, (_, k) => separable(CORNERS.map((x, i) => ({ x, label: (k >> i & 1) as 0 | 1 }))));
    expect(can.filter(x => !x)).toHaveLength(2);
    // Nor does any of a fine grid of weights.
    for (let w = -4; w <= 4; w += 0.5) for (let v = -4; v <= 4; v += 0.5) for (let b = -4; b <= 4; b += 0.5) expect(CORNERS.map(([x, y]) => w * x + v * y + b >= 0 ? 1 : 0).join('')).not.toBe('0110');
  });
  it('separable agrees with a search over 3,600 directions', () => {
    const next = mulberry32(5); let yes = 0;
    for (let n = 0; n < 300; n++) {
      const points: Labelled[] = Array.from({ length: 7 }, () => { const x = [next() * 10, next() * 10]; return { x, label: x[0] + x[1] + (next() - 0.5) * 9 > 10 ? 1 : 0 }; });
      const ones = points.filter(p => p.label), zeros = points.filter(p => !p.label);
      let best = -Infinity;
      for (let k = 0; k < 3600; k++) { const a = Math.cos(k * Math.PI / 1800), b = Math.sin(k * Math.PI / 1800); best = Math.max(best, Math.min(...ones.map(p => a * p.x[0] + b * p.x[1])) - Math.max(...zeros.map(p => a * p.x[0] + b * p.x[1]))); }
      // The search steps a tenth of a degree, so a gap this near 0 could be missed or touched.
      if (Math.abs(best) > 0.03) { expect(separable(points), JSON.stringify(points)).toBe(best > 0); yes += best > 0 ? 1 : 0; }
    }
    expect(yes).toBeGreaterThan(50); expect(yes).toBeLessThan(250);
  });
  it('without a curve between them, layers are one layer', () => {
    const flat: NetSpec = { ...net, softmax: false, layers: net.layers.map(l => ({ ...l, activation: 'identity' as const })) }, one = asOneLayer(flat)!;
    expect(asOneLayer(net)).toBeUndefined();
    const next = mulberry32(2);
    for (let n = 0; n < 20; n++) { const x = [next() * 8 - 4, next() * 8 - 4], a = forward(flat, x).output, b = forward({ inputs: flat.inputs, layers: [one] }, x).output; a.forEach((v, i) => expect(v).toBeCloseTo(b[i], 11)); }
  });
  it('says a class, and refuses what rounding decides', () => {
    expect([saysOf([0.5]), saysOf([0.49]), saysOf([0.2, 0.5, 0.3])]).toEqual([1, 0, 1]);
    expect(saysDoubt([0.5])).toBeDefined(); expect(saysDoubt([0.4, 0.4, 0.2])).toBeDefined(); expect(saysDoubt([0.6, 0.4])).toBeUndefined();
    expect(stepDoubt(xor, [1, 0])).toBeUndefined();
    const tenth: NetSpec = { inputs: ['a', 'b'], layers: [{ weights: [[0.1, 0.2]], bias: [-0.3], activation: 'step' }] };
    expect(stepDoubt(tenth, [1, 1])).toBeDefined(); expect(stepDoubt(tenth, [1, 0])).toBeUndefined();
  });
  it('is checked', () => {
    expect(netProblems(net)).toEqual([]); expect(netProblems(xor)).toEqual([]);
    const bad = (over: Partial<NetSpec>) => netProblems({ ...net, ...over }).join();
    expect(bad({ inputs: ['x'] })).toContain('needs 1 weights');
    expect(bad({ inputs: ['x', 'x'] })).toContain('names of their own');
    expect(bad({ layers: [] })).toContain('layers');
    expect(bad({ layers: [{ ...net.layers[0], bias: [1] }, net.layers[1]] })).toContain('a bias for every neuron');
    expect(bad({ layers: [{ weights: [[NaN, 1]], bias: [0], activation: 'relu' }] })).toContain('are numbers');
    expect(bad({ layers: [{ weights: [[1, 1]], bias: [0], activation: 'relu' }] })).toContain('softmax');
  });
});

describe('activation functions and losses', () => {
  it('agree with Math to the last places', () => {
    for (let x = -12; x <= 12; x += 0.37) {
      expect(activate('sigmoid', x)).toBeCloseTo(1 / (1 + Math.exp(-x)), 14);
      expect(activate('tanh', x)).toBeCloseTo(Math.tanh(x), 14);
      expect(activate('relu', x)).toBe(Math.max(0, x));
      expect(activate('sigmoid', x) + activate('sigmoid', -x)).toBeCloseTo(1, 15);
    }
    expect([activate('step', 0), activate('step', -0.001), activate('gelu', 0)]).toEqual([1, 0, 0]);
  });
  it('the normal share is the area under the curve', () => {
    for (const x of [-4.5, -3.01, -2.99, -1, -0.3, 0, 0.7, 1.96, 2.999, 3.001, 5]) {
      const n = 4000, h = (x + 12) / n; let area = 0;
      for (let k = 0; k <= n; k++) { const t = -12 + k * h; area += (k === 0 || k === n ? 1 : k % 2 ? 4 : 2) * Math.exp(-t * t / 2); }
      expect(normalShare(x), String(x)).toBeCloseTo(area * h / 3 / Math.sqrt(2 * Math.PI), 11);
    }
  });
  it('slopes are what the curves do', () => {
    for (const kind of ACTIVATIONS) if (kind !== 'step') for (const x of [-6, -2.3, -0.8, 0.4, 1.1, 3.7]) {
      const h = 1e-5; expect(slopeOf(kind, x), `${kind} ${x}`).toBeCloseTo((activate(kind, x + h) - activate(kind, x - h)) / (2 * h), 8);
    }
    expect(slopeOf('sigmoid', 0)).toBe(0.25); expect(slopeOf('tanh', 0)).toBe(1); expect(slopeOf('relu', 0)).toBe(0);
  });
  it('softmax adds up to 1, forgets a shift, and does not overflow', () => {
    const p = softmax([1, 2, 3]), all = [1, 2, 3].map(Math.exp), sum = all.reduce((a, b) => a + b);
    p.forEach((v, i) => expect(v).toBeCloseTo(all[i] / sum, 14));
    softmax([1001, 1002, 1003]).forEach((v, i) => expect(v).toBeCloseTo(p[i], 14));
    expect(softmax([2000, 0])).toEqual([1, 0]);
    expect(crossEntropy(p[2])).toBeCloseTo(scoresLoss([1, 2, 3], 2), 13);
    expect(scoresLoss([2000, 0], 1)).toBe(2000); expect(crossEntropy(1)).toBe(0);
    expect(meanSquaredError([1, 2], [3, 5])).toBe(6.5); expect(() => meanSquaredError([1], [])).toThrow();
  });
});
