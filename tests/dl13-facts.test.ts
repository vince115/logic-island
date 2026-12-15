import { describe, expect, it } from 'vitest';
import { DL13 } from '@/content/curriculum/content/DL13';
import { convParameters, denseParameters } from '@/lib/ml/architecture';
import { featureMap, leftOver, outputSide, pooled, stacked } from '@/lib/ml/conv';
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
  it('the sides: stride 2 with one ring misses a row and a column', () => {
    const { stride, padding } = x('dl13-x-size').start!, s = { size: 3, stride, padding }; expect([stride, padding, outputSide(6, s), leftOver(6, s)]).toEqual([2, 1, 3, 1]); expect(outputSide(6, { ...s, stride: 1 })).toBe(6); expect(text).toContain('⌊(6 ＋ 2 − 3) ÷ 2⌋ ＋ 1 ＝ 3');
    for (const line of output('dl13-e-size').split('\n').slice(1, -1)) { const [size, st, p, formula, made] = line.trim().split(/\s+/).map(Number); expect([formula, made], line).toEqual([outputSide(12, { size, stride: st, padding: p }), formula]); }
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
