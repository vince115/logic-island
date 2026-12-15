import { describe, expect, it } from 'vitest';
import { DL16 } from '@/content/curriculum/content/DL16';
import { mulberry32 } from '@/lib/llm/prng';
import { attended } from '@/lib/ml/attend';
import type { SelfAttentionExplorer } from '@/lib/ml/sequential';

/* DL16's prose against the page's own attention. */
const text = JSON.stringify(DL16.sections), x = (id: string) => DL16.ml!.explorers.find(e => e.id === id) as SelfAttentionExplorer;
const look = (id: string, sentence: number, head: number) => attended(x(id).sentences[sentence].tokens.map(t => t.vector), x(id).heads[head]).looks;

describe('DL16 says what the page computes', () => {
  it('甲 worked out by hand, and other values change the output alone', () => {
    const [first] = look('dl16-x-one', 0, 0), [other] = look('dl16-x-one', 0, 1); expect(first.scores).toEqual([4, 0, 4]); expect(first.scaled).toEqual([2, 0, 2]); expect(first.weights.map(w => w.toFixed(3))).toEqual(['0.468', '0.063', '0.468']); expect(first.output[0].toFixed(3)).toBe('1.873'); expect((2 * Math.exp(2) + 1).toFixed(2)).toBe('15.78');
    for (const part of ['得到 2、0、2', '7.39 ÷ 15.78 ＝ 0.468', '1 ÷ 15.78 ＝ 0.063', '0.468 × 2 ＋ 0.063 × 0 ＋ 0.468 × 2 ＝ 1.873']) expect(text).toContain(part);
    expect([other.scores, other.weights]).toEqual([first.scores, first.weights]); expect(other.output).toHaveLength(1); expect(other.output[0]).not.toBeCloseTo(first.output[0], 0);
  });
  it('the notice: alike words without weights, the thing with them', () => {
    const [, , comes] = look('dl16-x-map', 0, 0), asked = look('dl16-x-map', 0, 1); expect([...comes.weights].sort((a, b) => b - a).slice(0, 2)).toEqual([comes.weights[2], comes.weights[4]]); expect([asked[2].weights[0], asked[3].weights[0]].map(w => w.toFixed(2))).toEqual(['0.81', '0.62']);
    expect(text).toContain('「到」有 0.81 的注意力在「垃圾車」，「它」也有 0.62 在「垃圾車」'); for (const l of asked) expect(l.weights.reduce((a, b) => a + b)).toBeCloseTo(1, 12);
  });
  it('the dog and the cat change places, and 追 gets the very same output', () => {
    const { sentences } = x('dl16-x-order'); expect(sentences.map(s => s.tokens.map(t => t.label).join(''))).toEqual(['狗追貓', '貓追狗']); expect(sentences.map(s => s.label)).toEqual(['狗追貓', '貓追狗']);
    const [a, b] = [0, 1].map(s => look('dl16-x-order', s, 0)); for (const [i, v] of a[1].output.entries()) expect(b[1].output[i]).toBeCloseTo(v, 12); expect(a[1].weights[0]).not.toBeCloseTo(a[1].weights[2], 1); for (const [i, v] of a[0].output.entries()) expect(b[2].output[i]).toBeCloseTo(v, 12);
  });
  it('the table of the largest shares, with and without ÷ √d, from several seeds', () => {
    const top = (scores: number[]) => { const most = Math.max(...scores); return 1 / scores.reduce((s, v) => s + Math.exp(v - most), 0); };
    const mean = (d: number, seed: number) => { const random = mulberry32(seed), normal = () => Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random()), sums = [0, 0];
      for (let k = 0; k < 2000; k++) { const q = Array.from({ length: d }, normal), scores = Array.from({ length: 8 }, () => q.reduce((s, v) => s + v * normal(), 0)); sums[0] += top(scores); sums[1] += top(scores.map(s => s / Math.sqrt(d))); } return sums.map(s => s / 2000); };
    const table = DL16.sections.find(s => s.id === 'dl16-scale')!.blocks.find(b => b.type === 'table')!; if (table.type !== 'table') throw new Error('no table');
    expect(table.rows.map(r => r[0])).toEqual(['4', '16', '64', '256']);
    // 2,000 draws of a share between 0 and 1 leave its mean a standard error under 0.006: within 0.02 whatever the seed.
    for (const [d, bare, scaled] of table.rows.map(r => r.map(Number))) for (const seed of d > 64 ? [1] : [1, 2, 3]) { const [b, s] = mean(d, seed); expect(Math.abs(b - bare), `${d} ${b}`).toBeLessThan(0.02); expect(Math.abs(s - scaled), `${d} ${s}`).toBeLessThan(0.02); }
  });
  it('the alignment is said to be drawn by hand, and each row adds up to 1', () => { const t = DL16.sections[0].blocks.find(b => b.type === 'table')!; if (t.type !== 'table') throw new Error('no table'); for (const r of t.rows) expect(r.slice(1).reduce((s, v) => s + Number(v), 0)).toBeCloseTo(1, 12); expect(text).toContain('手寫的示意，不是訓練出來的'); });
  it('the wrong answers are what the mistakes give', () => {
    const [one, read] = DL16.ml!.exercises, scores = [4, 0, 2], first = [2, 0, 1], sum = (v: number[]) => v.reduce((a, b) => a + b, 0), shown = (v: number) => `${Number(v.toFixed(3))}`;
    const row = (scaled: number, powers: number[]) => { const w = powers.map(p => p / sum(powers)); return { score: '2', scaled: `${scaled}`, most: shown(w[0]), least: shown(w[1]), output: shown(sum(w.map((v, i) => v * first[i]))) }; };
    expect(one.mistakes.map(m => m.answer)).toEqual([row(4, scores.map(Math.exp)), row(2, scores)]);
    const looks = look('dl16-x-map', 0, 1), at = (r: number, c: number) => shown(looks[r - 1].weights[c - 1]); expect(read.mistakes[0].answer).toEqual({ it: at(1, 4), comes: at(1, 3), back: at(3, 1), time: at(2, 2) });
  });
});
