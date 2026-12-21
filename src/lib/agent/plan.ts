import type { ApprovalExplorer } from './approval';
import type { GraphExplorer } from './graph';
import type { PatternExplorer } from './patterns';

/*
 * AE2 `plan` (docs/curriculum/AG0_AGENT_CAPABILITY.md §5), AG07: a request that takes several jobs. Each job needs some things and gives one, so a
 * plan is worked out, never written down: the least work that gets to the goal with what is known so far. A job may fail, for the moment, for good
 * or because it needs one thing more; what is heard then is known from there on, and the next plan is worked out again. The jobs, their times and
 * their troubles are the lesson's own (示意資料).
 */
export interface Job { id: string; label: string; /** What it gives, and what has to be there before it. */ gives: string; needs: readonly string[]; seconds: number; /** Of its result. */ tokens: number; /** Nobody needs it here: a learner has to see that. */ extra?: true }
/** busy: for the first time only; gone: every time; needs: until that thing is there too. `error` is what the model reads. */
export interface Trouble { job: string; kind: 'busy' | 'gone' | 'needs'; needs?: string; error: string }
export interface PlanCase { id: string; label: string; trouble: readonly Trouble[]; /** It cannot be done: that is what the case shows. */ never?: true }
export interface PlanSettings {
  /** The model decides before each step, or writes the whole plan first. */ way: 'steps' | 'plan';
  /** With a plan, what the program does when a step fails: give up, try the same again, or ask for another plan. Step by step, the model sees it anyway. */ fail: 'stop' | 'retry' | 'replan';
  /** With a plan: what waits for nothing is done at the same time. */ together: boolean;
}
export type PlanSwitch = keyof PlanSettings;
export interface PlanData {
  request: string; /** The thing that is wanted. */ goal: string; jobs: readonly Job[]; cases: readonly PlanCase[]; settings: PlanSettings;
  /** Tokens: the instructions, what the model writes to choose one step, a line of a plan, an error; and its seconds each time. */ model: { base: number; choose: number; line: number; error: number; seconds: number };
}
export interface PlanExplorer extends PlanData { view: 'plan'; id: string; title: string; description: string; case: string; switches: readonly PlanSwitch[] }
/** What content.agents.flows holds. */
export type FlowExplorer = PlanExplorer | PatternExplorer | GraphExplorer
  | ApprovalExplorer;

export const FAIL_WORDS: Readonly<Record<PlanSettings['fail'], string>> = { stop: '停下來', retry: '同一步再試，最多 3 次', replan: '重新規劃' };
export const WAY_WORDS: Readonly<Record<PlanSettings['way'], string>> = { plan: '先寫好整份計畫', steps: '一步一步決定' };
/** done: the goal is there; stopped: the program gave up; none: no plan is left. */
export type PlanEnd = 'done' | 'stopped' | 'none';
export const PLAN_END_WORDS: Readonly<Record<PlanEnd, string>> = { done: '完成了', stopped: '有一步失敗，程式停下來', none: '沒有別的辦法，模型說明做不到' };
export interface Got { id: string; got: 'done' | Trouble['kind']; error?: string }
/** One after another: the model is asked, or some jobs are done at the same time. `at` and `to` are seconds from the start. */
export type PlanEvent = { kind: 'model'; /** finish: step by step, it has to say that it is done. */ what: 'plan' | 'replan' | 'choose' | 'finish'; input: number; output: number; /** What is to be done from here; none when there is no way. */ plan?: string[]; at: number; to: number } | { kind: 'work'; jobs: Got[]; at: number; to: number };
export interface PlanRun { events: PlanEvent[]; end: PlanEnd; done: boolean; /** Times the model was asked. */ models: number; /** Jobs that were tried. */ tries: number; tokens: number; seconds: number; /** Done, and of no use in the end. */ wasted: string[] }

interface Heard { /** Jobs that will never do. */ gone?: ReadonlySet<string>; /** Needs that turned up. */ more?: ReadonlyMap<string, readonly string[]> }
const needsOf = (j: Job, more?: Heard['more']) => [...j.needs, ...more?.get(j.id) ?? []];
/** In an order that works, the lesson's where there is a choice; nothing if there is none. */
function ordered(list: readonly Job[], have: Iterable<string>, more?: Heard['more']): Job[] | undefined {
  const there = new Set(have), left = [...list], out: Job[] = [];
  while (left.length) { const i = left.findIndex(j => needsOf(j, more).every(n => there.has(n))); if (i < 0) return undefined; const [j] = left.splice(i, 1); out.push(j); there.add(j.gives); }
  return out;
}
/** The jobs that take the least time together and get from `have` to the goal. */
export function planFor(x: PlanData, have: Iterable<string>, { gone, more }: Heard = {}): Job[] | undefined {
  const there = [...have], open = x.jobs.filter(j => !gone?.has(j.id)); let best: Job[] | undefined, cost = Infinity;
  for (let set = 1; set < 1 << open.length; set++) {
    const list = open.filter((_, i) => set >> i & 1), seconds = list.reduce((n, j) => n + j.seconds, 0);
    if (seconds >= cost || !list.some(j => j.gives === x.goal)) continue;
    const order = ordered(list, there, more); if (order) { best = order; cost = seconds; }
  }
  return best;
}
const jobOf = (x: PlanData, id: string) => { const j = x.jobs.find(k => k.id === id); if (!j) throw new Error(`no job ${id}`); return j; };
/** The jobs, of those that were done in this order, that the goal rests on. */
function usedFor(x: PlanData, done: readonly string[], more?: Heard['more']): Set<string> {
  const used = new Set<string>(), ask = (thing: string) => { const id = done.find(d => jobOf(x, d).gives === thing); if (id === undefined || used.has(id)) return; used.add(id); needsOf(jobOf(x, id), more).forEach(ask); };
  ask(x.goal); return used;
}
/** Times the program tries the same step, the first included. */
const TRIES = 3;
/** `came` gathers the troubles that were met, for planDataProblems. */
export function planRun(x: PlanData, id: string, changed: Partial<PlanSettings> = {}, came?: Set<Trouble>): PlanRun {
  const c = x.cases.find(k => k.id === id); if (!c) throw new Error(`no case ${id}`);
  const set = { ...x.settings, ...changed }, { base, choose, line, error, seconds: each } = x.model, steps = set.way === 'steps', events: PlanEvent[] = [], done: string[] = [], have = new Set<string>(), gone = new Set<string>(), more = new Map<string, string[]>(), tried = new Map<string, number>();
  let clock = 0, read = base, end: PlanEnd | undefined, plan: Job[] = [];
  const ask = (what: Extract<PlanEvent, { kind: 'model' }>['what']) => {
    const next = have.has(x.goal) ? [] : planFor(x, have, { gone, more }), output = steps || !next ? choose : line * next.length;
    events.push({ kind: 'model', what, input: read, output, plan: next?.map(j => j.id), at: clock, to: clock += each }); read += output; plan = next ?? []; if (!next) end = 'none';
  };
  /** Does these at the same time; what went wrong is known from here on. */
  const work = (list: readonly Job[]) => {
    const jobs = list.map((j): Got => {
      const t = c.trouble.find(k => k.job === j.id), times = (tried.get(j.id) ?? 0) + 1; tried.set(j.id, times);
      if (!t || t.kind === 'busy' && times > 1 || t.kind === 'needs' && have.has(t.needs!)) return { id: j.id, got: 'done' };
      came?.add(t); return { id: j.id, got: t.kind, error: t.error };
    });
    for (const g of jobs) {
      const j = jobOf(x, g.id); if (g.got === 'done') { done.push(j.id); read += j.tokens; continue; }
      read += error; if (g.got === 'gone') gone.add(j.id); if (g.got === 'needs') more.set(j.id, [c.trouble.find(k => k.job === j.id)!.needs!]);
    }
    for (const g of jobs) if (g.got === 'done') have.add(jobOf(x, g.id).gives);
    events.push({ kind: 'work', jobs, at: clock, to: clock += Math.max(...list.map(j => j.seconds)) }); return jobs.filter(g => g.got !== 'done');
  };
  if (steps) while (!end) { ask(have.has(x.goal) ? 'finish' : 'choose'); if (end) break; if (!plan.length) end = 'done'; else work(plan.slice(0, 1)); }
  // Only a new plan takes in a need that turned up: trying again does not know of it.
  else for (ask('plan'); !end;) {
    const ready = plan.filter(j => !have.has(j.gives) && needsOf(j, set.fail === 'replan' ? more : undefined).every(n => have.has(n))), failed = work(set.together ? ready : ready.slice(0, 1));
    if (have.has(x.goal)) end = 'done'; else if (failed.length && set.fail === 'replan') ask('replan'); else if (failed.some(g => set.fail === 'stop' || tried.get(g.id)! >= TRIES)) end = 'stopped';
  }
  const asked = events.flatMap(e => e.kind === 'model' ? [e] : []), used = usedFor(x, done, more);
  return { events, end: end!, done: end === 'done', models: asked.length, tries: [...tried.values()].reduce((n, t) => n + t, 0), tokens: asked.reduce((n, e) => n + e.input + e.output, 0), seconds: clock, wasted: end === 'done' ? done.filter(d => !used.has(d)) : [] };
}

export interface Todo { id: string; /** dropped: a later plan does without it. */ state: 'todo' | 'done' | 'failed' | 'dropped' }
export const TODO_WORDS: Readonly<Record<Todo['state'], string>> = { todo: '還沒做', done: '完成', failed: '失敗', dropped: '不用做了' };
/** The list after the first `count` events: everything that has been planned, and how it stands. */
export function todoAt(run: PlanRun, count: number): Todo[] {
  const order: string[] = [], state = new Map<string, Todo['state']>();
  for (const e of run.events.slice(0, count)) {
    if (e.kind === 'work') { for (const g of e.jobs) state.set(g.id, g.got === 'done' ? 'done' : 'failed'); continue; }
    if (!e.plan) continue;
    for (const [id, s] of state) if (s === 'todo' && !e.plan.includes(id)) state.set(id, 'dropped');
    // What is new goes in front of the first thing that comes after it in the plan.
    for (const [i, id] of e.plan.entries()) { if (!order.includes(id)) { const next = e.plan.slice(i + 1).find(k => order.includes(k)); order.splice(next === undefined ? order.length : order.indexOf(next), 0, id); } state.set(id, 'todo'); }
  }
  return order.map(id => ({ id, state: state.get(id)! }));
}

export interface Schedule { /** Put before something that they need. */ early: { id: string; missing: string[] }[]; unneeded: string[]; reached: boolean; seconds: number }
/** A learner's own plan, without trouble: the batch (from 1) of each job that is done; a batch begins when the one before it is through. */
export function scheduleOf(x: PlanData, batches: Readonly<Record<string, number>>): Schedule {
  const have = new Set<string>(), done: string[] = [], early: Schedule['early'] = []; let seconds = 0;
  for (const n of [...new Set(Object.values(batches))].sort((a, b) => a - b)) {
    const list = x.jobs.filter(j => batches[j.id] === n), through: Job[] = []; seconds += Math.max(...list.map(j => j.seconds));
    for (const j of list) { const missing = j.needs.filter(k => !have.has(k)); if (missing.length) early.push({ id: j.id, missing }); else through.push(j); }
    for (const j of through) { done.push(j.id); have.add(j.gives); }
  }
  const reached = have.has(x.goal), used = usedFor(x, done); return { early, unneeded: reached ? done.filter(d => !used.has(d)) : [], reached, seconds };
}

const WAYS = ['plan', 'steps'] as const, BOTH = [true, false] as const; export const FAILS = ['stop', 'retry', 'replan'] as const;
/** What is wrong with the jobs and the cases; planProblems adds the explorer around them. */
export function planDataProblems(x: PlanData): string[] {
  const problems: string[] = [], fail = (what: string) => { if (!problems.includes(what)) problems.push(what); }, again = (list: readonly string[]) => new Set(list).size !== list.length, given = (thing: string, by = '') => { if (!x.jobs.some(j => j.gives === thing)) fail(`${by}nothing gives ${thing}`); };
  if (again(x.jobs.map(j => j.id))) fail('two jobs have the same id'); if (again(x.cases.map(c => c.id))) fail('two cases have the same id'); if (x.jobs.length < 2 || x.jobs.length > 10) fail('there are 2 to 10 jobs');
  if ([...Object.values(x.model), ...x.jobs.flatMap(j => [j.seconds, j.tokens])].some(n => !Number.isInteger(n) || n < 1)) fail('tokens and seconds are whole numbers above 0');
  if (![x.request, x.goal, ...x.jobs.flatMap(j => [j.label, j.gives]), ...x.cases.flatMap(c => [c.label, ...c.trouble.map(t => t.error)])].every(t => t.trim())) fail('a text is empty');
  given(x.goal); for (const j of x.jobs) for (const n of j.needs) given(n); if (!x.cases.some(c => !c.trouble.length)) fail('there is no case without trouble');
  for (const c of x.cases) {
    const by = `case ${c.id}: `;
    for (const t of c.trouble) { if (!x.jobs.some(j => j.id === t.job)) fail(`${by}no job ${t.job}`); if ((t.kind === 'needs') !== (t.needs !== undefined)) fail(`${by}a need that turns up has to be named, and only then`); else if (t.needs !== undefined) given(t.needs, by); if (c.trouble.filter(k => k.job === t.job).length > 1) fail(`${by}two troubles with ${t.job}`); }
  }
  if (problems.length) return problems;
  const tried = new Set<string>();
  for (const c of x.cases) {
    const came = new Set<Trouble>(), runs = WAYS.flatMap(way => FAILS.flatMap(how => BOTH.map(together => planRun(x, c.id, { way, fail: how, together }, came))));
    for (const r of runs) for (const e of r.events) if (e.kind === 'work') for (const g of e.jobs) tried.add(g.id);
    if (runs.some(r => r.done) === !!c.never) fail(`case ${c.id}: ${c.never ? 'can be done, though it says that it cannot' : 'cannot be done, and does not say so'}`);
    for (const t of c.trouble) if (!came.has(t)) fail(`case ${c.id}: the trouble with ${t.job} never comes`);
  }
  for (const j of x.jobs) if (tried.has(j.id) === !!j.extra) fail(`job ${j.id} is ${j.extra ? 'done, though it says that nobody needs it' : 'never done, and does not say so'}`);
  return problems;
}
export function planProblems(x: PlanExplorer): string[] {
  const problems = planDataProblems(x); if (new Set(x.switches).size !== x.switches.length) problems.push('a switch is offered twice'); if (!x.cases.some(c => c.id === x.case)) problems.push(`no case ${x.case}`);
  if (problems.length) return problems;
  const values: { [K in PlanSwitch]: readonly PlanSettings[K][] } = { way: WAYS, fail: FAILS, together: BOTH };
  return x.switches.filter(s => !x.cases.some(c => new Set(values[s].map(v => JSON.stringify(planRun(x, c.id, { [s]: v }).events))).size > 1)).map(s => `the switch ${s} changes nothing`);
}
