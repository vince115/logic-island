// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { ToolExplorerView } from '@/components/curriculum/tool-explorer';
import { LLM13 } from '@/content/curriculum/content/LLM13';

/* ENG-LLM-G: one tool asked for once, on the data of LLM13. */
afterEach(cleanup);
const x = LLM13.llm!.tools![0], open = () => render(<ToolExplorerView explorer={x}/>).container;
const live = (c: HTMLElement) => c.querySelector('[aria-live="polite"]')!.textContent!, next = () => fireEvent.click(screen.getByRole('button', { name: /下一步/ }));
const press = (name: string) => fireEvent.click(within(screen.getByRole('group', { name: '看哪一種情況' })).getByRole('button', { name })), reset = () => fireEvent.click(screen.getByRole('button', { name: '恢復預設設定' }));
const rows = () => within(screen.getByRole('table', { name: '六個步驟' })).getAllByRole('row').slice(1).map(r => [...r.children].slice(1).map(c => c.textContent));

it('a request that passes: who does what, the result with the id it belongs to', () => {
  const c = open(); expect(c.textContent).toContain('不是任何模型的輸出'); expect(live(c)).toBe('第 1 步，使用者：提問還有籃球嗎？我們想借 3 顆。'); expect(rows().map(r => r[0])).toEqual(['使用者', '模型', '你的程式', '你的程式', '你的程式', '模型']); expect(rows()[1][1]).toBe('還沒到');
  next(); expect(live(c)).toContain('模型沒有執行任何東西'); expect(screen.getByRole('region', { name: '提出請求的內容' }).textContent).toContain('find_equipment\n{"item": "籃球"');
  next(); expect(live(c)).toContain('通過：工具存在'); next(); next(); expect(live(c)).toContain('送回結果，並附上請求的編號 r1'); expect(JSON.parse(screen.getByRole('region', { name: '送回結果的內容' }).textContent!)).toEqual({ found: true, left: 6, place: 'A 櫃' });
  next(); expect(live(c)).toContain(x.cases[0].answer); expect(rows().map(r => r[1])).toEqual(['完成', '完成', '通過', '完成', '完成', '完成（目前）']);
});
it('a request that is refused is never run, and what is sent back is the error', () => {
  const c = open(); for (const [name, why] of [['超過上限', /參數不符合規格。count：.*class：/], ['參數被切斷', /參數不是 JSON/], ['沒有這個函式', /沒有這個工具/]] as const) {
    press(name); expect(live(c), name).toContain('第 1 步'); next(); next(); expect(live(c), name).toMatch(why); next(); expect(live(c), name).toContain('沒有執行：檢查沒有通過。'); expect(rows()[3][1], name).toBe('沒有執行（目前）');
    expect(screen.queryByRole('region', { name: '執行工具的內容' })).toBeNull(); next(); expect(live(c), name).toContain('送回錯誤訊息'); expect(JSON.parse(screen.getByRole('region', { name: '送回結果的內容' }).textContent!)).toHaveProperty('error'); }
});
it('not finding one is an answer, not an error', () => { const c = open(); press('清單裡沒有'); for (let i = 0; i < 4; i++) next(); expect(live(c)).toContain('送回結果'); expect(JSON.parse(screen.getByRole('region', { name: '送回結果的內容' }).textContent!)).toEqual({ found: false }); });
it('the reset puts back the case and the step', () => { const c = open(), start = c.innerHTML; for (const k of x.cases) { press(k.label); next(); reset(); expect(c.innerHTML, k.label).toBe(start); } });
