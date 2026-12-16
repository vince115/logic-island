import { holds, isFrom, perform, toolProblems, type Args, type Cell, type CompareExplorer, type Goal, type Result, type Tool, type Value, type World } from './run';

/*
 * AE1 `loop` (docs/curriculum/AG0_AGENT_CAPABILITY.md §5), AG05 and AG06: the model thinks and uses one tool, looks at what came back, and thinks
 * again, until it answers or the program stops it. The model is the lesson's table of rules, read from the top, so the same settings always give
 * the same run (示意資料). A rule may have a slip: the wrong step this model takes there until a learner puts that round right. What a tool finds,
 * the tokens, why a run ends and whether its answer is true are worked out, never written down.
 */
export interface Move { thought: string; /** `key` is the lesson's name for the request; a value may be a field of the first row an earlier one gave. */ call?: { key: string; tool: string; args: Readonly<Record<string, Value>> }; say?: string; /** What the sentence claims, to hold against `truth`. */ answer?: Value }
/** About the last request of that name; which request came last; whether the program has sent an answer back. */
export type LoopFact = { ask: string; is: 'new' | 'done' | 'empty' | 'failed' } | { ask: string; field: string; value: Cell } | { last: string } | { told: true };
export interface LoopRule { when: readonly LoopFact[]; move: Move; slip?: Move }
export interface LoopCase {
  id: string; label: string; /** What the user writes. */ text: string; /** What has to be true at the end, in words. */ wants: string;
  /** In the tables, which the program can see. */ goals?: readonly Goal[]; /** What the program says when they are not there yet. */ missing?: string;
  /** The right answer, which the program does not know: a cell of the tables, or written down. */ truth?: Cell | { table: string; row: string; field: string };
  /** It is never done: that is what the case shows. */ never?: true;
  /** Asked once, without tools. */ once: { thought: string; say: string; answer?: Cell }; rules: readonly LoopRule[];
}
/** Whether a step and its result have been there before: nobody looks, the last one, any one. */
export type Same = 'no' | 'last' | 'any';
export const SAME_WORDS: Readonly<Record<Same, string>> = { no: '不檢查', last: '和上一次比', any: '和前面每一次比' };
export interface LoopSettings {
  /** Asked once without tools, or round after round. */ way: 'once' | 'loop'; /** The most answers of the model. */ most: number;
  /** The program stops at a step that has been there with the same result. */ same: Same; /** It looks at the tables before it believes that the work is done. */ check: boolean;
  /** The round that is put right, from 1; 0 for none. */ fix: number;
}
export type LoopSwitch = keyof LoopSettings;
export interface LoopData {
  world: World; tools: readonly Tool[]; cases: readonly LoopCase[];
  /** Tokens: a question without tools, one with their descriptions, what the model writes each time, what the program says. */ model: { plain: number; base: number; output: number; note: number; seconds: number };
  settings: LoopSettings; limits: readonly number[];
}
export interface LoopExplorer extends LoopData {
  view: 'loop'; id: string; title: string; description: string; case: string; /** The settings a learner may change here. */ switches: readonly LoopSwitch[]; /** The list of messages is shown too. */ messages?: true;
}
/** What content.agents.runs holds. */
export type AnyRunExplorer = CompareExplorer | LoopExplorer;

export interface LoopRound {
  thought: string; call?: { id: string; tool: string; args: Args }; seen?: Result; say?: string; /** What the program says to an answer it does not accept. */ note?: string;
  /** The model takes its wrong step here. */ slip: boolean; /** It would have, but was put right. */ fixed: boolean; /** What it would have thought. */ was?: string; input: number; output: number;
}
/** said: the model ended it; same: it did again what it had done; most: the limit. */
export type LoopEnd = 'said' | 'same' | 'most';
export const LOOP_END_WORDS: Readonly<Record<LoopEnd, string>> = { said: '模型給了答案', same: '做了重複的事，程式停下來', most: '到達次數上限' };
export interface LoopRun { rounds: LoopRound[]; end: LoopEnd; answer: Cell | undefined; /** The tables say so, whoever ended it; an answer has to be given and right. */ done: boolean; world: World; /** Answers of the model. */ models: number; tools: number; tokens: number; seconds: number }

export const truthOf = (world: World, t: NonNullable<LoopCase['truth']>): Cell | undefined => typeof t === 'object' ? world[t.table]?.[t.row]?.[t.field] : t;
const caseOf = (x: LoopData, id: string) => { const c = x.cases.find(k => k.id === id); if (!c) throw new Error(`no case ${id}`); return c; };
/** `used` gathers the rules that were taken, for loopProblems. */
export function loopRun(x: LoopData, id: string, changed: Partial<LoopSettings> = {}, used?: Set<LoopRule>): LoopRun {
  const c = caseOf(x, id), set = { ...x.settings, ...changed }, rounds: LoopRound[] = [], got = new Map<string, Result>(), { base, plain, output, note, seconds: each } = x.model;
  const before: string[] = []; let world = x.world, last = '', told = false, input = base, seconds = 0, end: LoopEnd = 'most', answer: Cell | undefined;
  const over = () => { const tools = rounds.filter(r => r.call).length; return { rounds, end, answer, world, models: rounds.length, tools, tokens: rounds.reduce((n, r) => n + r.input + r.output, 0), seconds, done: (c.goals ?? []).every(g => holds(world, g)) && (c.truth === undefined || answer === truthOf(x.world, c.truth)) }; };
  if (set.way === 'once') { rounds.push({ ...c.once, slip: false, fixed: false, input: plain, output }); end = 'said'; answer = c.once.answer; seconds = each; return over(); }
  const is = (f: LoopFact): boolean => {
    if ('told' in f) return told; if ('last' in f) return last === f.last; const r = got.get(f.ask);
    return 'field' in f ? !!r?.ok && r.rows[0]?.[f.field] === f.value : f.is === (!r ? 'new' : !r.ok ? 'failed' : r.rows.length ? 'done' : 'empty');
  };
  const valueOf = (v: Value): Cell => { if (!isFrom(v)) return v; const r = got.get(v.from), cell = r?.ok ? r.rows[0]?.[v.field] : undefined; if (cell === undefined) throw new Error(`case ${id}: no ${v.field} in what ${v.from} gave`); return cell; };
  while (rounds.length < set.most) {
    const rule = c.rules.find(r => r.when.every(is)); if (!rule) throw new Error(`case ${id}: no rule fits after ${rounds.length} rounds`);
    used?.add(rule); seconds += each;
    const fixed = !!rule.slip && set.fix === rounds.length + 1, move = rule.slip && !fixed ? rule.slip : rule.move, round: LoopRound = { thought: move.thought, slip: !!rule.slip && !fixed, fixed, ...fixed && { was: rule.slip!.thought }, input, output };
    rounds.push(round); input += output;
    if (!move.call) {
      round.say = move.say; answer = move.answer === undefined ? undefined : valueOf(move.answer);
      if (!set.check || !c.missing || c.goals!.every(g => holds(world, g))) { end = 'said'; break; }
      round.note = c.missing; told = true; answer = undefined; input += note; continue;
    }
    const tool = x.tools.find(t => t.name === move.call!.tool); if (!tool) throw new Error(`no tool ${move.call.tool}`);
    const args = Object.fromEntries(Object.entries(move.call.args).map(([k, v]) => [k, valueOf(v)])), { world: after, result } = perform(world, tool.act, args), now = JSON.stringify([tool.name, args, result]);
    round.call = { id: `call_${rounds.filter(r => r.call).length + 1}`, tool: tool.name, args }; round.seen = result;
    world = after; got.set(move.call.key, result); last = move.call.key; input += tool.tokens; seconds += tool.seconds;
    if (set.same === 'any' ? before.includes(now) : set.same === 'last' && before.at(-1) === now) { end = 'same'; break; }
    before.push(now);
  }
  return over();
}
const plainly = (x: LoopData) => ({ way: 'loop', most: Math.max(...x.limits), same: 'no', check: false }) as const;
/** The rounds that make the run come out when they alone are put right, with what the model would have thought there. */
const toFix = (x: LoopData, id: string) => loopRun(x, id, { ...plainly(x), fix: 0 }).rounds.flatMap((_, i) => { const r = loopRun(x, id, { ...plainly(x), fix: i + 1 }); return r.done && r.rounds[i].fixed ? [{ round: i + 1, was: r.rounds[i].was! }] : []; });
/** The wrong step: the first round that has to be put right. */
export const fixedBy = (x: LoopData, id: string): number | undefined => toFix(x, id)[0]?.round;

/** What the program keeps and sends: everything up to a round is read in the next. */
export interface Message { role: 'user' | 'model' | 'tool' | 'program'; /** Of a request and of its result. */ id?: string; round: number; text: string }
export function messagesOf(x: LoopData, id: string, changed: Partial<LoopSettings> = {}): Message[] {
  const list = (args: Args) => Object.entries(args).map(([k, v]) => `${k}=${v}`).join(', '), rows = (r: Result) => r.ok ? r.rows.length ? JSON.stringify(r.rows) : '[]' : r.error;
  return [{ role: 'user', round: 0, text: caseOf(x, id).text }, ...loopRun(x, id, changed).rounds.flatMap((r, i): Message[] => [
    { role: 'model', round: i + 1, text: r.call ? `${r.call.tool}(${list(r.call.args)})` : r.say!, ...r.call && { id: r.call.id } },
    ...r.call ? [{ role: 'tool' as const, id: r.call.id, round: i + 1, text: rows(r.seen!) }] : [], ...r.note !== undefined ? [{ role: 'program' as const, round: i + 1, text: r.note }] : [],
  ])];
}

const BOTH = [true, false] as const;
export const SAMES: readonly Same[] = ['no', 'last', 'any'];
const numbersIn = (text: string) => text.match(/\d+(?:\.\d+)?/g) ?? [];
export const MAX_LOOP_CASES = 8, MAX_LOOP_ROUNDS = 20;
/** What is wrong with the tools, the cases and the limits; loopProblems adds the explorer around them. */
export function loopDataProblems(x: LoopData): string[] {
  const problems: string[] = [], fail = (what: string) => { if (!problems.includes(what)) problems.push(what); }, again = (list: readonly (string | number)[]) => new Set(list).size !== list.length;
  if (again(x.tools.map(t => t.name))) fail('two tools have the same name'); if (again(x.cases.map(c => c.id))) fail('two cases have the same id');
  if (!x.cases.length || x.cases.length > MAX_LOOP_CASES) fail(`there is at least 1 case, and at most ${MAX_LOOP_CASES}`);
  if (!x.limits.length || again(x.limits) || x.limits.some(n => !Number.isInteger(n) || n < 1 || n > MAX_LOOP_ROUNDS)) fail('limits are whole numbers above 0, each once'); if (!x.limits.includes(x.settings.most)) fail(`the limit ${x.settings.most} is not offered`);
  if ([...Object.values(x.model), ...x.tools.flatMap(t => [t.seconds, t.tokens])].some(n => !Number.isInteger(n) || n < 1)) fail('tokens and seconds are whole numbers above 0');
  for (const p of toolProblems(x.world, x.tools)) fail(p);
  for (const c of x.cases) {
    const at = (what: string) => fail(`case ${c.id}: ${what}`), moves = c.rules.flatMap(r => r.slip ? [r.move, r.slip] : [r.move]), keys = new Set(moves.flatMap(m => m.call ? [m.call.key] : [])), known = (key: string) => { if (!keys.has(key)) at(`nothing is called ${key}`); };
    if (![c.label, c.text, c.wants, c.once.thought, c.once.say, c.missing ?? '-', ...moves.flatMap(m => [m.thought, m.say ?? '-'])].every(t => t.trim())) at('has an empty text');
    if (!c.goals?.length && c.truth === undefined) at('needs a goal or a true answer'); if (!!c.goals?.length !== (c.missing !== undefined)) at('has a goal, but nothing for the program to say');
    for (const g of c.goals ?? []) if (!Object.hasOwn(x.world, g.table)) at(`no table ${g.table}`);
    if (c.truth !== undefined && truthOf(x.world, c.truth) === undefined) at('what is true is not in the tables');
    if (c.truth === undefined && c.goals?.length && c.goals.every(g => holds(x.world, g))) at('is done before it starts');
    for (const f of c.rules.flatMap(r => r.when)) { if ('ask' in f) known(f.ask); if ('last' in f) known(f.last); }
    for (const m of moves) {
      if (!!m.call === (m.say !== undefined)) at('a move uses a tool or answers, not both'); for (const v of [...Object.values(m.call?.args ?? {}), ...m.answer === undefined ? [] : [m.answer]]) if (isFrom(v)) known(v.from);
      if (m.say !== undefined && (c.truth !== undefined) !== (m.answer !== undefined)) at(`"${m.say}" needs an answer exactly when there is a true one`);
      const tool = m.call && x.tools.find(t => t.name === m.call!.tool); if (m.call && !tool) at(`no tool ${m.call.tool}`);
      if (m.call && tool && Object.keys(m.call.args).sort().join() !== Object.keys(tool.params).sort().join()) at(`${tool.name} takes ${Object.keys(tool.params).join(', ')}`);
    }
  }
  if (problems.length) return problems;
  const used = new Set<LoopRule>();
  try {
    for (const c of x.cases) {
      const at = (what: string) => fail(`case ${c.id}: ${what}`), runs = x.limits.flatMap(most => SAMES.flatMap(same => BOTH.flatMap(check => Array.from({ length: most + 1 }, (_, fix) => loopRun(x, c.id, { way: 'loop', most, same, check, fix }, used)))));
      for (const r of runs) {
        const given = new Set([...numbersIn(c.text), ...numbersIn(JSON.stringify(r.rounds.map(k => k.seen))), ...typeof c.truth === 'object' ? [] : numbersIn(String(c.truth ?? ''))]);
        for (const n of r.rounds.flatMap(k => numbersIn(k.say ?? ''))) if (!given.has(n)) at(`the answer says ${n}, which nobody gave the model`);
      }
      if (runs.some(r => r.done) === !!c.never) at(c.never ? 'is done, though it says that it never is' : 'is never done, however it is put right, and does not say so');
      for (const [i, r] of c.rules.entries()) if (!used.has(r)) at(`rule ${i + 1} is never used`);
      if (!c.rules.some(r => r.slip)) continue;
      const right = toFix(x, c.id); if (loopRun(x, c.id, { ...plainly(x), fix: 0 }).done) at('its slip does no harm'); else if (!right.length) at('putting one step right does not help'); else if (new Set(right.map(r => r.was)).size > 1) at(`putting right round ${right.map(r => r.round).join(' or ')} helps, so no one step is the wrong one`);
    }
  } catch (error) { fail((error as Error).message); }
  return problems;
}
export function loopProblems(x: LoopExplorer): string[] {
  const problems = loopDataProblems(x); if (new Set(x.switches).size !== x.switches.length) problems.push('a switch is offered twice'); if (!x.cases.some(c => c.id === x.case)) problems.push(`no case ${x.case}`);
  if (problems.length) return problems;
  const values: { [K in LoopSwitch]: readonly LoopSettings[K][] } = { way: ['once', 'loop'], most: x.limits, same: SAMES, check: BOTH, fix: Array.from({ length: Math.max(...x.limits) + 1 }, (_, i) => i) }, outcome = (r: LoopRun) => JSON.stringify([r.end, r.done, r.answer, r.rounds]);
  return x.switches.filter(s => !x.cases.some(c => new Set(values[s].map(v => outcome(loopRun(x, c.id, { [s]: v })))).size > 1)).map(s => `the switch ${s} changes nothing`);
}
