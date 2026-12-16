import { ALERT_OPS, calmFiring, holdsFor, ringsWhenCalm, runAlert, type AlertCondition, type AlertState, type FiringInterval, type IncidentDetection } from './alerts';
import type { StageChecks } from './check';
import { driftProblems, psiParts, psiThousandths, qualityOf, type DriftFeature, type DriftScenario } from './drift';
import { roundHalfUp } from './history';
import { DRIFT_QUERY_METRICS, type AlertConstraints, type DevopsLessonContent, type DriftAlertTask, type DriftQuery } from './types';

/*
 * OPS14, D9's questions and its alert (docs/curriculum/OPS5_ENGINES.md §7). drift.ts computes the distances; here the weeks have
 * numbers from 1, as on the screen, and a rule may also watch the share of right answers. Its scores are judged in the week in
 * which they are known, `delay` weeks after the answers were given. A week without a score is neither good nor 0: the rule waits,
 * and goes on from where it was. Only a lesson with a drift downloads this file.
 */
const found = <T,>(x: T | undefined, what: string): T => { if (x === undefined) throw new Error(`no ${what}`); return x; };
export const driftById = (c: DevopsLessonContent, id: string) => found(c.drifts?.find(x => x.id === id), `drift ${id}`);
const featureOf = (s: DriftScenario, id = '') => found(s.features.find(f => f.id === id), `feature ${id}`);
export const windowsOf = (s: DriftScenario) => s.features[0].windows.length;

export const QUALITY = 'quality';
export const psiText = (x: number) => (x / 1000).toFixed(3);
export const percentText = (x: number) => `${(x / 10).toFixed(1)}%`;
/** What a rule can watch: the distance of a feature, or how many answers were right, as far as it is known at the end of each window. */
export interface DriftSource { id: string; label: string; values: (number | undefined)[] }
export function sourcesOf(s: DriftScenario): DriftSource[] {
  const n = windowsOf(s), scores = new Map(qualityOf(s, n).map(q => [q.window + s.labels!.delay, q.permille]));
  return [...s.features.map(f => ({ id: f.id, label: `${f.label}的 PSI`, values: f.windows.map(w => psiThousandths(f.reference, w)) })),
    ...s.labels ? [{ id: QUALITY, label: '正確率', values: Array.from({ length: n }, (_, t) => scores.get(t)) }] : []];
}
export const valueText = (source: string, x: number) => source === QUALITY ? percentText(x) : psiText(x);

export const WEEK_STATE: Record<AlertState | 'unknown', string> = { unknown: '還沒有分數', inactive: '未觸發', pending: '等待中', firing: '觸發中', resolved: '已恢復' };
export interface DriftAlert { values: (number | undefined)[]; states: (AlertState | 'unknown')[]; intervals: FiringInterval[]; incidents: IncidentDetection[]; notifications: number; falseAlerts: number; missed: number }
/** The rule on every window. `incidents`: the ones it is meant to find; a notification that meets none of them is a false alarm. */
export function evaluateDrift(s: DriftScenario, rule: AlertCondition, incidents: readonly string[]): DriftAlert {
  const { values } = found(sourcesOf(s).find(x => x.id === rule.series), `${rule.series} to watch`), known = values.flatMap((v, t) => v === undefined ? [] : [t]), late = rule.series === QUALITY ? s.labels!.delay : 0;
  const run = runAlert(known.map(t => holdsFor(values[t]!, rule.op, rule.threshold)), rule.forMinutes), states = values.map((v, t) => v === undefined ? 'unknown' as const : run.states[known.indexOf(t)]);
  const wanted = (s.incidents ?? []).filter(i => incidents.includes(i.id));
  // What went wrong in a window shows `late` windows later, so a score may still bring it to light after it has ended.
  const intervals = run.intervals.map(iv => { const start = known[iv.start], end = iv.open ? values.length : known[iv.end]; return { start, end, open: iv.open, incident: wanted.find(i => start < i.end + late && i.start < end)?.id }; });
  const detected = wanted.map(({ id, label, start, end }) => { const at = states.findIndex((x, t) => x === 'firing' && t >= start && t < end + late); return { id, label, start, ...at < 0 ? {} : { detectedAt: at, delay: at - start } }; });
  return { values, states, intervals, incidents: detected, notifications: intervals.length, falseAlerts: intervals.filter(iv => !iv.incident).length, missed: detected.filter(d => d.detectedAt === undefined).length };
}

// ---- the rule as the learner types it
export const DRIFT_RULE_FIELDS = { series: '看哪一個數字', op: '比較', threshold: '門檻', for: '再持續幾週才通知' } as const;
export const thresholdText = (source: string, x: number) => String(source === QUALITY ? x / 10 : x / 1000);
export const driftRuleAnswer = (r: AlertCondition): Record<string, string> => ({ series: r.series, op: r.op, threshold: thresholdText(r.series, r.threshold), for: String(r.forMinutes) });
export function ruleText(s: DriftScenario, r: AlertCondition): string {
  return `${sourcesOf(s).find(x => x.id === r.series)?.label ?? r.series} ${r.op} ${thresholdText(r.series, r.threshold)}${r.series === QUALITY ? '%' : ''}，${r.forMinutes ? `再持續 ${r.forMinutes} ${s.windowLabel}才通知` : '立刻通知'}`;
}
/** The learner's rule, or the reasons it cannot be read. */
export function readDriftRule(s: DriftScenario, answer: Record<string, string>): { rule?: AlertCondition; messages: string[] } {
  const field = (k: keyof typeof DRIFT_RULE_FIELDS) => (answer[k] ?? '').normalize('NFKC').replace(/\s/g, ''), messages: string[] = [], F = DRIFT_RULE_FIELDS;
  const series = field('series'), op = field('op') as AlertCondition['op'], typed = field('threshold').replace(/%$/, ''), weeks = field('for').replace(/[週天]$/, ''), score = series === QUALITY;
  if (!sourcesOf(s).some(x => x.id === series)) messages.push(`還沒有選擇「${F.series}」。`);
  if (!ALERT_OPS.includes(op)) messages.push(`還沒有選擇「${F.op}」。`);
  const readable = (score ? /^\d{1,3}(\.\d)?$/ : /^\d{1,2}(\.\d{1,3})?$/).test(typed), threshold = Math.round(Number(typed) * (score ? 10 : 1000));
  if (!typed) messages.push(`還沒有填「${F.threshold}」。`);
  else if (!readable || threshold > (score ? 1000 : 10_000)) messages.push(score ? '正確率的門檻要填 0 到 100 的數字，最多一位小數，例如 70。' : 'PSI 的門檻要填 0 到 10 的數字，最多三位小數，例如 0.05。');
  if (!weeks) messages.push(`還沒有填「${F.for}」。`);
  else if (!/^\d{1,2}$/.test(weeks) || Number(weeks) > 60) messages.push(`「${F.for}」要填 0 到 60 的整數。`);
  return messages.length ? { messages } : { rule: { series, op, threshold, forMinutes: Number(weeks) }, messages };
}

export const weekText = (s: DriftScenario, t: number) => `第 ${t + 1} ${s.windowLabel}`;
/** A task's conditions in words. */
export const driftConstraintTexts = (s: DriftScenario, c: AlertConstraints): string[] => [...c.detectWithin === undefined ? [] : [`每一件都在開始後 ${c.detectWithin} ${s.windowLabel}內通知`], ...c.maxMissed === undefined ? [] : [`最多漏掉 ${c.maxMissed} 件`],
  ...c.maxFalseAlerts === undefined ? [] : [`誤報最多 ${c.maxFalseAlerts} 次`], ...c.maxNotifications === undefined ? [] : [`通知最多 ${c.maxNotifications} 次`]];
/** The conditions that a rule's weeks do not meet, in words. */
export function violations(s: DriftScenario, c: AlertConstraints, r: DriftAlert): string[] {
  const out: string[] = [], wrong = r.intervals.filter(iv => !iv.incident).map(iv => weekText(s, iv.start)).join('、'), within = c.detectWithin;
  if (within !== undefined) for (const i of r.incidents) {
    if (i.delay === undefined) out.push(`「${i.label}」從頭到尾都沒有通知（漏掉了）。`);
    else if (i.delay > within) out.push(`「${i.label}」從${weekText(s, i.start)}開始，${weekText(s, i.detectedAt!)}才通知，晚了 ${i.delay} ${s.windowLabel}，超過 ${within} ${s.windowLabel}。`);
  }
  if (c.maxMissed !== undefined && r.missed > c.maxMissed) out.push(`漏掉 ${r.missed} 件，超過上限 ${c.maxMissed} 件。`);
  if (c.maxFalseAlerts !== undefined && r.falseAlerts > c.maxFalseAlerts) out.push(`誤報 ${r.falseAlerts} 次（${wrong}），超過上限 ${c.maxFalseAlerts} 次。`);
  if (c.maxNotifications !== undefined && r.notifications > c.maxNotifications) out.push(`通知 ${r.notifications} 次，超過上限 ${c.maxNotifications} 次。`);
  return out;
}
/** A rule that looks the wrong way tells when all is well; on a few weeks of data it may still meet every condition. */
const wrongWay = ({ series, op }: AlertCondition) => series === QUALITY ? op.startsWith('>') ? ['正確率越高越好。要在它變差時通知，「比較」要選小於。'] : [] : op.startsWith('<') ? ['PSI 越大，代表和基準差越多。要在它改變時通知，「比較」要選大於。'] : [];
/** A rule that rings while nothing the task asks about is wrong (alerts.ts); a score may still bring it to light `delay` weeks later. */
function calmViolation(s: DriftScenario, task: DriftAlertTask, r: DriftAlert, late: number): string[] {
  const known = r.states.flatMap((x, t) => x === 'unknown' ? [] : [{ x, t }]), wanted = (s.incidents ?? []).filter(i => task.incidents.includes(i.id)).map(i => ({ start: i.start, end: i.end + late })), W = s.windowLabel;
  const calm = known.filter(({ t }) => !wanted.some(i => t >= i.start && t < i.end)).map(k => k.x), quiet = calmFiring(calm as AlertState[], []);
  return ringsWhenCalm(quiet) ? [`沒有要抓的事情的 ${quiet.calm} ${W}裡，有 ${quiet.firing} ${W}都在觸發，超過四分之一。平常就在響的告警，收到的人會習慣忽略它，真的出事時反而沒有人看。`] : [];
}

// ---- the questions
const KIND = { data: ['資料漂移', '輸入漂移', '資料'], concept: ['概念漂移', '概念'], prediction: ['預測分布改變', '預測分布', '預測'], none: ['沒有改變', '沒有'] } as const;
const ACTION = { watch: ['調查後不處理', '調查之後不處理', '不處理'], retrain: ['再訓練'], rollback: ['回滾', '回滾提示'], update: ['更新文件', '更新知識文件', '更新'] } as const;
/** What changed, by the lesson's own table: the questions (data drift), only the kinds of answer (the prediction), or neither while the answers got worse (concept drift); and what to do first. */
export function diagnose(s: DriftScenario, over: number, below: number): { kind: keyof typeof KIND; worse: boolean; action: keyof typeof ACTION } {
  const moved = (f: DriftFeature) => f.windows.some(w => psiThousandths(f.reference, w) > over), worse = qualityOf(s, Infinity).some(q => q.permille < below);
  const kind = s.features.some(f => !f.output && moved(f)) ? 'data' : s.features.some(f => f.output && moved(f)) ? 'prediction' : worse ? 'concept' : 'none';
  return { kind, worse, action: !worse ? 'watch' : kind === 'data' ? 'retrain' : kind === 'prediction' ? 'rollback' : 'update' };
}
function value(q: DriftQuery, c: DevopsLessonContent): ReturnType<NonNullable<StageChecks['drift']>['value']> {
  const s = driftById(c, q.drift), text = (words: readonly string[]) => ({ type: 'text' as const, value: words[0], shown: words[0], aliases: [...words] });
  const week = (t: number, what: string) => { if (t < 0 || t >= windowsOf(s)) throw new Error(`${what} never happens in the ${windowsOf(s)} windows of ${s.windowLabel}`); return { type: 'number' as const, value: t + 1, decimals: 0, unit: s.windowLabel }; };
  const counts = (f: DriftFeature) => q.window === undefined ? f.reference : found(f.windows[q.window - 1], `window ${q.window}`), below = () => qualityOf(s, Infinity).find(x => x.permille < found(q.below, 'below'))?.window ?? NaN;
  switch (q.metric) {
    case 'distance': { const f = featureOf(s, q.feature); found(q.window, 'window'); return { type: 'number', value: psiThousandths(f.reference, counts(f)) / 1000, decimals: 3, unit: '' }; }
    case 'top-bin': {
      const f = featureOf(s, q.feature), parts = psiParts(f.reference, counts(f)).map((p, i) => ({ bin: f.bins[i], part: p.part })).sort((a, b) => b.part - a.part);
      if (parts[0].part - parts[1].part < 1e-6) throw new Error('no bin adds more than the others');
      return text([parts[0].bin]);
    }
    case 'share': { const f = featureOf(s, q.feature), i = f.bins.indexOf(q.bin ?? ''), all = counts(f); if (i < 0) throw new Error(`no bin ${q.bin}`); return { type: 'number', value: roundHalfUp(all[i] * 1000, all.reduce((a, b) => a + b, 0)) / 10, decimals: 1, unit: '%' }; }
    case 'first-over': { const f = featureOf(s, q.feature), over = found(q.over, 'over'); return week(f.windows.findIndex(w => psiThousandths(f.reference, w) > over), `${q.feature} over ${over}`); }
    case 'first-below': { const t = below(); return week(Number.isNaN(t) ? -1 : t, `a score below ${q.below}`); }
    case 'known-below': { const t = below(); return week(Number.isNaN(t) ? -1 : t + s.labels!.delay, `knowing of a score below ${q.below}`); }
    case 'kind': return text(KIND[diagnose(s, found(q.over, 'over'), found(q.below, 'below')).kind]);
    case 'action': return text(ACTION[diagnose(s, found(q.over, 'over'), found(q.below, 'below')).action]);
    default: throw new Error(`a drift metric is one of ${DRIFT_QUERY_METRICS.join(', ')}`);
  }
}

// ---- what the content check asks
function planProblems(task: DriftAlertTask, c: DevopsLessonContent): string[] {
  const s = driftById(c, task.drift), problems: string[] = [], r = task.reference, limits = Object.entries(task.constraints), ids = (s.incidents ?? []).map(i => i.id);
  if (!task.incidents.length) problems.push('a rule on a drift names what has to be found');
  for (const id of task.incidents) if (!ids.includes(id)) problems.push(`no incident ${id}`);
  if (!limits.length) problems.push('a rule on a drift needs at least one constraint');
  for (const [k, v] of limits) if (!Number.isInteger(v) || (v as number) < 0) problems.push(`constraint ${k} is a whole number ≥ 0`);
  if (!sourcesOf(s).some(x => x.id === r.series)) problems.push(`no ${r.series} to watch`);
  if (r.window) problems.push('a rule on a drift has no window: each value is already a whole one');
  if (problems.length) return problems;
  const read = readDriftRule(s, driftRuleAnswer(r)), broken = read.rule ? violations(s, task.constraints, evaluateDrift(s, read.rule, task.incidents)) : [`threshold or weeks: ${read.messages.join(' ')}`];
  return broken.length ? [`the reference rule fails: ${broken.join(' ')}`] : [];
}

export const driftChecks = { drift: {
  value, keys: Object.keys(DRIFT_RULE_FIELDS), answer: task => driftRuleAnswer(task.reference), planProblems, explorerProblems: x => driftProblems(x).map(p => `drift ${x.id}: ${p}`),
  check: (task, c, answer) => { const s = driftById(c, task.drift), { rule, messages } = readDriftRule(s, answer), r = rule && evaluateDrift(s, rule, task.incidents), all = r ? [...wrongWay(rule), ...violations(s, task.constraints, r), ...calmViolation(s, task, r, rule.series === QUALITY ? s.labels!.delay : 0)] : messages; return { ok: !all.length, messages: all }; },
} } satisfies StageChecks;
