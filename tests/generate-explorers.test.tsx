// @vitest-environment jsdom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DiffusionExplorerView } from '@/components/curriculum/diffusion-explorer';
import { DuelExplorerView } from '@/components/curriculum/duel-explorer';
import { FlowExplorerView, WarpExplorerView } from '@/components/curriculum/flow-explorer';
import { LatentExplorerView } from '@/components/curriculum/latent-explorer';
import { TOY } from '@/components/curriculum/picture-parts';
import { GEN03 } from '@/content/curriculum/content/GEN03';
import { GEN04 } from '@/content/curriculum/content/GEN04';
import { GEN05 } from '@/content/curriculum/content/GEN05';
import { GEN06 } from '@/content/curriculum/content/GEN06';
import { GEN07 } from '@/content/curriculum/content/GEN07';
import { generateExplorerProblems, generateQueryValue, type DiffusionExplorer, type DuelExplorer, type FlowExplorer, type GenerateQuery, type LatentExplorer, type WarpExplorer } from '@/lib/ml/generate';

/* ENG-GEN2: what generate.ts refuses, its queries, and the three explorers in a page. */
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const latent = GEN03.ml!.explorers as LatentExplorer[], duels = GEN04.ml!.explorers as DuelExplorer[], diffusions = GEN05.ml!.explorers as DiffusionExplorer[], data = GEN04.ml!.datasets[0];
const problems = (x: LatentExplorer | DuelExplorer | DiffusionExplorer) => generateExplorerProblems(x, () => data).join('; ');
const value = (q: GenerateQuery) => { const v = generateQueryValue(q, () => data); return v.type === 'number' ? v.value : NaN; };

describe('generate.ts', () => {
  it('accepts the lessons\' explorers and says what is wrong with others', () => {
    for (const x of [...latent, ...duels, ...diffusions]) expect(problems(x), x.id).toBe('');
    const l = latent[0], d = duels[0], s = diffusions[0], plane = diffusions[3];
    expect(problems({ ...l, views: [] })).toMatch(/distinct views/);
    expect(problems({ ...l, pictures: [l.pictures[0], l.pictures[0]] })).toMatch(/distinct pictures/);
    expect(problems({ ...l, pictures: [l.pictures[0], { label: 'x', art: '00/00' }] })).toMatch(/square and of one size/);
    expect(problems({ ...l, walk: [0, 0] })).toMatch(/two of its pictures/);
    expect(problems({ ...l, choices: { ...l.choices, betas: [-1] } })).toMatch(/beta is 0…10/);
    expect(problems({ ...l, choices: { ...l.choices, batch: 99 } })).toMatch(/1…18 pictures/);
    expect(problems({ ...d, value: 'size' })).toMatch(/number column/);
    expect(problems({ ...d, settings: [{ ...d.settings[0], rates: [0, 1] as [number, number] }] })).toMatch(/learning rates/);
    expect(problems({ ...s, steps: [101] })).toMatch(/no more than there are levels/);
    expect(problems({ ...plane, schedules: ['straight'] })).toMatch(/straight schedule has no new noise/);
    expect(problems({ ...s, views: ['counts'] })).toMatch(/points, not on pictures/);
    expect(problems({ ...plane, source: { points: [{ at: [9, 0], kind: 0 }, { at: [0, 0], kind: 0 }], kinds: ['a'] } })).toMatch(/within ±3/);
  });
  it('answers by the formulas, and refuses what has no answer', () => {
    expect(value({ of: 'divergence', mean: [0, 0], spread: [1, 1] })).toBe(0);
    expect(value({ of: 'judge-loss', real: [0.5], made: [0.5] })).toBeCloseTo(2 * Math.log(2), 12);
    expect(value({ of: 'best-guess', values: [-1, 1], x: 0, level: { signal: 0.6, noise: 0.8 } })).toBeCloseTo(0, 12);
    expect(value({ of: 'best-guess', values: [-1, 1], x: 5, level: { signal: 0.6, noise: 0.8 } })).toBeGreaterThan(0.99);
    expect(value({ of: 'between', from: -1, to: 3, share: 0.25 })).toBe(0);
    expect(value({ of: 'visited', steps: 5, levels: 100, stop: 2 })).toBe(60);
    for (const q of [{ of: 'divergence', mean: [0], spread: [0] }, { of: 'make-loss', made: [0] }, { of: 'visited', steps: 5, levels: 100, stop: 6 }, { of: 'level', schedule: { name: 'linear', levels: 10 }, at: 11, what: 'noise' }, { of: 'cleaned', x: 1, level: { signal: 0, noise: 1 }, noise: 0 }, { of: 'between', from: 0, to: 1, share: 2 }] as GenerateQuery[]) expect(() => value(q), q.of).toThrow();
  });
  it('gives the same answer the second time, from what it kept, and another for another seed', () => {
    const q = (seed: number): GenerateQuery => ({ of: 'duel-end', dataset: data.id, value: 'weight', kind: 'size', hidden: [3, 3], batch: 4, rounds: 20, setting: { label: 's', rates: [0.1, 0.1], looks: 1, seed }, what: 'generator' });
    expect(value(q(1))).toBe(value(q(1))); expect(value(q(1))).not.toBe(value(q(2)));
  });
});

describe('the explorers', () => {
  let box: HTMLElement, root: Root;
  beforeEach(() => { box = document.createElement('div'); document.body.append(box); root = createRoot(box); });
  afterEach(() => { act(() => root.unmount()); box.remove(); vi.useRealTimers(); vi.unstubAllGlobals(); });
  const show = async (x: React.ReactNode) => { await act(async () => root.render(x)); };
  const button = (name: string) => [...box.querySelectorAll('button')].find(b => b.textContent === name)!;
  const press = (name: string) => act(async () => button(name).click());
  const pick = (label: string, to: string) => act(async () => { const l = [...box.querySelectorAll('label')].find(e => e.textContent === label)!, s = box.querySelector<HTMLSelectElement>(`[id="${l.htmlFor}"]`)!; s.value = [...s.options].find(o => o.text === to)!.value; s.dispatchEvent(new Event('change', { bubbles: true })); });
  const status = () => [...box.querySelectorAll('[role=status]')].map(e => e.textContent).join(' ');
  const finish = async () => { await press('開始訓練'); for (let i = 0; i < 400 && !button('訓練完了'); i++) await act(async () => { await new Promise(r => setTimeout(r, 5)); }); expect(button('訓練完了').disabled).toBe(true); };
  const quick = { ...latent[1], choices: { ...latent[1].choices, epochs: 30 } };

  it('all say that they are toy models', async () => {
    for (const x of [<LatentExplorerView key="l" explorer={latent[0]}/>, <DuelExplorerView key="d" explorer={duels[0]} dataset={data}/>, <DiffusionExplorerView key="s" explorer={diffusions[0]}/>]) { await show(x); expect(box.textContent).toContain(TOY); }
  });
  it('latent: one training serves every view, and another model starts anew', async () => {
    await show(<LatentExplorerView explorer={{ ...quick, views: ['train', 'space', 'walk', 'draws'] }}/>);
    expect(status()).toContain('看過 0 輪'); await finish(); expect(status()).toContain('看過 30 輪');
    for (const view of ['潛在空間', '插值', '抽新圖']) { await press(view); expect(status(), view).toContain('看過 30 輪'); }
    const before = box.querySelectorAll('ul[aria-label="抽出來的新圖"] li'); expect(before).toHaveLength(6);
    await press('潛在空間'); expect(box.querySelectorAll('table tbody tr')).toHaveLength(18); expect(box.textContent).not.toContain('σ₁');
    await pick('模型', 'VAE，β ＝ 0.1'); expect(status()).toContain('看過 0 輪'); expect(box.textContent).toContain('σ₁');
  });
  it('duel: shows what both made, by kind once they are told', async () => {
    await show(<DuelExplorerView explorer={{ ...duels[2], rounds: 40 }} dataset={data}/>);
    await finish(); expect(status()).toContain('第 40 回合'); expect(box.querySelector('[aria-label="要求哪一群，做出哪一群"]')).not.toBeNull();
    await show(<DuelExplorerView key="plain" explorer={{ ...duels[0], rounds: 40 }} dataset={data}/>); expect(box.querySelector('[aria-label="要求哪一群，做出哪一群"]')).toBeNull();
  });
  it('a paused training stays where it is, and reduced motion draws only at the end', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    await show(<LatentExplorerView explorer={{ ...quick, views: ['train'], choices: { ...quick.choices, epochs: 3000 } }}/>);
    await press('開始訓練'); await act(async () => { await new Promise(r => setTimeout(r, 400)); }); expect(status()).toContain('看過 0 輪');
    await press('暫停'); const at = status(); expect(at).not.toContain('看過 0 輪'); await act(async () => { await new Promise(r => setTimeout(r, 50)); }); expect(status()).toBe(at);
  });
  it('diffusion: every step is the reader\'s, to the end and back', async () => {
    await show(<DiffusionExplorerView explorer={diffusions[2]}/>);
    expect(status()).toContain('第 0 步，在第 100 級'); await press('下一步'); expect(status()).toContain('第 1 步，在第 95 級');
    await press('走到底'); expect(status()).toContain('走完 20 步。最像範例「0」'); expect(button('下一步').disabled).toBe(true);
    await press('回到純雜訊'); expect(status()).toContain('第 0 步'); await pick('一共走幾步', '5 步'); await press('走到底'); expect(status()).toContain('走完 5 步');
  });
  it('diffusion: counts are in order and the noise levels have their table', async () => {
    await show(<DiffusionExplorerView explorer={diffusions[3]}/>);
    await press('要走幾步'); expect([...box.querySelectorAll('tbody th')].map(h => h.textContent)).toEqual(['1 步', '2 步', '3 步', '5 步', '10 步', '20 步', '50 步']);
    await press('雜訊排程'); expect(box.querySelector('[aria-label="每一級的訊號與雜訊量"]')!.textContent).toContain('0.272');
  });
  it('seeds (GEN07): the same seed ends on the same island without new noise, and the query counts what the table shows', async () => {
    const x = GEN07.ml!.explorers.find(e => e.id === 'gen07-x-seed') as DiffusionExplorer;
    await show(<DiffusionExplorerView explorer={x}/>);
    expect(box.textContent).toContain(TOY);
    const rows = [...box.querySelectorAll('tbody tr')].map(r => [...r.children].map(c => c.textContent));
    expect(rows).toContainEqual(['20 步', '60／60', '25／60']);
    const before = box.textContent;
    await pick('雜訊排程', '餘弦'); expect(box.textContent).not.toBe(before);
    await act(async () => button('恢復預設設定').click()); expect(box.textContent).toBe(before);
  });
  it('warp and flow (GEN06): each view says what it computes', async () => {
    const [warp, lines, ways] = GEN06.ml!.explorers as [WarpExplorer, FlowExplorer, FlowExplorer];
    await show(<WarpExplorerView explorer={warp}/>);
    expect(box.textContent).toContain(TOY); expect(status()).toContain('0.391');
    await show(<FlowExplorerView key="lines" explorer={lines}/>);
    expect(status()).toContain('相交 16 次'); await pick('雜訊和終點怎麼配對', '用第一個流重新配對'); expect(status()).toContain('相交 1 次');
    await show(<FlowExplorerView key="ways" explorer={ways}/>);
    expect(status()).toContain('1.673'); await press('要走幾步');
    const first = () => box.querySelector('tbody tr')!.textContent;
    expect(first()).toBe('1 步0.880.1850.880.88');
    // Another seed answers at once with empty cells, never with the old seed's numbers, and then fills them.
    const added: string[] = [], note = (all: MutationRecord[]) => { for (const r of all) for (const n of r.addedNodes) added.push(n.textContent!); }, watch = new MutationObserver(note); watch.observe(box, { subtree: true, childList: true });
    const seed = box.querySelector<HTMLInputElement>('input[inputmode=numeric]')!;
    await act(async () => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(seed, '2'); seed.dispatchEvent(new Event('input', { bubbles: true })); });
    note(watch.takeRecords()); watch.disconnect(); expect(added.filter(t => t.includes('…'))).toHaveLength(28);
    expect(first()).toMatch(/^1 步0\.\d/); expect(first()).not.toBe('1 步0.880.1850.880.88'); expect(box.querySelector('tbody')!.textContent).not.toContain('…');
  });
});
