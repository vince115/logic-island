import { describe, expect, it } from 'vitest';
import { mulberry32 } from '@/lib/llm/prng';
import { CELL_KINDS, cellProblems, inputSlopes, inputsProblems, stepOf, unrolled, type CellKind, type CellSpec, type Mix } from '@/lib/ml/recurrent';

/* ENG-DL6: recurrent cells of one number. Independent here: the formulas written out with Math, and central differences. */
const drawnCell = (kind: CellKind, seed: number): CellSpec => {
  const next = mulberry32(seed), mix = (): Mix => ({ x: 3 * next() - 1.5, h: 3 * next() - 1.5, b: 2 * next() - 1 });
  return kind === 'rnn' ? { kind, state: mix() } : kind === 'lstm' ? { kind, forget: mix(), input: mix(), candidate: mix(), output: mix() } : { kind, update: mix(), reset: mix(), candidate: mix() };
};
const drawnInputs = (n: number, seed: number) => { const next = mulberry32(seed); return Array.from({ length: n }, () => 4 * next() - 2); };
const cases = CELL_KINDS.flatMap(kind => [1, 2, 3, 4, 5].map(seed => ({ kind, seed, cell: drawnCell(kind, seed), inputs: drawnInputs(7, 100 + seed) })));
const s = (v: number) => 1 / (1 + Math.exp(-v)), m = (w: Mix, x: number, h: number) => w.x * x + w.h * h + w.b;
function byHand(cell: CellSpec, inputs: readonly number[]): number[] {
  let h = 0, c = 0;
  return inputs.map(x => {
    if (cell.kind === 'rnn') h = Math.tanh(m(cell.state, x, h));
    else if (cell.kind === 'lstm') { const o = s(m(cell.output, x, h)); c = s(m(cell.forget, x, h)) * c + s(m(cell.input, x, h)) * Math.tanh(m(cell.candidate, x, h)); h = o * Math.tanh(c); }
    else { const z = s(m(cell.update, x, h)), r = s(m(cell.reset, x, h)); h = z * h + (1 - z) * Math.tanh(cell.candidate.x * x + cell.candidate.b + r * cell.candidate.h * h); }
    return h;
  });
}

/** A wrong formula must miss by far more than the 1e-13 a right one may: otherwise the comparison could not tell them. */
const TOLD = 1e-9;

describe('a recurrent cell', () => {
  it.each(cases)('$kind, seed $seed: every state is the formula\'s', ({ cell, inputs }) => { const hand = byHand(cell, inputs); unrolled(cell, inputs).forEach((r, t) => expect(Math.abs(r.h - hand[t])).toBeLessThan(1e-13)); });
  it.each(cases)('$kind, seed $seed: the slopes are those of central differences', ({ cell, inputs }) => {
    const last = (x: readonly number[]) => unrolled(cell, x).at(-1)!.h, d = 1e-5;
    inputSlopes(cell, inputs).forEach((slope, t) => { const moved = (by: number) => last(inputs.map((v, i) => i === t ? v + by : v)); expect(Math.abs(slope - (moved(d) - moved(-d)) / (2 * d))).toBeLessThan(1e-9); });
  });
  it('a worked step of each, by hand', () => {
    const half: Mix = { x: 0, h: 0, b: 0 }, one: Mix = { x: 1, h: 0, b: 0 };
    expect(stepOf({ kind: 'rnn', state: { x: 1, h: 1, b: 0 } }, 1, { h: -1, c: 0 }).h).toBe(0);
    const lstm = stepOf({ kind: 'lstm', forget: half, input: half, candidate: one, output: half }, 0, { h: 0, c: 4 }); expect([lstm.gates, lstm.c]).toEqual([{ forget: 0.5, input: 0.5, output: 0.5 }, 2]); expect(lstm.h).toBeCloseTo(Math.tanh(2) / 2, 14);
    expect(stepOf({ kind: 'gru', update: half, reset: half, candidate: one }, 0, { h: 0.8, c: 0 }).h).toBeCloseTo(0.4, 14);
  });
  it('an LSTM that forgets nothing and lets nothing in keeps its memory; a GRU whose update gate is 1 keeps its state', () => {
    const shut: Mix = { x: 0, h: 0, b: -800 }, open: Mix = { x: 0, h: 0, b: 800 }, any: Mix = { x: 1, h: 1, b: 0 };
    for (const x of [-2, 0.3, 1.7]) { expect(stepOf({ kind: 'lstm', forget: open, input: shut, candidate: any, output: any }, x, { h: 0.2, c: 1.25 }).c).toBe(1.25); expect(stepOf({ kind: 'gru', update: open, reset: any, candidate: any }, x, { h: 0.7, c: 0 }).h).toBe(0.7); }
  });
  it('a GRU whose update gate is read the other way round is told', () => {
    for (const { cell, inputs } of cases) if (cell.kind === 'gru') { const turned: CellSpec = { ...cell, update: { x: -cell.update.x, h: -cell.update.h, b: -cell.update.b } }; expect(Math.abs(unrolled(turned, inputs).at(-1)!.h - unrolled(cell, inputs).at(-1)!.h)).toBeGreaterThan(TOLD); }
  });
  it('refuses what it cannot run', () => {
    const fine: Mix = { x: 1, h: 1, b: 0 }; expect(cellProblems({ kind: 'rnn', state: fine })).toEqual([]);
    expect(cellProblems({ kind: 'rnn', state: { ...fine, h: NaN } })).not.toEqual([]); expect(cellProblems({ kind: 'lstm', forget: fine } as never)).not.toEqual([]); expect(cellProblems({ kind: 'other' } as never)).toEqual(['unknown cell other']);
    expect([inputsProblems([1, 2]), inputsProblems([1]).length, inputsProblems(Array(41).fill(0)).length, inputsProblems([1, Infinity]).length]).toEqual([[], 1, 1, 1]);
  });
});
