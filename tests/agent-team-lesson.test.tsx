// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { AgentExerciseBox } from '@/components/curriculum/agent-exercise';
import { TeamExplorerView } from '@/components/curriculum/team-explorer';
import { agentContentProblems, agentExplorers, agentValue, checkAgentAnswer, designFields, type AgentExercise, type AgentLessonContent, type AgentQuery } from '@/lib/agent/lesson';
import type { TeamExplorer } from '@/lib/agent/team';
import { TEAM, TIGHT } from './support/team-fixture';

/* AE2 `team` in a lesson: what a learner can do with it, what a question can ask about it, and the design as an exercise. */
afterEach(cleanup);
const live = (c: HTMLElement) => c.querySelector('[aria-live="polite"]')!.textContent!, button = (name: string | RegExp) => screen.getByRole('button', { name }), press = (group: string, name: string) => fireEvent.click(within(screen.getByRole('group', { name: group })).getByRole('button', { name }));
const rows = (c: HTMLElement, caption: string) => [...c.querySelectorAll(`[aria-label="${caption}"] tbody tr`)].map(r => [...r.children].map(d => d.textContent).join(' | ')), facts = (c: HTMLElement) => [...c.querySelectorAll('[data-team-facts] li')].map(l => l.textContent);
const BIG: TeamExplorer = { ...TIGHT, id: 'tm', case: 'three' };

describe('TeamExplorerView', () => {
  it('says that it is made up, then shows the calls, the facts and the four ways side by side', () => {
    const c = render(<TeamExplorerView explorer={BIG}/>).container; expect(c.textContent).toContain('示意資料'); expect(c.textContent).toContain('沒有呼叫任何模型');
    expect(rows(c, '呼叫的經過')).toEqual(['1 | 0–2 | 協調者分配工作 | 分給 3 件工作，每件寫寫完整的說明 | 110 | 60', '2 | 2–8 | 做一件工作 | 「the price」 | 220 | 20', '3 | 2–9 | 做一件工作 | 「the guarantee」 | 270 | 30', '4 | 9–17 | 做一件工作 | 「the yearly cost」 | 340 | 40', '5 | 17–19 | 合成報告 | 把結果合成報告 | 200 | 30']);
    expect(live(c)).toContain('協調者加子 Agent，「all three」：3 件事裡，全部都正確地寫進報告。'); expect(live(c)).toContain('呼叫 5 次，共 1,320 個 token，19 秒。最長的一次上下文有 340 個 token（上限 500）。'); expect(live(c)).toContain('重複讀了 0 份相同的頁面。沒有查核。');
    expect(facts(c)).toEqual(['「the price」：正確，傳到報告', '「the yearly cost」：正確，傳到報告', '「the guarantee」：正確，傳到報告']);
    expect(rows(c, '四種架構的比較')).toEqual(['單一 Agent | 2／3 | 1,260 | 21 | 500', '協調者加子 Agent（現在這個） | 3／3 | 1,320 | 19 | 340', '交接 | 3／3 | 1,020 | 21 | 340', '群組協作 | 1／3 | 1,905 | 27 | 470']);
  });
  it('every setting changes the run, and the words say what went wrong, not only the colours', () => {
    const c = render(<TeamExplorerView explorer={BIG}/>).container; press('任務說明', '只寫一句'); expect(facts(c)).toEqual(['「the price」：正確，傳到報告', '「the yearly cost」：沒有等到需要的結果，自己猜的', '「the guarantee」：只查了一部分，漏了細節']); expect(live(c)).toContain('有 2 件沒有正確地寫進報告'); expect(live(c)).toContain('重複讀了 1 份'); expect(c.textContent).toContain('有問題的事實：「the yearly cost」、「the guarantee」。');
    press('任務說明', '寫完整'); press('架構', '單一 Agent'); expect(facts(c)[0]).toBe('「the price」：上下文放不下，沒有傳到報告'); press('架構', '協調者加子 Agent'); press('結果格式', '自由寫'); expect(live(c)).toContain('共 1,420 個 token');
  });
  it('a case with an old source: it goes on, and a check finds it only with a fixed format', () => {
    const c = render(<TeamExplorerView explorer={BIG}/>).container; press('研究的範圍', 'all three, the price is out of date'); expect(facts(c)).toEqual(['「the price」：用了舊資料，錯的寫進報告', '「the yearly cost」：用了前一件錯的結果，錯誤傳了下來（用了「the price」的結果）', '「the guarantee」：正確，傳到報告']);
    press('查核步驟', '有'); expect(facts(c)[0]).toBe('「the price」：查核發現問題，重做後正確'); expect(live(c)).toContain('查核發現問題，已經重做。'); expect(rows(c, '呼叫的經過').map(r => r.split(' | ')[2])).toContain('重做'); press('結果格式', '自由寫'); expect(live(c)).toContain('查核了，但是自由寫的筆記沒有東西可以比對'); expect(facts(c)[0]).toBe('「the price」：用了舊資料，錯的寫進報告');
  });
  it('one call at a time, with the facts kept back until the end', () => {
    const c = render(<TeamExplorerView explorer={BIG}/>).container, start = c.innerHTML; fireEvent.click(button('從頭看')); expect(rows(c, '呼叫的經過')).toHaveLength(1); expect(live(c)).toBe('第 1 次呼叫，共 5 次：協調者分配工作。'); expect(c.textContent).toContain('看完所有的呼叫，才知道哪些事實傳到報告'); expect(facts(c)).toEqual([]);
    fireEvent.click(button('下一步')); expect(rows(c, '呼叫的經過')).toHaveLength(2); fireEvent.click(button('上一步')); expect(rows(c, '呼叫的經過')).toHaveLength(1); fireEvent.click(button('全部顯示')); expect(c.innerHTML).toBe(start);
  });
  it('shows only the switches that the lesson offers', () => {
    render(<TeamExplorerView explorer={{ ...BIG, switches: ['arch'] }}/>); expect(screen.getByRole('group', { name: '架構' })).toBeTruthy(); for (const g of ['任務說明', '結果格式', '查核步驟']) expect(screen.queryByRole('group', { name: g })).toBeNull();
  });
  it('starts again with every control as it was, whichever one was changed alone', () => {
    const c = render(<TeamExplorerView explorer={BIG}/>).container, start = c.innerHTML, groups = screen.getAllByRole('group').map(g => g.getAttribute('aria-label')).filter((g): g is string => g !== null); expect(groups).toEqual(['研究的範圍', '架構', '任務說明', '結果格式', '查核步驟']);
    for (const group of groups) for (const name of within(screen.getByRole('group', { name: group })).getAllByRole('button').map(b => b.textContent!)) { press(group, name); fireEvent.click(button('恢復預設設定')); expect(c.innerHTML, `${group} ${name}`).toBe(start); }
    press('架構', '交接'); fireEvent.click(button('從頭看')); fireEvent.click(button('恢復預設設定')); expect(c.innerHTML).toBe(start);
    // Every control at once, and a step half way through.
    press('研究的範圍', 'little to read'); press('架構', '群組協作'); press('任務說明', '只寫一句'); press('結果格式', '自由寫'); press('查核步驟', '有'); fireEvent.click(button('從頭看')); fireEvent.click(button('恢復預設設定')); expect(c.innerHTML).toBe(start);
    for (const group of groups) expect(within(screen.getByRole('group', { name: group })).getAllByRole('button').filter(b => b.getAttribute('aria-pressed') === 'true')).toHaveLength(1);
  });
  it('has no horizontal overflow of its own: its tables scroll inside a region of their own', () => {
    const c = render(<TeamExplorerView explorer={BIG}/>).container; for (const t of c.querySelectorAll('table')) { const region = t.closest('[role="region"]'); expect(region?.getAttribute('tabindex')).toBe('0'); expect(region?.getAttribute('aria-label')).toBeTruthy(); } expect(c.querySelectorAll('ul').length).toBeGreaterThan(0); for (const u of c.querySelectorAll('ul')) expect(u.className).toContain('ranking');
  });
});

const DESIGN: AgentExercise = {
  id: 'd', title: 't', statement: 's', hints: ['h'], explanation: 'e', kind: 'design', task: { of: 'team', data: TEAM, limits: [{ case: 'small', tokens: 400, seconds: 10 }, { case: 'three', tokens: 1300, seconds: 25 }, { case: 'old', tokens: 2500, seconds: 38 }] },
  answer: { 'arch.small': 'single', 'arch.three': 'handoff', 'arch.old': 'team', brief: 'full', format: 'fixed', check: 'yes' }, mistakes: [{ answer: {}, why: 'w' }],
};
const content: AgentLessonContent = { teams: [BIG, { ...BIG, id: 'other', switches: ['arch', 'check'] }], exercises: [DESIGN] };
describe('what can be asked about it', () => {
  const value = (q: object) => agentValue({ explorer: 'tm', case: 'three', ...q } as AgentQuery, content);
  it('counts, and looks at one job', () => {
    expect([value({ of: 'team-calls' }), value({ of: 'team-tokens' }), value({ of: 'team-seconds' }), value({ of: 'team-peak' }), value({ of: 'team-reported' }), value({ of: 'team-repeated', settings: { brief: 'one' } })]).toEqual([5, 1320, 19, 340, 3, 1]);
    expect([value({ of: 'team-fate', task: 'b', settings: { brief: 'one' } }), value({ of: 'team-fate', task: 'c', settings: { brief: 'one' } }), value({ of: 'team-fate', task: 'a', case: 'old' }), value({ of: 'team-done', settings: { arch: 'single' } }), value({ of: 'team-done', case: 'old' }), value({ of: 'team-checked', settings: { check: true } }), value({ of: 'team-cases', settings: { arch: 'single' } })]).toEqual(['沒有等到需要的結果，自己猜的', '只查了一部分，漏了細節', '用了舊資料，錯的寫進報告', '沒有做到', '沒有做到', '查核過，沒有問題', 1]);
  });
  it('says what is not there', () => { expect(() => value({ of: 'team-calls', explorer: 'x' })).toThrow('no team x'); expect(() => value({ of: 'team-calls', case: 'x' })).toThrow('no case x'); expect(() => value({ of: 'team-fate', task: 'z' })).toThrow('three has no job z'); });
  it('is checked with the rest of the lesson', () => {
    expect(agentExplorers(content).map(x => x.id)).toEqual(['tm', 'other']); expect(agentContentProblems(content)).toEqual([]); expect(agentContentProblems({ ...content, teams: [{ ...BIG, case: 'x' }] }).join()).toContain('team tm: no case x');
    expect(agentContentProblems({ ...content, teams: [BIG, BIG] }).join()).toContain('duplicate id tm'); const e = DESIGN as Extract<AgentExercise, { kind: 'design' }>; expect(agentContentProblems({ ...content, exercises: [{ ...e, task: { of: 'team', data: TEAM, limits: [] } }] }).join()).toContain('case small needs exactly one limit');
  });
});
describe('the design, as an exercise', () => {
  const check = (change: Record<string, string>) => checkAgentAnswer(DESIGN, { ...(DESIGN as { answer: Record<string, string> }).answer, ...change }).messages;
  it('asks for a way for every case, and for the three settings they share', () => { expect((DESIGN as { task: Parameters<typeof designFields>[0] }).task && designFields((DESIGN as { task: Parameters<typeof designFields>[0] }).task).map(f => f.id)).toEqual(['arch.small', 'arch.three', 'arch.old', 'brief', 'format', 'check']); });
  it('takes whatever works, and says what goes wrong with what does not', () => {
    expect(check({})).toEqual([]); expect(check({ 'arch.small': 'handoff' })).toEqual([]); expect(check({ check: 'no' }).join()).toContain('用了舊資料，錯的寫進報告'); expect(check({ 'arch.small': 'team' }).join()).toContain('超過 400 個。'); expect(check({ 'arch.three': 'group' }).join()).toContain('超過 1,300 個。');
    expect(check({ brief: '' })).toEqual(['還沒有選「任務說明」。']);
  });
  it('is shown as a form that says what it asks, with a list of its own', () => {
    const c = render(<AgentExerciseBox exercise={DESIGN}/>).container; expect(c.textContent).toContain('每一種研究範圍都要把全部的事實正確地寫進報告'); expect(c.textContent).toContain('little to read：最多 400 個 token、10 秒'); expect(c.querySelector('ul')!.className).toContain('ranking');
    expect(screen.getAllByRole('combobox')).toHaveLength(6); fireEvent.click(button('檢查答案')); expect(c.querySelector('[aria-live="polite"]')!.textContent).toContain('還沒有選「「little to read」用哪一種架構」');
  });
});
