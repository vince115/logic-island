// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { ModelDiagramView, ModelLegend } from '@/components/curriculum/model-diagram';
import { ModelEditor } from '@/components/curriculum/model-editor';
import { ModelDiagramExampleView, modelExerciseNotice, ModelExerciseView } from '@/components/curriculum/model-lesson';
import { sitemap, type SitePage } from '@/lib/model/build';
import { layoutSiteMap } from '@/lib/model/sitemap-layout';
import { describeModel } from '@/lib/model/text';
import type { ModelExercise } from '@/lib/model/types';
import { exercise as useCaseExercise } from './support/model-fixture';

/*
 * MD7: site maps in the structured editor (the reference, built with the controls alone, passes) and on the page. A page
 * is put in its place by one menu, 「上一層」, which never offers the page itself or a page under it.
 */
afterEach(cleanup);
const LIBRARY: SitePage[] = [['首頁', ['找書', '館藏查詢', '新書推薦'], ['活動', '講座'], '開放時間']];
const library = () => sitemap({ pages: LIBRARY });
const exercise = (): ModelExercise => ({
  id: 'sm-x', title: '網站地圖', statement: '畫出網站地圖。', hints: ['從首頁開始。'], explanation: '說明。', kind: 'build',
  terms: [...library().nodes.map(n => ({ name: n.name, kinds: ['page'] })), { name: '館長的辦公桌', kinds: ['page'] }],
  starter: sitemap({ pages: ['首頁'] }, 's-'), solution: library(), fromReference: true, rules: ['ia.depth'],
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
const options = (name: string) => [...select(name).options].map(o => o.textContent);
const NONE = '（沒有上一層）';
/** What the editor last said (its live region), and where the focus is. */
const said = () => document.querySelector('[aria-live="polite"]')!.textContent;
const focus = () => document.activeElement;
function add(page: string, above: string) { pick('新增元素：詞庫中的詞', page); pick('新增元素：上一層', above); click('新增元素'); }
/** The editor, started from the library's whole map. */
const full = (more: Partial<ModelExercise> = {}) => render(<ModelEditor exercise={{ ...exercise(), starter: library(), ...more }}/>);

describe('the editor', () => {
  it('passes the reference, built with the controls alone', () => {
    render(<ModelEditor exercise={exercise()}/>);
    const d = library(), name = (id: string) => d.nodes.find(n => n.id === id)!.name;
    for (const e of d.edges) add(name(e.to), name(e.from));
    click('檢查');
    expect(screen.getByRole('status').textContent).toBe('全部通過：每一條規則與需求都符合。');
    expect(textVersion()).toEqual(describeModel(d));
  });
  it('has one menu for each page and no list of relationships', () => {
    full();
    for (const n of library().nodes) expect(select(`「${n.name}」的上一層`)).toBeTruthy();
    expect(select('「講座」的上一層').selectedOptions[0].textContent).toBe('活動');
    expect(select('「首頁」的上一層').selectedOptions[0].textContent).toBe(NONE);
    expect(screen.queryByRole('button', { name: '新增關係' })).toBeNull();
    expect(screen.queryByRole('button', { name: /刪除關係/ })).toBeNull();
  });
  it('adds a page in its place in one step, says where, and goes to the new page', () => {
    render(<ModelEditor exercise={exercise()}/>);
    expect(options('新增元素：上一層')).toEqual(['首頁', NONE]);
    add('活動', '首頁');
    expect(said()).toBe('已新增頁面「活動」，上一層是「首頁」。');
    expect(focus()).toBe(select('「活動」的上一層'));
    add('講座', '活動');
    // The next page starts from the same place as the last one.
    expect(select('新增元素：上一層').selectedOptions[0].textContent).toBe('活動');
    add('開放時間', NONE);
    expect(said()).toBe('已新增頁面「開放時間」，還沒有上一層。');
    expect(textVersion().slice(1)).toEqual(['第 1 層：「首頁」、「開放時間」。', '第 2 層：「首頁」的下一層有「活動」。', '第 3 層：「活動」的下一層有「講座」。']);
  });
  it('adds the first page of an empty map with nothing above it', () => {
    render(<ModelEditor exercise={{ ...exercise(), starter: sitemap({ pages: [] }) }}/>);
    expect(options('新增元素：上一層')).toEqual([NONE]);
    pick('新增元素：詞庫中的詞', '首頁'); click('新增元素');
    expect(said()).toBe('已新增頁面「首頁」，還沒有上一層。');
  });
  it('moves a page with the pages under it, says so, and keeps the focus on its menu', () => {
    full();
    pick('「找書」的上一層', '活動');
    expect(said()).toBe('「找書」的上一層現在是「活動」，它底下的 2 頁跟著移動。');
    expect(focus()).toBe(select('「找書」的上一層'));
    expect(textVersion().slice(-2)).toEqual(['第 3 層：「活動」的下一層有「講座」、「找書」。', '第 4 層：「找書」的下一層有「館藏查詢」、「新書推薦」。']);
    pick('「講座」的上一層', '首頁');
    expect(said()).toBe('「講座」的上一層現在是「首頁」。');
    pick('「活動」的上一層', NONE);
    expect(said()).toBe('「活動」現在沒有上一層，它底下的 3 頁跟著移動。');
  });
  it('never offers a page itself or a page under it, so a circle or a second page above cannot be drawn', () => {
    full();
    expect(options('「找書」的上一層')).toEqual(['首頁', '活動', '講座', '開放時間', NONE]);
    expect(options('「首頁」的上一層')).toEqual([NONE]);
    pick('「找書」的上一層', '講座');
    // What was above is now below: the choices follow.
    expect(options('「活動」的上一層')).toEqual(['首頁', '開放時間', NONE]);
    click('檢查');
    const results = screen.getByRole('list', { name: '檢查結果' }).textContent!;
    for (const rule of ['上下層不會繞成一圈', '每一頁最多一個上層頁面']) expect(results).toMatch(new RegExp(`通過：[^：]*：${rule}`));
    expect(results).not.toMatch(/未通過：[^：]*：(上下層不會繞成一圈|每一頁最多一個上層頁面)/);
  });
  it('says which pages have no page above them once theirs is deleted, and leaves them on the map', () => {
    full();
    click('刪除元素：找書');
    expect(said()).toBe('已刪除頁面「找書」，原本在它下一層的 2 頁現在沒有上一層：「館藏查詢」、「新書推薦」。');
    expect(select('「館藏查詢」的上一層').selectedOptions[0].textContent).toBe(NONE);
    expect(focus()).toBe(select('「館藏查詢」的上一層'));
    click('刪除元素：講座');
    expect(said()).toBe('已刪除頁面「講座」。');
  });
  it('undoes one step, and resets to the same start every time', () => {
    full();
    const start = textVersion();
    pick('「找書」的上一層', '活動');
    const moved = textVersion();
    click('重設');
    expect(textVersion()).toEqual(start);
    expect(select('「找書」的上一層').selectedOptions[0].textContent).toBe('首頁');
    click('復原上一步');
    expect(textVersion()).toEqual(moved);
    click('重設');
    cleanup();
    // After a reset the first page added gives the same map as on the first visit.
    const first = () => { pick('新增元素：詞庫中的詞', '活動'); click('新增元素'); return textVersion(); };
    render(<ModelEditor exercise={exercise()}/>);
    const fresh = first();
    click('檢查'); click('重設');
    expect(screen.getByRole('status').textContent).toBe('');
    expect(first()).toEqual(fresh);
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

describe('the other notations', () => {
  it('have no 「上一層」 menu and keep their list of relationships', () => {
    render(<ModelEditor exercise={useCaseExercise()}/>);
    expect(screen.queryByRole('combobox', { name: /上一層/ })).toBeNull();
    expect(screen.getByRole('button', { name: '新增關係' })).toBeTruthy();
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
  it('tells how to build the map with the controls the editor has, and the other notations how to join two elements', () => {
    const told = (e: ModelExercise) => { cleanup(); return render(<ModelExerciseView exercise={e}/>).container.querySelector('article')!.textContent!; };
    const map = told(exercise());
    expect(map).toContain('從詞庫選一頁，再選它的「上一層」，新增到網站地圖裡');
    expect(map).toContain('改選別的上一層，這一頁會連同它底下的頁面一起移動');
    expect(map).not.toContain('兩端把元素連起來');
    const useCase = told(useCaseExercise());
    expect(useCase).toContain('從詞庫選一個詞與它要畫成的種類新增元素，再選關係的種類與兩端把元素連起來；不需要拖曳，圖由網站自動排版，下方的文字版隨每次修改更新。詞庫裡有些詞不需要畫進圖裡。');
    expect(useCase).not.toContain('上一層');
  });
});
