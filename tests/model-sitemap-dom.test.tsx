// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { ModelDiagramView, ModelLegend } from '@/components/curriculum/model-diagram';
import { ModelEditor } from '@/components/curriculum/model-editor';
import { ModelDiagramExampleView, modelExerciseNotice } from '@/components/curriculum/model-lesson';
import { sitemap, type SitePage } from '@/lib/model/build';
import { layoutSiteMap } from '@/lib/model/sitemap-layout';
import { describeModel } from '@/lib/model/text';
import type { ModelExercise } from '@/lib/model/types';
import { exercise as useCaseExercise } from './support/model-fixture';

/* MD7: site maps in the structured editor (the reference, built with the controls alone, passes) and on the page. */
afterEach(cleanup);
const LIBRARY: SitePage[] = [['首頁', ['找書', '館藏查詢', '新書推薦'], ['活動', '講座'], '開放時間']];
const library = () => sitemap({ pages: LIBRARY });
const exercise = (): ModelExercise => ({
  id: 'sm-x', title: '網站地圖', statement: '畫出網站地圖。', hints: ['從首頁開始。'], explanation: '說明。', kind: 'build',
  terms: [...library().nodes.map(n => ({ name: n.name, kinds: ['page'] })), { name: '館長的辦公桌', kinds: ['page'] }],
  starter: sitemap({ pages: ['首頁'] }, 's-'), solution: library(), fromReference: true,
  checks: [{ id: 'near', label: '開放時間在第 2 層以內', check: 'depth', name: '開放時間', max: 2 }],
  mistakes: [{ diagram: sitemap({ pages: [...LIBRARY, '館長的辦公桌'] }), rule: 'distractor:館長的辦公桌', why: '不是頁面' }],
});
const select = (name: string) => screen.getByRole('combobox', { name }) as HTMLSelectElement;
function pick(name: string, text: string) {
  const s = select(name), option = [...s.options].find(o => o.textContent === text);
  if (!option) throw new Error(`${name} has no option ${text}: ${[...s.options].map(o => o.textContent).join(' | ')}`);
  fireEvent.change(s, { target: { value: option.value } });
}
const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const textVersion = () => [...document.querySelectorAll('figcaption li')].map(li => li.textContent);
function join(above: string, under: string) { pick('新增關係：上層頁面', `頁面：${above}`); pick('新增關係：下層頁面', `頁面：${under}`); click('新增關係'); }

describe('the editor', () => {
  it('passes the reference, built with the controls alone', () => {
    render(<ModelEditor exercise={exercise()}/>);
    const d = library(), name = (id: string) => d.nodes.find(n => n.id === id)!.name;
    for (const n of d.nodes.slice(1)) { pick('新增元素：詞庫中的詞', n.name); click('新增元素'); }
    for (const e of d.edges) join(name(e.from), name(e.to));
    click('檢查');
    expect(screen.getByRole('status').textContent).toBe('全部通過：每一條規則與需求都符合。');
    expect(textVersion()).toEqual(describeModel(d));
  });
  it('says what is wrong with a page too deep, on the page and in the list', () => {
    render(<ModelEditor exercise={{ ...exercise(), starter: sitemap({ pages: [['首頁', ['找書', ['新書推薦', '館藏查詢']], ['活動', ['講座', '開放時間']]]] }) }}/>);
    click('檢查');
    expect(document.body.textContent).toContain('「開放時間」在第 4 層，要求在第 2 層以內。');
    expect(document.body.textContent).toContain('「開放時間」在第 4 層：「首頁」 → 「活動」 → 「講座」 → 「開放時間」（本課的規則：最多 3 層）。');
    expect(textVersion().at(-1)).toBe('第 4 層：「新書推薦」的下一層有「館藏查詢」（違反：本課的規則：最上層的頁面算第 1 層，最多 3 層）；「講座」的下一層有「開放時間」（違反：本課的規則：最上層的頁面算第 1 層，最多 3 層）。');
  });
  it('compares this site\'s rules with a tree\'s, and with UML\'s as before', () => {
    render(<ModelEditor exercise={exercise()}/>);
    expect(document.body.textContent).toContain('比樹狀結構本身的規定嚴格，不是所有場合都必須遵守');
    cleanup();
    render(<ModelEditor exercise={useCaseExercise()}/>);
    expect(document.body.textContent).toContain('而加上的限制，比 UML 本身的規定嚴格，不是所有場合都必須遵守');
  });
});

describe('the page', () => {
  it('draws the tree, with its text version and symbols', () => {
    const { container } = render(<><ModelDiagramView diagram={library()} title="圖書館"/><ModelLegend notation="sitemap"/></>);
    const svg = container.querySelector('svg')!, l = layoutSiteMap(library());
    expect(svg.getAttribute('viewBox')).toBe(`0 0 ${l.width} ${l.height}`);
    expect([...svg.querySelectorAll('text')].map(t => t.textContent).sort()).toEqual(library().nodes.map(n => n.name).sort());
    expect(textVersion()).toEqual(describeModel(library()));
    const legend = screen.getByRole('list', { name: '網站地圖符號說明' });
    expect(legend.textContent).toContain('頁面');
    expect(legend.textContent).toContain('由上層頁面指向下層頁面');
    expect(legend.textContent).not.toContain('參與者');
  });
  it('explains a rule an example breaks on purpose, and what the exercises check', () => {
    const { container } = render(<ModelDiagramExampleView example={{ id: 'e', title: '太深', description: '說明。', diagram: sitemap({ pages: [['首頁', ['找書', ['依主題', '文學']]]] }), shows: ['ia.depth'] }}/>);
    expect(container.textContent).toContain('本課的規則：最上層的頁面算第 1 層，最多 3 層：「文學」在第 4 層');
    expect(container.textContent).toContain('「點三次就要找到」也只是經驗法則');
    expect(modelExerciseNotice({ diagrams: [], exercises: [exercise()] })).toContain('上下層關係要看哪一頁在上');
  });
});
