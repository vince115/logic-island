// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { ContextExplorerView } from '@/components/curriculum/context-explorer';
import { LLM11 } from '@/content/curriculum/content/LLM11';
import { llmContentProblems, llmQueryValue, type LlmQuery } from '@/lib/llm/lesson';

/* ENG-LLM-E: context-explorer.tsx on LLM11's own data, and the questions a lesson may ask of it. */
afterEach(cleanup);
const show = (id: string) => render(<ContextExplorerView explorer={LLM11.llm!.contexts!.find(e => e.id === id)!}/>).container;
const live = (c: HTMLElement) => c.querySelector('.note[aria-live="polite"], [class*="note"][aria-live="polite"]')!.textContent!;
const press = (group: string, name: string) => fireEvent.click(within(screen.getByRole('group', { name: group })).getByRole('button', { name }));
const next = (times: number) => { for (let i = 0; i < times; i++) fireEvent.click(screen.getByRole('button', { name: /下一/ })); };

it('says what is sent, that it does not fit, and what the model can no longer see', () => {
  const c = show('llm11-c-party'); expect(c.textContent).toContain('不是任何模型的輸出'); expect(live(c)).toContain('第 1 輪送出 40 個 token，最多可以送 160 個。放得下。');
  next(4); expect(live(c)).toContain('第 5 輪送出 167 個 token，最多可以送 160 個。放不下，這次呼叫會失敗。');
  next(3); press('放不下時怎麼做', '截斷'); expect(live(c)).toContain('「有同學對花生過敏」（第 1 輪說的）：模型看不到了。「鑰匙是 B12 號」（第 3 輪說的）：模型看不到了。');
  press('放不下時怎麼做', '摘要'); expect(live(c)).toContain('花生過敏」（第 1 輪說的）：模型看得到。'); expect(c.textContent).toContain('摘要（第 1 到 5 輪）：'); expect(screen.getAllByRole('cell', { name: '只剩摘要' })).toHaveLength(5);
  press('放不下時怎麼做', '檢索'); expect(live(c)).toContain('B12 號」（第 3 輪說的）：模型看得到。'); expect(screen.getAllByRole('cell', { name: '原文送出' })).toHaveLength(3); expect(screen.getAllByRole('cell', { name: '沒有送出' })).toHaveLength(4);
});
it('the cache: what is read, in the order of the prompt', () => {
  const c = show('llm11-k-rules'); expect(live(c)).toContain('第 2 次送出 1,420 個 token，命中 0 個。第一個部分就不同'); expect(live(c)).toContain('6 次合計：送出 9,960 個，費用等於不用快取時的 12,450 個。');
  press('提示怎麼排', '會變的放最後面'); expect(live(c)).toContain('命中 1,240 個'); expect(within(screen.getByRole('list', { name: '這一次的提示' })).getAllByRole('listitem').map(l => l.textContent)).toEqual(['規則與館藏說明1,200命中', '第 1 輪問題40命中', '第 1 輪回答120重新計算', '這次的問題40重新計算', '現在的時間20重新計算']);
});
it.each([['llm11-c-party', ['放不下時怎麼做', '上下文的上限（token）']], ['llm11-k-rules', ['提示怎麼排']]] as const)('%s: every setting, changed alone, goes back with the reset', (id, groups) => {
  const c = show(id), start = c.innerHTML, reset = () => fireEvent.click(screen.getByRole('button', { name: '恢復預設設定' }));
  for (const group of groups) for (const b of within(screen.getByRole('group', { name: group })).getAllByRole('button').map(b => b.textContent!)) { press(group, b); reset(); expect(c.innerHTML, `${group} ${b}`).toBe(start); }
  next(2); expect(c.innerHTML).not.toBe(start); reset(); expect(c.innerHTML).toBe(start);
});
it('refuses questions the data cannot answer', () => {
  const ask = (q: LlmQuery) => () => llmQueryValue(q, LLM11.llm!); expect(llmContentProblems(LLM11.llm!)).toEqual([]);
  expect(ask({ of: 'context-input', explorer: 'llm11-c-party', turn: 9, strategy: 'all' })).toThrow('no turn 9'); expect(ask({ of: 'context-input', explorer: 'llm11-c-party', turn: 1, strategy: 'all', limit: 5 })).toThrow('5 is not offered');
  expect(ask({ of: 'context-facts', explorer: 'llm11-c-party', turn: 8, strategy: 'all' })).toThrow('nothing is sent'); expect(ask({ of: 'context-over', explorer: 'llm11-k-rules' })).toThrow('no conversation'); expect(ask({ of: 'cache-hit', explorer: 'llm11-k-rules', order: 'end', turn: 7 })).toThrow('no request 7');
});
