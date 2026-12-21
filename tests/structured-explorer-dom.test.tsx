// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { StructuredExplorerView } from '@/components/curriculum/structured-explorer';
import { ToolExplorerView } from '@/components/curriculum/tool-explorer';
import { llmQueryValue, type LlmLessonContent, type LlmQuery } from '@/lib/llm/lesson';
import { FORMAT, SCHEMA, TOOL } from './support/structured-fixture';

/* ENG-LLM-F and ENG-LLM-G: structured-explorer.tsx, tool-explorer.tsx, and the questions a lesson may ask of them. */
afterEach(cleanup);
const live = (c: HTMLElement) => c.querySelector('[aria-live="polite"]')!.textContent!;
const press = (group: string, name: string) => fireEvent.click(within(screen.getByRole('group', { name: group })).getByRole('button', { name }));
const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
/** Every button of every group, pressed alone, is undone by the reset. */
function resets(c: HTMLElement, groups: string[], more: string[] = []) {
  const start = c.innerHTML;
  for (const group of groups) for (const name of within(screen.getByRole('group', { name: group })).getAllByRole('button').map(b => b.textContent!)) { press(group, name); click('恢復預設設定'); expect(c.innerHTML, `${group} ${name}`).toBe(start); }
  for (const name of more) { click(name); expect(c.innerHTML, name).not.toBe(start); click('恢復預設設定'); expect(c.innerHTML, name).toBe(start); }
}
describe('schema', () => {
  const show = () => render(<StructuredExplorerView explorer={SCHEMA}/>).container;
  it('asks the three questions one after the other', () => {
    const c = show(); expect(c.textContent).toContain('不是任何模型的輸出'); expect(live(c)).toBe('1. 是合法的 JSON 嗎？不是，程式讀不進來。2. 符合規格嗎？沒有東西可以檢查。3. 內容正確嗎？前面沒有通過，先不看。');
    press('看哪一份輸出', 'b'); expect(live(c)).toContain('不符合，有 3 個問題。'); expect(within(screen.getByRole('table')).getAllByRole('row').slice(1).map(r => r.textContent)).toEqual(['kind缺少這個欄位required', 'n要是整數，這裡是文字type', 'color規格沒有這個欄位additionalProperties']);
    press('看哪一份輸出', 'c'); expect(live(c)).toContain('3. 內容正確嗎？不正確：n 和原文不同。'); expect(screen.queryByRole('table')).toBeNull(); press('看哪一份輸出', 'd'); expect(live(c)).toContain('3. 內容正確嗎？正確。');
  });
  it('the switches change the check and the schema that is shown', () => {
    const c = show(), schema = () => screen.getByRole('region', { name: '目前的規格' }).textContent!; press('看哪一份輸出', 'b'); press('必填的欄位', '都不必填'); expect(live(c)).toContain('有 2 個問題'); expect(schema()).not.toContain('required');
    press('規格沒有的欄位', '可以'); expect(live(c)).toContain('有 1 個問題'); expect(schema()).not.toContain('additionalProperties');
  });
  it('resets', () => { resets(show(), ['看哪一份輸出', '必填的欄位', '規格沒有的欄位']); });
});
describe('constrain', () => {
  const show = () => render(<StructuredExplorerView explorer={FORMAT}/>).container, rows = () => within(screen.getByRole('table')).getAllByRole('row').slice(1).map(r => r.textContent);
  it('leaves tokens out, writes to the end, and goes back', () => {
    const c = show(); expect(rows()).toEqual(['Sure60.0%排除不能選', '{"kind":"40.0%100.0%選']); expect(live(c)).toContain('1 個候選被排除'); click('選 {"kind":"'); expect(rows()).toEqual(['unsure50.0%排除不能選', 'dog30.0%60.0%選', 'cat20.0%40.0%選']);
    click('選 cat'); click('選 "}'); expect(live(c)).toContain('已經寫出：{"kind":"cat"}'); expect(live(c)).toContain('內容對不對，格式管不到'); expect(screen.queryByRole('table')).toBeNull(); click('退回一個'); expect(rows()).toHaveLength(2);
    expect(c.textContent).toContain('不限制時寫出「Sure」，已經離開格式；限制時寫出「{"kind":"dog"}」。');
  });
  it('without the format any token may be chosen, and one outside of it ends it', () => { const c = show(); press('依格式限制', '關掉'); expect(rows()).toEqual(['Sure60.0%否選', '{"kind":"40.0%是選']); click('選 Sure'); expect(live(c)).toContain('後面再怎麼寫都不是合格的 JSON'); });
  it('resets', () => { resets(show(), ['依格式限制'], ['選 {"kind":"']); });
});
describe('tool', () => {
  const show = () => render(<ToolExplorerView explorer={TOOL}/>).container, next = () => click('下一步'), done = () => within(screen.getByRole('table')).getAllByRole('row').slice(1).map(r => r.lastElementChild!.textContent);
  it('goes through six steps, and says who does each', () => {
    const c = show(), heads = [live(c)]; for (let i = 0; i < 5; i++) { next(); heads.push(live(c)); }
    expect(heads.map(h => h.match(/^第 \d 步，(.+?)：(提問|提出請求|檢查請求|執行工具|送回結果|回答)/)!.slice(1).join(' '))).toEqual(['使用者 提問', '模型 提出請求', '你的程式 檢查請求', '你的程式 執行工具', '你的程式 送回結果', '模型 回答']);
    expect(heads[4]).toContain('編號 r1'); expect(heads[5]).toContain('2 left'); expect(done()).toEqual(['完成', '完成', '通過', '完成', '完成', '完成（目前）']);
  });
  it('a refused request is not run, and the error goes back', () => {
    const c = show(); press('看哪一種情況', 'far'); next(); next(); expect(live(c)).toContain('沒有通過：參數不符合規格。days：不能大於 14。'); expect(done()).toEqual(['完成', '完成', '沒有通過（目前）', '還沒到', '還沒到', '還沒到']);
    next(); expect(live(c)).toContain('沒有執行：檢查沒有通過。'); expect(screen.queryByRole('region', { name: '執行工具的內容' })).toBeNull(); next(); expect(live(c)).toContain('送回錯誤訊息'); expect(done()[3]).toBe('沒有執行');
  });
  it('resets', () => { resets(show(), ['看哪一種情況'], ['下一步']); });
});
it('answers the questions of a lesson, and refuses those that have no answer', () => {
  const content: LlmLessonContent = { structured: [SCHEMA, FORMAT], tools: [TOOL], exercises: [] }, ask = (q: LlmQuery) => llmQueryValue(q, content);
  expect(ask({ of: 'schema-faults', explorer: 's', output: 'b' })).toEqual({ type: 'number', value: 3 }); expect(ask({ of: 'schema-faults', explorer: 's', output: 'b', switches: { closed: false } })).toEqual({ type: 'number', value: 2 }); expect(ask({ of: 'schema-first', explorer: 's', output: 'b' })).toEqual({ type: 'text', value: 'kind' }); expect(ask({ of: 'schema-wrong', explorer: 's', output: 'c' })).toMatchObject({ items: ['n'] });
  expect(() => ask({ of: 'schema-faults', explorer: 's', output: 'a' })).toThrow('is not JSON'); expect(() => ask({ of: 'schema-first', explorer: 's', output: 'd' })).toThrow('has no fault'); expect(() => ask({ of: 'schema-wrong', explorer: 's', output: 'b' })).toThrow('not by the schema'); expect(() => ask({ of: 'schema-faults', explorer: 'c', output: 'a' })).toThrow('no schema c');
  expect(ask({ of: 'format-allowed', explorer: 'c', tokens: ['{"kind":"'] })).toMatchObject({ items: ['dog', 'cat'], ordered: false }); expect(ask({ of: 'format-share', explorer: 'c', tokens: ['{"kind":"'], token: 'unsure' })).toEqual({ type: 'number', value: 0 }); expect(() => ask({ of: 'format-allowed', explorer: 'c', tokens: ['Sure'] })).toThrow('nothing comes next');
  expect(ask({ of: 'tool-refused', explorer: 't', case: 'kind' })).toMatchObject({ items: ['code', 'sort'] }); expect(ask({ of: 'tool-result', explorer: 't', case: 'ok', field: 'left' })).toEqual({ type: 'number', value: 2 }); expect(() => ask({ of: 'tool-refused', explorer: 't', case: 'ok' })).toThrow('not refused'); expect(() => ask({ of: 'tool-result', explorer: 't', case: 'none', field: 'left' })).toThrow('no number or text left');
});
