// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { DistanceExplorerView } from '@/components/curriculum/distance-explorer';
import { GEN17 } from '@/content/curriculum/content/GEN17';
import { llmQueryValue, type LlmQuery } from '@/lib/llm/lesson';

/* GE12: the distance explorer on the data of GEN17: the choices, the numbers beside them, and that "restore" puts back every control. */
afterEach(cleanup);
const explorer = GEN17.llm!.distances![0];
const live = (c: HTMLElement) => c.querySelector('[aria-live="polite"]')!.textContent!;
const press = (group: string, name: RegExp) => fireEvent.click(within(screen.getByRole('group', { name: group })).getByRole('button', { name }));
const pressed = (group: string) => within(screen.getByRole('group', { name: group })).getAllByRole('button').filter(b => b.getAttribute('aria-pressed') === 'true').map(b => b.textContent);
const reset = () => fireEvent.click(screen.getByRole('button', { name: '恢復預設設定' }));
const open = () => render(<DistanceExplorerView explorer={explorer}/>).container;

it('starts on the first setting with the whole pool, and says what the numbers are', () => {
  const c = open(); expect(c.textContent).toContain('不是任何模型的輸出'); expect(pressed('對照')).toEqual(['設定一']); expect(pressed('每批幾張')).toEqual(['24 張（全部）']);
  expect(live(c)).toContain('實拍照 24 張：平均 50.0，標準差 27.7。生成的圖 24 張：平均 71.0，標準差 21.4。'); expect(live(c)).toContain('24 張一起算，距離是 478.9。'); expect(live(c)).not.toContain('每批');
});
it('a distance of 0 with a different shape is said so, and the bins show it in words', () => {
  const c = open(); press('對照', /^設定三$/); expect(live(c)).toContain('24 張一起算，距離是 0.0。'); expect(live(c)).toContain('平均和標準差一樣，可是每一格的張數不同，圖並不一樣。');
  const rows = within(screen.getByRole('table', { name: '每一格有幾張' })).getAllByRole('row').slice(1).map(r => [...r.querySelectorAll('th,td')].map(x => x.textContent));
  expect(rows[0]).toEqual(['0 到 9', '2', '0', '不同']); expect(rows[1]).toEqual(['10 到 19', '2', '5', '不同']); expect(rows[9]).toEqual(['90 到 100', '2', '0', '不同']);
  press('對照', /^設定二$/); expect(live(c)).not.toContain('圖並不一樣');
});
it('small batches: the least and the greatest distance, and one line for each batch', () => {
  const c = open(); press('對照', /^設定二$/); press('每批幾張', /^4 張$/); expect(live(c)).toContain('每批 4 張，共 6 批：距離最小 0.2，最大 14.3。'); expect(live(c)).toContain('24 張一起算，距離是 0.5。');
  const items = within(screen.getByRole('list', { name: '每一批的距離' })).getAllByRole('listitem').map(l => l.textContent); expect(items).toHaveLength(6); expect(items[3]).toContain('第 4 批'); expect(items[3]).toContain('距離 14.3'); expect(items[5]).toContain('距離 0.2');
  press('每批幾張', /^8 張$/); expect(live(c)).toContain('每批 8 張，共 3 批：距離最小 0.3，最大 10.6。');
});
it('restore puts back the setting and the size', () => {
  const c = open(); press('對照', /^設定四$/); press('每批幾張', /^12 張$/); expect(pressed('對照')).toEqual(['設定四']); expect(pressed('每批幾張')).toEqual(['12 張']); expect(live(c)).toContain('每批 12 張，共 2 批');
  reset(); expect(pressed('對照')).toEqual(['設定一']); expect(pressed('每批幾張')).toEqual(['24 張（全部）']); expect(live(c)).toContain('478.9'); expect(live(c)).not.toContain('每批');
});
it('the questions a lesson may ask, and those it may not', () => {
  const value = (q: LlmQuery) => llmQueryValue(q, GEN17.llm!), num = (v: number) => ({ type: 'number', value: v });
  expect(value({ of: 'distance-value', explorer: 'gen17-x-distance', case: 'c' })).toMatchObject(num(0)); expect(value({ of: 'distance-mean', explorer: 'gen17-x-distance', case: 'a', side: 'real' })).toMatchObject(num(50));
  expect(value({ of: 'distance-most', explorer: 'gen17-x-distance', case: 'c', size: 4 })).toMatchObject({ type: 'number' }); expect(value({ of: 'distance-value', explorer: 'gen17-x-distance', case: 'b', size: 24, batch: 1 })).toEqual(value({ of: 'distance-value', explorer: 'gen17-x-distance', case: 'b' }));
  expect(() => value({ of: 'distance-value', explorer: 'gen17-x-distance', case: 'z' })).toThrow('no comparison z'); expect(() => value({ of: 'distance-value', explorer: 'nothing', case: 'a' })).toThrow('no set of distances nothing');
  expect(() => value({ of: 'distance-most', explorer: 'gen17-x-distance', case: 'a', size: 5 })).toThrow('do not divide'); expect(() => value({ of: 'distance-value', explorer: 'gen17-x-distance', case: 'a', size: 4, batch: 7 })).toThrow('no batch 7');
  expect(() => value({ of: 'distance-mean', explorer: 'gen17-x-distance', case: 'a', side: 'both' as never })).toThrow('no side both');
});
