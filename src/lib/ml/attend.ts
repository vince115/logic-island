import { softmax } from './net';
import { HALF_PI, log, exp, sine } from './strict';

/*
 * ENG-DL6 (docs/curriculum/DL5B_SEQUENCE_ATTENTION_ENGINE.md §2.2): scaled dot-product attention over a few tokens, with
 * masks, several heads and sine positions. The rules are PyTorch's scaled_dot_product_attention and
 * nn.MultiheadAttention without bias; tests/python-deep.test.ts compares them.
 */
export type Matrix = readonly (readonly number[])[];
export const MASKS = ['none', 'causal', 'padding'] as const;
export type Mask = typeof MASKS[number];
/** A head's weights: token vectors (rows) times these give its queries, keys and values. None: the vectors themselves. */
export interface Head { query?: Matrix; key?: Matrix; value?: Matrix }
export const MIN_TOKENS = 2, MAX_TOKENS = 8, MAX_WIDE = 4, MAX_HEADS = 4;

export const times = (a: Matrix, b: Matrix): number[][] => a.map(row => b[0].map((_, j) => row.reduce((s, v, k) => s + v * b[k][j], 0)));
const project = (tokens: Matrix, by: Matrix | undefined): Matrix => by ? times(tokens, by) : tokens;

/** Whether token `row` may look at token `column`; `real` says how many tokens, from the first, are not padding. */
export const allowed = (mask: Mask, real: number, row: number, column: number) => mask === 'causal' ? column <= row : mask === 'padding' ? column < real : true;

/** One token's look at the others: the dot products, those ÷ √d, the shares (exactly 0 where masked), and the mean of the values by the shares. */
export interface Look { scores: number[]; scaled: number[]; seen: boolean[]; weights: number[]; output: number[] }
export interface Attended { queries: Matrix; keys: Matrix; values: Matrix; looks: Look[] }
/** `real` and the padding mask are about the tokens looked at: `memory`'s, when the keys and values come from another text (cross-attention). */
export function attended(tokens: Matrix, head: Head = {}, mask: Mask = 'none', told?: number, memory: Matrix = tokens): Attended {
  const real = told ?? memory.length, queries = project(tokens, head.query), keys = project(memory, head.key), values = project(memory, head.value), root = Math.sqrt(keys[0].length);
  const looks = queries.map((q, row): Look => {
    const scores = keys.map(k => k.reduce((s, v, i) => s + v * q[i], 0)), scaled = scores.map(s => s / root), seen = keys.map((_, column) => allowed(mask, real, row, column));
    // The masked scores count as −∞, so their shares are 0 and the others' still add up to 1.
    const shares = softmax(scaled.filter((_, i) => seen[i])); let next = 0;
    const weights = seen.map(s => s ? shares[next++] : 0);
    return { scores, scaled, seen, weights, output: values[0].map((_, d) => values.reduce((s, v, i) => s + weights[i] * v[d], 0)) };
  });
  return { queries, keys, values, looks };
}
/** Every head's outputs side by side, token by token, and then `out` if there is one. */
export function manyHeads(tokens: Matrix, heads: readonly Head[], mask: Mask = 'none', real?: number, out?: Matrix, memory: Matrix = tokens): { heads: Attended[]; joined: number[][]; output: Matrix } {
  const each = heads.map(h => attended(tokens, h, mask, real, memory)), joined = tokens.map((_, t) => each.flatMap(a => a.looks[t].output));
  return { heads: each, joined, output: project(joined, out) };
}

const PI = 2 * HALF_PI;
/** The strict series is for small angles: the whole half turns are taken off first. */
const sin = (x: number) => { const turns = Math.round(x / PI), rest = sine(x - turns * PI); return turns % 2 ? -rest : rest; };
/** The sine positions of "Attention Is All You Need": place `p`, from 0; even columns a sine, odd ones a cosine, slower to the right. */
export const positionCode = (p: number, wide: number): number[] => Array.from({ length: wide }, (_, i) => {
  const angle = p * exp(-log(10000) * (i - i % 2) / wide); return i % 2 ? sin(angle + HALF_PI) : sin(angle);
});
/** Every place's code times every place's: it depends on how far apart they are, not on where. */
export const codeProducts = (length: number, wide: number): number[][] => { const codes = Array.from({ length }, (_, p) => positionCode(p, wide)); return codes.map(a => codes.map(b => a.reduce((s, v, i) => s + v * b[i], 0))); };
export const withPositions = (tokens: Matrix): number[][] => tokens.map((t, p) => { const code = positionCode(p, t.length); return t.map((v, i) => v + code[i]); });

const isMatrix = (m: Matrix, rows: number) => m.length === rows && m.every(r => r.length === m[0].length && r.length >= 1 && r.length <= MAX_WIDE && r.every(Number.isFinite));
export function tokenProblems(tokens: Matrix): string[] {
  return tokens.length >= MIN_TOKENS && tokens.length <= MAX_TOKENS && isMatrix(tokens, tokens.length) ? [] : [`${MIN_TOKENS}…${MAX_TOKENS} tokens, each of the same 1…${MAX_WIDE} numbers`];
}
export function headProblems(tokens: Matrix, { query, key, value }: Head): string[] {
  const wide = tokens[0].length, all = [query, key, value].filter(m => m !== undefined);
  if (!all.every(m => isMatrix(m, wide))) return [`a head's weights have ${wide} rows of 1…${MAX_WIDE} numbers`];
  return (query?.[0].length ?? wide) === (key?.[0].length ?? wide) ? [] : ['queries and keys are equally long'];
}
/** Heads that can work side by side: equally long queries, equally long values, and weights for what they give together. */
export function togetherProblems(tokens: Matrix, heads: readonly Head[], out?: Matrix): string[] {
  const wide = tokens[0].length, asks = heads.map(h => h.query?.[0].length ?? wide), gives = heads.map(h => h.value?.[0].length ?? wide), joined = gives.reduce((a, b) => a + b, 0);
  if (heads.length < 2 || heads.length > MAX_HEADS) return [`2…${MAX_HEADS} heads work side by side`];
  if (new Set(asks).size > 1 || new Set(gives).size > 1) return ['the heads have equally long queries and equally long values'];
  return !out || out.length === joined && out.every(row => row.length === wide && row.every(Number.isFinite)) ? [] : [`the output weights have ${joined} rows of ${wide} numbers`];
}
/** A padding mask leaves at least one token: with none, PyTorch's softmax gives nan. */
export const maskProblems = (tokens: Matrix, mask: Mask, real = tokens.length): string[] => !MASKS.includes(mask) ? [`unknown mask ${mask}`] : Number.isInteger(real) && real >= 1 && real <= tokens.length ? [] : ['at least one token is not padding'];
