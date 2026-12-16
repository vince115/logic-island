// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { GradeExplorerView } from '@/components/curriculum/grade-explorer';
import { QuantizeExplorerView } from '@/components/curriculum/quantize-explorer';
import { LLM23 } from '@/content/curriculum/content/LLM23';
import { llmQueryValue, type LlmQuery } from '@/lib/llm/lesson';

/* ENG-LLM-M: the format and grid explorers on the data of LLM23, the scores with their own names for the two kinds, and the questions a lesson may ask. */
afterEach(cleanup);
const live = (c: HTMLElement) => c.querySelector('[aria-live="polite"]')!.textContent!;
const press = (group: RegExp, name: string | RegExp) => fireEvent.click(within(screen.getByRole('group', { name: group })).getByRole('button', { name }));
const reset = () => fireEvent.click(screen.getByRole('button', { name: '恢復預設設定' }));
const open = (id: string) => render(<QuantizeExplorerView explorer={LLM23.llm!.quantizers!.find(x => x.id === id)!}/>).container;

it('format: what is stored, the factor, and a number that does not fit', () => {
  const c = open('llm23-a-format'), first = live(c); expect(first).toContain('0.1 用 FP16 存，變成 0.0999756，差 0.0000244。'); press(/用哪個格式/, 'INT4'); press(/看哪個數字/, '-0.0325'); expect(live(c)).toContain('-0.0325 用 INT4 存，變成 0，差 0.0325。'); expect(live(c)).toContain('最接近 0 個係數'); reset(); expect(live(c)).toBe(first); cleanup();
  const d = open('llm23-a-large'); press(/看哪個數字/, '70,000'); press(/用哪個格式/, 'FP16'); expect(live(d)).toContain('70,000 太大，FP16 存不下。'); expect(screen.getAllByText('存不下')).toHaveLength(2); press(/用哪個格式/, 'INT4'); expect(live(d)).toContain('變成 70,000，沒有誤差');
});
it('grid: one large weight, smaller groups, and the picture that says what it shows', () => {
  const c = open('llm23-a-grid'), first = live(c); expect(first).toContain('平均誤差是 0.00185，一共用到 13 種整數，有 9 個變成 0'); press(/特別大/, '有一個'); expect(live(c)).toContain('第 21 個權重是 0.6。其他 63 個的平均誤差是 0.01960，一共用到 2 種整數，有 61 個變成 0'); expect(c.textContent).toContain('這一段看得到 1 個能存的值。特別大的那一個在圖外面。'); expect(c.querySelectorAll('svg circle')).toHaveLength(7);
  press(/幾個一組/, '每 8 個'); expect(live(c)).toContain('0.00823'); press(/看哪 8 個/, '1–8'); expect(c.querySelectorAll('svg circle')).toHaveLength(8); expect(c.textContent).toContain('這一段看得到 15 個能存的值'); press(/幾 bit/, '8 bit'); expect(c.textContent).toContain('這裡的格子太密，沒有畫出來');
  expect(within(screen.getByRole('table', { name: /每一種設定/ })).getAllByRole('row')).toHaveLength(7); expect(c.textContent).toContain('70 億個參數'); reset(); expect(live(c)).toBe(first);
});
it('scores: the lesson names its two kinds of questions', () => {
  const c = render(<GradeExplorerView explorer={LLM23.llm!.grades![0]}/>).container; press(/算哪些題目/, '只算計算題（8）'); expect(live(c)).toContain('8 題裡，16 bit 版答對 7 題，4 bit 版答對 3 題'); expect(c.textContent).not.toMatch(/公開題|新題/);
});
it('the questions a lesson may ask, and those it may not', () => {
  const value = (q: LlmQuery) => llmQueryValue(q, LLM23.llm!), num = (v: number) => ({ type: 'number', value: v }), grid = 'llm23-a-grid';
  expect(value({ of: 'stored-whole', explorer: 'llm23-a-format', number: -0.75, format: 'int8' })).toMatchObject(num(-127)); expect(value({ of: 'stored-off', explorer: 'llm23-a-large', number: 70000, format: 'bf16' })).toMatchObject(num(144)); expect(value({ of: 'grid-used', explorer: grid, bits: 4, group: 64, odd: true })).toMatchObject(num(2)); expect(value({ of: 'grid-zeros', explorer: grid, bits: 4, group: 64, odd: true })).toMatchObject(num(61)); expect(value({ of: 'grid-gigabytes', explorer: grid, params: 7e9 })).toMatchObject(num(14)); expect(value({ of: 'grid-bits', explorer: grid, bits: 4, group: 8 })).toMatchObject(num(6));
  expect(() => value({ of: 'stored-value', explorer: 'llm23-a-large', number: 70000, format: 'fp16' })).toThrow('no such value'); expect(() => value({ of: 'stored-whole', explorer: 'llm23-a-format', number: 0.1, format: 'fp16' })).toThrow('no such value'); expect(() => value({ of: 'stored-value', explorer: 'llm23-a-format', number: 5, format: 'fp16' })).toThrow('has no 5'); expect(() => value({ of: 'grid-off', explorer: grid, bits: 5, group: 8, odd: true })).toThrow('has no 5 bits'); expect(() => value({ of: 'grid-off', explorer: 'llm23-a-format', bits: 4, group: 8, odd: true })).toThrow('not a grid'); expect(() => value({ of: 'grid-gigabytes', explorer: grid, params: 7e9, bits: 4 })).toThrow('belong together');
});
