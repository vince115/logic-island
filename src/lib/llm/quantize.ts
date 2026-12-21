import { normal } from '@/lib/ml/strict';
import { bitsEach, bytesOf, FP16, GB, type Packing } from './memory';
import { isSeed, mulberry32 } from './prng';

/*
 * ENG-LLM-M (docs/curriculum/LLM21_MODEL_AND_CAPSTONE_ENGINES.md §6 M), LLM23: what becomes of a number when fewer bits are left for it. `format` stores a few numbers in
 * each format; `grid` puts 64 weights on a symmetric grid, in groups, with or without one very large weight. Rounding is to the nearest, ties to even. Only + − × ÷ and √.
 */
/** The nearest whole number; halfway, the even one. */
export const toEven = (v: number) => { const low = Math.floor(v), rest = v - low; return rest > 0.5 || rest === 0.5 && low % 2 !== 0 ? low + 1 : low; };
export const FORMATS = ['fp16', 'bf16', 'int8', 'int4'] as const;
export type Format = (typeof FORMATS)[number];
/** Sign, exponent and fraction of the two floating-point formats; bits of the two whole-number ones. */
export const FLOATS = { fp16: { exponent: 5, fraction: 10 }, bf16: { exponent: 8, fraction: 7 } } as const, WHOLE = { int8: 8, int4: 4 } as const;
/** What a floating-point format keeps of a number; nothing where it is too large for it. */
export function asFloat(x: number, f: keyof typeof FLOATS): number | undefined {
  const { exponent, fraction } = FLOATS[f], size = Math.abs(x), high = 2 ** (exponent - 1) - 1; if (!size) return x;
  let power = 1, e = 0; while (size / power >= 2) { power *= 2; e++; } while (size / power < 1 && e > 1 - high) { power /= 2; e--; }
  let step = power; for (let i = 0; i < fraction; i++) step /= 2; const kept = toEven(size / step) * step; let most = 1; for (let i = 0; i <= high; i++) most *= 2; return kept >= most ? undefined : x < 0 ? -kept : kept;
}
/** The largest whole number of so many bits, the same on both sides of 0. */
export const topOf = (bits: number) => 2 ** (bits - 1) - 1;
/** The factor of a group: its largest number lands on the largest whole number. */
export const factorOf = (xs: readonly number[], bits: number) => xs.reduce((m, x) => Math.max(m, Math.abs(x)), 0) / topOf(bits);
export const wholeOf = (x: number, factor: number) => { const n = toEven(x / factor); return n || 0; };

export interface FormatExplorer { view: 'format'; id: string; title: string; description: string; /** Stored together, so the whole-number formats have one factor for all of them. */ numbers: number[]; number: number; format: Format }
export interface Stored { /** Nothing: too large for the format. */ value?: number; whole?: number; factor?: number; off?: number }
export function storedAs(x: Pick<FormatExplorer, 'numbers'>, number: number, format: Format): Stored {
  if (format === 'fp16' || format === 'bf16') { const value = asFloat(number, format); return value === undefined ? {} : { value, off: Math.abs(value - number) }; }
  const top = topOf(WHOLE[format]), factor = factorOf(x.numbers, WHOLE[format]), whole = wholeOf(number, factor), /* The largest comes back exactly. */ value = whole / top * x.numbers.reduce((m, v) => Math.max(m, Math.abs(v)), 0); return { value, whole, factor, off: Math.abs(value - number) };
}
function formatProblems(x: FormatExplorer): string[] {
  const problems: string[] = []; if (x.numbers.length < 3 || x.numbers.length > 8 || new Set(x.numbers).size < x.numbers.length || x.numbers.some(v => !Number.isFinite(v) || !v)) problems.push('there are 3 to 8 different numbers, none of them 0'); if (!x.numbers.includes(x.number)) problems.push('the number shown first is not one of them');
  if (!problems.length && x.numbers.every(n => FORMATS.every(f => storedAs(x, n, f).off === 0))) problems.push('every format keeps everything: there is nothing to see'); return problems;
}

export const WEIGHTS = 64;
export interface GridExplorer {
  view: 'grid'; id: string; title: string; description: string; seed: number; /** How far the weights spread. */ spread: number;
  /** The weight that can be made very large, counted from 0, and how large. */ odd: { at: number; value: number }; withOdd: boolean; bits: number[]; bit: number; /** Weights in a group. */ groups: number[]; group: number; /** A made-up model stored in the same way. */ params: number;
}
export const weightsOf = (x: Pick<GridExplorer, 'seed' | 'spread' | 'odd'>, withOdd: boolean): number[] => { const u = mulberry32(x.seed), all = Array.from({ length: WEIGHTS }, () => normal(u) * x.spread); if (withOdd) all[x.odd.at] = x.odd.value; return all; };
export interface Group { factor: number; from: number; weights: number[]; whole: number[]; stored: number[] }
export interface GridRun { groups: Group[]; /** Root of the mean square of what is off, over every weight but the one that can be large. */ off: number; /** How many different whole numbers those weights use. */ used: number; /** How many of them become 0. */ zeros: number }
export function gridRun(x: Pick<GridExplorer, 'seed' | 'spread' | 'odd'>, bits: number, group: number, withOdd: boolean): GridRun {
  const weights = weightsOf(x, withOdd), groups: Group[] = []; for (let from = 0; from < WEIGHTS; from += group) { const part = weights.slice(from, from + group), factor = factorOf(part, bits), whole = part.map(w => wholeOf(w, factor)); groups.push({ factor, from, weights: part, whole, stored: whole.map(n => n * factor) }); }
  const others = groups.flatMap(g => g.weights.map((w, i) => ({ at: g.from + i, off: g.stored[i] - w, whole: g.whole[i] }))).filter(w => w.at !== x.odd.at);
  return { groups, off: Math.sqrt(others.reduce((s, w) => s + w.off * w.off, 0) / others.length), used: new Set(others.map(w => w.whole)).size, zeros: others.filter(w => w.whole === 0).length };
}
/** Every factor takes 16 bits. */
export const packingOf = (bits: number, group: number): Packing => ({ bits, group, factorBits: 16 });
export const modelGb = (params: number, p: Packing) => bytesOf(params, p) / GB;
export { bitsEach, FP16 };
function gridProblems(x: GridExplorer): string[] {
  const problems: string[] = [], rising = (l: number[], first: number, ok: (v: number) => boolean) => l.length > 1 && l.includes(first) && l.every((v, i) => Number.isInteger(v) && ok(v) && (!i || v > l[i - 1]));
  if (!isSeed(x.seed) || !(x.spread > 0)) problems.push('the weights come from a seed and a spread'); if (!rising(x.bits, x.bit, v => v >= 2 && v <= 8)) problems.push('there are two or more numbers of bits, 2 to 8'); if (!rising(x.groups, x.group, v => v >= 2 && WEIGHTS % v === 0)) problems.push(`there are two or more sizes of a group, and ${WEIGHTS} weights divide into each`); if (!Number.isInteger(x.params) || x.params < 1) problems.push('the model has a whole number of weights'); if (!Number.isInteger(x.odd.at) || x.odd.at < 0 || x.odd.at >= WEIGHTS) problems.push('the large weight is not one of them');
  if (problems.length) return problems; if (Math.abs(x.odd.value) < 5 * Math.max(...weightsOf(x, false).map(Math.abs))) problems.push('the large weight is not much larger than the others'); for (const on of [false, true]) if (gridRun(x, x.bits[0], x.groups[0], on).groups.some(g => !(g.factor > 0))) problems.push('a group has nothing but zeros'); return problems;
}
export type QuantizeExplorer = FormatExplorer | GridExplorer;
export const quantizeProblems = (x: QuantizeExplorer) => x.view === 'format' ? formatProblems(x) : gridProblems(x);
