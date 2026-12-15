import { describe, expect, it } from 'vitest';
import { attended, MASKS, times, type Matrix } from '@/lib/ml/attend';
import { attentionParameters, blockParameters, blockProblems, blockSteps, feedParameters, layerNorm, modelParameters, NORM_EPS, ORDERS, type BlockSpec } from '@/lib/ml/block';
import { mulberry32 } from '@/lib/llm/prng';

/* ENG-DL6 §2.3: a Transformer block against one written again by hand; tests/python-deep.test.ts compares it with torch's own layers. */
const drawn = (rows: number, columns: number, next: () => number) => Array.from({ length: rows }, () => Array.from({ length: columns }, () => 3 * next() - 1.5));
const near = (a: Matrix, b: Matrix) => a.forEach((row, i) => row.forEach((v, j) => expect(v).toBeCloseTo(b[i][j], 11)));
const gap = (a: Matrix, b: Matrix) => Math.max(...a.flatMap((row, i) => row.map((v, j) => Math.abs(v - b[i][j]))));
const drawnBlock = (seed: number, cross = false): { tokens: number[][]; spec: BlockSpec } => {
  const next = mulberry32(seed), heads = () => ({ heads: [0, 1].map(() => ({ query: drawn(4, 2, next), key: drawn(4, 2, next), value: drawn(4, 2, next) })), out: drawn(4, 4, next) });
  return { tokens: drawn(5, 4, next), spec: { self: heads(), up: drawn(4, 6, next), down: drawn(6, 4, next), ...cross ? { cross: { ...heads(), memory: drawn(3, 4, next) } } : {}, words: drawn(4, 5, next) } };
};
/** Written from the papers' figures, number by number. */
const norm = (m: Matrix) => m.map(row => { const mean = row.reduce((a, b) => a + b) / row.length, v = row.reduce((a, b) => a + (b - mean) ** 2, 0) / row.length; return row.map(x => (x - mean) / Math.sqrt(v + 1e-5)); });
const plus = (a: Matrix, b: Matrix) => a.map((row, i) => row.map((v, j) => v + b[i][j]));
const byHand = (x: Matrix, s: BlockSpec, pre: boolean, causal: boolean) => {
  const look = (q: Matrix, m: Matrix, { heads, out }: BlockSpec['self'], later: boolean) => times(q.map((_, i) => heads.flatMap(h => {
    const Q = times(q, h.query!)[i], K = times(m, h.key!), V = times(m, h.value!), e = K.map((k, j) => later && j > i ? 0 : Math.exp((k[0] * Q[0] + k[1] * Q[1]) / Math.SQRT2)), all = e.reduce((a, b) => a + b); return [0, 1].map(d => V.reduce((a, v, j) => a + v[d] * e[j] / all, 0)); })), out);
  const feed = (m: Matrix) => times(times(m, s.up).map(r => r.map(v => Math.max(0, v))), s.down), step = (m: Matrix, f: (m: Matrix) => Matrix) => pre ? plus(m, f(norm(m))) : norm(plus(m, f(m)));
  let y = step(x, m => look(m, m, s.self, causal)); if (s.cross) y = step(y, m => look(m, s.cross!.memory, s.cross!, false)); return step(y, feed);
};
const last = (steps: ReturnType<typeof blockSteps>) => steps.filter(s => s.kind === 'add' || s.kind === 'norm').at(-1)!.output;

describe('a block, step by step', () => {
  it('gives what the figure says, for both orders, with and without a mask, and with a look at an encoder', () => {
    for (const cross of [false, true]) for (const seed of [1, 2, 3]) for (const order of ORDERS) for (const mask of ['none', 'causal'] as const) {
      const { tokens, spec } = drawnBlock(seed, cross), { words, ...bare } = spec; expect(words).toBeDefined(); near(last(blockSteps(tokens, bare, { order, mask })), byHand(tokens, bare, order === 'pre', mask === 'causal'));
    }
  });
  it('tells the wrong ones: the other order, no shortcut, no mask', () => {
    const { tokens, spec } = drawnBlock(4), right = last(blockSteps(tokens, spec, { order: 'pre', mask: 'causal' }));
    for (const wrong of [{ order: 'post', mask: 'causal' }, { order: 'pre', mask: 'causal', shortcut: false }, { order: 'pre', mask: 'none' }] as const) expect(gap(last(blockSteps(tokens, spec, wrong)), right), JSON.stringify(wrong)).toBeGreaterThan(1e-2);
  });
  it('lists its steps in order, each going on from the one before', () => {
    const { tokens, spec } = drawnBlock(5, true), kinds = (order: 'pre' | 'post') => blockSteps(tokens, spec, { order }).map(s => s.kind);
    expect(kinds('pre')).toEqual(['norm', 'attention', 'add', 'norm', 'cross', 'add', 'norm', 'feed', 'add', 'norm', 'logits', 'shares']); expect(kinds('post')).toEqual(['attention', 'add', 'norm', 'cross', 'add', 'norm', 'feed', 'add', 'norm', 'logits', 'shares']);
    for (const order of ORDERS) { const steps = blockSteps(tokens, spec, { order }); expect(steps[0].input).toEqual(tokens); steps.slice(1).forEach((s, i) => expect(s.input).toBe(steps[i].output)); for (const s of steps.slice(0, -2)) expect([s.output.length, s.output[0].length]).toEqual([5, 4]); }
  });
  it('with a causal mask an earlier token never hears a later one; with the shares each row adds up to 1', () => {
    const { tokens, spec } = drawnBlock(6), changed = tokens.map((row, i) => i === 4 ? [row[0] + 3, ...row.slice(1)] : row) /* not all four alike: a layer norm takes that off */, out = (t: Matrix, mask: 'none' | 'causal') => blockSteps(t, spec, { mask }).at(-1)!.output;
    expect(out(changed, 'causal').slice(0, 4)).toEqual(out(tokens, 'causal').slice(0, 4)); expect(gap(out(changed, 'none').slice(0, 4), out(tokens, 'none').slice(0, 4))).toBeGreaterThan(1e-3); for (const row of out(tokens, 'causal')) expect(row.reduce((a, b) => a + b)).toBeCloseTo(1, 12);
  });
  it('a cross-attention looks from every token at every one of the memory, with rows as long as it', () => { const { tokens, spec } = drawnBlock(7, true), heads = blockSteps(tokens, spec).find(s => s.kind === 'cross')!.heads!; expect([heads[0].looks.length, heads[0].looks[0].weights.length]).toEqual([5, 3]); expect(attended(tokens, spec.cross!.heads[0], 'padding', 2, spec.cross!.memory).looks.map(l => l.weights[2])).toEqual([0, 0, 0, 0, 0]); });
});

it('a layer norm leaves every token with mean 0 and spread 1, by itself', () => {
  const tokens = [[1, 2, 3, 6], [10, 20, 30, 60], [5, 5, 5, 5]], out = layerNorm(tokens); for (const row of out) expect(row.reduce((a, b) => a + b)).toBeCloseTo(0, 12);
  expect(out[0].reduce((a, v) => a + v * v, 0) / 4).toBeCloseTo(1, 4); expect(gap([out[0]], [out[1]])).toBeLessThan(1e-5); expect(out[2]).toEqual([0, 0, 0, 0]); expect(NORM_EPS).toBe(1e-5); near(out, norm(tokens));
});

describe('what it holds to learn', () => {
  it('counts each part, and the original Transformer’s block', () => {
    expect([attentionParameters(512), feedParameters(512, 2048), blockParameters(512, 2048), blockParameters(512, 2048, true)]).toEqual([1_050_624, 2_099_712, 3_152_384, 4_204_032]); // 4·512·513; 513·2048 + 2049·512
    const { tokens, spec } = drawnBlock(8, true); for (const order of ORDERS) expect(blockSteps(tokens, { ...spec, words: undefined }, { order }).reduce((s, b) => s + b.parameters, 0)).toBe(blockParameters(4, 6, true));
  });
  it('a whole model, with the output layer its own and shared', () => {
    const size = { wide: 64, hidden: 256, layers: 2, words: 100 }, own = modelParameters({ ...size, tied: false }), tied = modelParameters({ ...size, tied: true }); expect(own).toEqual({ embedding: 6400, blocks: 2 * blockParameters(64, 256), norm: 128, output: 6400, total: 12800 + 128 + 2 * blockParameters(64, 256) }); expect(own.total - tied.total).toBe(6400);
  });
});

describe('the rules', () => {
  const { tokens, spec } = drawnBlock(9, true);
  it('accept the drawn ones, whatever the mask', () => { for (const seed of [1, 2]) for (const cross of [false, true]) { const b = drawnBlock(seed, cross); expect(blockProblems(b.tokens, b.spec)).toEqual([]); } expect(MASKS).toHaveLength(3); });
  it.each<[string, Matrix, BlockSpec, number | undefined, RegExp]>([
    ['one token', [[1, 2, 3, 4]], spec, undefined, /2…8 tokens/], ['no head', tokens, { ...spec, self: { heads: [], out: [] } }, undefined, /needs a head/], ['a way back of another size', tokens, { ...spec, down: spec.up }, undefined, /feed-forward/], ['a memory of another width', tokens, { ...spec, cross: { ...spec.cross!, memory: [[1, 2], [3, 4]] } }, undefined, /as wide as/],
    ['output weights of another size', tokens, { ...spec, self: { ...spec.self, out: [[1, 2, 3, 4]] } }, undefined, /output weights/], ['one word', tokens, { ...spec, words: [[1], [1], [1], [1]] }, undefined, /scores 2…6/], ['nothing but padding', tokens, spec, 0, /not padding/],
  ])('refuse %s', (_, t, s, real, why) => { expect(blockProblems(t, s, real).join('\n')).toMatch(why); });
});
