/*
 * AE2 `patterns` (docs/curriculum/AG0_AGENT_CAPABILITY.md §5), AG11: the same request through six ways of putting model calls together. A call looks
 * after so many things at a time, fewer the more rules it has to carry, and knows only what it is given; from that follow what each way gets
 * right, its tokens and its time. The rules of thumb, the tasks and the numbers are the lesson's own (示意資料): no model was measured.
 */
export type Pattern = 'single' | 'chain' | 'route' | 'parallel' | 'workers' | 'review';
export const PATTERNS: readonly Pattern[] = ['single', 'chain', 'route', 'parallel', 'workers', 'review'];
export const PATTERN_WORDS: Readonly<Record<Pattern, string>> = { single: '一次呼叫', chain: '提示串接', route: '路由', parallel: '平行化', workers: '協調者與工作者', review: '評估者與優化者' };
/** `rules`: tokens of the instructions for this kind. */
export interface Kind { id: string; label: string; rules: number }
/** `kind`: can only be done with that kind's rules; `needs`: only once that task has been done, earlier in the same call or in a call before. */
export interface Task { id: string; label: string; kind?: string; needs?: string; tokens: number; seconds: number }
/** The first kind is the one that sorting it gives. `slips`: comes out wrong at the first try, and nobody sees it who does not look. */
export interface PatternCase { id: string; label: string; tokens: number; kinds: readonly string[]; tasks: readonly string[]; slips?: readonly string[] }
export interface PatternData {
  request: string; kinds: readonly Kind[]; tasks: readonly Task[]; cases: readonly PatternCase[]; /** Things a call looks after with one kind's rules; one less for each further kind. */ focus: number;
  /** What the program's author laid down beforehand: the steps of the chain, the parts that go at the same time. */ steps: readonly (readonly string[])[]; parts: readonly (readonly string[])[];
  /** Tokens: what every call is told, and what is written to sort, to share out, to judge or to say that there is nothing to do; seconds of every call. */ model: { base: number; decide: number; seconds: number };
}
export interface PatternExplorer extends PatternData { view: 'patterns'; id: string; title: string; description: string; case: string; pattern: Pattern; offered: readonly Pattern[] }
export interface Limits { /** All the cases together. */ tokens?: number; /** Of the slowest. */ seconds?: number }

/** missed: more than the call could look after; unplanned: no step or part is for it; rules: the call has not got them; early: what it needs is not there; slip: wrong, and nobody looked. */
export type Fate = 'done' | 'missed' | 'unplanned' | 'rules' | 'early' | 'slip';
export const TASK_WORDS: Readonly<Record<Fate, string>> = { done: '做對', missed: '漏掉了', unplanned: '流程裡沒有這一項', rules: '沒有這一類的規則', early: '還沒有需要的結果', slip: '寫錯了，沒有人檢查' };
export type Who = 'answer' | 'step' | 'sort' | 'part' | 'split' | 'work' | 'join' | 'check' | 'again';
export const WHO_WORDS: Readonly<Record<Who, string>> = { answer: '寫回覆', step: '固定的一步', sort: '分類', part: '固定的一部分', split: '協調者分配工作', work: '工作者', join: '合併', check: '評估者檢查', again: '重寫' };
/** `tasks`: what it is to do; for check, what it finds wrong. `at` and `to` are seconds from the start. */
export interface PatternEvent { who: Who; tasks: string[]; /** Kinds whose rules it is given. */ rules: string[]; input: number; output: number; at: number; to: number }
export interface PatternRun { events: PatternEvent[]; fates: { task: string; fate: Fate }[]; right: boolean; tokens: number; seconds: number }

const sum = (list: readonly number[]) => list.reduce((a, b) => a + b, 0), unique = <T,>(list: readonly T[]) => [...new Set(list)];
/** Drafts that are written at most when somebody looks them over. */
export const DRAFTS = 3;

export function patternRun(x: PatternData, pattern: Pattern, id: string): PatternRun {
  const c = x.cases.find(k => k.id === id); if (!c) throw new Error(`no case ${id}`);
  const { base, decide, seconds: each } = x.model, task = (t: string) => { const found = x.tasks.find(k => k.id === t); if (!found) throw new Error(`no task ${t}`); return found; };
  const every = x.kinds.map(k => k.id), rulesOf = (kinds: readonly string[]) => sum(x.kinds.filter(k => kinds.includes(k.id)).map(k => k.rules)), kindsOf = (tasks: readonly string[]) => every.filter(k => tasks.some(t => task(t).kind === k));
  const room = (kinds: readonly string[]) => x.focus - Math.max(0, kinds.length - 1), words = (tasks: readonly string[]) => sum(tasks.map(t => task(t).tokens)), events: PatternEvent[] = [], fate = new Map<string, Fate>(); let clock = 0, read = 0;
  /** One call with these tasks and these rules; what it can use is what was done before it began. */
  const call = (who: Who, tasks: readonly string[], rules: readonly string[], more = 0, at = clock) => {
    const there = new Set([...fate].filter(([, f]) => f === 'done').map(([t]) => t)), tried = tasks.slice(0, room(rules)), mine = new Map<string, Fate>();
    for (const t of tasks) { const { kind, needs } = task(t); mine.set(t, !tried.includes(t) ? 'missed' : kind && !rules.includes(kind) ? 'rules' : needs && !there.has(needs) && mine.get(needs) !== 'done' ? 'early' : who !== 'again' && c.slips?.includes(t) ? 'slip' : 'done'); }
    const event: PatternEvent = { who, tasks: [...tasks], rules: [...rules], input: base + rulesOf(rules) + c.tokens + more, output: words(tried) || decide, at, to: at + each + sum(tried.map(t => task(t).seconds)) }; events.push(event); return { event, mine, written: words(tried) };
  };
  const keep = (mine: ReadonlyMap<string, Fate>) => { for (const [t, f] of mine) fate.set(t, f); }, note = (event: PatternEvent) => { events.push(event); clock = event.to; };
  const planned = (lists: readonly (readonly string[])[]) => lists.map(list => ({ rules: kindsOf(list), tasks: list.filter(t => c.tasks.includes(t)) }));
  if (pattern === 'single') keep(call('answer', c.tasks, every).mine);
  if (pattern === 'chain') for (const s of planned(x.steps)) { const r = call('step', s.tasks, s.rules, read); keep(r.mine); read += r.written; clock = r.event.to; }
  if (pattern === 'route') { note({ who: 'sort', tasks: [], rules: [], input: base + c.tokens, output: decide, at: 0, to: each }); keep(call('answer', c.tasks, c.kinds.slice(0, 1)).mine); }
  if (pattern === 'parallel') for (const r of planned(x.parts).map(p => call('part', p.tasks, p.rules))) keep(r.mine);
  if (pattern === 'workers') {
    note({ who: 'split', tasks: [], rules: [], input: base + c.tokens, output: decide, at: 0, to: each });
    // What needs another's result goes with it; the rest by kind, and what is of no kind by itself.
    const groups: { kind?: string; tasks: string[] }[] = []; for (const t of c.tasks) { const { kind, needs } = task(t), home = groups.find(g => needs !== undefined && g.tasks.includes(needs) || kind !== undefined && g.kind === kind); if (home) home.tasks.push(t); else groups.push({ kind, tasks: [t] }); }
    const all = groups.map(g => call('work', g.tasks, kindsOf(g.tasks))); for (const r of all) keep(r.mine); const got = sum(all.map(r => r.written)); clock = Math.max(...all.map(r => r.event.to));
    note({ who: 'join', tasks: [], rules: [], input: base + got, output: got, at: clock, to: clock + each });
  }
  if (pattern === 'review') {
    const first = call('answer', c.tasks, every); keep(first.mine); clock = first.event.to; let draft = first.written;
    for (let n = 1; ; n++) {
      const wrong = c.tasks.filter(t => fate.get(t) !== 'done'); note({ who: 'check', tasks: wrong, rules: every, input: base + rulesOf(every) + c.tokens + draft, output: decide, at: clock, to: clock + each }); if (!wrong.length || n === DRAFTS) break;
      // It writes the whole reply again, with what was right and what it puts right.
      const kept = c.tasks.filter(t => fate.get(t) === 'done'), r = call('again', wrong, every, draft + decide); keep(r.mine); draft = words(kept) + r.written; r.event.output = draft; clock = r.event.to;
    }
  }
  const fates = c.tasks.map(t => ({ task: t, fate: fate.get(t) ?? 'unplanned' as const }));
  return { events, fates, right: fates.every(f => f.fate === 'done'), tokens: sum(events.map(e => e.input + e.output)), seconds: Math.max(...events.map(e => e.to)) };
}
/** Every case through one pattern: how many come out right, the tokens of all, the seconds of the slowest. */
export function patternTotals(x: PatternData, pattern: Pattern) { const runs = x.cases.map(c => patternRun(x, pattern, c.id)); return { right: runs.filter(r => r.right).length, tokens: sum(runs.map(r => r.tokens)), slowest: Math.max(...runs.map(r => r.seconds)) }; }
/** How many prompts somebody has to write and look after. */
export const promptsOf = (x: PatternData, pattern: Pattern) => ({ single: 1, chain: x.steps.length, route: 1 + x.kinds.length, parallel: x.parts.length, workers: 3, review: 2 })[pattern];
export function fits(x: PatternData, pattern: Pattern, limits: Limits = {}) { const t = patternTotals(x, pattern); return t.right === x.cases.length && t.tokens <= (limits.tokens ?? Infinity) && t.slowest <= (limits.seconds ?? Infinity); }
/** Of those that get every case right within the limits: the fewest prompts, then the fewest tokens. */
export const simplest = (x: PatternData, limits: Limits = {}): Pattern | undefined => PATTERNS.filter(p => fits(x, p, limits)).sort((a, b) => promptsOf(x, a) - promptsOf(x, b) || patternTotals(x, a).tokens - patternTotals(x, b).tokens)[0];

/** What is wrong with the tasks, the cases and the fixed steps; patternProblems adds the explorer around them. */
export function patternDataProblems(x: PatternData): string[] {
  const problems: string[] = [], fail = (what: string) => { if (!problems.includes(what)) problems.push(what); }, again = (list: readonly string[]) => unique(list).length !== list.length, known = (t: string) => { const found = x.tasks.find(k => k.id === t); if (!found) fail(`no task ${t}`); return found; };
  if (again(x.kinds.map(k => k.id))) fail('two kinds have the same id'); if (again(x.tasks.map(t => t.id))) fail('two tasks have the same id'); if (again(x.cases.map(c => c.id))) fail('two cases have the same id'); if (!x.cases.length) fail('there is no case');
  if ([x.focus, ...Object.values(x.model), ...x.kinds.map(k => k.rules), ...x.tasks.flatMap(t => [t.tokens, t.seconds]), ...x.cases.map(c => c.tokens)].some(n => !Number.isInteger(n) || n < 1)) fail('tokens and seconds are whole numbers above 0');
  if (![x.request, ...x.kinds.map(k => k.label), ...x.tasks.map(t => t.label), ...x.cases.map(c => c.label)].every(t => t.trim())) fail('a text is empty');
  if (x.focus - x.kinds.length + 1 < 1) fail(`with the rules of ${x.kinds.length} kinds a call has no room for a task`);
  for (const t of x.tasks) { if (t.kind && !x.kinds.some(k => k.id === t.kind)) fail(`task ${t.id}: no kind ${t.kind}`); if (t.needs) known(t.needs); }
  for (const [lists, what] of [[x.steps, 'step'], [x.parts, 'part']] as const) {
    if (lists.length < 2 || lists.some(l => !l.length)) fail(`there are at least two ${what}s, and none is empty`); const all = lists.flat(); for (const t of all) { known(t); if (all.indexOf(t) !== all.lastIndexOf(t)) fail(`${t} is in two ${what}s`); }
  }
  for (const [i, list] of x.steps.entries()) for (const [k, t] of list.entries()) { const needs = x.tasks.find(j => j.id === t)?.needs; if (needs && ![...x.steps.slice(0, i).flat(), ...list.slice(0, k)].includes(needs) && x.steps.flat().includes(needs)) fail(`step ${i + 1}: ${t} needs ${needs}, which comes later`); }
  for (const c of x.cases) {
    const by = `case ${c.id}: `; if (!c.kinds.length || !c.tasks.length || again(c.tasks)) fail(`${by}it has a kind and tasks, each once`); for (const k of c.kinds) if (!x.kinds.some(j => j.id === k)) fail(`${by}no kind ${k}`);
    for (const [i, t] of c.tasks.entries()) { const found = known(t); if (found?.kind && !c.kinds.includes(found.kind)) fail(`${by}${t} is of a kind that the case is not`); if (found?.needs && !c.tasks.slice(0, i).includes(found.needs)) fail(`${by}${t} needs ${found.needs}, which is not there before it`); }
    for (const t of c.slips ?? []) if (!c.tasks.includes(t)) fail(`${by}${t} slips, and is not one of its tasks`);
  }
  for (const t of x.tasks) if (!x.cases.some(c => c.tasks.includes(t.id))) fail(`no case has the task ${t.id}`);
  return problems;
}
export function patternProblems(x: PatternExplorer): string[] {
  const problems = patternDataProblems(x); if (!x.cases.some(c => c.id === x.case)) problems.push(`no case ${x.case}`); if (unique(x.offered).length !== x.offered.length || x.offered.length < 2) problems.push('there are at least two patterns to choose from'); if (!x.offered.includes(x.pattern)) problems.push(`${x.pattern} is not offered`);
  if (problems.length) return problems;
  return x.cases.filter(c => !x.offered.some(p => patternRun(x, p, c.id).right)).map(c => `case ${c.id}: none of the patterns does it`);
}
