// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { AgentExerciseBox } from '@/components/curriculum/agent-exercise';
import { StateGraphExplorerView } from '@/components/curriculum/state-graph-explorer';
import type { GraphExplorer } from '@/lib/agent/graph';
import { agentContentProblems, agentExplorers, agentValue, checkAgentAnswer, designFields, type AgentExercise, type AgentLessonContent, type AgentQuery } from '@/lib/agent/lesson';
import { GRAPH } from './support/agent-fixture';

/* AE2 `graph` in a lesson: what a learner can do with it, what a question can ask about it, and where to save as an exercise. */
afterEach(cleanup);
const BACK: GraphExplorer = { ...GRAPH, id: 'back', switches: ['from'] }, WALK: GraphExplorer = { ...GRAPH, id: 'walk', switches: [] };
const live = (c: HTMLElement) => c.querySelector('[aria-live="polite"]')!.textContent!, button = (name: string | RegExp) => screen.getByRole('button', { name }), press = (group: string, name: string) => fireEvent.click(within(screen.getByRole('group', { name: group })).getByRole('button', { name }));
const rows = (c: HTMLElement) => [...c.querySelectorAll('table tbody tr')].map(r => [...r.children].map(d => d.textContent).join(' | ')), state = (c: HTMLElement) => [...c.querySelectorAll('[data-graph-state] li')].map(l => l.textContent);
const pick = (name: string, value: string) => fireEvent.change(screen.getByLabelText(name), { target: { value } });

describe('StateGraphExplorerView', () => {
  it('shows the way, what each step writes and why the next one is next', () => {
    const c = render(<StateGraphExplorerView explorer={WALK}/>).container; expect(c.textContent).toContain('示意資料'); expect(rows(c)).toHaveLength(6); expect(rows(c)[0]).toBe('1 | read it | want：A | 接著「ask the price」');
    expect(rows(c)[1]).toBe('2 | ask the price | price：90、tried 多了「A 90」 | price 90 大於 budget 80，去「take a cheaper one」'); expect(rows(c)[3]).toContain('price 70 沒有超過 budget 80，去「order it」'); expect(rows(c)[5]).toContain('結束');
    expect(state(c)).toEqual(['budget：80', 'want：B', 'price：70', 'tried：A 90、B 70', 'state：told']); expect(live(c)).toContain('走了 6 步，34 秒，160 個 token。'); expect(live(c)).toContain('在外面做的事：an order 1 次、a mail 1 次。'); expect(screen.queryByRole('group', { name: '存檔' })).toBeNull(); expect(screen.queryByRole('combobox')).toBeNull();
    press('狀況', 'never'); expect(rows(c)[5]).toContain('已經是第 3 次，去「ask somebody」'); expect(live(c)).toContain('在外面沒有做任何事。');
  });
  it('one step at a time, with the state as it is then', () => {
    const c = render(<StateGraphExplorerView explorer={WALK}/>).container, start = c.innerHTML; fireEvent.click(button('從頭看')); expect(rows(c)).toHaveLength(1); expect(state(c)).toEqual(['budget：80', 'want：A', 'price：還沒有', 'tried：還沒有', 'state：還沒有']); expect(live(c)).toBe('第 1 步，共 6 步：「read it」。');
    fireEvent.click(button('下一步')); expect(state(c)[3]).toBe('tried：A 90'); fireEvent.click(button('上一步')); expect(rows(c)).toHaveLength(1); fireEvent.click(button('全部顯示')); expect(c.innerHTML).toBe(start); press('狀況', 'plenty'); fireEvent.click(button('恢復預設設定')); expect(c.innerHTML).toBe(start);
  });
  it('falls over where the learner says, and goes on from what was saved', () => {
    const c = render(<StateGraphExplorerView explorer={GRAPH}/>).container, start = c.innerHTML; expect([...screen.getByLabelText<HTMLSelectElement>('程式在哪裡當掉').options].map(o => o.text)).toEqual(['不會當掉', '第 1 步「read it」做完，還沒存檔', '第 2 步「ask the price」做完，還沒存檔', '第 3 步「take a cheaper one」做完，還沒存檔', '第 4 步「ask the price」做完，還沒存檔', '第 5 步「order it」做完，還沒存檔', '第 6 步「send a mail」做完，還沒存檔']);
    pick('程式在哪裡當掉', '5'); expect(rows(c)).toHaveLength(8); expect(rows(c)[4]).toContain('程式當掉，這一步沒有存檔'); expect(rows(c)[5]).toBe('重新啟動：讀回第 4 步之後的存檔，從「order it」接著做。'); expect(rows(c)[6]).toContain('order it（重做）'); expect(live(c)).toContain('重做了 1 步'); expect(live(c)).toContain('an order 2 次（多了 1 次）');
    press('冪等鍵', '重做時帶同一把鍵'); expect(live(c)).not.toContain('多了'); expect(rows(c)[6]).toContain('對方認得這把鍵，沒有再做一次'); press('存檔', '不存檔'); expect(rows(c)[5]).toBe('重新啟動：沒有存檔，從頭開始。'); expect(live(c)).toContain('重做了 5 步');
    // Another case has other steps: the fall is taken back.
    press('狀況', 'plenty'); expect(screen.getByLabelText<HTMLSelectElement>('程式在哪裡當掉').value).toBe('0'); fireEvent.click(button('恢復預設設定')); expect(c.innerHTML).toBe(start);
  });
  it('goes back to a saved step, with one thing changed', () => {
    const c = render(<StateGraphExplorerView explorer={BACK}/>).container, start = c.innerHTML; expect(screen.queryByLabelText('改掉什麼')).toBeNull(); pick('回到哪一個存檔', '1'); expect(rows(c)[6]).toBe('回到第 1 步之後的存檔，從「ask the price」再走一次。'); expect(rows(c)).toHaveLength(7 + 5); expect(live(c)).toContain('an order 2 次');
    pick('改掉什麼', 'more'); expect(rows(c)[6]).toBe('回到第 1 步之後的存檔，改成「a budget of 95」，從「ask the price」再走一次。'); expect(rows(c)).toHaveLength(7 + 3); expect(state(c)[0]).toBe('budget：95'); pick('回到哪一個存檔', '-1'); expect(screen.queryByLabelText('改掉什麼')).toBeNull(); expect(c.innerHTML).toBe(start);
    pick('回到哪一個存檔', '6'); expect(rows(c).at(-1)).toBe('回到第 6 步之後的存檔：後面沒有步驟，什麼都不會做。'); pick('回到哪一個存檔', '0'); expect(rows(c)[6]).toBe('回到最前面的存檔，從「read it」再走一次。');
  });
  it('draws the graph as a list: what each step does, and where it can go', () => {
    const c = render(<StateGraphExplorerView explorer={WALK}/>).container, list = [...c.querySelectorAll('details li')].map(l => l.textContent); expect(list[1]).toBe('ask the price（工具，10 秒）。price 沒有超過 budget，去「order it」；超過，去「take a cheaper one」；第 3 次還是超過，去「ask somebody」。'); expect(list[3]).toBe('order it（工具，3 秒）。在外面做的事：an order。接著「send a mail」。'); expect(list[4]).toContain('接著結束。');
  });
});

const SAVE: AgentExercise = { id: 'd', title: 't', statement: 's', hints: ['h'], explanation: 'e', kind: 'design', task: { of: 'saving', data: GRAPH, case: 'once', saves: 2, seconds: 15 }, answer: { 'save.read': 'no', 'save.price': 'yes', 'save.cheaper': 'no', 'save.order': 'no', 'save.mail': 'no', 'key.order': 'yes', 'key.mail': 'yes' }, mistakes: [{ answer: {}, why: 'w' }] };
const content: AgentLessonContent = { flows: [GRAPH, BACK], exercises: [SAVE] };
describe('what can be asked about it', () => {
  const value = (q: object) => agentValue({ explorer: 'gr', case: 'once', ...q } as AgentQuery, content);
  it('counts, and looks at one step', () => {
    expect([value({ of: 'graph-steps' }), value({ of: 'graph-seconds' }), value({ of: 'graph-tokens' }), value({ of: 'graph-again', settings: { crash: 4 } }), value({ of: 'graph-doubled', settings: { crash: 5 } }), value({ of: 'graph-times', node: 'price' })]).toEqual([6, 34, 160, 1, 1, 2]);
    expect([value({ of: 'graph-end' }), value({ of: 'graph-end', case: 'never' }), value({ of: 'graph-next', step: 2 }), value({ of: 'graph-next', step: 6 }), value({ of: 'graph-value', field: 'price', step: 2 }), value({ of: 'graph-value', field: 'price' }), value({ of: 'graph-value', field: 'tried' })]).toEqual(['send a mail', 'ask somebody', 'take a cheaper one', '結束', 90, 70, 'A 90、B 70']);
    expect(value({ of: 'graph-end', explorer: 'back', settings: { from: 1, change: 'more' } })).toBe('send a mail');
  });
  it('says what is not there', () => { expect(() => value({ of: 'graph-steps', explorer: 'x' })).toThrow('no graph x'); expect(() => value({ of: 'graph-next', step: 9 })).toThrow('no step 9'); expect(() => value({ of: 'graph-value', field: 'state', step: 1 })).toThrow('state is not set'); expect(() => value({ of: 'graph-times', node: 'x' })).toThrow('no step x'); });
  it('is checked with the rest of the lesson', () => { expect(agentExplorers(content).map(x => x.id)).toEqual(['gr', 'back']); expect(agentContentProblems(content)).toEqual([]); expect(agentContentProblems({ ...content, flows: [{ ...GRAPH, case: 'x' }, BACK] }).join()).toContain('graph gr: no case x'); });
});
describe('where to save, as an exercise', () => {
  const check = (change: Record<string, string>) => checkAgentAnswer(SAVE, { ...(SAVE as { answer: Record<string, string> }).answer, ...change }).messages;
  it('asks about every step on the way, and about a key for those that do something outside', () => { expect(designFields((SAVE as { task: Parameters<typeof designFields>[0] }).task).map(f => [f.id, f.label])).toEqual([['save.read', '「read it」之後（4 秒）'], ['save.price', '「ask the price」之後（10 秒）'], ['save.cheaper', '「take a cheaper one」之後（5 秒）'], ['save.order', '「order it」之後（3 秒）'], ['save.mail', '「send a mail」之後（2 秒）'], ['key.order', '「order it」帶冪等鍵'], ['key.mail', '「send a mail」帶冪等鍵']]); });
  it('takes whatever works', () => { expect(check({})).toEqual([]); });
  it('says what would go wrong', () => {
    expect(checkAgentAnswer(SAVE, {}).messages).toHaveLength(7); expect(check({ 'save.price': 'no' })).toEqual(['最糟的時候要重做 34 秒，超過 15 秒。']); expect(check({ 'key.mail': 'no' })).toEqual(['程式在「send a mail」做完、還沒存檔時當掉，會再做一次：a mail。']); expect(check({ 'save.read': 'yes' })).toEqual(['一共存了 3 次，超過 2 次。']);
  });
  it('says so on the page', () => { const c = render(<AgentExerciseBox exercise={SAVE}/>).container; expect(c.textContent).toContain('不管在哪一步當掉，最多重做 15 秒，外面的事都不能做兩次。最多存檔 2 次：'); expect(c.querySelectorAll('select')).toHaveLength(7); });
  it('a design without any answer is found out', () => { expect(agentContentProblems({ flows: [GRAPH], exercises: [{ ...SAVE, task: { of: 'saving', data: GRAPH, case: 'once', saves: 0, seconds: 1 } } as AgentExercise] }).length).toBeGreaterThan(0); });
});
