/*
 * OPS-ENGINES devops-explorer stage D7 (docs/curriculum/OPS5_ENGINES.md §5): a machine-learning pipeline, its cache, its gates,
 * and when a model is trained again and goes out. An invented teaching model on authored data (示意資料), no product's engine:
 *
 * One run, with one version of each input (data, code, configuration, prompt):
 * - A stage depends on the inputs it uses and on those of every stage before it. With a combination that it has finished before
 *   it is taken from the cache (0 minutes); so a stage runs again exactly when something it depends on is new to it.
 * - A gate judges after its stage has run, by the results of the inputs. What it stops is not cached and is tried again next time.
 *   Stages after a failed one are skipped, those after one that waits for an approval wait, the others go on.
 * - The minutes are the sum of the stages that ran; the finish is the longest way through them (any number at the same time).
 * - A model is what it was made from. An input that only the evaluation uses (the questions) is no part of it: with new questions
 *   `register` adds an evaluation to the model that is there, and otherwise it gives a new model its name. `deploy` changes the
 *   world and an approval is for this one going live, so neither is ever taken from the cache: a model that was approved once is
 *   compared and asked about again. But for the model in production already there is nothing to approve or deploy.
 * - The promotion rule compares the model with the one in production at the `approve` stage, or at `deploy` when there is none:
 *   nobody is asked about a model that does not win. The stage that refuses has not run (0 minutes).
 * - Two models are compared on the same questions, those of the run. When the one in production has not had them, it is evaluated
 *   again before the comparison (`again`), and the run takes that much longer. Without that evaluation the rule does not answer.
 *
 * The days (simulatePipeline). Day 0: the first run, with the first versions, its approval given. Each day from 1 on:
 *  1. The day's events: an input gets a new version, the world changes, or a person decides on the run that waits (an approved
 *     model is in production that same day).
 *  2. Production is measured: the live model's result (on the questions of the last comparison), minus the drop of every change (`drift`) in an input of which its version
 *     is from before that change. A version that came on the day of the change or later has learned from it.
 *  3. The triggers look. Any number of them starts one run, with the newest versions; none when no input has changed since the
 *     last run, which would only make the same again. A model deployed by it is in production from the next day on.
 *     A run still waiting for its approval is replaced by a newer one.
 */

export const SOURCE_KINDS = ['data', 'code', 'config', 'prompt'] as const;
export const PIPELINE_STAGE_KINDS = ['task', 'validate', 'train', 'evaluate', 'register', 'approve', 'deploy'] as const;
export type PipelineStageKind = typeof PIPELINE_STAGE_KINDS[number];
/** One version of each input, by the input's id. */
export type Versions = Record<string, string>;

export interface PipelineSource { id: string; label: string; kind: typeof SOURCE_KINDS[number]; versions: string[] }
export interface PipelineStage {
  id: string; label: string; kind: PipelineStageKind; minutes: number;
  /** Stages listed before this one, and the inputs it uses itself. */
  needs: string[]; uses: string[];
  /** In ‰: at least `min` of a metric. */
  gate?: { metric: string; min: number };
}
export type PipelineTrigger = { kind: 'schedule'; everyDays: number } | { kind: 'new-rows'; rows: number } | { kind: 'metric-below'; metric: string; min: number };
export interface PromotionRule {
  /** The new model has at least `by` ‰ more than the one in production, both as of that day. */
  metric: string; by: number;
  /** The least the new model has of other metrics. */
  floors?: Record<string, number>;
  mode: 'auto' | 'approval';
}
export type PipelineEvent = { day: number } & (
  | { kind: 'version'; source: string; version: string; rows?: number }
  | { kind: 'drift'; source: string; metric: string; drop: number }
  | { kind: 'approve' | 'reject' });
export interface Pipeline {
  sources: PipelineSource[]; stages: PipelineStage[]; metrics: { id: string; label: string }[];
  /** What the evaluation says (‰) for every combination of the inputs it depends on. */
  results: { when: Versions; metrics: Record<string, number> }[];
  events: PipelineEvent[]; triggers?: PipelineTrigger[]; promotion?: PromotionRule; days: number;
}

export interface StageRun {
  id: string; state: 'ran' | 'cached' | 'failed' | 'skipped' | 'waiting';
  minutes: number; start: number; finish: number;
  /** The inputs it depends on that are not the last run's. */
  changed: string[];
  gate?: { metric: string; value: number; min: number };
}
export interface PipelineRun {
  versions: Versions; stages: StageRun[]; minutes: number; finish: number;
  outcome: 'done' | 'failed' | 'waiting' | 'superseded';
  stoppedAt?: string;
  /** The model in production, evaluated on this run's questions for the comparison: minutes of the run that belong to no stage of it. */
  again?: Evaluation & { minutes: number };
  verdict?: Verdict;
}
/** `floors`: the metrics of which the new model has too little. `missing`: they cannot be compared, for these models have no evaluation on those questions. */
export type Verdict = { pass: boolean; challenger: number; champion?: number; floors: string[] } | { pass: false; missing: string[] };
/** A registered model, the versions it was made from and, among them, the questions it was registered with. */
export interface PipelineModel { id: string; day: number; versions: Versions }
/** This model was evaluated on these questions (the inputs that only the evaluation uses). */
export interface Evaluation { model: string; on: Versions }
export interface PipelineRegistry { runs: PipelineRun[]; models: PipelineModel[]; evaluations: Evaluation[] }
export interface PipelineDay { day: number; versions: Versions; live?: string; metrics: Record<string, number>; triggered: PipelineTrigger['kind'][]; run?: number }
export interface PipelineTimeline {
  days: PipelineDay[]; runs: (PipelineRun & { day: number })[]; models: PipelineModel[];
  promotions: { day: number; from: string; to: string; before?: number; after?: number }[];
  /** `retrains`: the runs after the first in which something was trained. */
  totals: { runs: number; retrains: number; minutes: number; promotions: number };
}

export const MAX_COMBINATIONS = 48;
export const MAX_PIPELINE_DAYS = 120;

const byId = <T extends { id: string }>(xs: readonly T[], id: string): T => {
  const x = xs.find(i => i.id === id);
  if (!x) throw new Error(`unknown id ${id}`);
  return x;
};
const ofKind = (p: Pipeline, kind: PipelineStageKind) => p.stages.find(s => s.kind === kind);
/** The stages before this one, near or far. */
const before = (p: Pipeline, id: string): Set<string> => {
  const found = new Set<string>(), visit = (s: string) => byId(p.stages, s).needs.forEach(n => { if (!found.has(n)) { found.add(n); visit(n); } });
  visit(id);
  return found;
};
/** The inputs a stage depends on, in the order of the sources. */
export function inputsOf(p: Pipeline, stage: string): string[] {
  const used = new Set([stage, ...before(p, stage)].flatMap(s => byId(p.stages, s).uses));
  return p.sources.filter(s => used.has(s.id)).map(s => s.id);
}
/** The inputs that decide a result: those of the evaluation, or of the gates when nothing is evaluated. */
export function resultInputs(p: Pipeline): string[] {
  const evaluate = ofKind(p, 'evaluate');
  if (evaluate) return inputsOf(p, evaluate.id);
  const used = new Set(p.stages.filter(s => s.gate).flatMap(s => inputsOf(p, s.id)));
  return p.sources.filter(s => used.has(s.id)).map(s => s.id);
}
/** The inputs that only the evaluation uses: the questions. */
export const questionInputs = (p: Pipeline): string[] => {
  const evaluate = ofKind(p, 'evaluate');
  return evaluate ? inputsOf(p, evaluate.id).filter(i => p.stages.every(s => s === evaluate || !s.uses.includes(i))) : [];
};
/** The inputs that make a model what it is. */
export const modelInputs = (p: Pipeline): string[] => {
  const register = ofKind(p, 'register'), questions = questionInputs(p);
  return register ? inputsOf(p, register.id).filter(i => !questions.includes(i)) : [];
};
export const firstVersions = (p: Pipeline): Versions => Object.fromEntries(p.sources.map(s => [s.id, s.versions[0]]));
const nameOf = (ids: readonly string[], v: Versions) => ids.map(i => `${i} ${v[i]}`).join(', ');
const resultOf = (p: Pipeline, v: Versions, metric: string): number => {
  const ids = resultInputs(p), row = p.results.find(r => ids.every(i => r.when[i] === v[i]));
  if (!row) throw new Error(`no result for ${nameOf(ids, v)}`);
  return row.metrics[metric];
};
const pick = (v: Versions, ids: readonly string[]): Versions => Object.fromEntries(ids.map(i => [i, v[i]]));

/** What is left by the runs so far. */
interface Memory { done: Set<string>; models: PipelineModel[]; evaluations: Evaluation[]; live?: PipelineModel; /** The questions of the last comparison with it. */ on?: Versions; last?: Versions }
const nothing = (): Memory => ({ done: new Set(), models: [], evaluations: [] });
const key = (p: Pipeline, stage: string, v: Versions) => `${stage} | ${nameOf(inputsOf(p, stage), v)}`;

const evaluated = (evaluations: readonly Evaluation[], model: string, on: Versions) => evaluations.some(e => e.model === model && Object.entries(on).every(([i, v]) => e.on[i] === v));
/** Evaluates a registered model on these questions, unless that has been done: the minutes it takes, and the evaluations there are then. */
export function evaluateModel(p: Pipeline, { evaluations }: Pick<PipelineRegistry, 'evaluations'>, model: string, on: Versions): { minutes: number; evaluations: Evaluation[] } {
  return evaluated(evaluations, model, on) ? { minutes: 0, evaluations } : { minutes: ofKind(p, 'evaluate')?.minutes ?? 0, evaluations: [...evaluations, { model, on }] };
}
/** The rule's answer about a model and the one in production, if there is one, on these questions. */
export function judgePromotion(p: Pipeline, rule: PromotionRule, challenger: PipelineModel, champion: PipelineModel | undefined, on: Versions, evaluations: readonly Evaluation[], day = 0): Verdict {
  const missing = [challenger, ...champion ? [champion] : []].filter(m => !evaluated(evaluations, m.id, on)).map(m => m.id);
  if (missing.length) return { pass: false, missing };
  const now = productionOf(p, challenger, rule.metric, day, on), was = champion && productionOf(p, champion, rule.metric, day, on);
  const floors = Object.entries(rule.floors ?? {}).filter(([m, min]) => productionOf(p, challenger, m, day, on) < min).map(([m]) => m);
  return { pass: !floors.length && (was === undefined || now >= was + rule.by), challenger: now, ...was === undefined ? {} : { champion: was }, floors };
}

/** One run; `memory` takes what it leaves. `decision`: what a person said about the approval it comes to. */
function execute(p: Pipeline, versions: Versions, memory: Memory, day: number, decision?: 'approve' | 'reject'): PipelineRun {
  const rule = p.promotion, judged = (ofKind(p, 'approve') ?? ofKind(p, 'deploy'))?.id, runs = new Map<string, StageRun>(), on = pick(versions, questionInputs(p));
  let model: PipelineModel | undefined, verdict: PipelineRun['verdict'], again: PipelineRun['again'];
  for (const s of p.stages) {
    const needs = s.needs.map(n => runs.get(n)!), start = Math.max(0, ...needs.map(n => n.finish)), id = key(p, s.id, versions);
    const r: StageRun = { id: s.id, state: 'ran', minutes: 0, start, finish: start, changed: memory.last ? inputsOf(p, s.id).filter(i => memory.last![i] !== versions[i]) : [] };
    runs.set(s.id, r);
    if (needs.some(n => n.state === 'failed' || n.state === 'skipped')) { r.state = 'skipped'; continue; }
    if (needs.some(n => n.state === 'waiting')) { r.state = 'waiting'; continue; }
    const live = !!model && memory.live?.id === model.id;
    if (live) memory.on = on;
    if (s.kind === 'deploy' || s.kind === 'approve' ? live : memory.done.has(id)) r.state = 'cached';
    else {
      if (rule && s.id === judged && model && !decision) {
        if (memory.live) {
          const { minutes, evaluations } = evaluateModel(p, memory, memory.live.id, on);
          if (evaluations !== memory.evaluations) { again = { model: memory.live.id, on, minutes }; memory.evaluations = evaluations; r.start = r.finish = start + minutes; }
          memory.on = on;
        }
        verdict = judgePromotion(p, rule, model, memory.live, on, memory.evaluations, day);
        if (!verdict.pass) { r.state = 'failed'; continue; }
      }
      if (s.kind === 'approve' && rule?.mode !== 'auto' && decision !== 'approve') { r.state = decision ? 'failed' : 'waiting'; continue; }
      r.minutes = s.minutes; r.finish = r.start + s.minutes;
      if (s.gate) {
        r.gate = { ...s.gate, value: resultOf(p, versions, s.gate.metric) };
        if (r.gate.value < r.gate.min) { r.state = 'failed'; continue; }
      }
      memory.done.add(id);
      if (s.kind === 'deploy') { memory.live = model; memory.on = on; }
    }
    if (s.kind === 'register') {
      model = memory.models.find(m => modelInputs(p).every(i => m.versions[i] === versions[i]));
      if (!model) memory.models.push(model = { id: `m${memory.models.length + 1}`, day, versions: pick(versions, inputsOf(p, s.id)) });
      memory.evaluations = evaluateModel(p, memory, model.id, on).evaluations;
    }
  }
  memory.last = versions;
  return { versions, ...summary([...runs.values()], again), ...again ? { again } : {}, ...verdict ? { verdict } : {} };
}
function summary(stages: StageRun[], again?: PipelineRun['again']): Omit<PipelineRun, 'versions' | 'verdict' | 'again'> {
  const stopped = stages.find(s => s.state === 'waiting') ?? stages.find(s => s.state === 'failed');
  return { stages, minutes: stages.reduce((a, s) => a + s.minutes, again?.minutes ?? 0), finish: Math.max(0, ...stages.map(s => s.finish)),
    outcome: !stopped ? 'done' : stopped.state === 'waiting' ? 'waiting' : 'failed', ...stopped ? { stoppedAt: stopped.id } : {} };
}

/** Runs one after another, outside any calendar: each names the inputs that change from the run before (the first: from the first versions). */
export const runPipelines = (p: Pipeline, changes: readonly Versions[]): PipelineRun[] => registryOf(p, changes).runs;
/** The same runs, with the models that they registered and what those were evaluated on. */
export function registryOf(p: Pipeline, changes: readonly Versions[]): PipelineRegistry {
  const memory = nothing();
  let versions = firstVersions(p);
  const runs = changes.map(c => execute(p, versions = { ...versions, ...c }, memory, 0));
  return { runs, models: memory.models, evaluations: memory.evaluations };
}

/** The day each version of an input came (the first ones: day 0). */
const arrival = (p: Pipeline, source: string, version: string) => p.events.find(e => e.kind === 'version' && e.source === source && e.version === version)?.day ?? 0;
/** What a model has of a metric (‰) on a day, in production or if it were, asked these questions. */
export function productionOf(p: Pipeline, m: PipelineModel, metric: string, day: number, on: Versions): number {
  const lost = p.events.reduce((a, e) => a + (e.kind === 'drift' && e.metric === metric && e.day <= day && arrival(p, e.source, m.versions[e.source]) < e.day ? e.drop : 0), 0);
  return Math.max(0, resultOf(p, { ...m.versions, ...on }, metric) - lost);
}

/** The first run and the days after it (validate the pipeline with pipelineProblems first). */
export function simulatePipeline(p: Pipeline): PipelineTimeline {
  const memory = nothing(), runs: PipelineTimeline['runs'] = [], days: PipelineDay[] = [], promotions: PipelineTimeline['promotions'] = [];
  let versions = firstVersions(p), rows = 0;
  /** Does it, and notes the model that takes another one's place. */
  const noting = (day: number, act: () => PipelineRun): PipelineRun => {
    const from = memory.live, run = act(), to = memory.live, metric = p.promotion?.metric, on = memory.on!;
    if (from && to && to.id !== from.id) promotions.push({ day, from: from.id, to: to.id, ...metric ? { before: productionOf(p, from, metric, day, on), after: productionOf(p, to, metric, day, on) } : {} });
    return run;
  };
  const resume = (run: PipelineRun, day: number, decision: 'approve' | 'reject'): PipelineRun => {
    const rest = noting(day, () => execute(p, run.versions, memory, day, decision));
    const stages = run.stages.map((s, i) => s.state === 'waiting' ? { ...rest.stages[i], changed: s.changed, start: run.finish + rest.stages[i].start, finish: run.finish + rest.stages[i].finish } : s);
    return { ...run, stoppedAt: undefined, ...summary(stages, run.again) };
  };
  // The first model was approved before day 0: the rule judges what comes after it, also one that it would not pass itself.
  runs.push({ ...execute(p, versions, memory, 0, 'approve'), day: 0 });
  for (let day = 1; day <= p.days; day++) {
    for (const e of p.events) if (e.day === day) {
      const waiting = runs.at(-1)!;
      if (e.kind === 'version') { versions = { ...versions, [e.source]: e.version }; rows += e.rows ?? 0; }
      else if (e.kind !== 'drift' && waiting.outcome === 'waiting') runs[runs.length - 1] = { ...resume(waiting, day, e.kind), day: waiting.day };
    }
    const { live, on } = memory, metrics = live ? Object.fromEntries(p.metrics.map(m => [m.id, productionOf(p, live, m.id, day, on!)])) : {};
    const triggered = (p.triggers ?? []).filter(t => t.kind === 'schedule' ? day % t.everyDays === 0 : t.kind === 'new-rows' ? rows >= t.rows : metrics[t.metric] < t.min).map(t => t.kind);
    const row: PipelineDay = { day, versions, ...live ? { live: live.id } : {}, metrics, triggered };
    days.push(row);
    if (triggered.length && p.sources.some(s => versions[s.id] !== memory.last![s.id])) {
      if (runs.at(-1)!.outcome === 'waiting') runs.at(-1)!.outcome = 'superseded';
      row.run = runs.length; rows = 0;
      runs.push({ ...noting(day, () => execute(p, versions, memory, day)), day });
    }
  }
  const trains = new Set(p.stages.filter(s => s.kind === 'train').map(s => s.id));
  return { days, runs, models: memory.models, promotions, totals: { runs: runs.length, minutes: runs.reduce((a, r) => a + r.minutes, 0), promotions: promotions.length,
    retrains: runs.slice(1).filter(r => r.stages.some(s => trains.has(s.id) && (s.state === 'ran' || s.state === 'failed'))).length } };
}
/** The days on which production had less than `min` ‰ of a metric. */
export const daysBelow = (t: PipelineTimeline, metric: string, min: number) => t.days.filter(d => d.metrics[metric] < min).length;
/** The models made from this version of an input. */
export const affectedModels = (models: readonly PipelineModel[], source: string, version: string) => models.filter(m => m.versions[source] === version).map(m => m.id);

type Issue = { en: string; zh: string };
const whole = (x: unknown, min: number, max: number) => Number.isInteger(x) && (x as number) >= min && (x as number) <= max;
const isMetric = (p: Pipeline, id: string) => p.metrics.some(m => m.id === id);

/** Problems with a trigger or a promotion rule, in English (validation) and in Chinese (where the learner sets one). */
export function triggerIssues(p: Pipeline, t: PipelineTrigger): Issue[] {
  if (t.kind === 'schedule') return whole(t.everyDays, 1, MAX_PIPELINE_DAYS) ? [] : [{ en: `schedule: everyDays is 1…${MAX_PIPELINE_DAYS}`, zh: `每幾天訓練一次要填 1 到 ${MAX_PIPELINE_DAYS} 的整數。` }];
  if (t.kind === 'new-rows') return whole(t.rows, 1, 10_000_000) ? [] : [{ en: 'new-rows: rows is a whole number ≥ 1', zh: '累積幾筆新資料要填 1 到 10,000,000 的整數。' }];
  if (t.kind === 'metric-below') return [...isMetric(p, t.metric) ? [] : [{ en: `metric-below: unknown metric ${t.metric}`, zh: '請選擇一個指標。' }], ...whole(t.min, 0, 1000) ? [] : [{ en: 'metric-below: min is 0…1000 (‰)', zh: '門檻要填 0 到 1000 的整數（‰）。' }]];
  return [{ en: `unknown trigger ${(t as { kind: string }).kind}`, zh: '不認得的觸發條件。' }];
}
export function promotionIssues(p: Pipeline, r: PromotionRule): Issue[] {
  const issues: Issue[] = [], add = (en: string, zh: string) => issues.push({ en: `promotion: ${en}`, zh });
  if (!isMetric(p, r.metric)) add(`unknown metric ${r.metric}`, '請選擇比較用的指標。');
  if (!whole(r.by, 0, 1000)) add('by is 0…1000 (‰)', '至少要贏多少要填 0 到 1000 的整數（‰）。');
  for (const [m, min] of Object.entries(r.floors ?? {})) if (!isMetric(p, m) || !whole(min, 0, 1000)) add(`floor ${m}: a known metric and 0…1000 (‰)`, '每個下限要填 0 到 1000 的整數（‰）。');
  if (r.mode !== 'auto' && r.mode !== 'approval') add('mode is auto or approval', '請選擇自動上線或先由人核准。');
  else if (r.mode === 'approval' && !ofKind(p, 'approve')) add('there is no approve stage', '這條管線沒有核准階段，不能選「先由人核准」。');
  return issues;
}

/** Everything that makes a pipeline unusable. */
export function pipelineProblems(p: Pipeline): string[] {
  const problems: string[] = [], add = (s: string) => problems.push(s);
  if (p.sources.length < 1 || p.sources.length > 6) add('needs 1…6 sources');
  if (p.stages.length < 2 || p.stages.length > 12) add('needs 2…12 stages');
  if (p.metrics.length > 4) add('at most 4 metrics');
  if (!whole(p.days, 1, MAX_PIPELINE_DAYS)) add(`days is 1…${MAX_PIPELINE_DAYS}`);
  const ids = new Set<string>();
  for (const x of [...p.sources, ...p.stages, ...p.metrics]) {
    if (!x.id?.trim() || !x.label?.trim()) add('every source, stage and metric needs an id and a label');
    if (ids.has(x.id)) add(`duplicate id ${x.id}`);
    ids.add(x.id);
  }
  for (const s of p.sources) {
    if (!(SOURCE_KINDS as readonly string[]).includes(s.kind)) add(`${s.id}: unknown kind ${s.kind}`);
    if (!s.versions.length || new Set(s.versions).size !== s.versions.length || s.versions.some(v => !v.trim())) add(`${s.id}: needs versions with different names`);
    if (!p.stages.some(x => x.uses.includes(s.id))) add(`${s.id}: no stage uses it`);
  }
  const earlier = new Set<string>(), kinds = new Set<string>();
  for (const s of p.stages) {
    if (!(PIPELINE_STAGE_KINDS as readonly string[]).includes(s.kind)) add(`${s.id}: unknown kind ${s.kind}`);
    if (['evaluate', 'register', 'approve', 'deploy'].includes(s.kind) && kinds.has(s.kind)) add(`${s.id}: a pipeline has at most one ${s.kind} stage`);
    kinds.add(s.kind);
    if (!whole(s.minutes, 0, 1440)) add(`${s.id}: minutes is 0…1440`);
    for (const n of s.needs) if (!earlier.has(n)) add(`${s.id}: needs ${n}, which is not an earlier stage`);
    for (const u of s.uses) if (!p.sources.some(x => x.id === u)) add(`${s.id}: uses ${u}, which is not a source`);
    if (s.gate && (!isMetric(p, s.gate.metric) || !whole(s.gate.min, 0, 1000))) add(`${s.id}: the gate needs a known metric and a min 0…1000 (‰)`);
    earlier.add(s.id);
  }
  if (problems.length) return problems;

  const [evaluate, register, approve, deploy] = (['evaluate', 'register', 'approve', 'deploy'] as const).map(k => ofKind(p, k)?.id), precedes = (a: string | undefined, b: string) => !!a && before(p, b).has(a);
  if (deploy && !precedes(register, deploy)) add(`${deploy}: a deployment needs a register stage before it`);
  if (approve && (!precedes(register, approve) || !deploy || !precedes(approve, deploy))) add(`${approve}: an approval comes after a register stage and before the deploy stage`);
  if (register && evaluate && !precedes(evaluate, register)) add(`${register}: a model is registered after its evaluation`);
  if (p.promotion) { if (!deploy || !evaluate) add('promotion: needs an evaluate and a deploy stage'); problems.push(...promotionIssues(p, p.promotion).map(i => i.en)); }
  if (p.triggers?.length && !deploy) add('triggers: need a deploy stage');
  for (const t of p.triggers ?? []) problems.push(...triggerIssues(p, t).map(i => i.en));

  // The results: each combination of the inputs that decide them, once.
  const inputs = resultInputs(p), versionsOf = (i: string) => byId(p.sources, i).versions, count = inputs.length ? inputs.reduce((n, i) => n * versionsOf(i).length, 1) : 0;
  if (count > MAX_COMBINATIONS) return [...problems, `results: ${inputs.join(' × ')} make ${count} combinations, more than ${MAX_COMBINATIONS}`];
  const at = problems.length, seen = new Set<string>();
  if (p.metrics.length && !inputs.length) add('metrics: need an evaluate stage or a gate');
  const missing = deploy && register ? inputs.filter(i => !inputsOf(p, register).includes(i)) : [];
  if (missing.length) add(`${register}: the model does not have ${missing.join(', ')}, which decides its results`);
  for (const r of p.results) {
    const other = Object.keys(r.when).filter(i => !inputs.includes(i)), name = nameOf(inputs, r.when);
    if (other.length) { add(`results: ${other.join(', ')} does not decide the result`); continue; }
    const wrong = inputs.filter(i => !versionsOf(i).includes(r.when[i]));
    if (wrong.length) { for (const i of wrong) add(`results: ${i} has no version ${r.when[i]}`); continue; }
    if (seen.has(name)) add(`results: two rows for ${name}`);
    seen.add(name);
    if (Object.keys(r.metrics).length !== p.metrics.length || p.metrics.some(m => !whole(r.metrics[m.id], 0, 1000))) add(`results: ${name} has a whole number 0…1000 for each metric`);
  }
  if (seen.size < count) {
    const all = inputs.reduce<Versions[]>((rows, i) => rows.flatMap(r => versionsOf(i).map(v => ({ ...r, [i]: v }))), [{}]);
    for (const v of all) if (!seen.has(nameOf(inputs, v))) add(`results: no row for ${nameOf(inputs, v)}`);
  }
  if (problems.length === at) for (const s of p.stages) if (s.gate) {
    const own = inputsOf(p, s.id), extra = own.filter(i => !inputs.includes(i)), known = new Map<string, number>(), metric = s.gate.metric;
    if (extra.length) { add(`${s.id}: the results do not say what ${extra.join(', ')} does to ${metric}`); continue; }
    // What differs only in inputs that come later cannot be known yet.
    if (p.results.some(r => { const k = nameOf(own, r.when), was = known.get(k); known.set(k, r.metrics[metric]); return was !== undefined && was !== r.metrics[metric]; })) add(`${s.id}: ${metric} differs with inputs that the stage does not have`);
  }

  const now = firstVersions(p);
  p.events.forEach((e, i) => {
    const name = `event ${i + 1}`;
    if (!whole(e.day, 1, p.days)) add(`${name}: happens on a day 1…${p.days}`);
    if (i && e.day < p.events[i - 1].day) add('events are listed in order');
    if (e.kind === 'version') {
      if (!p.sources.some(s => s.id === e.source) || !versionsOf(e.source).includes(e.version)) add(`${name}: ${e.source} has no version ${e.version}`);
      else if (now[e.source] === e.version) add(`${name}: ${e.source} is already ${e.version}`);
      if (e.rows !== undefined && !whole(e.rows, 0, 10_000_000)) add(`${name}: rows is a whole number ≥ 0`);
      now[e.source] = e.version;
    } else if (e.kind === 'drift') {
      if (p.sources.find(s => s.id === e.source)?.kind !== 'data') add(`${name}: ${e.source} is not a data source`);
      else if (!inputs.includes(e.source)) add(`${name}: ${e.source} does not decide any result`);
      if (!isMetric(p, e.metric) || !whole(e.drop, 1, 1000)) add(`${name}: needs a known metric and a drop 1…1000 (‰)`);
    } else if (e.kind !== 'approve' && e.kind !== 'reject') add(`${name}: unknown kind`);
    else if (!approve) add(`${name}: there is no approve stage`);
  });
  if (problems.length || !deploy || !(p.triggers?.length || p.events.length)) return problems;
  // Days start with a model in production; a lesson's own rule has to let its first model through as well (a learner's need not).
  const [first] = simulatePipeline({ ...p, days: 1 }).runs, stuck = [...runPipelines(p, [{}]), first].find(r => r.outcome === 'failed');
  if (stuck) add(`the first run does not reach production (it stops at ${stuck.stoppedAt})`);
  if (first.finish > 1440) add('a run takes more than a day');
  return problems;
}
