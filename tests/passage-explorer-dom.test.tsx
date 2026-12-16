// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { NearestExplorerView } from '@/components/curriculum/nearest-explorer';
import { PassageExplorerView } from '@/components/curriculum/passage-explorer';
import { LLM14 } from '@/content/curriculum/content/LLM14';
import { LLM15 } from '@/content/curriculum/content/LLM15';
import { llmQueryValue, type LlmQuery } from '@/lib/llm/lesson';

/* ENG-LLM-H: the two explorers of looking things up, on the data of LLM14 and LLM15, and the questions a lesson may ask of them. */
afterEach(cleanup);
const live = (c: HTMLElement) => c.querySelector('[aria-live="polite"]')!.textContent!;
const press = (group: string, name: string | RegExp) => fireEvent.click(within(screen.getByRole('group', { name: group })).getByRole('button', { name }));
const rows = (name: string) => within(screen.getByRole('table', { name })).getAllByRole('row').slice(1).map(r => [...r.children].map(c => c.textContent));
const resets = (c: HTMLElement, groups: string[], between = () => {}) => { const start = c.innerHTML; for (const group of groups) for (const b of within(screen.getByRole('group', { name: group })).getAllByRole('button').map(b => b.textContent!)) {
  press(group, b); between(); fireEvent.click(screen.getByRole('button', { name: '恢復預設設定' })); expect(c.innerHTML, `${group} ${b}`).toBe(start); } };
const library = () => render(<PassageExplorerView explorer={LLM14.llm!.passages![0]}/>).container, walk = () => render(<NearestExplorerView explorer={LLM15.llm!.graphs![0]}/>).container;

it('passages: one more passage turns a retrieval failure into an answer with its sources', () => {
  const c = library(); expect(c.textContent).toContain('不是 embedding 模型算的'); expect(c.textContent).toContain('不是任何模型的輸出');
  press('問哪一題', '借書證不見了'); expect(live(c)).toMatch(/^檢索失敗。.*寫著答案的那一段排第 2 名，這次取前 1 名。$/); expect(rows('回答和出處')).toEqual([['帶學生證就可以直接借。', '[1]', '那一段沒有這樣寫']]);
  press('取回幾段', '2 段'); expect(live(c)).toMatch(/^答對，而且有根據。/); expect(rows('所有段落的排名').map(r => r[3])).toEqual(['是', '是', '否', '否', '否', '否', '否']); expect(rows('回答和出處').map(r => r[1])).toEqual(['[2]', '[2]']);
  expect(screen.getByRole('region', { name: '送給模型的提示' }).textContent).toMatch(/\[1\] 借期：[^[]*\[2\] 借書證：[^[]*問題：借書證不見了，要怎麼借書？$/);
});
it('passages: a source that was not looked up, and saying so when there is nothing', () => {
  const c = library(); press('問哪一題', '彩色影印'); expect(live(c)).toMatch(/^編造。.*沒有任何一段寫到這題的答案。$/); expect(rows('回答和出處')[0].slice(1)).toEqual(['[2]', '沒有這個編號的段落']);
  press('問哪一題', '無線網路'); expect(rows('回答和出處')[0].slice(1)).toEqual(['沒有', '說明沒有資料，不用出處']);
});
it('passages and points: every setting, changed alone, goes back with the reset', () => {
  resets(library(), ['問哪一題', '取回幾段']); cleanup(); resets(walk(), ['找哪一個查詢', '記住幾個候選'], () => fireEvent.click(screen.getByRole('button', { name: /下一步/ })));
});
it('points: says nothing of the recall before the end, and then what was missed', () => {
  const c = walk(); expect(c.textContent).toContain('這裡只走最底下的一層'); expect(live(c)).toContain('還沒有走完'); expect(c.textContent).not.toContain('全部都算的答案');
  const next = () => fireEvent.click(screen.getByRole('button', { name: /下一步/ })); for (let i = 0; i < 3; i++) next();
  expect(live(c)).toBe('站在 P6，新看了 2 個鄰居。到目前為止算了 8 次距離；全部都算要 40 次。走完了。真正最近的 3 個裡，找到 2 個，recall@3 是 67%。'); expect(c.textContent).toContain('全部都算的答案：P39、P2、P34。'); expect(rows('走過的點')).toHaveLength(4);
  press('記住幾個候選', '6 個'); expect(live(c)).toContain('還沒有走完'); expect(rows('走過的點')).toHaveLength(1);
});
it('refuses questions the data cannot answer', () => {
  const ask = (q: LlmQuery) => () => llmQueryValue(q, { ...LLM15.llm!, ...LLM14.llm!, exercises: [] });
  expect(ask({ of: 'rag-rank', explorer: 'llm14-a-library', question: 'wifi' })).toThrow('no passage has the answer of wifi'); expect(ask({ of: 'rag-score', explorer: 'llm14-a-library', question: 'card', passage: 'x' })).toThrow('no passage x');
  expect(ask({ of: 'rag-outcome', explorer: 'llm14-a-library', question: 'x', k: 1 })).toThrow('no question x'); expect(ask({ of: 'walk-found', explorer: 'x', query: 'q1', width: 3 })).toThrow('no graph x');
});
