// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { BackupPlanner, OpsExerciseBox, PlanComparer } from '../src/components/curriculum/ops-explorer';
import type { OpsExercise, RecoveryPlansExample } from '../src/content/curriculum/schema';
import type { BackupPlan, RecoveryOption } from '../src/lib/ops/sim';

/* CLD14: how long the service is away beside the restore, and the choice of a plan, as a learner uses them. */
afterEach(cleanup);
const plan: BackupPlan = { fullAt: [180, 1620], incrementalAt: [], logEvery: 5, restore: { full: 30, incremental: 10, logPerHour: 4 } };
const steps = { before: [{ label: '發現故障', minutes: 10 }, { label: '決定還原', minutes: 15 }], after: [{ label: '切換流量', minutes: 25 }] };
const options: RecoveryOption[] = [
  { id: 'same', name: '同區每日快照', monthly: 900, every: 1440, arrives: 60, survives: ['host', 'zone', 'delete'], steps: [{ label: '還原', minutes: 150 }] },
  { id: 'cross', name: '跨區快照', monthly: 1500, every: 1440, arrives: 60, survives: ['host', 'zone', 'region', 'delete'], steps: [{ label: '還原', minutes: 120 }, { label: '切換流量', minutes: 30 }] },
  { id: 'twin', name: '跨區匯出檔', monthly: 1500, every: 720, arrives: 60, survives: ['host', 'zone', 'region', 'delete'], steps: [{ label: '匯入', minutes: 150 }] },
  { id: 'standby', name: '跨區待命', monthly: 9000, every: 0, arrives: 1, survives: ['host', 'zone', 'region'], steps: [{ label: '切換流量', minutes: 10 }] },
];
const words = { title: '題目', statement: '說明', hints: ['提示'], explanation: '解說', mistakes: [{ answer: { plan: 'same' }, why: '原因' }] };
const choose: OpsExercise = { id: 'x-choose', ...words, task: 'choose-plan', options, target: { rpo: 1500, rto: 150, against: ['region'] } };
const check = () => fireEvent.click(screen.getByRole('button', { name: '檢查答案' }));

describe('the choice of a plan', () => {
  it('lists every plan with what the learner needs to work it out, and never whether it meets the targets', () => {
    render(<OpsExerciseBox exercise={choose}/>);
    const group = screen.getByRole('group', { name: '選出達到全部目標之中最便宜的方案' });
    expect(within(group).getAllByRole('radio').map(r => r.closest('label')!.querySelector('strong')!.textContent)).toEqual(['同區每日快照', '跨區快照', '跨區匯出檔', '跨區待命', '沒有方案達標']);
    const cross = screen.getByRole('radio', { name: /^跨區快照/ }).closest('label')!;
    expect(cross.textContent).toContain('每 24 小時一份，做好後 60 分鐘才能用'); expect(cross.textContent).toContain('還原 120 分鐘、切換流量 30 分鐘'); expect(cross.textContent).toContain('每月 1,500 元');
    expect(screen.getByRole('radio', { name: /^跨區待命/ }).closest('label')!.textContent).toContain('持續複寫，落後 1 分鐘');
    expect(group.textContent).not.toMatch(/達標(?!$)|1500 分鐘|應付不了/);
  });
  it('asks for a choice, explains a wrong one, and accepts the right one', () => {
    render(<OpsExerciseBox exercise={choose}/>);
    check(); expect(screen.getByText('還沒有選方案。')).toBeTruthy();
    fireEvent.click(screen.getByRole('radio', { name: /^同區每日快照/ })); expect(screen.queryByText('還沒有選方案。')).toBeNull();
    check(); expect(screen.getByText(/應付不了「整個區域故障」/)).toBeTruthy();
    fireEvent.click(screen.getByRole('radio', { name: /^跨區快照/ })); check();
    expect(screen.getByText('正確。')).toBeTruthy(); expect(screen.getByText(/月費相同，選哪一個都對/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '清除' }));
    expect(screen.queryByText('正確。')).toBeNull(); expect(screen.getAllByRole('radio').some(r => (r as HTMLInputElement).checked)).toBe(false);
  });
});

describe('how times and copies are written', () => {
  it('writes a long time in hours and minutes, and a copy that can be used at once says so', () => {
    const long: RecoveryPlansExample = { id: 'l', title: '時間', description: '說明', target: { rpo: 1500, rto: 600, against: ['account'] }, rpos: [1500], rtos: [600],
      options: [{ ...options[1], arrives: 0, steps: [{ label: '還原', minutes: 185 }], survives: ['account'] }, { ...options[2], every: 30, survives: ['host'] }] };
    render(<PlanComparer example={long}/>);
    const row = screen.getByRole('row', { name: /^跨區快照/ });
    expect(row.textContent).toContain('每 24 小時一份，做好就能用'); expect(row.textContent).toContain('3 小時 5 分鐘');
    expect(screen.getByRole('row', { name: /^跨區匯出檔/ }).textContent).toContain('每 30 分鐘一份，做好後 60 分鐘才能用');
    expect(screen.getByRole('row', { name: /^跨區匯出檔/ }).textContent).toContain('應付不了帳號被入侵，備份也被刪除');
    expect(screen.getByRole('option', { name: '25 小時' })).toBeTruthy(); expect(screen.getByRole('option', { name: '10 小時' })).toBeTruthy();
  });
});

describe('the time the service is away', () => {
  it('is a third number of the exercise when it gives the steps, and the box says which steps there are', () => {
    render(<OpsExerciseBox exercise={{ id: 'x-rto', ...words, task: 'restore', plan, failureAt: 1533, steps }}/>);
    for (const [label, value] of [['最多能還原到第幾分鐘', '1530'], ['會遺失幾分鐘的資料', '3'], ['從故障到恢復服務共幾分鐘', '170']]) fireEvent.change(screen.getByLabelText(label), { target: { value } });
    check(); expect(screen.getByText('正確。')).toBeTruthy();
  });
  it('is drawn under a restore example that gives the steps, and follows the failure time; without them nothing is added', () => {
    const { rerender } = render(<BackupPlanner example={{ id: 'b', title: '備份', description: '說明', plan, failureAt: 1533, steps }}/>);
    expect(screen.getByText(/發現故障 10 分鐘 → 決定還原 15 分鐘 → 還原 120 分鐘 → 切換流量 25 分鐘/)).toBeTruthy();
    expect(screen.getByText(/共 170 分鐘/)).toBeTruthy();
    fireEvent.change(screen.getByLabelText('故障時間'), { target: { value: '1700' } });
    expect(screen.getByText(/共 86 分鐘/)).toBeTruthy();
    rerender(<BackupPlanner example={{ id: 'b', title: '備份', description: '說明', plan, failureAt: 1533 }}/>);
    expect(screen.queryByText(/從故障到恢復服務/)).toBeNull();
    expect(screen.getByText(/RTO 還要加上偵測故障與切換的時間/)).toBeTruthy();
  });
});

describe('the comparison of plans', () => {
  const example: RecoveryPlansExample = { id: 'p', title: '四個方案', description: '說明', options, target: { rpo: 1500, rto: 150, against: ['region'] }, rpos: [5, 1500], rtos: [30, 150] };
  const row = (name: string) => screen.getByRole('row', { name: new RegExp(`^${name}`) });
  it('says in words for each plan whether it meets the targets and why not, and names the cheapest', () => {
    render(<PlanComparer example={example}/>);
    expect(row('同區每日快照').textContent).toContain('應付不了整個區域故障'); expect(row('跨區快照').textContent).toContain('達標');
    expect(row('跨區待命').textContent).toContain('1 分鐘');
    expect(screen.getByRole('status').textContent).toContain('最便宜的達標方案：跨區快照、跨區匯出檔，每月 1,500 元（月費相同）');
  });
  it('follows the targets and the failures, says when no plan meets them, and goes back to the start', () => {
    render(<PlanComparer example={example}/>);
    fireEvent.change(screen.getByLabelText('RPO：最多遺失'), { target: { value: '5' } });
    expect(screen.getByRole('status').textContent).toContain('最便宜的達標方案：跨區待命，每月 9,000 元');
    expect(row('跨區快照').textContent).toContain('遺失的資料超過 RPO');
    fireEvent.click(screen.getByRole('checkbox', { name: '資料被誤刪' }));
    // The three ways out that CLD14's section 5 teaches; a dearer plan is not one: a standby copies the deletion as well.
    expect(screen.getByRole('status').textContent).toBe('沒有方案達標：放寬其中一個目標、縮短最花時間的步驟，或同時採用兩個方案。'); expect(row('跨區待命').textContent).toContain('應付不了資料被誤刪');
    fireEvent.click(screen.getByRole('button', { name: '重設' }));
    expect(screen.getByRole('status').textContent).toContain('跨區快照、跨區匯出檔');
  });
});
