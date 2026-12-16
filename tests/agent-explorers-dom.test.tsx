// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { AgentExerciseBox } from '@/components/curriculum/agent-exercise';
import { AgentExerciseView } from '@/components/curriculum/agent-lesson';
import { RepeatsExplorerView } from '@/components/curriculum/repeats-explorer';
import { RunExplorerView } from '@/components/curriculum/run-explorer';
import type { AgentExercise } from '@/lib/agent/lesson';
import { CHAIN, LIBRARY, VOTE } from './support/agent-fixture';

/* AG-1: what a learner can do with the agent explorers and their exercise box, and what they are told. */
afterEach(cleanup);
const live = (c: HTMLElement) => c.querySelector('[aria-live="polite"]')!.textContent!;
const button = (name: string | RegExp) => screen.getByRole('button', { name });
const press = (group: string, name: string | RegExp) => fireEvent.click(within(screen.getByRole('group', { name: group })).getByRole('button', { name }));
const steps = (c: HTMLElement) => [...c.querySelectorAll('ol > li')].map(li => li.textContent!);
/** Every setting, changed alone, goes back with the reset. */
const resets = (c: HTMLElement) => {
  const start = c.innerHTML;
  for (const group of screen.getAllByRole('group').map(g => g.getAttribute('aria-label')).filter(g => g !== null)) for (const name of within(screen.getByRole('group', { name: group })).getAllByRole('button').map(b => b.textContent!)) {
    press(group, name); fireEvent.click(button('恢復預設設定')); expect(c.innerHTML, `${group} ${name}`).toBe(start);
  }
};

describe('one run, by a fixed flow or by an agent', () => {
  it('says what happened, who did each step, and that the tables decide', () => {
    const c = render(<RunExplorerView explorer={LIBRARY}/>).container;
    expect(c.textContent).toContain('不是真的模型'); expect(c.textContent).toContain('不能證明哪一種做法比較好');
    expect(live(c)).toBe('fixed，「on the shelf」：有做到。結束的原因：走完固定步驟。問模型 1 次，用工具 2 次，共 55 個 token、4 秒。');
    expect(steps(c).map(s => s.split('：')[0])).toEqual(['模型', '工具', '工具']); expect(steps(c)[1]).toContain('find_book(title=A)'); expect(steps(c)[1]).toContain('流程寫好要用');
    expect(c.textContent).toContain('「holds」多了一列（holds1）：book：b1，reader：r1，open：是'); expect(c.textContent).toContain('不是看模型怎麼說');
  });
  it('another case and another way are other runs', () => {
    const c = render(<RunExplorerView explorer={LIBRARY}/>).container;
    press('讀者的要求', 'elsewhere'); expect(live(c)).toContain('沒有做到。結束的原因：固定步驟沒寫到這種情況'); expect(steps(c).at(-2)).toContain('拒絕：not here'); expect(steps(c).at(-1)).toContain('你的程式'); expect(c.textContent).toContain('沒有任何改變');
    press('誰決定下一步', 'Agent 自己決定'); expect(live(c)).toContain('有做到。結束的原因：模型說做完了'); expect(steps(c)[1]).toContain('模型決定要用'); expect(c.textContent).toContain('「books」改了一列（b2）');
    press('讀者的要求', 'no such title'); expect(steps(c)[1]).toContain('什麼都沒找到');
    expect(within(screen.getByRole('table')).getAllByRole('row').at(-1)!.textContent).toBe('做到幾種124');
  });
  it('walks through the steps, and starts whole again with another case', () => {
    const c = render(<RunExplorerView explorer={LIBRARY}/>).container;
    expect((button('下一步') as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(button('從第一步看')); expect(steps(c)).toHaveLength(1); expect(live(c)).toBe('第 1 步，共 3 步。輪到：模型。'); expect((button('上一步') as HTMLButtonElement).disabled).toBe(true); expect(c.textContent).not.toContain('資料表最後的改變');
    fireEvent.click(button('下一步')); expect(steps(c)).toHaveLength(2); expect(live(c)).toContain('輪到：工具'); fireEvent.click(button('上一步')); expect(steps(c)).toHaveLength(1);
    fireEvent.click(button('全部顯示')); expect(steps(c)).toHaveLength(3); expect(live(c)).toContain('有做到');
    fireEvent.click(button('從第一步看')); press('讀者的要求', 'blocked'); expect(steps(c)).toHaveLength(4);
  });
  it('goes back to the start', () => { const c = render(<RunExplorerView explorer={LIBRARY}/>).container, start = c.innerHTML; resets(c); fireEvent.click(button('從第一步看')); fireEvent.click(button('恢復預設設定')); expect(c.innerHTML).toBe(start); });
});
describe('many answers and their majority', () => {
  it('tells the chance, the cost and the comparison with one answer', () => {
    const c = render(<RepeatsExplorerView explorer={VOTE}/>).container; expect(live(c)).toBe('問 1 次，取最多的答案：答對的機率是 60.0%，用 300 個 token。只問一次，就是原本的機率。');
    press('問幾次', '5 次'); expect(live(c)).toBe('問 5 次，取最多的答案：答對的機率是 68.3%，用 1,500 個 token。和只問一次比，多 8.3 個百分點，token 是 5 倍。');
    press('每次答對的機率', '40.0%'); expect(live(c)).toContain('少 8.3 個百分點'); press('每次都犯同一個錯（或都對）的情形', '100.0%'); expect(live(c)).toContain('幾乎一樣');
    const rows = within(screen.getAllByRole('table')[1]).getAllByRole('row').map(r => r.textContent); expect(rows).toHaveLength(7); expect(rows[1]).toBe('0 次60.0%錯'); expect(rows[6]).toBe('5 次40.0%對');
  });
  it('goes back to the start', () => { resets(render(<RepeatsExplorerView explorer={VOTE}/>).container); });
});
describe('a chain of reasoning', () => {
  it('lets the learner look first, then tells what is wrong with each step', () => {
    const c = render(<RepeatsExplorerView explorer={CHAIN}/>).container; expect(live(c)).toBe('B的答案：136。它說：「s」先自己找找看哪裡不對，再按「檢查每一步」。'); expect(steps(c).join()).not.toMatch(/算錯|對$/);
    fireEvent.click(button('檢查每一步')); expect(live(c)).toContain('第 5 步有錯：算錯。'); expect(steps(c)[4]).toBe('all days：15 × 12 = 170 算錯'); expect(steps(c)[6]).toContain('用了前面錯的數字');
    press('看哪一份回答', 'C'); expect(live(c)).toContain('先自己找找看'); fireEvent.click(button('檢查每一步')); expect(live(c)).toContain('第 4 步有錯：題目沒有這個數字。沒有用到：days。');
  });
  it('a calculator mends a wrong sum, not a number left out', () => {
    const c = render(<RepeatsExplorerView explorer={CHAIN}/>).container; fireEvent.click(button('檢查每一步')); press('誰做計算', '交給計算工具'); expect(live(c)).toContain('144'); expect(live(c)).toContain('每一步都對');
    press('看哪一份回答', 'D'); fireEvent.click(button('檢查每一步')); expect(live(c)).toContain('D的答案：180'); expect(live(c)).toContain('沒有用到：member。');
  });
  it('goes back to the start', () => { const c = render(<RepeatsExplorerView explorer={CHAIN}/>).container, start = c.innerHTML; resets(c); fireEvent.click(button('檢查每一步')); fireEvent.click(button('恢復預設設定')); expect(c.innerHTML).toBe(start); });
});
describe('an exercise', () => {
  const words = { title: 'T', statement: 'S', hints: ['H'], explanation: 'E' }, query = { of: 'run-models', explorer: 'r', way: 'agent', case: 'a' } as const;
  const table: AgentExercise = { ...words, id: 't', kind: 'table', blanks: [{ id: 'n', label: '幾次', query, answer: 3 }, { id: 'w', label: '誰做的', query, answer: '工具', options: ['模型', '工具'] }], mistakes: [{ answer: { n: '2' }, why: 'W' }] };
  const sort: AgentExercise = { ...words, id: 's', kind: 'classify', categories: ['流程', 'Agent'], items: [{ id: 'a', text: '甲', answer: 0, why: '固定' }, { id: 'b', text: '乙', answer: 1, why: '不固定' }], mistakes: [{ answer: { a: '1' }, why: 'W' }] };
  it('is filled in by a number and a menu, and says what is wrong without the answer', () => {
    const c = render(<AgentExerciseBox exercise={table}/>).container; fireEvent.click(button('檢查答案')); expect(live(c)).toContain('還沒有填「幾次」。');
    fireEvent.change(screen.getByLabelText('幾次'), { target: { value: '2' } }); expect(live(c)).toBe(''); fireEvent.change(screen.getByLabelText('誰做的'), { target: { value: '工具' } }); fireEvent.click(button('檢查答案')); expect(live(c)).toContain('「幾次」不對'); expect(live(c)).not.toContain('3');
    fireEvent.change(screen.getByLabelText('幾次'), { target: { value: '3' } }); fireEvent.click(button('檢查答案')); expect(live(c)).toBe('正確。'); fireEvent.click(button('清除')); expect((screen.getByLabelText('幾次') as HTMLInputElement).value).toBe('');
  });
  it('sorts things into categories', () => {
    const c = render(<AgentExerciseBox exercise={sort}/>).container; fireEvent.change(screen.getByLabelText('甲'), { target: { value: '1' } }); fireEvent.change(screen.getByLabelText('乙'), { target: { value: '1' } }); fireEvent.click(button('檢查答案')); expect(live(c)).toContain('「甲」的分類不對。');
    fireEvent.change(screen.getByLabelText('甲'), { target: { value: '0' } }); fireEvent.click(button('檢查答案')); expect(live(c)).toBe('正確。');
  });
  it('the reference answer gives a reason for each item', () => { const c = render(<AgentExerciseView exercise={sort}/>).container; expect(c.textContent).toContain('甲：流程。固定'); expect(c.textContent).toContain('乙：Agent。不固定'); });
});
