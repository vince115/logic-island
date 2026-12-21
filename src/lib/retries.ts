import { mulberry32 } from './llm/prng';

/*
 * Calling again when a call fails (ENG-LLM-C, LLM09): used by the call explorers (src/lib/llm/call.ts) and by the tools that fail of AG22 (src/lib/agent/faults.ts).
 * A file of its own, so that a lesson about agents does not download the language explorers' engine (LLM-LAZY).
 */
/** What the server says to one attempt, and how long it takes to say it. `after`: Retry-After, in seconds. */
export interface Reply { status: 200 | 400 | 401 | 429 | 500 | 503 | 'timeout'; took: number; after?: number }
export const RETRYABLE: ReadonlySet<Reply['status']> = new Set<Reply['status']>([429, 500, 503, 'timeout']);
export interface RetryPolicy {
  /** How often it is tried at most, the first time included. */ attempts: number;
  wait: 'fixed' | 'exponential' | 'jitter';
  /** The first wait and the longest one, in milliseconds. */ base: number; cap: number;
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
