import { headProblems, manyHeads, maskProblems, times, togetherProblems, tokenProblems, type Attended, type Head, type Mask, type Matrix } from './attend';
import { softmax } from './net';

/*
 * ENG-DL6 (docs/curriculum/DL5B_SEQUENCE_ATTENTION_ENGINE.md §2.3): one Transformer block, step by step, over a few tokens.
 * The rules are nn.TransformerEncoderLayer's and nn.TransformerDecoderLayer's, without dropout: relu between the two
 * layers of the feed-forward part, layer norm with eps 1e-5. Every bias is 0 and every norm's scale 1 and shift 0, as
 * the page says; they are counted among the parameters all the same. tests/python-deep.test.ts compares them.
 */
export const ORDERS = ['pre', 'post'] as const;
export type Order = typeof ORDERS[number];
export const NORM_EPS = 1e-5, MAX_HIDDEN = 8, MAX_WORDS = 6;
export interface HeadsSpec { heads: Head[]; out: Matrix }
export interface BlockSpec {
  self: HeadsSpec;
  /** A decoder's look at the encoder's output, which is `memory`. */
  cross?: HeadsSpec & { memory: Matrix };
  /** The feed-forward part: from the width to the hidden numbers, and back. */
  up: Matrix; down: Matrix;
  /** Scores for every word, from the last norm's output: the block is then a whole small model's last one. */
  words?: Matrix;
}
export const STEP_KINDS = ['norm', 'attention', 'cross', 'feed', 'add', 'logits', 'shares'] as const;
export type StepKind = typeof STEP_KINDS[number];
/** One step: what it was given, what it gives (a row for each token), and what it holds to learn. */
export interface BlockStep {
  kind: StepKind; input: Matrix; output: Matrix; parameters: number;
  /** An attention's heads. */ heads?: Attended[];
  /** The feed-forward part's hidden numbers, after relu. */ hidden?: Matrix;
  /** An addition's other half: what went round the step before it. None when the shortcut is cut. */ around?: Matrix;
}

/** Each token by itself: its mean taken off, and divided by its spread. */
export const layerNorm = (tokens: Matrix): number[][] => tokens.map(row => {
  const mean = row.reduce((a, b) => a + b, 0) / row.length, spread = Math.sqrt(row.reduce((s, v) => s + (v - mean) * (v - mean), 0) / row.length + NORM_EPS);
  return row.map(v => (v - mean) / spread);
});
const added = (a: Matrix, b: Matrix) => a.map((row, i) => row.map((v, j) => v + b[i][j]));

export const attentionParameters = (wide: number) => 4 * wide * (wide + 1);
export const feedParameters = (wide: number, hidden: number) => (wide + 1) * hidden + (hidden + 1) * wide;
export const normParameters = (wide: number) => 2 * wide;
/** A block's parameters: two parts and two norms, and one more of each for a decoder that looks at an encoder. */
export const blockParameters = (wide: number, hidden: number, cross = false) => (cross ? 2 : 1) * attentionParameters(wide) + feedParameters(wide, hidden) + (cross ? 3 : 2) * normParameters(wide);
export interface ModelSize { wide: number; hidden: number; layers: number; words: number; /** Whether the output layer's weights are the word vectors themselves. */ tied: boolean }
/** A whole encoder-only or decoder-only model; sine positions hold nothing to learn, and the output layer has no bias. */
export function modelParameters({ wide, hidden, layers, words, tied }: ModelSize) {
  const embedding = words * wide, blocks = layers * blockParameters(wide, hidden), norm = normParameters(wide), output = tied ? 0 : words * wide;
  return { embedding, blocks, norm, output, total: embedding + blocks + norm + output };
}

export interface BlockRun { order?: Order; mask?: Mask; real?: number; /** false: what goes round a part is not added back. */ shortcut?: boolean }
export function blockSteps(tokens: Matrix, spec: BlockSpec, { order = 'pre', mask = 'none', real, shortcut = true }: BlockRun = {}): BlockStep[] {
  const steps: BlockStep[] = [], wide = tokens[0].length; let at: Matrix = tokens;
  const take = (step: Omit<BlockStep, 'input'>) => { steps.push({ ...step, input: at }); at = step.output; };
  const norm = () => take({ kind: 'norm', output: layerNorm(at), parameters: normParameters(wide) });
  const part = (does: () => void) => {
    const before = at; if (order === 'pre') norm();
    does(); take({ kind: 'add', output: shortcut ? added(before, at) : at, parameters: 0, around: shortcut ? before : undefined });
    if (order === 'post') norm();
  };
  const looks = (kind: 'attention' | 'cross', { heads, out }: HeadsSpec, by: Mask, left?: number, memory?: Matrix) => { const all = manyHeads(at, heads, by, left, out, memory); take({ kind, output: all.output, parameters: attentionParameters(wide), heads: all.heads }); };
  part(() => looks('attention', spec.self, mask, real));
  if (spec.cross) { const { memory } = spec.cross; part(() => looks('cross', spec.cross!, 'none', undefined, memory)); }
  part(() => { const hidden = times(at, spec.up).map(row => row.map(v => v > 0 ? v : 0)); take({ kind: 'feed', output: times(hidden, spec.down), parameters: feedParameters(wide, spec.up[0].length), hidden }); });
  if (spec.words) {
    // After the last block of a pre-norm model comes one more norm; post-norm has just done it.
    if (order === 'pre') norm();
    take({ kind: 'logits', output: times(at, spec.words), parameters: wide * spec.words[0].length }); take({ kind: 'shares', output: at.map(row => softmax(row)), parameters: 0 });
  }
  return steps;
}

const shaped = (m: Matrix, rows: number, columns?: number) => m.length === rows && m.every(r => r.length === (columns ?? m[0].length) && r.length >= 1 && r.every(Number.isFinite));
const headsProblems = (tokens: Matrix, { heads, out }: HeadsSpec): string[] => {
  const each = heads.flatMap(h => headProblems(tokens, h)), wide = tokens[0].length; if (!heads.length) return ['needs a head'];
  return each.length ? each : heads.length > 1 ? togetherProblems(tokens, heads, out) : shaped(out, heads[0].value?.[0].length ?? wide, wide) ? [] : [`the output weights give ${wide} numbers`];
};
export function blockProblems(tokens: Matrix, spec: BlockSpec, real?: number): string[] {
  const unsound = [...tokenProblems(tokens), ...spec.cross ? tokenProblems(spec.cross.memory).map(p => `memory: ${p}`) : []]; if (unsound.length) return unsound;
  const wide = tokens[0].length, hidden = spec.up[0]?.length ?? 0;
  if (wide < 2) return ['a layer norm needs 2 numbers or more'];
  return [...headsProblems(tokens, spec.self), ...spec.cross ? spec.cross.memory[0].length === wide ? headsProblems(spec.cross.memory, spec.cross).map(p => `cross: ${p}`) : ['the memory is as wide as the tokens'] : [], ...maskProblems(tokens, 'padding', real),
    ...shaped(spec.up, wide) && hidden <= MAX_HIDDEN && shaped(spec.down, hidden, wide) ? [] : [`the feed-forward part goes from ${wide} numbers to at most ${MAX_HIDDEN}, and back`],
    ...!spec.words || shaped(spec.words, wide) && spec.words[0].length >= 2 && spec.words[0].length <= MAX_WORDS ? [] : [`scores 2…${MAX_WORDS} words`]];
}
