import type { StageChecks } from './check';
import { daysBelow, pipelineProblems, productionOf, promotionIssues, simulatePipeline, triggerIssues, type Pipeline, type PipelineRun, type PipelineTimeline, type PipelineTrigger } from './pipeline';
import { metricLabel, percent, promotionAnswer, promotionText, PROMOTION_FIELDS, readPromotion, thousandths } from './pipeline-check';
import { RETRAIN_QUERY_METRICS, type DevopsLessonContent, type RetrainingExplorer, type RetrainLimits, type RetrainPlan, type RetrainQuery, type RetrainTask } from './types';

/*
 * OPS12, D7 over the days (docs/curriculum/OPS5_ENGINES.md §5): what starts a training, what happened on each day, and the
 * retrain-plan task: the learner sets the triggers and the promotion rule, and the checker simulates every term with them. The
 * simulation itself is pipeline.ts, unchanged. Only a lesson with a retraining downloads this file.
 */
const found = <T,>(x: T | undefined, what: string): T => { if (x === undefined) throw new Error(`no ${what}`); return x; };
export const retrainingById = (c: DevopsLessonContent, id: string) => found(c.retrainings?.find(x => x.id === id), `retraining ${id}`);
/** The input that gets new versions as the days go by, and names the models. */
const dataOf = (p: Pipeline) => found(p.sources.find(s => s.kind === 'data'), 'data source');
/** The pipeline as a promotion rule sees it: without the metrics that a gate has already judged. */
export const judged = (p: Pipeline): Pipeline => ({ ...p, metrics: p.metrics.filter(m => !p.stages.some(s => s.gate?.metric === m.id)) });
export const points = (x: number) => String(x / 10);
const count = (n: number) => n.toLocaleString('en-US');

/** The fields of the triggers; one left empty is a trigger that is not used. */
export const TRIGGER_KEYS = ['everyDays', 'rows', 'min'] as const;
export type TriggerKey = typeof TRIGGER_KEYS[number];
export const triggerLabels = (x: RetrainingExplorer): Record<TriggerKey, string> => ({ everyDays: '每幾天訓練一次', rows: '累積幾筆新資料就訓練', min: `${metricLabel(x.pipeline, x.threshold.metric)}低於幾 % 就訓練` });
export const triggerText = (x: RetrainingExplorer, t: PipelineTrigger) => t.kind === 'schedule' ? `每 ${t.everyDays} 天` : t.kind === 'new-rows' ? `累積 ${count(t.rows)} 筆` : `${metricLabel(x.pipeline, t.metric)}低於 ${points(t.min)}%`;
export const triggerAnswer = (triggers: readonly PipelineTrigger[]): Record<string, string> => Object.fromEntries(triggers.map(t => t.kind === 'schedule' ? ['everyDays', String(t.everyDays)] : t.kind === 'new-rows' ? ['rows', String(t.rows)] : ['min', points(t.min)]));
/** A typed whole number (full-width digits, thousands commas, a unit after it); undefined when empty, NaN when it is something else. */
const wholeNumber = (text = '') => { const t = text.normalize('NFKC').replace(/[\s,]/g, '').replace(/[天日筆則]$/, ''); return !t ? undefined : /^\d{1,9}$/.test(t) ? Number(t) : NaN; };
/** The learner's triggers, or the reasons they cannot be tried. */
export function readTriggers(x: RetrainingExplorer, answer: Record<string, string>): { triggers?: PipelineTrigger[]; messages: string[] } {
  const everyDays = wholeNumber(answer.everyDays), rows = wholeNumber(answer.rows), min = thousandths(answer.min), metric = x.threshold.metric;
  const triggers: PipelineTrigger[] = [...everyDays === undefined ? [] : [{ kind: 'schedule' as const, everyDays }], ...rows === undefined ? [] : [{ kind: 'new-rows' as const, rows }], ...min === undefined ? [] : [{ kind: 'metric-below' as const, metric, min }]];
  const messages = triggers.length ? triggers.flatMap(t => t.kind === 'metric-below' && Number.isNaN(t.min) ? [`「${triggerLabels(x).min}」要填 0 到 100 的數字，最多一位小數，例如 88 或 88.5。`] : triggerIssues(x.pipeline, t).map(i => i.zh)) : ['至少要填一種觸發條件。'];
  return messages.length ? { messages } : { triggers, messages };
}

export const simulateRetraining = (x: RetrainingExplorer, plan: Partial<RetrainPlan>): PipelineTimeline => simulatePipeline({ ...x.pipeline, ...plan });
/** The data version of a model: what the lesson calls it by. */
export const dataOfModel = (x: RetrainingExplorer, t: PipelineTimeline, model: string) => found(t.models.find(m => m.id === model), `model ${model}`).versions[dataOf(x.pipeline).id];
export interface Outcome { retrains: number; below: number; live: string; end: Record<string, number> }
export function outcomeOf(x: RetrainingExplorer, t: PipelineTimeline): Outcome {
  const last = t.days.at(-1)!;
  return { retrains: t.totals.retrains, below: daysBelow(t, x.threshold.metric, x.threshold.min), live: dataOfModel(x, t, last.live!), end: last.metrics };
}

/** Days next to each other on which production did not change. */
export interface Stretch { from: number; to: number; live: string; metrics: Record<string, number> }
export function stretches(x: RetrainingExplorer, t: PipelineTimeline): Stretch[] {
  const out: Stretch[] = [];
  for (const d of t.days) {
    const live = dataOfModel(x, t, d.live!), last = out.at(-1);
    if (last?.live === live && Object.entries(d.metrics).every(([m, v]) => last.metrics[m] === v)) last.to = d.day; else out.push({ from: d.day, to: d.day, live, metrics: d.metrics });
  }
  return out;
}

/** What a day had: new data, a change in the world, what started a run and how far it came, a model that went live. */
export interface Happening { day: number; notes: string[] }
const NOTE_WAITS = '訓練完成，分數也通過了，等人核准';
function runNote(x: RetrainingExplorer, t: PipelineTimeline, run: PipelineRun & { day: number }): string {
  const p = x.pipeline, v = run.verdict, gate = run.stages.find(s => s.state === 'failed' && s.gate)?.gate, label = (id: string) => p.stages.find(s => s.id === id)!.label;
  if (gate) return `停在「${label(run.stoppedAt!)}」：${metricLabel(p, gate.metric)} ${percent(gate.value)}，低於 ${percent(gate.min)}，沒有訓練`;
  if (v && !('missing' in v) && !v.pass) {
    const rule = p.promotion!, more = v.challenger - (v.champion ?? 0), model = t.models.find(m => m.versions[dataOf(p).id] === run.versions[dataOf(p).id])!;
    const short = more < rule.by ? [`${metricLabel(p, rule.metric)} ${percent(v.challenger)}，${more < 0 ? `比正式環境少 ${points(-more)}` : `只比正式環境多 ${points(more)}`} 個百分點，要多 ${points(rule.by)} 個`] : [];
    const low = v.floors.map(f => `${metricLabel(p, f)} ${percent(productionOf(p, model, f, run.day, {}))}，低於 ${points(rule.floors![f])}%`);
    return `訓練完成，但停在「${label(run.stoppedAt!)}」：${[...short, ...low].join('；')}`;
  }
  if (run.outcome === 'superseded') return `${NOTE_WAITS}；還沒有人看，就被第 ${t.runs.find(r => r.day > run.day)!.day} 天的執行取代`;
  return run.outcome === 'waiting' || t.promotions.some(y => y.day > run.day && dataOfModel(x, t, y.to) === run.versions[dataOf(p).id]) ? NOTE_WAITS : '';
}
/** The days on which something happened, in order; `idle`: the days that a trigger looked and there was nothing new to learn from. */
export function happenings(x: RetrainingExplorer, plan: Partial<RetrainPlan>, t: PipelineTimeline): { days: Happening[]; idle: number } {
  const own = { ...x, pipeline: { ...x.pipeline, ...plan } }, p = own.pipeline, data = dataOf(p), days: Happening[] = [], metric = p.promotion!.metric;
  const first = t.days[0];
  days.push({ day: 0, notes: [`正式環境是 ${dataOfModel(x, t, first.live!)} 訓練出來的模型，${metricLabel(p, metric)} ${percent(first.metrics[metric])}`] });
  for (const d of t.days) {
    const notes: string[] = [], run = d.run === undefined ? undefined : t.runs[d.run], live = t.promotions.filter(y => y.day === d.day);
    for (const e of p.events) if (e.day === d.day) {
      if (e.kind === 'version') notes.push(`新資料 ${e.version}${e.rows ? `，${count(e.rows)} 筆` : ''}`);
      else if (e.kind === 'drift') notes.push(`環境變了：這天以前的${data.label}訓練出來的模型，${metricLabel(p, e.metric)}少 ${points(e.drop)} 個百分點`);
    }
    const byHand = p.promotion!.mode === 'approval', lives = live.map(y => `${byHand ? '有人核准，' : ''}${dataOfModel(x, t, y.to)} 的模型上線：${metricLabel(p, metric)}從 ${percent(y.before!)} 變成 ${percent(y.after!)}`);
    // Somebody's decision comes before the day's triggers, a model that goes live by itself after them.
    if (byHand) notes.push(...lives);
    if (run) { const note = runNote(own, t, run); notes.push(`觸發再訓練（${p.triggers!.filter(y => d.triggered.includes(y.kind)).map(y => triggerText(x, y)).join('、')}），用 ${run.versions[data.id]}`, ...note ? [note] : []); }
    if (!byHand) notes.push(...lives);
    if (notes.length) days.push({ day: d.day, notes });
  }
  return { days, idle: t.days.filter(d => d.triggered.length && d.run === undefined).length };
}

// ---- the questions and the plan ---------------------------------------------------------------------------------------
function value(q: RetrainQuery, c: DevopsLessonContent) {
  if (!(RETRAIN_QUERY_METRICS as readonly string[]).includes(q.metric)) throw new Error(`unknown retraining metric ${q.metric}`);
  const x = retrainingById(c, q.retraining), bad = q.triggers.flatMap(t => triggerIssues(x.pipeline, t).map(i => i.en)), rule = x.pipeline.promotion!;
  if (bad.length || !q.triggers.length) throw new Error(bad.join('; ') || 'needs a trigger');
  const o = outcomeOf(x, simulateRetraining(x, { triggers: q.triggers, promotion: { ...rule, mode: q.mode ?? rule.mode } }));
  if (q.metric === 'live-at-end') return { type: 'text' as const, value: o.live, shown: o.live, aliases: [] };
  return { type: 'number' as const, value: q.metric === 'retrains' ? o.retrains : o.below, decimals: 0, unit: q.metric === 'retrains' ? '次' : '天' };
}

export const limitTexts = (x: RetrainingExplorer, l: RetrainLimits): string[] => [`最多再訓練 ${l.maxRetrains} 次`, `${metricLabel(x.pipeline, x.threshold.metric)}低於 ${points(x.threshold.min)}% 最多 ${l.maxDaysBelow} 天`,
  ...l.endAtLeast === undefined ? [] : [`最後一天的${metricLabel(x.pipeline, x.threshold.metric)}至少 ${points(l.endAtLeast)}%`], ...l.never ? [`${l.never.version} 訓練出來的模型不能上線（${l.never.because}）`] : []];
/** `looked`: a trigger that reads the threshold's metric has started a run in this term, or would have. */
export interface TermTrial { label: string; outcome: Outcome; broken: string[]; looked: boolean }
/** Every term with a plan: what came of it, and the limits it breaks. */
export const tryPlan = (task: RetrainTask, c: DevopsLessonContent, plan: RetrainPlan): TermTrial[] => task.terms.map(({ label, retraining, limits: l }) => {
  const x = retrainingById(c, retraining), t = simulateRetraining(x, plan), o = outcomeOf(x, t), name = metricLabel(x.pipeline, x.threshold.metric), end = o.end[x.threshold.metric];
  const never = l.never && t.days.find(d => dataOfModel(x, t, d.live!) === l.never!.version);
  return { label, outcome: o, looked: t.days.some(d => d.triggered.includes('metric-below')), broken: [
    ...o.retrains > l.maxRetrains ? [`再訓練 ${o.retrains} 次，最多 ${l.maxRetrains} 次`] : [],
    ...o.below > l.maxDaysBelow ? [`${name}低於 ${points(x.threshold.min)}% 有 ${o.below} 天，最多 ${l.maxDaysBelow} 天`] : [],
    ...l.endAtLeast !== undefined && end < l.endAtLeast ? [`最後一天的${name}是 ${percent(end)}，至少要 ${points(l.endAtLeast)}%`] : [],
    ...never ? [`${l.never!.version} 訓練出來的模型在第 ${never.day} 天已經上線：${l.never!.because}`] : []] };
});
const violations = (task: RetrainTask, c: DevopsLessonContent, plan: RetrainPlan) => [...task.approval && plan.promotion.mode === 'auto' ? [`這個服務要先由人核准：${task.approval}`] : [], ...tryPlan(task, c, plan).flatMap(t => t.broken.map(b => `${t.label}：${b}。`))];
const first = (task: RetrainTask, c: DevopsLessonContent) => retrainingById(c, task.terms[0].retraining);
export function readPlan(task: RetrainTask, c: DevopsLessonContent, answer: Record<string, string>): { plan?: RetrainPlan; messages: string[] } {
  const x = first(task, c), { triggers, messages } = readTriggers(x, answer), { rule, messages: more } = readPromotion(judged(x.pipeline), answer);
  return triggers && rule ? { plan: { triggers, promotion: rule }, messages: [] } : { messages: [...messages, ...more] };
}
export const planAnswer = (plan: RetrainPlan): Record<string, string> => ({ ...triggerAnswer(plan.triggers), ...promotionAnswer(plan.promotion) });
export const planText = (x: RetrainingExplorer, plan: RetrainPlan) => `${plan.triggers.map(t => triggerText(x, t)).join('，或')}就再訓練；${promotionText(x.pipeline, plan.promotion)}`;
/**
 * What a plan that meets every limit has still not shown. Either nothing in it looks at the results, so that it only fits these
 * terms' days; or its rule would put the model that must never be live in the place of another one, and here that did not come up.
 */
export function cautions(task: RetrainTask, c: DevopsLessonContent, plan: RetrainPlan): { what: string; why: string }[] {
  const x = first(task, c), looks = plan.triggers.find(t => t.kind === 'metric-below'), { metric, by, floors = {} } = plan.promotion;
  const chance = !looks ? '你的觸發條件沒有一種會看正式環境的分數：換一個學期，分數掉了它們也不知道。'
    : tryPlan(task, c, plan).every(t => t.looked) ? undefined : `「${triggerText(x, looks)}」${tryPlan(task, c, plan).some(t => t.looked) ? '只在一部分的學期成立過' : '在這些學期裡一次都沒有成立'}：分數掉了，它可能也不會有反應。`;
  const through = task.terms.flatMap(({ retraining, limits: { never } }) => {
    if (!never) return [];
    const p = retrainingById(c, retraining).pipeline, data = dataOf(p).id, { metrics: bad } = p.results.find(r => r.when[data] === never.version)!;
    const others = p.results.filter(r => r.when[data] !== never.version && valid(p, r.metrics)), [floor] = Object.entries(floors);
    if (!floor || !valid(p, bad) || bad[floor[0]] < floor[1] || !others.some(r => bad[metric] >= r.metrics[metric] + by)) return [];
    const trained = simulateRetraining(retrainingById(c, retraining), plan).runs.some(r => r.versions[data] === never.version);
    return [{ what: `你的下限擋不住 ${never.version} 的模型。`, why: `它的${metricLabel(p, floor[0])}是 ${percent(bad[floor[0]])}，沒有低於你的下限 ${points(floor[1])}%。這一次它沒有上線，是因為${trained ? '它剛好沒有贏過當時的冠軍' : '沒有訓練到它'}。` }];
  });
  return [...chance ? [{ what: '這組數字剛好對上這些學期的日子。', why: chance }] : [], ...through];
}
/** Whether data with these results gets past the pipeline's gates. */
const valid = (p: Pipeline, metrics: Record<string, number>) => p.stages.every(s => !s.gate || metrics[s.gate.metric] >= s.gate.min);

/**
 * Every trigger on its own that can do something different in this term: each number of days; each sum of rows that comes
 * together (any other number waits for the next of them); each value production can have, and just above it.
 */
export function singleTriggers(x: RetrainingExplorer): PipelineTrigger[] {
  const p = x.pipeline, { metric } = x.threshold, rows = p.events.flatMap(e => e.kind === 'version' && e.rows ? [e.rows] : []), drops = p.events.flatMap(e => e.kind === 'drift' && e.metric === metric ? [e.drop] : []);
  const sums = rows.flatMap((_, i) => rows.slice(i).map((_, j) => rows.slice(i, i + j + 1).reduce((a, b) => a + b))), lost = drops.reduce<number[]>((all, d) => [...all, ...all.map(a => a + d)], [0]);
  const values = p.results.flatMap(r => lost.flatMap(d => [r.metrics[metric] - d + 1])).filter(v => v > 0 && v <= 1000);
  return [...Array.from({ length: p.days }, (_, i) => ({ kind: 'schedule' as const, everyDays: i + 1 })), ...[...new Set(sums)].map(r => ({ kind: 'new-rows' as const, rows: r })), ...[...new Set(values)].map(min => ({ kind: 'metric-below' as const, metric, min }))];
}

function planProblems(task: RetrainTask, c: DevopsLessonContent): string[] {
  if (task.terms.length < 2 || new Set(task.terms.map(t => t.label.trim())).size !== task.terms.length) return ['a retrain-plan has two or more terms with distinct labels: one term alone is met by a trigger that happens to fit its days'];
  const problems: string[] = [], xs = task.terms.map(t => retrainingById(c, t.retraining)), same = (x: RetrainingExplorer) => JSON.stringify([x.threshold, x.pipeline.metrics.map(m => m.id)]);
  if (xs.some(x => same(x) !== same(xs[0]))) problems.push('the terms of a retrain-plan have the same metrics and the same threshold');
  task.terms.forEach(({ label, limits: l }, i) => {
    for (const n of [l.maxRetrains, l.maxDaysBelow, l.endAtLeast ?? 0]) if (!Number.isInteger(n) || n < 0) problems.push(`${label}: a limit is a whole number ≥ 0`);
    if (l.never && (!l.never.because.trim() || !dataOf(xs[i].pipeline).versions.includes(l.never.version))) problems.push(`${label}: never names a version of the data, and why`);
  });
  const { triggers, promotion } = task.reference, p = judged(xs[0].pipeline);
  if (p.metrics.length !== 2) problems.push('a retrain-plan has two metrics besides those of the gates');
  problems.push(...triggers.flatMap(t => triggerIssues(p, t).map(i => i.en)), ...promotionIssues(p, promotion).map(i => i.en));
  if (problems.length) return problems;
  const read = readPlan(task, c, planAnswer(task.reference)), broken = read.plan ? violations(task, c, read.plan) : read.messages;
  if (broken.length) return [`the reference plan fails: ${broken.join(' ')}`];
  // The terms are not all alike, so a trigger is tried on all of them; with the rule as it is, and with the one that stops the least.
  const alone = xs.flatMap(singleTriggers).filter((t, i, all) => all.findIndex(o => JSON.stringify(o) === JSON.stringify(t)) === i);
  const easy = alone.find(t => [promotion, { ...promotion, by: 0 }].some(rule => !violations(task, c, { triggers: [t], promotion: rule }).length));
  return easy ? [`one trigger does it alone: ${triggerText(xs[0], easy)}`] : [];
}
function explorerProblems(x: RetrainingExplorer): string[] {
  const p = x.pipeline, problems = pipelineProblems(p);
  if (!p.triggers?.length || new Set(p.triggers.map(t => t.kind)).size !== p.triggers.length) problems.push('needs one to three triggers, of different kinds');
  else if (p.triggers.some(t => t.kind === 'metric-below' && t.metric !== x.threshold.metric)) problems.push("a trigger watches the threshold's metric");
  if (!p.promotion || !p.stages.some(s => s.kind === 'approve')) problems.push('needs a promotion rule and an approve stage: the learner chooses who decides');
  if (p.sources.filter(s => s.kind === 'data').length !== 1 || p.sources.length !== 1) problems.push('has one input, the data: the days tell the models by its versions');
  if (!judged(p).metrics.some(m => m.id === x.threshold.metric) || !Number.isInteger(x.threshold.min) || x.threshold.min < 1 || x.threshold.min > 1000) problems.push('the threshold is 1…1000 (‰) of a metric that no gate judges');
  if (!p.events.some(e => e.kind === 'version')) problems.push('needs new data on some day');
  return problems.map(y => `retraining ${x.id}: ${y}`);
}

export const retrainChecks = { retrain: {
  value, keys: [...TRIGGER_KEYS, ...Object.keys(PROMOTION_FIELDS)], answer: task => planAnswer(task.reference), planProblems, explorerProblems,
  check: (task, c, answer) => { const { plan, messages } = readPlan(task, c, answer), all = plan ? violations(task, c, plan) : messages; return { ok: !all.length, messages: all }; },
} } satisfies StageChecks;
