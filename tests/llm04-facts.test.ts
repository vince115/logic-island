import { describe, expect, it } from 'vitest';
import { LLM04 } from '@/content/curriculum/content/LLM04';
import { blockSteps } from '@/lib/ml/block';
import { attended, type Mask } from '@/lib/ml/attend';
import { crossEntropy, scoresLoss, softmax } from '@/lib/ml/net';
import type { SelfAttentionExplorer, TransformerBlockExplorer } from '@/lib/ml/sequential';

/* LLM04's prose, tables, program outputs and mistakes against the page's own engine. CI runs the NumPy programs. */
const text = JSON.stringify(LLM04.sections), says = (part: string) => expect(text).toContain(part), p3 = (v: number) => v.toFixed(3), shown = (v: number) => `${Number(v.toFixed(3))}`;
const block = (id: string) => LLM04.ml!.explorers.find(e => e.id === id) as TransformerBlockExplorer, NEXT = block('llm04-m-next'), COVER = block('llm04-m-cover'), WORDS = NEXT.words!;
const steps = (x: TransformerBlockExplorer, sentence: string, mask: Mask) => blockSteps(x.sentences.find(s => s.label === sentence)!.tokens.map(t => t.vector), x.block, { mask, order: 'pre' });
const shares = (x: TransformerBlockExplorer, sentence: string, mask: Mask, word: string) => { const s = x.sentences.find(s => s.label === sentence)!; return steps(x, sentence, mask).at(-1)!.output[s.tokens.findIndex(t => t.label === word)]; };
const of = (row: readonly number[], word: string) => row[WORDS.indexOf(word)], top = (row: readonly number[]) => row.indexOf(Math.max(...row));
const output = (id: string) => LLM04.examples.find(e => e.id === id)!.output!;

describe('LLM04 says what the page computes', () => {
  it('the next word: nine steps, and the same 喝 followed by another drink after another time of day', () => {
    const run = steps(NEXT, '早上 喝 咖啡', 'causal'); expect(run.map(s => s.kind)).toEqual(['norm', 'attention', 'add', 'norm', 'feed', 'add', 'norm', 'logits', 'shares']); says('從第 1 步按到第 9 步'); says('第 8 步「輸出層」就是語言模型頭，第 9 步是 softmax');
    expect([run[7].output.length, run[7].output[0].length, WORDS.length]).toEqual([4, 6, 6]); says('輸入 4 個 token，輸出就有 4 列'); says('d 是 4，V 是 6');
    const row = shares(NEXT, '早上 喝 咖啡', 'causal', '喝'); expect([p3(of(run[7].output[2], '咖啡')), p3(of(row, '咖啡')), p3(of(row, '茶'))]).toEqual(['3.025', '0.733', '0.144']); says('「咖啡」的分數是 3.025，機率是 0.733；「茶」只有 0.144');
    expect(p3(of(shares(NEXT, '晚上 喝 茶', 'causal', '喝'), '茶'))).toBe('0.733');
    for (const [sentence, time] of [['早上 喝 咖啡', 1], ['晚上 喝 茶', 1]] as const) expect(top(steps(NEXT, sentence, 'causal')[1].heads![0].looks[2].weights)).toBe(time);
  });
  it('the mask: without it 喝 looks at the answer, with it nothing before a changed word changes', () => {
    const x = LLM04.ml!.explorers.find(e => e.id === 'llm04-m-mask') as SelfAttentionExplorer, tea = x.sentences[0], look = (mask: Mask) => attended(tea.tokens.map(t => t.vector), x.heads[0], mask).looks[2].weights;
    expect(tea.label).toBe('早上 喝 茶'); expect(look('causal').map(v => v.toFixed(2))).toEqual(['0.00', '1.00', '0.00', '0.00']); expect(look('none').map(v => v.toFixed(2))).toEqual(['0.00', '0.00', '0.00', '1.00']); says('「喝」的注意力全部在「早上」，權重是 1');
    const [honest, peeked] = (['causal', 'none'] as const).map(m => shares(NEXT, '早上 喝 茶', m, '喝')); expect([p3(of(honest, '茶')), p3(of(peeked, '茶'))]).toEqual(['0.144', '0.647']); expect(of(peeked, '茶')).toBeGreaterThan(of(peeked, '咖啡')); says('「茶」從 0.144 變成 0.647');
    const same = (mask: Mask) => steps(NEXT, '早上 喝 咖啡', mask)[7].output.map((row, i) => row.every((v, j) => v === steps(NEXT, '早上 喝 茶', mask)[7].output[i][j]));
    expect(same('causal')).toEqual([true, true, true, false]); expect(same('none')).toEqual([false, false, false, false]);
  });
  it('the losses of a sentence moved by one place, in the table and in the program', () => {
    const table = LLM04.sections.find(s => s.id === 'llm04-shift')!.blocks.find(b => b.type === 'table')!; if (table.type !== 'table') throw new Error('no table');
    const losses = (sentence: string) => { const words = sentence.split(' '), run = steps(NEXT, sentence, 'causal').at(-1)!.output; return [...words, '〈結束〉'].map((w, i) => of(run[i], w)); }, mean = (a: number[]) => a.reduce((s, p) => s + crossEntropy(p), 0) / a.length;
    const coffee = losses('早上 喝 咖啡'), tea = losses('早上 喝 茶'); expect(table.rows.map(r => r.slice(3))).toEqual(coffee.map(p => [p3(p), p3(crossEntropy(p))])); expect(table.rows.map(r => r[2])).toEqual(['早上', '喝', '咖啡', '〈結束〉']);
    expect(p3(mean(coffee))).toBe('0.351'); says('四個平均是 0.351'); expect([p3(crossEntropy(coffee[2])), p3(crossEntropy(tea[2]))]).toEqual(['0.311', '1.940']); says('從 0.311 升到 1.940');
    for (const a of [coffee, tea]) { expect(output('llm04-e-loss')).toContain(`答對的機率: ${a.map(p => p.toFixed(2)).join(' ')}`); expect(output('llm04-e-loss')).toContain(`損失: ${a.map(p => crossEntropy(p).toFixed(2)).join(' ')}  平均: ${mean(a).toFixed(2)}`); }
  });
  it('the programs print the numbers of the explorer', () => {
    const run = steps(NEXT, '早上 喝 咖啡', 'causal').at(-1)!.output; for (const [i, word] of ['〈開始〉', '早上', '喝'].entries()) expect(output('llm04-e-forward')).toContain(`看到「${word}」為止 -> ${WORDS[top(run[i])]} ${Math.max(...run[i]).toFixed(2)}`);
    for (const [mask, name] of [['causal', '\n有遮罩'], ['none', '\n沒有遮罩']] as const) { const row = shares(NEXT, '早上 喝 茶', mask, '喝'); expect(output('llm04-e-mask')).toContain(`${name}: 「喝」後面，咖啡 ${of(row, '咖啡').toFixed(2)}，茶 ${of(row, '茶').toFixed(2)}`); }
    // The greedy sentences, word by word on the page's block; the model is the program's, vector by vector.
    const vector = new Map(NEXT.sentences.flatMap(s => s.tokens.map(t => [t.label, t.vector] as const))), write = (start: string[]) => { const said = [...start]; for (let i = 0; i < 8; i++) { const padded = said.length < 2 ? [...said, '喝'] : said, next = WORDS[top(blockSteps(padded.map(w => vector.get(w)!), NEXT.block, { mask: 'causal' }).at(-1)!.output[said.length - 1])]; if (next === '〈結束〉') return said.join(' '); said.push(next); } return 'limit'; };
    const lines = output('llm04-e-generate').split('\n'); expect(lines.slice(0, 2)).toEqual([['〈開始〉'], ['〈開始〉', '晚上']].map(s => `每次選最高: ${write(s)}（寫完）`)); says('永遠是「早上 喝 咖啡」');
    expect(lines[4]).toMatch(/（到達上限）$/); expect(lines[4].replace(/^照機率抽: 〈開始〉 |（到達上限）$/g, '').split(' ')).toHaveLength(8); says('第三次一路抽不到〈結束〉，寫滿 8 個才停');
    for (const e of LLM04.examples) for (const row of NEXT.block.words!) expect(e.code.Python, e.id).toContain(`[${row.join(', ')}]`);
  });
  it('scores into shares: the worked example, and a number added to all of them', () => {
    const a = softmax([3, 1, 0]); expect(a.map(p3)).toEqual(['0.844', '0.114', '0.042']); says('0.844、0.114、0.042'); expect((Math.exp(3) + Math.exp(1) + 1).toFixed(1)).toBe('23.8'); for (const [i, v] of softmax([13, 11, 10]).entries()) expect(v).toBeCloseTo(a[i], 12);
  });
  it('a covered word needs the words on both sides when its clue comes after it', () => {
    const at = (sentence: string, mask: Mask) => shares(COVER, sentence, mask, '〈蓋住〉'), w = COVER.words!;
    expect(COVER.covered).toBe(true); for (const [sentence, word] of [['〈蓋住〉 喝 咖啡', '早上'], ['〈蓋住〉 喝 茶', '晚上'], ['早上 喝 〈蓋住〉', '咖啡'], ['晚上 喝 〈蓋住〉', '茶']]) expect(w[top(at(sentence, 'none'))], sentence).toBe(word);
    expect(p3(at('〈蓋住〉 喝 咖啡', 'none')[0])).toBe('0.626'); says('機率 0.626'); const blind = at('〈蓋住〉 喝 咖啡', 'causal'); expect([p3(blind[0]), p3(blind[1])]).toEqual(['0.273', '0.273']); expect(blind).toEqual(at('〈蓋住〉 喝 茶', 'causal')); says('變成一樣的 0.273');
    expect(at('早上 喝 〈蓋住〉', 'causal')).toEqual(at('早上 喝 〈蓋住〉', 'none')); says('則完全不受影響');
  });
  it('the wrong answers are what the mistakes give', () => {
    const [hand, read] = LLM04.ml!.exercises, s = [3, 1, 0], sum = (a: number[]) => a.reduce((x, y) => x + y, 0), moved = s.map(v => v + 10), right = { first: shown(softmax(s)[0]), second: shown(softmax(s)[1]), moved: shown(softmax(moved)[0]) };
    expect(hand.mistakes.map(m => m.answer)).toEqual([{ first: shown(3 / sum(s)), second: shown(1 / sum(s)), moved: shown(13 / sum(moved)), loss: shown(crossEntropy(1 / sum(s))) }, { ...right, loss: shown(scoresLoss(s, 0)) }]);
    const coffee = steps(NEXT, '早上 喝 咖啡', 'causal'), row = (mask: Mask, word: string) => shares(NEXT, '早上 喝 茶', mask, word), good = { start: shown(of(coffee[8].output[0], '晚上')), score: shown(of(coffee[7].output[2], '茶')), honest: shown(of(row('causal', '喝'), '咖啡')), peeked: shown(of(row('none', '喝'), '咖啡')) };
    expect(read.mistakes.map(m => m.answer)).toEqual([{ ...good, score: shown(of(coffee[8].output[2], '茶')) }, { ...good, honest: shown(of(row('causal', '茶'), '咖啡')), peeked: shown(of(row('none', '茶'), '咖啡')) }]);
  });
});
