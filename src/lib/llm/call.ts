import { decode, encode, bpeTableProblems, vocabulary, type BpeTable } from './bpe';
import { isSeed, mulberry32 } from './prng';

/*
 * LLM-2c (docs/curriculum/LLM0_LANGUAGE_MODEL_CAPABILITY.md §15.4 C), LLM09: what comes back from a call, and when to call again.
 * Nothing is sent anywhere: the answer is the course's own text, cut where the limit falls, and the server is a list of what it says
 * each time. The models, the prices and the field names are made up. Times are whole milliseconds.
 */
export interface CallModel { id: string; label: string; /** Illustrative prices for a million tokens. */ input: number; output: number }
export interface CallExplorer {
  view: 'call'; id: string; title: string; description: string;
  table: BpeTable; models: CallModel[]; model: string;
  system?: string; prompt: string; /** The whole answer the course wrote. */ answer: string;
  /** The limits offered, and the one shown first. */ limits: number[]; limit: number;
}
export type StopReason = 'end' | 'limit';
export interface CallResult { text: string; stop: StopReason; input: number; output: number; cost: number; /** The text in the pieces a stream brings, a token each (a piece never ends inside a character). */ pieces: string[] }

const plain = (table: BpeTable): BpeTable => ({ ...table, special: [] });
/** Whether the first `count` tokens of a text end between two characters: the next byte does not go on with one (10xxxxxx). */
const whole = (table: BpeTable, ids: readonly number[], count: number) => count >= ids.length || (vocabulary(table).tokens[ids[count]].bytes[0] & 0xC0) !== 0x80;
export function callResult(x: CallExplorer, modelId = x.model, limit = x.limit): CallResult {
  const model = x.models.find(m => m.id === modelId); if (!model) throw new Error(`no model ${modelId}`);
  if (!Number.isInteger(limit) || limit < 1) throw new Error(`limit ${limit}`);
  const table = plain(x.table), ids = encode(table, x.answer).ids, output = Math.min(limit, ids.length);
  const input = encode(table, x.prompt).ids.length + (x.system ? encode(table, x.system).ids.length : 0);
  const pieces: string[] = []; let from = 0;
  for (let to = 1; to <= output; to++) if (to === output || whole(table, ids, to)) { pieces.push(decode(table, ids.slice(from, to))); from = to; }
  return { text: decode(table, ids.slice(0, output)), stop: output < ids.length ? 'limit' : 'end', input, output, cost: (input * model.input + output * model.output) / 1e6, pieces };
}
/** The request and the response as the page shows them: made-up field names, the key only in words (it goes in a header, from the server's environment). */
export const requestBody = (x: CallExplorer, model: string, limit: number, stream: boolean) => JSON.stringify({ model, messages: [...x.system ? [{ role: 'system', content: x.system }] : [], { role: 'user', content: x.prompt }], max_output_tokens: limit, temperature: 0, stream }, null, 2);
export const responseBody = (r: CallResult) => JSON.stringify({ text: r.text, stop_reason: r.stop, usage: { input_tokens: r.input, output_tokens: r.output } }, null, 2);
export function callProblems(x: CallExplorer): string[] {
  const problems = bpeTableProblems(x.table); if (problems.length) return problems;
  if (!x.prompt.trim() || !x.answer.trim()) return ['the prompt or the answer is empty'];
  if (new Set(x.models.map(m => m.id)).size !== x.models.length) problems.push('two models have the same id');
  if (!x.models.some(m => m.id === x.model)) problems.push(`no model ${x.model}`);
  for (const m of x.models) if (!(m.input > 0 && m.output > 0)) problems.push(`model ${m.id}: a price is above 0`);
  if (!x.limits.includes(x.limit)) problems.push(`the limit ${x.limit} is not offered`);
  const table = plain(x.table), ids = encode(table, x.answer).ids;
  if (decode(table, ids) !== x.answer) problems.push('the answer does not come back from its tokens');
  for (const l of x.limits) {
    if (!Number.isInteger(l) || l < 1) problems.push(`limit ${l} is not a whole number above 0`);
    else if (!whole(table, ids, Math.min(l, ids.length))) problems.push(`limit ${l} cuts a character in two`);
  }
  return problems;
}

/** What the server says to one attempt, and how long it takes to say it. `after`: Retry-After, in seconds. */
export interface Reply { status: 200 | 400 | 401 | 429 | 500 | 503 | 'timeout'; took: number; after?: number }
export const RETRYABLE: ReadonlySet<Reply['status']> = new Set<Reply['status']>([429, 500, 503, 'timeout']);
export interface RetryPolicy {
  /** How often it is tried at most, the first time included. */ attempts: number;
  wait: 'fixed' | 'exponential' | 'jitter';
  /** The first wait and the longest one, in milliseconds. */ base: number; cap: number;
}
export interface RetryExplorer {
  view: 'retry'; id: string; title: string; description: string;
  servers: { id: string; label: string; /** The last one is said again from then on. */ replies: Reply[] }[]; server: string;
  attempts: number[]; policy: RetryPolicy; seed: number;
}
export interface Attempt { number: number; start: number; end: number; status: Reply['status']; /** The wait after it, and why it is that long. */ wait?: { ms: number; by: 'policy' | 'server' } }
export interface RetryRun { attempts: Attempt[]; result: 'ok' | 'refused' | 'gave-up'; total: number; waited: number }
/**
 * Calls until it goes well, the request itself is wrong (400, 401: the same request gets the same answer), or the attempts run out.
 * Exponential: base, twice that, four times… up to the cap. Jitter: a whole number of milliseconds between 0 and that, drawn from the seed.
 * Retry-After is the least it waits, whatever the policy says.
 */
export function retryRun(replies: readonly Reply[], policy: RetryPolicy, seed: number): RetryRun {
  const random = mulberry32(seed), attempts: Attempt[] = []; let now = 0, waited = 0;
  for (let n = 1; ; n++) {
    const reply = replies[Math.min(n, replies.length) - 1], start = now, end = start + reply.took, done = (result: RetryRun['result']): RetryRun => ({ attempts: [...attempts, { number: n, start, end, status: reply.status }], result, total: end, waited });
    if (reply.status === 200) return done('ok');
    if (!RETRYABLE.has(reply.status)) return done('refused');
    if (n >= policy.attempts) return done('gave-up');
    const grown = policy.wait === 'fixed' ? policy.base : Math.min(policy.cap, policy.base * 2 ** (n - 1));
    const own = policy.wait === 'jitter' ? Math.floor(random() * (grown + 1)) : grown, asked = (reply.after ?? 0) * 1000;
    const ms = Math.max(own, asked);
    attempts.push({ number: n, start, end, status: reply.status, wait: { ms, by: asked > own ? 'server' : 'policy' } });
    waited += ms; now = end + ms;
  }
}
export function retryProblems(x: RetryExplorer): string[] {
  const problems: string[] = [], ms = (v: number) => Number.isInteger(v) && v >= 0;
  if (!x.servers.length || !x.servers.some(s => s.id === x.server)) problems.push(`no server ${x.server}`);
  if (new Set(x.servers.map(s => s.id)).size !== x.servers.length) problems.push('two servers have the same id');
  for (const s of x.servers) {
    if (!s.replies.length) problems.push(`server ${s.id} says nothing`);
    for (const r of s.replies) {
      if (!ms(r.took) || r.took === 0) problems.push(`server ${s.id}: a time is a whole number of milliseconds above 0`);
      if (r.after !== undefined && (!ms(r.after) || r.status !== 429 && r.status !== 503)) problems.push(`server ${s.id}: Retry-After is whole seconds, with 429 or 503`);
    }
  }
  if (!x.attempts.includes(x.policy.attempts) || x.attempts.some(a => !Number.isInteger(a) || a < 1 || a > 8)) problems.push('the attempts offered are 1 to 8, with the one shown first among them');
  if (!ms(x.policy.base) || !ms(x.policy.cap) || x.policy.base < 1 || x.policy.cap < x.policy.base) problems.push('the waits are whole milliseconds, the longest not below the first');
  if (!isSeed(x.seed)) problems.push(`seed ${x.seed}`);
  return problems;
}

/** What call-explorer.tsx draws. */
export type ServiceExplorer = CallExplorer | RetryExplorer;
export const serviceProblems = (x: ServiceExplorer) => x.view === 'call' ? callProblems(x) : retryProblems(x);
