import type { RecurrentExplorer, SelfAttentionExplorer, TransformerBlockExplorer, WindowExplorer } from '@/lib/ml/sequential';

/** ENG-DL7: twenty days, each number its day. */
export const WINDOW: WindowExplorer = {
  type: 'window', id: 'window-x', title: '視窗', description: '測試用。', views: ['cut', 'split'], series: { label: '客人', unit: '位', step: '天', values: Array.from({ length: 20 }, (_, i) => i + 1) },
  sizes: [4, 2], aheads: [1, 3], strides: [1, 2], split: { share: 0.3, seed: 1, gaps: [0, 2] },
};

/** ENG-DL6: cells and vectors small enough to work out by hand. With a gate's weights all 0 it stays half open. */
const HALF = { x: 0, h: 0, b: 0 }, TAKE = { x: 1, h: 0, b: 0 };
export const RECURRENT: RecurrentExplorer = {
  type: 'recurrent', id: 'recurrent-x', title: '循環', description: '測試用。', views: ['steps', 'fade'],
  cells: [{ label: 'RNN', cell: { kind: 'rnn', state: { x: 1, h: 0.5, b: 0 } } }, { label: 'LSTM', cell: { kind: 'lstm', forget: { x: 0, h: 0, b: 4 }, input: HALF, candidate: TAKE, output: HALF } }, { label: 'GRU', cell: { kind: 'gru', update: HALF, reset: HALF, candidate: { x: 1, h: 1, b: 0 } } }],
  sequences: [{ label: '先有後無', inputs: [1, 0, 0] }, { label: '一直有', inputs: [1, 1, 1, 1] }],
  fade: { first: 1, rest: 0, lengths: [5, 20] },
};
/** Two opposite directions and one between; the last token of the second sentence is padding. */
export const SELF_ATTENTION: SelfAttentionExplorer = {
  type: 'self-attention', id: 'attention-x', title: '自注意力', description: '測試用。', views: ['one', 'map'],
  sentences: [{ label: '三個詞', tokens: [{ label: '貓', vector: [1, 0] }, { label: '追', vector: [0, 1] }, { label: '狗', vector: [1, 0] }] }, { label: '補一格', tokens: [{ label: '貓', vector: [1, 0] }, { label: '跑', vector: [0, 1] }, { label: '補', vector: [5, 5] }], real: 2 }],
  heads: [{ label: '直接用向量' }, { label: '換一組', query: [[2, 0], [0, 2]], key: [[1, 0], [0, 1]], value: [[1], [3]] }],
  masks: ['none', 'causal', 'padding'],
};
/** Two heads of one number each over four tokens: one hears the first number, one the second; together they give both back, exchanged. */
export const HEADS: SelfAttentionExplorer = {
  type: 'self-attention', id: 'heads-x', title: '多頭', description: '測試用。', views: ['heads', 'positions', 'one'],
  sentences: [{ label: '四個詞', tokens: [{ label: '貓', vector: [2, 0] }, { label: '追', vector: [0, 2] }, { label: '狗', vector: [2, 0] }, { label: '跑', vector: [0, 2] }] }],
  heads: [{ label: '聽第一個數', query: [[1], [0]], key: [[1], [0]], value: [[1], [0]] }, { label: '聽第二個數', query: [[0], [1]], key: [[0], [1]], value: [[0], [1]] }],
  masks: ['none', 'causal'], out: [[0, 1], [1, 0]], positions: true,
};
const SAME = [[1, 0], [0, 1]];
/** A decoder's last block that changes nothing it need not: the vectors look by themselves, and the feed-forward part gives back what is above 0. The last token of the second sentence is padding. */
export const BLOCK: TransformerBlockExplorer = {
  type: 'transformer-block', id: 'block-x', title: '區塊', description: '測試用。', views: ['steps'],
  sentences: [{ label: '三個詞', tokens: [{ label: '貓', vector: [3, 1] }, { label: '追', vector: [1, 3] }, { label: '狗', vector: [3, 1] }] }, { label: '補一格', tokens: [{ label: '貓', vector: [3, 1] }, { label: '跑', vector: [1, 3] }, { label: '補', vector: [5, 4] }], real: 2 }],
  block: { self: { heads: [{}], out: SAME }, cross: { heads: [{}], out: SAME, memory: [[1, 0], [0, 1]] }, up: SAME, down: SAME, words: [[1, 0, 0], [0, 1, 0]] },
  memory: ['cat', 'dog'], words: ['貓', '狗', '跑'], masks: ['none', 'causal', 'padding'], orders: ['pre', 'post'], cut: true,
};
