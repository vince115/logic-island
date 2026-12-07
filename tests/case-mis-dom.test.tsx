// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { CaseExerciseBox } from '@/components/curriculum/case-board';
import { CASE_EXERCISE_NOTICE, CaseExerciseView, CaseScenarioView, caseExerciseNotice, RULES_EXERCISE_NOTICE } from '@/components/curriculum/case-lesson';
import { derivedText, resolveScenario } from '@/lib/case/derive';
import { qualityRuleText } from '@/lib/case/quality';
import type { CaseExercise, CaseScenario } from '@/lib/case/types';
import { caseContent } from './support/case-fixture';
import { customers, misContent, misExercises, months, rfm, stores } from './support/case-mis-fixture';

/*
 * MIS-2 (CA7, CA9, CA8) in the DOM: the rules exercise is a fieldset of native checkboxes, each named by its rule and
 * described by its check, answered from the keyboard and announced in the status region; a chart is a named image
 * whose numbers are the scenario's table on the same page (shown derived columns marked （算出）, hidden ones absent);
 * a grid decision table is a plain table; an exercise lists the hidden columns it reads, with their formulas.
 */
afterEach(cleanup);
const ex = (id: string) => misExercises().find(e => e.id === id)!;
const scenario = (e: CaseExercise) => resolveScenario(misContent().scenarios.find(s => s.id === e.scenario)!);
const status = () => screen.getByRole('status').textContent;
const check = () => fireEvent.click(screen.getByRole('button', { name: '檢查' }));
const results = () => within(screen.getByRole('list', { name: '檢查結果' })).getAllByRole('listitem').map(li => li.textContent);
const view = (s: CaseScenario) => render(<CaseScenarioView scenario={s} hidden={new Map()}/>);
const cells = (row: HTMLElement) => [...row.querySelectorAll('th, td')].map(c => c.textContent);

describe('every control is native and named', () => {
  it('in every fixture exercise, on its resolved scenario', () => {
    for (const e of misExercises()) {
      const { container, unmount } = render(<CaseExerciseBox exercise={e} scenario={scenario(e)}/>);
      expect(container.querySelector('[draggable="true"]'), e.id).toBeNull();
      for (const el of container.querySelectorAll('select, input, button')) {
        const name = el.getAttribute('aria-label') || (el.id && container.querySelector(`label[for="${el.id}"]`)?.textContent) || el.closest('label')?.textContent || el.textContent;
        expect(name?.trim(), `${e.id}: ${el.outerHTML.slice(0, 60)}`).toBeTruthy();
      }
      unmount();
    }
  });
});

describe('the rules exercise', () => {
  it('is a group of checkboxes named by rule and described by their checks, with a count of the chosen', () => {
    const e = ex('m-rules') as CaseExercise & { kind: 'rules' }, s = customers();
    render(<CaseExerciseBox exercise={e} scenario={s}/>);
    const group = screen.getByRole('group', { name: '從規則庫選出規則（最多 3 條）' });
    const boxes = within(group).getAllByRole('checkbox');
    expect(boxes.map(b => b.closest('label')!.textContent)).toEqual(['電話必填', '電話是十位數字', '年齡在 0 到 120 之間', '縣市是清單中的名稱', '門市代碼存在']);
    for (const [i, id] of e.bank.entries()) {
      const rule = s.rules!.find(r => r.id === id)!, described = document.getElementById(boxes[i].getAttribute('aria-describedby')!);
      expect(described?.textContent).toBe(`${rule.dimension}：${qualityRuleText(rule, s)}`);
    }
    expect(document.getElementById(boxes[0].getAttribute('aria-describedby')!)!.textContent).toBe('完整性：「電話」不可空白');
    expect(screen.getByText(/^已選/).textContent).toBe('已選 0 條（最多 3 條）。檢查會比較你選的規則抓到的資料列，和有問題的資料列是否完全相同。');
  });
  it('is answered from the keyboard: Space toggles the focused box; 檢查 names the rule and the row, never the answer', () => {
    render(<CaseExerciseBox exercise={ex('m-rules')} scenario={customers()}/>);
    // A native checkbox toggles on Space by a click event, which is what fireEvent.click sends; focus stays on it.
    const toggle = (name: string) => { const b = screen.getByRole('checkbox', { name }); b.focus(); fireEvent.click(b); expect(document.activeElement).toBe(b); };
    toggle('電話是十位數字');
    expect(screen.getByText(/^已選/).textContent).toMatch(/^已選 1 條（最多 3 條）/);
    check();
    expect(status()).toBe('還有 1 個地方不符合規則，第一個是「規則抓到每一筆有問題的資料」。');
    expect(results()).toEqual(['規則抓到每一筆有問題的資料：「C002」有問題，但選的規則沒有抓到。']);
    toggle('電話必填');
    expect(status()).toBe('');
    check();
    expect(status()).toBe('全部通過：每一條規則都符合。');
    toggle('年齡在 0 到 120 之間');
    toggle('縣市是清單中的名稱');
    check();
    expect(status()).toBe('還有 3 個地方不符合規則，第一個是「規則數不超過上限」。');
    expect(results()).toEqual(['規則數不超過上限：選了 4 條規則，最多 3 條。', '規則不誤判沒有問題的資料：「C004」沒有問題，卻被「年齡在 0 到 120 之間」抓到。',
      '規則不誤判沒有問題的資料：「C005」沒有問題，卻被「縣市是清單中的名稱」抓到。']);
    fireEvent.click(screen.getByRole('button', { name: '重設' }));
    expect(screen.getAllByRole('checkbox').map(b => (b as HTMLInputElement).checked)).toEqual([false, false, false, false, false]);
    expect(screen.getByText(/^已選/).textContent).toMatch(/^已選 0 條/);
  });
  it('shows the reference rules in words and the rows they catch; the lesson\'s notice says other choices count', () => {
    render(<CaseExerciseView exercise={ex('m-rules')} content={misContent()}/>);
    const reference = screen.getByText('參考解答').closest('details')!;
    expect(within(reference).getAllByRole('listitem').map(li => li.textContent)).toEqual(['「電話必填」：「電話」不可空白', '「電話是十位數字」：「電話」只有數字 0–9，恰好 10 位']);
    expect(within(reference).getByText(/^這些規則抓到/).textContent).toBe('這些規則抓到 C002、C003；其他抓到同樣資料列的選法也正確。');
    expect(caseExerciseNotice(misContent())).toBe(CASE_EXERCISE_NOTICE + RULES_EXERCISE_NOTICE);
    expect(caseExerciseNotice(caseContent())).toBe(CASE_EXERCISE_NOTICE);
  });
});

describe('a chart and its accessible table', () => {
  it('is a named image whose numbers are the table on the page; computed columns are marked, hidden ones absent', () => {
    view(months());
    expect(screen.getByRole('img', { name: '營收（截斷的數值軸）：長條圖，數字見「中山店月報」表格' })).toBeTruthy();
    expect(screen.getByRole('img', { name: '營收與成本的走勢：折線圖，數字見「中山店月報」表格' })).toBeTruthy();
    // The SVG scrolls inside a named, focusable frame on a narrow screen; its caption says the chart in words.
    const frame = screen.getByRole('region', { name: '營收（截斷的數值軸）（可左右捲動）' });
    expect(frame.getAttribute('tabindex')).toBe('0');
    expect(frame.closest('figure')!.querySelector('figcaption')!.textContent).toMatch(/^營收（截斷的數值軸）（文字版）：長條圖。.*從 100 開始（截斷的軸會放大差距）/);
    const table = screen.getByRole('table', { name: '中山店月報' });
    expect(within(table).getAllByRole('columnheader').map(h => h.textContent)).toEqual(['月份', '營收（萬元）', '成本（萬元）', '毛利（萬元）（算出）', '累計營收（萬元）（算出）']);
    expect(cells(within(table).getAllByRole('row')[6])).toEqual(['6月', '160', '100', '60', '832']);
    const r = resolveScenario(months()), shown = r.tables![0].derive!.filter(d => d.show);
    expect(within(screen.getByRole('list', { name: '中山店月報的算式' })).getAllByRole('listitem').map(li => li.textContent)).toEqual(shown.map(d => derivedText(d, r)));
  });
  it('a table\'s totals are said in words', () => {
    view(misContent().scenarios.find(s => s.id === 'options')!);
    expect(within(screen.getByRole('list', { name: '方案的報酬的算式' })).getByRole('listitem').textContent).toBe('每個「方案」的「機率」合計為 1。');
  });
});

describe('a grid decision table', () => {
  it('is a table with the first condition as rows and the second as columns, above its rules in words', () => {
    view(rfm());
    const grid = screen.getByRole('table', { name: 'RFM 族群（本課的教學模型）（格狀檢視：列是「R分」，欄是「F分」）' });
    const rows = within(grid).getAllByRole('row');
    expect(rows.map(cells)).toEqual([['R分＼F分', '3', '2', '1'], ['3', '忠誠', '潛力', '潛力'], ['2', '潛力', '潛力', '潛力'], ['1', '沉睡', '沉睡', '沉睡']]);
    expect(grid.closest('figure')!.querySelectorAll('figcaption li')).toHaveLength(5);
    // The member table shows its authored columns only: R分, F分, 族群 and 總分 are computed and not shown.
    expect(within(screen.getByRole('table', { name: '會員資料' })).getAllByRole('columnheader').map(h => h.textContent)).toEqual(['顧客', 'R（天）', 'F（次）', 'M（元）']);
  });
});

describe('the quality rule library', () => {
  it('lists each rule with its dimension and its check in words', () => {
    view(customers());
    const table = screen.getByRole('table', { name: '資料品質規則庫（空白的格子只由「不可空白」的規則判斷，其他規則跳過它）' });
    const rows = within(table).getAllByRole('row');
    expect(rows).toHaveLength(11);
    expect(cells(rows[5])).toEqual(['縣市是清單中的名稱', '有效性', '「縣市」是「台北市」、「新北市」、「台中市」、「高雄市」之一']);
  });
});

describe('an exercise that reads hidden columns', () => {
  const formulas = (id: string) => {
    render(<CaseExerciseView exercise={ex(id)} content={misContent()}/>);
    const lead = screen.getByText(/^這題用到/);
    return [lead.textContent, [...lead.nextElementSibling!.querySelectorAll('li')].map(li => li.textContent)];
  };
  it('lists them with their formulas, and the hidden columns they are computed from', () => {
    const m = resolveScenario(months()), text = (s: CaseScenario, name: string) => derivedText(s.tables![0].derive!.find(d => d.name === name)!, s);
    expect(formulas('m-months')).toEqual(['這題用到「中山店月報」沒有列出的欄，依下面的規則自己算：', ['毛利率（%）', '月增率（%）', '營收差（萬元）'].map(n => text(m, n))]);
    cleanup();
    const s = resolveScenario(stores());
    expect(formulas('m-regions')).toEqual(['這題用到「門市業績」沒有列出的欄，依下面的規則自己算：', ['達成率（%）', '等級', '店員（人）'].map(n => text(s, n))]);
  });
  it('lists nothing when the exercise reads only what the page shows', () => {
    render(<CaseExerciseView exercise={ex('m-chart')} content={misContent()}/>);
    expect(screen.queryByText(/^這題用到/)).toBeNull();
  });
});
