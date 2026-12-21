import { range95 } from '@/lib/llm/scores';

/*
 * AE6 `trials` (docs/curriculum/AG0_AGENT_CAPABILITY.md §5), AG20: a set of tasks, each run many times, and what one run does not show. Every run has an
 * outcome (the check of the task's own table said yes or no) and a trace (which tools it used, in how many steps). The rate, its range, the chance that
 * k runs in a row all succeed (pass^k, as in τ-bench: C(c, k) / C(n, k) for c successes in n runs, averaged over the tasks) and the mean number of steps
 * are worked out here from those runs. The runs are the lesson's own (示意資料): no model was asked. The range is the one of LLM20 (src/lib/llm/scores.ts),
 * which counts every run as a try of its own.
 */
export interface TrialsTool { id: string; label: string }
/** `ok`: the check of the outcome said yes. `tools`: the tools it called, in order. `steps`: how many times the model was asked. */
export interface TrialRun { ok: boolean; tools: readonly string[]; steps: number }
/** `needs`: tools it has to use; `forbids`: tools it must not use for this task; `limit`: the most steps a good run takes. */
export interface TrialsTask { id: string; label: string; needs: readonly string[]; forbids: readonly string[]; limit: number; runs: readonly TrialRun[] }
export interface TrialsData { request: string; tools: readonly TrialsTool[]; tasks: readonly TrialsTask[] }
export const JUDGES = ['outcome', 'trace'] as const;
export type Judge = (typeof JUDGES)[number];
export const JUDGE_WORDS: Readonly<Record<Judge, string>> = { outcome: '只看結果', trace: '結果和軌跡都要對' };
export interface TrialsSettings { samples: number; k: number; judge: Judge }
export type TrialsSwitch = keyof TrialsSettings;
export interface TrialsExplorer extends TrialsData { view: 'trials'; id: string; title: string; description: string; samples: readonly number[]; ks: readonly number[]; settings: TrialsSettings; switches: readonly TrialsSwitch[] }

/** skipped: a tool it had to use was not used; forbidden: a tool it must not use was used; long: more steps than a good run takes. */
export type TraceFault = 'skipped' | 'forbidden' | 'long';
export const FAULT_WORDS: Readonly<Record<TraceFault, string>> = { skipped: '沒有查就動手', forbidden: '做了不該做的動作', long: '步數太多' };
export type Verdict = 'right' | 'wrong' | 'lucky';
export const VERDICT_WORDS: Readonly<Record<Verdict, string>> = { right: '成功', wrong: '結果是錯的', lucky: '結果對，軌跡錯' };

export const faultsOf = (t: TrialsTask, r: TrialRun): TraceFault[] => [...t.needs.some(n => !r.tools.includes(n)) ? ['skipped' as const] : [], ...t.forbids.some(n => r.tools.includes(n)) ? ['forbidden' as const] : [], ...r.steps > t.limit ? ['long' as const] : []];
export const verdictOf = (t: TrialsTask, r: TrialRun): Verdict => !r.ok ? 'wrong' : faultsOf(t, r).length ? 'lucky' : 'right';
const counts = (t: TrialsTask, r: TrialRun, judge: Judge) => judge === 'outcome' ? r.ok : verdictOf(t, r) === 'right';

/** The chance that k runs, taken from n of which c succeeded, all succeed. */
export function passK(c: number, n: number, k: number): number {
  if (!Number.isInteger(n) || !Number.isInteger(k) || !Number.isInteger(c) || k < 1 || k > n || c < 0 || c > n) throw new Error(`k = ${k} runs in a row of ${n} runs, ${c} of them right, is not a question`);
  let chance = 1;
  for (let i = 0; i < k; i++) chance *= Math.max(0, c - i) / (n - i);
  return chance;
}
export interface TaskScore { task: string; n: number; c: number; rate: number; pass: number; steps: number; /** Outcome right, trace wrong. */ lucky: number; verdicts: Verdict[] }
export interface TrialsRun {
  tasks: TaskScore[]; n: number; right: number; rate: number; range: [number, number]; pass: number; steps: number; lucky: number;
}
/** The first `samples` runs of every task, counted by `judge`; `k` runs in a row may not be more than were run. */
export function trialsRun(x: TrialsData, { samples, k, judge }: TrialsSettings): TrialsRun {
  if (!Number.isInteger(samples) || samples < 1 || x.tasks.some(t => t.runs.length < samples)) throw new Error(`${samples} runs of every task were not made`);
  if (!Number.isInteger(k) || k < 1 || k > samples) throw new Error(`k = ${k} is more than the ${samples} runs that were made`);
  const tasks = x.tasks.map((t): TaskScore => {
    const runs = t.runs.slice(0, samples), c = runs.filter(r => counts(t, r, judge)).length;
    return { task: t.id, n: samples, c, rate: c / samples, pass: passK(c, samples, k), steps: runs.reduce((s, r) => s + r.steps, 0) / samples, lucky: runs.filter(r => verdictOf(t, r) === 'lucky').length, verdicts: runs.map(r => verdictOf(t, r)) };
  });
  const n = tasks.length * samples, right = tasks.reduce((s, t) => s + t.c, 0);
  return { tasks, n, right, rate: right / n, range: range95(right, n), pass: tasks.reduce((s, t) => s + t.pass, 0) / tasks.length, steps: tasks.reduce((s, t) => s + t.steps, 0) / tasks.length, lucky: tasks.reduce((s, t) => s + t.lucky, 0) };
}
const find = (x: TrialsData, id: string) => { const t = x.tasks.find(k => k.id === id); if (!t) throw new Error(`no task ${id}`); return t; };

const whole = (v: number) => Number.isInteger(v) && v > 0;
export function trialsDataProblems(x: TrialsData): string[] {
  const problems: string[] = [], fail = (what: string) => { if (!problems.includes(what)) problems.push(what); }, ids = x.tools.map(t => t.id);
  if (!x.request.trim() || x.tools.some(t => !t.label.trim()) || x.tasks.some(t => !t.label.trim())) fail('a text is empty');
  if (new Set(ids).size !== ids.length || new Set(x.tasks.map(t => t.id)).size !== x.tasks.length) fail('two tools or two tasks have the same id');
  if (x.tasks.length < 4 || x.tasks.length > 8) fail('there are 4 to 8 tasks');
  const many = x.tasks[0]?.runs.length ?? 0;
  for (const t of x.tasks) {
    if (t.runs.length !== many || many < 2) fail('every task has the same number of runs, at least 2');
    if (!whole(t.limit) || [...t.needs, ...t.forbids].some(n => !ids.includes(n)) || t.needs.some(n => t.forbids.includes(n))) fail(`task ${t.id}: a limit that is a whole number, and needs and forbids that are tools, and none of them both`);
    for (const r of t.runs) if (!whole(r.steps) || r.tools.some(n => !ids.includes(n)) || r.steps < r.tools.length) fail(`task ${t.id}: a run has a step for every tool it calls, and only tools that are there`);
  }
  if (problems.length) return problems;
  const verdicts = x.tasks.flatMap(t => t.runs.map(r => verdictOf(t, r)));
  if (!verdicts.includes('lucky')) fail('no run has the outcome right and the trace wrong');
  if (!verdicts.includes('wrong') || !verdicts.includes('right')) fail('some runs fail and some succeed');
  if (!x.tasks.some(t => t.runs.every(r => r.ok)) || !x.tasks.some(t => t.runs.some(r => r.ok) && t.runs.some(r => !r.ok))) fail('one task always has the outcome right, and one sometimes does not');
  return problems;
}
export function trialsProblems(x: TrialsExplorer): string[] {
  const problems = trialsDataProblems(x), many = x.tasks[0]?.runs.length ?? 0, { samples, k, judge } = x.settings;
  if (!x.samples.length || x.samples.some(s => !whole(s) || s > many) || new Set(x.samples).size !== x.samples.length) problems.push(`the numbers of runs offered are whole numbers, each once, at most ${many}`);
  if (!x.ks.length || x.ks.some(s => !whole(s) || s > many) || new Set(x.ks).size !== x.ks.length || !x.ks.includes(1)) problems.push('the values of k offered are whole numbers, each once, with 1 among them');
  if (new Set(x.switches).size !== x.switches.length) problems.push('a switch is offered twice');
  if (!x.samples.includes(samples) || !x.ks.includes(k) || k > samples || !JUDGES.includes(judge)) problems.push('the start setting is one that is offered, with k at most the runs');
  if (problems.length) return problems;
  const top = Math.max(...x.samples), big = Math.max(...x.ks.filter(v => v <= top)), at = (s: Partial<TrialsSettings>) => trialsRun(x, { ...x.settings, ...s });
  if (x.switches.includes('judge') && at({ judge: 'trace' }).right >= at({ judge: 'outcome' }).right) problems.push('looking at the trace changes nothing');
  if (x.switches.includes('k') && !(at({ samples: top, k: big }).pass < at({ samples: top, k: 1 }).pass)) problems.push('asking for k runs in a row changes nothing');
  if (x.switches.includes('samples') && new Set(x.samples.map(s => at({ samples: s, k: 1 }).right / s)).size < 2) problems.push('the number of runs changes nothing');
  return problems;
}

/** What an exercise may ask of a trials explorer; `settings`: what is changed from its start. */
interface OfTrials { explorer: string; settings?: Partial<TrialsSettings> }
export type TrialsQuery =
  | ({ of: 'trials-right' | 'trials-rate' | 'trials-low' | 'trials-high' | 'trials-pass' | 'trials-steps' | 'trials-lucky' } & OfTrials)
  | ({ of: 'trials-task-right' | 'trials-task-rate' | 'trials-task-pass' | 'trials-task-steps' | 'trials-task-lucky'; task: string } & OfTrials)
  /** What one run came to, counted from 1. */
  | ({ of: 'trials-verdict'; task: string; run: number } & OfTrials);
export function trialsValue(q: TrialsQuery, x: TrialsExplorer): string | number {
  const settings = { ...x.settings, ...q.settings };
  if (!x.samples.includes(settings.samples)) throw new Error(`${settings.samples} runs are not offered by ${q.explorer}`);
  if (!x.ks.includes(settings.k)) throw new Error(`k = ${settings.k} is not offered by ${q.explorer}`);
  const run = trialsRun(x, settings);
  if (q.of === 'trials-verdict') { const v = run.tasks.find(t => t.task === q.task)?.verdicts[q.run - 1]; if (!v) throw new Error(`no run ${q.run} of task ${q.task}`); return VERDICT_WORDS[v]; }
  if ('task' in q) {
    const t = run.tasks.find(k => k.task === q.task); if (!t) throw new Error(`no task ${q.task}`);
    return q.of === 'trials-task-right' ? t.c : q.of === 'trials-task-rate' ? t.rate : q.of === 'trials-task-pass' ? t.pass : q.of === 'trials-task-steps' ? t.steps : t.lucky;
  }
  return q.of === 'trials-low' ? run.range[0] : q.of === 'trials-high' ? run.range[1] : run[q.of.slice(7) as 'right' | 'rate' | 'pass' | 'steps' | 'lucky'];
}

/**
 * A design of the grading: how each task is judged, how many runs, and k. A run that counts the outcome costs 1, one that is read for its trace costs `read`.
 * It has to make no run with the right outcome and the wrong trace count where `must` says so (taken over every run that was made), keep the range of the
 * rate within `width`, ask for at least `k` runs in a row, and cost at most `cost`.
 */
export interface TrialsDesign { data: TrialsData; must: readonly string[]; width: number; k: number; read: number; cost: number; samples: readonly number[]; ks: readonly number[] }
export function trialsFields(t: TrialsDesign): { id: string; label: string; options: { value: string; label: string }[] }[] {
  return [...t.data.tasks.map(k => ({ id: `judge.${k.id}`, label: `「${k.label}」怎麼評分`, options: JUDGES.map(value => ({ value, label: `${JUDGE_WORDS[value]}${value === 'trace' ? `（每次 ${t.read} 份工）` : '（每次 1 份工）'}` })) })),
    { id: 'samples', label: '每一題跑幾次', options: t.samples.map(v => ({ value: String(v), label: `${v} 次` })) }, { id: 'k', label: '要看連續幾次都成功', options: t.ks.map(v => ({ value: String(v), label: `連續 ${v} 次` })) }];
}
export function trialsFaults(t: TrialsDesign, said: (key: string) => string): string[] {
  const missing = trialsFields(t).filter(f => !said(f.id)); if (missing.length) return missing.map(f => `還沒有選${f.label}。`);
  const judge = (id: string) => said(`judge.${id}`) as Judge, samples = Number(said('samples')), k = Number(said('k')), faults: string[] = [];
  for (const id of t.must) {
    const task = find(t.data, id), counted = task.runs.filter(r => verdictOf(task, r) === 'lucky' && counts(task, r, judge(id))).length;
    if (counted) faults.push(`「${task.label}」有 ${counted} 次結果對、做法錯，卻算成功。`);
  }
  if (samples >= 1 && k > samples) return [...faults, `連續 ${k} 次，可是每一題只跑 ${samples} 次。`];
  const right = t.data.tasks.reduce((s, x) => s + x.runs.slice(0, samples).filter(r => counts(x, r, judge(x.id))).length, 0), [low, high] = range95(right, t.data.tasks.length * samples), wide = high - low, cost = t.data.tasks.reduce((s, x) => s + samples * (judge(x.id) === 'trace' ? t.read : 1), 0);
  if (wide > t.width + 1e-12) faults.push(`成功率的範圍是 ${(low * 100).toFixed(1)}% 到 ${(high * 100).toFixed(1)}%，寬 ${(wide * 100).toFixed(1)} 個百分點，要在 ${(t.width * 100).toFixed(0)} 個以內。`);
  if (k < t.k) faults.push(`連續 ${k} 次看不出穩不穩，至少要連續 ${t.k} 次。`);
  if (cost > t.cost) faults.push(`一共要 ${cost} 份工，超過 ${t.cost} 份。`);
  return faults;
}
export function trialsDesignProblems(t: TrialsDesign): string[] {
  const problems = trialsDataProblems(t.data), many = t.data.tasks[0]?.runs.length ?? 0;
  if (problems.length) return problems;
  for (const id of t.must) if (!t.data.tasks.some(k => k.id === id)) problems.push(`no task ${id}`); else if (!find(t.data, id).runs.some(r => verdictOf(find(t.data, id), r) === 'lucky')) problems.push(`task ${id} has no run with the outcome right and the trace wrong`);
  if (!t.must.length) problems.push('asks for no task that has to be read for its trace');
  if (!t.samples.length || t.samples.some(s => !whole(s) || s > many) || !t.ks.length || t.ks.some(s => !whole(s))) problems.push(`the numbers of runs and the values of k are whole numbers, the runs at most ${many}`);
  if (!whole(t.read) || t.read < 2 || !whole(t.cost) || !(t.width > 0 && t.width < 1) || !whole(t.k)) problems.push('a read costs at least 2, the cost and k are whole numbers, and the width is between 0 and 1');
  return problems;
}
