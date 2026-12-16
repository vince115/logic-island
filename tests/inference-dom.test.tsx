// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { InferenceExplorerView } from '@/components/curriculum/inference-explorer';
import { LLM22 } from '@/content/curriculum/content/LLM22';
import { llmQueryValue, type LlmQuery } from '@/lib/llm/lesson';

/* ENG-LLM-L: the cache, slots, draft and speed explorers on the data of LLM22, and the questions a lesson may ask of them. */
afterEach(cleanup);
const live = (c: HTMLElement) => c.querySelector('[aria-live="polite"]')!.textContent!;
const press = (group: RegExp, name: string) => fireEvent.click(within(screen.getByRole('group', { name: group })).getByRole('button', { name }));
const reset = () => fireEvent.click(screen.getByRole('button', { name: '恢復預設設定' }));
const open = (id: string) => render(<InferenceExplorerView explorer={LLM22.llm!.inferences!.find(x => x.id === id)!}/>).container;

it('cache: each step with it and without it, and the numbers that stay the same', () => {
  const c = open('llm22-a-cache'), first = live(c), numbers = () => screen.getByText(/最後一個位置算出的數字/).textContent; expect(first).toContain('讀提示：算 6 個位置，從快取拿 0 個，寫出「開」。'); expect(first).toContain('有快取一共算 10 個位置，沒有快取要算 40 個');
  press(/看哪一步/, '第 3 步'); expect(live(c)).toContain('第 3 步：算 1 個位置，從快取拿 8 個，寫出「五點」。'); const was = numbers(); expect(screen.getAllByText('從快取拿').length).toBeGreaterThanOrEqual(8);
  press(/^快取$/, '沒有快取'); expect(live(c)).toContain('第 3 步：算 9 個位置，從快取拿 0 個'); expect(numbers()).toBe(was); reset(); expect(live(c)).toBe(first);
});
it('slots: who writes, who holds a place, and when each is done', () => {
  const c = open('llm22-a-slots'), first = live(c); expect(first).toContain('靜態批次：12 步全部寫完，有 17 格沒有用到'); expect(screen.getAllByText('小林（寫完了，還占著）')).toHaveLength(6); press(/排程/, '連續批次'); expect(live(c)).toContain('連續批次：8 步全部寫完，有 5 格沒有用到'); expect(screen.queryByText(/還占著/)).toBeNull(); expect(screen.getAllByText('空著')).toHaveLength(5);
  expect(within(screen.getByRole('table', { name: /何時寫完/ })).getByRole('row', { name: /小葉/ }).textContent).toBe('小葉42 個105'); reset(); expect(live(c)).toBe(first);
});
it('draft: what is kept, what is refused, and what is not looked at any more', () => {
  const c = open('llm22-a-draft'), first = live(c); expect(first).toContain('小模型寫了：開放、到、週日。留下 2 個，大模型改寫「五點」，所以這一輪得到 3 個。'); press(/看哪一輪/, '第 2 輪'); expect(live(c)).toContain('大模型再加「五點」，所以這一輪得到 4 個');
  press(/小模型先寫幾個/, '5 個'); for (let i = 0; i < 6; i++) fireEvent.click(screen.getByRole('button', { name: '換一組亂數' })); press(/看哪一輪/, '第 1 輪'); expect(within(screen.getByRole('table', { name: /逐個檢查/ })).getAllByRole('row')).toHaveLength(6); reset(); expect(live(c)).toBe(first);
});
it('speed: the best length, and a draft that makes things slower', () => {
  const c = open('llm22-a-speed'), first = live(c); expect(first).toContain('先寫 4 個最划算'); expect(c.textContent).toContain('不是實際測量'); press(/留下的機率/, '50%'); press(/成本/, '0.3'); expect(live(c)).toContain('先寫 8 個，是 0.59 倍，比不用草稿還慢'); expect(screen.getAllByText(/（最高）/)).toHaveLength(1); reset(); expect(live(c)).toBe(first);
});
it('the questions a lesson may ask, and those it may not', () => {
  const value = (q: LlmQuery) => llmQueryValue(q, LLM22.llm!), num = (v: number) => ({ type: 'number', value: v });
  expect(value({ of: 'cache-computed', explorer: 'llm22-a-cache', cached: false })).toMatchObject(num(40)); expect(value({ of: 'cache-computed', explorer: 'llm22-a-cache', cached: true, step: 4 })).toMatchObject(num(1)); expect(value({ of: 'slots-steps', explorer: 'llm22-a-slots', way: 'continuous' })).toMatchObject(num(8)); expect(value({ of: 'slots-unused', explorer: 'llm22-a-slots', way: 'static' })).toMatchObject(num(17)); expect(value({ of: 'speed-best', explorer: 'llm22-a-speed', keep: 0.5, cost: 0.3 })).toMatchObject(num(1)); expect(value({ of: 'speed-words', explorer: 'llm22-a-speed', keep: 0.5, cost: 0.3, length: 2 })).toMatchObject(num(1.75));
  expect(() => value({ of: 'cache-computed', explorer: 'llm22-a-cache', cached: true, step: 9 })).toThrow('no step 9'); expect(() => value({ of: 'slots-steps', explorer: 'llm22-a-cache', way: 'static' })).toThrow('not a slots'); expect(() => value({ of: 'slots-finish', explorer: 'llm22-a-slots', way: 'static', request: 'x' })).toThrow('no request x'); expect(() => value({ of: 'draft-share', explorer: 'llm22-a-draft', after: '貓' })).toThrow('no word 貓'); expect(() => value({ of: 'speed-gain', explorer: 'llm22-a-speed', keep: 0.6, cost: 0.3, length: 2 })).toThrow('no such draft');
});
