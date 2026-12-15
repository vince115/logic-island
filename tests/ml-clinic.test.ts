import { describe, expect, it } from 'vitest';
import { mulberry32 } from '@/lib/llm/prng';
import { clinicProblems, examined, FIXES, ILLS, stillOf, treated, visit, type ClinicSpec, type Ill } from '@/lib/ml/clinic';
import type { NetSpec } from '@/lib/ml/net';
import type { Example } from '@/lib/ml/train';

const next = mulberry32(21), table: Example[] = Array.from({ length: 72 }, () => { const x = [Math.round((2 * next() - 1) * 100) / 100, Math.round((2 * next() - 1) * 100) / 100]; let t = x[0] * x[0] + x[1] * x[1] < 0.5 ? 1 : 0; if (next() < 0.04) t = 1 - t; return { x, t: [t] }; });
const rows = { learned: table.slice(0, 48), held: table.slice(48) };
const spec = (seed: number): ClinicSpec => ({ hidden: [8], activation: 'relu', rate: 0.3, batch: 8, epochs: 60, seed, wrong: { big: 20, small: 0.0005, raw: { column: 1, times: 200, plus: 1000 }, few: 10 } });
const STARTS = Array.from({ length: 16 }, (_, i) => i + 1);
const all = new Map<Ill | 'healthy', ReturnType<typeof visit>[]>();
const of = (ill: Ill | 'healthy') => { let v = all.get(ill); if (!v) all.set(ill, v = STARTS.map(seed => visit(['a', 'b'], rows, spec(seed), ill))); return v; };
/** The whole range of one sign lies above the other's, from every start, with room between. */
const above = (high: number[], low: number[], room: number) => expect(Math.min(...high) / Math.max(...low)).toBeGreaterThan(room);

describe('the signs that tell two patients apart do so from all 16 starts', () => {
  const first = (ill: Ill | 'healthy') => of(ill).map(v => v.lengths[0]), last = (ill: Ill | 'healthy') => of(ill).map(v => v.lengths[v.lengths.length - 1]), end = (ill: Ill | 'healthy') => of(ill).map(v => v.losses[v.losses.length - 1]);
  it('both jump; the last gradients are long where they are never cleared, and not where the rate is too big', () => {
    for (const ill of ['uncleared', 'big'] as const) for (const v of of(ill)) expect(v.jumps).toBeGreaterThan(2);
    for (const ill of ['healthy', 'small', 'raw', 'zero', 'labels', 'few'] as const) for (const v of of(ill)) expect(v.jumps, ill).toBe(0);
    above(last('uncleared'), last('big'), 2);
  });
  it('both stay where they are; the first gradients are enormous where the inputs are raw, and not where every weight is 0', () => {
    for (const ill of ['raw', 'zero'] as const) for (const v of of(ill)) expect(v.still).toBe(8);
    above(first('raw'), first('zero'), 100);
  });
  it('labels that belong to other rows keep the training loss up, with the rest as it should be', () => { above(end('labels'), end('healthy'), 1.2); });
  it('too few rows: the training loss goes to nothing and the validation loss does not', () => { above(of('few').map(v => v.held[v.held.length - 1]), end('few'), 2); });
});

describe('one batch, over and over', () => {
  const batch = (ill: Ill | 'healthy') => STARTS.map(seed => examined(['a', 'b'], rows, spec(seed), ill, 8, 400)[400]), worst = (ill: Ill | 'healthy') => Math.max(...batch(ill)), best = (ill: Ill | 'healthy') => Math.min(...batch(ill));
  it('a healthy training learns it by heart, and so does the one whose gradients are never cleared: the test does not see that', () => { expect(worst('healthy')).toBeLessThan(0.05); expect(worst('uncleared')).toBeLessThan(0.05); });
  it('raw inputs, weights of 0 and a rate too small or too big do not', () => { for (const ill of ['raw', 'zero', 'small', 'big'] as const) expect(best(ill), ill).toBeGreaterThan(0.2); });
});

describe('the patients', () => {
  it('are healthy again once the one thing is put right, number for number, and not by another', () => {
    const cures: Record<Ill, typeof FIXES[number]> = { uncleared: 'clear', big: 'rate', small: 'rate', raw: 'scale', zero: 'draw', labels: 'labels', few: 'rows' };
    expect(Object.keys(cures).sort()).toEqual([...ILLS].sort());
    for (const ill of ILLS) for (const fix of FIXES) { const now = treated(ill, fix); expect(now, `${ill} ${fix}`).toBe(fix === cures[ill] ? 'healthy' : ill); }
    const again = visit(['a', 'b'], rows, spec(3), treated('raw', 'scale')); expect(again).toEqual(of('healthy')[2]);
  });
  it('differ from the healthy one in what they learn from or how, never in the rows kept back', () => {
    for (const ill of ILLS) { const v = of(ill)[0]; expect(v.losses).toHaveLength(61); expect(v.lengths).toHaveLength(60); expect(v.held).toHaveLength(61); expect(v).not.toEqual(of('healthy')[0]); }
  });
  it('a neuron is still when it says the same for every row of these', () => {
    const net: NetSpec = { inputs: ['a', 'b'], layers: [{ activation: 'relu', weights: [[1, 0], [0, 0], [-1, -1]], bias: [0, 3, -9] }, { activation: 'sigmoid', weights: [[1, 1, 1]], bias: [0] }] };
    const some = [{ x: [1, 2], t: [0] }, { x: [2, 1], t: [1] }]; expect(stillOf(net, some)).toBe(2);
    // Another table can wake the third one: -(-20) - 9 > 0.
    expect(stillOf(net, [...some, { x: [-20, 0], t: [1] }])).toBe(1);
  });
  it('refuses what is no clinic', () => {
    const s = spec(1); expect(clinicProblems(s, rows)).toEqual([]);
    for (const bad of [{ ...s, rate: 0 }, { ...s, hidden: [] }, { ...s, wrong: { ...s.wrong, big: 0.3 } }, { ...s, wrong: { ...s.wrong, small: 0.3 } }, { ...s, wrong: { ...s.wrong, few: 48 } }, { ...s, wrong: { ...s.wrong, few: 1 } }, { ...s, wrong: { ...s.wrong, raw: { column: 3 as 1, times: 200, plus: 0 } } }]) expect(clinicProblems(bad, rows)).not.toEqual([]);
  });
});
