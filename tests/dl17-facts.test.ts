import { describe, expect, it } from 'vitest';
import { DL17 } from '@/content/curriculum/content/DL17';
import { attended, codeProducts, manyHeads, positionCode, withPositions, type Mask } from '@/lib/ml/attend';
import type { SelfAttentionExplorer } from '@/lib/ml/sequential';

/* DL17's prose against the page's own attention. The dl-python job runs the programs. */
const text = JSON.stringify(DL17.sections), x = (id: string) => DL17.ml!.explorers.find(e => e.id === id) as SelfAttentionExplorer, vectors = (id: string, s = 0) => x(id).sentences[s].tokens.map(t => t.vector);
const shown = (v: number) => `${Number(v.toFixed(3))}`, says = (part: string) => expect(text).toContain(part);

describe('DL17 says what the page computes', () => {
  it('without positions one head finds both animals and the other nothing; with them it looks at the token before', () => {
    const tokens = vectors('dl17-x-heads'), [before, animals] = x('dl17-x-heads').heads, look = (t: number[][], h: typeof before) => attended(t, h).looks.map(l => l.weights);
    expect(x('dl17-x-heads').sentences[0].tokens.map(t => t.label)).toEqual(['巷口', '有', '黑狗', '追', '白貓']); expect(look(tokens, animals)[3].map(w => w.toFixed(2))).toEqual(['0.00', '0.00', '0.50', '0.00', '0.50']); says('「黑狗」和「白貓」各 0.50');
    for (const w of look(tokens, before).flat()) expect(w).toBeCloseTo(0.2, 12); says('每一格都是 0.2');
    const placed = look(withPositions(tokens), before); for (let t = 1; t < 5; t++) expect(placed[t].indexOf(Math.max(...placed[t])), `${t}`).toBe(t - 1); expect(placed[0].indexOf(Math.max(...placed[0]))).toBe(0); expect(placed[3][2].toFixed(2)).toBe('0.93'); says('「追」有 0.93 的注意力在「黑狗」');
  });
  it('the codes go by the distance, and tell the dog that chases from the cat that does', () => {
    const p = codeProducts(3, 4); expect([p[0][1], p[1][2]].map(v => v.toFixed(2))).toEqual(['1.54', '1.54']); expect(p[0][2].toFixed(3)).toBe('0.584'); says('相隔一個字都是 1.54，相隔兩個字都是 0.584');
    expect(x('dl17-x-order').sentences.map(s => s.tokens.map(t => t.label).join(''))).toEqual(['狗追貓', '貓追狗']); const [a, b] = [0, 1].map(s => vectors('dl17-x-order', s)), out = (t: number[][]) => attended(t).looks[1].output, gap = (u: number[], v: number[]) => Math.max(...u.map((n, i) => Math.abs(n - v[i])));
    expect(gap(out(a), out(b))).toBeLessThan(1e-12); expect(gap(out(withPositions(a)), out(withPositions(b)))).toBeGreaterThan(0.1);
  });
  it('the padding takes a share until it is masked; the first token sees itself alone under the causal mask', () => {
    const { real } = x('dl17-x-masks').sentences[0], row = (mask: Mask) => attended(vectors('dl17-x-masks'), {}, mask, real).looks[0].weights; expect((row('none')[3] + row('none')[4]).toFixed(2)).toBe('0.37'); says('「白貓」有 0.37 的注意力給了兩個「補」');
    expect(row('padding').slice(3)).toEqual([0, 0]); expect(row('padding').reduce((a, b) => a + b)).toBeCloseTo(1, 12); expect(row('causal')).toEqual([1, 0, 0, 0, 0]); expect(x('dl17-x-masks').sentences[0].tokens.slice(real).map(t => t.label)).toEqual(['補', '補']);
  });
  it('the shapes of the table are those of the numbers given', () => { expect(512 / 8).toBe(64); says('512 ÷ 8 ＝ 64'); expect(4 * (64 * 64 + 64)).toBe(16_640); says('16,640 個參數'); const all = manyHeads(withPositions(vectors('dl17-x-heads')), x('dl17-x-heads').heads, 'none', 5, x('dl17-x-heads').out); expect([all.joined[0].length, all.output[0].length]).toEqual([4, 4]); });
  it('the wrong answers are what the mistakes give', () => {
    const [count, sine] = DL17.ml!.exercises, wide = 768, heads = 12, n = 200; expect(count.mistakes.map(m => m.answer)).toEqual([{ each: `${wide}`, scores: `${heads * n * n}`, parameters: `${heads * 4 * (wide * wide + wide)}` }, { each: `${wide / heads}`, scores: `${n * n}`, parameters: `${4 * wide * wide}` }]);
    const at = (code: number[][]) => ({ zero: shown(code[0][1]), sin: shown(code[1][0]), cos: shown(code[1][1]), slow: shown(code[1][2]) }), degrees = (p: number) => positionCode(p * Math.PI / 180, 4); expect(sine.mistakes.map(m => m.answer)).toEqual([at([degrees(0), degrees(2)]), at([positionCode(1, 4), positionCode(3, 4)])]);
  });
});
