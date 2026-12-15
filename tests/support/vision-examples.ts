import type { ArchitectureExplorer, ConvExplorer } from '@/lib/ml/vision';

/** ENG-DL5: a picture, kernels, a stack and two networks small enough to work out by hand. */
export const PICTURE = [[1, 2, 0, 1], [0, 1, 3, 1], [2, 0, 1, 0], [1, 1, 0, 2]], CORNER = [[1, -1], [0, 1]], EDGE = [[1, 0, -1], [1, 0, -1], [1, 0, -1]];
export const CONV: ConvExplorer = {
  type: 'conv', id: 'conv-x', title: '卷積', description: '測試用。', views: ['slide', 'pool', 'stack'],
  pictures: [{ label: '甲', cells: PICTURE }, { label: '乙', cells: PICTURE.map(r => r.map(v => -v)) }], kernels: [{ label: '斜角', cells: CORNER }, { label: '左減右', cells: EDGE }], start: { stride: 1, padding: 0 },
  stacks: [{ label: '四層', side: 28, layers: [{ kind: 'conv', size: 5, stride: 1, padding: 0 }, { kind: 'pool', size: 2, stride: 2, padding: 0 }, { kind: 'conv', size: 5, stride: 1, padding: 0 }, { kind: 'pool', size: 2, stride: 2, padding: 0 }] },
    { label: '小圖', side: 4, layers: [{ kind: 'conv', size: 3, stride: 1, padding: 1 }, { kind: 'conv', size: 3, stride: 1, padding: 1 }] }],
};
export const ARCHITECTURE: ArchitectureExplorer = {
  type: 'architecture', id: 'architecture-x', title: '架構', description: '測試用。', views: ['layers', 'count', 'residual'],
  architectures: [
    { label: '小網路', input: { channels: 1, side: 8 }, layers: [{ kind: 'conv', name: '卷積一', out: 4, slide: { size: 3, stride: 1, padding: 1 } }, { kind: 'pool', name: '池化一', slide: { size: 2, stride: 2, padding: 0 } }, { kind: 'dense', name: '輸出層', out: 10 }] },
    { label: '殘差網路', input: { channels: 3, side: 8 }, layers: [{ kind: 'residual', name: '區塊一', out: 4, stride: 2 }, { kind: 'global-pool', name: '平均' }, { kind: 'dense', name: '輸出層', out: 2 }] }],
  count: { size: 3, from: 64, to: 64 }, residual: { width: 8, spread: 0.3, seed: 7, depths: [5, 30] },
};
