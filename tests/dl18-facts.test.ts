import { describe, expect, it } from 'vitest';
import { DL18 } from '@/content/curriculum/content/DL18';
import { attentionParameters, blockParameters, blockSteps, feedParameters, modelParameters, normParameters } from '@/lib/ml/block';
import type { TransformerBlockExplorer } from '@/lib/ml/sequential';

/* DL18's prose and tables against the page's own block. The dl-python job runs the programs. */
const text = JSON.stringify(DL18.sections), says = (part: string) => expect(text).toContain(part), shown = (v: number) => `${Number(v.toFixed(3))}`, whole = (v: number) => v.toLocaleString('en-US');
const x = (id: string) => DL18.ml!.explorers.find(e => e.id === id) as TransformerBlockExplorer, steps = (id: string, run = {}, s = 0) => blockSteps(x(id).sentences[s].tokens.map(t => t.vector), x(id).block, { mask: x(id).masks[0], order: x(id).orders[0], ...run });
const top = (row: readonly number[]) => row.indexOf(Math.max(...row));

describe('DL18 says what the page computes', () => {
  it('the encoder: six steps of one shape, the first worked out, and the input kept by the third', () => {
    const run = steps('dl18-x-encoder'); expect(run.map(s => s.kind)).toEqual(['norm', 'attention', 'add', 'norm', 'feed', 'add']); for (const s of run) expect([s.output.length, s.output[0].length]).toEqual([4, 4]); says('六步的形狀都是 4 × 4');
    expect(run[0].input[0]).toEqual([2, 0, 0, 0]); expect(Math.sqrt((2.25 + 3 * 0.25) / 4).toFixed(3)).toBe('0.866'); expect(run[0].output[0].map(v => v.toFixed(2))).toEqual(['1.73', '-0.58', '-0.58', '-0.58']); says('平均 0.5，離散程度 0.866，變成（1.73, −0.58, −0.58, −0.58）');
    expect(run[2].around).toEqual(run[0].input); expect(steps('dl18-x-encoder', { shortcut: false })[2].output).toEqual(run[1].output); expect(blockSteps(x('dl18-x-encoder').sentences[1].tokens.map(t => t.vector), x('dl18-x-encoder').block, { mask: 'padding', real: x('dl18-x-encoder').sentences[1].real })[1].heads![0].looks[0].weights.slice(2)).toEqual([0, 0]);
  });
  it('the decoder reads the message in the order the English needs, and says the next word at every place', () => {
    const run = steps('dl18-x-decoder'), { memory, words, sentences } = x('dl18-x-decoder'), looks = run.find(s => s.kind === 'cross')!.heads![0].looks; expect(looks.map(l => memory![top(l.weights)])).toEqual(['有', '房間', '明天']); for (const l of looks) expect(Math.max(...l.weights).toFixed(2)).toBe('1.00'); says('1.00 的注意力在「有」');
    expect(run.at(-1)!.output.map(r => words![top(r)])).toEqual(['any', 'rooms', 'tomorrow']); expect(sentences[0].tokens.map(t => t.label)).toEqual(['〈開始〉', 'any', 'rooms']);
  });
  it('the next word at each place, in either order of the norms', () => {
    const run = steps('dl18-x-next'), { words } = x('dl18-x-next'); expect([run.at(-1)!.output.length, run.at(-1)!.output[0].length]).toEqual([3, 4]); expect(run.at(-1)!.output[2][3].toFixed(3)).toBe('0.626'); says('猜「嗎」的機率是 0.626');
    for (const order of x('dl18-x-next').orders) expect(steps('dl18-x-next', { order }).at(-1)!.output.map(r => words![top(r)]), order).toEqual(['還有', '房間', '嗎']);
  });
  it('the table of the original sizes, part by part, and the two totals', () => {
    const t = DL18.sections.find(s => s.id === 'dl18-size')!.blocks.find(b => b.type === 'table')!; if (t.type !== 'table') throw new Error('no table'); const size = { wide: 512, hidden: 2048, layers: 6, words: 10_000 }, own = modelParameters({ ...size, tied: false }), tied = modelParameters({ ...size, tied: true });
    expect(t.rows.map(r => r[2])).toEqual([own.embedding, attentionParameters(512), feedParameters(512, 2048), 2 * normParameters(512), own.blocks, own.norm, own.output].map(whole)); says(`6 × ${whole(blockParameters(512, 2048))}`); says(`${whole(own.total)} 個`); says(`${whole(tied.total)} 個`); expect(feedParameters(512, 2048) / blockParameters(512, 2048)).toBeCloseTo(2 / 3, 2);
    const printed = DL18.examples.find(e => e.id === 'dl18-e-size')!.output!, small = modelParameters({ wide: 128, hidden: 512, layers: 4, words: 1000, tied: false }); for (const v of [small.embedding, small.blocks, small.norm, small.total, small.total - small.output]) expect(printed).toContain(whole(v)); expect(printed).toContain(`${blockParameters(128, 512)} 解碼器區塊: ${blockParameters(128, 512, true)}`);
  });
  it('the wrong answers are what the mistakes give', () => {
    const [norm, count, read] = DL18.ml!.exercises, a = [4, 2, 2, 0], b = a.map(v => v + 10), across = (i: number) => { const mean = (a[i] + b[i]) / 2, spread = Math.abs(a[i] - b[i]) / 2; return [(a[i] - mean) / spread, (b[i] - mean) / spread].map(shown); };
    expect(norm.mistakes.map(m => m.answer)).toEqual([{ first: shown((4 - 2) / 2), middle: '0', other: shown((14 - 12) / 2) }, { first: across(0)[0], middle: across(1)[0], other: across(0)[1] }]);
    const w = 256, h = 1024, bare = { attention: 4 * w * w, feed: 2 * w * h }; expect(count.mistakes.map(m => m.answer)).toEqual([{ attention: `${bare.attention}`, feed: `${bare.feed}`, encoder: `${bare.attention + bare.feed}`, decoder: `${2 * bare.attention + bare.feed}` }, { attention: `${attentionParameters(w)}`, feed: `${feedParameters(w, h)}`, encoder: `${blockParameters(w, h)}`, decoder: `${blockParameters(w, h, true) - normParameters(w)}` }]);
    const run = steps('dl18-x-next'), right = { look: shown(run[2].output[2][2]), score: shown(run[7].output[2][3]), share: shown(run[8].output[2][3]), before: shown(run[8].output[1][2]) }; expect(read.mistakes.map(m => m.answer)).toEqual([{ ...right, look: shown(run[1].output[2][2]) }, { ...right, before: shown(run[8].output[2][2]) }]);
  });
});
