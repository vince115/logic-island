// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LLM09 } from '@/content/curriculum/content/LLM09';
import { CallExplorerView } from '@/components/curriculum/call-explorer';
import { llmContentProblems, llmQueryValue, type LlmQuery } from '@/lib/llm/lesson';

/* ENG-LLM-C: the two views of call-explorer.tsx, on LLM09's own data, and the questions a lesson may ask of them. */
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
const calls = LLM09.llm!.calls!, show = (id: string) => render(<CallExplorerView explorer={calls.find(c => c.id === id)!}/>).container;
const live = (c: HTMLElement) => c.querySelector('[aria-live="polite"]')!.textContent!;
const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const region = (name: string) => screen.getByRole('region', { name }).textContent!;

describe('a call', () => {
  it('a cut answer changes the text, the reason, the usage and the cost together', () => {
    const c = show('llm09-c-hours'); expect(c.textContent).toContain('不是任何一家服務的'); expect(live(c)).toContain('end，模型寫完了'); expect(region('用量與費用')).toContain('輸出284 元'); expect(region('用量與費用')).toContain('這一次：0.000129 元。一萬次：1.29 元。');
    press('20'); expect(live(c)).toContain('四點半。」'); expect(live(c)).toContain('limit，到了上限'); expect(JSON.parse(region('收到的回應'))).toMatchObject({ stop_reason: 'limit', usage: { input_tokens: 17, output_tokens: 20 } }); expect(region('用量與費用')).toContain('一萬次：0.97 元');
    expect(JSON.parse(region('請求的內容'))).toMatchObject({ model: 'small', max_output_tokens: 20, stream: false }); press('大型'); expect(region('用量與費用')).toContain('一萬次：9.7 元');
    press('恢復預設設定'); expect(live(c)).toContain('還書箱全天開放。');
  });
  it('as a stream it ends with the same text, reason and usage, at every limit', () => {
    const c = show('llm09-c-hours');
    for (const limit of ['12', '20', '40']) {
      press(limit); press('一次收完'); const whole = [live(c), region('用量與費用')], usage = JSON.parse(region('收到的回應')).usage;
      press('串流'); expect(live(c)).toContain('不能確定回答是否完整'); expect(screen.queryByRole('region', { name: '用量與費用' })).toBeNull(); press(/下一步/); expect(region('收到的事件')).toBe('data: {"text":"週"}');
      press('一次顯示全部'); expect([live(c), region('用量與費用')]).toEqual(whole);
      const events = region('收到的事件').split('\n\n').map(e => JSON.parse(e.slice(6))); expect(events.at(-1).usage).toEqual(usage); expect(whole[0]).toContain(`「${events.slice(0, -1).map(e => e.text).join('')}」`);
    }
  });
  it('sends nothing, and has no field to type into', () => {
    const sent = vi.fn(); vi.stubGlobal('fetch', sent); vi.stubGlobal('XMLHttpRequest', sent); vi.stubGlobal('WebSocket', sent); vi.stubGlobal('EventSource', sent);
    for (const x of calls) { const c = show(x.id); for (const b of [...c.querySelectorAll('button')]) fireEvent.click(b); expect(c.querySelectorAll('input, textarea, [contenteditable]')).toHaveLength(0); cleanup(); }
    expect(sent).not.toHaveBeenCalled();
  });
});
describe('calling again', () => {
  const rows = () => within(screen.getByRole('table')).getAllByRole('row').slice(1).map(r => r.textContent!);
  it('waits as the server asks when that is longer, and says who decided', () => {
    const c = show('llm09-r-library'); expect(live(c)).toBe('第 3 次成功。一共花 6.2 秒，其中 5 秒在等待。');
    expect(rows()).toEqual(['10 秒429 太多請求3 秒伺服器（Retry-After）', '23.1 秒503 暫時無法服務2 秒自己的規則', '35.3 秒200 成功——']);
    press('每次一樣久'); expect(rows()[0]).toContain('3 秒伺服器'); expect(live(c)).toContain('其中 4 秒在等待');
  });
  it('gives up with the last error, never as a success', () => {
    const c = show('llm09-r-library'); press('伺服器一直壞'); expect(live(c)).toContain('失敗：試了 4 次，放棄。最後的錯誤是 500 伺服器錯誤。'); expect(live(c)).not.toContain('成功');
    press('尖峰時間'); press('2 次'); expect(live(c)).toContain('最後的錯誤是 503'); expect(live(c)).not.toContain('成功'); press('金鑰錯誤'); expect(live(c)).toContain('401 金鑰無效。請求本身有問題，不重試'); expect(rows()).toHaveLength(1);
  });
  it('a timeout may have been counted; jitter can be drawn again', () => {
    const c = show('llm09-r-library'); press('第一次逾時'); expect(live(c)).toContain('可能算兩次錢'); expect(screen.queryByRole('button', { name: '換一組隨機' })).toBeNull();
    press('伺服器一直壞'); press('退避加上隨機'); const first = live(c); press('換一組隨機'); expect(live(c)).not.toBe(first); press('恢復預設設定'); expect(live(c)).toContain('第 3 次成功');
  });
});
it('refuses questions the data cannot answer', () => {
  const ask = (q: LlmQuery) => () => llmQueryValue(q, LLM09.llm!); expect(llmContentProblems(LLM09.llm!)).toEqual([]);
  expect(ask({ of: 'call-stop', explorer: 'llm09-c-hours', limit: 7 })).toThrow('does not offer'); expect(ask({ of: 'call-cost', explorer: 'llm09-c-hours', limit: 20, model: 'x' })).toThrow('no model'); expect(ask({ of: 'call-output', explorer: 'llm09-r-library', limit: 20 })).toThrow('no answer');
  expect(ask({ of: 'retry-waited', explorer: 'llm09-r-library', server: 'busy', wait: 'jitter' })).toThrow('at random'); expect(ask({ of: 'retry-waited', explorer: 'llm09-r-library', server: 'busy', attempts: 3 })).toThrow('does not offer');
});
