import type { RecurrentExplorer, SelfAttentionExplorer } from '@/lib/ml/sequential';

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
