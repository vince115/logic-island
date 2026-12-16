import { checkSchema, schemaProblems, type Schema } from '@/lib/llm/schema-check';
import { holds, isFrom, perform, type Act, type Args, type Cell, type Found, type Goal, type Value, type World } from './run';

/*
 * AE1 `calls` (docs/curriculum/AG0_AGENT_CAPABILITY.md §5), AG03: the round trips of a conversation with tools. The model asks for tools, several
 * at once if it wants; the program checks each request against the tool's schema, runs it, and sends every result back under the request's own id.
 * The model is the lesson's table of turns, read from the top, so the same settings always give the same conversation (示意資料). What a tool
 * finds, what is refused and whether the task was done are worked out, never written down.
 */
/** Whether the model has to use a tool in its first answer: it decides, it has to, or it has none. */
export type Mode = 'auto' | 'any' | 'none';
export interface Settings {
  mode: Mode; /** The requests of one turn run at the same time. */ together: boolean; /** They are checked before they run. */ check: boolean;
  /** An error goes back to the model; otherwise the program stops at it. */ tell: boolean;
}
export type Switch = keyof Settings;
export const MODE_WORDS: Readonly<Record<Mode, string>> = { auto: '由模型決定', any: '一定要用工具', none: '不給工具' };
export interface CallTool { name: string; description: string; parameters: Schema; act: Act; seconds: number }
/** One request of the model. `key` is the lesson's name for it; a value may be a field of the first row an earlier request gave. */
export interface Ask { key: string; tool: string; args: Readonly<Record<string, Value>> }
/** new: not asked yet; done: it gave or changed something; empty: it found nothing; refused: it was not run; failed: the tool said no. */
export type Got = 'new' | 'done' | 'empty' | 'refused' | 'failed';
export const GOT_WORDS: Readonly<Record<Exclude<Got, 'new'>, string>> = { done: '完成', empty: '沒有找到', refused: '沒有執行', failed: '工具失敗' };
export type CallFact = { ask: string; is: Got } | { ask: string; field: string; value: Cell };
/** What the model does when all of `when` holds: it asks for tools, or says something and ends. */
export interface Turn { when: readonly CallFact[]; thought: string; asks?: readonly Ask[]; say?: string; /** Said without having looked anything up. */ guess?: true }
export interface CallsCase {
  id: string; label: string; /** What the user writes. */ text: string; /** What has to be true at the end, in words. */ wants: string;
  goals: readonly Goal[]; /** The requests that must have an answer before the model ends. */ knows: readonly string[];
  turns: readonly Turn[]; /** When it has to use a tool and would not have. */ forced?: { thought: string; asks: readonly Ask[] }; /** What it says when it has no tools. */ without: string;
}
export interface CallsExplorer {
  view: 'calls'; id: string; title: string; description: string;
  world: World; tools: readonly CallTool[]; cases: readonly CallsCase[]; /** One answer of the model. */ modelSeconds: number; /** The most answers of the model. */ most: number;
  case: string; settings: Settings; /** The settings a learner may change here. */ switches: readonly Switch[];
}

export interface Request { id: string; key: string; tool: string; args: Args }
export interface Answer { /** The id of the request it answers. */ id: string; key: string; status: Exclude<Got, 'new'>; rows: Found[]; error?: string; /** Seconds after the turn's requests were sent. */ at: number }
export interface Round { thought: string; requests: Request[]; /** As they came back. */ answers: Answer[]; say?: string; guess?: true }
/** said: the model ended it; broke: the program stopped at an error; most: the limit. */
export type CallsEnd = 'said' | 'broke' | 'most';
export const CALLS_END_WORDS: Readonly<Record<CallsEnd, string>> = { said: '模型回答了使用者', broke: '程式遇到錯誤就停了', most: '到達次數上限' };
export interface CallsRun { rounds: Round[]; end: CallsEnd; done: boolean; world: World; /** Answers of the model. */ models: number; /** Requests that were run. */ ran: number; refused: number; seconds: number }

/** `used` gathers the turns that were taken, for callsProblems. */
export function callsRun(x: CallsExplorer, id: string, changed: Partial<Settings> = {}, used?: Set<Turn>): CallsRun {
  const c = x.cases.find(k => k.id === id); if (!c) throw new Error(`no case ${id}`);
  const set = { ...x.settings, ...changed }, got = new Map<string, Answer>(), rounds: Round[] = []; let world = x.world, asked = 0, seconds = 0, end: CallsEnd = 'most';
  const is = (f: CallFact) => { const a = got.get(f.ask); return 'field' in f ? a?.rows[0]?.[f.field] === f.value : f.is === (a?.status ?? 'new'); };
  const valueOf = (v: Value): Cell => { if (!isFrom(v)) return v; const cell = got.get(v.from)?.rows[0]?.[v.field]; if (cell === undefined) throw new Error(`no ${v.field} in what ${v.from} gave`); return cell; };
  while (rounds.length < x.most) {
    seconds += x.modelSeconds;
    if (set.mode === 'none') { rounds.push({ thought: '這次沒有工具可以用。', requests: [], answers: [], say: c.without }); end = 'said'; break; }
    const turn = c.turns.find(t => t.when.every(is)); if (!turn) throw new Error(`case ${id}: no turn fits after ${rounds.length} answers`);
    const now = set.mode === 'any' && !rounds.length && !turn.asks && c.forced ? c.forced : turn; if (now === turn) used?.add(turn);
    if (!now.asks) { rounds.push({ thought: now.thought, requests: [], answers: [], say: turn.say, ...turn.guess && { guess: true } }); end = 'said'; break; }
    const requests = now.asks.map(a => ({ id: `call_${++asked}`, key: a.key, tool: a.tool, args: Object.fromEntries(Object.entries(a.args).map(([k, v]) => [k, valueOf(v)])) }));
    let clock = 0;
    const answers = requests.map(({ id, key, tool: name, args }): Answer => {
      const tool = x.tools.find(t => t.name === name), faults = tool && set.check ? checkSchema(tool.parameters, args) : [];
      if (!tool || faults.length) return { id, key, status: 'refused', rows: [], error: tool ? faults.map(f => `${f.path}：${f.message}`).join('；') : `沒有 ${name} 這個工具`, at: set.together ? 0 : clock };
      const { world: after, result } = perform(world, tool.act, args); world = after; clock += tool.seconds;
      const at = set.together ? tool.seconds : clock;
      return result.ok ? { id, key, status: result.rows.length ? 'done' : 'empty', rows: result.rows, at } : { id, key, status: 'failed', rows: [], error: result.error, at };
    });
    for (const a of answers) got.set(a.key, a);
    // Run together, the quickest is back first; two that take as long stay in the order they were asked.
    rounds.push({ thought: now.thought, requests, answers: [...answers].sort((a, b) => a.at - b.at) });
    seconds += Math.max(0, ...answers.map(a => a.at));
    if (!set.tell && answers.some(a => a.error !== undefined)) { end = 'broke'; break; }
  }
  const all = rounds.flatMap(r => r.answers), refused = all.filter(a => a.status === 'refused').length;
  const done = end === 'said' && c.goals.every(g => holds(world, g)) && c.knows.every(k => ['done', 'empty'].includes(got.get(k)?.status ?? 'new'));
  return { rounds, end, done, world, models: rounds.length, ran: all.length - refused, refused, seconds };
}

const MODES: readonly Mode[] = ['auto', 'any', 'none'], BOTH = [true, false] as const;
/** Every way the settings can stand. */
const everySetting = (): Settings[] => MODES.flatMap(mode => BOTH.flatMap(together => BOTH.flatMap(check => BOTH.map(tell => ({ mode, together, check, tell })))));
const numbersIn = (text: string) => text.match(/\d+(?:\.\d+)?/g) ?? [];
/** The tables a tool looks at, besides the one it adds to. */
const reads = (a: Act) => a.kind === 'find' ? [a.table] : [...a.kind === 'set' ? [a.table] : [], ...(a.needs ?? []).map(n => n.table)];
export const MAX_CALL_CASES = 8;
export function callsProblems(x: CallsExplorer): string[] {
  const problems: string[] = [], fail = (what: string) => { if (!problems.includes(what)) problems.push(what); }, twice = (list: readonly string[]) => list.find((v, i) => list.indexOf(v) !== i), tables = Object.keys(x.world);
  const table = (name: string) => { if (!tables.includes(name)) fail(`no table ${name}`); };
  if (twice(x.tools.map(t => t.name))) fail('two tools have the same name'); if (twice(x.cases.map(c => c.id))) fail('two cases have the same id'); if (twice(x.switches)) fail('a switch is offered twice');
  if (x.cases.length < 2 || x.cases.length > MAX_CALL_CASES) fail(`there are at least 2 cases, and at most ${MAX_CALL_CASES}`);
  if (!x.cases.some(c => c.id === x.case)) fail(`no case ${x.case}`);
  if ([x.modelSeconds, x.most, ...x.tools.map(t => t.seconds)].some(n => !Number.isInteger(n) || n < 1)) fail('seconds and the limit are whole numbers above 0');
  for (const t of x.tools) {
    const { type, properties = {}, required = [], additionalProperties } = t.parameters, a = t.act;
    for (const p of schemaProblems(t.parameters, t.name)) fail(p);
    if (!/^[a-zA-Z0-9_-]{1,64}$/.test(t.name)) fail(`${t.name} is no name for a tool`); if (!t.description.trim()) fail(`${t.name} has no description`);
    if (type !== 'object' || additionalProperties !== false) fail(`${t.name} takes parameters it does not know`);
    const needs = a.kind === 'find' ? Object.values(a.by) : [...a.kind === 'set' ? [a.row] : [], ...Object.values(a.put).flatMap(v => typeof v === 'object' ? [v.param] : []), ...(a.needs ?? []).map(n => n.row)];
    for (const n of needs) if (!Object.hasOwn(properties, n) || !required.includes(n)) fail(`${t.name} needs ${n}, which its schema does not ask for`);
    table(a.table); if (a.kind !== 'find') for (const n of a.needs ?? []) { table(n.table); if (!n.error.trim()) fail(`${t.name} refuses without a reason`); }
  }
  for (const c of x.cases) {
    const at = (what: string) => fail(`case ${c.id}: ${what}`), groups = [...c.turns.flatMap(t => t.asks ? [t.asks] : []), ...c.forced ? [c.forced.asks] : []], keys = groups.flat().map(a => a.key), again = twice(keys);
    const known = (key: string) => { if (!keys.includes(key)) at(`no request ${key}`); };
    if (![c.label, c.text, c.wants, c.without, ...c.turns.map(t => t.thought), c.forced?.thought ?? '-'].every(t => t.trim())) at('has an empty text');
    if (!c.goals.length && !c.knows.length) at('has no goal'); if (again) at(`two requests are called ${again}`);
    for (const g of c.goals) table(g.table); c.knows.forEach(known);
    for (const t of c.turns) { for (const f of t.when) known(f.ask); if (!!t.asks?.length === (t.say !== undefined)) at('a turn asks or ends, not both'); if (t.guess && t.asks) at('a guess ends the conversation'); }
    const first = c.turns.find(t => t.when.every(f => 'is' in f && f.is === 'new'));
    if (first && !first.asks && !c.forced) at('says nothing of what it asks when it has to'); if (first?.asks && c.forced) at('asks by itself, so nothing has to force it');
    for (const asks of groups) for (const a of asks) {
      const tool = x.tools.find(t => t.name === a.tool);
      for (const v of Object.values(a.args)) if (isFrom(v)) { known(v.from); if (asks.some(b => b.key === v.from)) at(`${a.key} needs ${v.from}, which is asked in the same turn`); }
      for (const b of asks) { const other = x.tools.find(t => t.name === b.tool); if (a !== b && tool && other && other.act.kind !== 'find' && reads(tool.act).includes(other.act.table)) at(`${a.key} reads ${other.act.table}, which ${b.key} changes in the same turn`); }
    }
  }
  if (problems.length) return problems;
  const used = new Set<Turn>(), outcome = (r: CallsRun) => JSON.stringify([r.end, r.done, r.seconds, r.rounds]);
  try {
    for (const c of x.cases) for (const s of everySetting()) {
      const r = callsRun(x, c.id, s, used), last = r.rounds.at(-1)!, answers = r.rounds.flatMap(k => k.answers);
      if (r.end === 'most') { fail(`case ${c.id} does not end within ${x.most} answers`); continue; }
      const given = new Set([...numbersIn(c.text), ...numbersIn(JSON.stringify(answers.map(a => [a.rows, a.error])))]);
      if (last.guess) { if (answers.length) fail(`case ${c.id}: "${last.say}" is no guess, it has results`); }
      else for (const n of numbersIn(last.say ?? '')) if (!given.has(n)) fail(`case ${c.id}: the answer says ${n}, which nobody gave the model`);
    }
    for (const c of x.cases) for (const [i, t] of c.turns.entries()) if (!used.has(t)) fail(`case ${c.id}: turn ${i + 1} is never used`);
    for (const s of x.switches) if (!x.cases.some(c => new Set((s === 'mode' ? MODES : BOTH).map(v => outcome(callsRun(x, c.id, { [s]: v })))).size > 1)) fail(`the switch ${s} changes nothing`);
  } catch (error) { fail((error as Error).message); }
  return problems;
}
