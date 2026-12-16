// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { EvalsExplorerView } from '@/components/curriculum/evals-explorer';
import { LLM10 } from '@/content/curriculum/content/LLM10';
import { llmContentProblems, llmQueryValue, type LlmQuery } from '@/lib/llm/lesson';

/* ENG-LLM-D: evals-explorer.tsx on LLM10's own data, and the questions a lesson may ask of it. */
afterEach(cleanup);
const show = (id: string) => render(<EvalsExplorerView explorer={LLM10.llm!.evals!.find(e => e.id === id)!}/>).container;
const live = (c: HTMLElement) => c.querySelector('[aria-live="polite"]')!.textContent!;
const press = (group: string, name: string | RegExp) => fireEvent.click(within(screen.getByRole('group', { name: group })).getByRole('button', { name }));
const cards = () => screen.queryAllByRole('region', { name: /^情境/ });

it('counts what passes, says what changed, and that it proves nothing about prompts', () => {
  const c = show('llm10-v-sort'); expect(c.textContent).toContain('不是任何模型的輸出'); expect(c.textContent).toContain('不能證明哪一種寫法比較好');
  expect(live(c)).toBe('第 2 版：8 個情境通過 3 個。只看一項時，「格式」通過 6 個，「內容」通過 5 個。和第 1 版比：變好 3 個，變差 0 個。');
  expect(within(screen.getByRole('table')).getAllByRole('row').at(-1)!.textContent).toBe('通過03467'); expect(cards()).toHaveLength(8);
  expect(cards()[1].textContent).toContain('不符合「格式」：只能是「借閱」、「設施」、「活動」、「其他」其中一個'); expect(cards()[1].textContent).toContain('符合「內容」：要有「設施」');
});
it('shows only the failed or only the changed cases, and says which way they went', () => {
  show('llm10-v-sort'); press('看哪一版', '第 4 版'); press('和哪一版比', '第 3 版'); press('只看哪些', '有改變（4）');
  expect(cards().map(s => within(s).getByRole('heading').textContent)).toEqual(['情境 4：失敗（變差）', '情境 5：通過（變好）', '情境 6：通過（變好）', '情境 7：通過（變好）']);
  press('只看哪些', '失敗（2）'); expect(cards().map(s => s.getAttribute('aria-label'))).toEqual(['情境 4', '情境 8']);
  press('和哪一版比', '第 4 版'); expect(document.body.textContent).toContain('和自己比，沒有改變'); press('只看哪些', '有改變（0）'); expect(cards()).toHaveLength(0); expect(document.body.textContent).toContain('沒有改變的情境。');
});
it('every setting, changed alone, goes back with the reset', () => {
  const c = show('llm10-v-sort'), start = c.innerHTML;
  for (const group of ['看哪一版', '和哪一版比', '只看哪些']) for (const b of within(screen.getByRole('group', { name: group })).getAllByRole('button').map(b => b.textContent!)) {
    press(group, b); fireEvent.click(screen.getByRole('button', { name: '恢復預設設定' })); expect(c.innerHTML, `${group} ${b}`).toBe(start);
  }
});
it('refuses questions the data cannot answer', () => {
  const ask = (q: LlmQuery) => () => llmQueryValue(q, LLM10.llm!); expect(llmContentProblems(LLM10.llm!)).toEqual([]);
  expect(ask({ of: 'version-passed', explorer: 'llm10-v-sort', version: 'v9' })).toThrow('no version v9'); expect(ask({ of: 'version-passed', explorer: 'llm10-v-sort', version: 'v1', rule: '長度' })).toThrow('no rule 長度');
  expect(ask({ of: 'version-lost', explorer: 'x', version: 'v1', against: 'v2' })).toThrow('no set of versions x');
});
