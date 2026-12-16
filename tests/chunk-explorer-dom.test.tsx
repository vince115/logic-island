// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { ChunkExplorerView } from '@/components/curriculum/chunk-explorer';
import { HybridExplorerView } from '@/components/curriculum/hybrid-explorer';
import { LLM16 } from '@/content/curriculum/content/LLM16';
import { LLM17 } from '@/content/curriculum/content/LLM17';
import { llmQueryValue, type LlmQuery } from '@/lib/llm/lesson';

/* ENG-LLM-H: the two explorers of LLM-3d on the data of LLM16 and LLM17, and the questions a lesson may ask of them. */
afterEach(cleanup);
const live = (c: HTMLElement) => c.querySelector('[aria-live="polite"]')!.textContent!;
const press = (group: string, name: string) => fireEvent.click(within(screen.getByRole('group', { name: group })).getByRole('button', { name }));
const reset = () => fireEvent.click(screen.getByRole('button', { name: '恢復預設設定' }));
const rows = () => within(screen.getByRole('table')).getAllByRole('row').slice(1).map(r => [...r.children].map(c => c.textContent));
const resets = (c: HTMLElement, groups: string[]) => { const start = c.innerHTML; for (const group of groups) for (const b of within(screen.getByRole('group', { name: group })).getAllByRole('button').map(b => b.textContent!)) { press(group, b); reset(); expect(c.innerHTML, `${group} ${b}`).toBe(start); } };
const notice = () => render(<ChunkExplorerView explorer={LLM16.llm!.chunkings![0]}/>).container, desk = () => render(<HybridExplorerView explorer={LLM17.llm!.hybrids![0]}/>).container;

it('chunks: a high score without the answer, and the same size cut at the joints', () => {
  const c = notice(); expect(c.textContent).toContain('不是 embedding 模型算的'); expect(live(c)).toBe('切成 8 段，取前 1 段，共 20 個字。第 1 名的分數是 0.976。答案被切成兩半，沒有任何一段有完整的答案。'); expect(rows().every(r => r[4] === '沒有')).toBe(true);
  press('怎麼切', '遞迴'); expect(live(c)).toContain('取回的段落裡有完整的答案，排第 1 名。'); expect(rows().filter(r => r[4] === '有')).toEqual([[expect.any(String), '週日提早閉館，只開放到下午五點。', '1，取回', '0.990', '有']]);
});
it('chunks: an overlap gives the answer back in the second place; by headings each chunk says whose it is', () => {
  const c = notice(); press('問哪一題', '借書證不見了'); press('重疊幾個字', '10 字'); expect(live(c)).toMatch(/^切成 15 段.*有一段有完整的答案，但是排第 2 名，沒有取回。$/);
  press('怎麼切', '依標題'); press('一段最多幾個字', '40 字'); expect(rows().map(r => r[1]!.split('遺失')[0])).toContain('標題：借書證');
});
it('hybrid: the code by words, the other word by vectors, and what is not found', () => {
  const c = desk(); expect(c.textContent).toContain('都不是模型的輸出'); expect(live(c)).toContain('「向量」把它排在第 2 名，沒有取回（取前 1 名）。'); press('照哪一種排', '關鍵字（BM25）'); expect(live(c)).toContain('把它排在第 1 名，有取回'); expect(rows()[0][0]).toBe('1');
  press('問哪一題', '螢幕黑黑的'); expect(live(c)).toContain('「關鍵字（BM25）」沒有找到它。'); expect(rows()).toHaveLength(7); expect(rows().every(r => r[0] === '—' && r[2] === '—')).toBe(true);
});
it('hybrid: the question put again, only where there is another way to put it', () => {
  const c = desk(); expect(within(screen.getByRole('group', { name: '怎麼問' })).getAllByRole('button')).toHaveLength(1); press('問哪一題', '它又不能用了'); press('照哪一種排', '重排序'); expect(live(c)).toContain('沒有找到它');
  press('怎麼問', '改寫後的問題'); expect(live(c)).toBe('查的是「筆電登入後，投影機沒有畫面」。寫著答案的是「投影機沒有畫面」。「重排序」把它排在第 1 名，有取回（取前 1 名）。'); press('問哪一題', 'E-502'); expect(live(c)).toContain('查的是「印表機顯示 E-502」'); press('問哪一題', '它又不能用了'); expect(live(c)).toContain('查的是「密碼對了');
});
it('every setting, changed alone, goes back with the reset', () => { resets(notice(), ['問哪一題', '怎麼切', '一段最多幾個字', '重疊幾個字']); cleanup(); resets(desk(), ['問哪一題', '怎麼問', '照哪一種排']); cleanup();
  const c = desk(), start = c.innerHTML; press('問哪一題', '它又不能用了'); press('怎麼問', '改寫後的問題'); reset(); expect(c.innerHTML).toBe(start); });
it('refuses questions the data cannot answer', () => {
  const ask = (q: LlmQuery) => () => llmQueryValue(q, { ...LLM16.llm!, ...LLM17.llm!, exercises: [] });
  expect(ask({ of: 'chunk-rank', explorer: 'llm16-a-notice', question: 'sunday', settings: { way: 'fixed', size: 30, overlap: 0 } })).toThrow('the explorer cannot be set to fixed 30/0'); expect(ask({ of: 'hybrid-score', explorer: 'llm17-a-desk', question: 'code', way: 'rrf', passage: 'x' })).toThrow('no passage x');
  expect(ask({ of: 'hybrid-score', explorer: 'llm17-a-desk', question: 'code', way: 'rerank', passage: 'laptop' })).toThrow('the reranker does not see laptop'); expect(ask({ of: 'hybrid-rank', explorer: 'llm17-a-desk', question: 'code', way: 'rerank', rewritten: true })).toThrow();
});
