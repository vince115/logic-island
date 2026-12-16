import { MAX_QUEUE, ruleIssues, scalingProblems, simulateScaling, type ScalingMetric, type ScalingResult, type ScalingRule, type ScalingScenario } from './scaling';
import type { StageChecks } from './check';
import { SCALING_QUERY_METRICS, type DevopsLessonContent, type ScalingConstraints, type ScalingDay, type ScalingPlan, type ScalingPlanTask, type ScalingQuery } from './types';

/*
 * OPS08, D8 (docs/curriculum/OPS5_ENGINES.md §6): the questions about a scaling scenario, and the scaling-plan task: the
 * learner sets a rule and the queue's limit, and the checker simulates every day of the task with them. Any plan that meets
 * the conditions of all the days passes. Only a lesson with a scaling scenario downloads this file: check.ts, which is in
 * every devops lesson's exercise box, takes these functions as an argument (StageChecks) and does not import them.
 */
const n0 = (x: number) => x.toLocaleString('en-US');

export const scalingById = (c: DevopsLessonContent, id: string) => {
  const found = c.scalings?.find(x => x.id === id);
  if (!found) throw new Error(`no scaling ${id}`);
  return found;
};
/** A scenario with some of its settings replaced. What it starts with stays within the rule: a fixed number starts with that many. */
export function scalingFor(base: ScalingScenario, { rule = base.rule, queueMax = base.queueMax, startSeconds = base.startSeconds, load }: { rule?: ScalingRule; queueMax?: number; startSeconds?: number; load?: number[] }): ScalingScenario {
  return { ...base, rule, queueMax, startSeconds, initial: Math.min(rule.max, Math.max(rule.min, base.initial)), load: load ? { values: load } : base.load };
}
function simulated(s: ScalingScenario): ScalingResult {
  const problems = scalingProblems(s);
  if (problems.length) throw new Error(problems.join('; '));
  return simulateScaling(s);
}

function value(q: ScalingQuery, c: DevopsLessonContent) {
  if (!(SCALING_QUERY_METRICS as readonly string[]).includes(q.metric)) throw new Error(`unknown scaling metric ${q.metric}`);
  const s = scalingFor(scalingById(c, q.scaling).scenario, q), { rows, totals } = simulated(s);
  const num = (value: number, unit: string) => ({ type: 'number' as const, value, decimals: 0, unit });
  const row = () => { const r = q.minute === undefined ? undefined : rows[q.minute]; if (!r) throw new Error(`${q.metric} needs a minute of the timeline (0…${s.minutes - 1})`); return r; };
  switch (q.metric) {
    case 'served': return num(totals.served, '個');
    case 'rejected': return num(totals.rejected, '個');
    case 'max-queue': return num(totals.maxQueue, '個');
    case 'waiting': return num(totals.waiting, '個');
    case 'longest-wait': return num(totals.longestWait, '分鐘');
    case 'peak-instances': return num(totals.peakInstances, '台');
    case 'instance-minutes': return num(totals.instanceMinutes, '執行個體分鐘');
    case 'ready-at': return num(row().ready, '台');
    case 'running-at': return num(row().running, '台');
    case 'queue-at': return num(row().queue, '個');
  }
}

/** The fields of a plan, by the names its messages use. */
export const SCALING_FIELDS = { metric: '看什麼', target: '目標', min: '最少幾台', max: '最多幾台', downAfter: '連續幾分鐘用不到才減少', queueMax: '佇列上限' } as const;
export type ScalingFieldKey = keyof typeof SCALING_FIELDS;
export const METRIC_TEXT: Record<ScalingMetric, string> = { backlog: '待處理的請求數', utilization: '使用率' };
export const ruleText = (r: ScalingRule) => `${r.metric === 'backlog' ? `每台 ${n0(r.target)} 個待處理的請求` : `使用率 ${r.target}%`}，${r.min === r.max ? `固定 ${r.min} 台` : `${r.min}–${r.max} 台，連續 ${r.downAfter} 分鐘用不到才減少`}`;

export const scalingAnswer = ({ rule, queueMax }: ScalingPlan): Record<ScalingFieldKey, string> =>
  ({ metric: rule.metric, target: String(rule.target), min: String(rule.min), max: String(rule.max), downAfter: String(rule.downAfter), queueMax: String(queueMax) });

/** A typed whole number (full-width digits, thousands commas, a unit after it); undefined when empty, NaN when it is something else. */
const whole = (text = '') => { const t = text.normalize('NFKC').replace(/[\s,]/g, '').replace(/(個|台|分鐘|%)$/, ''); return !t ? undefined : /^\d+$/.test(t) ? Number(t) : NaN; };
/** The learner's rule, or the reasons it cannot be simulated. */
export function readRule(answer: Record<string, string>): { rule?: ScalingRule; messages: string[] } {
  const messages: string[] = [], metric = answer.metric as ScalingMetric;
  if (!(metric in METRIC_TEXT)) messages.push(`還沒有選擇「${SCALING_FIELDS.metric}」。`);
  const field = (k: 'target' | 'min' | 'max' | 'downAfter') => {
    const n = whole(answer[k]);
    if (n === undefined) messages.push(`還沒有填「${SCALING_FIELDS[k]}」。`); else if (Number.isNaN(n)) messages.push(`「${SCALING_FIELDS[k]}」要填整數。`);
    return n ?? NaN;
  };
  const rule = { metric, target: field('target'), min: field('min'), max: field('max'), downAfter: field('downAfter') };
  if (messages.length) return { messages };
  const issues = ruleIssues(rule).map(i => i.zh);
  return issues.length ? { messages: issues } : { rule, messages };
}
export function readQueue(text: string | undefined, most = MAX_QUEUE): { queueMax?: number; messages: string[] } {
  const n = whole(text);
  if (n === undefined) return { messages: [`還沒有填「${SCALING_FIELDS.queueMax}」。`] };
  return n <= most ? { queueMax: n, messages: [] } : { messages: [`佇列上限要填 0 到 ${n0(most)} 的整數，0 代表沒有佇列。`] };
}
export function readPlan(task: ScalingPlanTask, answer: Record<string, string>): { plan?: ScalingPlan; messages: string[] } {
  const { rule, messages } = readRule(answer), queue = readQueue(answer.queueMax, task.queueLimit);
  const all = [...messages, ...rule && rule.max > task.maxInstances ? [`最多幾台不能超過 ${task.maxInstances} 台。`] : [], ...queue.messages];
  return all.length ? { messages: all } : { plan: { rule: rule!, queueMax: queue.queueMax! }, messages: [] };
}

/** Each condition: what it limits in words, what a day took, and what to say when that is too much. */
const CONDITIONS: Record<keyof ScalingConstraints, { text: (most: number) => string; of: (t: ScalingResult['totals']) => number; broken: (n: number, most: number) => string }> = {
  maxRejected: { text: m => `拒絕最多 ${n0(m)} 個`, of: t => t.rejected, broken: (n, m) => `拒絕了 ${n0(n)} 個請求，比上限 ${n0(m)} 個多 ${n0(n - m)} 個。` },
  maxInstanceMinutes: { text: m => `執行個體分鐘最多 ${n0(m)}`, of: t => t.instanceMinutes, broken: (n, m) => `用了 ${n0(n)} 執行個體分鐘，比上限 ${n0(m)} 多 ${n0(n - m)}。` },
  maxLongestWait: { text: m => `最久等 ${m} 分鐘`, of: t => t.longestWait, broken: (n, m) => `有人等了 ${n} 分鐘才被處理，比上限 ${m} 分鐘多 ${n - m} 分鐘。` },
};
const conditions = (c: ScalingConstraints) => (Object.keys(CONDITIONS) as (keyof ScalingConstraints)[]).flatMap(k => c[k] === undefined ? [] : [{ ...CONDITIONS[k], most: c[k] }]);
export const scalingConstraintTexts = (c: ScalingConstraints): string[] => conditions(c).map(x => x.text(x.most));

const dayScenario = (task: ScalingPlanTask, c: DevopsLessonContent, day: ScalingDay, plan: ScalingPlan) => scalingFor(scalingById(c, task.scaling).scenario, { ...plan, load: day.load });
/** The task's days, simulated with a plan. */
export const simulateDays = (task: ScalingPlanTask, c: DevopsLessonContent, plan: ScalingPlan): { day: ScalingDay; result: ScalingResult; broken: string[] }[] => task.days.map(day => {
  const result = simulated(dayScenario(task, c, day, plan));
  return { day, result, broken: conditions(day.constraints).flatMap(x => { const n = x.of(result.totals); return n > x.most ? [x.broken(n, x.most)] : []; }) };
});
const violations = (task: ScalingPlanTask, c: DevopsLessonContent, plan: ScalingPlan) => simulateDays(task, c, plan).flatMap(d => d.broken.map(m => `${d.day.label}：${m}`));

function planProblems(task: ScalingPlanTask, c: DevopsLessonContent): string[] {
  const { scenario } = scalingById(c, task.scaling), problems: string[] = [];
  if (!task.days.length) problems.push('a scaling-plan needs a day');
  if (new Set(task.days.map(d => d.label)).size !== task.days.length) problems.push('the days have distinct labels');
  for (const d of task.days) {
    if (!conditions(d.constraints).length) problems.push(`${d.label} needs a constraint`);
    for (const x of conditions(d.constraints)) if (!Number.isInteger(x.most) || x.most < 0) problems.push(`${d.label}: a constraint is a whole number ≥ 0`);
    problems.push(...scalingProblems(scalingFor(scenario, { load: d.load })).map(p => `${d.label}: ${p}`));
  }
  if (problems.length) return problems;
  const read = readPlan(task, scalingAnswer(task.reference)), broken = read.plan ? violations(task, c, read.plan) : read.messages;
  return broken.length ? [`the reference plan fails: ${broken.join(' ')}`] : [];
}

export const scalingChecks = { scaling: {
  value, keys: Object.keys(SCALING_FIELDS), answer: task => scalingAnswer(task.reference), planProblems,
  check: (task, c, answer) => { const { plan, messages } = readPlan(task, answer), all = plan ? violations(task, c, plan) : messages; return { ok: !all.length, messages: all }; },
  explorerProblems: x => [...scalingProblems(x.scenario), ...(x.versus ?? []).flatMap(v => ruleIssues(v.rule).map(i => `${v.label}: ${i.en}`))].map(p => `scaling ${x.id}: ${p}`),
} } satisfies StageChecks;
