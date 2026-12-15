import { mulberry32 } from '@/lib/llm/prng';
import { forward, type Activation, type NetSpec } from './net';
import { drawNet, lengthOf, meanGradient, meanLoss, noGradient, shapeProblems, trainProblems, updated, type Example, type Gradient, type Init } from './train';

/*
 * ENG-DL9 (docs/curriculum/DL6B_PIPELINE_CLINIC_ENGINE.md §2.2): trainings with one thing wrong, for a learner to find out
 * which. Every mistake is really made while the network learns; no curve is stored. tests/ml-clinic.test.ts holds the
 * signs that tell the patients apart from 16 starts: a sign whose ranges overlap is none.
 */
/** uncleared: no zero_grad, so every step also takes all the gradients before it; big, small: the learning rate; raw: a column that is not scaled; zero: every weight starts at 0; labels: every row has another row's; few: a handful of rows. */
export const ILLS = ['uncleared', 'big', 'small', 'raw', 'zero', 'labels', 'few'] as const;
export type Ill = typeof ILLS[number];
export const FIXES = ['clear', 'rate', 'scale', 'draw', 'labels', 'rows'] as const;
export type Fix = typeof FIXES[number];
const CURES: Record<Ill, Fix> = { uncleared: 'clear', big: 'rate', small: 'rate', raw: 'scale', zero: 'draw', labels: 'labels', few: 'rows' };
/** A fix of something that is not wrong changes nothing. */
export const treated = (ill: Ill | 'healthy', fix: Fix): Ill | 'healthy' => ill !== 'healthy' && CURES[ill] === fix ? 'healthy' : ill;

export interface ClinicSpec {
  hidden: number[]; activation: Activation; /** The healthy one's. */ rate: number; batch: number; epochs: number; seed: number;
  wrong: { big: number; small: number; /** The column (from 1) as it was measured: so many times the scaled number, plus. */ raw: { column: 1 | 2; times: number; plus: number }; few: number };
}
export interface ClinicRows { learned: Example[]; held: Example[] }
export function clinicProblems(s: ClinicSpec, rows: ClinicRows): string[] {
  const { big, small, raw, few } = s.wrong;
  return [...!s.hidden.length ? ['a patient has a hidden layer'] : [], ...shapeProblems({ inputs: ['a', 'b'], hidden: s.hidden, activation: s.activation, outputs: 1, loss: 'entropy' }), ...[s.rate, big, small].flatMap(rate => trainProblems({ rate, batch: s.batch, epochs: s.epochs, seed: s.seed }, rows.learned.length)),
    ...small < s.rate && s.rate < big ? [] : ['one rate is below the healthy one and one above'], ...(raw.column === 1 || raw.column === 2) && Number.isFinite(raw.times) && raw.times !== 0 && Number.isFinite(raw.plus) ? [] : ['a raw column is the first or the second, times a number, plus one'],
    ...Number.isInteger(few) && few >= 2 && few < rows.learned.length ? [] : [`too few rows are 2…${rows.learned.length - 1}`], ...rows.held.length ? [] : ['some rows are kept back']];
}

/** Every label goes to another place, drawn once for all starts. */
function mixed(rows: readonly Example[]): Example[] { const next = mulberry32(5), t = rows.map(r => r.t); for (let i = t.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [t[i], t[j]] = [t[j], t[i]]; } return rows.map((r, i) => ({ x: r.x, t: t[i] })); }
interface Setting { rows: ClinicRows; rate: number; init: Init; clears: boolean }
function settingOf(rows: ClinicRows, s: ClinicSpec, ill: Ill | 'healthy'): Setting {
  const { raw, few, big, small } = s.wrong, measured = (list: Example[]) => list.map(r => ({ x: r.x.map((v, k) => k === raw.column - 1 ? raw.times * v + raw.plus : v), t: r.t }));
  return { rows: ill === 'raw' ? { learned: measured(rows.learned), held: measured(rows.held) } : ill === 'labels' ? { learned: mixed(rows.learned), held: rows.held } : ill === 'few' ? { learned: rows.learned.slice(0, few), held: rows.held } : rows,
    rate: ill === 'big' ? big : ill === 'small' ? small : s.rate, init: ill === 'zero' ? 'zero' : 'he', clears: ill !== 'uncleared' };
}
const sum = (a: Gradient, b: Gradient): Gradient => ({ weights: a.weights.map((l, k) => l.map((r, i) => r.map((v, j) => v + b.weights[k][i][j]))), bias: a.bias.map((l, k) => l.map((v, i) => v + b.bias[k][i])) });
/** Hidden neurons that say the same for every one of these rows; for other rows they may not. */
export function stillOf(net: NetSpec, rows: readonly Example[]): number {
  const said = rows.map(r => forward(net, r.x).layers.slice(0, -1).flatMap(l => l.answers));
  return said[0].filter((v, k) => said.every(a => Math.abs(a[k] - v) < 1e-9)).length;
}
/** A loss that goes up by more than this from one pass to the next is a jump. */
export const JUMP = 0.1;
export interface Visit {
  /** After 0, 1, 2… passes, over what it learns from and over the rows kept back. */ losses: number[]; held: number[];
  /** Of every pass: the mean length of what its steps took for the gradient. */ lengths: number[];
  jumps: number; /** At the end, over what it learns from. */ still: number;
}
function course(net: NetSpec, { rows: { learned, held }, rate, clears }: Setting, batch: number, epochs: number, seed: number): Visit {
  const next = mulberry32(seed), order = learned.map((_, i) => i), losses = [meanLoss(net, learned, 'entropy')], after = [meanLoss(net, held, 'entropy')], lengths: number[] = []; let taken = noGradient(net);
  for (let e = 0; e < epochs; e++) {
    if (batch < learned.length) for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    let length = 0, steps = 0;
    for (let from = 0; from < order.length; from += batch) { const g = meanGradient(net, order.slice(from, from + batch).map(i => learned[i]), 'entropy'); taken = clears ? g : sum(taken, g); length += lengthOf(taken); steps++; net = updated(net, taken, rate); }
    lengths.push(length / steps); losses.push(meanLoss(net, learned, 'entropy')); after.push(meanLoss(net, held, 'entropy'));
  }
  return { losses, held: after, lengths, jumps: losses.filter((v, k) => k && v > losses[k - 1] + JUMP).length, still: stillOf(net, learned) };
}
const netOf = (inputs: string[], s: ClinicSpec, init: Init) => drawNet({ inputs, hidden: s.hidden, activation: s.activation, outputs: 1, loss: 'entropy' }, init, s.seed);
export function visit(inputs: string[], rows: ClinicRows, s: ClinicSpec, ill: Ill | 'healthy'): Visit { const set = settingOf(rows, s, ill); return course(netOf(inputs, s, set.init), set, s.batch, s.epochs, s.seed); }
/** The loss over the first `size` rows after learning them alone, all at once, again and again: can this model and this loop learn at all? */
export function examined(inputs: string[], rows: ClinicRows, s: ClinicSpec, ill: Ill | 'healthy', size: number, passes: number): number {
  const set = settingOf(rows, s, ill), learned = set.rows.learned.slice(0, size), { losses } = course(netOf(inputs, s, set.init), { ...set, rows: { learned, held: learned } }, learned.length, passes, s.seed); return losses[losses.length - 1];
}
