import { describe, expect, it } from 'vitest';
import { mlQueryValue, shapeOf, type MlQuery } from '@/lib/ml/lesson';
import { isVision, isVisionQuery, visionExplorerProblems, type ArchitectureExplorer, type ConvExplorer, type StackLayer, type VisionQuery } from '@/lib/ml/vision';
import { ARCHITECTURE, CONV, CORNER, EDGE, PICTURE } from './support/vision-examples';

// ENG-DL5: the queries and the rules of the convolution and architecture explorers. Every value is worked out by hand.
const value = (q: VisionQuery) => { const v = mlQueryValue(q as MlQuery, { datasets: [] }); if (v.type !== 'number') throw new Error(v.type); return v.value; };
const layers: StackLayer[] = CONV.stacks[0].layers, small = ARCHITECTURE.architectures[0], residual = ARCHITECTURE.architectures[1], stack = { depth: 5, width: 8, spread: 0.3, seed: 7 };

describe('the queries', () => {
  it('a cell of the feature map, with a stride, a padding and a bias; the kernel is not turned over', () => {
    const at = (row: number, column: number, more: Partial<Extract<VisionQuery, { of: 'feature' }>> = {}) => value({ of: 'feature', picture: PICTURE, kernel: CORNER, stride: 1, padding: 0, row, column, ...more });
    expect([at(1, 1), at(1, 2), at(1, 3), at(2, 1), at(2, 2), at(2, 3), at(3, 1), at(3, 2), at(3, 3)]).toEqual([0, 5, 0, -1, -1, 2, 3, -1, 3]);
    expect(at(1, 2, { kernel: [...CORNER].reverse().map(r => [...r].reverse()) })).toBe(2 - 1 + 3);
    expect(at(1, 1, { kernel: EDGE })).toBe(3 - 4); expect(at(2, 2, { stride: 2 })).toBe(3); expect(at(1, 1, { padding: 1 })).toBe(1); expect(at(1, 2, { bias: 0.5 })).toBe(5.5);
  });
  it('the side of an output, rounded down', () => {
    const side = (n: number, size: number, stride: number, padding: number) => value({ of: 'output-side', side: n, slide: { size, stride, padding } });
    expect([side(28, 5, 1, 0), side(28, 3, 1, 1), side(224, 11, 4, 2), side(7, 2, 2, 0)]).toEqual([24, 28, 55, 3]); expect(() => side(2, 5, 1, 0)).toThrow(/does not fit/);
  });
  it('a cell after pooling, of both kinds', () => {
    const at = (kind: 'max' | 'average', row: number, column: number) => value({ of: 'pooled', picture: PICTURE, kind, size: 2, stride: 2, row, column });
    expect([at('max', 1, 1), at('max', 1, 2), at('max', 2, 1), at('max', 2, 2)]).toEqual([2, 3, 2, 2]); expect([at('average', 1, 1), at('average', 1, 2), at('average', 2, 1), at('average', 2, 2)]).toEqual([1, 1.25, 1, 0.75]);
  });
  it('the side of a stack’s layer and what it sees', () => {
    const of = (what: 'side' | 'sees') => layers.map((_, i) => value({ of: 'stacked', side: 28, layers, layer: i + 1, what }));
    expect(of('side')).toEqual([24, 12, 8, 4]); expect(of('sees')).toEqual([5, 6, 14, 16]);
  });
  it('the parameters of a convolution and of a network, its shapes and a layer’s share', () => {
    expect(value({ of: 'conv-parameters', size: 3, from: 64, to: 64 })).toBe(36928); expect(value({ of: 'conv-parameters', size: 3, from: 64, to: 64, norm: true })).toBe(36992);
    const of = (what: 'parameters' | 'channels' | 'side' | 'share', layer?: string) => value({ of: 'architecture', architecture: small, what, layer });
    // 9·1·4 + 4; none; 4·4·4 inputs and a bias, for each of 10.
    expect([of('parameters', '卷積一'), of('parameters', '池化一'), of('parameters', '輸出層'), of('parameters')]).toEqual([40, 0, 650, 690]);
    expect([of('side', '池化一'), of('channels', '池化一'), of('channels')]).toEqual([4, 4, 10]); expect(of('share', '輸出層')).toBeCloseTo(650 / 690, 14); expect(() => of('share')).toThrow(/one layer/); expect(() => of('side', '沒有')).toThrow(/no layer/);
    // 3·3·3·4 + 8, 3·3·4·4 + 8 and the shortcut's 3·4 + 8.
    expect(value({ of: 'architecture', architecture: residual, layer: '區塊一', what: 'parameters' })).toBe(116 + 152 + 20);
  });
  it('the gradient of a deep stack’s layer, far smaller without the shortcuts', () => {
    const of = (depth: number, shortcut: boolean, layer = 1) => value({ of: 'deep-gradient', stack: { ...stack, depth }, shortcut, layer });
    expect(of(30, false)).toBeLessThan(of(5, false) / 1e6); expect(of(30, true)).toBeGreaterThan(1); expect(of(30, false, 30)).toBeLessThan(1e-6);
  });
  it('refuses what is not there', () => {
    const feature = { of: 'feature', picture: PICTURE, kernel: CORNER, stride: 1, padding: 0, row: 1, column: 1 } as const;
    for (const q of [{ ...feature, row: 4 }, { ...feature, column: 0 }, { ...feature, stride: 4 }, { ...feature, kernel: [[1, 2]] }, { ...feature, picture: [[1]] }, { of: 'pooled', picture: PICTURE, kind: 'middle', size: 2, stride: 2, row: 1, column: 1 }, { of: 'stacked', side: 28, layers, layer: 5, what: 'side' },
      { of: 'stacked', side: 3, layers, layer: 1, what: 'side' }, { of: 'conv-parameters', size: 3, from: 0, to: 4 }, { of: 'deep-gradient', stack: { ...stack, depth: 40 }, shortcut: true, layer: 1 }, { of: 'deep-gradient', stack: { ...stack, seed: -1 }, shortcut: true, layer: 1 }, { of: 'deep-gradient', stack, shortcut: true, layer: 6 }] as VisionQuery[]) expect(() => value(q), JSON.stringify(q)).toThrow();
  });
  it('are told apart from the others', () => { expect([isVisionQuery({ of: 'feature' }), isVisionQuery({ of: 'rows' }), isVisionQuery({ of: 'toString' })]).toEqual([true, false, false]); expect(shapeOf({ of: 'output-side', side: 4, slide: { size: 1, stride: 1, padding: 0 } })).toBe('number'); });
});

describe('the rules of the explorers', () => {
  it('accept the examples, and ask for no dataset', () => { for (const x of [CONV, ARCHITECTURE]) { expect(visionExplorerProblems(x)).toEqual([]); expect(isVision(x)).toBe(true); } expect([isVision({ type: 'graph' }), isVision({})]).toEqual([false, false]); });
  it.each<[string, Partial<ConvExplorer>, RegExp]>([
    ['no view', { views: [] }, /distinct views/], ['a view twice', { views: ['slide', 'slide', 'pool', 'stack'] }, /distinct views/], ['no title', { title: ' ' }, /title/], ['kernels nobody slides', { views: ['pool', 'stack'] }, /a kernel exactly when/], ['a slide without a start', { start: undefined }, /a start exactly when/],
    ['a stack view without a stack', { stacks: [] }, /a stack exactly when/], ['two pictures of one name', { pictures: [CONV.pictures[0], CONV.pictures[0]] }, /names of their own/], ['a ragged picture', { pictures: [{ label: '甲', cells: [[1, 2, 3], [1, 2], [1, 2, 3]] }] }, /a picture is/],
    ['a kernel of 4', { kernels: [{ label: '大', cells: PICTURE }] }, /a kernel is/], ['a stride of 0', { start: { stride: 0, padding: 0 } }, /stride/], ['a stack that runs out', { stacks: [{ label: '小', side: 4, layers }] }, /小: a layer does not fit/],
  ])('refuse a convolution explorer with %s', (_, over, message) => { expect(visionExplorerProblems({ ...CONV, ...over }).join('; ')).toMatch(message); });
  it.each<[string, Partial<ArchitectureExplorer>, RegExp]>([
    ['an unknown view', { views: ['layers', 'slide' as never] }, /distinct views/], ['a layers view without a network', { architectures: [] }, /an architecture exactly when/], ['a count nobody sees', { views: ['layers', 'residual'] }, /a layer to count exactly when/], ['a size the menu lacks', { count: { size: 4, from: 64, to: 64 } }, /the view offers/],
    ['one depth', { residual: { ...ARCHITECTURE.residual!, depths: [5] } }, /two depths/], ['a depth of 31', { residual: { ...ARCHITECTURE.residual!, depths: [5, 31] } }, /2…30 layers/], ['half a seed', { residual: { ...ARCHITECTURE.residual!, seed: 0.5 } }, /seed/],
    ['a network that does not fit', { architectures: [{ ...small, input: { channels: 1, side: 1 } }] }, /小網路: 池化一/],
  ])('refuse an architecture explorer with %s', (_, over, message) => { expect(visionExplorerProblems({ ...ARCHITECTURE, ...over }).join('; ')).toMatch(message); });
});
