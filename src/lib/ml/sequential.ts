import { attended, headProblems, maskProblems, MASKS, positionCode, togetherProblems, tokenProblems, withPositions, type Head, type Mask, type Matrix } from './attend';
import { attentionParameters, blockParameters, blockProblems, blockSteps, feedParameters, modelParameters, normParameters, ORDERS, type BlockRun, type BlockSpec, type ModelSize, type Order } from './block';
import type { MlValue } from './lesson';
import { cutWindows, MIN_SERIES, splitProblems, splitWindows, windowProblems, type SplitSpec, type WindowSpec } from './windows';
import { CELL_KINDS, cellProblems, GATES, inputSlopes, inputsProblems, MAX_STEPS, unrolled, type CellSpec, type GateName } from './recurrent';

/*
 * ENG-DL6 (docs/curriculum/DL5B_SEQUENCE_ATTENTION_ENGINE.md): what the lessons on sequences put in `content.ml`: an
 * explorer of recurrent cells, one of self-attention, one of a whole Transformer block, and the queries their exercises are checked by. No dataset: the
 * cells, sequences and token vectors are the lesson's own. lesson.ts takes them in beside its own.
 */
export interface NamedCell { label: string; cell: CellSpec }
/** steps: every step of a cell, worked out; fade: how much the last state still depends on each input, cell beside cell. */
export const RECURRENT_VIEWS = ['steps', 'fade'] as const;
export type RecurrentView = typeof RECURRENT_VIEWS[number];
export interface RecurrentExplorer {
  type: 'recurrent'; id: string; title: string; description: string; views: RecurrentView[]; dataset?: undefined;
  /** At most one of each kind. */
  cells: NamedCell[];
  /** Exactly with the steps view. */
  sequences: { label: string; inputs: number[] }[];
  /** Exactly with the fade view: a first input, the same one after it at every other step, and the lengths to choose from. */
  fade?: { first: number; rest: number; lengths: number[] };
}
/** one: a token's look at the others, worked out; map: every token's shares; heads: every head's map side by side, and the shapes; positions: the sine codes. */
export const SELF_ATTENTION_VIEWS = ['one', 'map', 'heads', 'positions'] as const;
export type SelfAttentionView = typeof SELF_ATTENTION_VIEWS[number];
export interface Sentence { label: string; tokens: { label: string; vector: number[] }[]; /** How many, from the first, are not padding; none: all of them. */ real?: number }
export interface SelfAttentionExplorer {
  type: 'self-attention'; id: string; title: string; description: string; views: SelfAttentionView[]; dataset?: undefined;
  sentences: Sentence[];
  /** The weights to choose from, and the heads of the heads view; one without any uses the vectors themselves. */
  heads: ({ label: string } & Head)[];
  /** The first is the one at first. */
  masks: Mask[];
  /** Only with the heads view: what the heads give, side by side, times these. */
  out?: Matrix;
  /** The sine codes can be added to the vectors; not at first. With the positions view, always. */
  positions?: true;
}
/** steps: every step of the block in order; one chosen is worked out. */
export const BLOCK_VIEWS = ['steps'] as const;
export const MAX_BLOCK_TOKENS = 6;
export interface TransformerBlockExplorer {
  type: 'transformer-block'; id: string; title: string; description: string; views: (typeof BLOCK_VIEWS[number])[]; dataset?: undefined;
  sentences: Sentence[];
  block: BlockSpec;
  /** What the encoder's tokens are called, exactly with a cross-attention; and the words that are scored, exactly with an output layer. */
  memory?: string[]; words?: string[];
  /** LLM04: the words are guesses at a covered token, not at the next one. Only with words. */
  covered?: true;
  /** The first of each is the one at first. */
  masks: Mask[]; orders: Order[];
  /** Whether the shortcuts can be cut, to see what they do. */
  cut?: true;
}
/** DL6A_TRANSFER_WINDOWS_ENGINE.md §2.2. cut: a series cut into windows, one of them shown; split: which windows are for validation, and what training has seen of them. */
export const WINDOW_VIEWS = ['cut', 'split'] as const;
export type WindowView = typeof WINDOW_VIEWS[number];
export interface WindowExplorer {
  type: 'window'; id: string; title: string; description: string; views: WindowView[]; dataset?: undefined;
  /** `step`: what a place is, as in 第 3 天. */
  series: { label: string; unit: string; step: string; values: number[] };
  /** The first of each is the one at first. */
  sizes: number[]; aheads: number[]; strides: number[];
  /** Exactly with the split view: the share for validation, the seed of the random split, and the gaps a split by time can leave. */
  split?: { share: number; seed: number; gaps: number[] };
}
export type SequentialExplorer = RecurrentExplorer | SelfAttentionExplorer | TransformerBlockExplorer | WindowExplorer;
export const isRecurrent = (x: { type?: string }): x is RecurrentExplorer => x.type === 'recurrent';
export const isSelfAttention = (x: { type?: string }): x is SelfAttentionExplorer => x.type === 'self-attention';
export const isBlock = (x: { type?: string }): x is TransformerBlockExplorer => x.type === 'transformer-block';
export const isWindow = (x: { type?: string }): x is WindowExplorer => x.type === 'window';
export const isSequential = (x: { type?: string }): x is SequentialExplorer => isRecurrent(x) || isSelfAttention(x) || isBlock(x) || isWindow(x);
export const fadeInputs = ({ first, rest }: NonNullable<RecurrentExplorer['fade']>, length: number): number[] => Array.from({ length }, (_, t) => t ? rest : first);

// ---- queries ------------------------------------------------------------------------------------------------------
interface Looked { tokens: number[][]; head?: Head; mask?: Mask; real?: number; /** The sine codes added first. */ positions?: true }
/** Steps, tokens (`row` looks at `column`) and the numbers of a vector count from 1, as on the page. */
export type SequentialQuery =
  | { of: 'recurrent-step'; cell: CellSpec; inputs: number[]; step: number; what: 'state' | 'memory' | 'candidate' | GateName; dataset?: undefined }
  /** The slope of the last state by the input of a step. */
  | { of: 'recurrent-slope'; cell: CellSpec; inputs: number[]; step: number; dataset?: undefined }
  | Looked & { of: 'attention-share'; row: number; column: number; what: 'score' | 'scaled' | 'weight'; dataset?: undefined }
  | Looked & { of: 'attention-output'; row: number; column: number; dataset?: undefined }
  /** One number of a place's sine code. The place counts from 0, as in the formula; the column from 1. */
  | { of: 'position-code'; place: number; wide: number; column: number; dataset?: undefined }
  /** nn.MultiheadAttention of this width: how long a head's query is, how many scores there are for a text, and its parameters, biases too or not. */
  | { of: 'heads-count'; wide: number; heads: number; length: number; what: 'head-width' | 'scores' | 'weights' | 'parameters'; dataset?: undefined }
  /** One number of what a step of a block gives; steps count from 1, as listed. The last step of one with an output layer is each word's probability. */
  | BlockRun & { of: 'block-value'; tokens: number[][]; block: BlockSpec; step: number; row: number; column: number; dataset?: undefined }
  /** Parameters with every bias; a decoder's block has a second attention and a third norm. */
  | { of: 'block-count'; wide: number; hidden: number; decoder?: true; what: 'attention' | 'feed' | 'norm' | 'block'; dataset?: undefined }
  /** A model of one kind of block, with sine positions and an output layer without bias. */
  | ModelSize & { of: 'model-count'; what: 'embedding' | 'blocks' | 'norm' | 'output' | 'total'; dataset?: undefined }
  /** How many windows a series of this length gives. */
  | { of: 'window-count'; length: number; window: WindowSpec; dataset?: undefined }
  /** One number of a window; windows and places count from 1. */
  | { of: 'window-value'; values: number[]; window: WindowSpec; at: number; part: 'input' | 'answer'; place: number; dataset?: undefined }
  /** Of the windows of a split: for training, for validation, unused; validation windows whose answer leaks, and those whose input reaches into the training rows' numbers. */
  | { of: 'window-split'; length: number; window: WindowSpec; split: SplitSpec; what: 'train' | 'held' | 'unused' | 'leaked' | 'past'; dataset?: undefined };
const SEQUENTIAL: Record<SequentialQuery['of'], 'number'> = { 'recurrent-step': 'number', 'recurrent-slope': 'number', 'attention-share': 'number', 'attention-output': 'number', 'position-code': 'number', 'heads-count': 'number', 'block-value': 'number', 'block-count': 'number', 'model-count': 'number', 'window-count': 'number', 'window-value': 'number', 'window-split': 'number' };
export const isSequentialQuery = (q: { of: string }): q is SequentialQuery => Object.hasOwn(SEQUENTIAL, q.of);
export const sequentialShapeOf = (q: SequentialQuery) => SEQUENTIAL[q.of];

const sound = (problems: string[]) => { if (problems.length) throw new Error(problems.join('; ')); };
const within = (n: number, size: number, what: string) => { if (!Number.isInteger(n) || n < 1 || n > size) throw new Error(`the ${what} is 1…${size}`); return n - 1; };
const counts = (...sizes: number[]) => { if (!sizes.every(n => Number.isInteger(n) && n >= 1)) throw new Error('every size is a whole number from 1'); };
const lookOf = ({ tokens, head = {}, mask = 'none', real, positions }: Looked, row: number) => {
  sound(tokenProblems(tokens)); sound([...headProblems(tokens, head), ...maskProblems(tokens, mask, real)]);
  return attended(positions ? withPositions(tokens) : tokens, head, mask, real).looks[within(row, tokens.length, 'row')];
};

/** A query's value; throws when it names something that is not there. */
export function sequentialQueryValue(q: SequentialQuery): MlValue {
  const number = (value: number | undefined): MlValue => { if (value === undefined || !Number.isFinite(value)) throw new Error('it gives no number'); return { type: 'number', value }; };
  switch (q.of) {
    case 'recurrent-step': {
      sound([...cellProblems(q.cell), ...inputsProblems(q.inputs)]); const run = unrolled(q.cell, q.inputs)[within(q.step, q.inputs.length, 'step')];
      if (q.what === 'memory' && q.cell.kind !== 'lstm') throw new Error('only an LSTM has a memory beside its state');
      return number(q.what === 'state' ? run.h : q.what === 'memory' ? run.c : q.what === 'candidate' ? run.candidate : run.gates[q.what]);
    }
    case 'recurrent-slope': sound([...cellProblems(q.cell), ...inputsProblems(q.inputs)]); return number(inputSlopes(q.cell, q.inputs)[within(q.step, q.inputs.length, 'step')]);
    case 'attention-share': {
      const look = lookOf(q, q.row), at = within(q.column, q.tokens.length, 'column');
      return number({ score: look.scores, scaled: look.scaled, weight: look.weights }[q.what]?.[at]);
    }
    case 'position-code': if (!Number.isInteger(q.place) || q.place < 0 || q.place > 10_000 || !Number.isInteger(q.wide) || q.wide < 2 || q.wide > 1024) throw new Error('the place is 0…10000 and the width 2…1024'); return number(positionCode(q.place, q.wide)[within(q.column, q.wide, 'column')]);
    case 'heads-count': {
      const { wide, heads, length } = q; if (![wide, heads, length].every(n => Number.isInteger(n) && n >= 1) || wide % heads) throw new Error('the width divides by the number of heads');
      return number({ 'head-width': wide / heads, scores: heads * length * length, weights: 4 * wide * wide, parameters: 4 * wide * (wide + 1) }[q.what]);
    }
    case 'block-value': {
      sound([...blockProblems(q.tokens, q.block, q.real), ...maskProblems(q.tokens, q.mask ?? 'none', q.real)]); const steps = blockSteps(q.tokens, q.block, q), { output } = steps[within(q.step, steps.length, 'step')];
      return number(output[within(q.row, output.length, 'row')][within(q.column, output[0].length, 'column')]);
    }
    case 'block-count': counts(q.wide, q.hidden); return number({ attention: attentionParameters(q.wide), feed: feedParameters(q.wide, q.hidden), norm: normParameters(q.wide), block: blockParameters(q.wide, q.hidden, q.decoder) }[q.what]);
    case 'model-count': counts(q.wide, q.hidden, q.layers, q.words); return number(modelParameters(q)[q.what]);
    case 'window-count': sound(windowProblems(q.length, q.window)); return number(cutWindows(q.length, q.window).length);
    case 'window-value': {
      sound(windowProblems(q.values.length, q.window)); const all = cutWindows(q.values.length, q.window), w = all[within(q.at, all.length, 'window')];
      return number(q.values[q.part === 'input' ? w.from + within(q.place, q.window.size, 'place') : w.answer + within(q.place, q.window.ahead, 'place')]);
    }
    case 'window-split': sound(splitProblems(q.length, q.window, q.split)); return number(splitWindows(q.length, q.window, q.split)[q.what]);
    case 'attention-output': { const { output } = lookOf(q, q.row); return number(output[within(q.column, output.length, 'column')]); }
  }
}

// ---- validation ---------------------------------------------------------------------------------------------------
const viewsOk = (views: readonly string[], all: readonly string[]) => !views.length || new Set(views).size !== views.length || views.some(v => !all.includes(v)) ? [`needs distinct views of ${all.join(', ')}`] : [];
const named = (labels: string[], what: string) => new Set(labels).size !== labels.length || labels.some(l => !l.trim()) ? [`needs ${what} with names of their own`] : [];
const masksOk = ({ masks, sentences }: { masks: readonly Mask[]; sentences: readonly Sentence[] }) => [
  ...!masks.length || new Set(masks).size !== masks.length || masks.some(m => !MASKS.includes(m)) ? [`needs distinct masks of ${MASKS.join(', ')}`] : [],
  ...masks.includes('padding') !== sentences.some(s => s.real !== undefined && s.real < s.tokens.length) ? ['has a padding mask exactly when a sentence has padding'] : [],
];
export function sequentialExplorerProblems(x: SequentialExplorer): string[] {
  const problems = !x.title.trim() || !x.description.trim() ? ['needs a title and a description'] : [], only = (needed: boolean, has: boolean, what: string) => { if (needed !== has) problems.push(`has ${what} exactly when a view needs it`); };
  if (x.type === 'recurrent') {
    problems.push(...viewsOk(x.views, RECURRENT_VIEWS), ...named(x.cells.map(c => c.label), 'cells'), ...named(x.sequences.map(s => s.label), 'sequences'));
    if (!x.cells.length || new Set(x.cells.map(c => c.cell.kind)).size !== x.cells.length) problems.push(`needs a cell, at most one each of ${CELL_KINDS.join(', ')}`);
    only(x.views.includes('steps'), x.sequences.length > 0, 'a sequence'); only(x.views.includes('fade'), !!x.fade, 'a fade');
    const unsound = [...x.cells.flatMap(c => cellProblems(c.cell).map(p => `${c.label}: ${p}`)), ...x.sequences.flatMap(s => inputsProblems(s.inputs).map(p => `${s.label}: ${p}`))]; problems.push(...unsound);
    if (x.fade) {
      const { lengths } = x.fade;
      if (lengths.length < 2 || new Set(lengths).size !== lengths.length || !lengths.every(n => Number.isInteger(n) && n >= 2 && n <= MAX_STEPS)) problems.push(`offers two lengths or more of 2…${MAX_STEPS}`);
      // The chart's axis is in powers of ten: a slope of 0 has no place on it.
      else if (!unsound.length) for (const { label, cell } of x.cells) if (lengths.some(n => inputsProblems(fadeInputs(x.fade!, n)).length || inputSlopes(cell, fadeInputs(x.fade!, n)).some(s => !(Math.abs(s) > 1e-300)))) problems.push(`${label}: a slope is 0, or an input is not allowed`);
    }
  } else if (x.type === 'window') {
    const { values } = x.series, lists = [[x.sizes, 'window lengths'], [x.aheads, 'steps ahead'], [x.strides, 'strides'], ...x.split ? [[x.split.gaps, 'gaps'] as const] : []] as const;
    problems.push(...viewsOk(x.views, WINDOW_VIEWS)); only(x.views.includes('split'), !!x.split, 'a split');
    if (![x.series.label, x.series.unit, x.series.step].every(s => s.trim())) problems.push('needs a name, a unit and what a place is');
    if (values.length < MIN_SERIES || !values.every(Number.isFinite)) problems.push(`needs ${MIN_SERIES} numbers or more`);
    for (const [list, what] of lists) if (!list.length || new Set(list).size !== list.length) problems.push(`needs distinct ${what}`);
    const s = x.split, splits: SplitSpec[] = s ? [{ way: 'random', share: s.share, seed: s.seed }, ...s.gaps.map(gap => ({ way: 'time' as const, share: s.share, gap }))] : [];
    if (s && s.gaps[0] !== 0) problems.push('a split by time begins without a gap');
    for (const size of x.sizes) for (const ahead of x.aheads) for (const stride of x.strides) { const w = { size, ahead, stride }, say = `${size}, ${ahead}, ${stride}`; problems.push(...(splits.length ? splits.flatMap(one => splitProblems(values.length, w, one)) : windowProblems(values.length, w)).map(p => `${say}: ${p}`)); }
    return [...new Set(problems)];
  } else if (x.type === 'transformer-block') {
    problems.push(...viewsOk(x.views, BLOCK_VIEWS), ...named(x.sentences.map(s => s.label), 'sentences'), ...masksOk(x)); if (!x.sentences.length) problems.push('needs a sentence');
    if (!x.orders.length || new Set(x.orders).size !== x.orders.length || x.orders.some(o => !ORDERS.includes(o))) problems.push(`needs distinct orders of ${ORDERS.join(', ')}`);
    for (const [names, rows, what] of [[x.memory, x.block.cross?.memory.length, 'token of the encoder'], [x.words, x.block.words?.[0]?.length, 'word scored']] as const) if (names?.length !== rows || names?.some(n => !n.trim()) || what.startsWith('word') && new Set(names).size !== (names?.length ?? 0)) problems.push(`needs a name for every ${what}, and none without any`);
    if (x.covered && !x.words) problems.push('guesses a covered token only with words');
    for (const s of x.sentences) { const unsound = blockProblems(s.tokens.map(t => t.vector), x.block, s.real); if (s.tokens.length > MAX_BLOCK_TOKENS) unsound.push(`needs at most ${MAX_BLOCK_TOKENS} tokens`); if (s.tokens.some(t => !t.label.trim())) unsound.push('every token has a name'); problems.push(...unsound.map(p => `${s.label}: ${p}`)); }
  } else {
    problems.push(...viewsOk(x.views, SELF_ATTENTION_VIEWS), ...named(x.sentences.map(s => s.label), 'sentences'), ...named(x.heads.map(h => h.label), 'weights'));
    if (!x.sentences.length || !x.heads.length) problems.push('needs a sentence and weights');
    problems.push(...masksOk(x));
    for (const s of x.sentences) {
      const tokens: Matrix = s.tokens.map(t => t.vector), unsound = tokenProblems(tokens); if (s.tokens.some(t => !t.label.trim())) unsound.push('every token has a name');
      if (!unsound.length) unsound.push(...x.heads.flatMap(h => headProblems(tokens, h)), ...maskProblems(tokens, 'padding', s.real), ...x.views.includes('heads') ? togetherProblems(tokens, x.heads, x.out) : []);
      problems.push(...unsound.map(p => `${s.label}: ${p}`));
    }
    if (x.out && !x.views.includes('heads')) problems.push('has output weights only with the heads view');
    if (x.views.includes('positions') && !x.positions) problems.push('a positions view needs positions');
  }
  return problems;
}
/** The gates a page shows for a cell, in order. */
export const gatesOf = (cell: CellSpec): readonly GateName[] => GATES[cell.kind];
