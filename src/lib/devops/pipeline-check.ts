import { affectedModels, judgePromotion, modelInputs, pipelineProblems, productionOf, promotionIssues, registryOf, type Pipeline, type PipelineModel, type PipelineRegistry, type PromotionRule, type Verdict, type Versions } from './pipeline';
import type { StageChecks } from './check';
import { PIPELINE_QUERY_METRICS, PIPELINE_VIEWS, type DevopsLessonContent, type PipelineExplorer, type PipelineQuery, type PromotionCase, type PromotionTask, type QuotedResult } from './types';

/*
 * OPS09, D7 (docs/curriculum/OPS5_ENGINES.md §5): the questions about a pipeline's runs and models, and the promotion-rule
 * task: the learner says when a model takes the place of the one in production, and the checker tries every challenger of the
 * task with that rule. Only a lesson with a pipeline downloads this file (check.ts takes it as an argument, StageChecks).
 */
export const MAX_RUNS = 12;
const found = <T,>(x: T | undefined, what: string): T => { if (x === undefined) throw new Error(`no ${what}`); return x; };
export const pipelineById = (c: DevopsLessonContent, id: string) => found(c.pipelines?.find(x => x.id === id), `pipeline ${id}`);
export const modelById = (r: Pick<PipelineRegistry, 'models'>, id: string): PipelineModel => found(r.models.find(m => m.id === id), `model ${id}`);
/** The inputs and versions of a change that the pipeline does not have. */
const unknown = (p: Pipeline, change: Versions) => Object.entries(change).flatMap(([i, v]) => { const s = p.sources.find(x => x.id === i); return !s ? [`there is no input ${i}`] : s.versions.includes(v) ? [] : [`${i} has no version ${v}`]; });
/** The explorer's runs, the first `after` of them, and then one more. */
export function runsOf(x: PipelineExplorer, after = x.runs.length, change?: Versions): PipelineRegistry {
  const bad = change ? unknown(x.pipeline, change) : [];
  if (bad.length) throw new Error(bad.join('; '));
  if (!Number.isInteger(after) || after < 0 || after > x.runs.length || (!after && !change)) throw new Error(`after is 1…${x.runs.length} runs (0 with a change)`);
  return registryOf(x.pipeline, [...x.runs.slice(0, after).map(r => r.change), ...change ? [change] : []]);
}
const sameQuestions = (r: PipelineRegistry, [a, b]: [QuotedResult, QuotedResult]) => {
  const has = (q: QuotedResult) => r.evaluations.some(e => e.model === q.model && Object.entries(e.on).every(([i, v]) => q.on[i] === v));
  return has(a) && has(b) && Object.entries(a.on).every(([i, v]) => b.on[i] === v);
};

function value(q: PipelineQuery, c: DevopsLessonContent) {
  if (!(PIPELINE_QUERY_METRICS as readonly string[]).includes(q.metric)) throw new Error(`unknown pipeline metric ${q.metric}`);
  const x = pipelineById(c, q.pipeline), r = runsOf(x, q.after, q.change), last = r.runs.at(-1)!;
  const num = (value: number, unit: string) => ({ type: 'number' as const, value, decimals: 0, unit });
  // The questions are no part of a model: it does not come from them.
  const source = () => found(modelInputs(x.pipeline).find(i => i === q.source), `input ${q.source} that a model is made from`);
  switch (q.metric) {
    case 'stages-run': return num(last.stages.filter(s => s.state === 'ran').length, '個');
    case 'minutes': return num(last.minutes, '分鐘');
    case 'stopped-at': {
      const at = x.pipeline.stages.find(s => s.id === last.stoppedAt), all = x.pipeline.stages.some(s => s.kind === 'deploy') ? '部署完成' : '全部完成';
      return { type: 'text' as const, value: at?.id ?? 'done', shown: at?.label ?? all, aliases: at ? [at.id, at.label] : [all, '完成'] };
    }
    case 'model-version': { const v = modelById(r, q.model ?? '').versions[source()]; return { type: 'text' as const, value: v, shown: v, aliases: [] }; }
    case 'affected': {
      const from = source(), bad = unknown(x.pipeline, { [from]: q.version ?? '' });
      if (bad.length) throw new Error(bad.join('; '));
      return num(affectedModels(r.models, from, q.version!).length, '個');
    }
    case 'same-questions': {
      const fair = (q.pairs ?? []).flatMap((pair, i) => { pair.forEach(y => modelById(r, y.model)); return sameQuestions(r, pair) ? [i + 1] : []; });
      if (fair.length !== 1) throw new Error(`exactly one pair must have been evaluated on the same questions, not ${fair.length}`);
      return num(fair[0], '');
    }
  }
}

/** A share of a thousand as a percentage, and a difference of two as percentage points: 886 is 88.6%, 26 is 2.6. */
export const percent = (x: number) => `${(x / 10).toFixed(1)}%`;
const points = (x: number) => String(x / 10);
export const metricLabel = (p: Pipeline, id: string) => found(p.metrics.find(m => m.id === id), `metric ${id}`).label;
const otherMetric = (p: Pipeline, id: string) => p.metrics.find(m => m.id !== id)!.id;

/** The fields of a rule, by the names its messages use. */
export const PROMOTION_FIELDS = { metric: '主要指標', by: '至少多幾個百分點', floor: '另一個指標的下限', mode: '通過之後' } as const;
export type PromotionFieldKey = keyof typeof PROMOTION_FIELDS;
export const MODE_TEXT: Record<PromotionRule['mode'], string> = { approval: '由人核准', auto: '自動上線' };
export const promotionText = (p: Pipeline, r: PromotionRule) => [`${metricLabel(p, r.metric)}至少多 ${points(r.by)} 個百分點`, ...Object.entries(r.floors ?? {}).map(([m, min]) => `${metricLabel(p, m)}至少 ${points(min)}%`)].join('、') + `，通過後${MODE_TEXT[r.mode]}`;
export const promotionAnswer = (r: PromotionRule): Record<PromotionFieldKey, string> => ({ metric: r.metric, by: points(r.by), floor: points(Object.values(r.floors ?? {})[0] ?? 0), mode: r.mode });

/** A typed percentage with at most one decimal (full-width digits, a unit after it), in ‰; undefined when empty, NaN when it is something else. */
export const thousandths = (text = '') => { const t = text.normalize('NFKC').replace(/\s/g, '').replace(/(個?百分點|%)$/, ''); return !t ? undefined : /^\d{1,3}(\.\d)?$/.test(t) && Number(t) <= 100 ? Math.round(Number(t) * 10) : NaN; };
/** The learner's rule (of a pipeline with two metrics: the one it compares and the one with the least), or the reasons it cannot be tried. */
export function readPromotion(p: Pipeline, answer: Record<string, string>): { rule?: PromotionRule; messages: string[] } {
  const messages: string[] = [], metric = p.metrics.find(m => m.id === answer.metric)?.id;
  if (!metric) messages.push(`還沒有選擇「${PROMOTION_FIELDS.metric}」。`);
  const field = (k: 'by' | 'floor') => {
    const n = thousandths(answer[k]);
    if (n === undefined) messages.push(`還沒有填「${PROMOTION_FIELDS[k]}」。`); else if (Number.isNaN(n)) messages.push(`「${PROMOTION_FIELDS[k]}」要填 0 到 100 的數字，最多一位小數。`);
    return n ?? NaN;
  };
  const by = field('by'), floor = field('floor'), mode = answer.mode as PromotionRule['mode'];
  if (!(mode in MODE_TEXT)) messages.push(`還沒有選擇「${PROMOTION_FIELDS.mode}」。`);
  return messages.length ? { messages } : { rule: { metric: metric!, by, floors: { [otherMetric(p, metric!)]: floor }, mode }, messages };
}

export interface PromotionTrial extends PromotionCase { verdict: Verdict; ok: boolean; message?: string }
/** Every challenger of the task under a rule: what it says, and, where that is not what the task asks for, why not. */
export function tryPromotion(task: PromotionTask, c: DevopsLessonContent, rule: PromotionRule): PromotionTrial[] {
  const x = pipelineById(c, task.pipeline), p = x.pipeline, r = runsOf(x), champion = modelById(r, task.champion), of = (m: PipelineModel, metric: string) => productionOf(p, m, metric, 0, task.on);
  return task.cases.map(one => {
    const m = modelById(r, one.model), verdict = judgePromotion(p, rule, m, champion, task.on, r.evaluations), ok = verdict.pass === one.promote;
    if (ok || 'missing' in verdict) return { ...one, verdict, ok };
    if (verdict.pass) return { ...one, verdict, ok, message: `${m.id} 會晉升，但應該擋下：${one.because}。${p.metrics.map(y => `${y.label} ${percent(of(m, y.id))}（現在 ${percent(of(champion, y.id))}）`).join('，')}。` };
    const more = verdict.challenger - verdict.champion!, short = more < rule.by ? [`${metricLabel(p, rule.metric)}${more < 0 ? `少 ${points(-more)}` : `多 ${points(more)}`} 個百分點，你要求至少 ${more < 0 ? '多 ' : ''}${points(rule.by)} 個`] : [];
    return { ...one, verdict, ok, message: `${m.id} 不會晉升，但應該通過：${[...short, ...verdict.floors.map(f => `${metricLabel(p, f)} ${percent(of(m, f))}，低於你的下限 ${points(rule.floors![f])}%`)].join('；')}。` };
  });
}
const violations = (task: PromotionTask, c: DevopsLessonContent, rule: PromotionRule) => [...task.approval && rule.mode === 'auto' ? [`這個服務要先由人核准：${task.approval}`] : [], ...tryPromotion(task, c, rule).flatMap(t => t.message ?? [])];

function planProblems(task: PromotionTask, c: DevopsLessonContent): string[] {
  const x = pipelineById(c, task.pipeline), p = x.pipeline, r = runsOf(x), problems = unknown(p, task.on);
  if (p.metrics.length !== 2) problems.push('a promotion-rule compares two metrics');
  if (!task.cases.some(y => y.promote) || task.cases.every(y => y.promote)) problems.push('a promotion-rule needs one to promote and one to stop');
  for (const y of task.cases) if (!y.because?.trim()) problems.push(`${y.model} needs a reason`);
  const other = [...task.cases.map(y => y.model), task.champion].map(m => modelById(r, m)).filter(m => !sameQuestions(r, [{ model: m.id, on: task.on }, { model: m.id, on: task.on }]));
  if (other.length) problems.push(`${other.map(m => m.id).join(', ')} ${other.length > 1 ? 'have' : 'has'} no evaluation on ${Object.values(task.on).join(', ')}`);
  // Who approves is the team's, not a stage of every pipeline: the mode is not asked of the pipeline.
  problems.push(...promotionIssues(p, { ...task.reference, mode: 'auto' }).map(i => i.en));
  if (problems.length) return problems;
  const read = readPromotion(p, promotionAnswer(task.reference)), broken = read.rule ? violations(task, c, read.rule) : read.messages;
  return broken.length ? [`the reference rule fails: ${broken.join(' ')}`] : [];
}
function explorerProblems(x: PipelineExplorer, c: DevopsLessonContent): string[] {
  const problems = pipelineProblems(x.pipeline), views = x.views ?? PIPELINE_VIEWS;
  if (c.pipelines!.length > 3 && x === c.pipelines![0]) problems.push('a lesson has at most 3 pipelines');
  if (!x.runs.length || x.runs.length > MAX_RUNS) problems.push(`needs 1…${MAX_RUNS} runs`);
  if (new Set(x.runs.map(r => r.label.trim())).size !== x.runs.length || x.runs.some(r => !r.label.trim())) problems.push('the runs have distinct labels');
  for (const r of x.runs) problems.push(...unknown(x.pipeline, r.change).map(i => `${r.label}: ${i}`));
  if (!views.length || new Set(views).size !== views.length || views.some(v => !PIPELINE_VIEWS.includes(v))) problems.push(`views are some of ${PIPELINE_VIEWS.join(', ')}`);
  if (x.product !== undefined) {
    if (!x.product.trim() || x.product.length > 6) problems.push('product is a name of 1…6 characters');
    if (views.length !== 1 || views[0] !== 'runs' || x.pipeline.promotion) problems.push("product is for views: ['runs'] only, of a pipeline with no promotion: the rest speaks of models");
  }
  if (views.includes('compare') && !x.champion) problems.push('the compare view needs a champion, the model in production');
  if (!problems.length && x.champion && !runsOf(x).models.some(m => m.id === x.champion)) problems.push(`no model ${x.champion}`);
  return problems.map(p => `pipeline ${x.id}: ${p}`);
}

export const pipelineChecks = { pipeline: {
  value, keys: Object.keys(PROMOTION_FIELDS), answer: task => promotionAnswer(task.reference), planProblems, explorerProblems,
  check: (task, c, answer) => { const { rule, messages } = readPromotion(pipelineById(c, task.pipeline).pipeline, answer), all = rule ? violations(task, c, rule) : messages; return { ok: !all.length, messages: all }; },
} } satisfies StageChecks;
