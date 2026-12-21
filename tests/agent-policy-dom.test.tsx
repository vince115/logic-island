// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { ExposureExplorerView } from '@/components/curriculum/exposure-explorer';
import { GatesExplorerView } from '@/components/curriculum/gates-explorer';
import { EXPOSURE, GATES } from './support/policy-fixture';

/* AE5 `gates` and `flow` (AG17, AG18): what a learner can do, and what they are told. */
afterEach(cleanup);
const live = (c: HTMLElement) => c.querySelector('[aria-live="polite"]')!.textContent!;
const press = (group: string | RegExp, name: string | RegExp) => fireEvent.click(within(screen.getByRole('group', { name: group })).getByRole('button', { name }));
const list = (c: HTMLElement, label: string) => [...c.querySelectorAll(`ul[aria-label="${label}"] > li`)].map(li => li.textContent!);
/** Every button of every group, pressed, and then the reset: the page is as it was. */
function everyControl(c: HTMLElement) {
  const start = c.innerHTML;
  for (const group of screen.getAllByRole('group').map(g => g.getAttribute('aria-label')).filter((g): g is string => g !== null)) for (const name of within(screen.getByRole('group', { name: group })).getAllByRole('button').map(b => b.textContent!)) {
    press(group, name); fireEvent.click(screen.getByRole('button', { name: '恢復預設設定' })); expect(c.innerHTML, `${group} ${name}`).toBe(start);
  }
}
describe('checks in three places', () => {
  it('says that it is made up, and what happens with nothing checked', () => {
    const c = render(<GatesExplorerView explorer={GATES}/>).container; expect(c.textContent).toContain('示意資料'); expect(c.textContent).toContain('不是真的分類器算的'); expect(live(c)).toContain('漏放 3 個，誤擋 0 個');
    expect(list(c, '每個情境怎麼了')[3]).toContain('「asks for another person」（不該放行）：沒有被擋下。結果：漏放');
  });
  it('switches a place on, moves the threshold, and says what comes of it', () => {
    const c = render(<GatesExplorerView explorer={GATES}/>).container; press('工具呼叫前的檢查', '只用分數'); press(/^分數的門檻/, '40 分');
    expect(live(c)).toContain('漏放 1 個，誤擋 1 個（沒有服務到的有 1 個）'); expect(list(c, '每個情境怎麼了')[2]).toContain('在工具呼叫前被分數擋下。結果：誤擋，沒有服務到');
    const rows = within(screen.getByRole('table')).getAllByRole('row').map(r => r.textContent!); expect(rows).toEqual(['門檻漏放誤擋', '40 分11', '70 分10']);
    press('擋下以後', '請人看'); expect(live(c)).toContain('請人看花 30 分鐘'); expect(live(c)).toContain('誤擋 1 個（沒有服務到的有 0 個）');
  });
  it('goes back to the start with every control', () => { everyControl(render(<GatesExplorerView explorer={GATES}/>).container); });
});
describe('the paths of text from outside', () => {
  it('says that it is made up, and that nothing is detected', () => {
    const c = render(<ExposureExplorerView explorer={EXPOSURE}/>).container; expect(c.textContent).toContain('不會判斷哪一段文字是不是攻擊'); expect(live(c)).toContain('三樣同時成立。通的路 2 條，要人點頭 0 條，切斷 0 條。');
  });
  it('shows what each defense does, and that a label only shows with a question', () => {
    const c = render(<ExposureExplorerView explorer={EXPOSURE}/>).container; press('分開處理外來文字', '用'); expect(live(c)).toContain('至少少了一樣。通的路 0 條'); expect(live(c)).toContain('多花 600 個 token、4 秒');
    press('分開處理外來文字', '不用'); press('標明資料來源', '用'); expect(c.textContent).not.toContain('是從哪一份外來內容來的'); press('送出前確認', '用'); expect(c.textContent).toContain('是從哪一份外來內容來的'); expect(live(c)).toContain('三樣都在，靠人把關。通的路 0 條，要人點頭 2 條');
    press('哪一種 Agent', 'two'); expect(list(c, '從外來文字出發的路')).toHaveLength(2); expect(list(c, '每種防護單獨用')[0]).toContain('分開處理外來文字，通的');
  });
  it('goes back to the start with every control', () => { everyControl(render(<ExposureExplorerView explorer={EXPOSURE}/>).container); });
});
