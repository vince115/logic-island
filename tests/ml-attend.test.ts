import { describe, expect, it } from 'vitest';
import { mulberry32 } from '@/lib/llm/prng';
import { attended, codeProducts, headProblems, manyHeads, maskProblems, MASKS, positionCode, times, tokenProblems, withPositions, type Head, type Matrix } from '@/lib/ml/attend';

/* ENG-DL6: scaled dot-product attention. Independent here: the same written out with Math.exp, and what must hold whatever the numbers. */
const drawn = (rows: number, columns: number, next: () => number) => Array.from({ length: rows }, () => Array.from({ length: columns }, () => 4 * next() - 2));
const cases = [1, 2, 3, 4, 5, 6].map(seed => { const next = mulberry32(seed), tokens = drawn(5, 4, next), head: Head = { query: drawn(4, 3, next), key: drawn(4, 3, next), value: drawn(4, 2, next) }; return { seed, tokens, head }; });
const near = (a: Matrix, b: Matrix, within = 1e-12) => { expect(a.map(r => r.length)).toEqual(b.map(r => r.length)); a.forEach((r, i) => r.forEach((v, j) => expect(Math.abs(v - b[i][j])).toBeLessThan(within))); };
const byHand = (tokens: Matrix, head: Head, may: (i: number, j: number) => boolean) => { const q = times(tokens, head.query!), k = times(tokens, head.key!), v = times(tokens, head.value!); return q.map((a, i) => { const e = k.map((b, j) => may(i, j) ? Math.exp(a.reduce((s, x, d) => s + x * b[d], 0) / Math.sqrt(a.length)) : 0), all = e.reduce((x, y) => x + y, 0); return v[0].map((_, d) => v.reduce((s, r, j) => s + e[j] / all * r[d], 0)); }); };

/** A wrong formula must miss by far more than the 1e-12 a right one may: otherwise the comparison could not tell them. */
const TOLD = 1e-9;

describe('attention', () => {
  it('a small one, by hand', () => {
    const a = attended([[1, 0], [0, 1]]), e = Math.exp(1 / Math.SQRT2); expect(a.looks[0].scores).toEqual([1, 0]); expect(a.looks[0].scaled[0]).toBeCloseTo(0.70710678, 8);
    expect(a.looks[0].weights[0]).toBeCloseTo(e / (e + 1), 14); expect(a.looks[0].output[1]).toBeCloseTo(1 / (e + 1), 14);
  });
  it.each(cases)('seed $seed: the outputs are the formula\'s under every mask', ({ tokens, head }) => {
    near(attended(tokens, head).looks.map(l => l.output), byHand(tokens, head, () => true)); near(attended(tokens, head, 'causal').looks.map(l => l.output), byHand(tokens, head, (i, j) => j <= i)); near(attended(tokens, head, 'padding', 3).looks.map(l => l.output), byHand(tokens, head, (_, j) => j < 3));
  });
  it('every row of shares adds up to 1, and a masked one is exactly 0', () => {
    for (const { tokens, head } of cases) for (const mask of MASKS) attended(tokens, head, mask, 3).looks.forEach(l => { expect(l.weights.reduce((x, y) => x + y, 0)).toBeCloseTo(1, 13); l.seen.forEach((s, i) => s ? expect(l.weights[i]).toBeGreaterThan(0) : expect(l.weights[i]).toBe(0)); });
    expect(attended(cases[0].tokens, cases[0].head, 'causal').looks[0].weights).toEqual([1, 0, 0, 0, 0]);
  });
  it('a later token changes nothing before it under the causal mask, and does without it', () => {
    for (const { tokens, head } of cases) { const other = [...tokens.slice(0, 4), [9, -9, 9, -9]], first = (t: Matrix, mask: 'none' | 'causal') => attended(t, head, mask).looks.slice(0, 4).map(l => l.output); expect(first(other, 'causal')).toEqual(first(tokens, 'causal')); expect(first(other, 'none')).not.toEqual(first(tokens, 'none')); }
  });
  it('without positions the order does not matter: the outputs only change places; with them it does', () => {
    const order = [3, 0, 4, 1, 2];
    for (const { tokens, head } of cases) {
      const mixed = order.map(i => tokens[i]), out = (t: Matrix) => attended(t, head).looks.map(l => l.output), gap = (a: Matrix, b: Matrix) => Math.max(...a.flatMap((r, i) => r.map((v, j) => Math.abs(v - b[i][j]))));
      near(out(mixed), order.map(i => out(tokens)[i])); expect(gap(out(withPositions(mixed)), order.map(i => out(withPositions(tokens))[i]))).toBeGreaterThan(1e-3);
    }
  });
  it('forgetting ÷ √d, or masking after the softmax, gives something else', () => {
    for (const { tokens, head } of cases) { const l = attended(tokens, head, 'causal').looks[1], e = l.scores.map(Math.exp), both = e[0] + e[1]; expect(Math.abs(e[0] / both - l.weights[0])).toBeGreaterThan(TOLD); const late = attended(tokens, head).looks[1].weights; expect(late[0] + late[1]).toBeLessThan(1); }
  });
  it('joins the heads side by side, token by token, then mixes them', () => {
    const [a, b] = cases, all = manyHeads(a.tokens, [a.head, b.head]); expect(all.joined.map(r => r.length)).toEqual([4, 4, 4, 4, 4]); all.joined.forEach((r, t) => expect(r).toEqual([...attended(a.tokens, a.head).looks[t].output, ...attended(a.tokens, b.head).looks[t].output]));
    const out = drawn(4, 4, mulberry32(9)); expect(manyHeads(a.tokens, [a.head, b.head], 'none', 5, out).output).toEqual(times(all.joined, out));
  });
  it('sine positions are the formula\'s, and every place has its own', () => {
    for (const wide of [2, 3, 4]) for (let p = 0; p < 60; p++) positionCode(p, wide).forEach((v, i) => { const angle = p / 10000 ** ((i - i % 2) / wide); expect(Math.abs(v - (i % 2 ? Math.cos(angle) : Math.sin(angle)))).toBeLessThan(1e-12); });
    const products = codeProducts(8, 4); for (let a = 0; a < 7; a++) for (let b = 0; b < 7; b++) expect(Math.abs(products[a][b] - products[a + 1][b + 1])).toBeLessThan(1e-12); expect(products[0][0]).toBeCloseTo(2, 12);
    expect(positionCode(0, 4)[0]).toBe(0); expect(new Set(Array.from({ length: 8 }, (_, p) => positionCode(p, 4).map(v => v.toFixed(6)).join())).size).toBe(8);
  });
  it('refuses what it cannot run', () => {
    const t = cases[0].tokens; expect([tokenProblems(t), headProblems(t, cases[0].head), maskProblems(t, 'padding', 1)]).toEqual([[], [], []]);
    for (const bad of [[[1, 2]], [[1], [1, 2]], [[NaN], [1]], Array(9).fill([1])]) expect(tokenProblems(bad)).not.toEqual([]);
    expect(headProblems(t, { query: [[1]] })).not.toEqual([]); expect(headProblems(t, { query: drawn(4, 3, mulberry32(1)), key: drawn(4, 2, mulberry32(1)) })).toEqual(['queries and keys are equally long']); expect(headProblems(t, { query: drawn(4, 3, mulberry32(1)) })).toEqual(['queries and keys are equally long']);
    expect(maskProblems(t, 'padding', 0)).not.toEqual([]); expect(maskProblems(t, 'other' as never)).toEqual(['unknown mask other']);
  });
});
