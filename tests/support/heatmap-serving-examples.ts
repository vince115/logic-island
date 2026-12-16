import type { ServingExplorer } from '@/lib/ml/deploy';
import type { HeatmapExplorer, PictureClass } from '@/lib/ml/inspect';

/* ENG-DL10: the explorers of DL23 and DL24, for the engine tests and the page tests. */
export const CLASS: PictureClass = { pictures: { side: 8, count: 80, noise: 0.1, ink: [0.5, 1], mark: 2, seed: 100 }, maps: 6, learn: { passes: 60, batch: 8, rate: 0.05, momentum: 0.9, seed: 1 }, exam: { count: 200, seed: 200 } };
export const HEATMAP: HeatmapExplorer = {
  type: 'heatmap', id: 'x-heatmap', title: '分數從哪裡來', description: '三個網路看同樣的圖章，只有亮點放的地方不同。', views: ['maps', 'check'], ...CLASS,
  nets: [{ label: '亮點都跟著「＋」', marking: 'plus' }, { label: '亮點隨機出現', marking: 'chance' }, { label: '沒看過亮點', marking: 'none' }],
  exams: [{ label: '亮點跟著「＋」', marking: 'plus' }, { label: '沒有亮點', marking: 'none' }, { label: '亮點換到「×」', marking: 'cross' }],
  heats: ['slope', 'cam', 'signed', 'path', 'cover'], shown: 6,
};
export const SERVING: ServingExplorer = {
  type: 'serving', id: 'x-serving', title: '一批裝幾張', description: '一台機器，圖一張一張來。', views: ['queue'],
  costs: [{ label: '一般', fixed: 8, each: 1 }, { label: '固定成本高', fixed: 30, each: 1 }], everies: [12, 50, 6], mosts: [1, 4, 16], waits: [0, 5, 20], count: 400, seed: 1,
};
