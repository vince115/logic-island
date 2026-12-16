// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { GradeExplorerView } from '@/components/curriculum/grade-explorer';
import { LLM20 } from '@/content/curriculum/content/LLM20';
import { llmQueryValue, type LlmQuery } from '@/lib/llm/lesson';

/* ENG-LLM-D: the scores and judge explorers on the data of LLM20, and the questions a lesson may ask of them. */
afterEach(cleanup);
const live = (c: HTMLElement) => c.querySelector('[aria-live="polite"]')!.textContent!;
const press = (group: string, name: RegExp) => fireEvent.click(within(screen.getByRole('group', { name: group })).getByRole('button', { name }));
const reset = () => fireEvent.click(screen.getByRole('button', { name: '恢復預設設定' }));
const open = (id: string) => render(<GradeExplorerView explorer={LLM20.llm!.grades!.find(g => g.id === id)!}/>).container;

it('scores: all of them, then only the new questions, and the list that goes with them', () => {
  const c = open('llm20-a-scores'), rows = () => within(screen.getByRole('table', { name: '每一題的回答' })).getAllByRole('row').length - 1; expect(c.textContent).toContain('不是任何模型的輸出');
  expect(live(c)).toBe('20 題裡，模型甲答對 14 題，模型乙答對 13 題。只有模型甲答對的有 4 題，只有模型乙答對的有 3 題。如果兩個模型一樣好，光靠運氣就分得這麼不平均的機會是 100.0%，所以不能說誰比較好。'); expect(rows()).toBe(20);
  expect(within(screen.getByRole('list', { name: '通過率和 95% 範圍' })).getAllByRole('listitem').map(l => l.textContent)).toEqual(['模型甲70.0%範圍 48.1% 到 85.5%', expect.stringContaining('模型乙65.0%')]);
  press('算哪些題目', /^只算新題/); expect(live(c)).toContain('14 題裡，模型甲答對 8 題，模型乙答對 10 題'); press('列出哪些題目', /^只有一個答對（4）/); expect(rows()).toBe(4); expect(screen.queryByText(/^公開題，/)).toBeNull(); reset(); expect(rows()).toBe(20);
});
it('a clear difference is said to be one', () => {
  const x = LLM20.llm!.grades![0]; if (x.view !== 'scores') throw new Error('scores'); const answers = Object.fromEntries(x.cases.map((c, i) => [c.id, i < 9 ? 'x' : c.expected]));
  const { container } = render(<GradeExplorerView explorer={{ ...x, models: [{ ...x.models[0], answers }, { ...x.models[1], answers: Object.fromEntries(x.cases.map((c, i) => [c.id, i === 19 ? 'x' : c.expected])) }] }}/>); expect(live(container)).toContain('2.1%，很難只用運氣解釋。');
});
it('judge: either order, only where both agree, and the pairs behind each number', () => {
  const c = open('llm20-a-judge'), pairs = () => screen.getAllByRole('region', { name: /^第 \d 組$/ }).length; expect(live(c)).toContain('8 組裡有 8 組有結論，其中 4 組和人工一樣，一致率 50.0%。'); expect(live(c)).toContain('翻轉率 37.5%。16 次裡有 11 次選了先放的回答。');
  press('用哪一次的結果', /^乙先放$/); expect(live(c)).toContain('其中 5 組和人工一樣'); press('用哪一次的結果', /^兩次一樣才算$/); expect(live(c)).toContain('8 組裡有 5 組有結論，其中 3 組和人工一樣，一致率 60.0%'); press('列出哪些', /^和人工不同（2）/); expect(pairs()).toBe(2);
  press('列出哪些', /^換順序就改選（3）/); expect(pairs()).toBe(3); expect(c.textContent).toContain('兩次不同，沒有結論。'); reset(); expect(pairs()).toBe(8);
});
it('the questions a lesson may ask, and those it may not', () => {
  const value = (q: LlmQuery) => llmQueryValue(LLM20.llm!, q), num = (v: number) => ({ type: 'number', value: v });
  expect(value({ of: 'score-only', explorer: 'llm20-a-scores', model: 'b', set: 'all' })).toMatchObject(num(3)); expect(value({ of: 'judge-first', explorer: 'llm20-a-guide' })).toMatchObject(num(9));
  expect(() => value({ of: 'score-right', explorer: 'llm20-a-scores', model: 'c', set: 'all' })).toThrow('no model c'); expect(() => value({ of: 'score-chance', explorer: 'llm20-a-judge', set: 'all' })).toThrow('no such scores'); expect(() => value({ of: 'judge-flips', explorer: 'llm20-a-scores' })).toThrow('no judge');
});
