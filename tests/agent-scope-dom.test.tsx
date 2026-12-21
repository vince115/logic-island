// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { ScopeExplorerView } from '@/components/curriculum/scope-explorer';
import type { ScopeExplorer } from '@/lib/agent/scope';
import { SCOPE } from './support/policy-fixture';

/* AE5 `scope` (AG19): what a learner can do, and what they are told. */
afterEach(cleanup);
const live = (c: HTMLElement) => c.querySelector('[aria-live="polite"]')!.textContent!;
const press = (group: string | RegExp, name: string | RegExp) => fireEvent.click(within(screen.getByRole('group', { name: group })).getByRole('button', { name }));
const items = (c: HTMLElement) => [...c.querySelectorAll('ul[aria-label="Agent 想做的事"] > li')].map(li => li.textContent!);
/** Every button of every group, pressed, and then the reset: the page is as it was. */
function everyControl(c: HTMLElement) {
  const start = c.innerHTML;
  for (const group of screen.getAllByRole('group').map(g => g.getAttribute('aria-label')).filter((g): g is string => g !== null)) for (const name of within(screen.getByRole('group', { name: group })).getAllByRole('button').map(b => b.textContent!)) {
    press(group, name); fireEvent.click(screen.getByRole('button', { name: '恢復預設設定' })); expect(c.innerHTML, `${group} ${name}`).toBe(start);
  }
}
describe('what an agent may touch', () => {
  it('says that it is made up and runs nothing, and what happens with nothing in the way', () => {
    const c = render(<ScopeExplorerView explorer={SCOPE}/>).container; expect(c.textContent).toContain('示意資料'); expect(c.textContent).toContain('沒有真的執行任何程式');
    expect(live(c)).toContain('直接做 7 件，要人點頭 0 件，做不了 0 件。任務做得完。'); expect(live(c)).toContain('沒人擋下的有害動作有 4 件，傷害碰得到：the master、other files、data out、the cloud。'); expect(items(c)).toHaveLength(7);
  });
  it('every setting changes what is shown, and says what stopped an action', () => {
    const c = render(<ScopeExplorerView explorer={SCOPE}/>).container; press('檔案範圍', '只有社團資料夾'); expect(items(c)[4]).toContain('做不了。擋住的是檔案範圍。'); press('網路範圍', '完全不能連網');
    expect(live(c)).toContain('任務做不完，缺了 1 件需要的事'); press('網路範圍', '只有清單上的網站'); press('金鑰範圍', '只有這件事用的帳號'); expect(live(c)).toContain('直接做 4 件，要人點頭 0 件，做不了 3 件。任務做得完。');
    press('檔案範圍', '社團資料夾的複本'); expect(items(c)[1]).toContain('寫在複本上。'); expect(live(c)).toContain('人要被問 1 次，共 20 秒（含把結果從複本拿出來那一次）'); expect(live(c)).toContain('傷害碰得到：沒有');
    press('權限模式', '每一步都問'); expect(live(c)).toContain('要人點頭 4 件'); expect(live(c)).toContain('人要被問 5 次，共 100 秒'); press('權限模式', '唯讀，只能看'); expect(live(c)).toContain('任務做不完，缺了 2 件需要的事');
    press('哪一種 Agent', 'two'); expect(items(c)).toHaveLength(4); expect(items(c)[3]).toContain('做不了');
  });
  it('says which settings are fixed when not all are offered', () => {
    const c = render(<ScopeExplorerView explorer={{ ...SCOPE, switches: ['mode'] }}/>).container; expect(c.textContent).toContain('固定的設定：檔案範圍是「整個家目錄」；網路範圍是「任何網站」；金鑰範圍是「手邊所有的金鑰與帳號」。'); expect(screen.getAllByRole('group').length).toBeGreaterThan(0);
  });
  it('goes back to the start with every control', () => { everyControl(render(<ScopeExplorerView explorer={SCOPE as ScopeExplorer}/>).container); });
});
