// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { DevopsExerciseBox } from '@/components/curriculum/devops-exercise';
import { DevopsExerciseView } from '@/components/curriculum/devops-lesson';
import { RolloutSimulatorView } from '@/components/curriculum/rollout-simulator';
import { OPS06 } from '@/content/curriculum/content/OPS06';
import type { RolloutScenario } from '@/lib/devops/rollout';
import type { DevopsExercise } from '@/lib/devops/types';

/* OPS06: the rollout simulator and the plan exercise with a shadow before the strategy. What the two parts themselves say is in shadow-view-dom.test.tsx. */
afterEach(cleanup);
const scenario: RolloutScenario = { fleet: { instances: 4, capacityRpm: 300, rpm: 900 }, from: { id: 'a', label: '模型 A', errorPermille: 4, p95Ms: 900, startSeconds: 240 }, to: { id: 'b', label: '模型 B', errorPermille: 40, p95Ms: 1100, startSeconds: 240 },
  strategy: { kind: 'canary', steps: [{ weight: 10, holdMinutes: 6 }, { weight: 100, holdMinutes: 5 }] }, gate: { metric: 'error-rate', max: 10, minRequests: 500 }, minutes: 40, shadow: { percent: 50, minutes: 3 } };
const explorer = (s: RolloutScenario) => ({ id: 'r', title: '影子', description: '示意', scenario: s });
const shadowBox = () => screen.getByRole('checkbox', { name: /先複製一部分請求給/ });

describe('部署模擬的影子階段', () => {
  it('課程有影子才看得到設定；沒有的課，畫面沒有它', () => {
    render(<RolloutSimulatorView explorer={explorer(scenario)}/>); expect((shadowBox() as HTMLInputElement).checked).toBe(true); cleanup();
    render(<RolloutSimulatorView explorer={explorer({ ...scenario, shadow: undefined })}/>); expect(screen.queryByRole('checkbox', { name: /影子/ })).toBeNull();
  });
  it('閘門的說明寫出它也判定影子；沒有影子的課，文字不變', () => {
    render(<RolloutSimulatorView explorer={explorer(scenario)}/>); expect(screen.getByRole('checkbox', { name: /啟用閘門.*只用於影子階段、金絲雀與藍綠/ })).toBeTruthy(); cleanup();
    render(<RolloutSimulatorView explorer={explorer({ ...scenario, shadow: undefined })}/>); expect(screen.getByRole('checkbox', { name: /啟用閘門.*；只用於金絲雀與藍綠/ })).toBeTruthy();
  });
  it('改比例會重新模擬；關掉就沒有影子，錯誤改由金絲雀的使用者碰到；恢復課程的設定', () => {
    const { container } = render(<RolloutSimulatorView explorer={explorer(scenario)}/>), percent = screen.getByLabelText('複製多少請求（%）') as HTMLInputElement;
    expect(container.textContent).toContain('複製了 1,350 個請求給 模型 B，其中 54 個錯誤'); expect(container.textContent).toContain('模型 B 0');
    fireEvent.change(percent, { target: { value: '10' } }); expect(container.textContent).toContain('請求太少，不足以判定');
    fireEvent.click(shadowBox()); expect(container.querySelector('[data-shadow]')).toBeNull(); expect(container.textContent).toContain('模型 B 21');
    fireEvent.click(screen.getByRole('button', { name: '恢復課程的設定' })); expect(percent.value).toBe('50'); expect(container.querySelector('[data-shadow="fail"]')).not.toBeNull();
  });
  it('影子的數字不能用時，不顯示舊的結果', () => {
    const { container } = render(<RolloutSimulatorView explorer={explorer(scenario)}/>); fireEvent.change(screen.getByLabelText('觀察幾分鐘'), { target: { value: '' } });
    expect(screen.getByRole('alert').textContent).toBe('還沒有填「觀察時間」。'); expect(container.querySelector('[aria-label="整段時間的總計"]')).toBeNull();
  });
});

describe('設計題', () => {
  const exercise: DevopsExercise = { id: 'x', title: '設計', statement: '設計', hints: [], explanation: '', mistakes: [], kind: 'rollout-plan', plan: { rollout: 'r', strategy: 'canary', constraints: { completeBy: 25, maxShadowRequests: 1500 }, reference: scenario.strategy, shadow: { percent: 50, minutes: 3 } } };
  const content = { rollouts: [explorer({ ...scenario, shadow: undefined, to: { ...scenario.to, errorPermille: 5 } })], exercises: [exercise] };
  const fill = (percent: string) => { for (const [label, value] of [[/各步驟/, '10/6, 100/5'], [/影子：複製多少請求/, percent], [/影子：觀察幾分鐘/, '3']] as const) fireEvent.change(screen.getByLabelText(label), { target: { value } }); fireEvent.click(screen.getByRole('button', { name: '檢查答案' })); };
  it('填影子與金絲雀，結果會說影子複製了多少', () => {
    const { container } = render(<DevopsExerciseBox exercise={exercise} content={content}/>);
    expect(container.textContent).toContain('影子複製的請求最多 1500'); expect(container.textContent).toContain('把這次部署重新模擬一次，再檢查每個條件'); fill('50'); expect(container.textContent).toContain('你的設定模擬的結果：完成（第 22 分鐘）'); expect(container.textContent).toContain('影子複製 1350 個請求');
    fill('10'); expect(container.textContent).toContain('影子階段只複製了 270 個請求，樣本不足');
  });
  it('影子看不到的問題：條件與結果都寫出來', () => {
    const faulty = { ...scenario, shadow: undefined }, both = { ...exercise, plan: { ...exercise.plan, missed: { rollout: 'tools', constraints: { maxErrors: 165 } } } } as DevopsExercise;
    const { container } = render(<DevopsExerciseBox exercise={both} content={{ ...content, rollouts: [...content.rollouts, { ...explorer(faulty), id: 'tools' }] }}/>);
    expect(container.textContent).toContain('如果新版本有影子看不到的問題，同樣的步驟要做到：錯誤的請求最多 165。'); expect(container.textContent).toContain('把這次部署模擬兩次（新版本正常、有影子看不到的問題），兩次的條件都要符合'); expect(container.textContent).not.toContain('重新模擬一次'); fill('50');
    expect(container.textContent).toContain('影子看不到的問題：回滾，錯誤 162。');
  });
  it('參考解答寫出影子，數字是有影子的模擬，也說第二次的結果', () => {
    const { container } = render(<DevopsExerciseView exercise={OPS06.devops!.exercises.at(-1)!} content={OPS06.devops!}/>);
    expect(container.textContent).toContain('其中一種設定：影子複製 40%、觀察 2 分鐘；金絲雀發布（20%／3 分 → 50%／3 分 → 100%／3 分）；模擬結果：');
    expect(container.textContent).toContain('額外的執行個體分鐘 34，第 13 分鐘完成；影子複製 720 個請求。影子看不到的問題：回滾，錯誤 162。');
  });
});
