import type { MlDataset } from '@/lib/ml/data';
import type { BackpropExplorer, CheckpointExplorer, ClinicExplorer, GraphExplorer, NormExplorer, TrainingExplorer, TransferExplorer } from '@/lib/ml/learn';

/* ENG-DL2: small made-up explorers, so that the engine is tested apart from what any lesson says. */
export const XOR_DATA: MlDataset = {
  id: 'xor', title: '兩個開關', note: '測試用的四列。',
  columns: [{ id: 'a', label: '開關甲', type: 'number' }, { id: 'b', label: '開關乙', type: 'number' }, { id: 'lamp', label: '燈', type: 'category', values: ['暗', '亮'] }],
  rows: [[0, 0, '暗'], [0, 1, '亮'], [1, 0, '亮'], [1, 1, '暗']],
};
/** y = (a × b + a)²: a is used twice, so two paths lead back to it. */
export const GRAPH: GraphExplorer = {
  type: 'graph', id: 'graph-x', title: '計算圖', description: '測試用。', views: ['values', 'backward', 'forward', 'check'],
  graphs: [
    { label: '平方', graph: { nodes: [{ id: 'a', value: 2 }, { id: 'b', value: 3 }, { id: 'ab', op: 'mul', from: ['a', 'b'] }, { id: 's', op: 'add', from: ['ab', 'a'] }, { id: 'y', op: 'square', from: ['s'] }] },
      places: { a: [0, 0], b: [0, 2], ab: [1, 2], s: [2, 1], y: [3, 1] }, input: { a: { min: -3, max: 3, step: 0.5 }, b: { min: -3, max: 3, step: 0.5 } } },
    { label: '差', graph: { nodes: [{ id: 'p', value: 1 }, { id: 'q', value: 4 }, { id: 'd', op: 'sub', from: ['p', 'q'] }] }, places: { p: [0, 0], q: [0, 1], d: [1, 0.5] }, input: { p: { min: 0, max: 5, step: 1 }, q: { min: 0, max: 5, step: 1 } } },
  ],
};
/** z = 2·1 − 1·2 + 1 = 1, relu 1; answer 3·1 − 1 = 2, target 5: worked out by hand in ml-train.test.ts. */
export const BACKPROP: BackpropExplorer = {
  type: 'backprop', id: 'backprop-x', title: '反向傳播', description: '測試用。', views: ['passes', 'check', 'update', 'work'], loss: 'squared', rates: [0.01, 0.02],
  net: { inputs: ['x1', 'x2'], layers: [{ weights: [[2, -1]], bias: [1], activation: 'relu' }, { weights: [[3]], bias: [-1], activation: 'identity' }] }, rows: [{ x: [1, 2], t: [5] }, { x: [2, 1], t: [10] }],
};
/** 24 places on a grid, lit to the right but for three rows told wrong: enough rows to keep some back. */
export const HELD_DATA: MlDataset = {
  ...XOR_DATA, id: 'held', title: '右邊的燈', note: '測試用的 24 列。',
  rows: Array.from({ length: 24 }, (_, i) => [i % 6, Math.floor(i / 6), i % 6 >= 3 !== [4, 13, 21].includes(i) ? '亮' : '暗']),
};
export const HELD: TrainingExplorer = {
  type: 'training', id: 'held-x', title: '留一些當驗證', description: '測試用。', views: ['train', 'weights', 'table'], dataset: 'held', columns: ['a', 'b'], target: 'lamp', held: { rows: 8, seed: 2 },
  choices: { hidden: [[6]], activations: ['tanh'], inits: ['xavier'], rates: [0.3], batches: [4, 16], epochs: 150, seed: 3 },
};
/** The same places, lit from one column further on: a like task. Lit by the row: another one. */
const lit = (id: string, on: (i: number) => boolean): MlDataset => ({ ...HELD_DATA, id, title: id, rows: Array.from({ length: 24 }, (_, i) => [i % 6, Math.floor(i / 6), on(i) ? '亮' : '暗']) });
export const TRANSFER_DATA = [HELD_DATA, lit('like', i => i % 6 >= 4), lit('other', i => i >= 12)];
export const TRANSFER: TransferExplorer = {
  type: 'transfer', id: 'transfer-x', title: '遷移', description: '測試用。', views: ['ways', 'table'], dataset: 'held', columns: ['a', 'b'], target: 'lamp', held: { rows: 12, seed: 2 },
  tasks: [{ label: '相近', data: TRANSFER_DATA[1] }, { label: '不相干', data: TRANSFER_DATA[2] }], sizes: [8, 12], tuneRates: [0.1, 5], spec: { hidden: [4, 4], activation: 'tanh', before: { rate: 0.3, batch: 8, epochs: 40 }, rate: 0.1, epochs: 30, seed: 3 },
};
export const CHECKPOINT: CheckpointExplorer = {
  type: 'checkpoint', id: 'checkpoint-x', title: '檢查點', description: '測試用。', views: ['resume', 'accumulate', 'table'], dataset: 'held', columns: ['a', 'b'], target: 'lamp', held: { rows: 8, seed: 2 },
  hidden: [4], activation: 'tanh', spec: { rate: 0.1, half: 4, momentum: 0.9, batch: 4, epochs: 12, seed: 3 }, cuts: [6, 2], parts: { batches: [12, 10], sizes: [4, 5] },
};
export const CLINIC: ClinicExplorer = {
  type: 'clinic', id: 'clinic-x', title: '診所', description: '測試用。', views: ['curves', 'batch', 'fix', 'table'], dataset: 'held', columns: ['a', 'b'], target: 'lamp', held: { rows: 8, seed: 2 },
  spec: { hidden: [6], activation: 'relu', rate: 0.1, batch: 4, epochs: 20, seed: 3, wrong: { big: 20, small: 0.0005, raw: { column: 1, times: 200, plus: 1000 }, few: 6 } },
  patients: [{ name: '甲', ill: 'raw' }, { name: '乙', ill: 'uncleared' }, { name: '丙', ill: 'healthy' }], test: { rows: 6, passes: 50 },
};
export const TRAINING: TrainingExplorer = {
  type: 'training', id: 'training-x', title: '訓練', description: '測試用。', views: ['train', 'inits', 'sizes', 'weights', 'table'], dataset: 'xor', columns: ['a', 'b'], target: 'lamp',
  choices: { hidden: [[4], [4, 4, 4, 4]], activations: ['tanh', 'sigmoid'], inits: ['xavier', 'zero', 'large'], rates: [0.5, 0.1], batches: [4, 1], clips: [null, 1], epochs: 400, seed: 3 },
};
/** ENG-DL4: three rows of two features, by hand: the first column has mean 2 and variance 8/3, the first row mean 2 and variance 4. */
export const NORM: NormExplorer = {
  type: 'normalize', id: 'norm-x', title: '標準化', description: '測試用。', views: ['by', 'kept'], features: ['高', '寬'], range: { min: -10, max: 10, step: 1 },
  rows: [{ label: '甲', values: [0, 4] }, { label: '乙', values: [2, 6] }, { label: '丙', values: [4, 2] }], later: { batches: [[[0, 4], [2, 6]], [[4, 2], [6, 2]]], times: 12, row: [1, 1] },
};
