import { closeTanh } from './architecture';
import { activate } from './net';

/*
 * ENG-DL6 (docs/curriculum/DL5B_SEQUENCE_ATTENTION_ENGINE.md §2.1): a recurrent cell that remembers one number, step by
 * step, and how much its last answer still depends on every input. The formulas are PyTorch's nn.RNN, nn.LSTM and
 * nn.GRU with one input and one hidden number; tests/python-deep.test.ts compares both the answers and the slopes.
 */
/** What a gate, or a candidate, adds up before its curve: x × the input + h × the state before + b. */
export interface Mix { x: number; h: number; b: number }
export type CellSpec =
  | { kind: 'rnn'; state: Mix }
  /** The LSTM's memory is a second number, c; the state is what it shows of it. */
  | { kind: 'lstm'; forget: Mix; input: Mix; candidate: Mix; output: Mix }
  /** `update` near 1 keeps the old state, as in PyTorch; some books say it the other way round. */
  | { kind: 'gru'; update: Mix; reset: Mix; candidate: Mix };
export const CELL_KINDS = ['rnn', 'lstm', 'gru'] as const;
export type CellKind = typeof CELL_KINDS[number];
/** The gates of each kind, in the order the page shows them; the candidate is not a gate. */
export const GATES = { rnn: [], lstm: ['forget', 'input', 'output'], gru: ['update', 'reset'] } as const satisfies Record<CellKind, readonly string[]>;
export type GateName = 'forget' | 'input' | 'output' | 'update' | 'reset';
export const MAX_STEPS = 40, MAX_WEIGHT = 10;

export interface StepRun {
  input: number; /** The state and the memory before this step. */ before: { h: number; c: number };
  gates: Partial<Record<GateName, number>>; /** The new content offered; an RNN's is its state. */ candidate: number;
  h: number; /** The LSTM's memory; 0 for the others. */ c: number;
}
const mixed = (m: Mix, x: number, h: number) => m.x * x + m.h * h + m.b;
const sigmoid = (v: number) => activate('sigmoid', v);

export function stepOf(cell: CellSpec, x: number, before: { h: number; c: number }): StepRun {
  const { h, c } = before;
  if (cell.kind === 'rnn') { const next = closeTanh(mixed(cell.state, x, h)); return { input: x, before, gates: {}, candidate: next, h: next, c: 0 }; }
  if (cell.kind === 'lstm') {
    const gates = { forget: sigmoid(mixed(cell.forget, x, h)), input: sigmoid(mixed(cell.input, x, h)), output: sigmoid(mixed(cell.output, x, h)) };
    const candidate = closeTanh(mixed(cell.candidate, x, h)), memory = gates.forget * c + gates.input * candidate;
    return { input: x, before, gates, candidate, h: gates.output * closeTanh(memory), c: memory };
  }
  // PyTorch's reset gate multiplies what the state adds, after its weight.
  const update = sigmoid(mixed(cell.update, x, h)), reset = sigmoid(mixed(cell.reset, x, h));
  const candidate = closeTanh(cell.candidate.x * x + cell.candidate.b + reset * (cell.candidate.h * h));
  return { input: x, before, gates: { update, reset }, candidate, h: update * h + (1 - update) * candidate, c: 0 };
}
/** Every step, from a state (and a memory) of 0. */
export function unrolled(cell: CellSpec, inputs: readonly number[]): StepRun[] {
  const runs: StepRun[] = []; let before = { h: 0, c: 0 };
  for (const x of inputs) { const run = stepOf(cell, x, before); runs.push(run); before = { h: run.h, c: run.c }; }
  return runs;
}

const bend = (gate: number) => gate * (1 - gate), bendTanh = (t: number) => 1 - t * t;
/** The slope of the last state by every input, first step first: backpropagation through time. */
export function inputSlopes(cell: CellSpec, inputs: readonly number[]): number[] {
  const runs = unrolled(cell, inputs), slopes: number[] = [];
  let dh = 1, dc = 0;
  for (let t = runs.length - 1; t >= 0; t--) {
    const { gates, candidate, before, c } = runs[t]; let dx = 0, back = 0;
    const through = (m: Mix, d: number, h = m.h) => { dx += d * m.x; back += d * h; };
    if (cell.kind === 'rnn') through(cell.state, dh * bendTanh(candidate));
    else if (cell.kind === 'lstm') {
      const { forget = 0, input = 0, output = 0 } = gates, shown = closeTanh(c), memory = dc + dh * output * bendTanh(shown);
      through(cell.output, dh * shown * bend(output)); through(cell.forget, memory * before.c * bend(forget));
      through(cell.input, memory * candidate * bend(input)); through(cell.candidate, memory * input * bendTanh(candidate));
      dc = memory * forget;
    } else {
      const { update = 0, reset = 0 } = gates, d = dh * (1 - update) * bendTanh(candidate);
      through(cell.update, dh * (before.h - candidate) * bend(update)); through(cell.candidate, d, cell.candidate.h * reset);
      through(cell.reset, d * cell.candidate.h * before.h * bend(reset)); back += dh * update;
    }
    slopes[t] = dx; dh = back;
  }
  return slopes;
}

const mixes = (cell: CellSpec): (Mix | undefined)[] => cell.kind === 'rnn' ? [cell.state] : cell.kind === 'lstm' ? [cell.forget, cell.input, cell.candidate, cell.output] : [cell.update, cell.reset, cell.candidate];
export const cellProblems = (cell: CellSpec): string[] => !CELL_KINDS.includes(cell.kind) ? [`unknown cell ${cell.kind}`]
  : mixes(cell).every(m => m && [m.x, m.h, m.b].every(v => Number.isFinite(v) && Math.abs(v) <= MAX_WEIGHT)) ? [] : [`every part of a cell has weights within ± ${MAX_WEIGHT}`];
export const inputsProblems = (inputs: readonly number[]): string[] => inputs.length >= 2 && inputs.length <= MAX_STEPS && inputs.every(v => Number.isFinite(v) && Math.abs(v) <= MAX_WEIGHT) ? [] : [`2…${MAX_STEPS} inputs, each within ± ${MAX_WEIGHT}`];
