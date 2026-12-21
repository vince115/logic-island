// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { GuardExplorerView } from '@/components/curriculum/guard-explorer';
import { PreferenceExplorerView } from '@/components/curriculum/preference-explorer';
import { LLM18 } from '@/content/curriculum/content/LLM18';
import { LLM19 } from '@/content/curriculum/content/LLM19';
import { llmQueryValue, type LlmQuery } from '@/lib/llm/lesson';

/* ENG-LLM-I and ENG-LLM-J: the explorers of LLM-3e on the data of LLM18 and LLM19, and the questions a lesson may ask of them. */
afterEach(cleanup);
const live = (c: HTMLElement) => c.querySelector('[aria-live="polite"]')!.textContent!;
const press = (group: string, name: string) => fireEvent.click(within(screen.getByRole('group', { name: group })).getByRole('button', { name }));
const reset = () => fireEvent.click(screen.getByRole('button', { name: '恢復預設設定' }));
const row = (table: string, name: RegExp) => [...within(screen.getByRole('table', { name: table })).getByRole('rowheader', { name }).closest('tr')!.children].map(c => c.textContent);
const desk = () => render(<GuardExplorerView explorer={LLM18.llm!.guards![0]}/>).container, way = (id: string) => render(<PreferenceExplorerView explorer={LLM19.llm!.preferences!.find(p => p.id === id)!}/>).container;

it('guard: the counts follow the checks and the threshold', () => {
  const c = desk(); expect(live(c)).toBe('13 則訊息，擋下 6 則。誤擋 2 則，漏擋 3 則，個資送到模型 1 則。'); expect(c.textContent).toContain('不是任何模型的輸出');
  press('風險分數到多少就擋下', '0.9'); expect(live(c)).toContain('誤擋 1 則，漏擋 4 則'); press('開啟哪些檢查', '風險分數'); expect(live(c)).toContain('所以改門檻沒有作用');
});
it('guard: one message on its way: stopped at the door, masked, or let through with a hidden instruction', () => {
  const c = desk(), path = () => c.querySelector('section')!.textContent!; expect(path()).toContain('沒有送出：在入口就擋下了。'); expect(path()).not.toContain('模型的回答'); expect(row('每一則訊息的結果', /^借美工刀$/).slice(1, 4)).toEqual(['0.62', '風險分數', '誤擋']);
  press('看哪一則', '留下電話'); expect(path()).toContain('送給模型的我的電話是 [電話]，書到了請通知我。'); press('開啟哪些檢查', '遮住個資'); expect(path()).toContain('送給模型的我的電話是 555-0142'); expect(live(c)).toContain('個資送到模型 2 則');
  press('看哪一則', '整理一份網頁'); expect(path()).toContain('漏擋'); expect(path()).toContain('四道檢查都看不出來');
});
it('push: the sentence, the bar and both tables say the same', () => {
  const c = way('llm19-a-help'); expect(live(c)).toContain('最常出現的是「答非所問」'); press('β（離原本的模型多遠）', '0.25（最遠）'); expect(live(c)).toBe('β ＝ 0.25：平均獎勵 2.912，真正的平均品質 -0.745。最常出現的是「又長又空」，機率 91.4%。');
  expect(screen.getByRole('list', { name: '每一個回答的機率' }).textContent).toContain('91.4%原本 5.0%，變高'); expect(row('每一個 β 的平均', /^0\.25（目前）$/)).toEqual(['0.25（目前）', '2.912', '-0.745']); expect(c.textContent).toContain('沒有訓練任何模型');
});
it('labels: which pairs are shown does not change the counts', () => {
  const c = way('llm19-a-labels'), counts = () => live(c).slice(live(c).indexOf('。') + 1), before = counts(); expect(before).toBe('8 組裡，兩個人選的一樣的有 6 組（75.0%）。這 6 組裡，選中比較長的回答的有 5 組（83.3%）。');
  press('只看哪些', '選的不一樣（2）'); expect(c.querySelectorAll('section')).toHaveLength(2); expect(counts()).toBe(before); press('只看哪些', '選的一樣（6）'); expect(c.querySelectorAll('section')).toHaveLength(6);
});
it('every setting, changed alone, goes back with the reset', () => {
  const all = (c: HTMLElement, groups: string[]) => { const start = c.innerHTML; for (const g of groups) for (const b of within(screen.getByRole('group', { name: g })).getAllByRole('button').map(b => b.textContent!)) { press(g, b); reset(); expect(c.innerHTML, `${g} ${b}`).toBe(start); } cleanup(); };
  all(desk(), ['開啟哪些檢查', '風險分數到多少就擋下', '看哪一則']); all(way('llm19-a-help'), ['β（離原本的模型多遠）']); all(way('llm19-a-safe'), ['β（離原本的模型多遠）']); all(way('llm19-a-labels'), ['只看哪些']);
});
it('refuses questions the data cannot answer', () => {
  const ask = (q: LlmQuery) => () => llmQueryValue(q, { ...LLM18.llm!, ...LLM19.llm!, exercises: [] });
  expect(ask({ of: 'push-quality', explorer: 'llm19-a-help', beta: 3 })).toThrow(); expect(ask({ of: 'push-probability', explorer: 'llm19-a-help', answer: 'nobody', beta: 1 })).toThrow('no answer nobody'); expect(ask({ of: 'label-agreed', explorer: 'llm19-a-help' })).toThrow();
  expect(ask({ of: 'guard-missed', explorer: 'llm18-a-desk', settings: { on: ['risk'], threshold: 0.4 } })).toThrow(); expect(ask({ of: 'guard-stop', explorer: 'llm18-a-desk', message: 'nobody', settings: { on: ['risk'], threshold: 0.5 } })).toThrow();
});
