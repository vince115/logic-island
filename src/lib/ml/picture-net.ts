import { isSeed, mulberry32 } from '@/lib/llm/prng';
import { exp, log, normal } from './strict';

/*
 * ENG-DL10 (docs/curriculum/DL6C_INTERPRET_SERVING_ENGINE.md §2.1): a small network for pictures, trained in the page, and
 * the maps that say what its score follows. Pictures of two stamps; some have a bright mark in a corner, which a training
 * can take for the answer. The network: 3 × 3 kernels with a border of 0s → ReLU → the mean of each map → one score, above
 * 0 for the plus. tests/python-deep.test.ts compares it with torch.nn.Conv2d and autograd. A picture is a flat list of
 * side × side cells, row by row: a training goes through hundreds of thousands of them.
 */
export const STAMP = 3, MIN_SIDE = 6, MAX_SIDE = 12, MAX_MAPS = 8, MAX_PICTURES = 400, MAX_PASSES = 200;
const SHAPES = { plus: [0, 1, 0, 1, 1, 1, 0, 1, 0], cross: [1, 0, 1, 0, 1, 0, 1, 0, 1] } as const;
/** Which pictures have the mark: the pluses, the crosses, every other one by chance, all or none. */
export const MARKINGS = ['plus', 'cross', 'chance', 'all', 'none'] as const;
export type Marking = typeof MARKINGS[number];
export interface PictureSpec { side: number; count: number; /** The standard deviation of what is added to every cell. */ noise: number; /** How dark the faintest and the darkest stamp are. */ ink: readonly [number, number]; /** The mark, in the corner at the top right, is so many cells wide. */ mark: number; marking: Marking; seed: number }
/** `row` and `column`: the middle of the stamp, from 0. */
export interface Picture { cells: number[]; plus: boolean; row: number; column: number; marked: boolean }
const whole = (v: number, low: number, high: number) => Number.isInteger(v) && v >= low && v <= high;
export const pictureSpecProblems = (s: PictureSpec): string[] => [
  ...whole(s.side, MIN_SIDE, MAX_SIDE) ? [] : [`a picture is ${MIN_SIDE}…${MAX_SIDE} cells wide`], ...whole(s.count, 2, MAX_PICTURES) ? [] : [`2…${MAX_PICTURES} pictures`],
  ...s.noise >= 0 && s.noise <= 1 ? [] : ['the noise is 0…1'], ...s.ink[0] > 0 && s.ink[1] >= s.ink[0] && s.ink[1] <= 1 ? [] : ['the ink goes up from above 0 to 1 at most'],
  ...whole(s.mark, 1, 2) ? [] : ['a mark is 1 or 2 cells wide'], ...MARKINGS.includes(s.marking) ? [] : [`unknown marking ${s.marking}`], ...isSeed(s.seed) ? [] : ['a seed must be an integer 0…4294967295']];
/** A cross, a plus, a cross… The same seed gives the same stamps in the same places whatever the marking is. */
export function drawPictures(s: PictureSpec): Picture[] {
  const problems = pictureSpecProblems(s); if (problems.length) throw new Error(problems.join('; '));
  const next = mulberry32(s.seed);
  return Array.from({ length: s.count }, (_, i) => {
    const plus = i % 2 === 1, cells = Array.from({ length: s.side * s.side }, () => s.noise * normal(next));
    const row = 2 + Math.floor(next() * (s.side - 4)), column = 2 + Math.floor(next() * (s.side - 4)), ink = s.ink[0] + (s.ink[1] - s.ink[0]) * next(), chance = next() < 0.5;
    SHAPES[plus ? 'plus' : 'cross'].forEach((v, k) => { cells[(row - 1 + Math.floor(k / STAMP)) * s.side + column - 1 + k % STAMP] += v * ink; });
    const marked = { plus, cross: !plus, chance, all: true, none: false }[s.marking];
    if (marked) for (const at of markCells(s)) cells[at] += 1;
    return { cells, plus, row, column, marked };
  });
}
export const markCells = ({ side, mark }: Pick<PictureSpec, 'side' | 'mark'>): number[] => Array.from({ length: mark * mark }, (_, k) => Math.floor(k / mark) * side + side - mark + k % mark);

/** One kernel of 9 numbers, a bias and a weight for each map, and the score's own bias. */
export interface PictureNet { side: number; kernels: number[][]; biases: number[]; weights: number[]; offset: number }
export function drawPictureNet(side: number, maps: number, seed: number): PictureNet {
  if (!whole(side, MIN_SIDE, MAX_SIDE) || !whole(maps, 2, MAX_MAPS)) throw new Error(`a picture is ${MIN_SIDE}…${MAX_SIDE} cells wide, and 2…${MAX_MAPS} maps`);
  const next = mulberry32(seed), kernels = Array.from({ length: maps }, () => Array.from({ length: 9 }, () => 0.35 * normal(next)));
  // Half the maps speak for the plus at first and half against it: with all on one side a training can get stuck.
  return { side, kernels, biases: kernels.map(() => 0), weights: kernels.map((_, k) => (k % 2 ? 1 : -1) * (2.4 + 3.2 * next())), offset: 0 };
}
export interface Look { /** After the ReLU, one list of cells for each kernel. */ maps: number[][]; means: number[]; score: number }
export function look(net: PictureNet, cells: readonly number[]): Look {
  const { side } = net, size = side * side; if (cells.length !== size) throw new Error(`a picture of ${side} × ${side} cells`);
  const maps: number[][] = [], means: number[] = []; let score = net.offset;
  net.kernels.forEach((w, m) => {
    const map = new Array<number>(size); let sum = 0;
    for (let r = 0; r < side; r++) for (let c = 0; c < side; c++) {
      let v = net.biases[m];
      for (let i = r ? 0 : 1; i < (r === side - 1 ? 2 : 3); i++) for (let j = c ? 0 : 1; j < (c === side - 1 ? 2 : 3); j++) v += w[i * 3 + j] * cells[(r + i - 1) * side + c + j - 1];
      sum += map[r * side + c] = v > 0 ? v : 0;
    }
    maps.push(map); means.push(sum / size); score += net.weights[m] * (sum / size);
  });
  return { maps, means, score };
}
export const saysPlus = (net: PictureNet, p: { cells: readonly number[] }) => look(net, p.cells).score > 0;
export const rightOf = (net: PictureNet, pictures: readonly Picture[]) => pictures.filter(p => saysPlus(net, p) === p.plus).length;

/** How fast the score goes up with each cell; and, times `by`, with each weight, added into `sum`. */
export function slopes(net: PictureNet, cells: readonly number[], { maps, means }: Look, by = 1, sum?: PictureNet): number[] {
  const { side } = net, size = side * side, back = new Array<number>(size).fill(0);
  net.kernels.forEach((w, m) => {
    const each = net.weights[m] / size * by;
    for (let r = 0; r < side; r++) for (let c = 0; c < side; c++) if (maps[m][r * side + c] > 0) {
      for (let i = r ? 0 : 1; i < (r === side - 1 ? 2 : 3); i++) for (let j = c ? 0 : 1; j < (c === side - 1 ? 2 : 3); j++) {
        const at = (r + i - 1) * side + c + j - 1; back[at] += w[i * 3 + j] * each; if (sum) sum.kernels[m][i * 3 + j] += each * cells[at];
      }
      if (sum) sum.biases[m] += each;
    }
    if (sum) sum.weights[m] += means[m] * by;
  });
  if (sum) sum.offset += by;
  return back;
}

export interface LearnSpec { passes: number; batch: number; rate: number; momentum: number; seed: number }
export const learnProblems = (s: LearnSpec, rows: number): string[] => [...whole(s.passes, 1, MAX_PASSES) ? [] : [`1…${MAX_PASSES} passes`], ...whole(s.batch, 1, rows) ? [] : [`a batch has 1…${rows} pictures`],
  ...s.rate > 0 && Number.isFinite(s.rate) ? [] : ['the learning rate is above 0'], ...s.momentum >= 0 && s.momentum < 1 ? [] : ['a momentum is 0 or more, and below 1'], ...isSeed(s.seed) ? [] : ['a seed must be an integer 0…4294967295']];
const chanceOfPlus = (score: number) => score >= 0 ? 1 / (1 + exp(-score)) : exp(score) / (1 + exp(score));
const softplus = (z: number) => z > 0 ? z + log(1 + exp(-z)) : log(1 + exp(z));
/** The mean cross-entropy of some pictures. */
export const pictureLoss = (net: PictureNet, pictures: readonly Picture[]) => pictures.reduce((sum, p) => { const { score } = look(net, p.cells); return sum + softplus(p.plus ? -score : score); }, 0) / pictures.length;
const nothing = (net: PictureNet): PictureNet => ({ side: net.side, kernels: net.kernels.map(k => k.map(() => 0)), biases: net.biases.map(() => 0), weights: net.weights.map(() => 0), offset: 0 });
/** The slope of the mean loss by every weight and bias. */
export function pictureGradient(net: PictureNet, pictures: readonly Picture[]): PictureNet {
  const sum = nothing(net);
  for (const p of pictures) { const seen = look(net, p.cells); slopes(net, p.cells, seen, (chanceOfPlus(seen.score) - (p.plus ? 1 : 0)) / pictures.length, sum); }
  return sum;
}
export interface Learning { net: PictureNet; passes: number; done: boolean; /** So many passes more; the page asks for a few at a time. */ go: (passes: number) => void }
/** Mini-batches in a new order every pass, and the steps of torch.optim.SGD(momentum). */
export function learning(start: PictureNet, pictures: readonly Picture[], spec: LearnSpec): Learning {
  const problems = learnProblems(spec, pictures.length); if (problems.length) throw new Error(problems.join('; '));
  const next = mulberry32(spec.seed), order = pictures.map((_, i) => i), speed = nothing(start);
  const net: PictureNet = { ...start, kernels: start.kernels.map(k => [...k]), biases: [...start.biases], weights: [...start.weights] };
  const step = (values: number[], kept: number[], g: readonly number[]) => { for (let i = 0; i < values.length; i++) { kept[i] = spec.momentum * kept[i] + g[i]; values[i] -= spec.rate * kept[i]; } };
  const at: Learning = { net, passes: 0, done: false, go(passes) {
    for (let k = 0; k < passes && !at.done; k++) {
      for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
      for (let from = 0; from < order.length; from += spec.batch) {
        const g = pictureGradient(net, order.slice(from, from + spec.batch).map(i => pictures[i]));
        net.kernels.forEach((w, m) => step(w, speed.kernels[m], g.kernels[m])); step(net.biases, speed.biases, g.biases); step(net.weights, speed.weights, g.weights);
        speed.offset = spec.momentum * speed.offset + g.offset; net.offset -= spec.rate * speed.offset;
      }
      at.done = ++at.passes >= spec.passes;
    }
  } };
  return at;
}
export const learned = (start: PictureNet, pictures: readonly Picture[], spec: LearnSpec): PictureNet => { const l = learning(start, pictures, spec); l.go(spec.passes); return l.net; };

/** slope: how much the score moves with the cell, either way; cam: Grad-CAM, what is below 0 left out; signed: Grad-CAM with it; path: integrated gradients from an empty picture; cover: how much the score falls when the 3 × 3 around the cell is emptied. */
export const HEATS = ['slope', 'cam', 'signed', 'path', 'cover'] as const;
export type Heat = typeof HEATS[number];
export const PATH_STEPS = 64;
/** Grad-CAM's weight of a map is the mean slope of the score over it: here, the map's weight over the number of cells. The signed map adds up to the score less its offset. */
export function heatOf(net: PictureNet, cells: readonly number[], kind: Heat): number[] {
  const seen = look(net, cells), { side } = net, size = side * side;
  switch (kind) {
    case 'slope': return slopes(net, cells, seen).map(v => v < 0 ? -v : v);
    case 'signed': case 'cam': { const sum = cells.map((_, i) => seen.maps.reduce((s, map, m) => s + map[i] * (net.weights[m] / size), 0)); return kind === 'cam' ? sum.map(v => v > 0 ? v : 0) : sum; }
    case 'path': {
      const sum = cells.map(() => 0);
      for (let s = 0; s < PATH_STEPS; s++) { const part = cells.map(v => v * (s + 0.5) / PATH_STEPS); slopes(net, part, look(net, part)).forEach((v, i) => { sum[i] += v; }); }
      return sum.map((v, i) => v / PATH_STEPS * cells[i]);
    }
    case 'cover': return cells.map((_, i) => seen.score - look(net, emptied(cells, blockAround(side, Math.floor(i / side), i % side))).score);
  }
}
/** The cells within `reach` of a middle, those outside the picture left out. */
export const blockAround = (side: number, row: number, column: number, reach = 1): number[] => Array.from({ length: side * side }, (_, i) => i).filter(i => Math.abs(Math.floor(i / side) - row) <= reach && Math.abs(i % side - column) <= reach);
export const emptied = (cells: readonly number[], at: readonly number[]): number[] => { const out = [...cells]; for (const i of at) out[i] = 0; return out; };
export const sumOver = (heat: readonly number[], at: readonly number[]) => at.reduce((s, i) => s + heat[i], 0);
/** The mark and the cells beside it, which a kernel sees together with it. */
export const markBlock = (s: Pick<PictureSpec, 'side' | 'mark'>): number[] => Array.from({ length: s.side * s.side }, (_, i) => i).filter(i => Math.floor(i / s.side) <= s.mark && i % s.side >= s.side - s.mark - 1);
