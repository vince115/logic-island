// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { GoldenExplorerView } from '@/components/curriculum/golden-explorer';
import { LLM24 } from '@/content/curriculum/content/LLM24';
import { llmQueryValue, type LlmQuery } from '@/lib/llm/lesson';

/* ENG-LLM-D, its extension: the two views on the data of LLM24, and the questions a lesson may ask of them. */
afterEach(cleanup);
const live = (c: HTMLElement) => c.querySelector('[aria-live="polite"]')!.textContent!, shown = () => screen.queryAllByRole('region', { name: /^第 \d+ 題$/ }).map(r => r.getAttribute('aria-label'));
const press = (group: RegExp, name: string | RegExp) => fireEvent.click(within(screen.getByRole('group', { name: group })).getByRole('button', { name }));
const reset = () => fireEvent.click(screen.getByRole('button', { name: '恢復預設設定' }));
const open = (id: string) => render(<GoldenExplorerView explorer={LLM24.llm!.goldens!.find(x => x.id === id)!}/>).container;

it('faults: the kinds, each with its questions, and who supports which sentence', () => {
  const c = open('llm24-a-faults'), first = live(c); expect(first).toContain('甲版：12 題答對 9 題。取回率 91%，忠實度 82%。'); expect(first).toContain('沒找到 1 題，沒照資料 1 題，資料有問題 1 題'); expect(shown()).toEqual(['第 4 題', '第 8 題', '第 9 題']);
  press(/哪一種錯誤/, /^資料有問題/); expect(shown()).toEqual(['第 4 題']); expect(screen.getByRole('region', { name: '第 4 題' }).textContent).toContain('有根據，段落 4「週日開放到下午五點」'); expect(screen.getByText(/每一句都有根據，還是答錯/)).toBeTruthy();
  press(/看哪一版/, '丙版'); press(/哪一種錯誤/, '沒照資料（0）'); expect(screen.getByText('沒有這種錯誤。')).toBeTruthy(); expect(within(screen.getByRole('table', { name: /每一題的結果/ })).getByRole('row', { name: /^11/ }).textContent).toBe('11不適用不適用答對'); reset(); expect(live(c)).toBe(first);
});
it('regression: what is broken comes first, and why the version may not go out', () => {
  const c = open('llm24-a-change'), first = live(c); expect(first).toContain('乙版答對 9 題，甲版答對 9 題。修好 2 題，弄壞 2 題。弄壞了必過的第 3 題，不能發布。'); expect(shown()).toEqual(['第 3 題', '第 12 題']); expect(screen.getByRole('region', { name: '第 3 題' }).textContent).toContain('沒有根據');
  press(/新的版本/, '丙版'); expect(live(c)).toContain('可以發布'); expect(shown()).toEqual(['第 12 題']); press(/列出哪些/, /^全部/); expect(shown()).toHaveLength(12); press(/和哪一版比/, '丙版'); expect(live(c)).toContain('和自己比，沒有改變'); press(/列出哪些/, '弄壞（0）'); expect(screen.getByText('沒有這樣的題目。')).toBeTruthy();
  press(/新的版本/, '甲版'); expect(live(c)).toContain('總分變低，不能發布'); expect(within(screen.getByRole('table', { name: /每一類/ })).getByRole('row', { name: /^合計/ }).textContent).toBe('合計（12）9910'); reset(); expect(live(c)).toBe(first);
});
it('watch: the numbers of a log, its slowest requests, and the two side by side', () => {
  const c = open('llm24-a-watch'), first = live(c), rows = () => within(screen.getByRole('table', { name: /的請求$/ })).getAllByRole('row').length - 1; expect(first).toContain('甲版：平均 2.4 秒，p50 是 1.7 秒，p95 是 8 秒。'); expect(rows()).toBe(20); press(/列出哪些/, '最慢的 3 個'); expect(screen.getByRole('table', { name: /的請求$/ }).textContent).toContain('5910失敗不對13810失敗不對202.2');
  press(/哪一份/, '丙版'); expect(live(c)).toContain('答對 17 個，每答對一個要 18.53 點'); press(/列出哪些/, '拒答（3）'); expect(rows()).toBe(3); expect(within(screen.getByRole('table', { name: '比較' })).getByRole('row', { name: /^失敗率/ }).textContent).toBe('失敗率10%5%'); reset(); expect(live(c)).toBe(first);
});
it('the questions a lesson may ask, and those it may not', () => {
  const value = (q: LlmQuery) => llmQueryValue(q, LLM24.llm!), num = (v: number) => ({ type: 'number', value: v }), explorer = 'llm24-a-faults';
  expect(value({ of: 'golden-right', explorer, version: 'a' })).toMatchObject(num(9)); expect(value({ of: 'golden-right', explorer, version: 'a', kind: '費用' })).toMatchObject(num(3)); expect(value({ of: 'golden-faithful', explorer, version: 'b', question: '5' })).toMatchObject(num(0.5));
  expect(value({ of: 'watch-p95', explorer: 'llm24-a-watch', log: 'c' })).toMatchObject(num(4.2)); expect(value({ of: 'watch-refused', explorer: 'llm24-a-watch', log: 'c' })).toMatchObject(num(0.15)); expect(() => value({ of: 'watch-p95', explorer, log: 'a' })).toThrow('no requests'); expect(() => value({ of: 'golden-right', explorer: 'llm24-a-watch', version: 'a' })).toThrow('no golden questions'); expect(() => value({ of: 'watch-each', explorer: 'llm24-a-watch', log: 'x' })).toThrow('no log x');
  expect(() => value({ of: 'golden-right', explorer, version: 'a', kind: '貓' })).toThrow('no kind 貓'); expect(() => value({ of: 'golden-recall', explorer, version: 'a', question: '11' })).toThrow('no recall'); expect(() => value({ of: 'golden-faults', explorer, version: 'x', fault: 'missed' })).toThrow('no version x');
});
