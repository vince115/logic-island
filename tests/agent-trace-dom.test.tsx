// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { TraceExplorerView } from '@/components/curriculum/trace-explorer';
import { TRACE } from './support/trace-fixture';

/* AE1 `trace` (AG24): what a learner can do, and what they are told. */
afterEach(cleanup);
const live = (c: HTMLElement) => c.querySelector('[aria-live="polite"]')!.textContent!;
const press = (group: string, name: string | RegExp) => fireEvent.click(within(screen.getByRole('group', { name: group })).getByRole('button', { name }));
const spans = (c: HTMLElement) => [...c.querySelectorAll('[data-trace-spans] > li')].map(li => li.textContent!);
describe('a trace', () => {
  it('says that it is made up, and what the run came to, in words', () => {
    const c = render(<TraceExplorerView explorer={TRACE}/>).container; expect(c.textContent).toContain('示意資料'); expect(c.textContent).toContain('沒有呼叫任何模型或工具');
    expect(live(c)).toContain('共 5 個 span，最深 2 層，全部花 10.0 秒，用了 1,000 個 token。'); expect(live(c)).toContain('最慢的是「查零件」，自己花了 3.0 秒。'); expect(live(c)).toContain('先看這 2 個 span：「查零件」、「收件」，自己的時間加起來 5.0 秒。');
    expect(live(c)).toContain('最早做錯的是第 2 個「決定」，失敗的類型是選錯工具。顯示出錯的是第 3 個「查零件」。'); expect(spans(c)).toHaveLength(5); expect(spans(c)[2]).toContain('狀態：顯示出錯。這一步做得對。'); expect(spans(c)[1]).toContain('這是最早做錯的一步。');
    expect(spans(c)[3]).toContain('第 3 層'); expect(spans(c)[3]).toContain('在第 3 個裡面'); expect(c.querySelectorAll('[aria-hidden] > div')).toHaveLength(5);
  });
  it('filters, and says how many are shown', () => {
    const c = render(<TraceExplorerView explorer={TRACE}/>).container; press('顯示哪些 span', '只看模型呼叫'); expect(spans(c)).toHaveLength(2); expect(c.textContent).toContain('顯示 2／5 個'); press('顯示哪些 span', '只看顯示出錯的'); expect(spans(c)).toHaveLength(1); press('顯示哪些 span', '只看做得不對的'); expect(spans(c)).toHaveLength(3);
  });
  it('marks a span and says whether it is the root cause, a step that was fine, or a result', () => {
    const c = render(<TraceExplorerView explorer={TRACE}/>).container, mark = (i: number) => fireEvent.click(within(c.querySelectorAll<HTMLElement>('[data-trace-spans] > li')[i]).getByRole('button', { name: '標記為根因' }));
    expect(live(c)).toContain('還沒有標記'); mark(2); expect(live(c)).toContain('這一步照收到的做了，沒有做錯。它顯示出錯，是因為前面送來的東西就不對。要往前找，最早做錯的是第 2 個「決定」'); mark(4); expect(live(c)).toContain('它也不對，可是前面第 2 個「決定」已經先錯了'); mark(1); expect(live(c)).toContain('對，它是最早做錯的一步');
    expect(c.querySelector('[data-trace-spans] [aria-pressed="true"]')!.textContent).toBe('標記為根因');
  });
  it('shows the run after the fix, and the two side by side', () => {
    const c = render(<TraceExplorerView explorer={TRACE}/>).container; press('看哪一次', '修正後的那一次'); expect(live(c)).toContain('修正後沒有做錯的步驟'); expect(spans(c)).toHaveLength(4); expect(within(c).queryByRole('button', { name: '標記為根因' })).toBeNull();
    expect(live(c)).toContain('4 個 span 改變，0 個沒變，1 個只在失敗的那次，0 個只在修正後。最先改變的是「決定」。總時間差 2.0 秒，token 差 100 個。'); const rows = within(screen.getByRole('region', { name: '失敗的那次和修正後比較' })).getAllByRole('row'); expect(rows).toHaveLength(6); expect(rows[4].textContent).toContain('只在失敗那次'); expect(rows[4].textContent).toContain('沒有這一步');
  });
  it('hides a card number and cuts the text, when it is asked to', () => {
    const c = render(<TraceExplorerView explorer={TRACE}/>).container; expect(spans(c)[0]).toContain('輸入：ask L-20418'); press('記錄的內容', '遮住證號，並截短'); expect(spans(c)[0]).toContain('輸入：ask L-xxxxx；'); expect(spans(c)[0]).not.toContain('20418');
  });
  it('runs the old cases again, and says what it cannot see when only one is run', () => {
    const c = render(<TraceExplorerView explorer={TRACE}/>).container; expect(live(c)).toContain('目標案例過了，還不知道有沒有壞掉別的。只重跑這一個案例，看不到其他案例有沒有壞。'); const rows = () => within(screen.getByRole('region', { name: '評估集的結果' })).getAllByRole('row').map(r => r.textContent!);
    expect(rows()[2]).toContain('沒有重跑'); expect(rows()[3]).toContain('三（新加的）不過過原來不過，修正後過了'); press('做哪一個修正', /加一句/); press('重跑哪些案例', '整份評估集都重跑'); expect(live(c)).toContain('目標案例過了，但有舊案例壞了。修好 1 個，壞掉 1 個，維持 2 個，還是不過 0 個。修正前 3 個過，修正後 3 個過。'); expect(rows()[2]).toContain('原來過，修正後壞了');
  });
  it('goes back to the start with every control, and the mark', () => {
    const c = render(<TraceExplorerView explorer={TRACE}/>).container, start = c.innerHTML, reset = () => fireEvent.click(screen.getByRole('button', { name: '恢復預設設定' }));
    for (const group of screen.getAllByRole('group').map(g => g.getAttribute('aria-label')).filter((g): g is string => g !== null)) for (const name of within(screen.getByRole('group', { name: group })).getAllByRole('button').map(b => b.textContent!)) { press(group, name); reset(); expect(c.innerHTML, `${group} ${name}`).toBe(start); }
    fireEvent.click(within(c.querySelectorAll<HTMLElement>('[data-trace-spans] > li')[1]).getByRole('button', { name: '標記為根因' })); expect(c.innerHTML).not.toBe(start); reset(); expect(c.innerHTML).toBe(start);
  });
});
