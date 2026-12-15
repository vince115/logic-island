/*
 * Phase F.1d architecture-diagram activity (DB19): what a backup plan can restore after a failure, and what readers see
 * on a replica. Deterministic teaching models (times are whole minutes or seconds, sizes are given), not any product:
 * - Backups: full backups, incremental backups (each holds the changes since the previous backup of any kind) and,
 *   optionally, continuous archiving of the write-ahead log every few minutes. Restoring to the latest possible point
 *   uses the last full backup before the failure, every incremental after it, then the archived log up to the last
 *   archived segment. Data written after the recovery point is lost: that gap is the achieved RPO; the restore time
 *   (sum of the steps) is the RTO estimate.
 * - Replication: a primary and one replica. Asynchronous: a write reaches the replica `lag` seconds after it commits on
 *   the primary. Synchronous: the commit waits until the replica has it, so the replica is never behind (the cost is
 *   commit latency, which the lesson discusses in words). A failover at time f promotes the replica: asynchronous writes
 *   that had not reached it are lost.
 * - Recovery (CLD14): the service is away for longer than the restore takes (finding the failure, deciding, checking,
 *   switching the traffic), and a plan is chosen by what it survives, the most data it can lose, how long it takes and
 *   what it costs a month. The prices are made up for teaching.
 */

export interface BackupPlan {
  /** Minutes since the start of the scenario. */
  fullAt: number[];
  incrementalAt: number[];
  /** Archive the write-ahead log every this many minutes (continuous archiving); absent: no log archiving. */
  logEvery?: number;
  /** Minutes each restore step takes. */
  restore: { full: number; incremental: number; logPerHour: number };
}
export type RestoreStep = { kind: 'full' | 'incremental'; at: number } | { kind: 'log'; from: number; to: number };
export interface RestoreResult { steps: RestoreStep[]; recoveryPoint: number; dataLoss: number; restoreMinutes: number }

export function planRestore(plan: BackupPlan, failureAt: number): RestoreResult | undefined {
  const full = Math.max(...plan.fullAt.filter(t => t <= failureAt));
  if (!Number.isFinite(full)) return undefined;
  const incrementals = plan.incrementalAt.filter(t => t > full && t <= failureAt).sort((a, b) => a - b);
  const steps: RestoreStep[] = [{ kind: 'full', at: full }, ...incrementals.map(at => ({ kind: 'incremental' as const, at }))];
  let recoveryPoint = incrementals.at(-1) ?? full;
  if (plan.logEvery) {
    const lastArchived = Math.floor(failureAt / plan.logEvery) * plan.logEvery;
    if (lastArchived > recoveryPoint) { steps.push({ kind: 'log', from: recoveryPoint, to: lastArchived }); recoveryPoint = lastArchived; }
  }
  const log = steps.find((s): s is Extract<RestoreStep, { kind: 'log' }> => s.kind === 'log');
  const restoreMinutes = plan.restore.full + incrementals.length * plan.restore.incremental
    + (log ? Math.ceil((log.to - log.from) / 60 * plan.restore.logPerHour) : 0);
  return { steps, recoveryPoint, dataLoss: failureAt - recoveryPoint, restoreMinutes };
}

export interface RecoveryStep { label: string; minutes: number }
/** What else passes between the failure and the service being back, besides the restore itself. */
export interface RecoverySteps { before: RecoveryStep[]; after: RecoveryStep[] }
const total = (steps: readonly RecoveryStep[]) => steps.reduce((sum, s) => sum + s.minutes, 0);

/** Minutes from the failure until the service is back: every step and the restore. */
export function downtime(plan: BackupPlan, failureAt: number, steps: RecoverySteps): number | undefined {
  const r = planRestore(plan, failureAt);
  return r && total(steps.before) + r.restoreMinutes + total(steps.after);
}

/** What a failure takes away: one machine, a zone, a whole region, rows that someone deleted by mistake, or everything an administrator's account can delete. */
export type Failure = 'host' | 'zone' | 'region' | 'delete' | 'account';
export interface RecoveryOption {
  id: string; name: string;
  /** 元 a month. */
  monthly: number;
  /** A copy of the data is made every this many minutes (0: all the time), and can be used `arrives` minutes after it was made. */
  every: number; arrives: number;
  /** The failures after which its copy is still there and right. */
  survives: Failure[];
  /** Everything from the failure until the service is back, in order. */
  steps: RecoveryStep[];
}
export interface RecoveryTarget { rpo: number; rto: number; against: Failure[] }

/** The most data (minutes) a plan can lose: the failure is tried at every minute of two rounds of copies. A copy that arrives in the minute of the failure is too late. */
export function worstLoss({ every, arrives }: Pick<RecoveryOption, 'every' | 'arrives'>): number {
  if (!every) return arrives;
  let worst = 0;
  for (let failure = arrives + 1; failure <= arrives + 2 * every; failure++) worst = Math.max(worst, failure - Math.floor((failure - arrives - 1) / every) * every);
  return worst;
}

export interface PlanVerdict { loss: number; time: number; unprotected: Failure[]; tooMuchLoss: boolean; tooSlow: boolean; meets: boolean }
export function judgePlan(o: RecoveryOption, target: RecoveryTarget): PlanVerdict {
  const loss = worstLoss(o), time = total(o.steps), unprotected = target.against.filter(f => !o.survives.includes(f)), tooMuchLoss = loss > target.rpo, tooSlow = time > target.rto;
  return { loss, time, unprotected, tooMuchLoss, tooSlow, meets: !unprotected.length && !tooMuchLoss && !tooSlow };
}
/** The cheapest of the plans that meet the targets: none, one, or several that cost the same. */
export function cheapestPlans(options: readonly RecoveryOption[], target: RecoveryTarget): RecoveryOption[] {
  const good = options.filter(o => judgePlan(o, target).meets), least = Math.min(...good.map(o => o.monthly));
  return good.filter(o => o.monthly === least);
}

export interface ReplicationScenario {
  mode: 'async' | 'sync';
  /** Seconds a write takes to reach the replica (asynchronous mode). */
  lag: number;
  initial: Record<string, number>;
  writes: { at: number; key: string; value: number }[];
  reads: { at: number; key: string; from: 'primary' | 'replica'; label: string }[];
  /** Promote the replica at this second. */
  failoverAt?: number;
}
export interface ReadResult { label: string; at: number; key: string; from: 'primary' | 'replica'; value: number; primaryValue: number; stale: boolean }
export interface ReplicationResult { reads: ReadResult[]; lost: ReplicationScenario['writes']; afterFailover?: Record<string, number> }

export function simulateReplication(s: ReplicationScenario): ReplicationResult {
  const arrives = (w: ReplicationScenario['writes'][number]) => s.mode === 'sync' ? w.at : w.at + s.lag;
  const writes = [...s.writes].sort((a, b) => a.at - b.at);
  const valueAt = (key: string, t: number, onReplica: boolean) =>
    writes.filter(w => w.key === key && (onReplica ? arrives(w) : w.at) <= t).at(-1)?.value ?? s.initial[key];
  const reads = s.reads.map(r => {
    const primaryValue = valueAt(r.key, r.at, false), value = r.from === 'primary' ? primaryValue : valueAt(r.key, r.at, true);
    return { label: r.label, at: r.at, key: r.key, from: r.from, value, primaryValue, stale: value !== primaryValue };
  });
  if (s.failoverAt === undefined) return { reads, lost: [] };
  const f = s.failoverAt;
  const lost = writes.filter(w => w.at <= f && arrives(w) > f);
  const afterFailover = Object.fromEntries(Object.keys(s.initial).map(k => [k, valueAt(k, f, true)]));
  return { reads, lost, afterFailover };
}
