import { exp, normal } from '@/lib/ml/strict';
import { isSeed, mulberry32 } from './prng';

/*
 * ENG-LLM-L (docs/curriculum/LLM21_MODEL_AND_CAPSTONE_ENGINES.md §6 L), LLM22: what a model does when it writes. `cache` runs a tiny attention (seeded weights, not a
 * trained model) with and without its keys and values kept; `slots` is a schedule; `draft` is speculative decoding over two tables of chances; `speed` is the sum behind its
 * gain. Only + − × ÷, √ and strict.ts, so every machine gives the same numbers.
 */

// ---- a cache of keys and values ------------------------------------------------------------------------------------------------
export interface CacheExplorer {
  view: 'cache'; id: string; title: string; description: string; seed: number;
  /** The prompt and the answer, token by token: the course's words. */ prompt: string[]; answer: string[]; cached: boolean;
  /** A made-up model, for the size of its cache. */ model: { layers: number; heads: number; size: number };
}
const WIDTH = 4, LAYERS = 2;
type Row = number[];
/** Two layers of attention with weights from a seed. What each layer keeps is the key and the value of every position. */
function toyModel(seed: number, positions: number) {
  const u = mulberry32(seed), table = (rows: number) => Array.from({ length: rows }, () => Array.from({ length: WIDTH }, () => normal(u) * 0.5)), input = table(positions), layers = Array.from({ length: LAYERS }, () => ({ q: table(WIDTH), k: table(WIDTH), v: table(WIDTH) }));
  const dot = (a: Row, b: Row) => a.reduce((s, v, i) => s + v * b[i], 0), times = (m: Row[], x: Row) => m.map(r => dot(r, x));
  return { empty: () => layers.map(() => ({ k: [] as Row[], v: [] as Row[] })),
    /** Reads positions from..to − 1, adds their keys and values to what is kept, and gives the numbers of the last. */
    read(kept: { k: Row[]; v: Row[] }[], from: number, to: number): Row {
      let last: Row = [];
      for (let p = from; p < to; p++) { let x = input[p]; layers.forEach((l, i) => { const c = kept[i]; c.k.push(times(l.k, x)); c.v.push(times(l.v, x)); const q = times(l.q, x), s = c.k.map(k => exp(dot(q, k) / 2)), all = s.reduce((a, b) => a + b, 0); x = x.map((v, j) => v + s.reduce((a, w, n) => a + w * c.v[n][j], 0) / all); }); last = x; }
      return last;
    } };
}
export interface CacheStep { /** 0 reads the prompt; after that, each step reads the token just written. */ step: number; /** Positions worked out in this step, and those taken from the cache. */ computed: number; reused: number; /** Positions the cache holds afterwards. */ stored: number; writes: string; /** What the toy model has at the last position. */ last: Row }
export function cacheRun(x: CacheExplorer, cached: boolean): { steps: CacheStep[]; total: number } {
  const model = toyModel(x.seed, x.prompt.length + x.answer.length), steps: CacheStep[] = []; let kept = model.empty();
  x.answer.forEach((writes, step) => { const upTo = x.prompt.length + step, from = cached && step ? upTo - 1 : 0; if (!cached) kept = model.empty(); const last = model.read(kept, from, upTo); steps.push({ step, computed: upTo - from, reused: from, stored: cached ? upTo : 0, writes, last }); });
  return { steps, total: steps.reduce((s, t) => s + t.computed, 0) };
}
/** Bytes that one position takes: a key and a value in every layer and head, 16 bits each. */
export const positionBytes = (m: CacheExplorer['model']) => 2 * m.layers * m.heads * m.size * 2;
export function cacheProblems(x: CacheExplorer): string[] {
  const problems: string[] = []; if (!isSeed(x.seed)) problems.push('the seed is not one'); if (x.prompt.length < 2 || x.answer.length < 3 || [...x.prompt, ...x.answer].some(w => !w.trim())) problems.push('a prompt of two tokens or more, and an answer of three or more'); if (Object.values(x.model).some(v => !Number.isInteger(v) || v < 1)) problems.push('a model is described by whole numbers');
  if (problems.length) return problems; const a = cacheRun(x, true).steps, b = cacheRun(x, false).steps; if (a.some((s, i) => s.last.some((v, j) => v !== b[i].last[j]))) problems.push('the cache changes what the model works out');
  return problems;
}

// ---- who sits where ------------------------------------------------------------------------------------------------------------
export const WAYS = ['static', 'continuous'] as const;
export type Way = (typeof WAYS)[number];
export interface SlotsExplorer { view: 'slots'; id: string; title: string; description: string; /** In order of arrival; the first step is 1. */ requests: { id: string; label: string; arrive: number; length: number }[]; slots: number; way: Way }
export interface Cell { state: 'write' | 'held' | 'empty'; request?: string }
/** One token for each request in a step. A static batch takes new requests only when every one of the last has finished; a continuous one fills a place as soon as it is free. */
export function slotsRun(x: SlotsExplorer, way: Way): { rows: Cell[][]; finish: Record<string, number>; steps: number; unused: number } {
  const waiting = [...x.requests], places: ({ id: string; left: number } | undefined)[] = Array.from({ length: x.slots }, () => undefined), rows: Cell[][] = [], finish: Record<string, number> = {};
  for (let step = 1; waiting.length || places.some(p => p?.left); step++) {
    if (way === 'continuous' || places.every(p => !p?.left)) places.forEach((p, i) => { if (way === 'static' || !p?.left) { places[i] = waiting[0]?.arrive <= step ? { id: waiting[0].id, left: waiting.shift()!.length } : undefined; } });
    rows.push(places.map(p => { if (!p) return { state: 'empty' }; if (!p.left) return { state: 'held', request: p.id }; p.left--; if (!p.left) finish[p.id] = step; return { state: 'write', request: p.id }; }));
  }
  return { rows, finish, steps: rows.length, unused: rows.flat().filter(c => c.state !== 'write').length };
}
export function slotsProblems(x: SlotsExplorer): string[] {
  const problems: string[] = [], whole = (v: number) => Number.isInteger(v) && v >= 1; if (!whole(x.slots) || x.slots < 2 || x.slots > 6) problems.push('there are 2 to 6 places'); if (!x.requests.every((r, i) => whole(r.arrive) && whole(r.length) && (!i || r.arrive >= x.requests[i - 1].arrive))) problems.push('requests come in order of arrival, and write one token or more');
  if (new Set(x.requests.map(r => r.id)).size < x.requests.length || x.requests.length <= x.slots) problems.push('there are more requests than places, each with its own id'); if (problems.length) return problems;
  if (slotsRun(x, 'static').rows.length > 40) problems.push('the schedule is too long to look at'); if (slotsRun(x, 'static').steps <= slotsRun(x, 'continuous').steps) problems.push('the two ways take equally long: there is nothing to see');
  return problems;
}

// ---- a small model writes ahead ------------------------------------------------------------------------------------------------
export interface DraftExplorer {
  view: 'draft'; id: string; title: string; description: string; words: string[]; /** The word everything starts after. */ start: number;
  /** For each word, the chances of the next: what the large model says, and what the small one says. */ big: number[][]; small: number[][]; /** How many words the small model writes ahead. */ lengths: number[]; length: number; rounds: number; seed: number;
}
const total = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);
/** The chance that a word of the small model is kept: min(1, p ÷ q). */
export const keepChance = (p: number, q: number) => p >= q ? 1 : p / q;
/** The chance that a drafted word is kept, over all words: the sum of the smaller of the two. */
export const keptShare = (p: readonly number[], q: readonly number[]) => total(p.map((v, i) => Math.min(v, q[i])));
/** Where the word comes from after a refusal: what the large model has more of than the small one, made to add up to 1. */
export function remainder(p: readonly number[], q: readonly number[]): number[] { const more = p.map((v, i) => v > q[i] ? v - q[i] : 0), all = total(more); if (!(all > 0)) throw new Error('the two models agree: nothing is refused'); return more.map(v => v / all); }
const pick = (chances: readonly number[], u: number) => { let sum = 0; for (let i = 0; i < chances.length; i++) { sum += chances[i]; if (u < sum) return i; } return chances.reduce((last, v, i) => v > 0 ? i : last, 0); };
export interface Check { word: number; after: number; p: number; q: number; chance: number; u: number; kept: boolean }
export interface Round { drafted: number[]; checks: Check[]; /** The word the large model adds: after a refusal from the remainder, otherwise from its own chances. */ extra: number; refused: boolean; /** What the round has written. */ written: number[] }
/** One round: the small model writes `length` words, the large one checks them in order and adds one of its own. */
export function draftRound(x: Pick<DraftExplorer, 'big' | 'small'>, from: number, length: number, u: () => number): Round {
  const drafted: number[] = []; for (let at = from; drafted.length < length; at = drafted[drafted.length - 1]) drafted.push(pick(x.small[at], u()));
  const checks: Check[] = [], written: number[] = []; let at = from;
  for (const word of drafted) { const p = x.big[at][word], q = x.small[at][word], chance = keepChance(p, q), roll = u(), kept = roll < chance; checks.push({ word, after: at, p, q, chance, u: roll, kept }); if (!kept) { const extra = pick(remainder(x.big[at], x.small[at]), u()); return { drafted, checks, extra, refused: true, written: [...written, extra] }; } written.push(word); at = word; }
  const extra = pick(x.big[at], u()); return { drafted, checks, extra, refused: false, written: [...written, extra] };
}
export function draftRun(x: DraftExplorer, length: number, seed = x.seed): { rounds: Round[]; written: number } {
  const u = mulberry32(seed), rounds: Round[] = []; let at = x.start; for (let i = 0; i < x.rounds; i++) { const r = draftRound(x, at, length, u); rounds.push(r); at = r.written[r.written.length - 1]; }
  return { rounds, written: total(rounds.map(r => r.written.length)) };
}
export function draftProblems(x: DraftExplorer): string[] {
  const problems: string[] = [], n = x.words.length, table = (t: number[][]) => t.length === n && t.every(r => r.length === n && r.every(v => v >= 0 && v <= 1) && Math.abs(total(r) - 1) < 1e-9);
  if (n < 2 || !table(x.big) || !table(x.small)) problems.push('both models give every word chances that add up to 1'); if (!Number.isInteger(x.start) || x.start < 0 || x.start >= n) problems.push('it starts after one of the words'); if (!isSeed(x.seed)) problems.push('the seed is not one');
  if (!x.lengths.includes(x.length) || x.lengths.length < 2 || x.lengths.some((v, i) => !Number.isInteger(v) || v < 1 || v > 8 || i > 0 && v <= x.lengths[i - 1])) problems.push('a draft has 1 to 8 words, in two lengths or more'); if (!Number.isInteger(x.rounds) || x.rounds < 1 || x.rounds > 12) problems.push('there are 1 to 12 rounds');
  if (!problems.length && x.big.some((p, i) => { const a = keptShare(p, x.small[i]); return a < 0.2 || a > 0.98; })) problems.push('after some word the two models are the same, or have next to nothing in common');
  return problems;
}

// ---- what it is worth ----------------------------------------------------------------------------------------------------------
export interface SpeedExplorer { view: 'speed'; id: string; title: string; description: string; /** The chance that a drafted word is kept. */ keeps: number[]; keep: number; /** What a run of the small model costs, with the large one as 1. */ costs: number[]; cost: number; /** Drafts of 0 to this many words are compared. */ most: number }
/** Words in a round, if every drafted word is kept with the same chance and independently: 1 + a + a² + … + aᵍ. */
export const wordsARound = (keep: number, length: number) => { let sum = 1, power = 1; for (let i = 0; i < length; i++) { power *= keep; sum += power; } return sum; };
/** Words for the price of one run of the large model. A round is taken to cost one such run and `length` of the small one; that checking several words at once takes longer is left out. */
export const gain = (keep: number, cost: number, length: number) => wordsARound(keep, length) / (1 + length * cost);
export const bestLength = (x: SpeedExplorer, keep: number, cost: number) => { let best = 0; for (let g = 1; g <= x.most; g++) if (gain(keep, cost, g) > gain(keep, cost, best)) best = g; return best; };
export function speedProblems(x: SpeedExplorer): string[] {
  const problems: string[] = [], list = (l: number[], first: number) => l.length > 1 && l.includes(first) && l.every((v, i) => v > 0 && v < 1 && (!i || v > l[i - 1])); if (!list(x.keeps, x.keep) || !list(x.costs, x.cost)) problems.push('two or more chances and costs between 0 and 1, from low to high'); if (!Number.isInteger(x.most) || x.most < 4 || x.most > 12) problems.push('drafts of up to 4 to 12 words are compared');
  if (!problems.length) for (const k of x.keeps) for (const c of x.costs) { const [a, b] = Array.from({ length: x.most + 1 }, (_, g) => gain(k, c, g)).sort((p, q) => q - p); if (a - b < 0.002) problems.push(`with ${k} kept at a cost of ${c}, two lengths are too close to say which is best`); }
  return problems;
}
export type InferenceExplorer = CacheExplorer | SlotsExplorer | DraftExplorer | SpeedExplorer;
export const inferenceProblems = (x: InferenceExplorer) => x.view === 'cache' ? cacheProblems(x) : x.view === 'slots' ? slotsProblems(x) : x.view === 'draft' ? draftProblems(x) : speedProblems(x);
