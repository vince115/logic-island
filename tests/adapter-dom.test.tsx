// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { AdapterExplorerView } from '@/components/curriculum/adapter-explorer';
import { LLM21 } from '@/content/curriculum/content/LLM21';
import { llmQueryValue, type LlmQuery } from '@/lib/llm/lesson';

/* ENG-LLM-K: the rank and memory explorers on the data of LLM21, and the questions a lesson may ask of them. */
afterEach(cleanup);
const live = (c: HTMLElement) => c.querySelector('[aria-live="polite"]')!.textContent!;
const press = (group: string, name: string) => fireEvent.click(within(screen.getByRole('group', { name: group })).getByRole('button', { name }));
const reset = () => fireEvent.click(screen.getByRole('button', { name: '恢復預設設定' }));
const open = (id: string) => render(<AdapterExplorerView explorer={LLM21.llm!.adapters!.find(a => a.id === id)!}/>).container;

it('rank: every method, the numbers it learns, and overfitting said in words', () => {
  const c = open('llm21-a-low'), first = live(c); expect(c.textContent).toContain('不是語言模型'); expect(first).toContain('不調整：學習 0 個數字。訓練誤差 2.591，評估誤差 2.413。'); expect(first).toContain('沒有訓練');
  press('怎麼訓練', 'LoRA，秩 2'); expect(live(c)).toContain('學習 32 個數字。600 步之後，訓練誤差 0.078，評估誤差 0.011'); expect(live(c)).toContain('沒有明顯變高');
  press('有幾筆訓練資料', '8 筆'); press('怎麼訓練', '全部微調'); expect(live(c)).toContain('訓練誤差 0.000，評估誤差 0.439'); expect(live(c)).toContain('第 100 步只有 0.251，後來又變高：這是過擬合');
  const table = screen.getByRole('table', { name: '8 筆：每一種方法的結果' }); expect(within(table).getAllByText(/（最低）/)).toHaveLength(1); expect(within(table).getByText(/（最低）/).closest('tr')!.textContent).toContain('秩 2'); reset(); expect(live(c)).toBe(first);
});
it('memory: the parts add up, and the rank does nothing to tuning everything', () => {
  const c = open('llm21-a-memory'), first = live(c); expect(first).toContain('全部微調：一共 84.00 GB。'); press('LoRA 的秩', '64'); expect(live(c)).toContain('一共 84.00 GB'); expect(live(c)).toContain('改秩沒有作用');
  press('微調的方法', 'LoRA'); expect(live(c)).toContain('LoRA，秩 64：一共 14.81 GB。'); press('LoRA 的秩', '16'); press('微調的方法', 'QLoRA（4 bit）'); expect(live(c)).toContain('一共 4.14 GB'); expect(live(c)).toContain('學習 16,777,216 個數字，是全部參數的 0.24%');
  expect(within(screen.getByRole('list', { name: '每一項占多少' })).getAllByRole('listitem').map(l => l.textContent)).toEqual(['不會變的權重3.94 GB', '要學習的權重0.034 GB', '梯度0.034 GB', '最佳化器的狀態0.134 GB']); reset(); expect(live(c)).toBe(first);
});
it('the questions a lesson may ask, and those it may not', () => {
  const value = (q: LlmQuery) => llmQueryValue(q, LLM21.llm!); expect(value({ of: 'rank-learned', explorer: 'llm21-a-low', method: 4, size: 8 })).toMatchObject({ type: 'number', value: 64 }); expect(value({ of: 'tuning-frozen', explorer: 'llm21-a-memory', kind: 'qlora', rank: 16 })).toMatchObject({ type: 'number', value: 3.9375 });
  expect(() => value({ of: 'rank-held', explorer: 'llm21-a-low', method: 'full', size: 8, step: 101 })).toThrow('step 101'); expect(() => value({ of: 'tuning-total', explorer: 'llm21-a-low', kind: 'lora', rank: 16 })).toThrow(); expect(() => value({ of: 'rank-held', explorer: 'llm21-a-memory', method: 'full', size: 8 })).toThrow();
});
