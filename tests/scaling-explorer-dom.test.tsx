// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it } from 'vitest';
import { ScalingExplorerView } from '@/components/curriculum/scaling-explorer';
import { bought, budgetQueryValue, curve, FLAT, mantissa, scalingProblems, tenfold, type BudgetQuery } from '@/lib/ml/budget';
import { SCALING, SIZES } from './support/scaling-example';

/* ENG-LLM-A: the explorer of LLM06 and the questions a lesson may ask of it. */
afterEach(cleanup);
const set = (label: string, value: string | number) => fireEvent.change(screen.getByLabelText(label), { target: { value: String(value) } });
const note = () => screen.getByRole('status').textContent!, rows = () => within(screen.getByRole('table')).getAllByRole('row').slice(1).map(r => [...r.children].map(c => c.textContent));
const open = () => { const view = render(<ScalingExplorerView explorer={SCALING}/>); fireEvent.click(screen.getByRole('button', { name: '同一份預算' })); return view; };
const { law } = SCALING;

describe('the curve', () => {
  it('says what falls to what, what stays, and that the numbers are made up', () => {
    const { container } = render(<ScalingExplorerView explorer={SCALING}/>);
    expect(note()).toContain('從 10⁸ 增加到 7 × 10¹²，損失從 2.710 降到 2.088'); expect(note()).toContain('固定的部分是 2.076'); expect(container.textContent).toContain('係數是課程自訂的，不是任何真實模型的結果');
    set('沿著哪一個看', 'data'); expect(note()).toContain('訓練 token 數從 10¹⁰ 增加到 7 × 10¹³'); expect(screen.getByLabelText('固定的參數量')).toBeDefined();
  });
  it('only the part that changes is straight on two logarithmic axes: the floor and the other part have to go too', () => {
    const bend = (values: { at: number; value: number }[]) => { const l = values.map(v => [Math.log10(v.at), Math.log10(v.value)]), slope = (i: number, j: number) => (l[j][1] - l[i][1]) / (l[j][0] - l[i][0]); return Math.abs(slope(0, 6) - slope(l.length - 7, l.length - 1)); };
    for (const along of ['size', 'data'] as const) { const part = curve(SCALING, along, 1e11, true), whole = curve(SCALING, along, 1e11, false); expect(bend(part)).toBeLessThan(1e-9); expect(bend(whole)).toBeGreaterThan(0.01); expect(bend(whole.map(v => ({ ...v, value: v.value - law.floor })))).toBeGreaterThan(0.01); expect(part[6].value / part[0].value).toBeCloseTo(tenfold(law, along), 12); }
    render(<ScalingExplorerView explorer={SCALING}/>); set('看哪個數字', 'part'); set('座標軸', 'log'); expect(note()).toContain('變成原來的 0.447 倍'); expect(screen.getByRole('img').getAttribute('aria-label')).toContain('兩軸都是對數座標');
  });
});
describe('one budget', () => {
  it('the best size, smaller the more is to be answered (the coordinator worked these out too)', () => {
    open(); for (const [answers, best] of [[0, '3 × 10¹⁰'], [1e12, '1.5 × 10¹⁰'], [1e13, '3 × 10⁹']] as const) { set('之後要回答多少 token', answers); expect(note()).toContain(`最好的大小是 ${best} 個參數`); expect(rows().filter(r => r[3] === '最好').map(r => r[0].replace(' ●', ''))).toEqual([best]); }
    expect(document.body.textContent).toContain('同一筆運算量同時付訓練和回答'); expect(document.body.textContent).toContain('沒有算進注意力、記憶體與批次的影響');
  });
  it('says when the bottom is flat, and not when it is not', () => {
    open(); set('總運算量', 1e22); expect(note()).toContain('最低點附近很平：7 × 10⁹ 只差不到 0.001'); set('之後要回答多少 token', 1e13); expect(note()).not.toContain('很平');
  });
  it('a size the budget does not reach has a row and no point', () => {
    const { container } = open(); set('之後要回答多少 token', 1e13); const short = rows().filter(r => r[3] === '預算不夠'); expect(short.length).toBeGreaterThan(0); expect(short.every(r => r[1] === '—' && r[2] === '—')).toBe(true); expect(rows()).toHaveLength(SIZES.length);
    expect(container.querySelectorAll('svg[role="img"] circle')).toHaveLength(SIZES.length - short.length); expect(container.textContent).toContain(`有 ${short.length} 種大小預算不夠，圖上沒有畫`);
    expect(container.textContent).toContain('現在選的大小預算不夠，圖上沒有方塊'); expect(container.querySelectorAll('svg[role="img"] rect')).toHaveLength(0); set('模型大小', 1e9); expect(container.textContent).toContain('方塊是現在選的大小'); expect(container.querySelectorAll('svg[role="img"] rect')).toHaveLength(1);
    set('模型大小', 1e11); expect(note()).toContain('光是回答就要 2 × 10²⁴ FLOPs，預算不夠');
  });
  it('when none is reached there are words and no empty chart', () => {
    const { container } = open(); set('總運算量', 1e21); set('之後要回答多少 token', 1e13); expect(note()).toContain('列出的大小全部都預算不夠'); expect(note()).toContain('最小的模型也要 2 × 10²¹ FLOPs'); expect(container.querySelector('svg[role="img"]')).toBeNull(); expect(rows().every(r => r[3] === '預算不夠')).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: '恢復預設設定' })); expect(container.querySelector('svg[role="img"]')).not.toBeNull(); expect((screen.getByLabelText('總運算量') as HTMLSelectElement).value).toBe('1e+23');
  });
  it('a lesson that asks about neither has no such control', () => { render(<ScalingExplorerView explorer={{ ...SCALING, views: ['budget'], budgets: [1e23], answers: [0] }}/>); expect(screen.getAllByRole('combobox')).toHaveLength(1); expect(note()).toContain('最好的大小是 3 × 10¹⁰ 個參數'); });
  it('the server draws no NaN', () => { for (const views of [['curve'], ['budget']] as const) expect(renderToString(<ScalingExplorerView explorer={{ ...SCALING, views: [...views] }}/>)).not.toMatch(/NaN|Infinity|undefined/); });
});
describe('questions', () => {
  const value = (q: BudgetQuery) => (budgetQueryValue(q) as { value: number }).value, best = (budget: number, answers: number) => () => value({ of: 'budget', law, sizes: SIZES, budget, answers, what: 'best', unit: 1e9 });
  it('by hand', () => {
    expect(value({ of: 'flops', params: 7e9, tokens: 1e12, use: 'train', unit: 1e21 })).toBeCloseTo(42, 9); expect(value({ of: 'flops', params: 7e9, tokens: 500, use: 'answer', unit: 1e12 })).toBeCloseTo(7, 12);
    expect(value({ of: 'budget', law, sizes: SIZES, budget: 1e23, answers: 1e12, what: 'tokens', params: 1e10, unit: 1e12 })).toBeCloseTo((1e23 - 2e22) / 6e10 / 1e12, 12); expect(value({ of: 'scaling', law, params: 1e10, tokens: 1e12, what: 'loss' })).toBeCloseTo(2 + 400 / 1e10 ** 0.35 + 1200 / 1e12 ** 0.35, 10);
  });
  it('「which is best」 only when the difference can be seen', () => {
    for (const budget of [1e21, 1e22, 1e23, 1e24]) for (const answers of [0, 1e12, 1e13]) { const { at, second, all, flat } = bought(law, SIZES, budget, answers); if (at < 0) { expect(best(budget, answers)).toThrow('no size'); continue; }
      expect(flat).toBe(all[second].loss! - all[at].loss! < FLAT); if (flat) expect(best(budget, answers)).toThrow('as good to the eye'); else expect(best(budget, answers)()).toBe(all[at].params / 1e9); }
    expect(best(1e22, 0)).toThrow(); expect(best(1e25, 1e12)).toThrow(); expect(best(1e22, 1e13)()).toBeCloseTo(0.3, 12);
    expect(() => value({ of: 'budget', law, sizes: SIZES, budget: 1e21, answers: 1e13, what: 'loss', params: 1e8 })).toThrow('does not reach');
  });
  it('writes large numbers', () => { expect([1e8, 1.5e10, 7e12, 9.999e9, 1, 6e24].map(v => mantissa(v))).toEqual([[1, 8], [1.5, 10], [7, 12], [1, 10], [1, 0], [6, 24]]); expect(mantissa(5.5555e11)).toEqual([5.56, 11]); });
  it('refuses what does not teach', () => {
    expect(scalingProblems(SCALING)).toEqual([]); const bad = (some: object) => scalingProblems({ ...SCALING, ...some }); expect(bad({ budgets: [1e29] })[0]).toContain('at the end of the list');
    for (const some of [{ views: [] }, { size: 4e10 }, { budgets: [] }, { answers: [0, 0] }, { tokens: [1e12, 1e11, 1e10] }, { law: { ...law, p: 2 } }, { title: ' ' }]) expect(bad(some)).not.toEqual([]);
  });
});
