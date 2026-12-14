// @vitest-environment jsdom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { AttentionExplorerView, ControlExplorerView, StagesExplorerView } from '@/components/curriculum/assemble-explorer';
import { attend, callsOf, controlledEnds, numbersOf, sizeOf, tally, TRIES, workOf, type AssembleExplorer, type AttentionExplorer, type ControlExplorer, type StagesExplorer } from '@/lib/ml/assemble';
import { generateExplorerProblems, generateQueryValue, type GenerateQuery } from '@/lib/ml/generate';

/* ENG-GEN4 (GE6–GE8, docs/curriculum/GEN2_GENERATIVE_ENGINES.md §7). What a lesson may say of several conditions holds for every one of these starts. */
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const SEEDS = [1, 100, 200, 300, 400], none = () => { throw new Error('no dataset'); };
const value = (q: GenerateQuery) => { const v = generateQueryValue(q, none); if (v.type !== 'number') throw new Error('a number'); return v.value; };
const side = (of: string, by = 1) => ({ of, by });
const stages: StagesExplorer = { type: 'stages', id: 's', title: 't', description: 'd', views: ['flow', 'cost'], settings: [{ id: 'width', label: '寬', unit: 'px', options: [1024, 512] }, { id: 'height', label: '高', unit: 'px', options: [1024, 512] }, { id: 'steps', label: '步數', unit: '步', options: [20, 50] }],
  stages: [{ label: '文字編碼器', does: 'x', out: [{ name: '詞元', size: 77 }, { name: '維度', size: 768 }] }, { label: '去雜訊', does: 'x', out: [{ name: '寬', size: side('width', 8) }, { name: '高', size: side('height', 8) }, { name: '通道', size: 4 }], calls: [{ of: 'steps' }, 2] }], heavy: 1, versus: { label: '直接處理像素', out: [{ name: '寬', size: side('width') }, { name: '高', size: side('height') }, { name: '顏色', size: 3 }] } };
const attention: AttentionExplorer = { type: 'attention', id: 'a', title: 't', description: 'd', views: ['words', 'patches'], words: [{ label: '貓', key: [4, 0, 0] }, { label: '帽子', key: [0, 4, 0] }, { label: '草地', key: [0, 0, 4] }], patches: [{ label: '帽子', query: [0, 2, 0] }, { label: '貓臉', query: [2, 0, 0] }, { label: '草', query: [0, 0, 2] }, { label: '沒有特別的內容', query: [0, 0, 0] }] };
const control: ControlExplorer = { type: 'control', id: 'c', title: 't', description: 'd', views: ['ends', 'weights'], traits: [{ name: '姿勢', values: ['坐', '站', '跑'] }, { name: '風格', values: ['水彩', '素描', '像素'] }], spread: 0.3, conditions: [{ label: '姿勢圖', trait: 0, value: 2 }, { label: '風格', trait: 1, value: 0 }, { label: '文字', trait: 0, value: 0 }], weights: [0, 0.5, 1, 2], start: [1, 1, 0], schedule: 'cosine', levels: 100, steps: 20, seed: 1 };

describe('GE6: stages', () => {
  const at = { width: 1024, height: 1024, steps: 20 };
  it('multiplies the sizes and the calls; a picture is cut into whole patches', () => {
    expect(numbersOf(stages.stages[1].out, at)).toBe(128 * 128 * 4); expect(callsOf(stages.stages[1], at)).toBe(40); expect(workOf(stages.stages[1], at)).toBe(128 * 128 * 4 * 40); expect(callsOf(stages.stages[0], at)).toBe(1);
    expect(numbersOf(stages.versus!.out, at) / numbersOf(stages.stages[1].out, at)).toBe(48);
    expect(sizeOf({ of: 'width', by: 8 }, { width: 1001 })).toBe(126); expect(sizeOf({ of: 's', times: 22050, by: 256 }, { s: 2 })).toBe(173); expect(() => sizeOf({ of: 'no' }, at)).toThrow('no setting');
  });
});

describe('GE7: attention', () => {
  it('is the softmax of query · key ÷ √d', () => {
    const q = [1, 2], keys = [[1, 0], [0, 1], [1, 1]], parts = keys.map(k => Math.exp((q[0] * k[0] + q[1] * k[1]) / Math.SQRT2)), all = parts.reduce((a, b) => a + b);
    attend(q, keys).forEach((s, i) => expect(s).toBeCloseTo(parts[i] / all, 12));
    expect(attend([0, 0], keys)).toEqual([1 / 3, 1 / 3, 1 / 3]);
    // The two that are left keep their ratio.
    const [a, , c] = attend(q, keys), [a2, c2] = attend(q, [keys[0], keys[2]]); expect(a2 / c2).toBeCloseTo(a / c, 12);
  });
});

describe('GE8: several conditions', () => {
  const counts = (weights: number[], seed: number) => tally(control.traits, controlledEnds(control, weights, seed));
  it.each(SEEDS)('from seed %i: a weight works on its own trait only; two that disagree end in between', seed => {
    const [off, half, full, twice] = [0, 0.5, 1, 2].map(w => counts([w, 0, 0], seed));
    expect(off[0][2]).toBeLessThan(half[0][2]); expect(half[0][2]).toBeLessThan(full[0][2]); expect(full[0][2]).toBeGreaterThan(54); expect(twice[0][2]).toBe(TRIES);
    for (const c of [half, full, twice]) expect(c[1]).toEqual(off[1]);
    const both = counts([1, 1, 0], seed); expect(both[0][2]).toBeGreaterThan(54); expect(both[1][0]).toBeGreaterThan(54);
    expect(counts([0, 0, 1], seed)[0][0]).toBeGreaterThan(54);
    // Neither asked for the middle pose.
    expect(counts([1, 0, 1], seed)[0]).toEqual([0, TRIES, 0]);
  });
});

describe('in a lesson', () => {
  const problems = (x: AssembleExplorer) => generateExplorerProblems(x, none).join('; ');
  it('accepts sound explorers and says what is wrong with others', () => {
    expect([problems(stages), problems(attention), problems(control)]).toEqual(['', '', '']);
    expect(problems({ ...stages, heavy: 5 })).toMatch(/unknown heavy stage/); expect(problems({ ...stages, stages: [{ ...stages.stages[0], out: [{ name: 'x', size: { of: 'no' } }] }, stages.stages[1]] })).toMatch(/comes from a setting/); expect(problems({ ...stages, settings: [{ ...stages.settings[0], options: [] }] })).toMatch(/distinct options of width/);
    expect(problems({ ...attention, patches: attention.patches.slice(1) })).toMatch(/as many rows/); expect(problems({ ...attention, words: [{ label: 'x', key: [1] }, ...attention.words] })).toMatch(/one length/);
    expect(problems({ ...control, start: [1, 1] })).toMatch(/starts with one of the weights/); expect(problems({ ...control, conditions: [{ label: 'x', trait: 0, value: 3 }], start: [1] })).toMatch(/a value there is/); expect(problems({ ...control, weights: [0, 1, 3] })).toMatch(/a weight is 0…2/);
  });
  it('answers its queries, and refuses what has no answer', () => {
    const settings = { width: 512, height: 512, steps: 50 };
    expect(value({ of: 'stage', explorer: stages, settings, stage: 1, what: 'work' })).toBe(64 * 64 * 4 * 100); expect(value({ of: 'attention', query: [0, 0], keys: [[1, 1], [2, 2]], word: 1 })).toBe(0.5);
    expect(value({ of: 'control-end', explorer: control, weights: [1, 0, 1], seed: 1, trait: 0, value: 1 })).toBe(TRIES);
    for (const q of [{ of: 'stage', explorer: stages, settings: { ...settings, width: 7 }, stage: 1, what: 'work' }, { of: 'stage', explorer: stages, settings, stage: 9, what: 'work' }, { of: 'attention', query: [0], keys: [[1], [2]], word: 2 }, { of: 'control-end', explorer: control, weights: [1], seed: 1, trait: 0, value: 1 }, { of: 'control-end', explorer: control, weights: [1, 0, 1], seed: 1, trait: 0, value: 3 }] as GenerateQuery[]) expect(() => value(q)).toThrow();
  });
});

describe('the explorers', () => {
  let box: HTMLElement, root: Root;
  beforeEach(() => { box = document.createElement('div'); document.body.append(box); root = createRoot(box); });
  afterEach(() => { act(() => root.unmount()); box.remove(); });
  const show = async (x: React.ReactNode) => { await act(async () => root.render(x)); };
  const press = (name: string) => act(async () => [...box.querySelectorAll('button')].find(b => b.textContent === name)!.click());
  const pick = (label: string, to: string) => act(async () => { const l = [...box.querySelectorAll('label')].find(e => e.textContent === label)!, s = box.querySelector<HTMLSelectElement>(`[id="${l.htmlFor}"]`)!; s.value = [...s.options].find(o => o.text === to)!.value; s.dispatchEvent(new Event('change', { bubbles: true })); });
  const status = () => box.querySelector('[role=status]')!.textContent!, table = () => [...box.querySelectorAll('tbody tr')].map(r => [...r.children].map(c => c.textContent));
  it('stages: the shapes, the calls and the comparison', async () => {
    await show(<StagesExplorerView explorer={stages}/>);
    expect(table()[1]).toEqual(['2. 去雜訊', 'x', '寬 128 × 高 128 × 通道 4', '65,536', '40']); expect(status()).toContain('3,145,728 個，是 48 倍');
    await press('換設定差多少'); expect(table()).toContainEqual(['寬', '512 px', '1,310,720', '0.5 倍']); expect(table()).toContainEqual(['步數', '50 步', '6,553,600', '2.5 倍']);
  });
  it('attention: a word over the picture, a part over the words, and a word taken away', async () => {
    await show(<AttentionExplorerView explorer={attention}/>);
    expect(status()).toContain('第 1 列第 2 塊（貓臉）'); await pick('從提示詞拿掉', '貓'); expect(status()).toContain('帽子'); expect(box.textContent).toContain('提示詞：帽子、草地');
    await press('一塊看哪些詞'); await pick('看哪一塊', '第 2 列第 2 塊：沒有特別的內容'); expect(table()).toEqual([['帽子', '50%'], ['草地', '50%']]); expect(status()).toContain('平均分給每一個'); expect(status()).not.toContain('最注意');
  });
  it('control: the ends and the weights agree with the engine', async () => {
    await show(<ControlExplorerView explorer={control}/>);
    const [pose, style] = tally(control.traits, controlledEnds(control, [1, 1, 0], 1)); expect(table().map(r => r[1])).toEqual([...pose, ...style].map(n => `${n}／60`));
    await pick('文字的權重', '1'); expect(status()).toContain('姿勢「站」60／60');
    await press('比較權重'); expect(table().map(r => r[0])).toEqual(['0', '0.5', '1', '2']); expect(table()[2][1]).toBe('坐 0、站 60、跑 0'); expect(box.textContent).not.toContain('…');
  });
});
