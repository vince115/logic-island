import { describe, expect, it } from 'vitest';
import { DL14 } from '@/content/curriculum/content/DL14';
import { convParameters, denseParameters, drawStack, gradientSizes, layerRuns, totalParameters } from '@/lib/ml/architecture';
import { shownNumber, shownSmall } from '@/lib/ml/chart';
import { stacked } from '@/lib/ml/conv';
import type { ArchitectureExplorer } from '@/lib/ml/vision';

/* DL14's prose against the page's own counts. The totals are those of the public pages named in the lesson's header, read 2026-12-15. */
const text = JSON.stringify(DL14.sections), x = (id: string) => DL14.ml!.explorers.find(e => e.id === id) as ArchitectureExplorer, whole = (n: number) => n.toLocaleString('en-US');
const [lenet, alexnet, vgg] = x('dl14-x-classic').architectures, [resnet] = x('dl14-x-resnet').architectures;
const share = (a: typeof vgg, keep: (r: ReturnType<typeof layerRuns>[number]) => boolean) => layerRuns(a).filter(keep).reduce((s, r) => s + r.parameters, 0) / totalParameters(a) * 100;
const rowsOf = (section: string) => DL14.sections.find(s => s.id === section)!.blocks.flatMap(b => b.type === 'table' ? b.rows : []);

describe('DL14 says what the page computes', () => {
  it('the totals are the published ones', () => {
    expect([lenet, alexnet, vgg, resnet].map(totalParameters)).toEqual([61706, 61100840, 138357544, 11689512]);
    expect(rowsOf('dl14-choose').slice(0, 3).map(r => [r[0], r[1]])).toEqual([alexnet, vgg, resnet].map(a => [a.label, whole(totalParameters(a))])); expect(totalParameters(resnet)).toBeLessThan(totalParameters(vgg) / 10);
    // A weight is four bytes: the files are that big, in MiB, and a little more for what the norms keep.
    for (const [a, r] of [[alexnet, 0], [vgg, 1], [resnet, 2]] as const) expect(Math.abs(totalParameters(a) * 4 / 2 ** 20 - parseFloat(rowsOf('dl14-choose')[r][2])), a.label).toBeLessThan(0.2);
  });
  it('the depths of the names count the layers with weights', () => {
    const weighted = (a: typeof vgg) => layerRuns(a).reduce((n, r) => n + (r.kind === 'residual' ? 2 : r.kind === 'conv' || r.kind === 'dense' ? 1 : 0), 0); expect([weighted(vgg), weighted(resnet)]).toEqual([16, 18]);
    const kinds = (a: typeof vgg) => ['conv', 'dense'].map(k => a.layers.filter(l => l.kind === k).length); expect([lenet, alexnet, vgg].map(kinds)).toEqual([[2, 3], [5, 3], [13, 3]]);
  });
  it('where the parameters are', () => {
    expect(Math.floor(share(lenet, r => r.kind === 'conv'))).toBe(4); expect([alexnet, vgg, resnet].map(a => Math.round(share(a, r => r.kind === 'dense')))).toEqual([96, 89, 4]); expect(text).toContain('AlexNet 有 96% 在三層全連接，VGG-16 有 89%'); expect(text).toContain('只占 4% 多');
    const first = layerRuns(vgg).find(r => r.name === '全連接 1')!; expect([first.from.channels, first.from.side, whole(first.parameters)]).toEqual([512, 7, '102,764,544']); expect(first.parameters / totalParameters(vgg) * 100).toBeCloseTo(74.3, 1);
    const last = layerRuns(lenet).find(r => r.name === '池化 2')!; expect([last.to.channels, last.to.side]).toEqual([16, 5]);
  });
  it('the wrong answers are what the mistakes give', () => {
    const [count] = DL14.ml!.exercises, layers = [[5, 1, 6, false], [3, 64, 128, false], [1, 256, 64, false], [3, 64, 64, true]] as const, last = layerRuns(lenet).find(r => r.name === '全連接 1')!, flat = last.from.channels * last.from.side ** 2, answers = (n: number[]) => n.map(String);
    expect(Object.values(count.mistakes[0].answer)).toEqual(answers([...layers.map(([k, from, to]) => k * k * from * to), flat * last.to.channels]));
    expect(Object.values(count.mistakes[1].answer)).toEqual(answers([...layers.map(([k, , to, norm]) => convParameters(k, 1, to, norm)), last.parameters]));
  });
  it('the counts worked out in the text', () => {
    for (const [n, said] of [[convParameters(3, 64, 64), '36,928'], [convParameters(3, 128, 128), '147,584'], [convParameters(7, 64, 64), '200,768'], [3 * convParameters(3, 64, 64), '110,784'], [convParameters(3, 256, 256), '590,080'], [convParameters(1, 256, 64), '16,448'], [convParameters(1, 64, 256), '16,640'], [convParameters(1, 256, 64) + convParameters(3, 64, 64) + convParameters(1, 64, 256), '70,016'], [denseParameters(512, 1000), '513,000'], [denseParameters(512, 40), '20,520']] as const) { expect(whole(n)).toBe(said); expect(text).toContain(said); }
    const slide = { stride: 1, padding: 1 }; expect(stacked(12, [3, 3, 3].map(size => ({ size, ...slide }))).at(-1)!.sees).toBe(stacked(12, [{ size: 7, stride: 1, padding: 3 }])[0].sees); expect(110784 / 200768).toBeLessThan(0.6); expect(590080 / 70016).toBeGreaterThan(8);
  });
  it('the demonstration of the shortcut, and the last layer too', () => {
    const { depths, ...stack } = x('dl14-x-residual').residual!, at = (depth: number, shortcut: boolean) => gradientSizes(drawStack({ ...stack, depth }), shortcut);
    expect(shownNumber(at(5, false)[0], 2)).toBe('0.115'); expect(at(5, true)[0].toFixed(1)).toBe('7.1'); expect(shownSmall(at(30, false)[0])).toBe('8.92 × 10⁻⁹'); expect(Math.round(at(30, true)[0])).toBe(20); expect(at(30, false)[29]).toBeLessThan(1e-8); expect(depths).toContain(5);
    for (const said of ['收到 0.115，有捷徑的是 7.1', '只剩 8.92 × 10⁻⁹，有捷徑的仍有 20 左右', '整疊都學不動', '不太可能']) expect(text).toContain(said);
  });
  it('holds for 200 other sets of weights, and a shortcut can make the gradient too large', () => {
    const { width, spread } = x('dl14-x-residual').residual!, first = (depth: number, shortcut: boolean, seed: number) => gradientSizes(drawStack({ width, spread, depth, seed }), shortcut)[0], runs = Array.from({ length: 200 }, (_, i) => i + 1).map(seed => ({ plain: first(30, false, seed), five: first(5, true, seed), thirty: first(30, true, seed) }));
    expect(runs.every(r => r.plain < 1e-7)).toBe(true); expect(runs.filter(r => r.thirty > r.five).length).toBeGreaterThan(150); expect(Math.max(...runs.map(r => r.thirty))).toBeGreaterThan(100);
    for (const said of ['換 200 組權重重算，沒有捷徑的每一組在 30 層時都小於 10⁻⁷', '有捷徑的大多變大，最大的超過 100']) expect(text).toContain(said);
  });
  it('a ResNet block that changes the shape holds its 1 × 1 shortcut', () => { const runs = layerRuns(resnet), first = runs.find(r => r.name === '區塊 2-1')!; expect([first.from, first.to]).toEqual([{ channels: 64, side: 56 }, { channels: 128, side: 28 }]); expect(first.parameters).toBe(convParameters(3, 64, 128, true) + convParameters(3, 128, 128, true) + convParameters(1, 64, 128, true)); });
});
