import { describe, expect, it } from 'vitest';
import { cheapestPlans, downtime, judgePlan, worstLoss, type BackupPlan, type RecoveryOption, type RecoveryTarget } from '../src/lib/ops/sim';
import { checkOpsAnswer, expectedOpsAnswer, NO_PLAN, opsFields, opsTaskProblems, type OpsTask } from '../src/lib/ops/check';

/*
 * CLD-6 (2026-12-16), CLD14: how long a service is away (RTO) beside how much data is gone (RPO), and the choice among
 * recovery plans. The numbers are worked out by hand; the losses are counted minute by minute in the simulator.
 */
const plan: BackupPlan = { fullAt: [180, 1620], incrementalAt: [], logEvery: 5, restore: { full: 30, incremental: 10, logPerHour: 4 } };
const steps = { before: [{ label: '發現', minutes: 10 }, { label: '決定', minutes: 15 }], after: [{ label: '驗證', minutes: 20 }, { label: '切換流量', minutes: 5 }] };
const option = (id: string, over: Partial<RecoveryOption> = {}): RecoveryOption => ({ id, name: `方案 ${id}`, monthly: 1000, every: 1440, arrives: 60, survives: ['host', 'zone', 'region', 'delete'], steps: [{ label: '還原', minutes: 120 }, { label: '切換流量', minutes: 30 }], ...over });
const nightly = option('nightly', { monthly: 900, survives: ['host', 'zone', 'delete'] }), copied = option('copied', { monthly: 1500 }), hourly = option('hourly', { monthly: 2600, every: 60, arrives: 20 });
const standby = option('standby', { monthly: 9000, every: 0, arrives: 1, survives: ['host', 'zone', 'region'], steps: [{ label: '切換流量', minutes: 10 }] });
const all = [nightly, copied, hourly, standby];
const target = (rpo: number, rto: number, ...against: RecoveryTarget['against']): RecoveryTarget => ({ rpo, rto, against });

describe('the time a service is away (RTO)', () => {
  it('is the restore and every step before and after it', () => {
    // Failure 1533: snapshot 180, log to 1530: 30 + ceil(1350 / 60 * 4) = 120 minutes; with 25 before and 25 after, 170.
    expect(downtime(plan, 1533, steps)).toBe(170);
    expect(downtime(plan, 100, steps)).toBeUndefined();
  });
  it('is a third number to fill in when a task gives the steps, and only then', () => {
    const t: OpsTask = { task: 'restore', plan, failureAt: 1533 }, timed: OpsTask = { ...t, steps };
    expect(Object.keys(opsFields(t))).toEqual(['recoveryPoint', 'dataLoss']);
    expect(expectedOpsAnswer(t)).toEqual({ recoveryPoint: 1530, dataLoss: 3 });
    expect(Object.keys(opsFields(timed))).toEqual(['recoveryPoint', 'dataLoss', 'downtime']);
    expect(expectedOpsAnswer(timed)).toEqual({ recoveryPoint: 1530, dataLoss: 3, downtime: 170 });
    expect(checkOpsAnswer(timed, { recoveryPoint: 1530, dataLoss: 3, downtime: 170 })).toEqual({ ok: true, messages: [] });
    const only = checkOpsAnswer(timed, { recoveryPoint: 1530, dataLoss: 3, downtime: 120 });
    expect(only.ok).toBe(false); expect(only.messages).toEqual([expect.stringContaining('從故障到恢復服務')]);
    expect(only.messages.join()).not.toMatch(/170/);
  });
});

describe('the most data a plan can lose', () => {
  it('is from one copy until the next one can be used, not only the time between copies', () => {
    expect([nightly, copied, hourly, standby].map(worstLoss)).toEqual([1500, 1500, 80, 1]);
    expect(worstLoss(option('x', { every: 60, arrives: 0 }))).toBe(60);
    expect(worstLoss(option('x', { every: 10, arrives: 25 }))).toBe(35);
  });
});

describe('the choice of a plan', () => {
  it('judges a plan on what it survives, the data it can lose and the time it takes', () => {
    expect(judgePlan(nightly, target(1500, 150, 'region'))).toEqual({ loss: 1500, time: 150, unprotected: ['region'], tooMuchLoss: false, tooSlow: false, meets: false });
    expect(judgePlan(copied, target(1499, 149, 'region'))).toMatchObject({ unprotected: [], tooMuchLoss: true, tooSlow: true, meets: false });
    expect(judgePlan(copied, target(1500, 150, 'region')).meets).toBe(true);
  });
  it('takes the cheapest of the plans that meet both targets', () => {
    expect(cheapestPlans(all, target(1500, 150, 'zone')).map(o => o.id)).toEqual(['nightly']);
    expect(cheapestPlans(all, target(1500, 150, 'region')).map(o => o.id)).toEqual(['copied']);
    expect(cheapestPlans(all, target(120, 240, 'region')).map(o => o.id)).toEqual(['hourly']);
    expect(cheapestPlans(all, target(5, 30, 'region')).map(o => o.id)).toEqual(['standby']);
  });
  it('has no answer when no plan meets them: a standby copies a mistaken deletion as well', () => {
    expect(cheapestPlans(all, target(5, 30, 'region', 'delete'))).toEqual([]);
  });
  it('has two answers when two plans cost the same', () => {
    expect(cheapestPlans([copied, option('twin', { monthly: 1500 }), hourly], target(1500, 150, 'region')).map(o => o.id)).toEqual(['copied', 'twin']);
  });
});

describe('the task of choosing a plan', () => {
  const task = (t: RecoveryTarget, options = all): OpsTask => ({ task: 'choose-plan', options, target: t });
  it('accepts the cheapest plan that meets the targets, and says what is wrong with another without the numbers', () => {
    const t = task(target(120, 240, 'region'));
    expect(expectedOpsAnswer(t)).toEqual({ plan: 'hourly' });
    expect(checkOpsAnswer(t, { plan: 'hourly' })).toEqual({ ok: true, messages: [] });
    const said = (id: string) => { const r = checkOpsAnswer(t, { plan: id }); expect(r.ok, id).toBe(false); return r.messages.join('\n'); };
    expect(said('nightly')).toMatch(/整個區域故障[\s\S]*RPO/);
    expect(said('copied')).toMatch(/RPO/); expect(said('copied')).not.toMatch(/RTO|區域|1500/);
    expect(said('standby')).toMatch(/更便宜/);
    expect(said(NO_PLAN)).toMatch(/有方案達到/);
    expect(checkOpsAnswer(t, {}).messages).toEqual(['還沒有選方案。']);
    expect(said('nothing-like-this')).toBe('還沒有選方案。');
  });
  it('says which step is too slow in a plan that only misses the RTO', () => {
    expect(checkOpsAnswer(task(target(1500, 100, 'region')), { plan: 'copied' }).messages).toEqual([expect.stringMatching(/RTO/)]);
  });
  it('accepts 「沒有方案達標」 only when that is so', () => {
    const t = task(target(5, 30, 'region', 'delete'));
    expect(expectedOpsAnswer(t)).toEqual({ plan: NO_PLAN });
    expect(checkOpsAnswer(t, { plan: NO_PLAN }).ok).toBe(true);
    expect(checkOpsAnswer(t, { plan: 'standby' }).messages.join()).toMatch(/誤刪/);
  });
  it('accepts either of two plans that cost the same, and says so', () => {
    const t = task(target(1500, 150, 'region'), [copied, option('twin', { monthly: 1500 }), standby]);
    for (const id of ['copied', 'twin']) expect(checkOpsAnswer(t, { plan: id })).toEqual({ ok: true, messages: [expect.stringMatching(/方案 copied[\s\S]*方案 twin[\s\S]*相同/)] });
  });
  it('is refused when it is not a choice or its numbers are wrong', () => {
    expect(opsTaskProblems(task(target(1500, 150, 'region')))).toEqual([]);
    const bad = (options: RecoveryOption[], t = target(120, 240, 'region')) => opsTaskProblems(task(t, options)).join('\n');
    expect(bad([copied])).toMatch(/at least two/);
    expect(bad([copied, copied, hourly])).toMatch(/twice/);
    expect(bad([option(NO_PLAN), hourly])).toMatch(/reserved/);
    expect(bad([option('a', { every: -1 }), hourly])).toMatch(/whole number/);
    expect(bad([option('a', { steps: [] }), hourly])).toMatch(/step/);
    expect(bad(all, target(120, 240))).toMatch(/failure/);
    expect(bad([hourly, option('b', { monthly: 2600, every: 60, arrives: 20 })])).toMatch(/every plan/);
    expect(opsTaskProblems({ task: 'restore', plan, failureAt: 1533, steps: { before: [], after: [] } }).join()).toMatch(/step/);
    expect(opsTaskProblems({ task: 'restore', plan, failureAt: 1533 })).toEqual([]);
  });
});
