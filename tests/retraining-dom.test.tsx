// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it } from 'vitest';
import { DEVOPS_RETRAIN_NOTICE, devopsExamples, devopsExerciseNotice, DevopsExerciseView } from '@/components/curriculum/devops-lesson';
import { RetrainExerciseBox } from '@/components/curriculum/retrain-exercise';
import { RetrainingTimelineView } from '@/components/curriculum/retraining-timeline';
import type { LessonContent } from '@/content/curriculum/schema';
import { busy, countExercise, planExercise, quiet, retrainContent } from './support/retrain-fixture';

/* OPS12: the days on screen, and the exercise box. The numbers are those of devops-retrain-check.test.ts. */
afterEach(cleanup);
const set = (label: string | RegExp, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } }), press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const cells = (table: HTMLElement) => within(table).getAllByRole('row').slice(1).map(r => [...r.children].map(e => e.textContent!));
const card = (name: string | RegExp) => screen.getByText(name, { selector: 'dt' }).nextElementSibling!.textContent!, results = () => [card('再訓練'), card(/低於 88%$/), card('最後一天的模型')];
const ROWS = '累積幾筆新資料就訓練', EVERY = '每幾天訓練一次', BELOW = '準確率低於幾 % 就訓練', WHO = '通過之後';

describe('the timeline', () => {
  const days = () => [...document.querySelectorAll('li')].map(li => li.textContent!);
  it('starts with the lesson\'s settings: results, each stretch of days, and only the days on which something happened', () => {
    const { container } = render(<RetrainingTimelineView explorer={busy()}/>); expect(container.textContent).toContain('示意資料'); expect(results()).toEqual(['2 次所有執行一共 225 分鐘', '1 天一共 10 天', 'v2準確率 93.0%、緊急的比例 95.0%']);
    expect(cells(screen.getByRole('table', { name: /每一段日子/ }))).toEqual([['1–4', 'v0', '90.0%', '95.0%'], ['5', 'v0', '86.0%（低於 88%）', '95.0%'], ['6–10', 'v2', '93.0%', '95.0%']]);
    expect(days().map(d => d.split('：')[0])).toEqual(['一開始', '第 2 天', '第 5 天', '第 6 天', '第 7 天', '第 8 天', '第 10 天']); expect(days().at(-1)).toBe('第 10 天：觸發再訓練（每 5 天），用 v3。訓練完成，分數也通過了，等人核准。');
    expect(screen.getByRole('img', { name: /第 1 到 10 天正式環境的準確率：最低 86\.0%，最高 93\.0%；低於 88%的有 1 天/ })).toBeTruthy();
  });
  it('another trigger, two at once, and who decides', () => {
    render(<RetrainingTimelineView explorer={busy()}/>); set(EVERY, '6'); expect(results()[1]).toMatch(/^4 天/); set(WHO, 'auto'); expect(results()[1]).toMatch(/^2 天/); expect(document.body.textContent).toContain('通過後自動上線');
    set(WHO, 'approval'); set(ROWS, '200'); set(EVERY, ''); expect(results().map(r => r.slice(0, 3))).toEqual(['2 次', '1 天', 'v3準'].map(r => r.slice(0, 3))); expect(document.body.textContent).toContain('累積 200 筆就再訓練');
  });
  it('a half-typed number keeps the last result, and says so', () => {
    render(<RetrainingTimelineView explorer={busy()}/>); const before = results(); set(EVERY, ''); expect(screen.getByRole('alert').textContent).toBe('至少要填一種觸發條件。下面還是上一次的結果。'); expect(results()).toEqual(before);
    expect(screen.getByLabelText(EVERY).getAttribute('aria-invalid')).toBe('true'); expect(document.getElementById(screen.getByLabelText(EVERY).getAttribute('aria-describedby')!)).toBe(screen.getByRole('alert'));
    set(EVERY, '4'); expect(screen.queryByRole('alert')).toBeNull(); expect(results()[1]).toMatch(/^4 天/);
  });
  it('days on which there was nothing new are counted, not listed; and back to the lesson\'s settings', () => {
    render(<RetrainingTimelineView explorer={quiet()}/>); const own = results(); set(EVERY, ''); set(BELOW, '88'); set(WHO, 'auto'); expect(document.body.textContent).toMatch(/另外有 1 天觸發條件也成立，但從上一次執行到那天都沒有新資料/);
    press('恢復課程的設定'); expect(results()).toEqual(own); expect((screen.getByLabelText(EVERY) as HTMLInputElement).value).toBe('5'); expect((screen.getByLabelText(BELOW) as HTMLInputElement).value).toBe('');
  });
  it('the same on the server; every control has its name, every table its caption, every id once', () => {
    expect(renderToString(<RetrainingTimelineView explorer={busy()}/>)).toBe(renderToString(<RetrainingTimelineView explorer={busy()}/>)); const { container } = render(<RetrainingTimelineView explorer={busy()}/>);
    for (const e of container.querySelectorAll('select, input')) expect(container.querySelector(`label[for="${e.id}"]`), e.outerHTML).toBeTruthy(); for (const th of container.querySelectorAll('th')) expect(th.getAttribute('scope')).toBeTruthy();
    for (const t of container.querySelectorAll('table')) expect(t.caption?.textContent).toBeTruthy(); expect(new Set([...container.querySelectorAll('[id]')].map(e => e.id)).size).toBe(container.querySelectorAll('[id]').length);
  });
});

describe('the exercises of a lesson with a retraining', () => {
  const c = retrainContent(), box = (e = planExercise()) => render(<RetrainExerciseBox exercise={e} content={c}/>), result = () => screen.queryByRole('table', { name: '你的計畫在每個學期的結果' });
  const GOOD = { [ROWS]: '200', [BELOW]: '88', 主要指標: 'accuracy', 至少多幾個百分點: '1', [WHO]: 'approval' }, fill = (a: Record<string, string>) => { Object.entries(a).forEach(([k, v]) => set(k, v)); }, floor = (v: string) => set(/^另一個指標的下限/, v);
  it('every term\'s limits, and that a person must approve, are there before anything is filled in; a gate\'s metric is no choice', () => {
    const { container } = box(); expect(container.textContent).toContain('忙碌：最多再訓練 2 次；準確率低於 88% 最多 2 天；最後一天的準確率至少 94.5%；x 訓練出來的模型不能上線（那一批匯入錯了）。'); expect(container.textContent).toContain('一定要先由人核准：分錯會影響讀者。');
    expect([...(screen.getByLabelText('主要指標') as HTMLSelectElement).options].map(o => o.text)).toEqual(['請選擇', '準確率', '緊急的比例']);
  });
  it('a plan that does it passes, with what it did in each term', () => {
    box(); fill(GOOD); floor('94'); press('檢查答案'); expect(screen.getByText('正確。')).toBeTruthy(); expect(cells(result()!)).toEqual([['忙碌', '符合', '2 次', '1 天', 'v3（95.0%）'], ['安靜', '符合', '1 次', '4 天', 'q1（92.5%）']]); expect(document.body.textContent).not.toContain('剛好對上');
  });
  it('one that does not says where and why; changing a field takes the old result away', () => {
    box(); fill({ ...GOOD, [BELOW]: '' }); floor('94'); press('檢查答案'); expect(screen.getByText('安靜：準確率低於 88% 有 9 天，最多 4 天。')).toBeTruthy(); expect(cells(result()!)[1]).toEqual(['安靜', '不符', '0 次', '9 天', 'q0（86.0%）']); set(BELOW, '88'); expect(result()).toBeNull();
  });
  it('a plan that fits the days by chance passes, and is told that it did', () => {
    const e = planExercise(); if (e.kind === 'retrain-plan') e.retrain.terms[1].limits.maxDaysBelow = 9; box(e); fill({ ...GOOD, [BELOW]: '' }); floor('94'); press('檢查答案'); expect(screen.getByText('正確。')).toBeTruthy(); expect(document.body.textContent).toContain('這組數字剛好對上這些學期的日子。');
  });
  it('a plan whose rule would let the forbidden model through passes, and is told so', () => {
    const e = planExercise(); if (e.kind === 'retrain-plan') e.retrain.terms[0].limits.never = { version: 'v1', because: '測試' }; box(e); fill({ ...GOOD, 至少多幾個百分點: '0' }); floor('94'); press('檢查答案');
    expect(screen.getByText('正確。')).toBeTruthy(); expect(document.body.textContent).toContain('你的上線規則擋不住 v1 的模型。'); expect(document.body.textContent).not.toContain('剛好對上');
  });
  it('a rule that the first model itself would not pass is judged, not an error', () => { box(); fill(GOOD); floor('96'); press('檢查答案'); expect(screen.getByText('安靜：準確率低於 88% 有 9 天，最多 4 天。')).toBeTruthy(); });
  it('the other questions in the same box, the explorers by their ids, the notice, and the reference with its results', () => {
    box(countExercise()); expect(document.body.textContent).toContain('天數與次數填整數'); expect(document.body.textContent).not.toContain('換算成分鐘'); set('再訓練幾次', '2'); set('低於門檻幾天', '1'); set('最後的資料', 'v2'); press('檢查答案'); expect(screen.getByText('正確。')).toBeTruthy(); cleanup();
    expect(devopsExamples({ devops: c } as unknown as LessonContent).map(([id]) => id)).toEqual(['busy', 'quiet']); expect(devopsExerciseNotice(c)).toBe(DEVOPS_RETRAIN_NOTICE);
    const { container } = render(<DevopsExerciseView exercise={planExercise()} content={c}/>); expect(container.textContent).toContain('結果：忙碌再訓練 2 次、低於門檻 1 天、最後是 v3 的模型；安靜再訓練 1 次、低於門檻 4 天、最後是 q1 的模型。');
  });
});
