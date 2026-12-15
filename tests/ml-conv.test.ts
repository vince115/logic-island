import { describe, expect, it } from 'vitest';
import { mulberry32 } from '@/lib/llm/prng';
import { coveredAt, featureMap, fitProblems, kernelProblems, missed, outputSide, pictureProblems, pooled, products, slideProblems, stacked, stackProblems, type Grid, type Slide } from '@/lib/ml/conv';

// ENG-DL5, docs/curriculum/DL5A_CONVOLUTION_ENGINE.md §2.1. tests/python-deep.test.ts compares it with torch.nn.functional.
const next = mulberry32(13), drawn = (rows: number, columns = rows): number[][] => Array.from({ length: rows }, () => Array.from({ length: columns }, () => Math.floor(next() * 19) - 9));
const SLIDES: Slide[] = [1, 2, 3].flatMap(size => [1, 2, 3].flatMap(stride => [0, 1, 2].map(padding => ({ size, stride, padding }))));
/** Another way to the same numbers: the picture is padded first, and the kernel stands wherever it fits. */
const byHand = (g: Grid, kernel: Grid, { stride, padding }: Slide, bias: number) => {
  const wide = g[0].length + 2 * padding, full = [...Array(padding).fill(Array(wide).fill(0)), ...g.map(r => [...Array(padding).fill(0), ...r, ...Array(padding).fill(0)]), ...Array(padding).fill(Array(wide).fill(0))] as number[][], k = kernel.length, out: number[][] = [];
  for (let r = 0; r + k <= full.length; r += stride) { const row: number[] = []; for (let c = 0; c + k <= wide; c += stride) { let s = bias; for (let i = 0; i < k; i++) for (let j = 0; j < k; j++) s += full[r + i][c + j] * kernel[i][j]; row.push(s); } out.push(row); }
  return out;
};

describe('a kernel slid over a picture', () => {
  it('gives what adding up by hand gives, for every size, stride and padding', () => {
    for (const s of SLIDES) { const g = drawn(6, 5), kernel = drawn(s.size); expect(featureMap(g, kernel, s, 2), JSON.stringify(s)).toEqual(byHand(g, kernel, s, 2)); }
  });
  it('does not flip the kernel, and tells one that is flipped', () => {
    const g = [[1, 2, 3], [4, 5, 6], [7, 8, 9]], kernel = [[1, 0], [0, 0]];
    expect(featureMap(g, kernel, { stride: 1, padding: 0 })).toEqual([[1, 2], [4, 5]]);
    expect(featureMap(g, [[0, 0], [0, 1]], { stride: 1, padding: 0 })).toEqual([[5, 6], [8, 9]]);
  });
  it('has as many cells as places it fits, and says what is left out', () => {
    for (const s of SLIDES) for (let n = 3; n <= 8; n++) {
      let places = 0; while (places * s.stride + s.size <= n + 2 * s.padding) places++;
      expect(outputSide(n, s)).toBe(places); // A row is missed when no place covers any of its cells; whether it is the picture's is what the caller needs to know.
      const all = Array.from({ length: n + 2 * s.padding }, (_, i) => i - s.padding), seen = (i: number) => Array.from({ length: places }, (_, r) => r * s.stride - s.padding).some(first => i >= first && i < first + s.size);
      expect(missed(n, s), JSON.stringify([n, s])).toEqual({ picture: all.filter(i => !seen(i) && i >= 0 && i < n), padding: all.filter(i => !seen(i) && (i < 0 || i >= n)) });
    }
    // Rounded up, or not at all, the side is another.
    expect(outputSide(6, { size: 3, stride: 2, padding: 0 })).toBe(2); expect(missed(6, { size: 3, stride: 2, padding: 0 })).toEqual({ picture: [5], padding: [] }); expect(missed(6, { size: 3, stride: 2, padding: 1 })).toEqual({ picture: [], padding: [6] });
    // A step longer than the kernel leaves gaps between the places, too.
    expect(missed(6, { size: 2, stride: 3, padding: 0 })).toEqual({ picture: [2, 5], padding: [] });
  });
  it('says which cells it covers: those in the padding are 0 and outside', () => {
    const covered = coveredAt([[1, 2, 3], [4, 5, 6], [7, 8, 9]], { size: 3, stride: 1, padding: 1 }, 0, 0);
    expect(covered.map(c => c.value)).toEqual([0, 0, 0, 0, 1, 2, 0, 4, 5]); expect(covered.filter(c => c.inside)).toHaveLength(4); expect(covered[0]).toMatchObject({ row: -1, column: -1 });
    expect(products(covered, [[1, 1, 1], [1, 2, 1], [1, 1, -1]])).toEqual([0, 0, 0, 0, 2, 2, 0, 4, -5]);
  });
  it('a picture moved by one column gives the same map moved by one column', () => {
    const g = drawn(6), moved = g.map(r => [0, ...r.slice(0, 5)]), kernel = drawn(3), a = featureMap(g, kernel, { stride: 1, padding: 0 }), b = featureMap(moved, kernel, { stride: 1, padding: 0 });
    expect(b.map(r => r.slice(1))).toEqual(a.map(r => r.slice(0, 3)));
  });
  it('refuses pictures, kernels and slides it cannot draw', () => {
    expect(pictureProblems(drawn(3, 8))).toEqual([]); for (const g of [drawn(2), drawn(9), [[1, 2, 3], [1, 2], [1, 2, 3]], [[1, 2, 3], [1, NaN, 3], [1, 2, 3]], []]) expect(pictureProblems(g)).toHaveLength(1);
    expect(kernelProblems(drawn(2))).toEqual([]); for (const k of [drawn(2, 3), drawn(4)]) expect(kernelProblems(k)).toHaveLength(1);
    expect(slideProblems({ size: 4, stride: 0, padding: 3 })).toHaveLength(3); expect(fitProblems(drawn(3), { size: 3, stride: 1, padding: 0 })).toEqual([]); expect(fitProblems(drawn(3).slice(0, 2), { size: 3, stride: 1, padding: 0 })).toHaveLength(1);
  });
});
describe('pooling', () => {
  it('takes the largest, or the mean, of every place', () => {
    const g = [[1, 5, 2, 0], [3, 7, 4, 2], [-1, -2, 8, 6], [-3, -4, 1, 1]];
    expect(pooled(g, 'max', { size: 2, stride: 2 })).toEqual([[7, 4], [-1, 8]]); expect(pooled(g, 'average', { size: 2, stride: 2 })).toEqual([[4, 2], [-2.5, 4]]);
    expect(pooled(g, 'max', { size: 2, stride: 1 })).toHaveLength(3);
  });
});
describe('a stack', () => {
  /** Which cells of a line of `side` the first cell in the middle of the last layer is made of. */
  const seen = (side: number, layers: Slide[]) => {
    let reach: Set<number>[] = Array.from({ length: side }, (_, i) => new Set([i]));
    for (const s of layers) reach = Array.from({ length: outputSide(reach.length, s) }, (_, at) => new Set(Array.from({ length: s.size }, (_, k) => at * s.stride - s.padding + k).filter(i => i >= 0 && i < reach.length).flatMap(i => [...reach[i]])));
    return reach[Math.floor(reach.length / 2)].size;
  };
  it('sees as many cells as really reach one of its cells', () => {
    const two = { size: 2, stride: 2, padding: 0 }, three = { size: 3, stride: 1, padding: 1 };
    for (const layers of [[three], [three, three], [three, two, three, two], [{ size: 5, stride: 2, padding: 2 }, three, two], [two, two, three]]) expect(stacked(64, layers).at(-1)!.sees, JSON.stringify(layers)).toBe(seen(64, layers));
    expect(stacked(8, [three, two, three, two]).map(l => [l.side, l.sees, l.step])).toEqual([[8, 3, 1], [4, 4, 2], [4, 8, 2], [2, 10, 4]]);
  });
  it('refuses too many layers and one that does not fit', () => {
    const two = { size: 2, stride: 2, padding: 0 }; expect(stackProblems(8, [two, two, two])).toEqual([]); expect(stackProblems(8, [two, two, two, two]).join()).toMatch(/does not fit/); expect(stackProblems(512, Array(7).fill(two)).join()).toMatch(/1…6 layers/); expect(stackProblems(0, [two]).join()).toMatch(/a side/);
  });
});
