// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CaseExplorer } from '@/components/curriculum/case-explorer';
import { CaseExerciseView, CaseScenarioView } from '@/components/curriculum/case-lesson';
import { Gantt } from '@/components/curriculum/gantt';
import { scheduleRules, analyzeSchedule } from '@/lib/case/schedule';
import { explorerRuns } from '@/lib/case/supply';
import type { CaseExercise } from '@/lib/case/types';
import { supply } from './support/case-fixture';
import { schedule, velocity } from './support/schedule-fixture';

/*
 * CA6 in the DOM (docs/curriculum/SA0_MODEL_DIAGRAM_CAPABILITY.md §28): a schedule or a velocity always shows what a
 * learner works from; what is computed (the tables, the Gantt chart, the explorer) only on a worked example, so an
 * exercise's scenario never shows its answers. The explorer is a stand-in in the scenario view and rendered directly.
 */
vi.mock('next/dynamic', async () => {
  const { createElement } = await import('react');
  return { default: () => (props: { title?: string; exercise?: { id: string } }) => createElement('div', { 'data-lazy': props.exercise?.id ?? props.title ?? '' }) };
});
afterEach(cleanup);

const captions = () => [...document.querySelectorAll('caption')].map(c => c.textContent);
const rowCells = (table: HTMLElement) => within(table).getAllByRole('row').slice(1).map(r => [...r.querySelectorAll('th, td')].map(c => c.textContent));
const live = () => document.querySelector('[aria-live="polite"]')!.textContent;

describe('a schedule on the page', () => {
  it('an exercise\'s scenario: the tasks, the changes and the rules, and nothing computed', () => {
    const { container } = render(<CaseScenarioView scenario={schedule()} hidden={new Map()}/>);
    expect(captions()).toEqual(['工作清單（單位：天）']);
    expect(rowCells(screen.getByRole('table'))).toEqual([['A', '訪談需求', '3', '（沒有）'], ['B', '設計畫面', '4', 'A'], ['C', '建資料庫', '2', 'A'], ['D', '寫程式', '5', 'B、C'], ['E', '準備資料', '3', 'A'], ['F', '測試', '2', 'D、E']]);
    expect(within(screen.getByRole('list', { name: '社團網站的時程的其他情況' })).getAllByRole('listitem').map(li => li.textContent)).toEqual(['情況「C 多 2 天」：「C 建資料庫」由 2 天改成 4 天。', '情況「C 多 3 天」：「C 建資料庫」由 2 天改成 5 天。', '情況「D 少 2 天」：「D 寫程式」由 5 天改成 3 天。']);
    expect([...container.querySelectorAll('details li')].map(li => li.textContent)).toEqual(scheduleRules());
    expect(screen.getByText('算出的時程沒有列出：練習要你依上面的規則自己算。')).toBeTruthy();
    expect([container.querySelector('[data-lazy]'), container.querySelector('svg')]).toEqual([null, null]);
    expect(container.textContent).not.toMatch(/A → B/);
  });
  it('a worked example: the computed tables, the chart with its key, and the explorer', () => {
    const { container } = render(<CaseScenarioView scenario={schedule(true)} hidden={new Map()}/>);
    expect(captions()).toEqual(['各工作的時程（算出，單位：天）', '總工期與要徑（算出，單位：天）']);
    expect(rowCells(screen.getByRole('table', { name: '總工期與要徑（算出，單位：天）' }))[0]).toEqual(['原計畫', '14', '0', '1', 'A → B → D → F']);
    expect(screen.getByRole('img', { name: '社團網站的時程的甘特圖（文字版是旁邊的表格）' })).toBeTruthy();
    expect(screen.getByText(/^實心的長條與 ★ 是要徑上的工作/)).toBeTruthy();
    expect(container.querySelector('[data-lazy="社團網站的時程"]')).not.toBeNull();
    expect(container.textContent).not.toMatch(/沒有列出/);
  });
  it('an exercise on a schedule says its numbers are worked out from the rules', () => {
    const exercise: CaseExercise = { id: 'x-total', title: '總工期', statement: '算出總工期。', hints: ['由前往後算。'], explanation: '14 天。', scenario: 'plan', mistakes: [{ answer: { value: '19' }, rule: 'value.wrong', why: '全部相加' }],
      kind: 'number', blank: { id: 'total', label: '總工期', query: { query: 'cell', table: 'schedule:summary', column: '總工期', row: 1 } } };
    render(<CaseExerciseView exercise={exercise} content={{ scenarios: [schedule()], exercises: [exercise] }}/>);
    expect(screen.getByText(/自己算，頁面沒有列出/).textContent).toBe('這題的數字要依「社團網站的時程」下方的規則自己算，頁面沒有列出。');
  });
});

describe('a velocity on the page', () => {
  it('shows the sprints, the ones counted and the points left; the result only on a worked example', () => {
    const { unmount } = render(<CaseScenarioView scenario={velocity()} hidden={new Map()}/>);
    expect(captions()).toEqual(['每個 Sprint 完成的點數（★ 是計算速度時採計的）']);
    expect(rowCells(screen.getByRole('table'))).toEqual([['Sprint 1', '18'], ['★ Sprint 2', '24'], ['★ Sprint 3', '21'], ['★ Sprint 4', '27']]);
    expect(screen.getByText('還沒完成的故事共 100 點。')).toBeTruthy();
    expect(screen.getByText('算出的速度沒有列出：練習要你依上面的規則自己算。')).toBeTruthy();
    unmount();
    render(<CaseScenarioView scenario={velocity(true)} hidden={new Map()}/>);
    expect(rowCells(screen.getByRole('table', { name: '速度與還要幾個 Sprint（算出）' }))).toEqual([['3', '72', '24.0', '100', '5', '4', '5']]);
  });
});

describe('the Gantt chart', () => {
  it('draws each task from its earliest start, solid with ★ when critical, hatched with its float dashed when not', () => {
    const { container } = render(<Gantt run={analyzeSchedule(schedule().schedule!.tasks)} title="t" id="g"/>);
    const rows = [...container.querySelectorAll('svg > g')].filter(g => g.querySelector('rect'));
    expect(rows.map(g => g.querySelector('text')!.textContent)).toEqual(['★ A 訪談需求', '★ B 設計畫面', 'C 建資料庫', '★ D 寫程式', 'E 準備資料', '★ F 測試']);
    expect(rows.map(g => [!!g.querySelector('rect')!.getAttribute('style'), !!g.querySelector('line[stroke-dasharray]')])).toEqual([[false, false], [false, false], [true, true], [false, false], [true, true], [false, false]]);
    const day = 36, left = Number(rows[0].querySelector('rect')!.getAttribute('x')), num = (g: Element, sel: string, a: string) => Number(g.querySelector(sel)!.getAttribute(a));
    expect(rows.map(g => [(num(g, 'rect', 'x') - left) / day, num(g, 'rect', 'width') / day])).toEqual([[0, 3], [3, 4], [3, 2], [7, 5], [3, 3], [12, 2]]);
    // E's float: from day 6 to day 12.
    expect([num(rows[4], 'line[stroke-dasharray]', 'x1'), num(rows[4], 'line[stroke-dasharray]', 'x2')].map(x => (x - left) / day)).toEqual([6, 12]);
    // Every label fits before the axis, and nothing is drawn past the picture.
    const width = Number(container.querySelector('svg')!.getAttribute('width'));
    for (const t of container.querySelectorAll('text')) expect(Number(t.getAttribute('x'))).toBeLessThan(width - 30);
  });
});

describe('the explorer', () => {
  const show = () => render(<CaseExplorer title="社團網站的時程" data={{ tasks: schedule().schedule!.tasks }}/>);
  const days = (name: string) => screen.getByRole('spinbutton', { name });
  it('starts as the plan, with one named field a task', () => {
    show();
    expect(screen.getByRole('heading', { name: '時程探索器：社團網站的時程' })).toBeTruthy();
    expect(screen.getAllByRole('spinbutton').map(f => [f.getAttribute('aria-label'), (f as HTMLInputElement).value])).toEqual([['A 訪談需求的天數', '3'], ['B 設計畫面的天數', '4'], ['C 建資料庫的天數', '2'], ['D 寫程式的天數', '5'], ['E 準備資料的天數', '3'], ['F 測試的天數', '2']]);
    expect(live()).toBe('總工期 14 天（和原計畫一樣）；要徑：A → B → D → F。');
    expect(screen.getByRole('img', { name: '社團網站的時程：改變天數之後的甘特圖（文字版是旁邊的表格）' })).toBeTruthy();
  });
  it('a change moves the total, the critical path and the floats; 恢復原計畫 brings the plan back', () => {
    show();
    fireEvent.change(days('C 建資料庫的天數'), { target: { value: '4' } });
    expect(live()).toBe('總工期 14 天（和原計畫一樣）；要徑：A → B → D → F；A → C → D → F。');
    fireEvent.change(days('C 建資料庫的天數'), { target: { value: '5' } });
    expect(live()).toBe('總工期 15 天（比原計畫多 1 天）；要徑：A → C → D → F。');
    expect(rowCells(screen.getByRole('table')).map(r => [r[0], r[4]])).toEqual([['★ A 訪談需求', '0'], ['B 設計畫面', '1'], ['★ C 建資料庫', '0'], ['★ D 寫程式', '0'], ['E 準備資料', '7'], ['★ F 測試', '0']]);
    fireEvent.change(days('D 寫程式的天數'), { target: { value: '1' } });
    expect(live()).toBe('總工期 11 天（比原計畫少 3 天）；要徑：A → C → D → F。');
    fireEvent.click(screen.getByRole('button', { name: '恢復原計畫' }));
    expect(live()).toBe('總工期 14 天（和原計畫一樣）；要徑：A → B → D → F。');
    expect((days('C 建資料庫的天數') as HTMLInputElement).value).toBe('2');
  });
  it('a field that is not whole days of 1–90 keeps the plan\'s days, and says so', () => {
    show();
    for (const value of ['', '0', '91', '-3']) {
      fireEvent.change(days('C 建資料庫的天數'), { target: { value } });
      expect(live(), value).toBe('總工期 14 天（和原計畫一樣）；要徑：A → B → D → F。「C」的天數要是 1 到 90 的整數，先用原計畫的 2 天計算。');
      expect(days('C 建資料庫的天數').getAttribute('aria-invalid')).toBe('true');
    }
    fireEvent.change(days('C 建資料庫的天數'), { target: { value: '90' } });
    expect(live()).toMatch(/^總工期 100 天/);
    expect(days('C 建資料庫的天數').getAttribute('aria-invalid')).toBeNull();
  });
  it('the same loader shows a supply chain\'s explorer', () => {
    render(<CaseExplorer title="兩層的飲料杯供應鏈" data={explorerRuns(supply().supply!)}/>);
    expect(screen.getByRole('heading', { name: '逐週探索器：兩層的飲料杯供應鏈' })).toBeTruthy();
  });
});
