// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { RoundsExplorerView } from '@/components/curriculum/rounds-explorer';
import { ROUNDS } from './support/rounds-fixture';

/* AE `rounds` (AG10): what a learner can do, and what they are told. */
afterEach(cleanup);
const live = (c: HTMLElement) => c.querySelector('[aria-live="polite"]')!.textContent!;
const press = (group: string, name: string | RegExp) => fireEvent.click(within(screen.getByRole('group', { name: group })).getByRole('button', { name }));
const rounds = (c: HTMLElement) => [...c.querySelectorAll('ol > li')].map(li => li.textContent!);
describe('looking round after round', () => {
  it('says that it is made up, and what each question came to', () => {
    const c = render(<RoundsExplorerView explorer={ROUNDS}/>).container; expect(c.textContent).toContain('示意資料'); expect(c.textContent).toContain('不是模型想出來的');
    expect(live(c)).toContain('Agent：答對，而且有根據。查 1 次，問模型 2 次，共 39 個 token。結束的原因：資料夠了。'); expect(live(c)).toContain('固定查一次：答對，而且有根據。查 1 次，問模型 1 次，共 24 個 token。');
    expect(live(c)).toContain('全部 7 題：Agent 答對 7 題，查 10 次'); expect(live(c)).toContain('固定查一次答對 2 題，查 7 次');
  });
  it('asks again in other words, and shows each look', () => {
    const c = render(<RoundsExplorerView explorer={ROUNDS}/>).container; press('問哪一題', 'ccc');
    expect(rounds(c)).toHaveLength(2); expect(rounds(c)[0]).toContain('問法是「ccc」'); expect(rounds(c)[0]).toContain('沒有找到要找的'); expect(rounds(c)[1]).toContain('問法是「bbb」'); expect(rounds(c)[1]).toContain('找到了要找的');
    press('沒查到想要的時候', '用同樣的問法再查'); expect(rounds(c)).toHaveLength(3); expect(live(c)).toContain('Agent：沒有查到，照實說（資料裡其實有）。'); expect(live(c)).toContain('結束的原因：到了最多的次數');
  });
  it('says which sentence rests on a passage that says so', () => {
    const c = render(<RoundsExplorerView explorer={ROUNDS}/>).container; press('問哪一題', 'abbc'); const table = within(screen.getByRole('region', { name: '答案的每一句和出處' })).getAllByRole('row').map(r => r.textContent!);
    expect(table.some(r => r.includes('Agent2100table：T3/F那一筆真的這樣寫'))).toBe(true); expect(table.some(r => r.includes('固定查一次2100d2那一筆沒有這樣寫'))).toBe(true); expect(c.textContent).toContain('只查到一部分，卻照樣回答');
  });
  it('a question that needs nothing is not looked up, and goes back to the start', () => {
    const c = render(<RoundsExplorerView explorer={ROUNDS}/>).container, start = c.innerHTML; press('問哪一題', 'ab');
    const hello = screen.getAllByRole('button', { name: 'ab' }); expect(hello.length).toBeGreaterThan(0);
    for (const group of screen.getAllByRole('group').map(g => g.getAttribute('aria-label')).filter((g): g is string => g !== null && g !== '問哪一題')) for (const name of within(screen.getByRole('group', { name: group })).getAllByRole('button').map(b => b.textContent!)) { press(group, name); fireEvent.click(screen.getByRole('button', { name: '恢復預設設定' })); expect(c.innerHTML, `${group} ${name}`).toBe(start); }
  });
});
