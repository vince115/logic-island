// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CaseExerciseView, CaseScenarioView } from '@/components/curriculum/case-lesson';
import { SupplyExplorer } from '@/components/curriculum/supply-explorer';
import { ExplorerFailed, ExplorerLoading } from '@/components/curriculum/case-lazy';
import { explorerKey, explorerRuns, supplyRules, weekLabel } from '@/lib/case/supply';
import type { CaseExercise, CaseScenario } from '@/lib/case/types';
import { supply } from './support/case-fixture';

/*
 * MIS-4a CA10 in the DOM (docs/curriculum/MIS0_CASE_ANALYSIS_CAPABILITY.md §5.4, §7): a supply scenario always shows its
 * inputs (the tiers, the end demand) and the five rules; the run (the virtual tables) and the explorer appear only on a
 * worked example, so an exercise's scenario never shows what the exercise asks. The explorer is loaded lazily on the
 * page (case-lazy.tsx); here the lazy part is a stand-in in the scenario view and the explorer is rendered directly:
 * two native controls, the shared Stepper, an aria-live line per week and the whole run as a table. Its loading and
 * failure lines are its own (never the exercise board's), and say the tables above already have the run.
 */
vi.mock('next/dynamic', async () => {
  const { createElement } = await import('react');
  return { default: () => (props: { title?: string; exercise?: { id: string } }) => createElement('div', { 'data-lazy': props.exercise?.id ?? props.title ?? '' }) };
});
afterEach(cleanup);

const worked = (share = false): CaseScenario => ({ ...supply(share), supply: { ...supply(share).supply!, worked: true } });
const captions = () => [...document.querySelectorAll('caption')].map(c => c.textContent);
const rowCells = (table: HTMLElement) => within(table).getAllByRole('row').slice(1).map(r => [...r.querySelectorAll('th, td')].map(c => c.textContent));
const live = () => document.querySelector('[aria-live="polite"]')!.textContent;

describe('a supply scenario on the page', () => {
  it('shows the tiers, the end demand and the five rules; an exercise\'s scenario hides the run and has no explorer', () => {
    const { container } = render(<CaseScenarioView scenario={supply()} hidden={new Map()}/>);
    expect(captions()).toEqual(['供應鏈的各層（由下游到上游）', '終端顧客每週的需求']);
    expect(rowCells(screen.getByRole('table', { name: '供應鏈的各層（由下游到上游）' }))).toEqual([['1. 零售商', '1', '20'], ['2. 批發商', '1', '30']]);
    expect(rowCells(screen.getByRole('table', { name: '終端顧客每週的需求' })).map(r => r[1])).toEqual(['10', '10', '14', '10', '10', '10']);
    expect(screen.getByText(/^資訊分享：/).textContent).toBe('資訊分享：沒有（每一層只看得到下游的訂單）。');
    const rules = within(screen.getByRole('list', { name: '兩層的飲料杯供應鏈的訂貨規則' })).getAllByRole('listitem').map(li => li.textContent);
    expect(rules).toEqual(supplyRules(supply().supply!));
    expect(rules).toHaveLength(5);
    expect(screen.getByText('本課固定的訂貨規則（教學用的簡化，不是真實企業的做法）：')).toBeTruthy();
    expect(screen.getByText('這個情境的逐週結果沒有列出：練習要你依上面的規則自己推算。')).toBeTruthy();
    expect(container.querySelector('[data-lazy]')).toBeNull();
    expect(container.textContent).not.toMatch(/模擬算出/);
  });
  it('a worked example also shows the run of every tier and the summary, then the explorer', () => {
    const { container } = render(<CaseScenarioView scenario={worked(true)} hidden={new Map()}/>);
    expect(captions()).toEqual(['供應鏈的各層（由下游到上游）', '終端顧客每週的需求', '零售商的逐週紀錄（模擬算出）', '批發商的逐週紀錄（模擬算出）', '各層訂單的波動（模擬算出）']);
    expect(screen.getByText(/^資訊分享：/).textContent).toBe('資訊分享：有（各層都看得到終端的銷售資料）。');
    expect(rowCells(screen.getByRole('table', { name: '各層訂單的波動（模擬算出）' }))).toEqual([['零售商', '2', '22', '20', '5.00'], ['批發商', '0', '30', '30', '7.50']]);
    expect(container.textContent).not.toMatch(/逐週結果沒有列出/);
    expect(container.querySelector('[data-lazy="兩層的飲料杯供應鏈"]')).not.toBeNull();
  });
  it('an exercise on a supply chain says its numbers come from the run, which the page does not list', () => {
    const exercise = {
      id: 'x-amp', title: '批發商的放大倍數', statement: '算出批發商的放大倍數。', hints: ['先算訂單的全距。'], explanation: '46 ÷ 4 ＝ 11.50。', scenario: 'supply',
      mistakes: [{ answer: { value: '5' }, rule: 'value.wrong', why: '算成零售商的' }], kind: 'number',
      blank: { id: 'amp', label: '放大倍數', query: { query: 'cell', table: 'supply:summary', column: '放大倍數', where: [{ column: '層', op: '==', value: '批發商' }] } },
    } as CaseExercise;
    render(<CaseExerciseView exercise={exercise} content={{ scenarios: [supply()], exercises: [exercise] }}/>);
    expect(screen.getByText(/供應鏈模擬/).textContent).toBe('這題的數字來自「兩層的飲料杯供應鏈」的供應鏈模擬：頁面沒有列出模擬的結果，依情境下方的訂貨規則逐週推算。');
  });
});

describe('the explorer', () => {
  it('has named native controls, the Stepper, a status line and the run as a table', () => {
    render(<SupplyExplorer data={explorerRuns(worked().supply!)} title="兩層的飲料杯供應鏈"/>);
    expect(screen.getByRole('heading', { name: '逐週探索器：兩層的飲料杯供應鏈' })).toBeTruthy();
    const share = screen.getByRole('group', { name: '資訊分享' });
    expect(within(share).getAllByRole('radio').map(r => [r.closest('label')!.textContent, (r as HTMLInputElement).checked]))
      .toEqual([['不分享（每一層只看下游的訂單）', true], ['分享（每一層都看終端需求）', false]]);
    const forecast = screen.getByRole('combobox', { name: '預測方式' }) as HTMLSelectElement;
    expect([forecast.value, [...forecast.options].map(o => o.textContent)]).toEqual(['last', ['本週的值', '最近 2 週的平均', '最近 3 週的平均', '最近 4 週的平均']]);
    expect(screen.getByRole('group', { name: '週控制（方向鍵也可以切換）' })).toBeTruthy();
    expect(screen.getByText('第 1 週／共 6 週')).toBeTruthy();
    expect(live()).toBe('第 1 週（預測：本週收到的需求）：終端需求 10。零售商收到 10、到貨 10、訂 10、庫存 20；批發商收到 10、到貨 10、訂 10、庫存 30。');
    const table = screen.getByRole('table', { name: '這組設定的逐週結果（目前在第 1 週，以 ▶ 標出）' });
    // UX-3: every column holds its whole text, at most four characters here, the mark of the current week included.
    expect([...table.querySelectorAll<HTMLElement>('thead th')].map(th => th.style.minWidth)).toEqual(Array(table.querySelectorAll('thead th').length).fill('calc(var(--text-base) * 4)'));
    expect(rowCells(table)).toEqual([['▶ 第 1 週', '10', '10', '20', '10', '30'], ['第 2 週', '10', '10', '20', '10', '30'], ['第 3 週', '14', '22', '16', '46', '18'],
      ['第 4 週', '10', '2', '28', '0', '62'], ['第 5 週', '10', '10', '20', '26', '52'], ['第 6 週', '10', '10', '20', '10', '68']]);
    expect(within(table).getAllByRole('row')[1].getAttribute('aria-current')).toBe('step');
    expect(screen.getByText(/^這組設定下/).textContent).toBe('這組設定下，終端需求的全距是 4；零售商的訂單全距 20（放大 5.00 倍）、批發商的訂單全距 46（放大 11.50 倍）。');
  });
  it('steps through the weeks: the line names the week, a cut order and every tier', () => {
    render(<SupplyExplorer data={explorerRuns(worked().supply!)} title="兩層的飲料杯供應鏈"/>);
    const next = screen.getByRole('button', { name: '下一步' });
    fireEvent.click(next); fireEvent.click(next); fireEvent.click(next);
    expect(screen.getByText('第 4 週／共 6 週')).toBeTruthy();
    expect(live()).toBe('第 4 週（預測：本週收到的需求）：終端需求 10。零售商收到 10、到貨 22、訂 2、庫存 28；批發商收到 2、到貨 46、訂 0（算出的訂單小於 0，訂 0）、庫存 62。');
    expect(within(screen.getByRole('table', { name: /目前在第 4 週/ })).getAllByRole('row')[4].getAttribute('aria-current')).toBe('step');
    fireEvent.keyDown(next, { key: 'End' });
    expect(screen.getByText('第 6 週／共 6 週')).toBeTruthy();
    fireEvent.keyDown(screen.getByRole('button', { name: '上一步' }), { key: 'Home' });
    expect(screen.getByText('第 1 週／共 6 週')).toBeTruthy();
  });
  it('sharing and the forecast change the run, the line and the table at once', () => {
    render(<SupplyExplorer data={explorerRuns(worked().supply!)} title="兩層的飲料杯供應鏈"/>);
    fireEvent.click(screen.getByRole('radio', { name: '分享（每一層都看終端需求）' }));
    fireEvent.click(screen.getByRole('button', { name: '下一步' })); fireEvent.click(screen.getByRole('button', { name: '下一步' }));
    expect(live()).toBe('第 3 週（預測：本週終端需求）：終端需求 14。零售商收到 14、到貨 10、訂 22、庫存 16；批發商收到 22、到貨 10、訂 30、庫存 18。');
    expect(screen.getByText(/^這組設定下/).textContent).toBe('這組設定下，終端需求的全距是 4；零售商的訂單全距 20（放大 5.00 倍）、批發商的訂單全距 30（放大 7.50 倍）。');
    fireEvent.change(screen.getByRole('combobox', { name: '預測方式' }), { target: { value: '2' } });
    expect(live()).toMatch(/^第 3 週（預測：最近 2 週終端需求的平均）：終端需求 14。/);
    // Average of 2 with sharing: F = 10, 10, 12 → the retailer's week 3 is 14 + 2 × 2 = 18.
    expect(live()).toContain('零售商收到 14、到貨 10、訂 18');
  });
});

describe('the explorer\'s data, run on the server', () => {
  it('has every forecast choice with and without sharing, each the engine\'s run, and the scenario\'s own setting first', () => {
    const data = explorerRuns(worked().supply!);
    expect(data.options).toEqual([{ value: 'last', label: '本週的值' }, { value: '2', label: '最近 2 週的平均' }, { value: '3', label: '最近 3 週的平均' }, { value: '4', label: '最近 4 週的平均' }]);
    expect(data.initial).toEqual({ share: false, forecast: 'last' });
    expect(Object.keys(data.runs)).toEqual(['none:last', 'none:2', 'none:3', 'none:4', 'share:last', 'share:2', 'share:3', 'share:4']);
    expect(explorerKey(true, '2')).toBe('share:2');
    expect(data.runs['share:last'].tiers.map(t => [t.range, t.amplification])).toEqual([[20, '5.00'], [30, '7.50']]);
    expect(data.runs['none:last'].forecast).toBe('本週收到的需求');
    // Plain numbers and words only: no exact rationals (bigints) go to the client.
    expect(() => JSON.stringify(data)).not.toThrow();
    // A one-week average (the same as this week's value) is the scenario's own choice, listed after 本週的值.
    const one = explorerRuns({ ...worked().supply!, forecast: { average: 1 }, share: true });
    expect([one.options.map(o => o.value), one.initial]).toEqual([['last', '1', '2', '3', '4'], { share: true, forecast: '1' }]);
    // The explorer's own week label is supply.ts's.
    render(<SupplyExplorer data={data} title="t"/>);
    expect(screen.getByText('第 1 週／共 6 週').textContent).toBe(`${weekLabel(1)}／共 6 週`);
  });
});

describe('the explorer\'s loading and failure lines', () => {
  it('are its own words, never the exercise board\'s, and point to the tables already on the page', () => {
    const { container, unmount } = render(<ExplorerLoading/>);
    expect(container.textContent).toBe('探索器正在載入…上方的表格已列出這個範例的完整結果。');
    unmount();
    render(<ExplorerFailed data={explorerRuns(worked().supply!)} title="兩層的飲料杯供應鏈"/>);
    expect(screen.getByRole('alert').textContent).toBe('探索器沒有載入成功（可能是網路中斷）。上方的表格已列出這個範例的完整結果。重新整理頁面');
    expect(screen.getByRole('button', { name: '重新整理頁面' })).toBeTruthy();
    for (const text of [document.body.textContent!, '探索器正在載入…上方的表格已列出這個範例的完整結果。']) expect(text).not.toMatch(/練習正在載入|這個練習沒有載入成功/);
  });
});
