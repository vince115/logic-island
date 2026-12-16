// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { LLM08 } from '@/content/curriculum/content/LLM08';
import { ChatExplorerView } from '@/components/curriculum/chat-explorer';
import { llmContentProblems, llmQueryValue, type LlmQuery } from '@/lib/llm/lesson';

/* ENG-LLM-C: the three views of chat-explorer.tsx, on LLM08's own data, and the questions a lesson may ask of them. */
afterEach(cleanup);
const chats = LLM08.llm!.chats!, show = (id: string) => render(<ChatExplorerView explorer={chats.find(c => c.id === id)!}/>).container;
const live = (c: HTMLElement) => c.querySelector('[aria-live="polite"]')!.textContent!;
const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const tokens = () => within(screen.getByRole('list')).getAllByRole('listitem').map(li => li.textContent!);

describe('a chat as tokens', () => {
  it('counts the marks and what is scored, and says that the template is for teaching', () => {
    const c = show('llm08-t-chat'); expect(c.textContent).toContain('模板是教學用的'); expect(c.textContent).toContain('用錯模板，結果會變差');
    expect(live(c)).toBe('共 39 個 token：標記 10 個，文字 29 個。微調時計分的有 12 個。'); expect(tokens()).toHaveLength(39);
    expect(tokens().filter(t => t.includes('計分'))).toHaveLength(12); expect(tokens().at(-1)).toBe('<|end|>標記・計分');
  });
  it('another template changes the marks only; the opening mark can be added when the assistant is next; reset goes back', () => {
    const c = show('llm08-t-chat'), open = screen.getByRole('checkbox') as HTMLInputElement; expect(open.disabled).toBe(true);
    press('乙式'); expect(live(c)).toContain('共 39 個 token'); expect(c.querySelector('pre')!.textContent).toContain('[讀者]幾點關門？[完]');
    press('2 則'); expect(open.disabled).toBe(false); fireEvent.click(open); expect(live(c)).toContain('共 20 個 token'); expect(tokens().at(-1)).toBe('[館員]標記');
    press('3 則'); expect(open.checked).toBe(false); press('恢復預設設定'); expect(live(c)).toContain('共 39 個 token'); expect(tokens()[0]).toBe('<|system|>標記');
  });
  it('a mark typed by a person is ordinary characters, and the page does not claim more than that', () => {
    const c = show('llm08-t-typed'); expect(live(c)).toBe('共 22 個 token：標記 2 個，文字 20 個。微調時計分的有 0 個。');
    expect(tokens().filter(t => t.includes('標記'))).toEqual(['<|user|>標記', '<|end|>標記']); expect(c.textContent).toContain('擋不住用普通的話影響模型');
  });
});
it('two answers to one prompt, both the course\'s own', () => {
  const c = show('llm08-c-answers'); expect(c.textContent).toContain('不是任何模型的輸出'); expect(screen.getAllByRole('region').map(r => r.getAttribute('aria-label'))).toEqual(['基礎模型的樣子', '指令模型的樣子']);
  press('要求翻譯'); expect(live(c)).toContain('Please be quiet.');
});
it('a set of instructions: the repeated, the unanswered, and the shares before and after', () => {
  const c = show('llm08-d-desk'), rows = () => within(screen.getByRole('table')).getAllByRole('row').slice(1).map(r => r.textContent!);
  expect(c.textContent).toContain('沒有拿來訓練任何模型'); expect(rows()).toHaveLength(12); expect(tokens()[0]).toBe('問答9 筆 · 75.0%');
  press('重複（2）'); expect(rows().map(r => r.slice(-7))).toEqual(['和第 1 筆重複', '和第 7 筆重複'].map(t => t.slice(-7))); press('沒有回答（1）'); expect(rows()[0]).toContain('（空白）沒有回答');
  press('清理之後（9）'); expect(rows()).toHaveLength(9); expect(tokens()[0]).toBe('問答7 筆 · 77.8%');
});
it('refuses questions the data cannot answer', () => {
  const ask = (q: LlmQuery) => () => llmQueryValue(q, LLM08.llm!); expect(llmContentProblems(LLM08.llm!)).toEqual([]);
  expect(ask({ of: 'chat-tokens', explorer: 'llm08-t-chat', messages: 9 })).toThrow('has 5 messages'); expect(ask({ of: 'chat-tokens', explorer: 'llm08-t-chat', messages: 3, reply: true })).toThrow('just answered');
  expect(ask({ of: 'chat-tokens', explorer: 'llm08-d-desk' })).toThrow('no template'); expect(ask({ of: 'rows-left', explorer: 'llm08-t-chat' })).toThrow('no rows'); expect(ask({ of: 'kind-share', explorer: 'llm08-d-desk', kind: '詩' })).toThrow('no row');
});
