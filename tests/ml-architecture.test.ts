import { describe, expect, it } from 'vitest';
import { architectureProblems, closeTanh, convParameters, denseParameters, drawStack, gradientSizes, layerRuns, stackedProblems, totalParameters, type ArchitectureSpec, type DeepStack, type DrawnStack } from '@/lib/ml/architecture';

// ENG-DL5, docs/curriculum/DL5A_CONVOLUTION_ENGINE.md §2.2. tests/python-deep.test.ts builds the same networks in torch.nn.
const slide = (size: number, stride = 1, padding = 0) => ({ size, stride, padding });
const SMALL: ArchitectureSpec = { label: '小網路', input: { channels: 3, side: 8 }, layers: [{ kind: 'conv', name: 'a', out: 4, slide: slide(3, 1, 1) }, { kind: 'pool', name: 'b', slide: slide(2, 2) }, { kind: 'residual', name: 'c', out: 4, stride: 1 }, { kind: 'residual', name: 'd', out: 6, stride: 2 }, { kind: 'dense', name: 'e', out: 5 }] };

describe('the layers of an architecture', () => {
  it('have the shapes and the parameters counted one by one', () => {
    const runs = layerRuns(SMALL);
    expect(runs.map(r => [r.to.channels, r.to.side])).toEqual([[4, 8], [4, 4], [4, 4], [6, 2], [5, 1]]);
    // 3·3·3 weights and a bias for each of 4; none; two of 3·3·4·4 + 2·4; 3·3·4·6 + 12, 3·3·6·6 + 12 and the shortcut's 4·6 + 12; 6·2·2 inputs and a bias for each of 5.
    expect(runs.map(r => r.parameters)).toEqual([112, 0, 304, 228 + 336 + 36, 125]); expect(totalParameters(SMALL)).toBe(1141);
  });
  it('a bias for every output channel, or two numbers of a norm; a bias forgotten is another count', () => {
    expect(convParameters(5, 1, 6)).toBe(156); expect(convParameters(5, 1, 6, true)).toBe(162); expect(convParameters(1, 256, 64)).toBe(16448); expect(denseParameters(400, 120)).toBe(48120); expect(convParameters(5, 1, 6)).not.toBe(5 * 5 * 6);
  });
  it.each<[string, Partial<ArchitectureSpec>, RegExp]>([
    ['a picture after a dense layer', { layers: [{ kind: 'dense', name: 'a', out: 2 }, { kind: 'pool', name: 'b', slide: slide(1) }] }, /no picture left/], ['two layers of one name', { layers: [{ kind: 'global-pool', name: 'a' }, { kind: 'dense', name: 'a', out: 2 }] }, /name of its own/],
    ['a kernel that does not fit', { layers: [{ kind: 'conv', name: 'a', out: 2, slide: slide(9) }] }, /does not fit/], ['no layers', { layers: [] }, /layers/], ['half a channel', { layers: [{ kind: 'dense', name: 'a', out: 1.5 }] }, /1 or more/],
  ])('refuses %s', (_, over, message) => { expect(architectureProblems(SMALL)).toEqual([]); expect(architectureProblems({ ...SMALL, ...over }).join()).toMatch(message); });
});
describe('the gradient through a deep stack', () => {
  const at = (depth: number): DeepStack => ({ depth, width: 4, spread: 0.6, seed: 3 });
  const answer = ({ weights, input }: DrawnStack, shortcut: boolean) => weights.reduce((x, w) => w.map((row, i) => Math.tanh(row.reduce((s, v, j) => s + v * x[j], 0)) + (shortcut ? x[i] : 0)), input).reduce((a, b) => a + b, 0);
  it('is the slope measured by moving every weight a little', () => {
    for (const shortcut of [false, true]) {
      const drawn = drawStack(at(5)), h = 1e-6, sizes = gradientSizes(drawn, shortcut);
      drawn.weights.forEach((w, l) => {
        const squares = w.flatMap((row, i) => row.map((_, j) => { const by = (d: number) => answer({ ...drawn, weights: drawn.weights.map((v, m) => m !== l ? v : v.map((r, a) => r.map((u, b) => a === i && b === j ? u + d : u))) }, shortcut); return ((by(h) - by(-h)) / (2 * h)) ** 2; }));
        expect(sizes[l]).toBeCloseTo(Math.sqrt(squares.reduce((a, b) => a + b, 0)), 7);
      });
    }
  });
  it('keeps its digits where the numbers are tiny', () => {
    for (const x of [0, 1e-12, -1e-8, 3e-5, 0.01, -0.3, 0.4999, 0.5, -2, 9]) expect(Math.abs(closeTanh(x) - Math.tanh(x)), String(x)).toBeLessThanOrEqual(4e-15 * Math.abs(Math.tanh(x)));
  });
  it('almost disappears without shortcuts as the stack gets deeper, and not with them', () => {
    const first = (depth: number, shortcut: boolean) => gradientSizes(drawStack({ depth, width: 8, spread: 0.3, seed: 7 }), shortcut)[0];
    expect(first(30, false)).toBeLessThan(first(5, false) / 1e6); expect(first(30, true)).toBeGreaterThan(first(5, true) / 10);
  });
  it('refuses a stack too deep, too wide or without weights', () => { expect(stackedProblems(at(30))).toEqual([]); expect(stackedProblems({ depth: 31, width: 9, spread: 0, seed: 1 })).toHaveLength(3); });
});
