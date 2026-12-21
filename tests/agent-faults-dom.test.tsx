// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { FaultsExplorerView } from '@/components/curriculum/faults-explorer';
import { FAULTS } from './support/faults-fixture';

/* AE1 `faults` (AG22): what a learner can do, and what they are told. */
afterEach(cleanup);
const live = (c: HTMLElement) => c.querySelector('[aria-live="polite"]')!.textContent!;
const press = (group: string, name: string | RegExp) => fireEvent.click(within(screen.getByRole('group', { name: group })).getByRole('button', { name }));
const calls = (c: HTMLElement) => [...c.querySelectorAll('ol > li')].map(li => li.textContent!);
describe('a tool that fails', () => {
  it('says that it is made up, and what the job came to', () => {
    const c = render(<FaultsExplorerView explorer={FAULTS}/>).container; expect(c.textContent).toContain('示意資料'); expect(c.textContent).toContain('沒有真的呼叫任何服務');
    expect(live(c)).toContain('做完 3 件，共 3 件。全部完成。'); expect(live(c)).toContain('外面做了 3 次「一筆扣款」，應該是 3 次。沒有重複。'); expect(live(c)).toContain('呼叫 4 次，共 4.4 秒，560 個 token。'); expect(live(c)).toContain('0.1 秒內最多 40 次重試');
    expect(calls(c)).toHaveLength(4); expect(calls(c)[1]).toContain('503，暫時忙線'); expect(calls(c)[1]).toContain('接著等 0.5 秒');
  });
  it('does the thing twice without a key, and says so in words, not in colour', () => {
    const c = render(<FaultsExplorerView explorer={FAULTS}/>).container; press('哪一種情況', '回應遺失');
    expect(live(c)).toContain('外面做了 4 次「一筆扣款」，應該是 3 次。多做了 1 次，是重複。'); expect(calls(c)[1]).toContain('逾時，沒有收到回答'); expect(calls(c)[1]).toContain('外面做了一次');
    press('重送的時候', '帶同一把冪等鍵'); expect(live(c)).toContain('沒有重複'); expect(calls(c)[2]).toContain('對方認得這把鍵，沒有再做一次');
    press('失敗以後最多再試幾次', '不重試'); expect(live(c)).toContain('有 1 件外面其實做了，卻回報沒做成'); expect(live(c)).toContain('做完 2 件，共 3 件。還有 1 件沒做成。');
  });
  it('a read has nothing to double', () => { const c = render(<FaultsExplorerView explorer={FAULTS}/>).container; press('哪一種情況', '只是查詢'); expect(live(c)).toContain('「查庫存」只讀取，外面不會改變。'); });
  it('names the reason that it stopped, for every item', () => {
    render(<FaultsExplorerView explorer={FAULTS}/>); press('哪一種情況', '整個掛掉'); const table = within(screen.getByRole('region', { name: '每一件的結果' })).getAllByRole('row').map(r => r.textContent!);
    expect(table[1]).toContain('失敗，回報錯誤重試的次數用完'); press('斷路器', '連續失敗 3 次就不再呼叫'); press('試完還是不行', '改用備援工具'); expect(within(screen.getByRole('region', { name: '每一件的結果' })).getAllByRole('row')[2].textContent).toContain('改用備援，完成斷路器打開，不再呼叫');
  });
  it('goes back to the start with every control', () => {
    const c = render(<FaultsExplorerView explorer={FAULTS}/>).container, start = c.innerHTML;
    for (const group of screen.getAllByRole('group').map(g => g.getAttribute('aria-label')).filter((g): g is string => g !== null)) for (const name of within(screen.getByRole('group', { name: group })).getAllByRole('button').map(b => b.textContent!)) { press(group, name); fireEvent.click(screen.getByRole('button', { name: '恢復預設設定' })); expect(c.innerHTML, `${group} ${name}`).toBe(start); }
  });
});
