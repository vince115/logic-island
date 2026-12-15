import { describe, expect, it } from 'vitest';
import { DL13 } from '@/content/curriculum/content/DL13';
import { convParameters, denseParameters } from '@/lib/ml/architecture';
import { featureMap, missed, outputSide, pooled, stacked } from '@/lib/ml/conv';
import type { ConvExplorer } from '@/lib/ml/vision';

/* DL13's prose against the page's own convolution and the programs' printed output. The dl-python job runs the programs. */
const text = JSON.stringify(DL13.sections), output = (id: string) => DL13.examples.find(e => e.id === id)!.output!;
const x = (id: string) => DL13.ml!.explorers.find(e => e.id === id) as ConvExplorer;
const slide = x('dl13-x-slide'), [seven, one] = slide.pictures.map(p => p.cells), [across, down, slanted] = slide.kernels.map(k => k.cells), start = slide.start!;
const highest = (map: number[][]) => Math.max(...map.flat());

describe('DL13 says what the page computes', () => {
  it('the horizontal kernel answers the top stroke of the 7, as the program prints', () => {
    const map = featureMap(seven, across, start); expect(map[0]).toEqual([4, 6, 5, 3]); expect(highest(map.slice(1))).toBe(1); expect(text).toContain('第 1 列是 4、6、5、3，其他地方都不超過 1');
    expect(output('dl13-e-slide').split('\n').slice(0, 4).map(l => JSON.parse(l))).toEqual(map); expect(DL13.examples[0].code!.Python).toContain(seven.map(r => `[${r.join(', ')}]`).join(',\n' + ' '.repeat(22)));
  });
  it('the slanted kernel answers the slanted stroke most, the vertical one the 1’s stem, and the horizontal one its foot', () => {
    const map = featureMap(seven, slanted, start), at = map.flatMap((r, i) => r.flatMap((v, j) => v === highest(map) ? [[i, j]] : [])); expect(at).toEqual([[2, 2]]);
    const stem = featureMap(one, down, start), foot = featureMap(one, across, start); for (const r of stem) expect(Math.max(...r)).toBe(r[1]); expect(highest(foot.slice(0, 3))).toBeLessThan(highest(foot.slice(3)));
  });
  it('the sides: stride 2 with one ring misses only the padding, and with no ring the picture’s last row and column', () => {
    const { stride, padding } = x('dl13-x-size').start!, s = { size: 3, stride, padding }; expect([stride, padding, outputSide(6, s)]).toEqual([2, 1, 3]); expect([seven.length, seven[0].length]).toEqual([6, 6]); expect(missed(6, s)).toEqual({ picture: [], padding: [6] }); expect(outputSide(6, { ...s, stride: 1 })).toBe(6); expect(text).toContain('⌊(6 ＋ 2 − 3) ÷ 2⌋ ＋ 1 ＝ 3'); expect(text).toContain('沒蓋到的是補上去的 0，原圖的每一格都用到了');
    const bare = { ...s, padding: 0 }; expect(outputSide(6, bare)).toBe(2); expect(missed(6, bare)).toEqual({ picture: [5], padding: [] }); expect(text).toContain('⌊(6 − 3) ÷ 2⌋ ＋ 1 ＝ 2，原圖的第 6 列和第 6 欄從來沒有被蓋到');
    // What the picture's last row and column hold changes the output only when they are covered.
    const other = seven.map((r, i) => r.map((v, j) => i === 5 || j === 5 ? v + 7 : v)); expect(featureMap(other, across, bare)).toEqual(featureMap(seven, across, bare)); expect(featureMap(other, across, s)).not.toEqual(featureMap(seven, across, s));
    for (const line of output('dl13-e-size').split('\n').slice(1, -1)) { const [size, st, p, formula, made] = line.trim().split(/\s+/).map(Number); expect([formula, made], line).toEqual([outputSide(12, { size, stride: st, padding: p }), formula]); }
  });
  it('the wrong answers are what the mistakes give', () => {
    const [cell, size] = DL13.ml!.exercises, g = [[1, 2, 0, 1], [0, 1, 3, 1], [2, 0, 1, 0], [1, 1, 0, 2]], k = [[1, -1], [0, 1]], turned = [...k].reverse().map(r => [...r].reverse()), at = (kernel: number[][], stride: number, r: number, c: number) => featureMap(g, kernel, { stride, padding: 0 })[r - 1][c - 1];
    const answers = (kernel: number[][], third: number) => ({ first: `${at(kernel, 1, 1, 2)}`, second: `${at(kernel, 1, 2, 2)}`, third: `${third}`, count: `${outputSide(4, { size: 2, stride: 1, padding: 0 })}` }); expect(cell.statement).toContain(g.map(r => r.join(' ')).join('、'));
    expect(cell.mistakes.map(m => m.answer)).toEqual([answers(turned, at(turned, 2, 2, 2)), answers(k, at(k, 1, 2, 2))]);
    const layers = x('dl13-x-stack').stacks[0].layers, sides = [[12, 5, 1, 0], [13, 3, 2, 0], [28, 5, 1, 2]].map(([n, s, stride, padding]) => outputSide(n, { size: s, stride, padding })), sees = stacked(12, layers).slice(2).map(l => l.sees), flat = [3, 4].map(n => layers.slice(0, n).reduce((s, l) => s + l.size - 1, 1));
    expect(size.mistakes.map(m => Object.values(m.answer).map(Number))).toEqual([[...sides.map(v => v - 1), ...sees], [...sides, ...flat]]);
  });
  it('the parameters', () => {
    expect([denseParameters(144, 64), convParameters(3, 1, 8), convParameters(3, 8, 16)]).toEqual(output('dl13-e-share').split('\n').slice(0, 3).map(l => Number(l.split(': ')[1]))); expect(text).toContain('共 9,280 個參數'); expect(text).toContain('(3 × 3 × 1 ＋ 1) × 8 ＝ 80'); expect(1e6 * 64).toBe(64e6);
    const all = convParameters(3, 1, 8) + convParameters(3, 8, 16) + denseParameters(144, 10), dense = denseParameters(144, 64) + denseParameters(64, 10); expect(output('dl13-e-shapes')).toContain(`全部的參數: ${all}`); expect(output('dl13-e-train')).toContain(`卷積 ${all} 個參數`); expect(output('dl13-e-train')).toContain(`全連接 ${dense} 個參數`); expect(all).toBeLessThan(dense / 3);
    expect(convParameters(3, 3, 16)).toBe(448);
  });
  it('the pooled picture starts with a dot beside even grey', () => { const g = x('dl13-x-pool').pictures[0].cells, w = { size: 2, stride: 2 }; expect([pooled(g, 'max', w)[0].slice(0, 2), pooled(g, 'average', w)[0].slice(0, 2)]).toEqual([[9, 3], [2.25, 3]]); expect(text).toContain('最大池化留下 9，平均池化是 2.25'); });
  it('the receptive fields, and three small kernels seeing what one of 7 does', () => {
    const [ours, three, seven7] = x('dl13-x-stack').stacks.map(s => stacked(s.side, s.layers)); expect(ours.map(l => [l.side, l.sees])).toEqual([[12, 3], [6, 4], [6, 8], [3, 10]]); expect(text).toContain('第一層卷積看 3 × 3，池化之後看 4 × 4，第二層卷積一下子變成 8 × 8，再池化是 10 × 10'); expect([three.at(-1)!, seven7.at(-1)!].map(l => [l.side, l.sees])).toEqual([[6, 7], [6, 7]]); expect(text).toContain('輸出都是 6 × 6，感受野也都是 7 × 7');
  });
  it('the quiz’s sizes', () => { expect(outputSide(outputSide(28, { size: 5, stride: 1, padding: 0 }), { size: 2, stride: 2, padding: 0 })).toBe(12); expect(DL13.quiz[1].options[DL13.quiz[1].answer]).toBe('12 × 12'); });
  it('the comparison is told as it is printed, the poor result too', () => {
    const [dense, conv] = output('dl13-e-train').split('卷積 '); expect(dense.match(/: (True|False)/g)).toEqual([': True', ': False', ': False']); expect(conv.match(/: (True|False)/g)).toEqual([': True', ': True', ': False', ': True']); expect(text).toContain('可是還是不及格'); expect(text).toContain('這些數字不是真人寫的');
  });
});
