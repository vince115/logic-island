import { attended, headProblems, maskProblems, MASKS, tokenProblems, type Head, type Mask, type Matrix } from './attend';
import type { MlValue } from './lesson';
import { CELL_KINDS, cellProblems, GATES, inputSlopes, inputsProblems, MAX_STEPS, unrolled, type CellSpec, type GateName } from './recurrent';

/*
 * ENG-DL6 (docs/curriculum/DL5B_SEQUENCE_ATTENTION_ENGINE.md): what the lessons on sequences put in `content.ml`: an
 * explorer of recurrent cells, one of self-attention, and the queries their exercises are checked by. No dataset: the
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
/** one: a token's look at the others, worked out; map: every token's shares. */
export const SELF_ATTENTION_VIEWS = ['one', 'map'] as const;
export type SelfAttentionView = typeof SELF_ATTENTION_VIEWS[number];
export interface Sentence { label: string; tokens: { label: string; vector: number[] }[]; /** How many, from the first, are not padding; none: all of them. */ real?: number }
export interface SelfAttentionExplorer {
  type: 'self-attention'; id: string; title: string; description: string; views: SelfAttentionView[]; dataset?: undefined;
  sentences: Sentence[];
  /** The weights to choose from; one without any uses the vectors themselves. */
  heads: ({ label: string } & Head)[];
  /** The first is the one at first. */
  masks: Mask[];
}
export type SequentialExplorer = RecurrentExplorer | SelfAttentionExplorer;
export const isRecurrent = (x: { type?: string }): x is RecurrentExplorer => x.type === 'recurrent';
export const isSelfAttention = (x: { type?: string }): x is SelfAttentionExplorer => x.type === 'self-attention';
export const isSequential = (x: { type?: string }): x is SequentialExplorer => isRecurrent(x) || isSelfAttention(x);
export const fadeInputs = ({ first, rest }: NonNullable<RecurrentExplorer['fade']>, length: number): number[] => Array.from({ length }, (_, t) => t ? rest : first);

// ---- queries ------------------------------------------------------------------------------------------------------
interface Looked { tokens: number[][]; head?: Head; mask?: Mask; real?: number }
/** Steps, tokens (`row` looks at `column`) and the numbers of a vector count from 1, as on the page. */
export type SequentialQuery =
  | { of: 'recurrent-step'; cell: CellSpec; inputs: number[]; step: number; what: 'state' | 'memory' | 'candidate' | GateName; dataset?: undefined }
  /** The slope of the last state by the input of a step. */
  | { of: 'recurrent-slope'; cell: CellSpec; inputs: number[]; step: number; dataset?: undefined }
  | Looked & { of: 'attention-share'; row: number; column: number; what: 'score' | 'scaled' | 'weight'; dataset?: undefined }
  | Looked & { of: 'attention-output'; row: number; column: number; dataset?: undefined };
const SEQUENTIAL: Record<SequentialQuery['of'], 'number'> = { 'recurrent-step': 'number', 'recurrent-slope': 'number', 'attention-share': 'number', 'attention-output': 'number' };
export const isSequentialQuery = (q: { of: string }): q is SequentialQuery => Object.hasOwn(SEQUENTIAL, q.of);
export const sequentialShapeOf = (q: SequentialQuery) => SEQUENTIAL[q.of];

const sound = (problems: string[]) => { if (problems.length) throw new Error(problems.join('; ')); };
const within = (n: number, size: number, what: string) => { if (!Number.isInteger(n) || n < 1 || n > size) throw new Error(`the ${what} is 1…${size}`); return n - 1; };
const lookOf = ({ tokens, head = {}, mask = 'none', real }: Looked, row: number) => {
  sound(tokenProblems(tokens)); sound([...headProblems(tokens, head), ...maskProblems(tokens, mask, real)]);
  return attended(tokens, head, mask, real).looks[within(row, tokens.length, 'row')];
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
    case 'attention-output': { const { output } = lookOf(q, q.row); return number(output[within(q.column, output.length, 'column')]); }
  }
}

// ---- validation ---------------------------------------------------------------------------------------------------
const viewsOk = (views: readonly string[], all: readonly string[]) => !views.length || new Set(views).size !== views.length || views.some(v => !all.includes(v)) ? [`needs distinct views of ${all.join(', ')}`] : [];
const named = (labels: string[], what: string) => new Set(labels).size !== labels.length || labels.some(l => !l.trim()) ? [`needs ${what} with names of their own`] : [];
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
  } else {
    problems.push(...viewsOk(x.views, SELF_ATTENTION_VIEWS), ...named(x.sentences.map(s => s.label), 'sentences'), ...named(x.heads.map(h => h.label), 'weights'));
    if (!x.sentences.length || !x.heads.length) problems.push('needs a sentence and weights');
    if (!x.masks.length || new Set(x.masks).size !== x.masks.length || x.masks.some(m => !MASKS.includes(m))) problems.push(`needs distinct masks of ${MASKS.join(', ')}`);
    for (const s of x.sentences) {
      const tokens: Matrix = s.tokens.map(t => t.vector), unsound = tokenProblems(tokens); if (s.tokens.some(t => !t.label.trim())) unsound.push('every token has a name');
      if (!unsound.length) unsound.push(...x.heads.flatMap(h => headProblems(tokens, h)), ...maskProblems(tokens, 'padding', s.real));
      problems.push(...unsound.map(p => `${s.label}: ${p}`));
    }
    if (x.masks.includes('padding') !== x.sentences.some(s => s.real !== undefined && s.real < s.tokens.length)) problems.push('has a padding mask exactly when a sentence has padding');
  }
  return problems;
}
/** The gates a page shows for a cell, in order. */
export const gatesOf = (cell: CellSpec): readonly GateName[] => GATES[cell.kind];
