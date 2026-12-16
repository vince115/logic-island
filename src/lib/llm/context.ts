/*
 * ENG-LLM-E (docs/curriculum/LLM10_APPLICATION_ENGINES.md §5 E), LLM11: what a chat sends again at every turn, what is left out when it does
 * not fit, and what a prompt cache saves. A character is one token here, so a reader can count; the conversation and its summaries are the
 * course's own (示意資料). Searching the old turns is by shared pairs of characters: nothing here knows that two words mean the same.
 */
export const tokensIn = (text: string) => [...text].length;

export interface Turn { user: string; answer: string }
export type Strategy = 'all' | 'truncate' | 'summary' | 'search';
export const STRATEGIES: readonly Strategy[] = ['all', 'truncate', 'summary', 'search'];
/** Something said once that the last question needs: in words a request has or does not have. */
export interface Fact { text: string; label: string; /** The turn it was said in, from 1. */ turn: number }
export interface HistoryExplorer {
  view: 'history'; id: string; title: string; description: string;
  system: string; turns: Turn[]; facts: Fact[];
  /** Written by the course: each stands for the turns from the first to `upTo`. */ summaries: { upTo: number; text: string }[];
  /** How many of the newest turns a search always keeps. */ recent: number;
  /** The longest request and answer together that are offered, the one shown first, and what is kept free for the answer. */ limits: number[]; limit: number; reserve: number;
  strategy: Strategy;
}
export interface Request {
  turn: number; strategy: Strategy;
  /** The old turns sent word for word, oldest first, and the summary sent for those before them. */ kept: number[]; summary?: { upTo: number; text: string };
  system: number; summarized: number; history: number; question: number; /** All of them. */ input: number;
  /** What the input may be at most, and whether this one is. */ budget: number; fits: boolean;
}
const pairTokens = (t: Turn) => tokensIn(t.user) + tokensIn(t.answer);
const sum = (list: readonly number[]) => list.reduce((a, b) => a + b, 0);
/** The pairs of neighbouring characters in a text, without those over a mark or a space. */
export const pairsOf = (text: string) => new Set([...text.matchAll(/[\p{L}\p{N}]+/gu)].flatMap(([run]) => { const c = [...run.toLowerCase()]; return c.slice(1).map((b, i) => c[i] + b); }));
/** How many different pairs an old turn shares with the question. */
export const shared = (question: string, t: Turn) => { const asked = pairsOf(question), said = new Set([...pairsOf(t.user), ...pairsOf(t.answer)]); return [...asked].filter(p => said.has(p)).length; };

/** The request of one turn (from 1): the system message, the old turns the strategy keeps, the question. */
export function requestAt(x: HistoryExplorer, turn: number, strategy: Strategy, limit = x.limit): Request {
  const now = x.turns[turn - 1]; if (!now) throw new Error(`no turn ${turn}`);
  const system = tokensIn(x.system), question = tokensIn(now.user), budget = limit - x.reserve, room = budget - system - question;
  const old = Array.from({ length: turn - 1 }, (_, i) => i + 1), size = (ids: readonly number[]) => sum(ids.map(i => pairTokens(x.turns[i - 1])));
  const done = (kept: number[], summary?: Request['summary']): Request => {
    const summarized = summary ? tokensIn(summary.text) : 0, history = size(kept), input = system + summarized + history + question;
    return { turn, strategy, kept, summary, system, summarized, history, question, input, budget, fits: input <= budget };
  };
  if (strategy === 'all' || size(old) <= room) return done(old);
  /** The newest turns that fit, without a gap. */
  const newest = (left: number) => { const kept: number[] = []; for (const i of [...old].reverse()) { if (size([...kept, i]) > left) break; kept.unshift(i); } return kept; };
  if (strategy === 'truncate') return done(newest(room));
  if (strategy === 'summary') {
    // The shortest stretch that makes room: what is summarized loses its details.
    const enough = [...x.summaries].sort((a, b) => a.upTo - b.upTo).find(s => s.upTo < turn && tokensIn(s.text) + size(old.filter(i => i > s.upTo)) <= room);
    return enough ? done(old.filter(i => i > enough.upTo), enough) : done(newest(room));
  }
  const kept = newest(room).slice(-x.recent);
  const found = old.filter(i => !kept.includes(i)).map(i => ({ i, score: shared(now.user, x.turns[i - 1]) })).filter(f => f.score > 0).sort((a, b) => b.score - a.score || b.i - a.i);
  for (const f of found) if (size([...kept, f.i]) <= room) kept.push(f.i);
  return done(kept.sort((a, b) => a - b));
}
/** The text of a request but for its question: what the model can look a fact up in. */
export const knownText = (x: HistoryExplorer, r: Request) => [x.system, r.summary?.text ?? '', ...r.kept.flatMap(i => [x.turns[i - 1].user, x.turns[i - 1].answer])].join('\n');
export const factsIn = (x: HistoryExplorer, r: Request): Fact[] => { const text = knownText(x, r); return x.facts.filter(f => text.includes(f.text)); };
/** The input tokens of the requests up to this turn, without those too long to be sent. */
export const sentUpTo = (x: HistoryExplorer, turn: number, strategy: Strategy, limit = x.limit) => sum(Array.from({ length: turn }, (_, i) => requestAt(x, i + 1, strategy, limit)).filter(r => r.fits).map(r => r.input));
/** The first turn at which all of the conversation is too long, or 0. */
export const firstOver = (x: HistoryExplorer, limit = x.limit) => x.turns.findIndex((_, i) => !requestAt(x, i + 1, 'all', limit).fits) + 1;

export const MAX_TURNS = 12;
export function historyProblems(x: HistoryExplorer): string[] {
  const problems: string[] = [], last = x.turns.length;
  if (last < 3 || last > MAX_TURNS) return [`there are 3 to ${MAX_TURNS} turns`];
  if (![x.system, ...x.turns.flatMap(t => [t.user, t.answer]), ...x.summaries.map(s => s.text)].every(t => t.trim())) problems.push('a text is empty');
  if (!x.limits.includes(x.limit)) problems.push(`the limit ${x.limit} is not offered`);
  if (!(Number.isInteger(x.reserve) && x.reserve > 0)) problems.push('nothing is kept free for the answer');
  if (!(Number.isInteger(x.recent) && x.recent > 0)) problems.push('a search keeps at least the newest turn');
  x.turns.forEach((t, i) => { if (tokensIn(t.answer) > x.reserve) problems.push(`the answer of turn ${i + 1} is longer than what is kept free for it`); });
  for (const s of x.summaries) {
    if (!(Number.isInteger(s.upTo) && s.upTo > 0 && s.upTo < last)) problems.push(`no turns for the summary up to ${s.upTo}`);
    else if (tokensIn(s.text) >= sum(x.turns.slice(0, s.upTo).map(pairTokens))) problems.push(`the summary up to ${s.upTo} is not shorter than the turns it stands for`);
  }
  for (const f of x.facts) {
    const t = x.turns[f.turn - 1];
    if (!t || !`${t.user}\n${t.answer}`.includes(f.text)) problems.push(`${f.text} is not said in turn ${f.turn}`);
    if (x.turns[last - 1].user.includes(f.text) || x.system.includes(f.text)) problems.push(`${f.text} is always sent, so nothing can lose it`);
  }
  if (problems.length) return problems;
  for (const limit of x.limits) for (let t = 1; t <= last; t++) for (const s of STRATEGIES.slice(1)) {
    const r = requestAt(x, t, s, limit); if (!r.fits) problems.push(`turn ${t} does not fit in ${limit} with ${s}`);
    if (s === 'summary' && !r.summary && r.kept.length < t - 1) problems.push(`no summary makes turn ${t} fit in ${limit}`);
  }
  if (!firstOver(x)) problems.push(`everything fits in ${x.limit}, so nothing is left out`);
  for (const f of x.facts) {
    const has = STRATEGIES.slice(1).filter(s => factsIn(x, requestAt(x, last, s)).includes(f)).length;
    if (has === 0 || has === STRATEGIES.length - 1) problems.push(`${f.text}: the strategies do not differ on it`);
  }
  return problems;
}

// ---- prompt caching -----------------------------------------------------------------------------------------------
/** Where the part that changes with every request goes; `window`: at the end, and only the newest turns are sent. */
export type CacheOrder = 'front' | 'end' | 'window';
export const CACHE_ORDERS: readonly CacheOrder[] = ['front', 'end', 'window'];
export interface CacheExplorer {
  view: 'cache'; id: string; title: string; description: string;
  /** Sizes only, in tokens: what never changes, what changes with every request, and the turns. */ stable: { label: string; tokens: number }; changing: { label: string; tokens: number }; turns: { user: number; answer: number }[];
  /** How many of the newest old turns `window` sends. */ window: number;
  /** Made-up prices, against a token read without a cache: to write it and to read it. */ write: number; read: number;
  order: CacheOrder;
}
export interface CachePart { key: string; kind: 'stable' | 'changing' | 'history' | 'question'; tokens: number }
export function cacheParts(x: CacheExplorer, turn: number, order: CacheOrder): CachePart[] {
  const now = x.turns[turn - 1]; if (!now) throw new Error(`no turn ${turn}`);
  const changing: CachePart = { key: `changing ${turn}`, kind: 'changing', tokens: x.changing.tokens }, from = order === 'window' ? Math.max(0, turn - 1 - x.window) : 0;
  return [...order === 'front' ? [changing] : [], { key: 'stable', kind: 'stable', tokens: x.stable.tokens },
    ...x.turns.slice(from, turn - 1).flatMap((t, i): CachePart[] => [{ key: `user ${from + i + 1}`, kind: 'history', tokens: t.user }, { key: `answer ${from + i + 1}`, kind: 'history', tokens: t.answer }]),
    { key: `user ${turn}`, kind: 'question', tokens: now.user }, ...order === 'front' ? [] : [changing]];
}
export interface CachedRequest { turn: number; parts: (CachePart & { hit: boolean })[]; input: number; hit: number; /** In tokens read without a cache. */ cost: number }
/** Every request, when the one before is still in the cache: only what is the same from the very beginning is read from it, the rest is written. */
export function cachedRuns(x: CacheExplorer, order: CacheOrder): CachedRequest[] {
  let before: CachePart[] = [];
  return x.turns.map((_, i) => {
    const parts = cacheParts(x, i + 1, order), differs = parts.findIndex((p, n) => before[n]?.key !== p.key), same = differs < 0 ? parts.length : differs;
    before = parts;
    const input = sum(parts.map(p => p.tokens)), hit = sum(parts.slice(0, same).map(p => p.tokens));
    return { turn: i + 1, parts: parts.map((p, n) => ({ ...p, hit: n < same })), input, hit, cost: hit * x.read + (input - hit) * x.write };
  });
}
/** What the whole conversation costs with the cache, for every 100 without one (the same requests). */
export const cacheShare = (x: CacheExplorer, order: CacheOrder) => { const runs = cachedRuns(x, order); return sum(runs.map(r => r.cost)) / sum(runs.map(r => r.input)) * 100; };
export function cacheProblems(x: CacheExplorer): string[] {
  const problems: string[] = [], whole = (n: number) => Number.isInteger(n) && n > 0;
  if (x.turns.length < 3 || x.turns.length > MAX_TURNS) return [`there are 3 to ${MAX_TURNS} turns`];
  if (![x.stable.tokens, x.changing.tokens, ...x.turns.flatMap(t => [t.user, t.answer])].every(whole)) problems.push('a size is not a whole number above 0');
  if (!whole(x.window) || x.window >= x.turns.length - 1) problems.push('the window never leaves a turn out');
  if (!(x.read > 0 && x.read < 1 && x.write >= 1)) problems.push('to read from the cache is cheaper than without one, to write to it is not');
  return problems;
}
export type ContextExplorer = HistoryExplorer | CacheExplorer;
export const contextProblems = (x: ContextExplorer) => x.view === 'history' ? historyProblems(x) : cacheProblems(x);
