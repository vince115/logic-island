import { describe, expect, it } from 'vitest';
import { DL15 } from '@/content/curriculum/content/DL15';
import { shownSmall } from '@/lib/ml/chart';
import { inputSlopes, unrolled, type CellSpec } from '@/lib/ml/recurrent';
import { fadeInputs, type RecurrentExplorer } from '@/lib/ml/sequential';

/* DL15's prose against the page's own cells and the programs' printed output. The dl-python job runs the programs. */
const text = JSON.stringify(DL15.sections), output = (id: string) => DL15.examples.find(e => e.id === id)!.output!;
const x = (id: string) => DL15.ml!.explorers.find(e => e.id === id) as RecurrentExplorer;
const [quiet, noisy] = x('dl15-x-state').sequences.map(s => s.inputs), rnn = x('dl15-x-state').cells[0].cell, [lstm, gru] = x('dl15-x-gates').cells.map(c => c.cell);
const states = (cell: CellSpec, inputs: number[]) => unrolled(cell, inputs).map(r => r.h), two = (v: number) => v.toFixed(2);

describe('DL15 says what the page computes', () => {
  it('the plain state fades on its own, and noise hides it', () => {
    expect(rnn).toEqual({ kind: 'rnn', state: { x: 2, h: 0.8, b: 0 } }); expect(states(rnn, quiet).slice(0, 4).map(two)).toEqual(['0.96', '0.65', '0.48', '0.36']); expect(quiet).toHaveLength(8); expect(two(states(rnn, quiet)[7])).toBe('0.14'); expect(two(states(rnn, noisy)[5])).toBe('0.02');
    for (const part of ['0.65、0.48、0.36', '到第 8 步只剩 0.14', '第 6 步只有 0.02']) expect(text).toContain(part);
  });
  it('the slopes after 40 steps, as the program prints them, each step back about 0.8 of the next', () => {
    const { cells, fade } = x('dl15-x-fade'), slopes = cells.map(c => inputSlopes(c.cell, fadeInputs(fade!, 40))), [plain, gated] = slopes; expect(cells.map(c => c.cell)).toEqual([rnn, lstm, gru]); expect(fade).toEqual({ first: 1, rest: 0, lengths: [40, 20, 10, 5] });
    expect(shownSmall(plain[0])).toBe('7.34 × 10⁻⁶'); expect(text).toContain('只有 7.34 × 10⁻⁶'); expect(plain[39]).toBeCloseTo(2, 3); expect(gated[0].toFixed(3)).toBe('0.108'); expect(text).toContain('40 步之後還有 0.108');
    for (let t = 8; t < 39; t++) { const ratio = plain[t] / plain[t + 1]; expect(ratio).toBeGreaterThan(0.75); expect(ratio).toBeLessThanOrEqual(0.8); } expect(plain[0] / plain[1]).toBeLessThan(0.1);
    const printed = output('dl15-e-fade').split('\n').slice(1).map(l => l.trim().split(/\s+/)); expect(printed.map(p => Number(p[0]))).toEqual([5, 10, 20, 40]);
    for (const [n, r, l] of printed) { expect(inputSlopes(rnn, fadeInputs(fade!, Number(n)))[0].toExponential(1).replace(/e-(\d)$/, 'e-0$1')).toBe(r); expect(inputSlopes(lstm, fadeInputs(fade!, Number(n)))[0].toFixed(3)).toBe(l); }
  });
  it('the gates open when the instruction comes, and noise changes little', () => {
    const l = unrolled(lstm, quiet), g = unrolled(gru, quiet); expect([l[0].gates.input, l[1].gates.input, l[0].gates.forget, l[7].h].map(v => two(v!))).toEqual(['0.98', '0.02', '0.98', '0.67']); expect([g[0].gates.update, g[1].gates.update, g[7].h].map(v => two(v!))).toEqual(['0.02', '0.98', '0.89']);
    expect(text).toContain('輸入門是 0.98'); expect(text).toContain('第 8 步的狀態還有 0.67'); expect(text).toContain('第 8 步還有 0.89'); for (const cell of [lstm, gru]) for (const [i, v] of states(cell, noisy).entries()) expect(Math.abs(v - states(cell, quiet)[i])).toBeLessThan(0.07);
  });
  it('the parameters: 21, three and four times that', () => { expect(output('dl15-e-rnn')).toContain('參數: 21'); expect(output('dl15-e-gates').split('\n').slice(-3)).toEqual(['RNN 21 個參數', `GRU ${3 * 21} 個參數`, `LSTM ${4 * 21} 個參數`]); expect(text).toContain('參數是 RNN 的 3 倍'); expect(text).toContain('RNN 的 4 倍'); });
  it('the comparison is told as it is printed, the poor results too', () => {
    expect(output('dl15-e-train').match(/True|False/g)).toEqual(['False', 'True', 'True']); expect(output('dl15-e-seq2seq').match(/True|False/g)).toEqual(['True', 'False']); expect(text).toContain('就不到八成了'); expect(text).toContain('不是保證');
  });
  it('the wrong answer that starts over at every step', () => { const slope = 1 - Math.tanh(2) ** 2; expect([Math.tanh(1), Math.tanh(2), slope].map(v => v.toFixed(3))).toEqual(['0.762', '0.964', '0.071']); expect(DL15.ml!.exercises[0].mistakes[0].answer).toEqual({ one: '0.762', two: '0', three: '0.964', slope: '0.071' }); });
});
