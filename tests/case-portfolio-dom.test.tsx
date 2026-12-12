// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { CaseExerciseBox } from '@/components/curriculum/case-board';
import { CASE_EXERCISE_NOTICE, CaseExerciseView, CaseScenarioView, caseExerciseNotice, PORTFOLIO_EXERCISE_NOTICE } from '@/components/curriculum/case-lesson';
import type { CaseExercise, CaseLessonContent, CaseScenario } from '@/lib/case/types';

/*
 * MIS-4b CA11 in the DOM: a portfolio is one named select per item (投資／不投資), its conditions listed above and the
 * chosen totals beside the budget, updated as the learner chooses; a failure that names an item marks that row only, and
 * a worse portfolio is told only that a better one exists. Several cash flows are drawn one table each, under their labels.
 */
afterEach(cleanup);
type Portfolio = CaseExercise & { kind: 'portfolio' };
const PROJECTS: [string, number, number][] = [['A', 400, 50], ['B', 300, 40], ['C', 500, 60], ['D', 200, 20], ['E', 300, 35]];
const s: CaseScenario = {
  id: 's', title: '五個 IT 專案', description: '每個專案的成本與價值。',
  cards: PROJECTS.map(([id]) => ({ id, text: `專案 ${id}` })),
  tables: [{ id: 'projects', title: '專案', head: ['專案', '成本', '價值'], numeric: ['成本', '價值'], rows: PROJECTS.map(([id, c, v]) => [id, String(c), String(v)]) }],
};
const e: Portfolio = {
  id: 'x', title: '排出投資組合', statement: '在預算內選出價值最高的組合。', hints: ['先算成本。'], explanation: '列舉所有組合。', scenario: 's', kind: 'portfolio',
  items: PROJECTS.map(([id]) => id), table: 'projects', match: '專案', cost: '成本', value: { column: '價值' }, budget: '1000', requires: [['C', 'D']], excludes: [['A', 'C']],
  mistakes: [{ answer: { A: 'yes', B: 'yes', C: 'yes' }, rule: 'portfolio.budget', why: '超過預算。' }],
};
const status = () => screen.getByRole('status').textContent;
const check = () => fireEvent.click(screen.getByRole('button', { name: '檢查' }));
const choose = (id: string, v: '投資' | '不投資') => fireEvent.change(screen.getByRole('combobox', { name: `「專案 ${id}」是否投資` }), { target: { value: v === '投資' ? 'yes' : '' } });
const totals = () => [...screen.getByRole('table', { name: /你目前選的組合/ }).querySelectorAll('tr')].map(r => [...r.querySelectorAll('th, td')].map(c => c.textContent));

describe('the portfolio board', () => {
  it('lists the conditions and one named select per item, every item starting as 不投資', () => {
    render(<CaseExerciseBox exercise={e} scenario={s}/>);
    expect(screen.getByText(/價值是 「價值」/)).toBeTruthy();
    expect(screen.getByText('成本合計（「成本」）不超過預算 1,000')).toBeTruthy();
    expect(screen.getByText('選了「專案 C」就要一起選「專案 D」')).toBeTruthy();
    expect(screen.getByText('「專案 A」和「專案 C」最多選一個')).toBeTruthy();
    const selects = within(screen.getByRole('list', { name: '候選項目' })).getAllByRole('combobox');
    expect(selects.map(x => [x.getAttribute('aria-label'), (x as HTMLSelectElement).value])).toEqual(PROJECTS.map(([id]) => [`「專案 ${id}」是否投資`, '']));
    expect([...selects[0].querySelectorAll('option')].map(o => o.textContent)).toEqual(['不投資', '投資']);
  });
  it('updates the totals as items are chosen and says when the budget is passed', () => {
    render(<CaseExerciseBox exercise={e} scenario={s}/>);
    expect(totals()).toEqual([['成本合計', '0'], ['預算', '1,000'], ['價值合計', '0']]);
    choose('A', '投資'); choose('B', '投資');
    expect(totals()[0]).toEqual(['成本合計', '700']);
    choose('C', '投資');
    expect(totals()).toEqual([['成本合計', '1,200（超過預算）'], ['預算', '1,000'], ['價值合計', '150']]);
  });
  it('a broken condition marks the row it names; the budget and a worse portfolio mark none', () => {
    const { container } = render(<CaseExerciseBox exercise={e} scenario={s}/>);
    choose('B', '投資'); choose('C', '投資');
    check();
    expect(status()).toContain('第一個是「相依的項目一起投資」');
    const marked = () => [...container.querySelectorAll('fieldset[data-ok]')].map(f => [f.querySelector('legend')?.textContent, f.getAttribute('data-ok')]);
    expect(marked()).toEqual([['專案 C', 'false']]);
    choose('D', '投資'); choose('B', '不投資');
    check();
    // C and D (700, 80) keep every condition, but A, B and E (1,000, 125; A without C) is worth more.
    expect(status()).toContain('第一個是「在符合條件的組合中價值最高」');
    expect(screen.getByText(/符合所有條件，價值合計 80；還有符合條件、價值更高的組合。/)).toBeTruthy();
    expect(marked()).toEqual([]);
    choose('C', '不投資'); choose('D', '不投資'); choose('A', '投資'); choose('B', '投資'); choose('E', '投資');
    check();
    expect(status()).toContain('全部通過');
  });
  it('the page: the notice says how a portfolio is checked; the reference lists the best portfolio with its totals', () => {
    const content: CaseLessonContent = { scenarios: [s], exercises: [e] };
    expect(caseExerciseNotice(content)).toBe(CASE_EXERCISE_NOTICE + PORTFOLIO_EXERCISE_NOTICE);
    render(<CaseExerciseView exercise={e} content={content}/>);
    expect(screen.getByText(/成本合計 1,000（預算 1,000），價值合計 125。/)).toBeTruthy();
    expect(screen.getByText(/這是價值合計最高的一個/)).toBeTruthy();
  });
});

describe('several cash flows', () => {
  it('are drawn one table each, under their labels, with a worked flow\'s results under its own table', () => {
    const flows: CaseScenario = { id: 'f', title: '兩個方案', description: '兩個方案的現金流量。', cashFlows: [
      { id: 'a', label: '方案甲', rateBasisPoints: 500, years: [{ cost: 1000, benefit: 0 }, { cost: 0, benefit: 600 }, { cost: 0, benefit: 600 }], worked: true },
      { id: 'b', label: '方案乙', rateBasisPoints: 500, years: [{ cost: 2000, benefit: 0 }, { cost: 0, benefit: 900 }] },
    ] };
    render(<CaseScenarioView scenario={flows} hidden={new Map()}/>);
    expect(screen.getAllByRole('table').map(t => t.querySelector('caption')?.textContent)).toEqual([
      '「方案甲」的現金流量（單位：元；第 0 年是期初投資；折現率 5%）', '「方案乙」的現金流量（單位：元；第 0 年是期初投資；折現率 5%）']);
    expect(screen.getByRole('list', { name: '「方案甲」的回收期、ROI 與 NPV' }).textContent).toContain('ROI：（效益合計 1,200 − 成本合計 1,000）÷ 1,000 × 100% ＝ 20.0%');
    expect(screen.queryByRole('list', { name: '「方案乙」的回收期、ROI 與 NPV' })).toBeNull();
  });
});
