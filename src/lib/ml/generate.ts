import { isSeed, mulberry32 } from '@/lib/llm/prng';
import { ASSEMBLE_QUERIES, assembleProblems, assembleQueryValue, isAssemble, isAssembleQuery, type AssembleExplorer, type AssembleQuery } from './assemble';
import { columnOf, rowsOf, type MlDataset } from './data';
import { guess, levelsOf, noised, sample, SCHEDULES, stepDown, visits, type Level, type SampleSpec, type Schedule, type ScheduleName, type Source, type Steer, type Stop } from './diffusion';
import { detour, pairsOf, pathOf, unwarp, warp, warpedDensity, WAYS, type Layer, type Pair, type Way } from './flow';
import { duel, judge, make, type Duel, type Gan, type GanSpec, type Real } from './gan';
import { coding, decode, divergence, encode, squares, type Coder, type CoderSpec, type Coding, type Picture } from './latent';
import { isMelody, isSequenceQuery, melodyProblems, SEQUENCE_QUERIES, sequenceQueryValue, type MelodyExplorer, type SequenceQuery } from './sequence';
import { isVideo, isVideoQuery, VIDEO_QUERIES, videoProblems, videoQueryValue, type VideoExplorer, type VideoQuery } from './video';
import type { MlValue } from './lesson';
import { log, normal } from './strict';

/*
 * ENG-GEN2 (docs/curriculum/GEN2_GENERATIVE_ENGINES.md): what the lessons on generative models put in `content.ml`:
 * three explorers and the queries their exercises are checked by. lesson.ts takes them in beside deep.ts's and learn.ts's.
 */
/** A picture as it is written in a lesson: rows of digits, 0 dark … 9 bright, with a / between them. */
export interface Drawn { label: string; art: string }
export const sideOf = (d: Drawn) => d.art.split('/').length;
export const pixelsOf = ({ art }: Drawn) => [...art.replaceAll('/', '')].map(c => Number(c) / 9);

/** pictures: the examples; train: the cost falls and the pictures are drawn again; space: where each picture's code lies, and what any place is drawn as; walk: from one picture to another; draws: new pictures from normal draws. */
export const LATENT_VIEWS = ['pictures', 'train', 'space', 'walk', 'draws'] as const;
export type LatentView = typeof LATENT_VIEWS[number];
/** What can be chosen; the first of each is the one at first. */
export interface LatentChoices { betas: (number | null)[]; hidden: number; rate: number; batch: number; epochs: number; seed: number }
export interface LatentExplorer { type: 'latent'; id: string; title: string; description: string; views: LatentView[]; pictures: Drawn[]; choices: LatentChoices; /** The pictures a walk goes from and to, by place from 0. */ walk: [number, number]; dataset?: undefined }

/** losses: both networks' losses by round; numbers: the real numbers, the made ones and the discriminator's curve; table: the data. */
export const DUEL_VIEWS = ['losses', 'numbers', 'table'] as const;
export type DuelView = typeof DUEL_VIEWS[number];
export interface DuelSetting { label: string; rates: [generator: number, discriminator: number]; looks: number; seed: number; /** Both networks are told the kind. */ told?: boolean }
export interface DuelExplorer { type: 'duel'; id: string; title: string; description: string; views: DuelView[]; dataset: string; value: string; kind: string; settings: DuelSetting[]; hidden: [number, number]; batch: number; rounds: number }

/** noise: an example noised up to a level; guess: the clean example guessed from a noisy one; steps: from noise to an example, stop by stop; counts: how near the examples it ends by the number of steps; schedules: the signal and the noise of every level. */
export const DIFFUSION_VIEWS = ['noise', 'guess', 'steps', 'counts', 'seeds', 'schedules'] as const;
export type DiffusionView = typeof DIFFUSION_VIEWS[number];
export interface DiffusionExplorer {
  type: 'diffusion'; id: string; title: string; description: string; views: DiffusionView[]; dataset?: undefined;
  /** Pictures, or points of a plane with a name for each kind. */
  source: { pictures: Drawn[] } | { points: { at: [number, number]; kind: number }[]; kinds: string[] };
  spread: number; schedules: ScheduleName[]; levels: number; steps: number[]; stirs: number[]; seed: number;
}

/** map: a number before and after the layers; density: the curve they leave, and the exact density at a place. */
export const WARP_VIEWS = ['map', 'density'] as const;
export type WarpView = typeof WARP_VIEWS[number];
export interface WarpExplorer { type: 'warp'; id: string; title: string; description: string; views: WarpView[]; dataset?: undefined; layers: { label: string; layer: Layer }[]; /** The z at first. */ start: number }
/** lines: noises and their ends joined by straight lines, paired by chance or by the first flow; paths: the ways really taken; counts: how near the examples they end by the number of steps. */
export const FLOW_VIEWS = ['lines', 'paths', 'counts'] as const;
export type FlowView = typeof FLOW_VIEWS[number];
export interface FlowExplorer { type: 'flow'; id: string; title: string; description: string; views: FlowView[]; dataset?: undefined; source: { points: { at: [number, number]; kind: number }[]; kinds: string[] }; spread: number; ways: Way[]; steps: number[]; seed: number }
/** mix: one step's two guesses and what a scale makes of them; ends: where RUNS noises end; scales: the same counted for every scale. */
export const GUIDE_VIEWS = ['mix', 'ends', 'scales'] as const;
export type GuideView = typeof GUIDE_VIEWS[number];
/** ENG-GEN4 (GEN2 §7): a kind is asked for, `scales` times as far from no kind at all or from a kind to avoid. The first scale and, if there is one, `avoid` are the ones at first. */
export interface GuideExplorer { type: 'guide'; id: string; title: string; description: string; views: GuideView[]; dataset?: undefined; source: FlowExplorer['source']; spread: number; schedule: ScheduleName; levels: number; steps: number; scales: number[]; /** The kinds that may be avoided; none: the choice is not shown. */ avoid: number[]; seed: number }
/** strength: a picture noised up to a level and brought back; mask: a part is given and the rest is made. */
export const EDIT_VIEWS = ['strength', 'mask'] as const;
export type EditView = typeof EDIT_VIEWS[number];
/** A mask is drawn like a picture: 1 is made anew, 0 is given. */
export interface EditExplorer { type: 'edit'; id: string; title: string; description: string; views: EditView[]; dataset?: undefined; source: { pictures: Drawn[] }; spread: number; schedule: ScheduleName; levels: number; steps: number; strengths: number[]; masks: Drawn[]; seed: number }
export type GenerateExplorer = LatentExplorer | DuelExplorer | DiffusionExplorer | WarpExplorer | FlowExplorer | GuideExplorer | EditExplorer | AssembleExplorer | VideoExplorer | MelodyExplorer;
export const isLatent = (x: { type?: string }): x is LatentExplorer => x.type === 'latent';
export const isDuel = (x: { type?: string }): x is DuelExplorer => x.type === 'duel';
export const isDiffusion = (x: { type?: string }): x is DiffusionExplorer => x.type === 'diffusion';
export const isWarp = (x: { type?: string }): x is WarpExplorer => x.type === 'warp';
export const isFlow = (x: { type?: string }): x is FlowExplorer => x.type === 'flow';
export const isGuide = (x: { type?: string }): x is GuideExplorer => x.type === 'guide';
export const isEdit = (x: { type?: string }): x is EditExplorer => x.type === 'edit';
export const isGenerate = (x: { type?: string }): x is GenerateExplorer => isLatent(x) || isDuel(x) || isDiffusion(x) || isWarp(x) || isFlow(x) || isGuide(x) || isEdit(x) || isAssemble(x) || isVideo(x) || isMelody(x);

// ---- the latent space ---------------------------------------------------------------------------------------------
export const picturesOf = (list: readonly Drawn[]): Picture[] => list.map(d => ({ label: d.label, pixels: pixelsOf(d) }));
export const coderSpec = (c: LatentChoices, beta: number | null, seed: number): CoderSpec => ({ hidden: c.hidden, beta, rate: c.rate, batch: c.batch, epochs: c.epochs, seed });
/** How far a picture is from the nearest example: the squared misses added up. */
export const nearest = (pixels: readonly number[], pictures: readonly Picture[]) => pictures.reduce((best, p) => Math.min(best, squares(pixels, p.pixels)), Infinity);
/** `steps` pictures from one code to another, both ends with them. */
export const walk = (c: Coder, from: Picture, to: Picture, steps: number) => {
  const [a, b] = [from, to].map(p => encode(c, p.pixels).mean);
  return Array.from({ length: steps }, (_, k) => { const t = k / (steps - 1), z = a.map((v, i) => v + t * (b[i] - v)); return { z, pixels: decode(c, z) }; });
};
/** New pictures: standard normal codes, drawn. */
export function drawn(c: Coder, count: number, seed: number) { const next = mulberry32(seed); return Array.from({ length: count }, () => { const z = [normal(next), normal(next)]; return { z, pixels: decode(c, z) }; }); }

// ---- two networks against each other --------------------------------------------------------------------------------
export function realsOf(d: MlDataset, { value, kind }: Pick<DuelExplorer, 'value' | 'kind'>): Real[] {
  const v = d.columns.findIndex(c => c.id === value), k = d.columns.findIndex(c => c.id === kind), names = columnOf(d, kind);
  if (v < 0 || names.type !== 'category' || d.columns[v].type !== 'number') throw new Error('needs a number column and a column of kinds');
  return rowsOf(d).map(r => ({ value: r[v] as number, kind: names.values.indexOf(r[k] as string) }));
}
export const ganSpec = (x: Pick<DuelExplorer, 'hidden' | 'batch' | 'rounds'>, s: DuelSetting, kinds: number): GanSpec => ({ hidden: x.hidden, batch: x.batch, rounds: x.rounds, rates: s.rates, looks: s.looks, seed: s.seed, kinds: s.told ? kinds : 0 });
/** The draws that show what a generator makes: the same for every network, so that only the network changes what is seen. */
export const SHOWN = 200;
let draws: number[] | undefined;
function shownDraws() { if (!draws) { const next = mulberry32(2026); draws = Array.from({ length: SHOWN }, () => normal(next)); } return draws; }
export const madeBy = (g: Gan, kind?: number) => shownDraws().map((z, i) => make(g, z, kind ?? (g.kinds ? i % g.kinds : 0)));
/** The share of the numbers within `reach` of each kind's middle. */
export function reached(made: readonly number[], real: readonly Real[], kinds: number): number[] {
  return Array.from({ length: kinds }, (_, k) => { const own = real.filter(r => r.kind === k).map(r => r.value), middle = own.reduce((a, b) => a + b, 0) / own.length, reach = own.reduce((m, v) => Math.max(m, Math.abs(v - middle)), 0); return made.filter(v => Math.abs(v - middle) <= reach).length / made.length; });
}
/** The mean of the last `LAST` rounds: one round's loss jumps about. */
export const LAST = 200;
export const lastLosses = (t: Duel) => { const l = t.losses.slice(-LAST); return { generator: l.reduce((a, b) => a + b.generator, 0) / l.length, discriminator: l.reduce((a, b) => a + b.discriminator, 0) / l.length }; };
export { judge };

// ---- diffusion ------------------------------------------------------------------------------------------------------
/** Pictures from −1 (dark) to 1 (bright), as diffusion models take them: noise goes both ways from the middle. */
export function sourceOf({ source: s, spread }: { source: DiffusionExplorer['source']; spread: number }): Source {
  return { spread, examples: 'pictures' in s ? s.pictures.map((p, kind) => ({ kind, values: pixelsOf(p).map(v => 2 * v - 1) })) : s.points.map(p => ({ kind: p.kind, values: [...p.at] })) };
}
export const nearestExample = (s: Source, x: readonly number[]) => Math.sqrt(s.examples.reduce((best, e) => Math.min(best, squares(x, e.values)), Infinity));
/** The mean distance from the nearest example after so many steps, over `runs` seeds from `seed` on. */
export const RUNS = 60;
export function missBy(s: Source, spec: Omit<SampleSpec, 'seed'>, seed: number, runs = RUNS): number {
  const levels = levelsOf(spec.schedule); let sum = 0; for (let k = 0; k < runs; k++) { const stops = sample(s, { ...spec, seed: seed + k }, levels); sum += nearestExample(s, stops[stops.length - 1].values); }
  return sum / runs;
}

/** Which kind of example a place belongs to: that of the nearest one. */
export const kindAt = (s: Source, x: readonly number[]) => { const far = s.examples.map(e => squares(x, e.values)); return s.examples[far.indexOf(far.reduce((a, b) => Math.min(a, b), Infinity))].kind ?? 0; };
export const endOf = (s: Source, spec: SampleSpec, levels?: readonly Level[]) => { const stops = sample(s, spec, levels); return stops[stops.length - 1].values; };
/** Of `runs` seeds, how many end at the same kind of example with each of these numbers of steps as with `against` steps. */
export function sameEnds(s: Source, spec: Omit<SampleSpec, 'seed' | 'steps'>, steps: readonly number[], against: number, seed: number, runs = RUNS): number[] {
  const levels = levelsOf(spec.schedule), counts = steps.map(() => 0);
  for (let k = 0; k < runs; k++) { const kind = (n: number) => kindAt(s, endOf(s, { ...spec, steps: n, seed: seed + k }, levels)), long = kind(against); steps.forEach((n, i) => { if (kind(n) === long) counts[i]++; }); }
  return counts;
}

// ---- flows --------------------------------------------------------------------------------------------------------
/** The ways from `runs` noises, from a seed on, and how near the examples they end. */
export const waysFrom = (s: Source, pairs: readonly Pair[], way: Way, steps: number, seed: number, runs = RUNS) => Array.from({ length: runs }, (_, k) => pathOf(s, pairs, way, steps, seed + k));
export const missOf = (s: Source, paths: readonly number[][][]) => paths.reduce((sum, p) => sum + nearestExample(s, p[p.length - 1]), 0) / paths.length;

// ---- steering and editing -------------------------------------------------------------------------------------------
type Guided = Pick<GuideExplorer, 'source' | 'spread' | 'schedule' | 'levels' | 'steps' | 'seed'>;
/** Where `runs` noises, from a seed on, end when a kind is asked for. Without new noise. */
export function guidedEnds(x: Guided, steer: Steer, seed = x.seed, runs = RUNS): number[][] {
  const s = sourceOf(x), schedule = { name: x.schedule, levels: x.levels }, levels = levelsOf(schedule);
  return Array.from({ length: runs }, (_, k) => endOf(s, { schedule, steps: x.steps, stir: 0, seed: seed + k, steer }, levels));
}
/** How far numbers are from their mean, as a rule: the standard deviation. */
const deviation = (v: readonly number[]) => { const mean = v.reduce((a, b) => a + b, 0) / v.length; return Math.sqrt(v.reduce((a, b) => a + (b - mean) * (b - mean), 0) / v.length); };
/** right: ends whose nearest example is of the kind; spread: the two directions' standard deviations added up; miss: the mean distance from the nearest example. */
export function endsSummary(s: Source, ends: readonly (readonly number[])[], kind: number) {
  return { right: ends.filter(e => kindAt(s, e) === kind).length, spread: deviation(ends.map(e => e[0])) + deviation(ends.map(e => e[1])), miss: ends.reduce((sum, e) => sum + nearestExample(s, e), 0) / ends.length };
}
type Edited = Pick<EditExplorer, 'source' | 'spread' | 'schedule' | 'levels' | 'steps'>;
/** What is done to a picture: noised up to a level, or all but a part of it made anew (`made`: true where it is). */
export type Edit = { level: number } | { made: boolean[] };
export const madeOf = (d: Drawn) => [...d.art.replaceAll('/', '')].map(c => c !== '0');
export function edited(x: Edited, picture: number, edit: Edit, seed: number, s: Source = sourceOf(x)): Stop[] {
  const values = s.examples[picture].values;
  return sample(s, { schedule: { name: x.schedule, levels: x.levels }, steps: x.steps, stir: 0, seed, ...'level' in edit ? { start: { values, level: edit.level } } : { given: { values, mask: edit.made.map(m => !m) } } });
}
/** The lamps on one side of the middle in one picture and on the other side in the other. */
export const turned = (a: readonly number[], b: readonly number[]) => a.filter((v, i) => v > 0 !== b[i] > 0).length;
/** Of `runs` seeds: which picture each edit is most like at the end, counted, and the mean number of lamps turned. */
export function editSummary(x: Edited, picture: number, edit: Edit, seed: number, runs = RUNS) {
  const s = sourceOf(x), counts = s.examples.map(() => 0); let lamps = 0;
  for (let k = 0; k < runs; k++) { const stops = edited(x, picture, edit, seed + k, s), end = stops[stops.length - 1].values; counts[kindAt(s, end)]++; lamps += turned(end, s.examples[picture].values); }
  return { counts, turned: lamps / runs };
}

// ---- queries ------------------------------------------------------------------------------------------------------
export type GenerateQuery = AssembleQuery | VideoQuery | SequenceQuery
  /** KL of a cloud from the standard normal one, given its means and spreads (σ). */
  | { of: 'divergence'; mean: number[]; spread: number[]; dataset?: undefined }
  /** mean + spread × draw. */
  | { of: 'drawn-code'; mean: number; spread: number; draw: number; dataset?: undefined }
  /** Part of the way from one number to another: 0 the first, 1 the second. */
  | { of: 'between'; from: number; to: number; share: number; dataset?: undefined }
  /** What a training ends with: the cost of redrawing, the divergence, or how far new pictures are from the nearest example. */
  | { of: 'latent-end'; pictures: Drawn[]; choices: LatentChoices; beta: number | null; what: 'redraw' | 'divergence' | 'total' | 'new'; dataset?: undefined }
  /** The two losses from the discriminator's answers: for real ones and for made ones. */
  | { of: 'judge-loss'; real: number[]; made: number[]; dataset?: undefined }
  | { of: 'make-loss'; made: number[]; dataset?: undefined }
  /** Of a training of the two: the mean of a loss over the last rounds, or the percentage made within a kind's reach (kinds from 0). */
  | { of: 'duel-end'; dataset: string; value: string; kind: string; setting: DuelSetting; hidden: [number, number]; batch: number; rounds: number; what: 'generator' | 'discriminator' | { percent: number } }
  | { of: 'level'; schedule: Schedule; at: number; what: 'signal' | 'noise'; dataset?: undefined }
  /** One number noised, or the clean one behind it once the noise is guessed. */
  | { of: 'noised'; clean: number; level: Level; draw: number; dataset?: undefined }
  | { of: 'cleaned'; x: number; level: Level; noise: number; dataset?: undefined }
  /** One number, one step down without new noise. */
  | { of: 'stepped'; x: number; from: Level; to: Level; noise: number; dataset?: undefined }
  /** The best guess of the clean number, when only these numbers can be behind it. */
  | { of: 'best-guess'; values: number[]; x: number; level: Level; dataset?: undefined }
  /** The level visited at a stop (0: the start). */
  | { of: 'visited'; steps: number; levels: number; stop: number; dataset?: undefined }
  | { of: 'miss'; explorer: Pick<DiffusionExplorer, 'source' | 'spread' | 'levels' | 'seed'>; schedule: ScheduleName; steps: number; stir: number; dataset?: undefined }
  /** Of RUNS seeds, how many end at the same kind of example with `steps` steps as with `against` steps. */
  | { of: 'same-end'; explorer: Pick<DiffusionExplorer, 'source' | 'spread' | 'levels' | 'seed'>; schedule: ScheduleName; steps: number; against: number; stir: number; dataset?: undefined }
  /** Through invertible layers: where a number goes, how much it is stretched there, the density it has afterwards; or the number behind one. */
  | { of: 'warped'; layers: Layer[]; z: number; what: 'value' | 'slope' | 'density'; dataset?: undefined }
  | { of: 'unwarped'; layers: Layer[]; x: number; dataset?: undefined }
  /** One step of a flow: x − velocity × the time it takes. */
  | { of: 'flowed'; x: number; velocity: number; time: number; dataset?: undefined }
  /** Over RUNS noises: the mean distance from the nearest example at the end, or how much longer the way is than a straight one. */
  | { of: 'way'; explorer: Pick<FlowExplorer, 'source' | 'spread' | 'seed'>; way: Way; steps: number; what: 'miss' | 'detour'; dataset?: undefined }
  /** from + scale × (to − from): what guidance makes of the guess without a condition (or with the one to avoid) and the guess with it. */
  | { of: 'guided'; from: number; to: number; scale: number; dataset?: undefined }
  /** Of RUNS noises guided to a kind: how many end at it, how spread out they are, how far from the nearest example. */
  | { of: 'guided-end'; explorer: Guided; steer: Steer; what: 'right' | 'spread' | 'miss'; dataset?: undefined }
  /** Of RUNS edits of a picture: how many are most like a picture at the end, or the mean number of lamps turned. */
  | { of: 'edited-end'; explorer: Edited; picture: number; /** A level to start from, or a mask drawn like a picture. */ edit: number | Drawn; seed: number; what: 'turned' | { like: number }; dataset?: undefined };
const GENERATE: Record<GenerateQuery['of'], 'number'> = { divergence: 'number', 'drawn-code': 'number', between: 'number', 'latent-end': 'number', 'judge-loss': 'number', 'make-loss': 'number', 'duel-end': 'number', level: 'number', noised: 'number', cleaned: 'number', stepped: 'number', 'best-guess': 'number', visited: 'number', miss: 'number', 'same-end': 'number', warped: 'number', unwarped: 'number', flowed: 'number', way: 'number', guided: 'number', 'guided-end': 'number', 'edited-end': 'number', ...ASSEMBLE_QUERIES, ...VIDEO_QUERIES, ...SEQUENCE_QUERIES };
export const isGenerateQuery = (q: { of: string }): q is GenerateQuery => Object.hasOwn(GENERATE, q.of);
export const generateShapeOf = (q: GenerateQuery) => GENERATE[q.of];

const sound = (problems: string[]) => { if (problems.length) throw new Error(problems.join('; ')); };
const chances = (list: readonly number[]) => list.length && list.every(p => p > 0 && p < 1) ? [] : ['needs chances between 0 and 1'];
const levelOk = (l: Level) => l.signal > 0 && l.signal <= 1 && l.noise >= 0 && l.noise <= 1 ? [] : ['a level has a signal above 0 and a noise of 0…1'];
const meanLog = (list: readonly number[]) => -list.reduce((sum, p) => sum + log(p), 0) / list.length;
const ended = <T extends Coding | Duel>(t: T, n: number): T => { t.go(n); if (t.diverged) throw new Error('it is out of control before the end'); return t; };

/** The last trainings are kept: checking one answer asks for the same one again and again. */
const KEPT = 8, kept = new Map<string, Coding | Duel>();
function once<T extends Coding | Duel>(of: unknown, train: () => T): T {
  const key = JSON.stringify(of), known = kept.get(key) as T | undefined; if (known) return known;
  const t = train(); if (kept.size >= KEPT) kept.delete(kept.keys().next().value!); kept.set(key, t); return t;
}

/** A query's value; throws when it names something that is not there. */
export function generateQueryValue(q: GenerateQuery, dataset: (id: string) => MlDataset): MlValue {
  const number = (value: number): MlValue => { if (!Number.isFinite(value)) throw new Error('it gives no number'); return { type: 'number', value }; };
  if (isAssembleQuery(q)) return number(assembleQueryValue(q));
  if (isVideoQuery(q)) return number(videoQueryValue(q));
  if (isSequenceQuery(q)) return number(sequenceQueryValue(q));
  switch (q.of) {
    case 'divergence': sound(q.mean.length && q.mean.length === q.spread.length && q.spread.every(s => s > 0) ? [] : ['needs a spread above 0 for every mean']); return number(divergence(q.mean, q.spread.map(s => 2 * log(s))));
    case 'drawn-code': return number(q.mean + q.spread * q.draw);
    case 'between': sound(q.share >= 0 && q.share <= 1 ? [] : ['the share is 0…1']); return number(q.from + q.share * (q.to - q.from));
    case 'latent-end': {
      sound([...drawnProblems(q.pictures), ...choiceProblems(q.choices, q.pictures.length)]);
      const pictures = picturesOf(q.pictures), t = once(['latent', q.pictures, q.choices, q.beta], () => ended(coding(pictures, coderSpec(q.choices, q.beta, q.choices.seed)), q.choices.epochs));
      const redraw = t.redraws[t.redraws.length - 1], divergence = t.divergences[t.divergences.length - 1];
      return number(q.what === 'redraw' ? redraw : q.what === 'divergence' ? divergence : q.what === 'total' ? redraw + (q.beta ?? 0) * divergence : meanNearest(t.coder, pictures, q.choices.seed));
    }
    case 'judge-loss': sound([...chances(q.real), ...chances(q.made)]); return number(meanLog(q.real) + meanLog(q.made.map(p => 1 - p)));
    case 'make-loss': sound(chances(q.made)); return number(meanLog(q.made));
    case 'duel-end': {
      const real = realsOf(dataset(q.dataset), q), kinds = new Set(real.map(r => r.kind)).size, spec = ganSpec(q, q.setting, kinds); sound(ganProblems(spec));
      const t = once(['duel', real, spec], () => ended(duel(real, spec), q.rounds)); if (typeof q.what === 'string') return number(lastLosses(t)[q.what]);
      const share = reached(madeBy(t.gan), real, kinds)[q.what.percent]; if (share === undefined) throw new Error(`the kinds are 0…${kinds - 1}`); return number(100 * share);
    }
    case 'level': { const l = levelsOf(q.schedule)[q.at]; if (!l) throw new Error(`the levels are 0…${q.schedule.levels}`); return number(l[q.what]); }
    case 'noised': sound(levelOk(q.level)); return number(noised([q.clean], q.level, [q.draw])[0]);
    case 'cleaned': sound(levelOk(q.level)); return number((q.x - q.level.noise * q.noise) / q.level.signal);
    case 'stepped': sound([...levelOk(q.from), ...levelOk(q.to)]); return number(stepDown({ clean: [(q.x - q.from.noise * q.noise) / q.from.signal], noise: [q.noise], shares: [] }, q.from, q.to, 0, [])[0]);
    case 'best-guess': sound([...levelOk(q.level), ...q.level.noise > 0 ? [] : ['needs some noise']]); return number(guess({ spread: 0, examples: q.values.map(v => ({ values: [v] })) }, [q.x], q.level).clean[0]);
    case 'visited': { sound(stepsOk(q.steps, q.levels)); const at = visits(q.steps, q.levels)[q.stop]; if (at === undefined) throw new Error(`the stops are 0…${q.steps}`); return number(at); }
    case 'warped': { sound(layersOk(q.layers)); const at = warp(q.layers, q.z); return number(q.what === 'density' ? warpedDensity(q.layers, at.value) : at[q.what]); }
    case 'unwarped': sound(layersOk(q.layers)); return number(unwarp(q.layers, q.x));
    case 'flowed': sound(q.time > 0 && q.time <= 1 ? [] : ['a step takes a time above 0, up to 1']); return number(q.x - q.velocity * q.time);
    case 'way': { sound([...stepsOk(q.steps, 100), ...WAYS.includes(q.way) ? [] : ['an unknown way']]); const s = sourceOf(q.explorer), paths = waysFrom(s, q.way === 'rectified' ? pairsOf(s) : [], q.way, q.steps, q.explorer.seed); return number(q.what === 'miss' ? missOf(s, paths) : detour(paths)); }
    case 'guided': return number(q.from + q.scale * (q.to - q.from));
    case 'guided-end': { sound([...stepsOk(q.explorer.steps, q.explorer.levels), ...steerOk(q.steer, q.explorer.source.kinds.length)]); return number(endsSummary(sourceOf(q.explorer), guidedEnds(q.explorer, q.steer), q.steer.kind)[q.what]); }
    case 'edited-end': {
      const { pictures } = q.explorer.source, like = typeof q.what === 'string' ? 0 : q.what.like;
      sound([...drawnProblems(pictures), ...stepsOk(q.explorer.steps, q.explorer.levels), ...typeof q.edit === 'number' ? whole(q.edit, q.explorer.steps, q.explorer.levels) ? [] : ['starts at a level no lower than the number of steps'] : maskOk(q.edit, pictures), ...[q.picture, like].every(i => whole(i, 0, pictures.length - 1)) ? [] : ['an unknown picture']]);
      const end = editSummary(q.explorer, q.picture, typeof q.edit === 'number' ? { level: q.edit } : { made: madeOf(q.edit) }, q.seed); return number(typeof q.what === 'string' ? end.turned : end.counts[like]);
    }
    case 'same-end': sound([...stepsOk(q.steps, q.explorer.levels), ...stepsOk(q.against, q.explorer.levels)]); return number(sameEnds(sourceOf(q.explorer), { schedule: { name: q.schedule, levels: q.explorer.levels }, stir: q.stir }, [q.steps], q.against, q.explorer.seed)[0]);
    case 'miss': sound(stepsOk(q.steps, q.explorer.levels)); return number(missBy(sourceOf(q.explorer), { schedule: { name: q.schedule, levels: q.explorer.levels }, steps: q.steps, stir: q.stir }, q.explorer.seed));
  }
}
/** Over `NEW` new pictures. */
export const NEW = 60;
export const meanNearest = (c: Coder, pictures: readonly Picture[], seed: number) => drawn(c, NEW, seed).reduce((sum, p) => sum + nearest(p.pixels, pictures), 0) / NEW;

// ---- validation ---------------------------------------------------------------------------------------------------
const MAX_SIDE = 8;
const distinct = (list: readonly unknown[], what: string) => !list.length || new Set(list.map(v => JSON.stringify(v))).size !== list.length ? [`needs distinct ${what}`] : [];
const viewsOk = (views: readonly string[], all: readonly string[]) => views.length && new Set(views).size === views.length && views.every(v => all.includes(v)) ? [] : [`needs distinct views of ${all.join(', ')}`];
const whole = (n: number, from: number, to: number) => Number.isInteger(n) && n >= from && n <= to;
const stepsOk = (steps: number, levels: number) => whole(levels, 2, 1000) && whole(steps, 1, levels) ? [] : ['takes 1 step or more, and no more than there are levels'];
const pointsOk = ({ points, kinds }: FlowExplorer['source']) => [...distinct(kinds, 'kinds'), ...kinds.length > 3 ? ['at most three kinds'] : [], ...points.length < 2 || points.some(p => !p.at.every(v => Math.abs(v) <= 3) || !whole(p.kind, 0, kinds.length - 1)) ? ['needs points within ±3, each of a kind'] : []];
const layersOk = (layers: readonly Layer[]) => layers.length && layers.every(l => l.bend === undefined ? l.scale > 0 : l.below > 0 && l.above > 0) ? [] : ['needs layers whose slopes are above 0, so that there is a way back'];
const steerOk = ({ kind, scale, against }: Steer, kinds: number) => [...[kind, against ?? (kind ? 0 : 1)].every(k => whole(k, 0, kinds - 1)) && kind !== against ? [] : ['asks for one kind and avoids another, or none'], ...scale >= 0 && scale <= 20 ? [] : ['a scale is 0…20']];
const maskOk = ({ label, art }: Drawn, pictures: readonly Drawn[]) => label.trim() && pictures.length && art.length === pictures[0].art.length && /^[01/]+$/.test(art) && [...art].every((c, i) => (c === '/') === (pictures[0].art[i] === '/')) && art.includes('0') && art.includes('1') ? [] : ['a mask is as large as the pictures, in 0 (given) and 1 (made), with some of both'];
const drawnProblems = (list: readonly Drawn[]): string[] => {
  const side = list.length ? sideOf(list[0]) : 0;
  return [...list.length >= 2 && whole(side, 3, MAX_SIDE) && list.every(d => d.label.trim() && sideOf(d) === side && d.art.split('/').every(r => r.length === side && /^\d+$/.test(r))) ? [] : [`needs two pictures or more, square and of one size up to ${MAX_SIDE}, in digits`], ...distinct(list.map(d => d.art), 'pictures')];
};
const choiceProblems = (c: LatentChoices, pictures: number): string[] => [...distinct(c.betas, 'betas'), ...c.betas.some(b => b !== null && !(b >= 0 && b <= 10)) ? ['a beta is 0…10'] : [], ...whole(c.hidden, 1, 16) ? [] : ['1…16 hidden neurons'], ...c.rate > 0 && c.rate <= 10 ? [] : ['the learning rate is above 0'],
  ...whole(c.batch, 1, pictures) ? [] : [`a batch has 1…${pictures} pictures`], ...whole(c.epochs, 1, 3000) ? [] : ['1…3000 passes'], ...isSeed(c.seed) ? [] : ['a seed must be an integer 0…4294967295']];
const ganProblems = (s: GanSpec): string[] => [...s.hidden.every(n => whole(n, 1, 16)) ? [] : ['1…16 hidden neurons'], ...s.rates.every(r => r > 0 && r <= 10) ? [] : ['the learning rates are above 0'], ...whole(s.looks, 1, 10) ? [] : ['1…10 steps of the discriminator in a round'],
  ...whole(s.batch, 1, 64) ? [] : ['a batch of 1…64'], ...whole(s.rounds, 1, 5000) ? [] : ['1…5000 rounds'], ...isSeed(s.seed) ? [] : ['a seed must be an integer 0…4294967295']];
export function generateExplorerProblems(x: GenerateExplorer, dataset: (id: string) => MlDataset): string[] {
  if (isAssemble(x)) return assembleProblems(x);
  if (isVideo(x)) return videoProblems(x);
  if (isMelody(x)) return melodyProblems(x);
  const problems: string[] = !x.title.trim() || !x.description.trim() ? ['needs a title and a description'] : [];
  if (x.type === 'latent') return [...problems, ...viewsOk(x.views, LATENT_VIEWS), ...drawnProblems(x.pictures), ...choiceProblems(x.choices, x.pictures.length), ...x.walk.every(i => whole(i, 0, x.pictures.length - 1)) && x.walk[0] !== x.walk[1] ? [] : ['walks between two of its pictures']];
  if (x.type === 'duel') {
    problems.push(...viewsOk(x.views, DUEL_VIEWS), ...distinct(x.settings.map(s => s.label), 'settings'));
    try { const real = realsOf(dataset(x.dataset), x), kinds = new Set(real.map(r => r.kind)).size; if (kinds < 2 || kinds > 3) problems.push('two or three kinds'); for (const s of x.settings) problems.push(...ganProblems(ganSpec(x, s, kinds)).map(p => `${s.label}: ${p}`)); }
    catch (err) { problems.push((err as Error).message); }
    return problems;
  }
  if (x.type === 'warp') return [...problems, ...viewsOk(x.views, WARP_VIEWS), ...layersOk(x.layers.map(l => l.layer)), ...distinct(x.layers.map(l => l.label), 'names of layers'), ...Math.abs(x.start) <= 3 ? [] : ['starts within ±3']];
  if (x.type === 'flow') return [...problems, ...viewsOk(x.views, FLOW_VIEWS), ...distinct(x.ways, 'ways'), ...x.ways.some(w => !WAYS.includes(w)) ? [`the ways are ${WAYS.join(', ')}`] : [], ...distinct(x.steps, 'numbers of steps'), ...x.steps.flatMap(n => stepsOk(n, 100)), ...x.spread > 0 && x.spread <= 1 ? [] : ['the spread is above 0'], ...isSeed(x.seed) ? [] : ['a seed must be an integer 0…4294967295'], ...pointsOk(x.source)];
  if (x.type === 'guide' || x.type === 'edit') {
    problems.push(...SCHEDULES.includes(x.schedule) ? [] : [`the schedules are ${SCHEDULES.join(', ')}`], ...stepsOk(x.steps, x.levels), ...x.spread > 0 && x.spread <= 1 ? [] : ['the spread is above 0'], ...isSeed(x.seed) ? [] : ['a seed must be an integer 0…4294967295']);
    if (x.type === 'guide') return [...problems, ...viewsOk(x.views, GUIDE_VIEWS), ...pointsOk(x.source), ...x.source.kinds.length < 2 ? ['two kinds or more'] : [], ...distinct(x.scales, 'scales'), ...x.scales.flatMap(scale => steerOk({ kind: 0, scale }, x.source.kinds.length)), ...x.avoid.length ? distinct(x.avoid, 'kinds to avoid') : [], ...x.avoid.every(k => whole(k, 0, x.source.kinds.length - 1)) ? [] : ['an unknown kind to avoid']];
    return [...problems, ...viewsOk(x.views, EDIT_VIEWS), ...drawnProblems(x.source.pictures), ...x.source.pictures.length > 6 ? ['at most 6 pictures'] : [],
      // Fewer levels than steps would visit some level twice.
      ...x.views.includes('strength') ? [...distinct(x.strengths, 'strengths'), ...x.strengths.every(l => whole(l, x.steps, x.levels)) ? [] : ['a strength is a level no lower than the number of steps']] : [], ...x.views.includes('mask') ? [...distinct(x.masks.map(m => m.label), 'masks'), ...x.masks.flatMap(m => maskOk(m, x.source.pictures))] : []];
  }
  problems.push(...viewsOk(x.views, DIFFUSION_VIEWS), ...distinct(x.schedules, 'schedules'), ...x.schedules.some(s => !SCHEDULES.includes(s)) ? [`the schedules are ${SCHEDULES.join(', ')}`] : [], ...distinct(x.steps, 'numbers of steps'), ...x.steps.flatMap(n => stepsOk(n, x.levels)), ...distinct(x.stirs, 'amounts of new noise'), ...x.views.includes('seeds') && x.steps.length < 2 ? ['comparing ends by seed needs two numbers of steps'] : [],
    ...x.stirs.some(s => !(s >= 0 && s <= 1)) ? ['new noise is 0…1'] : [], // DDPM's new noise is worked out for levels whose signal² + noise² is 1; the straight schedule's is not. The distance from a picture is mostly the examples' own spread over its many numbers, so it says nothing about steps.
    ...x.schedules.includes('straight') && x.stirs.some(s => s > 0) ? ['the straight schedule has no new noise'] : [], ...x.views.includes('counts') && 'pictures' in x.source ? ['counts steps on points, not on pictures'] : [], ...x.spread > 0 && x.spread <= 1 ? [] : ['the spread is above 0'], ...isSeed(x.seed) ? [] : ['a seed must be an integer 0…4294967295']);
  if ('pictures' in x.source) return [...problems, ...drawnProblems(x.source.pictures), ...x.source.pictures.length > 6 ? ['at most 6 pictures'] : []];
  return [...problems, ...pointsOk(x.source)];
}
export type { Stop };
