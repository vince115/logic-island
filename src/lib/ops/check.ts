import { cheapestPlans, downtime, judgePlan, planRestore, simulateReplication, type BackupPlan, type Failure, type RecoveryOption, type RecoverySteps, type RecoveryTarget, type ReplicationScenario } from './sim';

/*
 * Phase F.1d: DB19's exercises. The answers are computed by the simulator (src/lib/ops/sim.ts), never written into the
 * lesson; a learner's numbers are compared with them, and the messages point at the reasoning, not the value. CLD14 adds
 * the time a service is away to the restore, and the choice of a recovery plan.
 */
export type OpsTask =
  /** `steps`: also asks how long the service is away (the recovery time, RTO). */
  | { task: 'restore'; plan: BackupPlan; failureAt: number; steps?: RecoverySteps }
  | { task: 'replica-read'; scenario: ReplicationScenario; read: string }
  | { task: 'failover'; scenario: ReplicationScenario }
  /** The cheapest of the plans that meet the targets; NO_PLAN when none does, any of them when several cost the same. */
  | { task: 'choose-plan'; options: RecoveryOption[]; target: RecoveryTarget };
export type OpsAnswer = Record<string, number | string>;

/** The answer 「沒有方案達標」. */
export const NO_PLAN = 'none';
export const FAILURES: Record<Failure, string> = { host: '一台主機故障', zone: '一個可用區故障', region: '整個區域故障', delete: '資料被誤刪', account: '帳號被入侵，備份也被刪除' };

/** The numbers a learner enters for a task, with their labels (a choice of a plan has none). */
export function opsFields(t: OpsTask): Record<string, string> {
  switch (t.task) {
    case 'restore': return { recoveryPoint: '最多能還原到第幾分鐘', dataLoss: '會遺失幾分鐘的資料', ...t.steps ? { downtime: '從故障到恢復服務共幾分鐘' } : {} };
    case 'replica-read': return { value: '這次讀取得到的值' };
    case 'failover': return { lost: '切換後遺失幾筆寫入' };
    case 'choose-plan': return {};
  }
}

export function expectedOpsAnswer(t: OpsTask): OpsAnswer {
  switch (t.task) {
    case 'restore': {
      const r = planRestore(t.plan, t.failureAt);
      if (!r) throw new Error('no full backup before the failure');
      return { recoveryPoint: r.recoveryPoint, dataLoss: r.dataLoss, ...t.steps ? { downtime: downtime(t.plan, t.failureAt, t.steps)! } : {} };
    }
    case 'replica-read': {
      const r = simulateReplication(t.scenario).reads.find(x => x.label === t.read);
      if (!r) throw new Error(`no read labelled ${t.read}`);
      return { value: r.value };
    }
    case 'failover': return { lost: simulateReplication(t.scenario).lost.length };
    case 'choose-plan': return { plan: cheapestPlans(t.options, t.target)[0]?.id ?? NO_PLAN };
  }
}

const HINTS: Record<string, string> = {
  recoveryPoint: '從故障前最後一次完整備份開始，接上之後的每一次增量備份；有持續封存日誌的話，最多能再往前推到最後一段封存的日誌。',
  dataLoss: '資料損失是故障時間減去能還原到的時間。',
  downtime: '還原只是其中一步：把還原之前與之後的每一步都加上去。還原本身是還原備份加上重播日誌的時間。',
  value: '算一下這筆寫入什麼時候才到達複本：讀取的時間點之前已經到達的最新寫入，才是複本上看得到的值。',
  lost: '非同步複寫時，切換的那一刻還沒到達複本的已提交寫入，在新的主機上都不存在。',
};

function checkPlan(t: Extract<OpsTask, { task: 'choose-plan' }>, id: number | string | undefined): { ok: boolean; messages: string[] } {
  const best = cheapestPlans(t.options, t.target), chosen = t.options.find(o => o.id === id), no = (...messages: string[]) => ({ ok: false, messages });
  if (id === NO_PLAN) return best.length ? no('有方案達到全部的目標：先留下應付得了這些故障的方案，再逐一算最多遺失多少資料、多久恢復。') : { ok: true, messages: [] };
  if (!chosen) return no('還沒有選方案。');
  if (best.includes(chosen)) return { ok: true, messages: best.length > 1 ? [`${best.map(o => `「${o.name}」`).join('與')}都達標，而且月費相同，選哪一個都對。`] : [] };
  const v = judgePlan(chosen, t.target), name = `「${chosen.name}」`;
  return no(
    ...v.unprotected.map(f => `${name}應付不了「${FAILURES[f]}」：想一想那時候它的副本還在不在、對不對。`),
    ...v.tooMuchLoss ? [`${name}遺失的資料可能超過 RPO：假設故障剛好發生在下一份副本可以用之前，再算一次。`] : [],
    ...v.tooSlow ? [`${name}來不及在 RTO 之內恢復：把每一步的時間加起來。`] : [],
    ...v.meets ? [`${name}達到全部的目標，但是有更便宜的方案也達到。`] : [],
  );
}

export function checkOpsAnswer(t: OpsTask, answer: OpsAnswer): { ok: boolean; messages: string[] } {
  if (t.task === 'choose-plan') return checkPlan(t, answer.plan);
  const expected = expectedOpsAnswer(t), labels = opsFields(t), messages: string[] = [];
  for (const [field, value] of Object.entries(expected)) {
    const got = answer[field];
    if (got === undefined || Number.isNaN(got)) messages.push(`還沒有填「${labels[field]}」。`);
    else if (got !== value) messages.push(`「${labels[field]}」不對：${HINTS[field]}`);
  }
  return { ok: !messages.length, messages };
}

/** What is wrong with a task's own data (the publish gate and the tests ask). */
export function opsTaskProblems(t: OpsTask): string[] {
  const whole = (n: number) => Number.isInteger(n) && n >= 0, out: string[] = [];
  const stepsOk = (steps: readonly { label: string; minutes: number }[]) => steps.length > 0 && steps.every(s => s.label.trim() && Number.isInteger(s.minutes) && s.minutes > 0);
  if (t.task === 'restore' && t.steps && !stepsOk([...t.steps.before, ...t.steps.after])) out.push('a recovery needs at least one step before or after the restore, each with a name and whole minutes');
  if (t.task !== 'choose-plan') return out;
  if (t.options.length < 2) out.push('a choice needs at least two plans');
  if (new Set(t.options.map(o => o.id)).size !== t.options.length || new Set(t.options.map(o => o.name)).size !== t.options.length) out.push('a plan is listed twice');
  if (!t.target.against.length) out.push('the target names no failure');
  if (![t.target.rpo, t.target.rto].every(whole)) out.push('the targets must be a whole number of minutes');
  for (const o of t.options) {
    if (o.id === NO_PLAN) out.push(`the id ${NO_PLAN} is reserved`);
    if (![o.monthly, o.every, o.arrives].every(whole)) out.push(`plan ${o.id}: the price, every and arrives must each be a whole number`);
    if (!stepsOk(o.steps)) out.push(`plan ${o.id} needs at least one step, each with a name and whole minutes`);
  }
  if (!out.length && cheapestPlans(t.options, t.target).length === t.options.length) out.push('every plan is right: that is no choice');
  return out;
}
