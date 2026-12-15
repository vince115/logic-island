import { generateSeries, seriesProblems, type SeriesShape } from './series';
import { MAX_INSTANCES, MAX_MINUTES } from './rollout';

/*
 * OPS-ENGINES devops-explorer stage D8 (docs/curriculum/OPS5_ENGINES.md §6): load, a queue and automatic scaling, minute
 * by minute. An invented teaching model on authored data (示意資料), not Kubernetes' autoscaler nor any vendor's (that one is
 * in the terminal, src/lib/terminal/kube-hpa.ts): every quantity is a whole number, so a learner can redo a minute by hand.
 *
 * Minute t covers [t, t + 1), in this order:
 *  1. What the rule decided at the end of the minute before is done: instances start, or the newest ones are removed. One
 *     started in minute t is ready from minute t + ⌈startSeconds ÷ 60⌉ (as in D2). Running = ready + starting, and an
 *     instance that is starting is paid for like any other (instance-minutes).
 *  2. Pending = the queue left by the minute before + the new requests: what there is to do before any of it is done.
 *  3. The ready instances serve up to `capacityRpm` each, first come first served.
 *  4. At most `queueMax` of the rest wait; the latest to come are rejected (backpressure).
 *  5. The rule says how many instances it wants, between min and max:
 *     backlog:     ⌈pending ÷ target⌉, the target in requests a minute for one instance;
 *     utilization: ⌈running × utilization ÷ target⌉, the target in percent. Utilization = served ÷ (ready × capacity), never
 *                  more than 100%, which is why it sees less than there is to do. Without a ready instance there is none:
 *                  1 is wanted when anything is pending, 0 when nothing is.
 *     More are started at once. Fewer only when each of the last `downAfter` minutes wanted fewer than are running, and
 *     then down to the most that any of them wanted.
 */

export const SCALING_METRICS = ['utilization', 'backlog'] as const;
export type ScalingMetric = typeof SCALING_METRICS[number];
export interface ScalingRule { metric: ScalingMetric; target: number; min: number; max: number; downAfter: number }
export interface ScalingScenario {
  /** The timeline's length (1–120). */
  minutes: number;
  /** New requests each minute, written out or generated from a shape (series.ts). */
  load: { values: number[]; shape?: undefined } | { shape: SeriesShape; values?: undefined };
  /** Requests a minute one ready instance can serve. */
  capacityRpm: number;
  startSeconds: number;
  /** Instances at minute 0, all ready. */
  initial: number;
  /** How many requests may wait; 0: there is no queue. */
  queueMax: number;
  rule: ScalingRule;
}
export interface ScalingRow {
  minute: number; arrivals: number; ready: number; starting: number; running: number;
  pending: number; served: number; queue: number; rejected: number;
  /** In percent, not rounded; undefined without a ready instance. */
  utilization?: number;
  /** How many instances the rule wants at the end of the minute. */
  wanted: number;
}
export interface ScalingResult {
  rows: ScalingRow[];
  totals: {
    arrivals: number; served: number; rejected: number;
    /** Still in the queue at the end. */
    waiting: number;
    peakInstances: number;
    /** Σ running: what the instances cost, the starting ones included. */
    instanceMinutes: number;
    maxQueue: number;
    /** Of the requests served, the most minutes one waited (0: served in the minute it came). */
    longestWait: number;
  };
}

export const MAX_RPM = 1_000_000;
export const MAX_QUEUE = 10_000_000;
export const loadOf = (s: ScalingScenario): number[] => s.load.values ?? generateSeries(s.load.shape, s.minutes);

/** Simulates the scenario minute by minute (validate it with scalingProblems first). */
export function simulateScaling(s: ScalingScenario): ScalingResult {
  const { rule } = s, cold = Math.ceil(s.startSeconds / 60), rows: ScalingRow[] = [];
  /** The minute each running instance is ready from, the oldest first. */
  let running: number[] = Array.from({ length: s.initial }, () => 0);
  /** The requests that wait, by the minute they came, the oldest first. */
  const waiting: { since: number; count: number }[] = [];
  let queue = 0, wanted = s.initial, longestWait = 0;
  loadOf(s).forEach((arrivals, minute) => {
    if (wanted > running.length) running.push(...Array.from({ length: wanted - running.length }, () => minute + cold));
    else if (rows.length >= rule.downAfter) {
      const most = Math.max(...rows.slice(-rule.downAfter).map(r => r.wanted));
      if (most < running.length) running = running.slice(0, most);
    }
    const count = running.length, ready = running.filter(at => at <= minute).length, pending = queue + arrivals, served = Math.min(pending, ready * s.capacityRpm);
    if (arrivals) waiting.push({ since: minute, count: arrivals });
    for (let left = served; left > 0;) {
      const first = waiting[0], n = Math.min(left, first.count);
      longestWait = Math.max(longestWait, minute - first.since); left -= n; first.count -= n;
      if (!first.count) waiting.shift();
    }
    queue = Math.min(pending - served, s.queueMax);
    const rejected = pending - served - queue;
    // The queue was never longer than queueMax, so all that are sent away came in this minute.
    if (rejected && rejected === waiting.at(-1)!.count) waiting.pop();
    else if (rejected) waiting.at(-1)!.count -= rejected;
    const want = rule.metric === 'backlog' ? Math.ceil(pending / rule.target)
      : ready ? Math.ceil(count * served * 100 / (ready * s.capacityRpm * rule.target)) : pending ? 1 : 0;
    wanted = Math.max(rule.min, Math.min(rule.max, want));
    rows.push({ minute, arrivals, ready, starting: count - ready, running: count, pending, served, queue, rejected, ...ready ? { utilization: served * 100 / (ready * s.capacityRpm) } : {}, wanted });
  });
  const sum = (f: (r: ScalingRow) => number) => rows.reduce((a, r) => a + f(r), 0), most = (f: (r: ScalingRow) => number) => Math.max(0, ...rows.map(f));
  return { rows, totals: { arrivals: sum(r => r.arrivals), served: sum(r => r.served), rejected: sum(r => r.rejected), waiting: queue,
    peakInstances: most(r => r.running), instanceMinutes: sum(r => r.running), maxQueue: most(r => r.queue), longestWait } };
}

const whole = (x: unknown, min: number, max: number) => Number.isInteger(x) && (x as number) >= min && (x as number) <= max;

/** Problems with a rule, in English (validation) and in Chinese (the explorer's fields and the exercises where the learner sets one). */
export function ruleIssues(r: ScalingRule): { en: string; zh: string }[] {
  const issues: { en: string; zh: string }[] = [], add = (en: string, zh: string) => issues.push({ en, zh });
  if (!(SCALING_METRICS as readonly string[]).includes(r.metric)) add(`metric is one of ${SCALING_METRICS.join(', ')}`, '不認得的擴展指標。');
  else if (r.metric === 'utilization' ? !whole(r.target, 1, 100) : !whole(r.target, 1, MAX_RPM)) add(`target is a whole number 1…${r.metric === 'utilization' ? 100 : MAX_RPM}`,
    r.metric === 'utilization' ? '目標使用率要填 1 到 100 的整數（%）。' : '每個執行個體的目標請求數要填 1 以上的整數。');
  if (!whole(r.max, 1, MAX_INSTANCES)) add(`max is 1…${MAX_INSTANCES}`, `最多幾個執行個體要填 1 到 ${MAX_INSTANCES} 的整數。`);
  else if (!whole(r.min, 0, r.max)) add('min is 0…max', '最少幾個執行個體要填 0 以上、不超過上限的整數。');
  if (!whole(r.downAfter, 1, MAX_MINUTES)) add(`downAfter is 1…${MAX_MINUTES}`, `連續幾分鐘才減少要填 1 到 ${MAX_MINUTES} 的整數。`);
  return issues;
}

/** Everything that makes a scenario unusable. */
export function scalingProblems(s: ScalingScenario): string[] {
  const problems = ruleIssues(s.rule).map(i => i.en);
  if (!whole(s.capacityRpm, 1, MAX_RPM)) problems.push(`capacityRpm is 1…${MAX_RPM}`);
  if (!whole(s.startSeconds, 0, 3600)) problems.push('startSeconds is 0…3600');
  if (!whole(s.queueMax, 0, MAX_QUEUE)) problems.push(`queueMax is 0…${MAX_QUEUE}`);
  if (!problems.length && !whole(s.initial, s.rule.min, s.rule.max)) problems.push('initial is between the rule\'s min and max');
  if (!whole(s.minutes, 1, MAX_MINUTES)) return [...problems, `minutes must be 1…${MAX_MINUTES}`];
  if (s.load.values) { if (s.load.values.length !== s.minutes || s.load.values.some(v => !whole(v, 0, MAX_RPM))) problems.push(`the load has one whole number 0…${MAX_RPM} for each of the ${s.minutes} minutes`); }
  else problems.push(...seriesProblems({ id: 'load', label: 'load', unit: 'rpm', signal: 'traffic', shape: s.load.shape }, s.minutes).map(p => `load: ${p}`));
  return problems;
}
