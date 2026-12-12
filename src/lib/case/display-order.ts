import type { CaseCard, CaseExercise, CaseLessonContent, CaseScenario } from './types';

/**
 * MIS-5: the order a classify exercise's items are shown in, on the board and in the scenario's card list above it.
 * Lessons were written category by category more often than not, so a learner could answer by position. A lesson's own
 * order is kept when it tells nothing; otherwise the cards are shuffled by a generator seeded with the scenario's id, so
 * the order is the same on the server, in the browser and after every reload. Only the order is decided here: the
 * lesson's data, the check and the answers are as written. Used where the page is built (case-lesson.tsx, on the
 * server), so the board gets its items in order and the keyboard and screen readers follow what is seen.
 */

/**
 * What the order of a list gives away about its categories (`kinds`, the category of each item in order; `options`, the
 * categories as the exercise lists them):
 * - clustered: as many runs of one category as there are categories, or closer to that than to what chance gives;
 * - cyclic: the categories repeat with a period (one exception allowed in a longer list), or two categories alternate;
 * - options: one item per category, in the order of the options or the reverse.
 */
export function orderTells(kinds: readonly string[], options: readonly string[]): 'clustered' | 'cyclic' | 'options' | undefined {
  const n = kinds.length, counts = new Map<string, number>();
  for (const k of kinds) counts.set(k, (counts.get(k) ?? 0) + 1);
  if (counts.size < 2) return undefined;
  if (counts.size === n) {
    const at = kinds.map(k => options.indexOf(k)), step = Math.sign(at[1] - at[0]);
    return n > 2 && at.every((x, i) => !i || Math.sign(x - at[i - 1]) === step) ? 'options' : undefined;
  }
  const runs = kinds.filter((k, i) => k !== kinds[i - 1]).length;
  // The mean number of runs over all orders of the same items.
  const chance = 1 + (n * n - [...counts.values()].reduce((sum, c) => sum + c * c, 0)) / n;
  if (runs <= (counts.size + chance) / 2) return 'clustered';
  for (let period = 2; period * 2 <= n; period++) {
    const breaks = kinds.filter((k, i) => i >= period && k !== kinds[i - period]).length;
    if (breaks <= (n - period >= 6 ? 1 : 0)) return 'cyclic';
  }
  return counts.size === 2 && n >= 4 && runs >= (n + chance) / 2 ? 'cyclic' : undefined;
}

/** A generator of integers below a bound, seeded by a text (FNV-1a, then mulberry32): integers only, the same everywhere. */
function seeded(text: string): (below: number) => number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  return below => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) % below;
  };
}
function shuffled<T>(list: readonly T[], seed: string): T[] {
  const out = [...list], next = seeded(seed);
  for (let i = out.length - 1; i > 0; i--) { const j = next(i + 1); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}

type Classify = CaseExercise & { kind: 'classify' };
const tells = (e: Classify, order: readonly string[]) => orderTells(order.map(i => e.answer[i]), e.categories.map(c => c.id)) !== undefined;
/** More than enough: a shuffle that tells nothing is found within a few tries. */
const TRIES = 500;

/**
 * A scenario's cards as the page lists them. When their order gives away a classify exercise on them, that exercise's
 * cards are shuffled among their own places (a card it does not use stays where the lesson put it) until the order tells
 * nothing about any classify exercise of the scenario.
 */
export function displayedCards(cases: CaseLessonContent, scenario: CaseScenario): CaseCard[] {
  const cards = scenario.cards ?? [], on = cases.exercises.filter((e): e is Classify => e.kind === 'classify' && e.scenario === scenario.id);
  const given = (order: readonly CaseCard[]) => on.filter(e => tells(e, order.map(c => c.id).filter(i => e.items.includes(i))));
  const moving = new Set(given(cards).flatMap(e => e.items));
  if (!moving.size) return cards;
  const places = cards.flatMap((c, i) => moving.has(c.id) ? [i] : []);
  for (let t = 0; t < TRIES; t++) {
    const order = [...cards];
    shuffled(places, `${scenario.id}#${t}`).forEach((from, i) => { order[places[i]] = cards[from]; });
    if (!given(order).length) return order;
  }
  return cards;
}

/** An exercise as the board shows it: a classify whose own order gives its answer away takes the order of the card list. */
export function displayedExercise(cases: CaseLessonContent, exercise: CaseExercise): CaseExercise {
  if (exercise.kind !== 'classify' || !tells(exercise, exercise.items)) return exercise;
  const scenario = cases.scenarios.find(s => s.id === exercise.scenario);
  return scenario ? { ...exercise, items: displayedCards(cases, scenario).map(c => c.id).filter(i => exercise.items.includes(i)) } : exercise;
}
