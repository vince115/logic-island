import { describe, expect, it } from 'vitest';
import { DL23 } from '@/content/curriculum/content/DL23';
import { clearOf, examOf, inspectQueryValue, placesOf, teaching, without, type HeatmapExplorer, type InspectQuery, type PictureClass } from '@/lib/ml/inspect';
import { heatOf, look, rightOf, sumOver, type Marking, type PictureNet } from '@/lib/ml/picture-net';

/* DL23's prose against the page's own training: the numbers at the seeds the page starts with, and from 16 starts where the text speaks of every start. The page shows two decimals, and so does the text. */
const two = (v: number) => v.toFixed(2).replace('-', '−'), text = JSON.stringify(DL23), ml = DL23.ml!, says = (part: string) => expect(text).toContain(part), STARTS = Array.from({ length: 16 }, (_, i) => i + 1);
const explorers = ml.explorers as HeatmapExplorer[], [exam, , , , fix, practice] = explorers, POST: PictureClass = exam, EXAMS = ['plus', 'none', 'cross'] as const;
const kept = new Map<string, { start: PictureNet; net: PictureNet }>();
const taught = (c: PictureClass, marking: Marking, seed = c.learn.seed) => {
  const at = `${c.pictures.seed} ${marking} ${seed}`; if (!kept.has(at)) { const l = teaching({ ...c, learn: { ...c.learn, seed } }, marking), start = structuredClone(l.net); l.go(c.learn.passes); kept.set(at, { start, net: l.net }); } return kept.get(at)!;
};
const right = (c: PictureClass, m: Marking, seed?: number) => EXAMS.map(e => rightOf(taught(c, m, seed).net, examOf(c, e))), second = clearOf(POST, 'cross', 6)[1], bare = clearOf(POST, 'none', 6)[1], at = placesOf(POST, second);
const over = (m: Marking, heat: Parameters<typeof heatOf>[2], p = second) => (['stamp', 'mark', 'rest'] as const).map(k => two(sumOver(heatOf(taught(POST, m).net, p.cells, heat), at[k])));

describe('the settings the text names', () => {
  it('and one class of pictures for every explorer but the practice', () => {
    for (const x of explorers) expect([x.pictures.side, x.pictures.mark, x.pictures.count, x.exam.count]).toEqual([8, 2, 80, 200]);
    for (const x of explorers.slice(0, 5)) expect([x.pictures, x.maps, x.learn, x.exam]).toEqual([POST.pictures, POST.maps, POST.learn, POST.exam]);
    expect([practice.pictures.seed, practice.exam.seed, practice.learn.seed]).not.toEqual([POST.pictures.seed, POST.exam.seed, POST.learn.seed]);
    says('8 × 8 格'); says('訓練用 80 張'); expect(fix.nets.map(n => n.marking)).toEqual(['plus', 'chance', 'none']); expect(practice.nets.map(n => `${n.label} ${n.marking}`)).toEqual(['甲 cross', '乙 chance']);
  });
});
describe('the three exams', () => {
  it('at the start every network guesses; the morning\'s falls to the bottom, the others do not', () => {
    for (const m of ['plus', 'chance', 'none'] as const) expect(EXAMS.map(e => rightOf(taught(POST, m).start, examOf(POST, e)))).toEqual([100, 100, 100]);
    expect(right(POST, 'plus')).toEqual([200, 104, 5]); says('200 張全對。把亮點全部拿掉，只剩 104 張'); says('只對 5 張'); says('從 200 張掉到 5 張');
    expect(right(POST, 'chance')).toEqual([199, 191, 174]); says('是 199、191、174 張'); expect(right(POST, 'none')[2]).toBe(103); says('第三份考卷這次只對 103 張');
  });
  const last: Record<string, number[]> = {};
  it.each(STARTS)('start %i', seed => { for (const m of ['plus', 'chance', 'none'] as const) (last[m] ??= []).push(right(POST, m, seed)[2]); });
  it('from all 16 starts, what the text says of them', () => {
    expect(last.plus).toHaveLength(16); expect(Math.max(...last.plus)).toBe(16); expect(Math.min(...last.chance)).toBe(165); says('前者在第三份考卷最多對 16 張，後者最少也有 165 張');
    expect([Math.min(...last.none), Math.max(...last.none)]).toEqual([103, 175]); says('又可能對到 175 張');
  });
});
describe('picture 2, a cross with the mark', () => {
  it('is the same picture in each exam, but for the mark', () => { expect([second.plus, second.marked, bare.plus, bare.marked]).toEqual([false, true, false, false]); expect([second.row, second.column]).toEqual([bare.row, bare.column]); });
  it('the slopes and Grad-CAM', () => {
    const { net } = taught(POST, 'plus'); expect(two(look(net, second.cells).score)).toBe('3.83'); says('網路給 3.83 分，回答「＋」，答錯了');
    const [stamp, mark, rest] = over('plus', 'slope'); says(`圖章是 ${stamp}，亮點是 ${mark}`); says(`右上角只剩 ${over('plus', 'slope', bare)[1]}`); says(`「其他地方」有 ${rest}，比圖章還大`); expect(Number(rest)).toBeGreaterThan(Number(stamp));
    const cam = over('plus', 'cam'); says(`加起來是 ${cam[0]}，亮點那一塊是 ${cam[1]}`); const signed = over('plus', 'signed'); says(`圖章剩 ${signed[0]}，其他地方是 ${signed[2]}`);
    const all = heatOf(net, second.cells, 'signed').reduce((s, v) => s + v, 0); says(`三塊加起來是 ${two(all)}`); says(`加上偏差 ${two(net.offset)}，正好是分數 3.83`); expect(all + net.offset).toBeCloseTo(look(net, second.cells).score, 10);
  });
  it('a map that looks worse for the network that is right', () => {
    const { net } = taught(POST, 'chance'); expect(look(net, second.cells).score).toBeLessThan(0); const cam = over('chance', 'cam'), morning = over('plus', 'cam'), share = (v: string[]) => Number(v[1]) / v.reduce((s, n) => s + Number(n), 0);
    expect(cam[0]).toBe('0.00'); says(`圖章是 0，亮點是 ${cam[1]}，大部分的顏色都在右上角`); expect(share(cam)).toBeGreaterThan(0.8); expect(share(cam)).toBeGreaterThan(share(morning));
    says(`這個網路的分數只少 ${two(without(POST, net, second, 'mark'))}；剛才那個網路少了 ${two(without(POST, taught(POST, 'plus').net, second, 'mark'))}`); expect(over('chance', 'signed')[0]).toBe('−4.24'); says('往「×」推的 4 分多');
  });
  it('a network that learned nothing has maps too', () => { const { start } = taught(POST, 'plus'); for (const heat of ['slope', 'cam', 'path', 'cover'] as const) expect(heatOf(start, second.cells, heat).some(v => Math.abs(v) > 0.001), heat).toBe(true); });
  it('integrated gradients, from an empty picture', () => {
    const { net } = taught(POST, 'plus'), [stamp, mark] = over('plus', 'path'), all = heatOf(net, second.cells, 'path').reduce((s, v) => s + v, 0), empty = look(net, second.cells.map(() => 0)).score;
    says(`圖章分到 ${stamp}，亮點分到 ${mark}，合計 ${two(all)}`); says(`空白圖的分數是 ${two(empty)}`); expect(Math.abs(empty + all - look(net, second.cells).score)).toBeLessThan(0.03);
  });
});
describe('the exercises', () => {
  const answers = (k: number) => { const e = ml.exercises[k]; if (e.kind !== 'table') throw new Error('table'); return e; };
  it('1: the answers, and the wrong ones, are what the page shows', () => {
    const e = answers(0), q = (over: object) => (inspectQueryValue({ ...e.blanks[0].query, ...over } as InspectQuery) as { value: number }).value.toFixed(2);
    expect(e.mistakes![0].answer).toEqual({ score: '1.97', stamp: q({ of: 'picture-heat', heat: 'cam', place: 'stamp' }), mark: q({ of: 'picture-heat', heat: 'cam', place: 'mark' }) });
    expect(e.mistakes![1].answer).toEqual({ score: q({ picture: 2 }), stamp: q({ picture: 2, of: 'picture-heat', heat: 'signed', place: 'stamp' }), mark: q({ picture: 2, of: 'picture-without', what: 'mark' }) });
    const p = clearOf(POST, 'cross', 6)[3]; expect([p.plus, p.marked]).toEqual([false, true]);
  });
  it('2: start 4, and the column beside it', () => {
    const e = answers(1), at4 = (['plus', 'chance', 'none'] as const).map(m => right(POST, m, 4)); expect(at4.map(r => r[2])).toEqual([5, 174, 175]);
    expect(e.mistakes![1].answer).toEqual({ morning: `${at4[0][1]}`, both: `${at4[1][1]}`, afternoon: `${at4[2][1]}` }); expect(right(POST, 'chance')[2] - right(POST, 'none')[2]).toBe(71); says('少對 71 張；種子 4 卻多對 1 張');
  });
  it('3: the two networks of the other office', () => {
    expect(right(practice, 'cross')).toEqual([1, 100, 197]); expect(right(practice, 'chance')).toEqual([199, 194, 182]); says('對 197 張，換到「＋」上只剩 1 張'); says('分別對 182、194、199 張');
    for (const e of ['plus', 'cross'] as const) for (const p of clearOf(practice, e, practice.shown!).filter(q => q.marked)) {
      const mark = placesOf(practice, p).mark, sum = (m: Marking) => sumOver(heatOf(taught(practice, m).net, p.cells, 'cam'), mark), off = (m: Marking) => without(practice, taught(practice, m).net, p, 'mark');
      expect(two(sum('cross'))).toBe('0.00'); expect(off('cross')).toBeLessThan(-5); expect(sum('chance')).toBeGreaterThan(1); expect(Math.abs(off('chance'))).toBeLessThan(2);
    }
  });
});
