import { mulberry32, isSeed } from './prng';
import { normal } from '@/lib/ml/strict';
import { bytesOf, FOUR_BITS, FP16, GB } from './memory';

/*
 * ENG-LLM-K (docs/curriculum/LLM21_MODEL_AND_CAPSTONE_ENGINES.md §6 K), LLM21: LoRA keeps the weights it was given and learns only B × A. `rank` really trains, on an
 * 8 × 8 matrix and data drawn from a seed; `memory` is a sum. The task is made so that what has to change has a known rank, so the rank that does best is built in.
 * Only + − × ÷ and √ (and strict.ts), so every machine gives the same numbers.
 */
export const SIZE = 8, STEPS = 600, RATE = 0.05, HELD = 200, NOISE = 0.3;
/** Steps whose errors are kept, the first (nothing learned) and the last among them. */
export const SHOWN_STEPS = [0, 10, 50, 100, 300, STEPS] as const;
type Matrix = number[][];
const table = (rows: number, columns: number, next: () => number): Matrix => Array.from({ length: rows }, () => Array.from({ length: columns }, next));
export const times = (a: Matrix, b: Matrix): Matrix => a.map(r => b[0].map((_, j) => { let s = 0; for (let k = 0; k < r.length; k++) s += r[k] * b[k][j]; return s; }));
export const turned = (a: Matrix): Matrix => a[0].map((_, j) => a.map(r => r[j]));
/** a + k × b. */
export const plus = (a: Matrix, b: Matrix, k = 1): Matrix => a.map((r, i) => r.map((v, j) => v + k * b[i][j]));

/** What is trained: nothing, every weight, or B × A of this rank. */
export type Method = 'none' | 'full' | number;
export interface RankExplorer {
  view: 'rank'; id: string; title: string; description: string; seed: number;
  /** The rank of the change that the new task needs. */ change: number;
  /** How many examples there can be to learn from, and how many at first. */ sizes: number[]; size: number;
  ranks: number[]; method: Method;
}
export interface Task { weights: Matrix; x: Matrix; y: Matrix; heldX: Matrix; heldY: Matrix; a: (rank: number) => Matrix }
/** The weights the model has, the examples, and 200 more that it never learns from. The same seed gives the same task, whatever the number of examples: the first of them are the same. */
export function taskOf(x: Pick<RankExplorer, 'seed' | 'change'>, size: number): Task {
  const source = (n: number) => { const u = mulberry32((x.seed + n * 7919) >>> 0); return (scale: number) => () => normal(u) * scale; };
  const g = source(0), weights = table(SIZE, SIZE, g(0.5)), right = plus(weights, times(table(SIZE, x.change, g(0.6)), table(x.change, SIZE, g(0.6))));
  const answers = (rows: Matrix) => times(rows, turned(right)), data = source(1)(1), noise = source(2)(NOISE), held = source(3)(1), rows = table(size, SIZE, data), heldX = table(HELD, SIZE, held);
  return { weights, x: rows, y: answers(rows).map(r => r.map(v => v + noise())), heldX, heldY: answers(heldX), a: rank => table(rank, SIZE, source(4 + rank)(0.3)) };
}
/** The mean square of what is wrong. */
export function errorOf(m: Matrix, x: Matrix, y: Matrix): number { const got = times(x, turned(m)); let s = 0; for (let i = 0; i < y.length; i++) for (let j = 0; j < SIZE; j++) s += (got[i][j] - y[i][j]) ** 2; return s / y.length / SIZE; }
/** The slope of SIZE × that error, at m: 2 ÷ n × (m × XᵀX − YᵀX). With the two products made once, a step costs the same for 8 examples and for 800. */
const slopes = (x: Matrix, y: Matrix) => { const xx = times(turned(x), x), yx = times(turned(y), x); return (m: Matrix): Matrix => plus(times(m, xx), yx, -1).map(r => r.map(v => 2 * v / x.length)); };
/** How many numbers are learned. */
export const learned = (method: Method) => method === 'none' ? 0 : method === 'full' ? SIZE * SIZE : 2 * SIZE * method;
export interface Trained { method: Method; learned: number; /** After each of SHOWN_STEPS. */ shown: { step: number; train: number; held: number }[]; train: number; held: number; merged: Matrix; /** The two small matrices, where there are any. */ b?: Matrix; a?: Matrix }
export function train(x: Pick<RankExplorer, 'seed' | 'change'>, size: number, method: Method): Trained {
  const t = taskOf(x, size), slope = slopes(t.x, t.y), shown: Trained['shown'] = [];
  let m = t.weights, b = typeof method === 'number' ? table(SIZE, method, () => 0) : undefined, a = typeof method === 'number' ? t.a(method) : undefined;
  for (let step = 0; step <= STEPS; step++) {
    if ((SHOWN_STEPS as readonly number[]).includes(step)) shown.push({ step, train: errorOf(m, t.x, t.y), held: errorOf(m, t.heldX, t.heldY) });
    if (step === STEPS || method === 'none') continue;
    const g = slope(m);
    if (a && b) { const gb = times(g, turned(a)), ga = times(turned(b), g); b = plus(b, gb, -RATE); a = plus(a, ga, -RATE); m = plus(t.weights, times(b, a)); } else m = plus(m, g, -RATE);
  }
  const last = shown[shown.length - 1]; return { method, learned: learned(method), shown, train: last.train, held: last.held, merged: m, b, a };
}
export const methodsOf = (x: RankExplorer): Method[] => ['none', 'full', ...x.ranks];
export const trainAll = (x: RankExplorer, size: number) => methodsOf(x).map(m => train(x, size, m));
/** The method with the smallest error on the examples it never saw. */
export const bestMethod = (x: RankExplorer, size: number): Method => trainAll(x, size).reduce((p, c) => c.held < p.held ? c : p).method;
/** Two methods closer than this are too close to ask which is best. */
export const CLEAR = 0.005;
function rankProblems(x: RankExplorer): string[] {
  const problems: string[] = [], whole = (v: number, low: number, high: number) => Number.isInteger(v) && v >= low && v <= high, rising = (l: number[]) => l.every((v, i) => !i || v > l[i - 1]);
  if (!isSeed(x.seed)) problems.push('the seed is not one'); if (!whole(x.change, 1, SIZE)) problems.push(`the change has a rank from 1 to ${SIZE}`);
  if (x.sizes.length < 2 || !rising(x.sizes) || !x.sizes.every(v => whole(v, SIZE, 64)) || !x.sizes.includes(x.size)) problems.push(`there are two or more numbers of examples, ${SIZE} to 64, from few to many`);
  if (x.ranks.length < 2 || !rising(x.ranks) || !x.ranks.every(v => whole(v, 1, SIZE / 2))) problems.push(`there are two or more ranks, 1 to ${SIZE / 2}, from low to high: above that LoRA learns more numbers than there are`);
  if (!methodsOf(x).includes(x.method)) problems.push('the method shown first is not one of them'); if (problems.length) return problems;
  for (const size of x.sizes) {
    const all = trainAll(x, size); if (all.some(t => t.shown.some(s => !(s.train < 1e6 && s.held < 1e6)))) { problems.push(`with ${size} examples the training runs away`); continue; }
    const held = all.map(t => t.held).sort((p, q) => p - q); if (held[1] - held[0] < CLEAR) problems.push(`with ${size} examples two methods are too close to say which is best`);
  }
  return problems;
}

export const KINDS = ['full', 'lora', 'qlora'] as const;
export type TuningKind = (typeof KINDS)[number];
export interface MemoryExplorer {
  view: 'memory'; id: string; title: string; description: string;
  /** A made-up model: how many weights, how many layers, how wide, and how many matrices of each layer get a LoRA. */ params: number; layers: number; width: number; matrices: number;
  ranks: number[]; rank: number; kind: TuningKind;
}
/** For every number that is learned: itself (16 bits), its slope (16 bits) and the two that Adam keeps (32 bits each). */
export const LEARNED_BYTES = { weight: 2, slope: 2, states: 8 } as const;
export interface Room { learned: number; /** Bytes: the weights that stay as they are; then, for what is learned, the numbers, the slopes, the optimizer's. */ frozen: number; weights: number; slopes: number; states: number; total: number }
export function roomOf(x: MemoryExplorer, kind: TuningKind, rank: number): Room {
  const learned = kind === 'full' ? x.params : x.layers * x.matrices * 2 * x.width * rank, frozen = kind === 'full' ? 0 : bytesOf(x.params, kind === 'lora' ? FP16 : FOUR_BITS);
  const weights = learned * LEARNED_BYTES.weight, slopes = learned * LEARNED_BYTES.slope, states = learned * LEARNED_BYTES.states; return { learned, frozen, weights, slopes, states, total: frozen + weights + slopes + states };
}
export const inGb = (bytes: number) => bytes / GB;
function memoryProblems(x: MemoryExplorer): string[] {
  const problems: string[] = []; if (![x.params, x.layers, x.width, x.matrices, ...x.ranks].every(v => Number.isInteger(v) && v > 0)) problems.push('a model is described by whole numbers');
  if (x.ranks.length < 2 || !x.ranks.includes(x.rank) || x.ranks.some((v, i) => i && v <= x.ranks[i - 1])) problems.push('there are two or more ranks, from low to high');
  if (x.layers * x.matrices * x.width * x.width > x.params) problems.push('the matrices with a LoRA have more weights than the whole model'); if (x.ranks.some(r => r * 2 >= x.width)) problems.push('a LoRA of this rank is as large as the matrix itself');
  return problems;
}
export type AdapterExplorer = RankExplorer | MemoryExplorer;
export const adapterProblems = (x: AdapterExplorer) => x.view === 'rank' ? rankProblems(x) : memoryProblems(x);
