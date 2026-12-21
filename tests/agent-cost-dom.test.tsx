// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { AgentExerciseBox } from '@/components/curriculum/agent-exercise';
import { CostExplorerView } from '@/components/curriculum/cost-explorer';
import { agentContentProblems, agentExplorers, agentValue, checkAgentAnswer, designFields, type AgentExercise, type AgentLessonContent, type AgentQuery } from '@/lib/agent/lesson';
import { COST, COST_DATA } from './support/cost-fixture';

/* AE1 `cost` in a lesson: what a learner can do with it, what a question can ask about it, and the design. The numbers are worked out by hand (tests/agent-cost.test.ts). */
afterEach(cleanup);
const live = (c: HTMLElement) => c.querySelector('[aria-live="polite"]')!.textContent!, button = (name: string | RegExp) => screen.getByRole('button', { name });
const press = (group: string, name: string) => fireEvent.click(within(screen.getByRole('group', { name: group })).getByRole('button', { name }));
const rows = (c: HTMLElement, at = 0) => [...c.querySelectorAll('table')[at].querySelectorAll('tbody tr')].map(r => [...r.children].map(d => d.textContent).join(' | '));

describe('CostExplorerView', () => {
  it('shows every call, with what is read, what comes from the cache, what it costs and how long the tools take', () => {
    const c = render(<CostExplorerView explorer={COST}/>).container; expect(c.textContent).toContain('示意資料');
    expect(rows(c)).toEqual(['1 | 0.0 | look | 大模型 | 1,200 | 0 | 100 | 170 | 2.2 | 4.0（look up a、look up b）', '2 | 6.2 | decide | 大模型 | 1,800 | 0 | 100 | 230 | 2.8 | 3.0（write w）', '3 | 12.0 | answer | 大模型 | 2,000 | 0 | 200 | 300 | 4.0 | 沒有工具']);
    expect(live(c)).toContain('「two lookups, a write, a hard answer」：做完，答案正確。'); expect(live(c)).toContain('呼叫 3 次，讀進 5,000 個 token（其中 0 個從快取讀），寫出 400 個，共花 700 點。'); expect(live(c)).toContain('共 16.0 秒：模型讀輸入 5.0 秒，產生輸出 4.0 秒，等工具 7.0 秒。');
  });
  it('changing one setting at a time: the table says what each would do, and the page does it', () => {
    const c = render(<CostExplorerView explorer={COST}/>).container;
    expect(rows(c, 1)).toEqual(['現在這個設定 | 做完，答案正確 | 3 | 700 | 16.0', '開啟提示快取 | 做完，答案正確 | 3 | 480 | 13.3', '改成：簡單的步驟用小模型，難的用大模型 | 做完，答案正確 | 3 | 418 | 12.6', '改成：每一步都用小模型 | 做完，答案正確 | 5 | 810 | 20.9', '工具改成一個一個執行 | 做完，答案正確 | 3 | 700 | 18.0', '不核對答案 | 做完，答案正確 | 3 | 700 | 16.0']);
    expect(rows(c, 2)).toEqual(['one call | 做完，答案正確 | 1 | 170 | 2.2', 'look it up, then answer | 做完，答案正確 | 2 | 430 | 7.8', 'two lookups, a write, a hard answer | 做完，答案正確 | 3 | 700 | 16.0', 'somebody has to answer | 做完，答案正確 | 2 | 360 | 79.6']); expect(c.textContent).toContain('做完而且正確的有 4／4 件，共 1,660 點，最慢的一件 79.6 秒。');
    press('提示快取', '開'); expect(live(c)).toContain('讀進 5,000 個 token（其中 3,000 個從快取讀），寫出 400 個，共花 480 點。'); expect(live(c)).toContain('共 13.3 秒：模型讀輸入 2.3 秒，產生輸出 4.0 秒，等工具 7.0 秒。'); expect(rows(c)[1]).toContain('1,800 | 1,200 | 100 | 137'); expect(rows(c, 1)[1]).toBe('關掉提示快取 | 做完，答案正確 | 3 | 700 | 16.0');
    press('同一步的工具', '一個一個執行'); expect(live(c)).toContain('共 15.3 秒'); expect(rows(c)[0]).toContain('6.0（look up a、look up b）');
  });
  it('a small model on a hard step: wrong and cheap without a check, done again with it', () => {
    const c = render(<CostExplorerView explorer={COST}/>).container; press('用哪一種模型', '每一步都用小模型');
    expect(live(c)).toContain('做完，答案正確。小模型在「decide」做錯了，程式核對後，從那一步重做，多呼叫 2 次。'); expect(rows(c).slice(3)).toEqual(['4 | 11.1 | decide（重做） | 大模型 | 1,800 | 0 | 100 | 230 | 2.8 | 3.0（write w）', '5 | 16.9 | answer（重做） | 大模型 | 2,000 | 0 | 200 | 300 | 4.0 | 沒有工具']);
    press('答案出來以後', '不核對'); expect(live(c)).toContain('做完，但答案是錯的。小模型在「decide」做錯了，沒有人核對，錯的答案就送出去了。'); expect(live(c)).toContain('共花 280 點。'); expect(rows(c)).toHaveLength(3);
    expect(rows(c, 2)[2]).toBe('two lookups, a write, a hard answer | 做完，但答案是錯的 | 3 | 280 | 11.1'); expect(c.textContent).toContain('做完而且正確的有 3／4 件');
  });
  it('a limit stops the task where it is, and the page says where', () => {
    const c = render(<CostExplorerView explorer={COST}/>).container; press('回合上限', '2 次'); expect(live(c)).toContain('到了回合上限，沒做完（停在「answer」）。'); expect(rows(c)).toHaveLength(2); expect(c.textContent).toContain('做完而且正確的有 3／4 件');
    press('回合上限', '8 次'); press('預算上限', '200 點'); expect(live(c)).toContain('到了預算上限，沒做完（停在「decide」）。'); expect(live(c)).toContain('共花 170 點。');
  });
  it('a cache that has run out, because a tool took too long', () => {
    const c = render(<CostExplorerView explorer={COST}/>).container; press('任務', 'somebody has to answer'); press('提示快取', '開'); expect(rows(c)).toEqual(['1 | 0.0 | ask | 大模型 | 1,200 | 0 | 100 | 200 | 2.2 | 75.0（ask somebody）', '2 | 77.2 | answer | 大模型 | 1,400 | 0 | 100 | 225 | 2.4 | 沒有工具']); expect(live(c)).toContain('共花 425 點。');
  });
  it('one call at a time', () => {
    const c = render(<CostExplorerView explorer={COST}/>).container, start = c.innerHTML; fireEvent.click(button('從頭看')); expect(rows(c)).toHaveLength(1); expect(live(c)).toBe('第 1 次呼叫，共 3 次：「look」，大模型，費用 170 點。'); fireEvent.click(button('下一步')); expect(rows(c)).toHaveLength(2); fireEvent.click(button('上一步')); expect(rows(c)).toHaveLength(1);
    fireEvent.click(button('全部顯示')); expect(c.innerHTML).toBe(start);
  });
  it('the reset puts back every control, whichever was changed', () => {
    const c = render(<CostExplorerView explorer={COST}/>).container, start = c.innerHTML;
    for (const group of screen.getAllByRole('group').map(g => g.getAttribute('aria-label')).filter(g => g !== null)) for (const name of within(screen.getByRole('group', { name: group })).getAllByRole('button').map(b => b.textContent!)) { press(group, name); fireEvent.click(button('恢復預設設定')); expect(c.innerHTML, `${group} ${name}`).toBe(start); }
    press('任務', 'one call'); press('預算上限', '500 點'); fireEvent.click(button('從頭看')); fireEvent.click(button('恢復預設設定')); expect(c.innerHTML).toBe(start);
  });
  it('lists the steps with their tools as text, and only offers the switches the lesson names', () => {
    const c = render(<CostExplorerView explorer={{ ...COST, switches: ['cache'] }}/>).container, list = [...c.querySelectorAll('details li')].map(l => l.textContent); expect(list[1]).toBe('decide：模型寫出 100 個 token；小模型做這一步會出錯。接著用：write w（3 秒，結果 100 個 token，不能和別的同時做）。'); expect(list[2]).toBe('answer：模型寫出 200 個 token。沒有工具。');
    expect(screen.queryByRole('group', { name: '用哪一種模型' })).toBeNull(); expect(screen.queryByRole('group', { name: '回合上限' })).toBeNull(); expect(screen.getByRole('group', { name: '提示快取' })).toBeTruthy(); expect(rows(c, 1)).toHaveLength(2);
  });
});

const content: AgentLessonContent = { costs: [COST], exercises: [] };
describe('what can be asked about it', () => {
  const value = (q: object) => agentValue({ explorer: 'cost', case: 'hard', ...q } as AgentQuery, content);
  it('counts calls, tokens, points and seconds, and looks at one call', () => {
    expect([value({ of: 'cost-calls', settings: { pick: 'small' } }), value({ of: 'cost-cost', settings: { pick: 'small' } }), value({ of: 'cost-seconds', settings: { pick: 'small' } }), value({ of: 'cost-redone', settings: { pick: 'small' } }), value({ of: 'cost-input' }), value({ of: 'cost-output' }), value({ of: 'cost-cached', settings: { cache: true } }),
      value({ of: 'cost-read' }), value({ of: 'cost-write' }), value({ of: 'cost-wait', settings: { tools: 'serial' } })]).toEqual([5, 810, 20.9, 2, 5000, 400, 3000, 5, 4, 9]);
    expect([value({ of: 'cost-call-tier', call: 2, settings: { pick: 'mixed' } }), value({ of: 'cost-call-input', call: 3 }), value({ of: 'cost-call-cached', call: 3, settings: { pick: 'mixed', cache: true } }), value({ of: 'cost-call-cost', call: 2 })]).toEqual(['大模型', 2000, 1200, 230]);
    expect([value({ of: 'cost-end' }), value({ of: 'cost-end', settings: { pick: 'small', check: false } }), value({ of: 'cost-end', settings: { rounds: 2 } }), value({ of: 'cost-stop' }), value({ of: 'cost-stop', settings: { rounds: 2 } }), value({ of: 'cost-stop', settings: { budget: 200 } })]).toEqual(['做完，答案正確', '做完，但答案是錯的', '到了回合上限，沒做完', '沒有停', 'answer', 'decide']);
    expect([value({ of: 'cost-right' }), value({ of: 'cost-right', settings: { rounds: 2 } }), value({ of: 'cost-total' }), value({ of: 'cost-total', settings: { pick: 'mixed' } })]).toEqual([4, 3, 1660, 802]);
  });
  it('says what is not there or not offered', () => {
    expect(() => value({ of: 'cost-end', explorer: 'x' })).toThrow('no cost x'); expect(() => value({ of: 'cost-end', case: 'x' })).toThrow('no case x'); expect(() => value({ of: 'cost-call-cost', call: 9 })).toThrow('no call 9');
    expect(() => value({ of: 'cost-end', settings: { rounds: 4 } })).toThrow('rounds 4 is not offered by cost'); expect(() => value({ of: 'cost-end', settings: { budget: 100 } })).toThrow('budget 100 is not offered by cost');
  });
  it('is checked with the rest of the lesson', () => { expect(agentExplorers(content).map(x => x.id)).toEqual(['cost']); expect(agentContentProblems(content)).toEqual([]); expect(agentContentProblems({ ...content, costs: [{ ...COST, case: 'x' }] }).join()).toContain('cost cost: no case x'); });
});

const words = { title: 't', statement: 's', hints: ['h'], explanation: 'e' };
const DESIGN: AgentExercise = { ...words, id: 'd', kind: 'design', task: { of: 'cost', data: COST_DATA, rounds: COST.rounds, budgets: COST.budgets, cost: 1500, seconds: 79 }, answer: { cache: 'no', pick: 'mixed', tools: 'parallel', check: 'yes', rounds: '5', budget: '1500' }, mistakes: [
  { answer: { cache: 'no', pick: 'big', tools: 'parallel', check: 'yes', rounds: '5', budget: '1500' }, why: 'w' }, { answer: { cache: 'no', pick: 'small', tools: 'parallel', check: 'no', rounds: '5', budget: '1500' }, why: 'w' },
  { answer: { cache: 'no', pick: 'mixed', tools: 'parallel', check: 'yes', rounds: '2', budget: '1500' }, why: 'w' }, { answer: { cache: 'no', pick: 'mixed', tools: 'parallel', check: 'yes', rounds: '5', budget: '200' }, why: 'w' }] };
const every = (e: AgentExercise) => designFields((e as Extract<AgentExercise, { kind: 'design' }>).task).reduce<Record<string, string>[]>((list, f) => list.flatMap(v => f.options.map(o => ({ ...v, [f.id]: o.value }))), [{}]);
describe('a design of the settings', () => {
  it('is tried out on every case, and any that does it passes', () => {
    expect(agentContentProblems({ ...content, exercises: [DESIGN] })).toEqual([]); const ok = every(DESIGN).filter(a => checkAgentAnswer(DESIGN, a).ok); expect(every(DESIGN)).toHaveLength(2 * 3 * 2 * 2 * 4 * 4); expect(ok.length).toBeGreaterThan(1); expect(ok).toContainEqual((DESIGN as Extract<AgentExercise, { kind: 'design' }>).answer);
    expect(ok.every(a => a.pick !== 'big' && Number(a.rounds) >= 3 && Number(a.budget) >= 500)).toBe(true);
  });
  it('says what each mistake does wrong', () => {
    const said = (m: number) => checkAgentAnswer(DESIGN, (DESIGN as Extract<AgentExercise, { kind: 'design' }>).mistakes[m].answer).messages.join(' ');
    expect(said(0)).toContain('全部的任務共花 1,660 點，超過 1,500 點。'); expect(said(1)).toContain('「two lookups, a write, a hard answer」做完，但答案是錯的。'); expect(said(2)).toContain('到了回合上限，沒做完（停在「answer」）'); expect(said(3)).toContain('到了預算上限，沒做完（停在「decide」）');
    expect(checkAgentAnswer(DESIGN, {}).messages).toHaveLength(6); expect(checkAgentAnswer(DESIGN, { cache: 'no' }).messages).toContain('還沒有選「用哪一種模型」。');
  });
  it('refuses a design that asks for nothing it can give, and a mistake that passes', () => {
    const task = (DESIGN as Extract<AgentExercise, { kind: 'design' }>).task; if (task.of !== 'cost') throw new Error('cost');
    expect(agentContentProblems({ ...content, exercises: [{ ...DESIGN, task: { ...task, rounds: [] } } as AgentExercise] }).join()).toContain('something to choose from'); expect(agentContentProblems({ ...content, exercises: [{ ...DESIGN, task: { ...task, cost: 5000, seconds: 500 } } as AgentExercise] }).join()).toContain('passes the check');
  });
  it('shows what the design has to do, as text, and the fields as menus', () => {
    const { container } = render(<AgentExerciseBox exercise={DESIGN}/>); expect(container.textContent).toContain('每一件任務都要做完而且答案正確。全部的任務合起來最多花 1,500 點，最慢的一件最多 79 秒：'); expect(container.textContent).toContain('one call：1 步');
    expect(container.querySelectorAll('select')).toHaveLength(6);
  });
});
