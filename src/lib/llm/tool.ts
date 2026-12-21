import { checkSchema, readJson, schemaProblems, type Fault, type Json, type Schema } from './schema-check';

/*
 * ENG-LLM-G (docs/curriculum/LLM10_APPLICATION_ENGINES.md §5 G), LLM13: one tool, asked for once. The model only asks; the program checks, runs and
 * sends the result back. What the model says here is the course's own (示意資料); whether a request is refused and what the tool finds is worked
 * out. A request that is refused is never run.
 */
export interface ToolSpec { name: string; description: string; parameters: Schema }
/** What the model asks for: a name and its arguments as the text that came, which may be anything. */
export interface ToolRequest { id: string; name: string; arguments: string }
export interface ToolCase { id: string; label: string; question: string; request: ToolRequest; /** What the model says once it has the result. */ answer: string }
export interface ToolExplorer {
  view: 'tool'; id: string; title: string; description: string;
  tool: ToolSpec; /** The tool looks up one row: the argument that names it, and the rows. */ key: string; rows: { [key: string]: { [column: string]: Json } };
  cases: ToolCase[]; case: string;
}
export type Refusal = { why: 'unknown-tool' } | { why: 'not-json' } | { why: 'schema'; faults: Fault[] };
export interface ToolResult { /** The id of the request it answers. */ id: string; ok: boolean; content: Json }
export interface ToolRun {
  refused?: Refusal; /** The checked arguments: only there when the tool is run. */ input?: { [name: string]: Json }; ran: boolean; result: ToolResult;
}
/** `run` is the tool itself: the tests hand in one that counts, to see that a refused request never gets to it. */
export function runCase(x: ToolExplorer, id: string, run = (input: { [name: string]: Json }) => lookUp(x, input)): ToolRun {
  const c = x.cases.find(k => k.id === id); if (!c) throw new Error(`no case ${id}`);
  const refuse = (refused: Refusal, error: string): ToolRun => ({ refused, ran: false, result: { id: c.request.id, ok: false, content: { error } } });
  if (c.request.name !== x.tool.name) return refuse({ why: 'unknown-tool' }, `沒有 ${c.request.name} 這個工具`);
  const read = readJson(c.request.arguments); if (!read) return refuse({ why: 'not-json' }, '參數不是 JSON');
  const faults = checkSchema(x.tool.parameters, read.value);
  if (faults.length) return refuse({ why: 'schema', faults }, faults.map(f => `${f.path || '參數'}：${f.message}`).join('；'));
  const input = read.value as { [name: string]: Json }, content = run(input);
  return { input, ran: true, result: { id: c.request.id, ok: true, content } };
}
/** The row, or that there is none: not finding one is an answer too, not a failure of the tool. */
export function lookUp(x: ToolExplorer, input: { [name: string]: Json }): Json {
  const key = String(input[x.key]); return Object.hasOwn(x.rows, key) ? { found: true, ...x.rows[key] } : { found: false };
}
export type Who = 'user' | 'model' | 'program';
export const WHO: Readonly<Record<Who, string>> = { user: '使用者', model: '模型', program: '你的程式' };
export type StepKind = 'question' | 'request' | 'check' | 'run' | 'return' | 'answer';
/** The six steps, in order, and who does each. A refused request skips `run`: it stays in the list, so that a reader sees it did not happen. */
export const TOOL_STEPS: readonly { kind: StepKind; who: Who; label: string }[] = [
  { kind: 'question', who: 'user', label: '提問' }, { kind: 'request', who: 'model', label: '提出請求' }, { kind: 'check', who: 'program', label: '檢查請求' },
  { kind: 'run', who: 'program', label: '執行工具' }, { kind: 'return', who: 'program', label: '送回結果' }, { kind: 'answer', who: 'model', label: '回答' }];

const numbersIn = (text: string) => text.match(/\d+(?:\.\d+)?/g) ?? [];
export function toolProblems(x: ToolExplorer): string[] {
  const problems = schemaProblems(x.tool.parameters); if (problems.length) return problems;
  if (!/^[a-z][a-z0-9_]*$/.test(x.tool.name) || !x.tool.description.trim()) problems.push('the tool has a name in small letters and a description');
  const key = x.tool.parameters.properties?.[x.key];
  if (x.tool.parameters.type !== 'object' || !key || !x.tool.parameters.required?.includes(x.key)) problems.push(`${x.key} is not a required parameter of the tool`);
  if (x.tool.parameters.additionalProperties !== false) problems.push('the tool takes parameters it does not know');
  if (Object.values(x.rows).some(r => Object.hasOwn(r, 'found'))) problems.push('a row has a column named found');
  if (new Set(x.cases.map(c => c.id)).size !== x.cases.length || new Set(x.cases.map(c => c.request.id)).size !== x.cases.length) problems.push('two cases or two requests have the same id');
  if (!x.cases.some(c => c.id === x.case)) return [...problems, `no case ${x.case}`];
  if (problems.length) return problems;
  const runs = x.cases.map(c => ({ c, r: runCase(x, c.id) }));
  for (const { c, r } of runs) {
    if (!c.question.trim() || !c.answer.trim()) problems.push(`case ${c.id} has an empty text`);
    // The model may only say numbers it was given: in the question or in the result.
    const given = new Set([...numbersIn(c.question), ...numbersIn(JSON.stringify(r.result.content))]);
    for (const n of numbersIn(c.answer)) if (!given.has(n)) problems.push(`case ${c.id}: the answer says ${n}, which nobody gave the model`);
  }
  if (!runs.some(({ r }) => r.ran && (r.result.content as { found?: Json }).found === true) || !runs.some(({ r }) => r.refused)) problems.push('the cases show one that is found and one that is refused');
  return problems;
}
