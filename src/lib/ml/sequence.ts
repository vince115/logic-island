import { isSeed, mulberry32 } from '@/lib/llm/prng';
import { exp, log } from './strict';

/**
 * ENG-GEN6 (GE10, docs/curriculum/GEN2_GENERATIVE_ENGINES.md §9): the sequence-model activity. A tune is a list of
 * tokens; the model is counted, not trained: what comes after the last `order` tokens, in the tunes (of one condition,
 * or all). Making a tune picks one token at a time, by its count raised to 1 / temperature, with a seeded draw, until it
 * picks the end or reaches the longest length. Only +, ×, ÷ and the strict exp and log, so every platform gives the
 * same tune for the same seed.
 *
 * The making loop takes any `NextModel`: the counted model is the only one here. Another way to give the chances of the
 * next token from the history (DL15, DL20) plugs in there; none is implemented.
 */
export const START = '^', END = '$';
export interface Tune { label: string; /** The condition it was written under, such as a mood. */ tag: string; notes: string[] }
export const MELODY_VIEWS = ['make', 'counts'] as const;
export type MelodyView = typeof MELODY_VIEWS[number];
export interface MelodyExplorer {
  type: 'melody'; id: string; title: string; description: string; views: MelodyView[]; dataset?: undefined;
  tunes: Tune[];
  /** How many tokens back the model looks; the first is the one at first. */
  orders: number[];
  /** The first is the one at first. */
  temperatures: number[];
  /** Whether the condition (a tag) may be chosen. */
  tagged: boolean;
  /** Tunes whose first `opening` notes may be given, by place; none: no opening is offered. */
  openings: number[]; opening: number;
  /** A made tune stops here if it has not picked the end. */
  longest: number;
  seed: number;
}
export type Sequenced = Pick<MelodyExplorer, 'tunes' | 'longest'>;

/** The tokens in the order they first appear, and the end last. */
export const vocabularyOf = (tunes: readonly Tune[]): string[] => [...new Set(tunes.flatMap(t => t.notes)), END];
export const tagsOf = (tunes: readonly Tune[]): string[] => [...new Set(tunes.map(t => t.tag))];
const padded = (notes: readonly string[], order: number) => [...Array<string>(order).fill(START), ...notes];

export interface Chance { token: string; count: number; chance: number }
/** Given the history so far (START marks first), the tokens that may come next and their weights. */
export type NextModel = (history: readonly string[]) => readonly { token: string; count: number }[];

/** The counted model: after the last `order` tokens of the history, how often each token came next in the tunes. */
export function counted(tunes: readonly Tune[], order: number, tag?: string): NextModel {
  const table = new Map<string, Map<string, number>>(), vocabulary = vocabularyOf(tunes);
  for (const t of tunes) {
    if (tag !== undefined && t.tag !== tag) continue;
    const all = [...padded(t.notes, order), END];
    for (let i = order; i < all.length; i++) {
      const key = all.slice(i - order, i).join(' '), next = table.get(key) ?? new Map<string, number>();
      next.set(all[i], (next.get(all[i]) ?? 0) + 1); table.set(key, next);
    }
  }
  return history => {
    const seen = table.get(order ? history.slice(-order).join(' ') : '');
    return seen ? vocabulary.filter(v => seen.has(v)).map(token => ({ token, count: seen.get(token)! })) : [];
  };
}
/** Each count raised to 1 / temperature, as shares: at 1 the counts themselves. */
export function chancesOf(next: readonly { token: string; count: number }[], temperature: number): Chance[] {
  const weights = next.map(n => temperature === 1 ? n.count : exp(log(n.count) / temperature)), all = weights.reduce((a, b) => a + b, 0);
  return next.map((n, i) => ({ ...n, chance: weights[i] / all }));
}
/** The first token whose running total of chances passes u (0 ≤ u < 1). */
export function picked(chances: readonly Chance[], u: number): Chance {
  let total = 0;
  for (const c of chances) { total += c.chance; if (u < total) return c; }
  return chances[chances.length - 1];
}

export interface Step { context: string[]; chances: Chance[]; token: string }
export interface Made { notes: string[]; steps: Step[]; /** It picked the end before the longest length. */ ended: boolean }
/** One tune: the opening as given, then one token at a time. Throws when the model has never seen the context. */
export function make(model: NextModel, order: number, temperature: number, longest: number, seed: number, opening: readonly string[] = []): Made {
  const next = mulberry32(seed), history = padded(opening, order), steps: Step[] = [];
  while (history.length - order < longest) {
    const chances = chancesOf(model(history), temperature);
    if (!chances.length) throw new Error('the model has never seen this context');
    const c = picked(chances, next());
    steps.push({ context: history.slice(history.length - order), chances, token: c.token });
    if (c.token === END) return { notes: history.slice(order), steps, ended: true };
    history.push(c.token);
  }
  return { notes: history.slice(order), steps, ended: false };
}
export const seedOf = (seed: number, i: number) => (seed + 7919 * i) % 0x100000000;

/** Where a made tune comes from: the tune it is all of (−1: none), and its longest run of notes found in one tune. */
export function reading(tunes: readonly Tune[], made: Made): { copy: number; longest: number } {
  const copy = made.ended ? tunes.findIndex(t => t.notes.length === made.notes.length && t.notes.every((n, i) => n === made.notes[i])) : -1;
  let longest = 0;
  for (const t of tunes) for (let a = 0; a < made.notes.length; a++) for (let b = 0; b < t.notes.length; b++) {
    let k = 0; while (a + k < made.notes.length && b + k < t.notes.length && made.notes[a + k] === t.notes[b + k]) k++;
    if (k > longest) longest = k;
  }
  return { copy, longest };
}

export const RUNS = 60;
export interface Way { order: number; temperature: number; tag?: string; opening?: number }
export interface SequenceSummary { copies: number; fresh: number; unfinished: number; fits: number; longest: number }
/** Of RUNS tunes (seeds seedOf(seed, 1000 + k)): how many copy a tune, how many are new and end, how many never end, how many end at a length some tune has, and the mean longest run copied. */
export function sequenceSummary(x: Sequenced & Pick<MelodyExplorer, 'opening'>, way: Way, seed: number): SequenceSummary {
  const model = counted(x.tunes, way.order, way.tag), opening = way.opening === undefined ? [] : x.tunes[way.opening].notes.slice(0, x.opening);
  const lengths = new Set(x.tunes.map(t => t.notes.length));
  let copies = 0, fresh = 0, unfinished = 0, fits = 0, longest = 0;
  for (let k = 0; k < RUNS; k++) {
    const made = make(model, way.order, way.temperature, x.longest, seedOf(seed, 1000 + k), opening), read = reading(x.tunes, made);
    if (!made.ended) unfinished++; else if (read.copy >= 0) copies++; else fresh++;
    if (made.ended && lengths.has(made.notes.length)) fits++;
    longest += read.longest;
  }
  return { copies, fresh, unfinished, fits, longest: longest / RUNS };
}

export const isMelody = (x: { type?: string }): x is MelodyExplorer => x.type === 'melody';

// ---- queries ------------------------------------------------------------------------------------------------------
export type SequenceQuery =
  /** The chance of a token after a context, counted in the tunes (of one tag), at a temperature. */
  | { of: 'next-chance'; tunes: Tune[]; context: string[]; token: string; temperature: number; tag?: string; dataset?: undefined }
  /** Of RUNS made tunes, one of sequenceSummary's numbers. */
  | { of: 'sequence-end'; explorer: Sequenced & Pick<MelodyExplorer, 'opening'>; way: Way; seed: number; what: keyof SequenceSummary; dataset?: undefined };
export const SEQUENCE_QUERIES = { 'next-chance': 'number', 'sequence-end': 'number' } as const satisfies Record<SequenceQuery['of'], 'number'>;
export const isSequenceQuery = (q: { of: string }): q is SequenceQuery => Object.hasOwn(SEQUENCE_QUERIES, q.of);
function sound(problems: readonly string[]) { if (problems.length) throw new Error(problems.join('; ')); }
export function sequenceQueryValue(q: SequenceQuery): number {
  if (q.of === 'next-chance') {
    sound([...tunesProblems(q.tunes), ...temperatureOk(q.temperature), ...tagOk(q.tunes, q.tag)]);
    // The context is the last tokens as the model sees them: START marks stand before a tune's first note.
    const chance = chancesOf(counted(q.tunes, q.context.length, q.tag)(q.context), q.temperature).find(c => c.token === q.token);
    if (!chance) throw new Error('the token never comes after this context');
    return chance.chance;
  }
  sound([...tunesProblems(q.explorer.tunes), ...wayProblems(q.explorer, q.way), ...isSeed(q.seed) ? [] : ['a seed must be an integer 0…4294967295']]);
  return sequenceSummary(q.explorer, q.way, q.seed)[q.what];
}

// ---- checks -------------------------------------------------------------------------------------------------------
const whole = (n: number, low: number, high: number) => Number.isInteger(n) && n >= low && n <= high;
const distinct = <T>(list: readonly T[], what: string) => new Set(list).size === list.length ? [] : [`needs distinct ${what}`];
export const TEMPERATURES = [0.25, 4] as const;
const temperatureOk = (t: number) => t >= TEMPERATURES[0] && t <= TEMPERATURES[1] ? [] : [`a temperature is ${TEMPERATURES[0]}…${TEMPERATURES[1]}`];
const tagOk = (tunes: readonly Tune[], tag?: string) => tag === undefined || tagsOf(tunes).includes(tag) ? [] : ['an unknown tag'];
function tunesProblems(tunes: readonly Tune[]): string[] {
  const ok = tunes.length >= 2 && tunes.length <= 8 && tunes.every(t => t.label.trim() && t.tag.trim() && t.notes.length >= 3 && t.notes.length <= 16 && t.notes.every(n => /^\S+$/.test(n) && n !== START && n !== END));
  return [...ok ? [] : ['needs two to eight tunes of 3…16 notes, each with a label and a tag'], ...distinct(tunes.map(t => t.label), 'tune labels'), ...distinct(tunes.map(t => t.notes.join(' ')), 'tunes'), ...vocabularyOf(tunes).length <= 13 ? [] : ['twelve notes at most']];
}
function wayProblems(x: Sequenced & Pick<MelodyExplorer, 'opening'>, way: Way): string[] {
  const opening = way.opening === undefined ? undefined : x.tunes[way.opening];
  return [...whole(way.order, 0, 4) ? [] : ['looks back 0…4 tokens'], ...temperatureOk(way.temperature), ...tagOk(x.tunes, way.tag),
    ...way.opening === undefined || opening && (way.tag === undefined || opening.tag === way.tag) ? [] : ['an opening is a tune of the tag'], ...whole(x.longest, 4, 40) ? [] : ['stops at 4…40 notes'], ...whole(x.opening, 0, 8) && x.tunes.every(t => t.notes.length > x.opening) ? [] : ['an opening of 0…8 notes, shorter than every tune']];
}
export function melodyProblems(x: MelodyExplorer): string[] {
  const views = x.views.length && new Set(x.views).size === x.views.length && x.views.every(v => (MELODY_VIEWS as readonly string[]).includes(v)) ? [] : [`needs distinct views of ${MELODY_VIEWS.join(', ')}`];
  return [...!x.title.trim() || !x.description.trim() ? ['needs a title and a description'] : [], ...views, ...tunesProblems(x.tunes),
    ...x.orders.length ? [] : ['offers an order'], ...distinct(x.orders, 'orders'), ...x.orders.flatMap(order => whole(order, 0, 4) ? [] : ['looks back 0…4 tokens']),
    ...x.temperatures.length ? [] : ['offers a temperature'], ...distinct(x.temperatures, 'temperatures'), ...x.temperatures.flatMap(temperatureOk),
    ...x.tagged && tagsOf(x.tunes).length < 2 ? ['a condition needs two tags or more'] : [],
    ...distinct(x.openings, 'openings'), ...x.openings.every(i => whole(i, 0, x.tunes.length - 1)) ? [] : ['an opening is one of the tunes'], ...x.openings.length && x.opening < 1 ? ['an opening of 1 note or more'] : [],
    ...whole(x.longest, 4, 40) ? [] : ['stops at 4…40 notes'], ...whole(x.opening, 0, 8) && x.tunes.every(t => t.notes.length > x.opening) ? [] : ['an opening of 0…8 notes, shorter than every tune'], ...isSeed(x.seed) ? [] : ['a seed must be an integer 0…4294967295']];
}
