/*
 * AE1 `cost` (docs/curriculum/AG0_AGENT_CAPABILITY.md §5), AG23: every call of a model and every call of a tool in one task, and what they come to in points
 * (what is paid) and in seconds (what is waited for). The steps of a task, the sizes and the prices are the lesson's own (示意資料): no model was asked.
 * A call reads everything said so far, writes what its step writes, and then the tools of the step run. The same arithmetic as src/lib/llm/context.ts's
 * cache: what is the same from the very beginning of the last request to that model, and still alive, is read at a lower price; the rest is written.
 * Money is points for 1,000 tokens, rounded to a whole point for each call; time is milliseconds for 1,000 tokens, rounded to 0.1 second for each call.
 */
export type Tier = 'big' | 'small';
export const TIERS: readonly Tier[] = ['big', 'small'];
/** Which model does a step: all big, all small, or small for the easy steps and big for the hard ones. */
export type Pick = 'big' | 'mixed' | 'small';
export const PICKS: readonly Pick[] = ['big', 'mixed', 'small'];
export const PICK_WORDS: Readonly<Record<Pick, string>> = { big: '每一步都用大模型', mixed: '簡單的步驟用小模型，難的用大模型', small: '每一步都用小模型' };
export const TOOLS_WORDS = { parallel: '同時執行', serial: '一個一個執行' } as const;
export const TIER_WORDS: Readonly<Record<Tier, string>> = { big: '大模型', small: '小模型' };
/** `input`, `output`: points for 1,000 tokens. `read`, `cached`, `write`: milliseconds for 1,000 tokens read, read from the cache, and written. */
export interface CostTier { label: string; price: { input: number; output: number }; speed: { read: number; cached: number; write: number } }
/** `base`: the tokens of the instructions and the tools' descriptions; `read`, `write`: percent of an input token's price for a token read from the cache and for one written to it; `ttl`: seconds the cache lives, from the start of the last request that used it. */
export interface CostModel { base: number; read: number; write: number; ttl: number; tiers: Readonly<Record<Tier, CostTier>> }
/** `tokens`: what it gives back, and what is read from then on; `parallel`: it can run at the same time as the other tools of the step. */
export interface CostTool { id: string; label: string; seconds: number; tokens: number; parallel: boolean }
/** `writes`: what the model writes at this step; `hard`: a small model gets it wrong. */
export interface CostStep { id: string; label: string; writes: number; tools: readonly string[]; hard?: boolean }
export interface CostCase { id: string; label: string; /** Tokens of what was asked. */ request: number; steps: readonly CostStep[] }
export interface CostData { request: string; model: CostModel; tools: readonly CostTool[]; cases: readonly CostCase[] }
export interface CostSettings { cache: boolean; pick: Pick; tools: keyof typeof TOOLS_WORDS; /** When a small model got a step wrong, the program finds out at the end and does it again with the big one. */ check: boolean; /** Calls of a model, at most. */ rounds: number; /** Points, at most. */ budget: number }
export type CostSwitch = 'cache' | 'pick' | 'tools' | 'check' | 'limits';
export interface CostExplorer extends CostData { view: 'cost'; id: string; title: string; description: string; case: string; settings: CostSettings; switches: readonly CostSwitch[]; rounds: readonly number[]; budgets: readonly number[] }

export type CostEnd = 'right' | 'wrong' | 'rounds' | 'budget';
export const END_WORDS: Readonly<Record<CostEnd, string>> = { right: '做完，答案正確', wrong: '做完，但答案是錯的', rounds: '到了回合上限，沒做完', budget: '到了預算上限，沒做完' };
/** `at`, `read`, `write`, `wait`: milliseconds; `redo`: made again, after the check found a wrong step. */
export interface CostCall { step: string; tier: Tier; input: number; cached: number; output: number; cost: number; at: number; read: number; write: number; wait: number; redo: boolean; tools: readonly string[] }
export interface CostRun {
  calls: CostCall[]; end: CostEnd; /** The step that was not done, when a limit stopped the task. */ stoppedAt?: string; /** The first step a small model got wrong. */ wrongAt?: string; /** Calls that were made again. */ redone: number;
  input: number; cached: number; output: number; cost: number; read: number; write: number; wait: number; ms: number;
}

const sum = (list: readonly number[]) => list.reduce((a, b) => a + b, 0), whole = (n: number) => Number.isInteger(n) && n > 0, tenth = (ms: number) => Math.round(ms / 100) * 100;
const caseOf = (x: CostData, id: string) => { const c = x.cases.find(k => k.id === id); if (!c) throw new Error(`no case ${id}`); return c; };
interface Seg { key: string; tokens: number }

export function costRun(x: CostData, id: string, s: CostSettings): CostRun {
  const c = caseOf(x, id), m = x.model, calls: CostCall[] = [], marks: Seg[][] = [], seen = new Map<Tier, { keys: string[]; at: number }>();
  let history: Seg[] = [{ key: 'base', tokens: m.base }, { key: 'request', tokens: c.request }], now = 0, spent = 0, attempt = 0, from = 0, redo = false, wrong = -1, first: string | undefined, end: CostEnd | undefined, stoppedAt: string | undefined;
  while (!end) {
    for (let i = from; i < c.steps.length && !end; i++) {
      const step = c.steps[i], tier: Tier = redo || s.pick === 'big' ? 'big' : s.pick === 'small' ? 'small' : step.hard ? 'big' : 'small', model = m.tiers[tier];
      if (!redo) marks[i] = history;
      const keys = history.map(h => h.key), input = sum(history.map(h => h.tokens)), entry = s.cache ? seen.get(tier) : undefined;
      let hit = 0; if (entry && now - entry.at <= m.ttl * 1000) { let k = 0; while (k < keys.length && keys[k] === entry.keys[k]) k++; hit = sum(history.slice(0, k).map(h => h.tokens)); }
      const fresh = input - hit, cost = Math.round((fresh * model.price.input * (s.cache ? m.write : 100) + hit * model.price.input * m.read + step.writes * model.price.output * 100) / 100000);
      if (calls.length >= s.rounds) { end = 'rounds'; stoppedAt = step.id; break; }
      if (spent + cost > s.budget) { end = 'budget'; stoppedAt = step.id; break; }
      const used = step.tools.map(t => x.tools.find(k => k.id === t)!), together = sum(used.filter(t => !t.parallel).map(t => t.seconds)) + Math.max(0, ...used.filter(t => t.parallel).map(t => t.seconds)), wait = (s.tools === 'parallel' ? together : sum(used.map(t => t.seconds))) * 1000;
      const read = tenth(fresh * model.speed.read / 1000 + hit * model.speed.cached / 1000), write = tenth(step.writes * model.speed.write / 1000);
      calls.push({ step: step.id, tier, input, cached: hit, output: step.writes, cost, at: now, read, write, wait, redo, tools: step.tools }); spent += cost;
      if (s.cache) seen.set(tier, { keys, at: now });
      now += read + write + wait;
      if (tier === 'small' && step.hard) { wrong = wrong < 0 ? i : wrong; first ??= step.id; }
      history = [...history, { key: `w${attempt}.${i}`, tokens: step.writes }, ...used.map(t => ({ key: `t${attempt}.${i}.${t.id}`, tokens: t.tokens }))];
    }
    if (end) break;
    // The program looks at the answer: a wrong step is done again, and every step after it, with the big model.
    if (wrong >= 0 && s.check) { attempt++; redo = true; from = wrong; history = marks[wrong]; wrong = -1; } else end = wrong >= 0 ? 'wrong' : 'right';
  }
  return { calls, end, ...stoppedAt ? { stoppedAt } : {}, ...first ? { wrongAt: first } : {}, redone: calls.filter(k => k.redo).length, input: sum(calls.map(k => k.input)), cached: sum(calls.map(k => k.cached)), output: sum(calls.map(k => k.output)),
    cost: sum(calls.map(k => k.cost)), read: sum(calls.map(k => k.read)), write: sum(calls.map(k => k.write)), wait: sum(calls.map(k => k.wait)), ms: now };
}
/** Every case with one set of settings: how many are done right, what all of them cost, and the milliseconds of the slowest. */
export function costTotals(x: CostData, s: CostSettings) { const runs = x.cases.map(c => costRun(x, c.id, s)); return { right: runs.filter(r => r.end === 'right').length, cost: sum(runs.map(r => r.cost)), slowest: Math.max(...runs.map(r => r.ms)) }; }
/** Seconds, to a tenth. */
export const seconds = (ms: number) => ms / 1000;

/** What is wrong with the steps, the tools and the numbers; costProblems adds the explorer around them. */
export function costDataProblems(x: CostData): string[] {
  const problems: string[] = [], fail = (what: string) => { if (!problems.includes(what)) problems.push(what); }, m = x.model, dup = (list: readonly { id: string }[]) => new Set(list.map(k => k.id)).size !== list.length;
  if (dup(x.cases)) fail('two cases have the same id'); if (dup(x.tools)) fail('two tools have the same id'); if (!x.cases.length) fail('there is at least one case');
  if (![x.request, ...Object.values(m.tiers).map(t => t.label), ...x.tools.map(t => t.label), ...x.cases.flatMap(c => [c.label, ...c.steps.map(k => k.label)])].every(t => t.trim())) fail('a text is empty');
  const numbers = [m.base, m.read, m.write, m.ttl, ...Object.values(m.tiers).flatMap(t => [...Object.values(t.price), ...Object.values(t.speed)]), ...x.tools.flatMap(t => [t.seconds, t.tokens]), ...x.cases.flatMap(c => [c.request, ...c.steps.map(k => k.writes)])];
  if (!numbers.every(whole)) fail('tokens, seconds and prices are whole numbers above 0');
  if (!(m.read < 100 && m.write >= 100)) fail('a cache hit costs less than a token read without the cache, and a write costs more');
  if (!(m.tiers.small.price.input < m.tiers.big.price.input && m.tiers.small.price.output < m.tiers.big.price.output && m.tiers.small.speed.read < m.tiers.big.speed.read && m.tiers.small.speed.write < m.tiers.big.speed.write)) fail('the small model is cheaper and faster than the big one');
  for (const c of x.cases) {
    if (!c.steps.length) { fail(`case ${c.id} has no step`); continue; }
    if (dup(c.steps)) fail(`two steps of case ${c.id} have the same id`);
    for (const k of c.steps) for (const t of k.tools) if (!x.tools.some(j => j.id === t)) fail(`case ${c.id}: step ${k.id}: no tool ${t}`);
    if (c.steps.at(-1)!.tools.length) fail(`the last step of case ${c.id} uses a tool: nobody reads what it gives back`);
  }
  return problems;
}
const LOOSE: CostSettings = { cache: false, pick: 'big', tools: 'parallel', check: true, rounds: Infinity, budget: Infinity };
export function costProblems(x: CostExplorer): string[] {
  const problems = costDataProblems(x), on = (s: CostSwitch) => x.switches.includes(s), { settings: set } = x;
  if (new Set(x.switches).size !== x.switches.length) problems.push('a switch is offered twice'); if (!x.cases.some(c => c.id === x.case)) problems.push(`no case ${x.case}`);
  if (!PICKS.includes(set.pick) || !(set.tools in TOOLS_WORDS) || typeof set.cache !== 'boolean' || typeof set.check !== 'boolean') problems.push('the start setting is not one that is offered');
  if (!x.rounds.includes(set.rounds)) problems.push(`rounds ${set.rounds} is not offered`); if (!x.budgets.includes(set.budget)) problems.push(`budget ${set.budget} is not offered`);
  if (on('limits')) { if (x.rounds.length < 2) problems.push('the switch limits needs two rounds'); if (x.budgets.length < 2) problems.push('the switch limits needs two budgets'); }
  if (!x.rounds.every(whole) || !x.budgets.every(whole)) problems.push('rounds and budgets are whole numbers above 0');
  if (problems.length) return problems;
  const run = (id: string, more: Partial<CostSettings> = {}) => costRun(x, id, { ...LOOSE, ...more }), each = (f: (id: string) => boolean) => x.cases.some(c => f(c.id));
  if (on('cache')) {
    if (!each(id => run(id, { cache: true }).cost > run(id).cost)) problems.push('no case in which the cache costs more'); if (!each(id => run(id, { cache: true }).cost < run(id).cost)) problems.push('no case in which the cache costs less');
  }
  if (on('tools') && !each(id => run(id).ms < run(id, { tools: 'serial' }).ms)) problems.push('no case in which tools at the same time are faster');
  if (on('pick')) {
    if (!each(id => run(id, { pick: 'small', check: false }).end === 'wrong')) problems.push('no case in which a small model gets a step wrong');
    if (!each(id => run(id, { pick: 'small' }).end === 'right' && run(id, { pick: 'small' }).cost > run(id).cost)) problems.push('no case in which a small model with a check costs more than the big one');
    if (x.cases.some(c => run(c.id, { pick: 'small' }).end !== 'right' || run(c.id, { pick: 'mixed', check: false }).end !== 'right')) problems.push('a check, or small for the easy steps only, leaves a case wrong');
  }
  if (on('limits')) {
    const stops = (more: Partial<CostSettings>) => each(id => run(id).end === 'right' && run(id, more).end !== 'right');
    if (!stops({ rounds: Math.min(...x.rounds) })) problems.push('the smallest rounds stops nothing'); if (!stops({ budget: Math.min(...x.budgets) })) problems.push('the smallest budget stops nothing');
    if (each(id => run(id).end === 'right' && run(id, { rounds: Math.max(...x.rounds), budget: Math.max(...x.budgets) }).end !== 'right')) problems.push('the most rounds and the biggest budget still stop a case');
  }
  return problems;
}

/** What an exercise may ask of a cost explorer; `settings`: what is changed from its start. */
interface OfCost { explorer: string; case: string; settings?: Partial<CostSettings> }
export type CostQuery =
  /** Whole numbers, except the seconds (to a tenth) and what stops it (words). */
  | ({ of: 'cost-calls' | 'cost-input' | 'cost-cached' | 'cost-output' | 'cost-cost' | 'cost-redone' | 'cost-seconds' | 'cost-read' | 'cost-write' | 'cost-wait' | 'cost-end' | 'cost-stop' } & OfCost)
  /** One call, counted from 1: its model, what it reads, what part of that is from the cache, and what it costs. */
  | ({ of: 'cost-call-tier' | 'cost-call-input' | 'cost-call-cached' | 'cost-call-cost'; call: number } & OfCost)
  /** All the cases: how many are done right, and what they cost together. */
  | { of: 'cost-right' | 'cost-total'; explorer: string; settings?: Partial<CostSettings> };
export function costValue(q: CostQuery, x: CostExplorer): string | number {
  const set = { ...x.settings, ...q.settings };
  if (q.settings?.rounds !== undefined && !x.rounds.includes(q.settings.rounds)) throw new Error(`rounds ${q.settings.rounds} is not offered by ${q.explorer}`); if (q.settings?.budget !== undefined && !x.budgets.includes(q.settings.budget)) throw new Error(`budget ${q.settings.budget} is not offered by ${q.explorer}`);
  if (q.of === 'cost-right' || q.of === 'cost-total') return costTotals(x, set)[q.of === 'cost-right' ? 'right' : 'cost'];
  const of = q as Extract<CostQuery, { case: string }>, run = costRun(x, of.case, set);
  if (q.of === 'cost-end') return END_WORDS[run.end]; if (q.of === 'cost-stop') return run.stoppedAt ? x.cases.find(c => c.id === of.case)!.steps.find(k => k.id === run.stoppedAt)!.label : '沒有停';
  if (q.of === 'cost-seconds') return seconds(run.ms); if (q.of === 'cost-read' || q.of === 'cost-write' || q.of === 'cost-wait') return seconds(run[q.of.slice(5) as 'read' | 'write' | 'wait']);
  if (q.of.startsWith('cost-call-')) {
    const call = run.calls[(q as { call: number }).call - 1]; if (!call) throw new Error(`no call ${(q as { call: number }).call}`);
    return q.of === 'cost-call-tier' ? TIER_WORDS[call.tier] : call[q.of.slice(10) as 'input' | 'cached' | 'cost'];
  }
  return q.of === 'cost-calls' ? run.calls.length : run[q.of.slice(5) as 'input' | 'cached' | 'output' | 'cost' | 'redone'];
}

/** A design: the settings are chosen, every case is done, and they all have to come out right, for so many points in all and in so many seconds for the slowest. */
export interface CostDesign { data: CostData; rounds: readonly number[]; budgets: readonly number[]; cost: number; seconds: number }
const YES_NO = (yes: string, no: string) => [{ value: 'yes', label: yes }, { value: 'no', label: no }];
export function costFields(t: CostDesign): { id: string; label: string; options: { value: string; label: string }[] }[] {
  return [{ id: 'cache', label: '提示快取', options: YES_NO('開', '關') }, { id: 'pick', label: '用哪一種模型', options: PICKS.map(value => ({ value, label: PICK_WORDS[value] })) },
    { id: 'tools', label: '同一步的工具', options: (Object.keys(TOOLS_WORDS) as (keyof typeof TOOLS_WORDS)[]).map(value => ({ value, label: TOOLS_WORDS[value] })) }, { id: 'check', label: '答案出來以後', options: YES_NO('程式核對，錯了重做', '不核對') },
    { id: 'rounds', label: '最多呼叫模型幾次', options: t.rounds.map(v => ({ value: String(v), label: `${v} 次` })) }, { id: 'budget', label: '每一件任務最多花多少點', options: t.budgets.map(v => ({ value: String(v), label: `${v.toLocaleString('en-US')} 點` })) }];
}
export function costFaults(t: CostDesign, said: (key: string) => string): string[] {
  const missing = costFields(t).filter(f => !said(f.id)); if (missing.length) return missing.map(f => `還沒有選「${f.label}」。`);
  const set: CostSettings = { cache: said('cache') === 'yes', pick: said('pick') as Pick, tools: said('tools') as CostSettings['tools'], check: said('check') === 'yes', rounds: Number(said('rounds')), budget: Number(said('budget')) };
  const runs = t.data.cases.map(c => ({ c, run: costRun(t.data, c.id, set) })), total = sum(runs.map(r => r.run.cost)), slowest = Math.max(...runs.map(r => r.run.ms)), n = (v: number) => v.toLocaleString('en-US');
  return [...runs.filter(r => r.run.end !== 'right').map(({ c, run }) => `「${c.label}」${END_WORDS[run.end]}${run.stoppedAt ? `（停在「${c.steps.find(k => k.id === run.stoppedAt)!.label}」）` : ''}。`),
    ...total > t.cost ? [`全部的任務共花 ${n(total)} 點，超過 ${n(t.cost)} 點。`] : [], ...slowest > t.seconds * 1000 ? [`最慢的一件要 ${seconds(slowest)} 秒，超過 ${t.seconds} 秒。`] : []];
}
/** What is wrong with a design: the data, and what it asks for. */
export function costDesignProblems(t: CostDesign): string[] {
  const problems = costDataProblems(t.data); if (problems.length) return problems;
  if (!t.rounds.length || !t.budgets.length || ![...t.rounds, ...t.budgets, t.cost, t.seconds].every(whole)) problems.push('rounds, budgets, points and seconds are whole numbers above 0, with something to choose from'); return problems;
}
