import { describe, expect, it } from 'vitest';
import { isSequentialQuery, sequentialExplorerProblems, sequentialQueryValue, isSequential, type RecurrentExplorer, type SelfAttentionExplorer, type SequentialExplorer, type SequentialQuery } from '@/lib/ml/sequential';
import { HEADS, RECURRENT, SELF_ATTENTION } from './support/sequential-examples';

/* ENG-DL6: the queries and rules of the recurrent and self-attention explorers; the mathematics is tested in ml-recurrent and ml-attend. */
const value = (q: SequentialQuery) => { const v = sequentialQueryValue(q); return v.type === 'number' ? v.value : NaN; };
const [rnn, lstm, gru] = RECURRENT.cells.map(c => c.cell), inputs = [1, 0, 0], tokens = SELF_ATTENTION.sentences[0].tokens.map(t => t.vector);

describe('the queries', () => {
  it('a state, a memory, a gate and a candidate of a step, counted from 1', () => {
    const of = 'recurrent-step'; expect(value({ of, cell: rnn, inputs, step: 2, what: 'state' })).toBeCloseTo(Math.tanh(0.5 * Math.tanh(1)), 13);
    expect(value({ of, cell: lstm, inputs, step: 1, what: 'memory' })).toBeCloseTo(0.5 * Math.tanh(1), 13); expect(value({ of, cell: lstm, inputs, step: 3, what: 'forget' })).toBeCloseTo(1 / (1 + Math.exp(-4)), 13); expect(value({ of, cell: gru, inputs, step: 1, what: 'candidate' })).toBeCloseTo(Math.tanh(1), 13);
  });
  it('the slope by an input: the last of an RNN is x × (1 − h²)', () => { const h = Math.tanh(1 + 0.5 * Math.tanh(1)); expect(value({ of: 'recurrent-slope', cell: rnn, inputs: [1, 1], step: 2 })).toBeCloseTo(1 - h * h, 13); });
  it('a score, the same ÷ √d, a share and an output', () => {
    const e = Math.exp(1 / Math.SQRT2), share = (what: 'score' | 'scaled' | 'weight', column: number, mask?: 'causal') => value({ of: 'attention-share', tokens, row: 1, column, what, mask });
    expect(share('score', 3)).toBe(1); expect(share('scaled', 3)).toBeCloseTo(Math.SQRT1_2, 13); expect(share('weight', 3)).toBeCloseTo(e / (2 * e + 1), 13); expect([share('weight', 1, 'causal'), share('weight', 3, 'causal')]).toEqual([1, 0]);
    expect(value({ of: 'attention-output', tokens, row: 1, column: 2 })).toBeCloseTo(1 / (2 * e + 1), 13);
  });
  it('a sine code, its place from 0, and attention with the codes added', () => {
    const code = (place: number, column: number) => value({ of: 'position-code', place, wide: 4, column }); [0, 1, 0, 1].forEach((v, i) => expect(code(0, i + 1)).toBeCloseTo(v, 13)); expect([1, 2, 3, 4].map(c => code(3, c).toFixed(9))).toEqual([Math.sin(3), Math.cos(3), Math.sin(0.03), Math.cos(0.03)].map(v => v.toFixed(9)));
    const score = (positions?: true) => value({ of: 'attention-share', tokens, row: 2, column: 1, what: 'score', positions }); expect(score()).toBe(0); expect(score(true)).toBeCloseTo(Math.sin(1) * 1 + (1 + Math.cos(1)) * 1, 12);
  });
  it('counts what several heads take, with biases or without', () => {
    const count = (heads: number, what: 'head-width' | 'scores' | 'weights' | 'parameters') => value({ of: 'heads-count', wide: 64, heads, length: 10, what }); expect([count(8, 'head-width'), count(8, 'scores'), count(8, 'weights'), count(8, 'parameters')]).toEqual([8, 800, 4 * 64 * 64, 4 * (64 * 64 + 64)]); expect(count(1, 'parameters')).toBe(count(8, 'parameters'));
    expect(() => value({ of: 'heads-count', wide: 64, heads: 7, length: 10, what: 'scores' })).toThrow(/divides/); for (const [place, column] of [[-1, 1], [1.5, 1], [0, 5]]) expect(() => value({ of: 'position-code', place, wide: 4, column })).toThrow();
  });
  it('refuses what is not there', () => {
    const none: SequentialQuery[] = [{ of: 'recurrent-step', cell: rnn, inputs, step: 4, what: 'state' }, { of: 'recurrent-step', cell: rnn, inputs, step: 1, what: 'memory' }, { of: 'recurrent-step', cell: rnn, inputs, step: 1, what: 'forget' }, { of: 'recurrent-slope', cell: rnn, inputs: [1], step: 1 }, { of: 'attention-share', tokens, row: 4, column: 1, what: 'score' }, { of: 'attention-share', tokens, row: 1, column: 0, what: 'score' }, { of: 'attention-output', tokens, row: 1, column: 3 }, { of: 'attention-output', tokens, row: 1, column: 1, mask: 'padding', real: 0 }, { of: 'attention-output', tokens: [[1]], row: 1, column: 1 }, { of: 'attention-share', tokens, row: 1, column: 1, what: 'other' as never }];
    for (const q of none) expect(() => sequentialQueryValue(q), JSON.stringify(q)).toThrow();
  });
  it('are told apart from the others', () => { expect(['recurrent-step', 'attention-output', 'attention', 'toString'].map(of => isSequentialQuery({ of }))).toEqual([true, true, false, false]); });
});

describe('the rules of the explorers', () => {
  it('accept the examples, and ask for no dataset', () => { for (const x of [RECURRENT, SELF_ATTENTION, HEADS]) { expect(sequentialExplorerProblems(x)).toEqual([]); expect(isSequential(x)).toBe(true); expect(x.dataset).toBeUndefined(); } expect(isSequential({ type: 'attention' })).toBe(false); });
  const r = (change: Partial<RecurrentExplorer>) => ({ ...RECURRENT, ...change }), s = (change: Partial<SelfAttentionExplorer>) => ({ ...SELF_ATTENTION, ...change }), [one, two] = SELF_ATTENTION.sentences;
  const wrong: [string, SequentialExplorer, RegExp][] = [
    ['no title', r({ title: ' ' }), /title/], ['an unknown view', r({ views: ['other' as never] }), /distinct views/], ['two cells of a kind', r({ cells: [RECURRENT.cells[0], { ...RECURRENT.cells[0], label: '又一個' }] }), /at most one each/],
    ['a sequence without its view', r({ views: ['fade'] }), /a sequence exactly/], ['no fade for its view', r({ fade: undefined }), /a fade exactly/], ['one length', r({ fade: { first: 1, rest: 0, lengths: [5] } }), /two lengths/], ['a length too long', r({ fade: { first: 1, rest: 0, lengths: [5, 41] } }), /two lengths/],
    ['a slope of 0', r({ cells: [{ label: 'RNN', cell: { kind: 'rnn', state: { x: 1, h: 0, b: 0 } } }] }), /a slope is 0/], ['a short sequence', r({ sequences: [{ label: '短', inputs: [1] }] }), /短: 2…40 inputs/],
    ['no sentence', s({ sentences: [], masks: ['none'] }), /a sentence and weights/], ['a mask twice', s({ masks: ['none', 'none', 'padding'] }), /distinct masks/], ['padding without its mask', s({ masks: ['none'] }), /padding mask exactly/], ['a padding mask without padding', s({ sentences: [one] }), /padding mask exactly/],
    ['one head side by side', { ...HEADS, heads: [HEADS.heads[0]] }, /2…4 heads/], ['heads of unequal length', { ...HEADS, heads: [HEADS.heads[0], { label: '寬', query: [[0], [1]], key: [[0], [1]] }] }, /equally long values/], ['output weights that do not fit', { ...HEADS, out: [[1, 0]] }, /output weights have 2 rows of 2/], ['output weights without heads', s({ out: [[1, 0], [0, 1]] }), /only with the heads view/], ['positions without their codes', { ...HEADS, positions: undefined }, /needs positions/],
    ['uneven vectors', s({ sentences: [two, { label: '亂', tokens: [{ label: 'a', vector: [1] }, { label: 'b', vector: [1, 2] }] }] }), /亂: 2…8 tokens/], ['weights that do not fit', s({ heads: [{ label: '壞', query: [[1]] }] }), /rows of 1…4/], ['a token without a name', s({ sentences: [two, { label: '無', tokens: [{ label: ' ', vector: [1, 0] }, { label: 'b', vector: [1, 2] }] }] }), /every token has a name/],
  ];
  it.each(wrong)('refuse %s', (_, x, why) => { expect(sequentialExplorerProblems(x).join('\n')).toMatch(why); });
});
