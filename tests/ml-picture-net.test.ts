import { describe, expect, it } from 'vitest';
import { featureMap } from '@/lib/ml/conv';
import { blockAround, drawPictureNet, drawPictures, emptied, heatOf, learned, learning, learnProblems, look, markBlock, markCells, pictureGradient, pictureLoss, pictureSpecProblems, rightOf, slopes, sumOver, type LearnSpec, type PictureNet, type PictureSpec } from '@/lib/ml/picture-net';

/* ENG-DL10: the network for pictures against conv.ts, against differences, and what its maps must add up to. */
const spec: PictureSpec = { side: 8, count: 80, noise: 0.1, ink: [0.5, 1], mark: 2, marking: 'plus', seed: 100 }, teach: LearnSpec = { passes: 60, batch: 8, rate: 0.05, momentum: 0.9, seed: 1 };
const grid = (cells: readonly number[], side: number) => Array.from({ length: side }, (_, r) => cells.slice(r * side, (r + 1) * side));
const some = drawPictures({ ...spec, count: 6 }), start = drawPictureNet(8, 6, 1), partly = learned(start, drawPictures(spec), { ...teach, passes: 5 });
const total = (v: readonly number[]) => v.reduce((a, b) => a + b, 0);

describe('the pictures', () => {
  it('have their stamp, and the mark where the marking says; the same seed the same stamps whatever the marking', () => {
    const bare = drawPictures({ ...spec, marking: 'none' });
    for (const marking of ['plus', 'cross', 'chance', 'all'] as const) drawPictures({ ...spec, marking }).forEach((p, i) => {
      expect({ ...p, cells: 0, marked: 0 }).toEqual({ ...bare[i], cells: 0, marked: 0 });
      expect(p.marked).toBe(marking === 'all' || (marking === 'chance' ? p.marked : p.plus === (marking === 'plus')));
      p.cells.forEach((v, k) => expect(v).toBe(bare[i].cells[k] + (p.marked && markCells(spec).includes(k) ? 1 : 0)));
    });
    const chance = drawPictures({ ...spec, count: 400, marking: 'chance' }); for (const plus of [true, false]) { const n = chance.filter(p => p.plus === plus && p.marked).length; expect(n).toBeGreaterThan(70); expect(n).toBeLessThan(130); }
    expect(markCells(spec)).toEqual([6, 7, 14, 15]); expect(markBlock(spec)).toEqual([5, 6, 7, 13, 14, 15, 21, 22, 23]);
    const clean = drawPictures({ ...spec, noise: 0, ink: [1, 1], count: 2, marking: 'none' });
    expect(clean.map(p => blockAround(8, p.row, p.column).map(i => p.cells[i]))).toEqual([[1, 0, 1, 0, 1, 0, 1, 0, 1], [0, 1, 0, 1, 1, 1, 0, 1, 0]]); expect(clean.map(p => total(p.cells))).toEqual([5, 5]);
  });
  it('refuse what cannot be drawn', () => {
    for (const wrong of [{ side: 5 }, { side: 13 }, { count: 1 }, { count: 401 }, { noise: -1 }, { ink: [0, 1] as const }, { ink: [0.8, 0.5] as const }, { mark: 3 }, { seed: -1 }, { marking: 'both' as never }]) { expect(pictureSpecProblems({ ...spec, ...wrong })).toHaveLength(1); expect(() => drawPictures({ ...spec, ...wrong })).toThrow(); }
    expect(() => drawPictureNet(8, 1, 1)).toThrow(); expect(() => look(start, [1, 2])).toThrow('8 × 8');
  });
});

describe('the network', () => {
  it('slides its kernels as conv.ts does', () => {
    for (const p of some) { const seen = look(partly, p.cells);
      partly.kernels.forEach((k, m) => expect(seen.maps[m]).toEqual(featureMap(grid(p.cells, 8), grid(k, 3), { stride: 1, padding: 1 }, 0).flat().map((v, i) => { const w = v + partly.biases[m]; expect(Math.abs(seen.maps[m][i] - Math.max(0, w))).toBeLessThan(1e-12); return seen.maps[m][i]; })));
      expect(seen.score).toBeCloseTo(partly.offset + total(seen.means.map((v, m) => v * partly.weights[m])), 12); }
    const turned: PictureNet = { ...partly, kernels: partly.kernels.map(k => [...k].reverse()) }; expect(Math.abs(look(turned, some[0].cells).score - look(partly, some[0].cells).score)).toBeGreaterThan(0.01);
  });
  it('has the slopes that differences give, by every weight and every cell', () => {
    const g = pictureGradient(partly, some), h = 1e-6, moved = (change: (n: PictureNet, by: number) => void, f: (n: PictureNet) => number) => { const [a, b] = [h, -h].map(by => { const n = structuredClone(partly); change(n, by); return f(n); }); return (a - b) / (2 * h); }, loss = (n: PictureNet) => pictureLoss(n, some);
    partly.kernels.forEach((k, m) => k.forEach((_, i) => expect(g.kernels[m][i]).toBeCloseTo(moved((n, by) => { n.kernels[m][i] += by; }, loss), 6)));
    partly.weights.forEach((_, m) => { expect(g.weights[m]).toBeCloseTo(moved((n, by) => { n.weights[m] += by; }, loss), 6); expect(g.biases[m]).toBeCloseTo(moved((n, by) => { n.biases[m] += by; }, loss), 6); });
    expect(g.offset).toBeCloseTo(moved((n, by) => { n.offset += by; }, loss), 6); expect(Math.max(...g.kernels.flat().map(Math.abs))).toBeGreaterThan(1e-3);
    const { cells } = some[1], by = slopes(partly, cells, look(partly, cells));
    by.forEach((v, i) => { const [a, b] = [h, -h].map(d => look(partly, cells.map((c, k) => k === i ? c + d : c)).score); expect(v).toBeCloseTo((a - b) / (2 * h), 5); });
  });
  it('learns the same in one go or a few passes at a time, and leaves the start as it was', () => {
    const pictures = drawPictures(spec), before = structuredClone(start), l = learning(start, pictures, { ...teach, passes: 12 });
    while (!l.done) l.go(5); expect(l.passes).toBe(12); expect(l.net).toEqual(learned(start, pictures, { ...teach, passes: 12 })); expect(start).toEqual(before);
    expect(pictureLoss(l.net, pictures)).toBeLessThan(pictureLoss(start, pictures)); expect(learned(start, pictures, { ...teach, passes: 12, seed: 2 })).not.toEqual(l.net);
    for (const wrong of [{ passes: 0 }, { batch: 81 }, { rate: 0 }, { momentum: 1 }, { seed: 0.5 }]) { expect(learnProblems({ ...teach, ...wrong }, 80)).toHaveLength(1); expect(() => learning(start, pictures, { ...teach, ...wrong })).toThrow(); }
  });
});

describe('the maps', () => {
  it('add up: the signed map to the score less its offset, integrated gradients to the score less an empty picture\'s', () => {
    for (const net of [start, partly]) for (const p of some) { const { score } = look(net, p.cells);
      expect(total(heatOf(net, p.cells, 'signed'))).toBeCloseTo(score - net.offset, 10);
      expect(Math.abs(total(heatOf(net, p.cells, 'path')) - (score - look(net, p.cells.map(() => 0)).score))).toBeLessThan(0.02);
      // Without the cells themselves they are only the mean slopes, and do not add up.
      expect(Math.abs(total(heatOf(net, p.cells, 'path').map((v, i) => v / p.cells[i])) - score)).toBeGreaterThan(0.05); }
  });
  it('are what their names say', () => {
    const { cells } = some[3], signed = heatOf(partly, cells, 'signed');
    expect(heatOf(partly, cells, 'cam')).toEqual(signed.map(v => Math.max(0, v))); expect(signed.some(v => v < 0)).toBe(true);
    expect(heatOf(partly, cells, 'slope')).toEqual(slopes(partly, cells, look(partly, cells)).map(Math.abs));
    const cover = heatOf(partly, cells, 'cover'); for (const i of [0, 7, 27, 63]) expect(cover[i]).toBe(look(partly, cells).score - look(partly, emptied(cells, blockAround(8, Math.floor(i / 8), i % 8))).score);
    expect(blockAround(8, 0, 0)).toEqual([0, 1, 8, 9]); expect(sumOver([1, 2, 4], [0, 2])).toBe(5);
  });
  it('with the weights of another map are not the score\'s', () => { const { cells } = some[3], other = { ...partly, weights: [...partly.weights.slice(1), partly.weights[0]] }; expect(Math.abs(total(heatOf(other, cells, 'signed')) - (look(partly, cells).score - partly.offset))).toBeGreaterThan(0.05); });
});

it('pictures whose mark goes with the plus teach the mark, and marks by chance teach to leave it', () => {
  const test = (marking: PictureSpec['marking']) => drawPictures({ ...spec, count: 200, seed: 200, marking });
  const [short, mixed] = (['plus', 'chance'] as const).map(marking => learned(start, drawPictures({ ...spec, marking }), teach));
  expect(rightOf(short, test('plus'))).toBeGreaterThan(190); expect(rightOf(short, test('cross'))).toBeLessThan(60); expect(rightOf(mixed, test('cross'))).toBeGreaterThan(160);
});
