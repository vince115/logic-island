import { formatAnswer, matchesAnswer, normWord, parseAnswerNumber, type AnswerValue } from '@/lib/answers/match';
import { dashboardProblems } from './dashboard';
import { ALERT_FIELDS, alertPlanAnswer, alertPlanProblems, checkAlertPlan, dashboardQueryValue } from './dashboard-check';
import { checkRedact, logsExplorerProblems, logsQueryValue, REDACT_FIELD, redactAnswer, redactTaskProblems } from './logs-check';
import { checkSamplingPlan, SAMPLING_FIELDS, samplingAnswer, samplingPlanProblems } from './sampling-check';
import { tracesExplorerProblems, tracesQueryValue } from './traces-check';
import { burnAlertProblems, burnAnswer, BURN_FIELDS, checkBurnAlert, sloQueryValue } from './slo-check';
import { sloProblems } from './slo';
import { doraMetrics, historyProblems, type DoraMetrics } from './history';
import { rolloutProblems, simulateRollout, strategyIssues, strategyProblems, strategyText, type RolloutResult, type RolloutScenario, type Shadow, type Strategy } from './rollout';
import { shadowIssues } from './shadow';
import { parsePlan, parsePlanShadow, planAnswer, planFields, scenarioFor } from './rollout-check';
import { DORA_METRICS, DORA_RANKED, devopsExplorers, ROLLOUT_METRICS, ROLLOUT_RANKED, type DevopsBlank, type DevopsExercise, type DevopsLessonContent, type DevopsQuery, type DoraMetric, type DriftAlertTask, type DriftExplorer, type DriftQuery, type PlanConstraints, type PipelineExplorer, type PipelineQuery, type PromotionTask, type RetrainingExplorer, type RetrainQuery, type RetrainTask, type RolloutPlanTask, type ScalingExplorer, type ScalingPlanTask, type ScalingQuery } from './types';

/*
 * CICD-0 devops-explorer exercises (docs/curriculum/CICD0_DEVOPS_CAPABILITY.md §7). An exercise names a query on the
 * lesson's explorers; its answer is computed here from the data (history.ts, rollout.ts), never written in the lesson,
 * and the learner's answer is compared with it: numbers exactly (at the decimals the value has), words without regard
 * to case and spaces, with their Chinese aliases. A rollout-plan exercise simulates the learner's own parameters and
 * checks the constraints. D3's dashboard queries and alert-rule task are in dashboard-check.ts, D4's log queries and
 * redact task in logs-check.ts, D5's trace, sampling and cardinality queries in traces-check.ts and its sampling-plan
 * task in sampling-check.ts, D6's slo and burn queries and burn-alert task in slo-check.ts, dispatched from here.
 * devopsContentProblems is what validateContent runs on `content.devops`.
 */

/** What a stage with files of its own answers for: its queries, the exercise in which the learner sets something, its explorers. */
export interface ChecksOf<Query, Task, Explorer> {
  value(q: Query, c: DevopsLessonContent): DevopsValue;
  /** The fields of the task, and its reference as the learner would type it. */
  keys: string[];
  answer(task: Task): Record<string, string>;
  check(task: Task, c: DevopsLessonContent, answer: Record<string, string>): { ok: boolean; messages: string[] };
  planProblems(task: Task, c: DevopsLessonContent): string[];
  explorerProblems(x: Explorer, c: DevopsLessonContent): string[];
}
/**
 * The checks of the stages that only the lessons that have them download (D7, pipeline-check.ts and, over the days, retrain-check.ts; D8, scaling-check.ts; D9, drift-check.ts). This
 * file is in the exercise box of every devops lesson, so it names what it needs of a stage and never imports it: schema.ts, the
 * lesson's page and the stage's own exercise box pass it in. tests/devops-lazy.test.ts keeps them apart.
 */
export interface StageChecks { scaling?: ChecksOf<ScalingQuery, ScalingPlanTask, ScalingExplorer>; pipeline?: ChecksOf<PipelineQuery, PromotionTask, PipelineExplorer>; retrain?: ChecksOf<RetrainQuery, RetrainTask, RetrainingExplorer>; drift?: ChecksOf<DriftQuery, DriftAlertTask, DriftExplorer> }
const missing = (name: keyof StageChecks) => `a lesson with a ${name} needs the ${name} checks (${name}-check.ts)`;
const need = <K extends keyof StageChecks>(stage: StageChecks | undefined, name: K): NonNullable<StageChecks[K]> => { const own = stage?.[name]; if (!own) throw new Error(missing(name)); return own; };
/** The exercise in which the learner sets something of a stage: that stage's checks, with the task in them. */
const withTask = <Task,>(own: Pick<ChecksOf<never, Task, never>, 'keys' | 'answer' | 'check' | 'planProblems'>, task: Task) => ({
  keys: own.keys, answer: () => own.answer(task), check: (c: DevopsLessonContent, answer: Record<string, string>) => own.check(task, c, answer), problems: (c: DevopsLessonContent) => own.planProblems(task, c),
});
const staged = (e: DevopsExercise, stage?: StageChecks) => e.kind === 'scaling-plan' ? withTask(need(stage, 'scaling'), e.scaling) : e.kind === 'promotion-rule' ? withTask(need(stage, 'pipeline'), e.promotion)
  : e.kind === 'retrain-plan' ? withTask(need(stage, 'retrain'), e.retrain) : e.kind === 'alert-rule' && 'drift' in e.plan ? withTask(need(stage, 'drift'), e.plan) : undefined;

/** P0: D2's scenarios and plans moved to rollout-check.ts, unchanged. */
export { parsePlan, parsePlanShadow, PLAN_FIELDS, planAnswer, planFields, scenarioFor } from './rollout-check';
/** SA-0a: the value type and its matching moved to src/lib/answers/match.ts (shared with case-analysis), unchanged. */
export type DevopsValue = AnswerValue;

const num = (value: number, unit: string, decimals = 0): DevopsValue => ({ type: 'number', value, decimals, unit });
const OUTCOME_TEXT = { completed: { shown: '完成', aliases: ['完成', '部署完成', '成功'] }, 'rolled-back': { shown: '回滾', aliases: ['回滾', '已回滾', 'rollback', 'rolled back'] },
  'in-progress': { shown: '進行中', aliases: ['進行中', '未完成'] } } as const;

const byId = <T extends { id: string }>(list: readonly T[] | undefined, id: string, what: string): T => {
  const found = list?.find(x => x.id === id);
  if (!found) throw new Error(`no ${what} ${id}`);
  return found;
};

function doraValue(m: DoraMetrics, metric: DoraMetric): DevopsValue {
  const need = (x: number | undefined, what: string) => { if (x === undefined) throw new Error(`the history has no ${what}`); return x; };
  switch (metric) {
    case 'deployments': return num(m.deployments, '次');
    case 'deploy-days': return num(m.deployDays, '天');
    case 'per-week': return num(m.perWeekTenths / 10, '次／週', 1);
    case 'changes': return num(m.leadTimes.length, '個');
    case 'lead-time-median': return num(need(m.leadTimeMedian, 'change'), '分鐘');
    case 'failed': return num(m.failed, '次');
    case 'change-fail-rate': return num(m.changeFailPercent, '%');
    case 'recovery-median': return num(need(m.recoveryMedian, 'failed deployment'), '分鐘');
    case 'detect-median': return num(need(m.detectMedian, 'failed deployment'), '分鐘');
  }
}
const doraScore = (m: DoraMetrics, metric: typeof DORA_RANKED[number]) => {
  const v = doraValue(m, metric);
  // Deployment frequency: more is better; lead time, fail rate and recovery: less is better.
  return metric === 'per-week' ? -(v as { value: number }).value : (v as { value: number }).value;
};

function simulated(s: RolloutScenario): RolloutResult {
  const problems = strategyProblems(s.strategy, s.fleet.instances);
  if (problems.length) throw new Error(problems.join('; '));
  return simulateRollout(s);
}

function rolloutValue(r: RolloutResult, s: RolloutScenario, q: DevopsQuery & { task: 'rollout' }): DevopsValue {
  const at = (x: number | undefined, what: string) => { if (x === undefined) throw new Error(`the rollout has no ${what}`); return x; };
  const gate = () => {
    if (q.step === undefined) throw new Error(`${q.metric} needs a step`);
    const g = r.gates.find(x => x.step === q.step);
    if (!g) throw new Error(`no gate result for step ${q.step}`);
    return g;
  };
  const row = () => {
    if (q.minute === undefined || !r.rows[q.minute]) throw new Error(`${q.metric} needs a minute of the timeline (0…${s.minutes - 1})`);
    return r.rows[q.minute];
  };
  const shadow = () => { if (!r.shadow) throw new Error(`${q.metric}: the rollout has ${s.shadow ? 'a shadow that does not end' : 'no shadow'}`); return r.shadow; };
  switch (q.metric) {
    case 'errors': return num(r.totals.errors, '個');
    case 'errors-from': return num(r.totals.errorsBy.from, '個');
    case 'errors-to': return num(r.totals.errorsBy.to, '個');
    case 'dropped': return num(r.totals.dropped, '個');
    case 'affected': return num(r.totals.affected, '個');
    case 'peak-instances': return num(r.totals.peakInstances, '個');
    case 'extra-instance-minutes': return num(r.totals.extraInstanceMinutes, '執行個體分鐘');
    case 'dropped-minutes': return num(r.totals.droppedMinutes, '分鐘');
    case 'completed-at': return num(at(r.completedAt, 'completion (it does not complete)'), '分鐘');
    case 'rolled-back-at': return num(at(r.rolledBackAt, 'rollback'), '分鐘');
    case 'switch-at': return num(at(r.switchAt, 'switch (only blue-green switches)'), '分鐘');
    case 'aborted-step': return num(at(r.abortedStep, 'aborted canary step'), '步');
    case 'outcome': return { type: 'text', value: r.outcome, ...OUTCOME_TEXT[r.outcome], aliases: [r.outcome, ...OUTCOME_TEXT[r.outcome].aliases] };
    case 'final-version': {
      if (r.outcome === 'in-progress') throw new Error('the rollout does not finish, so no version serves everything');
      const v = r.outcome === 'completed' ? s.to : s.from;
      return { type: 'text', value: v.id, shown: v.id, aliases: [v.id, v.label] };
    }
    case 'running-at': return num(row().running, '個');
    case 'served-to-at': return num(row().served.to, '個');
    case 'gate-requests': return num(gate().requests, '個');
    case 'gate-errors': return num(gate().errors, '個');
    case 'gate-permille': return num(gate().permille, '‰');
    case 'shadow-requests': return num(shadow().requests, '個');
    case 'shadow-errors': return num(shadow().errors, '個');
    case 'shadow-permille': return num(shadow().permille, '‰');
    case 'stopped-in-shadow': { const yes = shadow().stoppedAt !== undefined; return { type: 'text', value: yes ? 'yes' : 'no', shown: yes ? '是' : '否', aliases: yes ? ['是', '有', 'yes'] : ['否', '沒有', 'no'] }; }
  }
}

/** A query's value, computed from the lesson's explorers; throws when it names something they do not have. */
export function devopsQueryValue(q: DevopsQuery, c: DevopsLessonContent, stage?: StageChecks): DevopsValue {
  switch (q.task) {
    case 'dora': {
      if (!(DORA_METRICS as readonly string[]).includes(q.metric)) throw new Error(`unknown DORA metric ${q.metric}`);
      return doraValue(doraMetrics(byId(c.histories, q.history, 'history').history), q.metric);
    }
    case 'dora-best': {
      if (!(DORA_RANKED as readonly string[]).includes(q.metric)) throw new Error(`histories cannot be ranked by ${q.metric}`);
      if (q.histories.length < 2) throw new Error('dora-best compares at least two histories');
      const scored = q.histories.map(id => ({ id, score: doraScore(doraMetrics(byId(c.histories, id, 'history').history), q.metric) })).sort((a, b) => a.score - b.score);
      if (scored[0].score === scored[1].score) throw new Error(`histories ${scored[0].id} and ${scored[1].id} tie on ${q.metric}`);
      return { type: 'text', value: scored[0].id, shown: scored[0].id, aliases: [scored[0].id] };
    }
    case 'rollout': {
      if (!(ROLLOUT_METRICS as readonly string[]).includes(q.metric)) throw new Error(`unknown rollout metric ${q.metric}`);
      const s = scenarioFor(byId(c.rollouts, q.rollout, 'rollout').scenario, q.strategy, q.gate);
      return rolloutValue(simulated(s), s, q);
    }
    case 'rollout-best': {
      if (!(ROLLOUT_RANKED as readonly string[]).includes(q.metric)) throw new Error(`strategies cannot be ranked by ${q.metric}`);
      if (q.candidates.length < 2) throw new Error('rollout-best compares at least two strategies');
      const base = byId(c.rollouts, q.rollout, 'rollout').scenario;
      const scored = q.candidates.map(x => {
        const s = scenarioFor(base, x.strategy);
        return { id: x.id, score: (rolloutValue(simulated(s), s, { task: 'rollout', rollout: q.rollout, metric: q.metric }) as { value: number }).value };
      }).sort((a, b) => a.score - b.score);
      if (scored[0].score === scored[1].score) throw new Error(`candidates ${scored[0].id} and ${scored[1].id} tie on ${q.metric}`);
      return { type: 'text', value: scored[0].id, shown: scored[0].id, aliases: [scored[0].id] };
    }
    case 'series': case 'alert': case 'incident': return dashboardQueryValue(q, c);
    case 'logs': case 'correlate': case 'retention': case 'log-format': return logsQueryValue(q, c);
    case 'trace': case 'sampling': case 'cardinality': return tracesQueryValue(q, c);
    case 'slo': case 'burn': return sloQueryValue(q, c);
    case 'scaling': return need(stage, 'scaling').value(q, c);
    case 'pipeline': return need(stage, 'pipeline').value(q, c);
    case 'retrain': return need(stage, 'retrain').value(q, c);
    case 'drift': return need(stage, 'drift').value(q, c);
  }
}

// ---- checking -----------------------------------------------------------------------------------------------------
const UNIT = /(執行個體分鐘|分鐘|小時|次／週|次\/週|週|次|個?事件|個|台|步|天|分|毫秒|ms|%|‰|秒|筆|位元組|bytes|MB|GB|條|個span|spans?|倍|×|x)$/i;
/** A number as the learner may type it: full-width digits, thousands commas, a unit after it (分鐘, %, ‰…). */
export const parseDevopsNumber = (text: string): number | undefined => parseAnswerNumber(text, UNIT);
/** Whether a typed answer is the value: a number exactly at the value's decimals, a word or one of its aliases. */
export const matchesDevopsValue = (value: DevopsValue, text: string): boolean => matchesAnswer(value, text, UNIT);
export const formatDevopsValue = formatAnswer;

export const blanksOf = (e: DevopsExercise): DevopsBlank[] => e.kind === 'table' ? e.blanks : e.kind === 'number' || e.kind === 'field' ? [e.blank] : [];
/** The keys of a learner's answer: `value` (number, field), `choice` (an option's index), each blank's id, or the plan's fields. */
export const answerKeys = (e: DevopsExercise, stage?: StageChecks): string[] => staged(e, stage)?.keys ?? (e.kind === 'table' ? e.blanks.map(b => b.id) : e.kind === 'choice' ? ['choice']
  : e.kind === 'rollout-plan' ? Object.keys(planFields(e.plan)) : e.kind === 'alert-rule' ? Object.keys(ALERT_FIELDS)
  : e.kind === 'redact' ? Object.keys(REDACT_FIELD) : e.kind === 'sampling-plan' ? Object.keys(SAMPLING_FIELDS) : e.kind === 'burn-alert' ? Object.keys(BURN_FIELDS) : ['value']);

const CONSTRAINT_TEXT: Record<Exclude<keyof PlanConstraints, 'completeBy' | 'outcome' | 'gateFailed'>, [label: string, of: (r: RolloutResult) => number]> = {
  maxErrors: ['錯誤的請求', r => r.totals.errors],
  maxDropped: ['丟棄的請求', r => r.totals.dropped],
  maxAffected: ['受影響的請求（錯誤＋丟棄）', r => r.totals.affected],
  maxPeakInstances: ['同時執行的執行個體', r => r.totals.peakInstances],
  maxExtraInstanceMinutes: ['額外的執行個體分鐘', r => r.totals.extraInstanceMinutes],
  maxShadowRequests: ['影子複製的請求', r => r.shadow?.requests ?? 0],
};
/** A plan's constraints in words, for the exercise. */
export function constraintTexts(c: PlanConstraints): string[] {
  const out = (Object.entries(CONSTRAINT_TEXT) as [keyof typeof CONSTRAINT_TEXT, (typeof CONSTRAINT_TEXT)[keyof typeof CONSTRAINT_TEXT]][])
    .flatMap(([k, [label]]) => c[k] === undefined ? [] : [`${label}最多 ${c[k]}`]);
  if (c.completeBy !== undefined) out.push(`在第 ${c.completeBy} 分鐘以前完成`);
  if (c.outcome) out.push(`結果是「${OUTCOME_TEXT[c.outcome].shown}」`);
  if (c.gateFailed) out.push('由閘門在足夠的樣本上判定失敗而中止');
  return out;
}
export const outcomeText = (o: keyof typeof OUTCOME_TEXT) => OUTCOME_TEXT[o].shown;
/** The constraints a plan's simulation breaks, in words (empty when it meets them all). */
export function planViolations(c: PlanConstraints, r: RolloutResult): string[] {
  const out: string[] = [];
  if (r.shadow?.stoppedAt !== undefined && c.outcome !== 'rolled-back') out.push(r.shadow.verdict === 'insufficient'
    ? `影子階段只複製了 ${r.shadow.requests} 個請求，樣本不足，視同未通過，部署沒有開始。` : `影子階段的錯誤率是 ${r.shadow.permille}‰，閘門未通過，部署沒有開始。`);
  for (const [k, [label, of]] of Object.entries(CONSTRAINT_TEXT) as [keyof typeof CONSTRAINT_TEXT, (typeof CONSTRAINT_TEXT)[keyof typeof CONSTRAINT_TEXT]][]) {
    const max = c[k];
    if (max !== undefined && of(r) > max) out.push(`${label}有 ${of(r)}，超過上限 ${max}。`);
  }
  if (c.completeBy !== undefined && !(r.outcome === 'completed' && r.completedAt! <= c.completeBy))
    out.push(r.outcome === 'completed' ? `第 ${r.completedAt} 分鐘才完成，晚於第 ${c.completeBy} 分鐘。` : `部署沒有完成（${OUTCOME_TEXT[r.outcome].shown}），要在第 ${c.completeBy} 分鐘前完成。`);
  if (c.outcome && r.outcome !== c.outcome) out.push(`結果是「${OUTCOME_TEXT[r.outcome].shown}」，題目要的是「${OUTCOME_TEXT[c.outcome].shown}」。`);
  if (c.gateFailed) {
    const last = r.gates.at(-1);
    if (!last || last.verdict !== 'fail') out.push(last?.verdict === 'insufficient'
      ? `第 ${last.step} 步只收到 ${last.requests} 個請求，樣本不足就中止了；要讓閘門在足夠的樣本上判定失敗。`
      : '沒有任何閘門判定失敗。');
  }
  return out;
}
export function simulatePlan(task: RolloutPlanTask, c: DevopsLessonContent, strategy: Strategy, shadow?: Shadow): RolloutResult {
  const s = scenarioFor(byId(c.rollouts, task.rollout, 'rollout').scenario, strategy);
  return simulateRollout(shadow ? { ...s, shadow } : s);
}
/** The same strategy against what the shadow cannot see; undefined when the task has no such rollout. */
export function simulateMissed(task: RolloutPlanTask, c: DevopsLessonContent, strategy: Strategy): RolloutResult | undefined {
  return task.missed && simulatePlan({ ...task, rollout: task.missed.rollout }, c, strategy);
}
/** Every constraint the plan breaks: its own rollout's, then the missed one's, said to be that. */
function taskViolations(task: RolloutPlanTask, c: DevopsLessonContent, strategy: Strategy, shadow?: Shadow): string[] {
  const missed = simulateMissed(task, c, strategy);
  return [...planViolations(task.constraints, simulatePlan(task, c, strategy, shadow)), ...missed ? planViolations(task.missed!.constraints, missed).map(m => `影子看不到的問題：${m}`) : []];
}
function checkPlan(task: RolloutPlanTask, c: DevopsLessonContent, answer: Record<string, string>): { ok: boolean; messages: string[] } {
  const { strategy, messages } = parsePlan(task.strategy, answer), copied = parsePlanShadow(task, answer);
  if (!strategy || copied.messages.length) return { ok: false, messages: [...messages, ...copied.messages] };
  const n = byId(c.rollouts, task.rollout, 'rollout').scenario.fleet.instances;
  const issues = strategyIssues(strategy, n).map(i => i.zh);
  if (issues.length) return { ok: false, messages: issues };
  const v = taskViolations(task, c, strategy, copied.shadow);
  return { ok: !v.length, messages: v };
}

/** Checks a learner's answer against the values computed from the lesson's explorers. */
export function checkDevopsAnswer(e: DevopsExercise, c: DevopsLessonContent, answer: Record<string, string>, stage?: StageChecks): { ok: boolean; messages: string[] } {
  const own = staged(e, stage);
  if (own) return own.check(c, answer);
  if (e.kind === 'rollout-plan') return checkPlan(e.plan, c, answer);
  if (e.kind === 'alert-rule' && 'dashboard' in e.plan) return checkAlertPlan(e.plan, c, answer);
  if (e.kind === 'redact') return checkRedact(e.redact, c, answer);
  if (e.kind === 'sampling-plan') return checkSamplingPlan(e.sampling, c, answer);
  if (e.kind === 'burn-alert') return checkBurnAlert(e.burn, c, answer);
  const messages: string[] = [];
  if (e.kind === 'choice') {
    const chosen = answer.choice?.trim();
    if (!chosen) messages.push('還沒有選擇答案。');
    else if (Number(chosen) !== correctOption(e, c, stage)) messages.push(`「${e.options[Number(chosen)]?.label ?? chosen}」不對：回到探索器，照題目的設定再看一次。`);
    return { ok: !messages.length, messages };
  }
  for (const b of blanksOf(e)) {
    const got = answer[e.kind === 'table' ? b.id : 'value'] ?? '', label = b.label.replace(/`/g, '');
    if (!got.trim()) { messages.push(`還沒有填「${label}」。`); continue; }
    const want = devopsQueryValue(b.query, c, stage);
    if (want.type === 'number' && parseDevopsNumber(got) === undefined) messages.push(`「${label}」要填一個數字${want.decimals ? `（到小數點後 ${want.decimals} 位）` : '（整數）'}。`);
    else if (!matchesDevopsValue(want, got)) messages.push(`「${label}」不對：回到探索器，照題目的設定再算一次。`);
  }
  return { ok: !messages.length, messages };
}
/** The index of the option the data makes right (validation guarantees exactly one). */
export function correctOption(e: DevopsExercise & { kind: 'choice' }, c: DevopsLessonContent, stage?: StageChecks): number {
  const v = devopsQueryValue(e.query, c, stage);
  return e.options.findIndex(o => matchesDevopsValue(v, o.value));
}
/** The reference answer as the learner would type it (computed; for a plan, its reference parameters). */
export function referenceAnswer(e: DevopsExercise, c: DevopsLessonContent, stage?: StageChecks): Record<string, string> {
  const own = staged(e, stage);
  if (own) return own.answer();
  if (e.kind === 'choice') return { choice: String(correctOption(e, c, stage)) };
  if (e.kind === 'rollout-plan') return { ...planAnswer(e.plan.reference), ...e.plan.shadow && { shadowPercent: String(e.plan.shadow.percent), shadowMinutes: String(e.plan.shadow.minutes) } };
  if (e.kind === 'alert-rule') return alertPlanAnswer(e.plan.reference);
  if (e.kind === 'redact') return redactAnswer(e.redact.reference);
  if (e.kind === 'sampling-plan') return samplingAnswer(e.sampling.reference);
  if (e.kind === 'burn-alert') return burnAnswer(e.burn.reference);
  const shown = (b: DevopsBlank) => { const v = devopsQueryValue(b.query, c, stage); return v.type === 'text' ? v.shown : v.value.toFixed(v.decimals); };
  return e.kind === 'table' ? Object.fromEntries(e.blanks.map(b => [b.id, shown(b)])) : { value: shown(blanksOf(e)[0]) };
}
export const planText = (st: Strategy) => strategyText(st);

// ---- validation ---------------------------------------------------------------------------------------------------
/**
 * Everything the validator checks in `content.devops` (validateContent wires it in): explorers with consistent data,
 * unique ids, and exercises whose answers can be computed, whose reference passes and whose typical mistakes fail.
 */
export function devopsContentProblems(c: DevopsLessonContent, stage?: StageChecks): string[] {
  const problems: string[] = [];
  const absent = ([['scaling', c.scalings], ['pipeline', c.pipelines], ['retrain', c.retrainings], ['drift', c.drifts]] as const).filter(([name, own]) => own?.length && !stage?.[name]);
  if (absent.length) return absent.map(([name]) => missing(name));
  const ids = new Set<string>();
  const unique = (id: string) => { if (ids.has(id)) problems.push(`duplicate id ${id}`); ids.add(id); };
  const explorers = devopsExplorers(c);
  if (!explorers.length) problems.push('a devops-explorer lesson needs at least one explorer (a history, a rollout, a dashboard, logs, traces, an SLO, a scaling, a pipeline, a retraining or a drift)');
  for (const x of explorers) {
    unique(x.id);
    if (!x.title?.trim() || !x.description?.trim()) problems.push(`explorer ${x.id} needs a title and a description`);
  }
  for (const h of c.histories ?? []) problems.push(...historyProblems(h.history).map(p => `history ${h.id}: ${p}`));
  for (const r of c.rollouts ?? []) problems.push(...rolloutProblems(r.scenario).map(p => `rollout ${r.id}: ${p}`));
  for (const d of c.dashboards ?? []) problems.push(...dashboardProblems(d.dashboard).map(p => `dashboard ${d.id}: ${p}`));
  for (const l of c.logs ?? []) problems.push(...logsExplorerProblems(l).map(p => `logs ${l.id}: ${p}`));
  for (const t of c.traces ?? []) problems.push(...tracesExplorerProblems(t, c).map(p => `traces ${t.id}: ${p}`));
  for (const x of c.slos ?? []) problems.push(...sloProblems(x.slo).map(p => `slo ${x.id}: ${p}`));
  for (const x of c.scalings ?? []) problems.push(...need(stage, 'scaling').explorerProblems(x, c));
  for (const x of c.pipelines ?? []) problems.push(...need(stage, 'pipeline').explorerProblems(x, c));
  for (const x of c.retrainings ?? []) problems.push(...need(stage, 'retrain').explorerProblems(x, c));
  for (const x of c.drifts ?? []) problems.push(...need(stage, 'drift').explorerProblems(x, c));
  if (problems.length) return problems;

  for (const e of c.exercises) {
    unique(e.id);
    const fail = (what: string) => problems.push(`exercise ${e.id}: ${what}`);
    if (!e.title?.trim() || !e.statement?.trim()) fail('needs a title and a statement');
    if (!e.hints.length || e.hints.some(h => !h.trim())) fail('needs hints');
    if (!e.explanation?.trim()) fail('needs an explanation');
    if (!e.mistakes.length) fail('needs at least one typical mistake (it shows the check rejects it)');
    const keys = answerKeys(e, stage);
    let sound = true;
    if (e.kind === 'table') {
      if (!e.blanks.length) fail('a table needs blanks');
      if (new Set(keys).size !== keys.length || keys.some(k => k === 'value' || k === 'choice')) fail('blank ids must be distinct (and not value or choice)');
    }
    for (const b of blanksOf(e)) {
      if (!b.label?.trim()) fail(`blank ${b.id} needs a label`);
      try {
        const v = devopsQueryValue(b.query, c, stage);
        if (e.kind === 'number' && v.type !== 'number') { fail(`blank ${b.id}: a number exercise asks for a number`); sound = false; }
        if (e.kind === 'field' && v.type !== 'text') { fail(`blank ${b.id}: a numeric answer is a number exercise`); sound = false; }
      } catch (err) { fail(`blank ${b.id}: ${(err as Error).message}`); sound = false; }
    }
    if (e.kind === 'choice') {
      try {
        const v = devopsQueryValue(e.query, c, stage);
        if (e.options.length < 2 || new Set(e.options.map(o => normWord(o.value))).size !== e.options.length || new Set(e.options.map(o => o.label.trim())).size !== e.options.length)
          fail('needs at least two options with distinct values and labels');
        const matching = e.options.flatMap((o, i) => matchesDevopsValue(v, o.value) ? [i] : []);
        if (matching.length !== 1) { fail(`the data (${formatDevopsValue(v)}) makes ${matching.length ? matching.map(i => `"${e.options[i].label}"`).join(', ') : 'no option'} right; exactly one option must be`); sound = false; }
      } catch (err) { fail((err as Error).message); sound = false; }
    }
    if (e.kind === 'rollout-plan') {
      const p = e.plan;
      try {
        const rollout = byId(c.rollouts, p.rollout, 'rollout');
        if (!(['rolling', 'blue-green', 'canary'] as const).includes(p.strategy)) { fail(`a plan sets a rolling, blue-green or canary strategy, not ${p.strategy}`); sound = false; }
        else if (p.reference.kind !== p.strategy) { fail(`the reference plan is ${p.reference.kind}, not ${p.strategy}`); sound = false; }
        else {
          const bad = strategyProblems(p.reference, rollout.scenario.fleet.instances);
          if (p.shadow) bad.push(...shadowIssues(p.shadow).map(i => i.en));
          if (bad.length) { fail(`the reference plan: ${bad.join('; ')}`); sound = false; }
        }
        if (p.constraints.maxShadowRequests !== undefined && !p.shadow) fail('maxShadowRequests is for a plan that sets a shadow');
        if (p.missed && !p.shadow) fail('missed is for a plan that sets a shadow');
        if (p.missed && !Object.keys(p.missed.constraints).length) fail('missed needs at least one constraint');
        const limits = Object.entries(p.constraints).filter(([k]) => k !== 'outcome' && k !== 'gateFailed');
        if (!limits.length && !p.constraints.outcome && !p.constraints.gateFailed) fail('a plan needs at least one constraint');
        if (p.constraints.gateFailed !== undefined && (p.constraints.gateFailed !== true || p.strategy !== 'canary')) fail('gateFailed is true, for a canary plan');
        for (const [k, v] of limits) if (!Number.isInteger(v) || (v as number) < 0) fail(`constraint ${k} is a whole number ≥ 0`);
        if (p.constraints.outcome && p.constraints.outcome !== 'completed' && p.constraints.outcome !== 'rolled-back') fail(`unknown outcome ${p.constraints.outcome}`);
        if (sound) {
          const v = taskViolations(p, c, p.reference, p.shadow);
          if (v.length) { fail(`the reference plan breaks its constraints: ${v.join(' ')}`); sound = false; }
        }
      } catch (err) { fail((err as Error).message); sound = false; }
    }
    if (e.kind === 'alert-rule' && 'dashboard' in e.plan) {
      try {
        const bad = alertPlanProblems(e.plan, c);
        if (bad.length) { for (const b of bad) fail(b); sound = false; }
      } catch (err) { fail((err as Error).message); sound = false; }
    }
    if (e.kind === 'redact') {
      try {
        const bad = redactTaskProblems(e.redact, c);
        if (bad.length) { for (const b of bad) fail(b); sound = false; }
      } catch (err) { fail((err as Error).message); sound = false; }
    }
    if (e.kind === 'sampling-plan') {
      try {
        const bad = samplingPlanProblems(e.sampling, c);
        if (bad.length) { for (const b of bad) fail(b); sound = false; }
      } catch (err) { fail((err as Error).message); sound = false; }
    }
    if (e.kind === 'burn-alert') {
      try {
        const bad = burnAlertProblems(e.burn, c);
        if (bad.length) { for (const b of bad) fail(b); sound = false; }
      } catch (err) { fail((err as Error).message); sound = false; }
    }
    const own = staged(e, stage);
    if (own) {
      try {
        const bad = own.problems(c);
        if (bad.length) { for (const b of bad) fail(b); sound = false; }
      } catch (err) { fail((err as Error).message); sound = false; }
    }
    if (!sound) continue;
    if (!checkDevopsAnswer(e, c, referenceAnswer(e, c, stage), stage).ok) fail('the reference answer fails its own check');
    for (const m of e.mistakes) {
      if (!m.why?.trim()) fail('a typical mistake needs its reason');
      const unknown = Object.keys(m.answer).filter(k => !keys.includes(k));
      if (unknown.length) fail(`the typical mistake "${m.why}" answers ${unknown.join(', ')}, which the exercise does not ask`);
      else if (checkDevopsAnswer(e, c, m.answer, stage).ok) fail(`the typical mistake "${m.why}" passes the check`);
    }
  }
  return problems;
}
