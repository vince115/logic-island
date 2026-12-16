/*
 * AE1 (docs/curriculum/AG0_AGENT_CAPABILITY.md §5): one run of a task, by a fixed flow or by an agent. The flow's steps are written by the
 * program; the agent's next step is asked of a model each time. The model is the lesson's own table of rules, read from the top, so the same
 * settings always give the same run (示意資料). The tools work on small tables, and whether the task was done is read from the tables at the end,
 * never from what the model says.
 */
export type Cell = string | number | boolean;
export type Row = Readonly<Record<string, Cell>>;
/** Tables by their names, rows by their ids. */
export type World = Readonly<Record<string, Readonly<Record<string, Row>>>>;
/** A cell, or a field of the request or of the first row a tool gave last. */
export type Value = Cell | { from: string; field: string };
/** A tool refuses when the row its argument names does not have this. */
export interface Need { table: string; /** The parameter that names the row. */ row: string; field: string; is: Cell; error: string }
export type Put = Readonly<Record<string, Cell | { param: string }>>;
export type Act =
  /** The rows whose fields equal these parameters. */
  | { kind: 'find'; table: string; by: Readonly<Record<string, string>> }
  | { kind: 'set'; table: string; row: string; put: Put; needs?: readonly Need[] }
  | { kind: 'add'; table: string; put: Put; needs?: readonly Need[] };
export interface Tool { name: string; does: string; /** Its parameters, each with what it means. */ params: Readonly<Record<string, string>>; act: Act; seconds: number; /** How long its result is. */ tokens: number }
export interface Call { tool: string; args: Readonly<Record<string, Value>> }
/** new: not called yet; done: it gave or changed something; empty: it found nothing; failed: it refused. Always the last call. */
export type Fact = { tool: string; is: 'new' | 'done' | 'empty' | 'failed' } | { tool: string; field: string; value: Cell };
/** What the model does when all of `when` holds: it calls a tool, or says something and ends. */
export interface Rule { when: readonly Fact[]; thought: string; call?: Call; say?: string }
export type FlowStep = { name: string; /** Left out unless all of this holds. */ when?: readonly Fact[] } & ({ by: 'model'; input: number; output: number } | { by: 'tool'; call: Call });
export interface Flow { id: string; label: string; steps: readonly FlowStep[] }
export interface Goal { table: string; /** A row with all of these. */ where: Row; /** There must be none. */ none?: true }
export interface Task { id: string; label: string; /** What the reader writes. */ text: string; request: Row; /** What has to be true at the end, in words. */ wants: string; goals: readonly Goal[] }
export interface CompareExplorer {
  view: 'compare'; id: string; title: string; description: string;
  world: World; tools: readonly Tool[]; cases: readonly Task[]; flows: readonly Flow[]; rules: readonly Rule[];
  /** An agent's model call: what it reads each time besides the history, what it writes, how long it takes. */ model: { base: number; output: number; seconds: number };
  /** The most model calls an agent may make. */ most: number;
  /** Shown first: a case, and a flow or 'agent'. */ case: string; way: string;
}

export type Found = Row & { id: string };
export type Result = { ok: true; rows: Found[] } | { ok: false; error: string };
export type Args = Readonly<Record<string, Cell>>;
export type Step =
  | { by: 'model'; text: string; input: number; output: number; seconds: number; /** What it ends with. */ say?: string }
  | { by: 'tool'; tool: string; args: Args; result: Result; seconds: number; /** Who decided that it is called now. */ chosen: 'model' | 'program' }
  | { by: 'program'; text: string; seconds: 0 };
/** end: the flow's last step; said: the model ended it; stopped: a fixed step failed; lost: no rule fits; most: the limit. */
export type End = 'end' | 'said' | 'stopped' | 'lost' | 'most';
export interface Run { steps: Step[]; end: End; /** The tables at the end say so. */ done: boolean; world: World }
export const END_WORDS: Readonly<Record<End, string>> = { end: '走完固定步驟', said: '模型說做完了', stopped: '固定步驟沒寫到這種情況', lost: '模型不知道下一步', most: '到達次數上限' };
export const BY_WORDS: Readonly<Record<Step['by'], string>> = { model: '模型', tool: '工具', program: '你的程式' };
export const DONE_WORDS = ['沒有做到', '有做到'] as const;

const AGENT = { id: 'agent', label: 'Agent 自己決定' };
export const waysOf = (x: CompareExplorer) => [...x.flows.map(({ id, label }) => ({ id, label })), AGENT];
export const isFrom = (v: Value): v is { from: string; field: string } => typeof v === 'object';
export const holds = (world: World, g: Goal) => Object.values(world[g.table] ?? {}).some(row => Object.entries(g.where).every(([f, v]) => row[f] === v)) !== !!g.none;

/** What the tools have done so far. */
interface State { request: Row; world: World; last: Map<string, Result> }
function holdsFact(s: State, f: Fact): boolean {
  const last = s.last.get(f.tool);
  if ('field' in f) return !!last?.ok && last.rows[0]?.[f.field] === f.value;
  return f.is === (!last ? 'new' : !last.ok ? 'failed' : last.rows.length ? 'done' : 'empty');
}
const all = (s: State, when: readonly Fact[] | undefined) => (when ?? []).every(f => holdsFact(s, f));
function valueOf(s: State, v: Value): Cell {
  if (!isFrom(v)) return v;
  const last = s.last.get(v.from), row: Row | undefined = v.from === 'request' ? s.request : last?.ok ? last.rows[0] : undefined, cell = row?.[v.field];
  if (cell === undefined) throw new Error(v.from === 'request' ? `no ${v.field} in the request` : `no ${v.field} in what ${v.from} gave`);
  return cell;
}
/** What a tool does to the tables and what it gives. The tables it was given stay as they are. */
export function perform(world: World, does: Act, args: Args): { world: World; result: Result } {
  const rows = world[does.table];
  if (does.kind === 'find') return { world, result: { ok: true, rows: Object.entries(rows).filter(([, row]) => Object.entries(does.by).every(([field, param]) => row[field] === args[param])).map(([id, row]) => ({ ...row, id })) } };
  const refused = does.needs?.find(n => world[n.table][String(args[n.row])]?.[n.field] !== n.is); if (refused) return { world, result: { ok: false, error: refused.error } };
  const id = does.kind === 'add' ? `${does.table}${Object.keys(rows).length + 1}` : String(args[does.row]);
  const row: Row = { ...rows[id], ...Object.fromEntries(Object.entries(does.put).map(([f, v]) => [f, typeof v === 'object' ? args[v.param] : v])) };
  return { world: { ...world, [does.table]: { ...rows, [id]: row } }, result: { ok: true, rows: [{ ...row, id }] } };
}
function act(x: CompareExplorer, s: State, call: Call): { args: Args; result: Result; tool: Tool } {
  const tool = x.tools.find(t => t.name === call.tool); if (!tool) throw new Error(`no tool ${call.tool}`);
  const args = Object.fromEntries(Object.entries(call.args).map(([k, v]) => [k, valueOf(s, v)])), { world, result } = perform(s.world, tool.act, args);
  s.world = world; s.last.set(tool.name, result); return { args, result, tool };
}

function runFlow(x: CompareExplorer, flow: Flow, s: State): { steps: Step[]; end: End } {
  const steps: Step[] = [];
  for (const f of flow.steps) {
    if (!all(s, f.when)) continue;
    if (f.by === 'model') { steps.push({ by: 'model', text: f.name, input: f.input, output: f.output, seconds: x.model.seconds }); continue; }
    const { args, result, tool } = act(x, s, f.call);
    steps.push({ by: 'tool', tool: tool.name, args, result, seconds: tool.seconds, chosen: 'program' });
    if (!result.ok || !result.rows.length) { steps.push({ by: 'program', text: '流程沒有寫到這種情況，停在這裡。', seconds: 0 }); return { steps, end: 'stopped' }; }
  }
  return { steps, end: 'end' };
}
/** `used` gathers which rules were taken, for compareProblems. */
function runAgent(x: CompareExplorer, s: State, used?: Set<Rule>): { steps: Step[]; end: End } {
  const steps: Step[] = [], { base, output, seconds } = x.model; let input = base;
  for (let asked = 0; asked < x.most; asked++) {
    const rule = x.rules.find(r => all(s, r.when));
    if (!rule) { steps.push({ by: 'program', text: '模型沒有提出可以做的下一步，程式停下來。', seconds: 0 }); return { steps, end: 'lost' }; }
    used?.add(rule);
    steps.push({ by: 'model', text: rule.thought, input, output, seconds, ...rule.say !== undefined && { say: rule.say } });
    if (!rule.call) return { steps, end: 'said' };
    const { args, result, tool } = act(x, s, rule.call);
    steps.push({ by: 'tool', tool: tool.name, args, result, seconds: tool.seconds, chosen: 'model' });
    input += output + tool.tokens;
  }
  steps.push({ by: 'program', text: `已經問了模型 ${x.most} 次，到達上限，程式停下來。`, seconds: 0 });
  return { steps, end: 'most' };
}
export function runOf(x: CompareExplorer, way: string, id: string, used?: Set<Rule>): Run {
  const task = x.cases.find(c => c.id === id), flow = x.flows.find(f => f.id === way);
  if (!task) throw new Error(`no case ${id}`); if (!flow && way !== AGENT.id) throw new Error(`no way ${way}`);
  const s: State = { request: task.request, world: x.world, last: new Map() }, { steps, end } = flow ? runFlow(x, flow, s) : runAgent(x, s, used);
  return { steps, end, done: task.goals.every(g => holds(s.world, g)), world: s.world };
}
export interface Totals { models: number; tools: number; input: number; output: number; tokens: number; seconds: number }
export function totals(run: Run): Totals {
  const models = run.steps.flatMap(s => s.by === 'model' ? [s] : []), input = models.reduce((n, s) => n + s.input, 0), output = models.reduce((n, s) => n + s.output, 0);
  return { models: models.length, tools: run.steps.filter(s => s.by === 'tool').length, input, output, tokens: input + output, seconds: run.steps.reduce((n, s) => n + s.seconds, 0) };
}
/** The rows that are new or not what they were. */
export const changedRows = (before: World, after: World) => Object.entries(after).flatMap(([table, rows]) => Object.entries(rows).filter(([id, row]) => before[table]?.[id] !== row).map(([id, row]) => ({ table, id, row, added: !before[table]?.[id] })));
export const doneCases = (x: CompareExplorer, way: string) => x.cases.filter(c => runOf(x, way, c.id).done).length;

/** What is wrong with tools on these tables. */
export function toolProblems(world: World, tools: readonly Tool[]): string[] {
  const problems: string[] = [], fail = (what: string) => { problems.push(what); }, table = (name: string) => { if (!Object.hasOwn(world, name)) fail(`no table ${name}`); };
  for (const t of tools) {
    const has = (param: string) => { if (!(param in t.params)) fail(`tool ${t.name} has no parameter ${param}`); }, a = t.act;
    if (!t.does.trim() || Object.values(t.params).some(p => !p.trim())) fail(`tool ${t.name} has an empty text`);
    table(a.table);
    if (a.kind === 'find') { if (!Object.keys(a.by).length) fail(`tool ${t.name} finds everything`); Object.values(a.by).forEach(has); continue; }
    if (a.kind === 'set') has(a.row);
    for (const v of Object.values(a.put)) if (typeof v === 'object') has(v.param);
    for (const n of a.needs ?? []) { table(n.table); has(n.row); if (!n.error.trim()) fail(`tool ${t.name} refuses without a reason`); }
  }
  return problems;
}
export const MAX_CASES = 8, MAX_ROUNDS = 20;
export function compareProblems(x: CompareExplorer): string[] {
  const problems: string[] = [], fail = (what: string) => { if (!problems.includes(what)) problems.push(what); }, tables = Object.keys(x.world);
  const distinct = (list: readonly { id?: string; name?: string }[], what: string) => { if (new Set(list.map(i => i.id ?? i.name)).size !== list.length) fail(`two ${what} have the same name`); };
  distinct(x.tools, 'tools'); distinct(x.cases, 'cases'); distinct(waysOf(x), 'ways');
  if (x.cases.length < 2 || x.cases.length > MAX_CASES) fail(`there are at least 2 cases, and at most ${MAX_CASES}`);
  if (!x.flows.length) fail('there is at least one fixed flow');
  if (!x.cases.some(c => c.id === x.case)) fail(`no case ${x.case}`);
  if (!waysOf(x).some(w => w.id === x.way)) fail(`no way ${x.way}`);
  if (!Number.isInteger(x.most) || x.most < 1 || x.most > MAX_ROUNDS) fail(`the model is asked 1 to ${MAX_ROUNDS} times`);
  const numbers = [x.model.base, x.model.output, x.model.seconds, ...x.tools.flatMap(t => [t.seconds, t.tokens]), ...x.flows.flatMap(f => f.steps.flatMap(s => s.by === 'model' ? [s.input, s.output] : []))];
  if (numbers.some(n => !Number.isInteger(n) || n < 1)) fail('tokens and seconds are whole numbers above 0');
  const table = (name: string) => { if (!tables.includes(name)) fail(`no table ${name}`); };
  for (const p of toolProblems(x.world, x.tools)) fail(p);
  const facts = (list: readonly Fact[] | undefined) => { for (const f of list ?? []) if (!x.tools.some(t => t.name === f.tool)) fail(`no tool ${f.tool}`); };
  const call = (c: Call) => {
    const tool = x.tools.find(t => t.name === c.tool); if (!tool) { fail(`no tool ${c.tool}`); return; }
    if (Object.keys(c.args).sort().join() !== Object.keys(tool.params).sort().join()) fail(`${tool.name} takes ${Object.keys(tool.params).join(', ')}`);
  };
  for (const [i, r] of x.rules.entries()) {
    facts(r.when); if (!r.thought.trim()) fail(`rule ${i + 1} has no thought`);
    if (!!r.call === (r.say !== undefined)) fail(`rule ${i + 1} calls a tool or ends, not both`);
    if (r.call) call(r.call);
  }
  for (const s of x.flows.flatMap(f => f.steps)) { facts(s.when); if (!s.name.trim()) fail('a step has no name'); if (s.by === 'tool') call(s.call); }
  for (const c of x.cases) {
    if (![c.label, c.text, c.wants].every(t => t.trim())) fail(`case ${c.id} has an empty text`);
    if (!c.goals.length) fail(`case ${c.id} has no goal`);
    for (const g of c.goals) table(g.table);
  }
  if (problems.length) return problems;
  for (const c of x.cases) if (c.goals.every(g => holds(x.world, g))) fail(`case ${c.id} is done before it starts`);
  const used = new Set<Rule>(), ways = waysOf(x);
  try {
    for (const c of x.cases) { const { end } = runOf(x, AGENT.id, c.id, used); if (end === 'most' || end === 'lost') fail(`the agent does not end case ${c.id}: ${END_WORDS[end]}`); }
    for (const [i, r] of x.rules.entries()) if (!used.has(r)) fail(`rule ${i + 1} is never used`);
    const done = ways.map(w => doneCases(x, w.id));
    if (done.every(n => n === x.cases.length)) fail('every way does every case, so there is nothing to compare');
    for (const [i, w] of ways.entries()) if (!done[i]) fail(w.id === AGENT.id ? 'the agent does no case' : `the fixed flow ${w.id} does no case`);
  } catch (error) { fail((error as Error).message); }
  return problems;
}
