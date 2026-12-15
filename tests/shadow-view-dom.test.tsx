// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { ShadowFields, ShadowReport } from '@/components/curriculum/shadow-view';
import { simulateRollout, type RolloutScenario } from '@/lib/devops/rollout';
import { readShadow, shadowFieldsOf } from '@/lib/devops/shadow-form';

/*
 * OPS-ENGINES D2a, the screen (docs/curriculum/OPS5_ENGINES.md §4): the shadow phase's settings and what it showed, as two
 * parts the rollout simulator will hold (P0). The numbers are those the specification worked out apart from the code.
 */
afterEach(cleanup);
const scenario = (over: Partial<RolloutScenario> = {}): RolloutScenario => ({ fleet: { instances: 4, capacityRpm: 300, rpm: 1000 },
  from: { id: 'v1', label: 'v1', errorPermille: 1, p95Ms: 200, startSeconds: 90 }, to: { id: 'v2', label: 'v2', errorPermille: 50, p95Ms: 220, startSeconds: 90 },
  strategy: { kind: 'rolling', maxSurge: 1, maxUnavailable: 0 }, gate: { metric: 'error-rate', max: 5, minRequests: 100 }, shadow: { percent: 50, minutes: 3 }, minutes: 12, ...over });
const good = { id: 'v2', label: 'v2', errorPermille: 2, p95Ms: 220, startSeconds: 90 };
const report = (s: RolloutScenario) => render(<ShadowReport scenario={s} result={simulateRollout(s)}/>).container.textContent!;

describe('the shadow\'s fields', () => {
  it('read back as the lesson\'s own shadow; off, there is none, whatever the numbers say', () => {
    const fields = shadowFieldsOf({ percent: 50, minutes: 3 });
    expect(fields).toEqual({ on: true, percent: '50', minutes: '3' }); expect(readShadow(fields)).toEqual({ shadow: { percent: 50, minutes: 3 }, issues: [] });
    expect(readShadow({ on: false, percent: 'x', minutes: '' })).toEqual({ issues: [] });
  });
  it('say which number is wrong', () => {
    expect(readShadow({ on: true, percent: '０', minutes: '3' }).issues).toEqual([{ field: 'percent', text: '複製的比例要填 1 到 100 的整數（%）。' }]);
    expect(readShadow({ on: true, percent: '50%', minutes: '' }).issues).toEqual([{ field: 'percent', text: '「複製的比例」要填整數。' }, { field: 'minutes', text: '還沒有填「觀察時間」。' }]);
  });
  it('are labelled, are off while the shadow is off, and name their own problem', () => {
    function Harness() { const [f, set] = useState(shadowFieldsOf({ percent: 50, minutes: 3 })); return <ShadowFields fields={f} set={set} newer="v2"/>; }
    const { container } = render(<Harness/>);
    const percent = screen.getByLabelText('複製多少請求（%）'), box = screen.getByRole('checkbox', { name: /先複製一部分請求給 v2/ });
    expect((percent as HTMLInputElement).value).toBe('50'); fireEvent.change(percent, { target: { value: '0' } });
    expect(screen.getByRole('alert').textContent).toBe('複製的比例要填 1 到 100 的整數（%）。');
    expect(percent.getAttribute('aria-invalid')).toBe('true'); expect(percent.getAttribute('aria-describedby')).toBe(screen.getByRole('alert').id);
    expect(screen.getByLabelText('觀察幾分鐘').hasAttribute('aria-invalid')).toBe(false);
    fireEvent.click(box); expect(screen.queryByRole('alert')).toBeNull();
    expect([...container.querySelectorAll('input:not([type=checkbox])')].every(i => (i as HTMLInputElement).disabled)).toBe(true);
    fireEvent.click(box); expect((percent as HTMLInputElement).value).toBe('0');
  });
});

describe('what the shadow showed', () => {
  it('the worked example: 1,500 copied, 75 errors nobody saw, and the rollout never begins', () => {
    const text = report(scenario());
    expect(text).toContain('第 2–4 分鐘複製了 1,500 個請求給 v2，其中 75 個錯誤（50‰），p95 220 ms。');
    expect(text).toContain('閘門未通過：第 5 分鐘移除 v2，部署沒有開始。'); expect(text).toContain('使用者收到的都是 v1 的回答');
    const rows = within(screen.getByRole('table', { name: '影子階段每分鐘複製的請求' })).getAllByRole('row');
    expect(rows.slice(1).map(r => [...r.children].map(c => c.textContent))).toEqual([['2', '500', '25', '0'], ['3', '500', '25', '0'], ['4', '500', '25', '0']]);
  });
  it('a change is read out without the whole table', () => {
    const { container } = render(<ShadowReport scenario={scenario()} result={simulateRollout(scenario())}/>);
    expect(container.querySelector('[aria-live="polite"]')!.querySelector('table')).toBeNull();
  });
  it('passed, not enough requests, and no gate are said differently', () => {
    expect(report(scenario({ to: good }))).toContain('閘門通過：第 5 分鐘開始正式部署，影子階段的執行個體留下來繼續用。');
    expect(report(scenario({ to: good, gate: { metric: 'error-rate', max: 5, minRequests: 5000 } }))).toContain('請求太少，不足以判定，視同未通過：第 5 分鐘移除 v2，部署沒有開始。');
    expect(report(scenario({ gate: undefined }))).toContain('沒有閘門，所以只有觀察：第 5 分鐘照樣開始正式部署。');
  });
  it('copies the new instances had no room for are told apart from the users\' requests', () => {
    expect(report(scenario({ fleet: { instances: 4, capacityRpm: 200, rpm: 1000 }, shadow: { percent: 100, minutes: 2 } }))).toContain('另有 400 個複製的請求超過 v2 的承接量而遺失，使用者不受影響。');
    cleanup(); expect(report(scenario())).not.toContain('承接量');
  });
  it('a shadow the timeline ends before has no verdict yet; without a shadow there is nothing', () => {
    expect(report(scenario({ minutes: 4 }))).toContain('模擬的時間內，影子階段還沒有結束。'); expect(screen.getAllByRole('row')).toHaveLength(3); cleanup();
    report(scenario({ minutes: 2 })); expect(screen.queryByRole('table')).toBeNull(); cleanup();
    expect(report(scenario({ shadow: undefined }))).toBe('');
  });
});
