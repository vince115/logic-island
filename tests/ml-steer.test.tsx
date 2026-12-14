// @vitest-environment jsdom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { EditExplorerView, GuideExplorerView } from '@/components/curriculum/steer-explorer';
import { TOY } from '@/components/curriculum/picture-parts';
import { GEN05 } from '@/content/curriculum/content/GEN05';
import { editSummary, edited, endsSummary, generateExplorerProblems, generateQueryValue, guidedEnds, madeOf, RUNS, sourceOf, turned, type DiffusionExplorer, type EditExplorer, type GenerateQuery, type GuideExplorer } from '@/lib/ml/generate';

/* ENG-GEN4 (docs/curriculum/GEN2_GENERATIVE_ENGINES.md §7): asking for a kind, and editing a picture. What a lesson may say holds for every one of these starts. */
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const SEEDS = [1, 100, 200, 300, 400], none = () => { throw new Error('no dataset'); };
const around = (cx: number, cy: number, kind: number) => [[0, 0], [0.3, 0.1], [-0.2, 0.25], [0.1, -0.3], [-0.3, -0.15]].map(([a, b]) => ({ kind, at: [cx + a, cy + b] as [number, number] }));
const guide: GuideExplorer = { type: 'guide', id: 'g', title: 't', description: 'd', views: ['mix', 'ends', 'scales'], source: { points: [...around(0.6, 0.36, 0), ...around(-0.6, 0.36, 1), ...around(0, -0.6, 2)], kinds: ['甲群', '乙群', '丙群'] }, spread: 0.4, schedule: 'cosine', levels: 100, steps: 20, scales: [2, 0, 1, 5], avoid: [1, 2], seed: 1 };
const pictures = (GEN05.ml!.explorers.find(x => x.type === 'diffusion' && 'pictures' in x.source) as DiffusionExplorer).source as EditExplorer['source'];
const rows = (f: (r: number, c: number) => boolean) => Array.from({ length: 8 }, (_, r) => Array.from({ length: 8 }, (_, c) => f(r, c) ? '1' : '0').join('')).join('/');
const lower = { label: '下半部', art: rows(r => r > 3) }, outside = { label: '外圍', art: rows((r, c) => r < 2 || r > 5 || c < 2 || c > 5) };
const edit: EditExplorer = { type: 'edit', id: 'e', title: 't', description: 'd', views: ['strength', 'mask'], source: pictures, spread: 0.1, schedule: 'linear', levels: 100, steps: 20, strengths: [50, 20, 80, 100], masks: [lower, outside], seed: 1 };
const value = (q: GenerateQuery) => { const v = generateQueryValue(q, none); if (v.type !== 'number') throw new Error('a number'); return v.value; };

describe('guidance', () => {
  const s = sourceOf(guide), at = (scale: number, seed: number, against?: number) => endsSummary(s, guidedEnds(guide, { kind: 0, scale, against }, seed), 0);
  it.each(SEEDS)('from seed %i: more scale, more of the kind asked for, less variety, and farther from the examples past 2', seed => {
    const [off, one, two, five] = [0, 1, 2, 5].map(scale => at(scale, seed));
    expect(off.right).toBeLessThan(25); expect(one.right).toBeGreaterThan(45); expect(one.right).toBeLessThan(RUNS); expect(two.right).toBe(RUNS);
    expect(one.spread).toBeLessThan(off.spread); expect(two.spread).toBeLessThan(one.spread); expect(five.spread).toBeLessThan(two.spread);
    expect(five.miss).toBeGreaterThan(1.5 * two.miss);
    // Away from another kind it is pushed off, not only kept clear of it.
    expect(at(3, seed, 1).miss).toBeGreaterThan(4 * at(3, seed).miss);
  });
  it('a scale of 0 is no condition at all, whatever is asked for', () => expect(guidedEnds(guide, { kind: 0, scale: 0 }, 1, 5).flat().map(v => v.toFixed(9))).toEqual(guidedEnds(guide, { kind: 2, scale: 0 }, 1, 5).flat().map(v => v.toFixed(9))));
});

describe('editing', () => {
  it.each(SEEDS)('from seed %i: the higher the start, the less is left; half a picture is enough, the middle is not', seed => {
    for (const picture of pictures.pictures.keys()) {
      const left = [20, 50, 80].map(level => editSummary(edit, picture, { level }, seed));
      expect(left[0].counts[picture]).toBe(RUNS); expect(left[1].counts[picture]).toBeLessThan(RUNS); expect(left[2].counts[picture]).toBeLessThan(left[1].counts[picture]);
      expect(left[0].turned).toBeLessThan(left[1].turned); expect(left[1].turned).toBeLessThan(left[2].turned);
      expect(editSummary(edit, picture, { made: madeOf(lower) }, seed).counts[picture]).toBeGreaterThan(50);
      expect(editSummary(edit, picture, { made: madeOf(outside) }, seed).counts[picture]).toBeLessThan(45);
    }
  });
  it('what is given stays as it was', () => {
    const made = madeOf(lower), end = edited(edit, 2, { made }, 3).at(-1)!.values, before = sourceOf(edit).examples[2].values;
    for (const [i, v] of before.entries()) if (!made[i]) expect(end[i]).toBeCloseTo(v, 12);
    expect(turned([1, -1, 1], [1, 1, -1])).toBe(2);
  });
});

describe('in a lesson', () => {
  const problems = (x: GuideExplorer | EditExplorer) => generateExplorerProblems(x, none).join('; ');
  it('accepts sound explorers and says what is wrong with others', () => {
    expect([problems(guide), problems(edit)]).toEqual(['', '']);
    expect(problems({ ...guide, scales: [] })).toMatch(/distinct scales/); expect(problems({ ...guide, scales: [-1] })).toMatch(/a scale is/); expect(problems({ ...guide, avoid: [3] })).toMatch(/unknown kind/); expect(problems({ ...guide, steps: 101 })).toMatch(/no more than there are levels/);
    expect(problems({ ...edit, strengths: [10] })).toMatch(/no lower than the number of steps/); expect(problems({ ...edit, masks: [{ label: 'x', art: '01/10' }] })).toMatch(/as large as the pictures/);
    expect(problems({ ...edit, masks: [{ label: 'x', art: lower.art.replaceAll('1', '0') }] })).toMatch(/some of both/);
  });
  it('answers its queries, and refuses what has no answer', () => {
    expect(value({ of: 'guided', from: 1, to: 2, scale: 3 })).toBe(4);
    expect(value({ of: 'guided-end', explorer: guide, steer: { kind: 0, scale: 2 }, what: 'right' })).toBe(60);
    expect(value({ of: 'edited-end', explorer: edit, picture: 1, edit: 20, seed: 1, what: { like: 1 } })).toBe(60); expect(value({ of: 'edited-end', explorer: edit, picture: 1, edit: lower, seed: 1, what: { like: 1 } })).toBe(60);
    for (const q of [{ of: 'guided-end', explorer: guide, steer: { kind: 3, scale: 2 }, what: 'right' }, { of: 'guided-end', explorer: guide, steer: { kind: 0, against: 0, scale: 2 }, what: 'right' }, { of: 'edited-end', explorer: edit, picture: 9, edit: 20, seed: 1, what: 'turned' }, { of: 'edited-end', explorer: edit, picture: 0, edit: 101, seed: 1, what: 'turned' }] as GenerateQuery[]) expect(() => value(q)).toThrow();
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
  it('guide: the mix, the ends and the scales agree with the engine', async () => {
    await show(<GuideExplorerView explorer={guide}/>);
    expect(box.textContent).toContain(TOY); expect(status()).toContain('越過 B'); expect([...box.querySelectorAll('svg g > text')].map(t => t.textContent).filter(t => /^[AB用]$/.test(t!))).toEqual(['A', 'B', '用']); await pick('引導強度', '1'); expect(status()).toContain('正好是 B'); expect(table()[1][1]).toBe(table()[2][1]);
    await press('走到哪裡'); await pick('引導強度', '2'); expect(status()).toContain('60／60');
    await press('比較強度'); expect(table().map(r => r[0])).toEqual(['0', '1', '2', '5']); expect(table()[2][1]).toBe('60／60'); expect(box.textContent).not.toContain('…');
    // Asking for the kind that was to be avoided takes the avoiding back.
    await pick('負面提示', '避開乙群'); await pick('想要哪一群', '乙群'); expect(table()[2][1]).toBe('60／60'); expect(box.querySelector('select')!.value).toBe('1');
  });
  it('edit: the strength and the mask say what became of the picture', async () => {
    await show(<EditExplorerView explorer={edit}/>);
    expect(table()[0]).toEqual(['第 20 級', '60／60', '0']); await pick('從第幾級開始', '第 20 級'); expect(status()).toContain('0 盞燈');
    await press('遮罩修補'); expect(status()).toContain('保留 32 盞燈，重新生成 32 盞'); expect(table()[0]).toEqual(['0', '60／60']);
    await pick('重新生成哪裡', '外圍'); expect(status()).toContain('保留 16 盞燈'); expect(table().reduce((sum, r) => sum + parseInt(r[1]!), 0)).toBe(RUNS);
  });
});
