// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it } from 'vitest';
import { DEVOPS_DRIFT_NOTICE, devopsExamples, devopsExerciseNotice, DevopsExerciseView } from '@/components/curriculum/devops-lesson';
import { DriftCase } from '@/components/curriculum/drift-case';
import { DriftExerciseBox } from '@/components/curriculum/drift-exercise';
import { DriftView } from '@/components/curriculum/drift-view';
import type { LessonContent } from '@/content/curriculum/schema';
import { driftContent, ruleExercise, tenWeeks } from './support/drift-fixture';

/* OPS14: the weeks on screen, and the exercise box. The numbers are those of devops-drift-check.test.ts. */
afterEach(cleanup);
const set = (label: string | RegExp, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } }), press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const cells = (name: RegExp) => within(screen.getByRole('table', { name })).getAllByRole('row').slice(1).map(r => [...r.children].map(e => e.textContent!));
const WATCH = '看哪一個數字', OP = '比較', LIMIT = /^門檻/, HOLD = /^再持續幾週才通知/, rule = (series: string, op: string, limit: string, hold: string) => { set(WATCH, series); set(OP, op); set(LIMIT, limit); set(HOLD, hold); };
const back = (weeks: number) => { for (let i = 0; i < weeks; i++) press('上一步'); };

describe('the weeks', () => {
  it('starts at the last week: what its topics are beside the reference, and every week in a table', () => {
    const { container } = render(<DriftView explorer={tenWeeks()}/>); expect(container.textContent).toContain('示意資料'); expect(container.textContent).toContain('第 10 週結束時（共 10 週）');
    expect(cells(/^主題：基準（空心）和第 10 週（實心）/)).toEqual([['進度', '50.0%', '50.0%', '0.000'], ['運費', '30.0%', '30.0%', '0.000'], ['退貨', '20.0%', '20.0%', '0.000']]);
    const weeks = cells(/^每週的數字/); expect(weeks).toHaveLength(10); expect(weeks[2].slice(0, 3)).toEqual(['3', '0.416', '93.0%']); expect(weeks[5][2]).toBe('75.0%');
  });
  it('a score that has not come in is said to be missing, in the table and in the chart: never 0, never the week before', () => {
    render(<DriftView explorer={tenWeeks()}/>); expect(cells(/^每週的數字/).at(-1)![2]).toBe('尚未評分'); const chart = () => document.querySelector('[data-series="quality"]')!; expect([...chart().querySelectorAll('text')].filter(t => t.textContent === '?')).toHaveLength(1);
    expect(chart().querySelectorAll('circle')).toHaveLength(9); back(4); expect(cells(/^每週的數字/).map(r => r[2])).toEqual(['92.0%', '91.0%', '93.0%', '92.0%', '91.0%', '尚未評分']); expect(chart().querySelectorAll('circle')).toHaveLength(5);
    expect(cells(/^每週的數字/).flat().join()).not.toContain(',0.0%');
  });
  it('says under the charts what each ground and mark is; the question mark only where there is a score to wait for', () => {
    render(<DriftView explorer={tenWeeks()}/>); expect(document.body.textContent).toContain('藍色的一欄是現在看的這一週，「?」是分數還沒有出來，虛線是告警的門檻。'); cleanup();
    const x = tenWeeks(); delete x.labels; render(<DriftView explorer={x}/>); expect(document.body.textContent).toContain('藍色的一欄是現在看的這一週，虛線是告警的門檻。'); expect(document.body.textContent).not.toContain('「?」');
  });
  it('a step back hides the weeks after it, and names what adds most to the distance', () => {
    render(<DriftView explorer={tenWeeks()}/>); back(7); expect(document.body.textContent).toContain('第 3 週，主題的 PSI 是 0.416。貢獻最大的是「運費」：從 30.0% 變成 12.0%。'); expect(cells(/^每週的數字/)).toHaveLength(3); expect(document.querySelectorAll('[data-series="topic"] circle')).toHaveLength(3);
    set('看哪一種分布', 'answer'); expect(document.body.textContent).toContain('第 3 週，回答的種類的 PSI 是 0.000。'); expect(document.body.textContent).not.toContain('貢獻最大的是'); expect(document.body.textContent).not.toContain('累積比例');
  });
  it('a step back also takes away what happened later: its ground, its name, and what a rule made of it', () => {
    const { container } = render(<DriftView explorer={tenWeeks()}/>), grounds = () => [...document.querySelectorAll('[data-series="topic"] [data-incident]')].map(e => e.getAttribute('data-incident')), text = () => container.textContent!;
    expect(grounds()).toEqual(['holiday', 'rules']); expect(text()).toContain('是事後才查出來的'); expect(text()).toContain('規定改了：第 6–7 週'); rule('quality', '<', '85', '0'); expect(text()).toContain('10 週裡通知 1 次。');
    back(4); expect(text()).toContain('規定改了：第 6 週'); expect(text()).not.toContain('第 6–7 週'); expect(text()).toContain('6 週裡通知 0 次。'); expect(text()).toContain('規定改了（第 6 週開始）：到第 6 週結束時還沒有通知。');
    back(1); expect(grounds()).toEqual(['holiday']); expect(text()).not.toContain('規定改了'); expect(text()).toContain('5 週裡通知 0 次。');
  });
  it('a notification outside every ground is said to be just that', () => {
    render(<DriftView explorer={tenWeeks({ incidents: [{ id: 'rules', label: '規定改了', start: 5, end: 7 }] })}/>); rule('topic', '>', '0.25', '0'); expect(document.body.textContent).toContain('10 週裡通知 1 次，其中 1 次不在紅底的週次裡。');
  });
  it('only an ordered distribution has the gap of its running total', () => {
    const x = tenWeeks(); x.features[0].ordered = true; render(<DriftView explorer={x}/>); back(7); expect(document.body.textContent).toContain('累積比例的最大差距是 30.0 個百分點。');
  });
  it('a rule on the topics, and one on the score: when each tells, and what the second one saw', () => {
    render(<DriftView explorer={tenWeeks()}/>); rule('topic', '>', '0.25', '0'); expect(document.body.textContent).toContain('主題的 PSI > 0.25，立刻通知：10 週裡通知 1 次。'); expect(document.body.textContent).toContain('年節（第 3 週開始）：第 3 週通知。'); expect(document.body.textContent).toContain('規定改了（第 6 週開始）：這條規則沒有通知。');
    rule('quality', '<', '85', '0'); expect(document.body.textContent).toContain('規定改了（第 6 週開始）：第 7 週通知，晚了 1 週。'); expect(cells(/^每週的數字/).map(r => r[3])).toEqual(['還沒有分數', '未觸發（看到 92.0%）', '未觸發（看到 91.0%）', '未觸發（看到 93.0%）', '未觸發（看到 92.0%）', '未觸發（看到 91.0%）', '觸發中（看到 75.0%）', '觸發中（看到 74.0%）', '已恢復（看到 92.0%）', '未觸發（看到 93.0%）']);
  });
  it('a half-typed number keeps the last rule, and says so; and back to the lesson\'s rule', () => {
    render(<DriftView explorer={tenWeeks()}/>); rule('topic', '>', '0.3', '0'); set(LIMIT, ''); expect(screen.getByRole('alert').textContent).toBe('還沒有填「門檻」。下面還是上一條規則的結果。'); expect(document.body.textContent).toContain('主題的 PSI > 0.3，');
    const field = screen.getByLabelText(LIMIT); expect(field.getAttribute('aria-invalid')).toBe('true'); expect(document.getElementById(field.getAttribute('aria-describedby')!)).toBe(screen.getByRole('alert')); press('恢復課程的規則'); expect(screen.queryByRole('alert')).toBeNull(); expect(document.body.textContent).toContain('主題的 PSI > 0.25，');
  });
  it('the same on the server; every control has its name, every table its caption, every id once', () => {
    expect(renderToString(<DriftView explorer={tenWeeks()}/>)).toBe(renderToString(<DriftView explorer={tenWeeks()}/>)); const { container } = render(<DriftView explorer={tenWeeks()}/>);
    for (const e of container.querySelectorAll('select, input')) expect(container.querySelector(`label[for="${e.id}"]`), e.outerHTML).toBeTruthy(); for (const t of container.querySelectorAll('table')) expect(t.caption?.textContent).toBeTruthy();
    expect(new Set([...container.querySelectorAll('[id]')].map(e => e.id)).size).toBe(container.querySelectorAll('[id]').length); for (const e of container.querySelectorAll('svg[role="img"]')) expect(document.getElementById(e.getAttribute('aria-labelledby')!)!.textContent).toBeTruthy();
  });
});

describe('a service in one table', () => {
  const brief = tenWeeks({ brief: true, labels: { delay: 0, correct: Array(10).fill(92), total: Array(10).fill(100) } });
  it('both distances and the score, week by week; nothing to set, and the answer is not given away', () => {
    const { container } = render(<DriftCase explorer={brief}/>); expect(cells(/^每週的數字/)[2]).toEqual(['3', '0.416', '0.000', '92.0%']); expect(container.querySelectorAll('button, select, input')).toHaveLength(0);
    for (const told of ['漂移', '回滾', '再訓練', '不處理', '更新']) expect(container.textContent).not.toContain(told); expect(container.textContent).toContain('示意資料');
  });
  it('a lesson shows it in place of the whole explorer', () => {
    const shown = (x = tenWeeks()) => (devopsExamples({ devops: { drifts: [x], exercises: [] } } as unknown as LessonContent)[0][1] as { type: unknown }).type; expect(shown(brief)).toBe(DriftCase); expect(shown()).not.toBe(DriftCase);
  });
});

describe('the exercises of a lesson with a drift', () => {
  const c = driftContent(), box = (e = ruleExercise()) => render(<DriftExerciseBox exercise={e} content={c}/>);
  it('says what is to be found and within which limits before anything is filled in', () => {
    const { container } = box(); expect(container.textContent).toContain('要抓到的事：「規定改了」（第 6–7 週）。'); expect(container.textContent).toContain('條件：每一件都在開始後 1 週內通知；誤報最多 0 次。'); expect((screen.getByLabelText(WATCH) as HTMLSelectElement).value).toBe('');
  });
  it('a rule that does it passes; one that watches the topics is told what it missed and what it found instead', () => {
    box(); rule('quality', '<', '85', '0'); press('檢查答案'); expect(screen.getByText('正確。')).toBeTruthy(); expect(document.body.textContent).toContain('你的規則評估的結果：「規定改了」在第 7 週通知；誤報 0 次。');
    rule('topic', '>', '0.25', '0'); press('檢查答案'); expect(screen.getByText('「規定改了」從頭到尾都沒有通知（漏掉了）。')).toBeTruthy(); expect(document.body.textContent).toContain('誤報 1 次（第 3 週）。');
  });
  it('nothing filled in: each field is asked for, and there is no result', () => {
    box(); press('檢查答案'); expect(document.body.textContent).toContain('還沒有選擇「看哪一個數字」。'); expect(document.body.textContent).not.toContain('你的規則評估的結果');
  });
  it('blanks in weeks, distances and words; the solution is worked out by the engine', () => {
    const e = c.exercises[1]; box(e); set('第 3 週的 PSI', '0.416'); set('貢獻最大的主題', '運費'); set('第幾週變差', '6 週'); set('第幾週知道', '7'); press('檢查答案'); expect(screen.getByText('正確。')).toBeTruthy(); cleanup();
    const { container } = render(<DevopsExerciseView exercise={ruleExercise()} content={c}/>); expect(container.textContent).toContain('正確率 < 85%，立刻通知；評估結果：通知 1 次、誤報 0 次；「規定改了」晚 1 週通知。');
  });
  it('blanks that are all names say so, not how many decimals a distance has', () => {
    const numbers = c.exercises[1], said = (e: typeof numbers) => { const { container } = box(e); const text = container.textContent!; cleanup(); return text; };
    const names = { ...numbers, blanks: [{ id: 'kind', label: '哪一種改變', query: { task: 'drift', drift: 'ten', metric: 'kind', over: 250, below: 850 } }, { id: 'do', label: '先做什麼', query: { task: 'drift', drift: 'ten', metric: 'action', over: 250, below: 850 } }] } as typeof numbers;
    expect(said(numbers)).toContain('PSI 填三位小數'); expect(said(names)).toContain('照題目列出的名稱填'); expect(said(names)).not.toContain('三位小數');
  });
  it('the notice speaks of weeks, not of minutes', () => { expect(devopsExerciseNotice(c)).toBe(DEVOPS_DRIFT_NOTICE); expect(DEVOPS_DRIFT_NOTICE).not.toContain('分鐘'); });
});
