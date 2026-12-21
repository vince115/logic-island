import { isSeed, mulberry32 } from '@/lib/llm/prng';
import { guess, levelsOf, SCHEDULES, stepDown, visits, type Level, type ScheduleName, type Source } from './diffusion';
import { IMAGE_TOKENS_VIEWS, imageTokensProblems, imageValue, type ImageQuery, type ImageTokensExplorer } from './image-tokens';
import { exp, normal } from './strict';

/*
 * ENG-GEN4 (docs/curriculum/GEN2_GENERATIVE_ENGINES.md §7): how the parts of a generative system fit together.
 * GE6 stages: what each stage hands on, how many numbers that is and how often the stage runs; plain multiplication, no time is claimed.
 * GE7 attention: which words each part of a picture looks at, from short vectors the lesson writes.
 * GE8 control: several conditions at once, each with a weight, on a plane whose two directions are two traits.
 * GE11 image-tokens (image-tokens.ts): how many tokens a picture takes.
 * Nothing is trained. strict.ts's rule.
 */

// ---- GE6: stages ----------------------------------------------------------------------------------------------------
/** A number, or a setting's value × times ÷ by, rounded up: a picture is cut into whole patches. */
export type Size = number | { of: string; times?: number; by?: number };
export interface Setting { id: string; label: string; unit: string; /** The first is the one at first. */ options: number[] }
export interface Part { name: string; size: Size }
export interface Stage { label: string; does: string; /** What it hands on: the sizes are multiplied. */ out: Part[]; /** How often it runs: multiplied; none: once. */ calls?: Size[] }
/** flow: every stage with the settings chosen; cost: what each setting does to the stage that runs most. */
export const STAGES_VIEWS = ['flow', 'cost'] as const;
export type StagesView = typeof STAGES_VIEWS[number];
export interface StagesExplorer { type: 'stages'; id: string; title: string; description: string; views: StagesView[]; dataset?: undefined; settings: Setting[]; stages: Stage[]; /** The stage whose work the cost view counts, by place from 0, and what it would hand on done another way. */ heavy: number; versus?: { label: string; out: Part[] } }
export type Settings = Readonly<Record<string, number>>;
export const firstSettings = (list: readonly Setting[]): Settings => Object.fromEntries(list.map(s => [s.id, s.options[0]]));
export function sizeOf(size: Size, settings: Settings): number {
  if (typeof size === 'number') return size;
  if (!Object.hasOwn(settings, size.of)) throw new Error(`no setting ${size.of}`);
  return Math.ceil(settings[size.of] * (size.times ?? 1) / (size.by ?? 1));
}
const product = (list: readonly Size[], settings: Settings) => list.reduce<number>((all, s) => all * sizeOf(s, settings), 1);
export const numbersOf = (out: readonly Part[], settings: Settings) => product(out.map(p => p.size), settings);
export const callsOf = (s: Stage, settings: Settings) => product(s.calls ?? [], settings);
export const workOf = (s: Stage, settings: Settings) => numbersOf(s.out, settings) * callsOf(s, settings);

// ---- GE7: attention -------------------------------------------------------------------------------------------------
/** words: where in the picture a word is looked at; patches: which words one part looks at. */
export const ATTENTION_VIEWS = ['words', 'patches'] as const;
export type AttentionView = typeof ATTENTION_VIEWS[number];
export interface AttentionExplorer { type: 'attention'; id: string; title: string; description: string; views: AttentionView[]; dataset?: undefined; words: { label: string; key: number[] }[]; /** Row by row, as many rows as columns; several parts may show the same thing. */ patches: { label: string; query: number[] }[] }
/** softmax of query · key ÷ √d over the words: how much of each word a part takes. */
export function attend(query: readonly number[], keys: readonly (readonly number[])[]): number[] {
  const root = Math.sqrt(query.length), scores = keys.map(k => { let sum = 0; for (let i = 0; i < query.length; i++) sum += query[i] * k[i]; return sum / root; });
  let top = -Infinity; for (const s of scores) if (s > top) top = s;
  const parts = scores.map(s => exp(s - top)), all = parts.reduce((a, b) => a + b, 0);
  return parts.map(p => p / all);
}

// ---- GE8: several conditions ----------------------------------------------------------------------------------------
/** ends: where the noises end; weights: the same counted for every weight of one condition. */
export const CONTROL_VIEWS = ['ends', 'weights'] as const;
export type ControlView = typeof CONTROL_VIEWS[number];
export interface Trait { name: string; values: string[] }
/** Asks for a value of one of the two traits. */
export interface Condition { label: string; trait: 0 | 1; value: number }
/** One example for every pair of values; the first trait runs along the plane's first direction. */
export interface ControlExplorer { type: 'control'; id: string; title: string; description: string; views: ControlView[]; dataset?: undefined; traits: [Trait, Trait]; spread: number; conditions: Condition[]; weights: number[]; /** Each condition's weight at first. */ start: number[]; schedule: ScheduleName; levels: number; steps: number; seed: number }
type Controlled = Pick<ControlExplorer, 'traits' | 'spread' | 'conditions' | 'schedule' | 'levels' | 'steps'>;
/** How far the outer values lie from the middle. */
const REACH = 1.2;
export const placeOf = (value: number, of: number) => of === 1 ? 0 : -REACH + 2 * REACH * value / (of - 1);
/** The examples; `values` holds the two traits' values of each. */
export function grid({ traits: [a, b], spread }: Pick<ControlExplorer, 'traits' | 'spread'>): Source & { values: [number, number][] } {
  const values = a.values.flatMap((_, i) => b.values.map((_, j): [number, number] => [i, j]));
  return { spread, values, examples: values.map(([i, j], kind) => ({ kind, values: [placeOf(i, a.values.length), placeOf(j, b.values.length)] })) };
}
/** Which value of a trait a place is nearest to. */
export const valueAt = (trait: Trait, at: number) => { let best = 0; for (let k = 1; k < trait.values.length; k++) if (Math.abs(at - placeOf(k, trait.values.length)) < Math.abs(at - placeOf(best, trait.values.length))) best = k; return best; };
/** The guess without any condition, and from it every condition's pull × its weight. The pulls are simply added: no condition knows of another. */
export function controlledEnd(x: Controlled, weights: readonly number[], seed: number, all = grid(x), levels: readonly Level[] = levelsOf({ name: x.schedule, levels: x.levels })): number[] {
  const on = x.conditions.flatMap((c, i) => weights[i] ? [{ weight: weights[i], source: { spread: x.spread, examples: all.examples.filter((_, e) => all.values[e][c.trait] === c.value) } }] : []);
  const next = mulberry32(seed), path = visits(x.steps, x.levels); let at = [normal(next), normal(next)].map(v => v * levels[x.levels].noise);
  for (let i = 0; i < x.steps; i++) {
    const level = levels[path[i]], plain = guess(all, at, level), clean = [...plain.clean], noise = [...plain.noise];
    for (const c of on) { const g = guess(c.source, at, level); for (let k = 0; k < 2; k++) { clean[k] += c.weight * (g.clean[k] - plain.clean[k]); noise[k] += c.weight * (g.noise[k] - plain.noise[k]); } }
    at = stepDown({ clean, noise, shares: plain.shares }, level, levels[path[i + 1]], 0, []);
  }
  return at;
}
export const TRIES = 60;
export function controlledEnds(x: Controlled, weights: readonly number[], seed: number, runs = TRIES): number[][] {
  const all = grid(x), levels = levelsOf({ name: x.schedule, levels: x.levels }); return Array.from({ length: runs }, (_, k) => controlledEnd(x, weights, seed + k, all, levels));
}
/** For each trait, how many ends are nearest to each of its values. */
export const tally = (traits: ControlExplorer['traits'], ends: readonly (readonly number[])[]) => traits.map((t, d) => { const counts = t.values.map(() => 0); for (const e of ends) counts[valueAt(t, e[d])]++; return counts; });

// ---- in a lesson ----------------------------------------------------------------------------------------------------
export type AssembleExplorer = StagesExplorer | AttentionExplorer | ControlExplorer | ImageTokensExplorer;
export const isStages = (x: { type?: string }): x is StagesExplorer => x.type === 'stages';
export const isAttention = (x: { type?: string }): x is AttentionExplorer => x.type === 'attention';
export const isControl = (x: { type?: string }): x is ControlExplorer => x.type === 'control';
export const isImageTokens = (x: { type?: string }): x is ImageTokensExplorer => x.type === 'image-tokens';
export const isAssemble = (x: { type?: string }): x is AssembleExplorer => isStages(x) || isAttention(x) || isControl(x) || isImageTokens(x);

export type AssembleQuery =
  /** Of a stage, by place from 0, with these settings: the numbers it hands on, how often it runs, or both multiplied. */
  | { of: 'stage'; explorer: Pick<StagesExplorer, 'settings' | 'stages'>; settings: Record<string, number>; stage: number; what: 'numbers' | 'calls' | 'work'; dataset?: undefined }
  /** How much of a word, by place from 0, a part takes. */
  | { of: 'attention'; query: number[]; keys: number[][]; word: number; dataset?: undefined }
  /** Of TRIES noises, how many end at a trait's value. */
  | { of: 'control-end'; explorer: Controlled; weights: number[]; seed: number; trait: 0 | 1; value: number; dataset?: undefined }
  | ImageQuery;
export const ASSEMBLE_QUERIES = { stage: 'number', attention: 'number', 'control-end': 'number', image: 'number' } as const satisfies Record<AssembleQuery['of'], 'number'>;
export const isAssembleQuery = (q: { of: string }): q is AssembleQuery => Object.hasOwn(ASSEMBLE_QUERIES, q.of);
const sound = (problems: string[]) => { if (problems.length) throw new Error(problems.join('; ')); };
export function assembleQueryValue(q: AssembleQuery): number {
  if (q.of === 'stage') {
    const s = q.explorer.stages[q.stage]; sound([...stagesProblems(q.explorer), ...s ? [] : ['an unknown stage'], ...q.explorer.settings.every(e => e.options.includes(q.settings[e.id])) ? [] : ['a setting that is not one of the options']]);
    return q.what === 'numbers' ? numbersOf(s.out, q.settings) : q.what === 'calls' ? callsOf(s, q.settings) : workOf(s, q.settings);
  }
  if (q.of === 'attention') { sound(vectorsOk([q.query, ...q.keys])); const share = attend(q.query, q.keys)[q.word]; if (share === undefined) throw new Error('an unknown word'); return share; }
  if (q.of === 'image') return imageValue(q);
  sound([...controlProblems(q.explorer), ...q.weights.length === q.explorer.conditions.length && q.weights.every(weightOk) ? [] : ['a weight for every condition'], ...isSeed(q.seed) ? [] : ['a seed must be an integer 0…4294967295'], ...q.explorer.traits[q.trait]?.values[q.value] === undefined ? ['an unknown value of a trait'] : []]);
  return tally(q.explorer.traits, controlledEnds(q.explorer, q.weights, q.seed))[q.trait][q.value];
}

const distinct = (list: readonly unknown[], what: string) => !list.length || new Set(list.map(v => JSON.stringify(v))).size !== list.length ? [`needs distinct ${what}`] : [];
const viewsOk = (views: readonly string[], all: readonly string[]) => views.length && new Set(views).size === views.length && views.every(v => all.includes(v)) ? [] : [`needs distinct views of ${all.join(', ')}`];
const vectorsOk = (list: readonly (readonly number[])[]) => list.length > 1 && list[0].length > 0 && list.every(v => v.length === list[0].length && v.every(Number.isFinite)) ? [] : ['needs vectors of one length'];
const weightOk = (w: number) => w >= 0 && w <= 2;
function stagesProblems({ settings, stages }: Pick<StagesExplorer, 'settings' | 'stages'>, more: readonly Part[] = []): string[] {
  const sizes = [...more.map(p => p.size), ...stages.flatMap(s => [...s.out.map(p => p.size), ...s.calls ?? []])];
  return [...distinct(settings.map(s => s.id), 'settings'), ...settings.flatMap(s => distinct(s.options, `options of ${s.id}`)), ...settings.some(s => s.options.some(o => !(o > 0))) ? ['an option is above 0'] : [], ...distinct(stages.map(s => s.label), 'stages'), ...stages.some(s => !s.out.length || !s.does.trim()) ? ['a stage says what it does and hands something on'] : [],
    ...sizes.every(s => typeof s === 'number' ? Number.isInteger(s) && s > 0 : settings.some(e => e.id === s.of) && (s.times ?? 1) > 0 && (s.by ?? 1) > 0) ? [] : ['a size is a whole number or comes from a setting']];
}
function controlProblems(x: Controlled): string[] {
  return [...x.traits.every(t => t.values.length >= 2 && t.values.length <= 3 && new Set(t.values).size === t.values.length) ? [] : ['two or three distinct values for each trait'], ...distinct(x.conditions.map(c => c.label), 'conditions'), ...x.conditions.every(c => x.traits[c.trait]?.values[c.value] !== undefined) ? [] : ['a condition asks for a value there is'],
    ...SCHEDULES.includes(x.schedule) ? [] : [`the schedules are ${SCHEDULES.join(', ')}`], ...Number.isInteger(x.levels) && x.levels >= 2 && x.levels <= 1000 && Number.isInteger(x.steps) && x.steps >= 1 && x.steps <= x.levels ? [] : ['takes 1 step or more, and no more than there are levels'], ...x.spread > 0 && x.spread <= 1 ? [] : ['the spread is above 0']];
}
export function assembleProblems(x: AssembleExplorer): string[] {
  const problems: string[] = !x.title.trim() || !x.description.trim() ? ['needs a title and a description'] : [];
  if (x.type === 'stages') return [...problems, ...viewsOk(x.views, STAGES_VIEWS), ...stagesProblems(x, x.versus?.out), ...x.stages[x.heavy] ? [] : ['an unknown heavy stage']];
  if (x.type === 'image-tokens') return [...problems, ...viewsOk(x.views, IMAGE_TOKENS_VIEWS), ...imageTokensProblems(x)];
  if (x.type === 'attention') return [...problems, ...viewsOk(x.views, ATTENTION_VIEWS), ...vectorsOk([...x.words.map(w => w.key), ...x.patches.map(p => p.query)]), ...x.words.length < 2 ? ['two words or more'] : [], ...distinct(x.words.map(w => w.label), 'words'), ...Number.isInteger(Math.sqrt(x.patches.length)) && x.patches.length <= 64 ? [] : ['as many rows of parts as columns, up to 8']];
  return [...problems, ...viewsOk(x.views, CONTROL_VIEWS), ...controlProblems(x), ...distinct(x.weights, 'weights'), ...x.weights.every(weightOk) ? [] : ['a weight is 0…2'], ...x.start.length === x.conditions.length && x.start.every(w => x.weights.includes(w)) ? [] : ['every condition starts with one of the weights'], ...isSeed(x.seed) ? [] : ['a seed must be an integer 0…4294967295']];
}
