import { checkSchema, readJson, schemaProblems, type Fault, type Json, type Schema } from './schema-check';

/*
 * ENG-LLM-F (docs/curriculum/LLM10_APPLICATION_ENGINES.md §5 F), LLM12: three things an answer has to be, one after the other: JSON, what the
 * schema asks for, and right; and how constrained decoding reaches the first two. The answers and the toy model's probabilities are the
 * course's own (示意資料).
 */
/** How the answer was asked for: in words only, with a JSON mode, or with constrained decoding to the schema. */
export type Way = 'prompt' | 'json' | 'constrained';
export const WAYS: Readonly<Record<Way, string>> = { prompt: '只在提示裡要求', json: 'JSON 模式', constrained: '依 schema 受限解碼' };
export interface Output { id: string; label: string; way: Way; text: string; note: string; /** It stopped at the limit, or the model declined: no way of asking promises anything then. */ broken?: 'limit' | 'refusal' }
export interface SchemaExplorer {
  view: 'schema'; id: string; title: string; description: string;
  /** The text the fields are taken from, the schema (an object), and the right fields. */ source: string; schema: Schema; expected: { [name: string]: Json };
  outputs: Output[]; output: string;
}
/** The two switches of the page, in place of what the schema says at its top. */
export interface Switches { required: boolean; closed: boolean }
export const switchesOf = (x: SchemaExplorer): Switches => ({ required: !!x.schema.required?.length, closed: x.schema.additionalProperties === false });
export function withSwitches(schema: Schema, s: Switches): Schema {
  const rest = { ...schema }; delete rest.required; delete rest.additionalProperties;
  return { ...rest, ...s.required ? { required: schema.required ?? [] } : {}, ...s.closed ? { additionalProperties: false } : {} };
}
export const sameJson = (a: Json, b: Json): boolean => {
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return a === b;
  if (Array.isArray(a) || Array.isArray(b)) return Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((v, i) => sameJson(v, b[i]));
  const names = Object.keys(a); return names.length === Object.keys(b).length && names.every(n => Object.hasOwn(b, n) && sameJson(a[n], b[n]));
};
export interface Verdict { /** It is JSON. */ json: boolean; faults: Fault[]; /** JSON, and nothing wrong by the schema. */ fits: boolean; /** The fields that are not what the source says; only asked of one that fits. */ wrong: string[]; right: boolean }
export function judge(x: SchemaExplorer, id: string, switches = switchesOf(x)): Verdict {
  const output = x.outputs.find(o => o.id === id); if (!output) throw new Error(`no output ${id}`);
  const read = readJson(output.text); if (!read) return { json: false, faults: [], fits: false, wrong: [], right: false };
  const faults = checkSchema(withSwitches(x.schema, switches), read.value), fits = !faults.length, value = read.value as { [name: string]: Json };
  const wrong = fits ? Object.keys(x.expected).filter(n => !Object.hasOwn(value, n) || !sameJson(value[n], x.expected[n])) : [];
  return { json: true, faults, fits, wrong, right: fits && !wrong.length };
}
export function schemaExplorerProblems(x: SchemaExplorer): string[] {
  const problems = schemaProblems(x.schema); if (problems.length) return problems;
  if (x.schema.type !== 'object') return ['the schema is not of an object'];
  if (checkSchema(x.schema, x.expected).length) problems.push('the right answer does not fit the schema');
  if (new Set(x.outputs.map(o => o.id)).size !== x.outputs.length) problems.push('two outputs have the same id');
  if (!x.outputs.some(o => o.id === x.output)) return [...problems, `no output ${x.output}`];
  const all = x.outputs.map(o => ({ o, v: judge(x, o.id) }));
  for (const { o, v } of all) {
    if (!o.text.trim() || !o.note.trim()) problems.push(`output ${o.id} has an empty text`);
    if (!o.broken && o.way !== 'prompt' && !v.json) problems.push(`output ${o.id}: a ${o.way} answer that was not cut is JSON`);
    if (!o.broken && o.way === 'constrained' && !v.fits) problems.push(`output ${o.id}: a constrained answer that was not cut fits the schema`);
    if (o.broken && v.right) problems.push(`output ${o.id} is right, so nothing broke it`);
  }
  if (!all.some(a => !a.v.json) || !all.some(a => a.v.json && !a.v.fits) || !all.some(a => a.v.fits && !a.v.right) || !all.some(a => a.v.right)) problems.push('the outputs do not show all four: not JSON, not by the schema, not right, right');
  return problems;
}

// ---- constrained decoding -----------------------------------------------------------------------------------------
/** What the format allows after what has been written: the model's own chances here, and where each allowed token leads. */
export interface FormatState { chances: { token: string; p: number }[]; next: { [token: string]: string } }
export interface ConstrainExplorer {
  view: 'constrain'; id: string; title: string; description: string; prompt: string;
  /** Every whole text it can end with is JSON by this schema. */ schema: Schema;
  states: { [id: string]: FormatState }; start: string;
}
/** The state that ends the text. */
export const DONE = 'done';
export const MAX_FORMAT_STEPS = 16;
export interface Candidate { token: string; p: number; allowed: boolean; /** Its chance once the others are out: 0 when it is not allowed. */ after: number }
export function candidates(x: ConstrainExplorer, state: string): Candidate[] {
  const s = Object.hasOwn(x.states, state) ? x.states[state] : undefined; if (!s) throw new Error(`no state ${state}`);
  const allowed = (token: string) => Object.hasOwn(s.next, token), left = s.chances.filter(c => allowed(c.token)).reduce((sum, c) => sum + c.p, 0);
  return s.chances.map(c => ({ ...c, allowed: allowed(c.token), after: allowed(c.token) ? c.p / left : 0 }));
}
/** The likeliest token; the first of two as likely. */
const likeliest = (list: readonly Candidate[], by: 'p' | 'after') => list.reduce((best, c) => c[by] > best[by] ? c : best);
export interface Written { tokens: string[]; text: string; /** Where it stands: a state, DONE, or undefined once a token outside of the format is written. */ state: string | undefined }
/** What these tokens have written, from the start. */
export function written(x: ConstrainExplorer, tokens: readonly string[]): Written {
  let state: string | undefined = x.start;
  for (const token of tokens) {
    if (state === undefined || state === DONE) throw new Error(`nothing comes after ${state ?? 'a token outside of the format'}`);
    const c: Candidate | undefined = candidates(x, state).find(k => k.token === token); if (!c) throw new Error(`${token} is not a candidate`);
    state = c.allowed ? x.states[state].next[token] : undefined;
  }
  return { tokens: [...tokens], text: tokens.join(''), state };
}
/** Always the likeliest token: with the format to the end, without it until it is left. */
export function greedyWritten(x: ConstrainExplorer, constrained: boolean): Written {
  let now = written(x, []);
  while (now.state !== undefined && now.state !== DONE && now.tokens.length < MAX_FORMAT_STEPS) now = written(x, [...now.tokens, likeliest(candidates(x, now.state), constrained ? 'after' : 'p').token]);
  return now;
}
export function constrainProblems(x: ConstrainExplorer): string[] {
  const problems = schemaProblems(x.schema), reached = new Set<string>(); let forced = false;
  if (!Object.hasOwn(x.states, x.start)) return [...problems, `no state ${x.start}`];
  if (Object.hasOwn(x.states, DONE)) problems.push(`${DONE} is the end, not a state`);
  for (const [id, s] of Object.entries(x.states)) {
    const tokens = s.chances.map(c => c.token);
    if (new Set(tokens).size !== tokens.length || tokens.some(t => !t)) problems.push(`state ${id}: its tokens are different and not empty`);
    if (s.chances.some(c => !(c.p > 0)) || Math.abs(s.chances.reduce((sum, c) => sum + c.p, 0) - 1) > 1e-9) problems.push(`state ${id}: the chances are above 0 and add up to 1`);
    if (!Object.keys(s.next).length) problems.push(`state ${id}: no token is allowed`);
    for (const [token, to] of Object.entries(s.next)) { if (!tokens.includes(token)) problems.push(`state ${id}: ${token} is allowed and no candidate`); if (to !== DONE && !Object.hasOwn(x.states, to)) problems.push(`state ${id}: no state ${to}`); }
    if (new Set(s.chances.map(c => c.p)).size !== tokens.length) problems.push(`state ${id}: two tokens are as likely, so which comes first is a matter of order`);
  }
  if (problems.length) return problems;
  // Every way through, to its end.
  const walk = (tokens: string[], state: string) => {
    if (problems.length) return;
    if (state === DONE) { const read = readJson(tokens.join('')); if (!read || checkSchema(x.schema, read.value).length) problems.push(`${tokens.join('')} is not JSON by the schema`); return; }
    if (tokens.length >= MAX_FORMAT_STEPS) { problems.push(`${tokens.join('')} does not end within ${MAX_FORMAT_STEPS} tokens`); return; }
    reached.add(state); const list = candidates(x, state); if (!likeliest(list, 'p').allowed) forced = true;
    for (const c of list) if (c.allowed) walk([...tokens, c.token], x.states[state].next[c.token]);
  };
  walk([], x.start); if (problems.length) return problems;
  for (const id of Object.keys(x.states)) if (!reached.has(id)) problems.push(`state ${id} is never reached`);
  if (!forced) problems.push('the likeliest token is always allowed, so the format changes nothing');
  return problems;
}
export type StructuredExplorer = SchemaExplorer | ConstrainExplorer;
export const structuredProblems = (x: StructuredExplorer) => x.view === 'schema' ? schemaExplorerProblems(x) : constrainProblems(x);
