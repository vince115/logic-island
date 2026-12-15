/*
 * ENG-DL5 (docs/curriculum/DL5A_CONVOLUTION_ENGINE.md §2.1): a kernel slid over a small picture, pooling, and how far a
 * stack of both sees. The rules are PyTorch's: the kernel is not flipped, the border is filled with 0, and a last step
 * that does not fit is left out. tests/python-deep.test.ts compares them with torch.nn.functional.
 */
export type Grid = readonly (readonly number[])[];
export interface Slide { size: number; stride: number; padding: number }
export const POOLS = ['max', 'average'] as const;
export type Pool = typeof POOLS[number];
export const MIN_SIDE = 3, MAX_SIDE = 8, MAX_KERNEL = 3, MAX_STRIDE = 3, MAX_PADDING = 2, MAX_STACK = 6, MAX_PICTURE = 512;

/** How many places the kernel takes along a side of `n`; 0 or less when it does not fit at all. */
export const outputSide = (n: number, { size, stride, padding }: Slide) => Math.floor((n + 2 * padding - size) / stride) + 1;
/** The rows or columns no place covers, counted from 0 in the picture: those of the picture are numbers left unused, those of the padding only its 0s. */
export function missed(n: number, s: Slide): { picture: number[]; padding: number[] } {
  const seen = new Set(Array.from({ length: Math.max(0, outputSide(n, s)) * s.size }, (_, k) => Math.floor(k / s.size) * s.stride - s.padding + k % s.size));
  const not = Array.from({ length: n + 2 * s.padding }, (_, i) => i - s.padding).filter(i => !seen.has(i)), inside = (i: number) => i >= 0 && i < n;
  return { picture: not.filter(inside), padding: not.filter(i => !inside(i)) };
}

const whole = (v: number, low: number, high: number) => Number.isInteger(v) && v >= low && v <= high;
export const slideProblems = ({ size, stride, padding }: Slide, most = MAX_KERNEL): string[] => [
  ...whole(size, 1, most) ? [] : [`a kernel is 1…${most} wide`], ...whole(stride, 1, MAX_STRIDE) ? [] : [`the stride is 1…${MAX_STRIDE}`], ...whole(padding, 0, MAX_PADDING) ? [] : [`the padding is 0…${MAX_PADDING}`]];
const even = (g: Grid) => g.length > 0 && g.every(r => r.length === g[0].length) && g.flat().every(Number.isFinite);
export const pictureProblems = (g: Grid): string[] => even(g) && whole(g.length, MIN_SIDE, MAX_SIDE) && whole(g[0].length, MIN_SIDE, MAX_SIDE) ? [] : [`a picture is ${MIN_SIDE}…${MAX_SIDE} rows and columns of numbers`];
export const kernelProblems = (k: Grid): string[] => even(k) && k.length === k[0].length && whole(k.length, 1, MAX_KERNEL) ? [] : [`a kernel is a square of 1…${MAX_KERNEL} numbers a side`];
export const fitProblems = (g: Grid, s: Slide): string[] => outputSide(g.length, s) >= 1 && outputSide(g[0].length, s) >= 1 ? [] : ['the kernel does not fit the picture'];

/** One cell the kernel covers: where it is in the picture, from 0 (outside it in the padding), and what is there. */
export interface Covered { row: number; column: number; value: number; inside: boolean }
/** What the kernel covers for one cell of the output, row by row. */
export const coveredAt = (g: Grid, { size, stride, padding }: Slide, row: number, column: number): Covered[] => Array.from({ length: size * size }, (_, k) => {
  const r = row * stride - padding + Math.floor(k / size), c = column * stride - padding + k % size, inside = r >= 0 && r < g.length && c >= 0 && c < g[0].length;
  return { row: r, column: c, value: inside ? g[r][c] : 0, inside };
});
const everyPlace = (g: Grid, s: Slide, at: (covered: Covered[]) => number): number[][] =>
  Array.from({ length: outputSide(g.length, s) }, (_, r) => Array.from({ length: outputSide(g[0].length, s) }, (_, c) => at(coveredAt(g, s, r, c))));

/** What each covered cell adds: its value times the kernel's number over it. */
export const products = (covered: readonly Covered[], kernel: Grid): number[] => { const k = kernel.flat(); return covered.map((c, i) => c.value * k[i]); };
export const featureMap = (g: Grid, kernel: Grid, { stride, padding }: Omit<Slide, 'size'>, bias = 0): number[][] =>
  everyPlace(g, { size: kernel.length, stride, padding }, covered => products(covered, kernel).reduce((a, b) => a + b, 0) + bias);
/** Pooling has no padding here, and nothing to learn. */
export const pooled = (g: Grid, kind: Pool, { size, stride }: Omit<Slide, 'padding'>): number[][] =>
  everyPlace(g, { size, stride, padding: 0 }, covered => kind === 'max' ? Math.max(...covered.map(c => c.value)) : covered.reduce((a, c) => a + c.value, 0) / covered.length);

export interface Stacked { /** The side of its output. */ side: number; /** How many cells of the picture, along a side, one cell of its output sees. */ sees: number; /** How many cells of the picture one step here is. */ step: number }
/** Layer after layer. A cell sees what its first and last cells below see: (size − 1) steps of the layer below, and one cell's view. */
export function stacked(side: number, layers: readonly Slide[]): Stacked[] {
  const out: Stacked[] = [];
  let at: Stacked = { side, sees: 1, step: 1 };
  for (const s of layers) { at = { side: outputSide(at.side, s), sees: at.sees + (s.size - 1) * at.step, step: at.step * s.stride }; out.push(at); }
  return out;
}
export const stackProblems = (side: number, layers: readonly Slide[], mostSize = 7): string[] => {
  const sizes = [...whole(side, 1, MAX_PICTURE) ? [] : [`a side is 1…${MAX_PICTURE}`], ...whole(layers.length, 1, MAX_STACK) ? [] : [`1…${MAX_STACK} layers`], ...layers.flatMap(s => slideProblems(s, mostSize))];
  return sizes.length ? sizes : stacked(side, layers).some(l => l.side < 1) ? ['a layer does not fit what is left'] : [];
};
