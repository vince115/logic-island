import { describe, expect, it } from 'vitest';
import { answerKeys, checkDevopsAnswer, constraintTexts, devopsContentProblems, devopsQueryValue, matchesDevopsValue, referenceAnswer, simulatePlan } from '@/lib/devops/check';
import { MAX_MINUTES, type AppVersion, type Gate, type RolloutScenario, type Strategy } from '@/lib/devops/rollout';
import { shadowIssues } from '@/lib/devops/shadow';
import type { DevopsExercise, DevopsLessonContent, RolloutMetric, RolloutPlanTask } from '@/lib/devops/types';

/*
 * OPS06: what an exercise can ask about a shadow before the strategy (D2a, docs/curriculum/OPS5_ENGINES.md §4), and a plan
 * that sets one. The numbers are worked out by hand: 900 requests a minute, model B ready after 4 minutes, 50 % copied
 * for 3 minutes is 1,350 requests, 40 ‰ of them 54 errors; the 10 % of the same 3 minutes, 270, are too few to judge.
 */
const a: AppVersion = { id: 'a', label: '模型 A', errorPermille: 4, p95Ms: 900, startSeconds: 240 }, b: AppVersion = { ...a, id: 'b', label: '模型 B', errorPermille: 5 };
const gate: Gate = { metric: 'error-rate', max: 10, minRequests: 500 }, canary: Strategy = { kind: 'canary', steps: [{ weight: 10, holdMinutes: 6 }, { weight: 50, holdMinutes: 5 }, { weight: 100, holdMinutes: 5 }] };
const base: RolloutScenario = { fleet: { instances: 4, capacityRpm: 300, rpm: 900 }, from: a, to: { ...b, errorPermille: 40 }, strategy: canary, gate, minutes: 40 };
const rollout = (id: string, scenario: RolloutScenario) => ({ id, title: id, description: '示意', scenario });
const task: RolloutPlanTask = { rollout: 'good', strategy: 'canary', constraints: { completeBy: 28, maxExtraInstanceMinutes: 80, maxShadowRequests: 1500 }, reference: canary, shadow: { percent: 50, minutes: 3 } };
const steps = '10/6, 50/5, 100/5', planned = (plan: RolloutPlanTask): DevopsExercise => ({ id: 'x-plan', title: '設計', statement: '設計影子與金絲雀', hints: ['先看影子', '再看時間'], explanation: '任何符合條件的設定都可以。', kind: 'rollout-plan', plan,
  mistakes: [{ answer: { steps, shadowPercent: '10', shadowMinutes: '3' }, why: '影子開太小：270 個請求不夠判定。' }, { answer: { steps, shadowPercent: '100', shadowMinutes: '6' }, why: '影子開太大：複製的請求太多。' }] });
const plan = planned(task);
const content: DevopsLessonContent = { rollouts: [rollout('seen', { ...base, shadow: { percent: 50, minutes: 3 } }), rollout('few', { ...base, shadow: { percent: 10, minutes: 3 } }),
  rollout('watched', { ...base, gate: undefined, shadow: { percent: 50, minutes: 3 } }), rollout('none', base), rollout('good', { ...base, to: b })], exercises: [plan] };
const value = (id: string, metric: RolloutMetric) => devopsQueryValue({ task: 'rollout', rollout: id, metric }, content);

describe('影子階段的查詢', () => {
  it('複製的請求、影子錯誤與錯誤率，和手算的相同', () => {
    expect(value('seen', 'shadow-requests')).toMatchObject({ type: 'number', value: 1350 }); expect(value('seen', 'shadow-errors')).toMatchObject({ value: 54 }); expect(value('seen', 'shadow-permille')).toMatchObject({ value: 40 });
    expect(value('few', 'shadow-requests')).toMatchObject({ value: 270 }); expect(value('seen', 'errors-to')).toMatchObject({ value: 0 });
  });
  it('停在影子：未通過與樣本不足都是，沒有閘門時只觀察', () => {
    const shown = (id: string) => (value(id, 'stopped-in-shadow') as { shown: string }).shown;
    expect(shown('seen')).toBe('是'); expect(shown('few')).toBe('是'); expect(shown('watched')).toBe('否');
    for (const word of ['是', '有', 'yes']) expect(matchesDevopsValue(value('seen', 'stopped-in-shadow'), word), word).toBe(true);
    for (const word of ['否', '沒有', 'no']) { expect(matchesDevopsValue(value('watched', 'stopped-in-shadow'), word), word).toBe(true); expect(matchesDevopsValue(value('seen', 'stopped-in-shadow'), word), word).toBe(false); }
  });
  it('沒有影子的情境不能問影子', () => { for (const m of ['shadow-requests', 'shadow-errors', 'shadow-permille', 'stopped-in-shadow'] as const) expect(() => value('none', m)).toThrow('no shadow'); });
});

describe('設計題填影子的參數', () => {
  const check = (shadowPercent: string, shadowMinutes: string, s = steps) => checkDevopsAnswer(plan, content, { steps: s, shadowPercent, shadowMinutes });
  it('多兩個欄位，參考解答填得回去而且通過', () => {
    expect(answerKeys(plan)).toEqual(['steps', 'shadowPercent', 'shadowMinutes']);
    expect(referenceAnswer(plan, content)).toEqual({ steps, shadowPercent: '50', shadowMinutes: '3' });
    expect(checkDevopsAnswer(plan, content, referenceAnswer(plan, content))).toEqual({ ok: true, messages: [] });
    expect(constraintTexts(task.constraints)).toContain('影子複製的請求最多 1500'); expect(simulatePlan(task, content, canary, task.shadow).shadow?.requests).toBe(1350);
  });
  it('任何符合條件的設定都通過；開太小、太貴、太慢都不通過，並說明原因', () => {
    expect(check('40', '3').ok).toBe(true);
    expect(check('10', '3').messages.join()).toMatch(/影子階段只複製了 270 個請求，樣本不足/);
    expect(check('100', '6').messages.join()).toMatch(/影子複製的請求有 \d+，超過上限 1500/);
    expect(check('20', '8').messages.join()).toMatch(/晚於第 28 分鐘/);
  });
  it('沒有填、不是整數、超出範圍：說明是影子的哪一個欄位', () => {
    expect(check('', '3').messages).toEqual(['還沒有填「影子複製的比例」。']); expect(check('50', 'x').messages).toEqual(['「影子觀察時間」要填整數。']);
    expect(check('120', '3').ok).toBe(false); expect(check('50', '3', '').messages).toEqual(['還沒有填金絲雀發布的步驟。']);
  });
  it('驗證器會檢查影子：範圍，以及沒有影子的題目不能限制複製的請求', () => {
    const problems = (change: Partial<RolloutPlanTask>) => devopsContentProblems({ ...content, exercises: [planned({ ...task, ...change })] }).join('\n');
    expect(problems({})).toBe(''); expect(problems({ shadow: { percent: 0, minutes: 3 } })).toMatch(/shadow/); expect(problems({ shadow: undefined })).toMatch(/maxShadowRequests/);
  });
});

/*
 * What the shadow cannot see (tool calls are off while it runs): the same steps, without the shadow, must also hold
 * against a version that fails real users. A canary is then more than a formality after the shadow.
 */
describe('影子看不到的問題', () => {
  it('時間超過上限或不是整數：訊息說出上下限', () => { for (const minutes of [0, 2.5, MAX_MINUTES + 1]) expect(shadowIssues({ percent: 40, minutes }).map(i => i.zh)).toEqual([`影子階段的時間要填 1 到 ${MAX_MINUTES} 的整數分鐘。`]); });
  it('影子最長和金絲雀的一步一樣長', () => { expect([shadowIssues({ percent: 100, minutes: MAX_MINUTES }), shadowIssues({ percent: 1, minutes: MAX_MINUTES + 1 }).length]).toEqual([[], 1]); });
  const p1: AppVersion = { ...a, startSeconds: 60 }, p2: AppVersion = { ...p1, id: 'b', label: '提示 v2', errorPermille: 5 }, rolling = { ...base, from: p1, gate, shadow: undefined };
  const both: DevopsLessonContent = { rollouts: [rollout('good', { ...rolling, to: p2 }), rollout('tools', { ...rolling, to: { ...p2, errorPermille: 40 } })], exercises: [] };
  const reference: Strategy = { kind: 'canary', steps: [{ weight: 20, holdMinutes: 3 }, { weight: 50, holdMinutes: 3 }, { weight: 100, holdMinutes: 3 }] };
  const hard: RolloutPlanTask = { rollout: 'good', strategy: 'canary', constraints: { completeBy: 18, maxExtraInstanceMinutes: 40, maxShadowRequests: 1200 }, reference, shadow: { percent: 40, minutes: 2 },
    missed: { rollout: 'tools', constraints: { maxErrors: 165, gateFailed: true } } };
  const check = (s: string, shadowPercent = '40', shadowMinutes = '2') => checkDevopsAnswer(planned(hard), both, { steps: s, shadowPercent, shadowMinutes });
  it('參考解答兩種情況都通過；影子之後直接給 100% 會讓太多人碰到錯誤', () => {
    expect(check('20/3, 50/3, 100/3')).toEqual({ ok: true, messages: [] });
    expect(check('100/3').messages.join()).toMatch(/^影子看不到的問題：錯誤的請求有 \d+，超過上限 165。$/);
  });
  it('金絲雀太小，兩種情況都說明', () => { expect(check('10/2, 100/3').messages.join()).toMatch(/影子看不到的問題：第 1 步只收到 180 個請求，樣本不足/); });
  it('驗證器：情境要存在、條件要成立，而且只用在有影子的題目', () => {
    const problems = (change: Partial<RolloutPlanTask>) => devopsContentProblems({ ...both, exercises: [planned({ ...hard, ...change })] }).join('\n');
    expect(problems({ missed: { rollout: 'nowhere', constraints: { maxErrors: 165 } } })).toMatch(/no rollout nowhere/); expect(problems({ missed: { rollout: 'tools', constraints: { maxErrors: 100 } } })).toMatch(/影子看不到的問題/);
    expect(problems({ missed: { rollout: 'tools', constraints: {} } })).toMatch(/missed/);
    expect(problems({ shadow: undefined, constraints: { completeBy: 18 } })).toMatch(/missed is for a plan that sets a shadow/);
  });
});
