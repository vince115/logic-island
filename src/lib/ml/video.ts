import { isSeed } from '@/lib/llm/prng';
import { levelsOf, sample, SCHEDULES, type Level, type ScheduleName, type Source } from './diffusion';

/*
 * ENG-GEN5 (docs/curriculum/GEN2_GENERATIVE_ENGINES.md §8): a short clip of lamp pictures made by GEN05's diffusion.
 * The frames of a clip are one row of numbers. A way of making a clip says how many frames before it each frame looks at:
 * 0, every frame alone; 1, the one before; as many as the clip has frames less one, the whole clip at once. Every step is
 * sample() with given values (GEN12's mask), so nothing new is assumed about diffusion. Nothing is trained. strict.ts's rule.
 */
/** A clip: frames drawn like GEN05's pictures, rows of digits 0 dark … 9 bright with a / between them. */
export interface Clip { label: string; frames: string[] }
/** look: how many frames before it each frame is made with. */
export interface VideoWay { label: string; look: number }
/** frames: one clip made one way; counts: what RUNS clips are like, way by way. */
export const VIDEO_VIEWS = ['frames', 'counts'] as const;
export type VideoView = typeof VIDEO_VIEWS[number];
export interface VideoExplorer {
  type: 'video'; id: string; title: string; description: string; views: VideoView[]; dataset?: undefined;
  clips: Clip[]; spread: number; schedule: ScheduleName; levels: number; steps: number; ways: VideoWay[];
  /** First frames that may be given, as in making a clip from a picture: by place among the frames of the clips. */
  firsts: number[]; seed: number;
}
export type Videoed = Pick<VideoExplorer, 'clips' | 'spread' | 'schedule' | 'levels' | 'steps'>;

const valuesOf = (art: string) => [...art.replaceAll('/', '')].map(c => 2 * Number(c) / 9 - 1);
export const lengthOf = (clips: readonly Clip[]) => clips[0].frames.length;
/** Every frame of the clips once, in the order they first appear. */
export const framesOf = (clips: readonly Clip[]) => [...new Set(clips.flatMap(c => c.frames))];
/** Every run of `size` frames one after another in a clip, as one row of numbers; `first`: only those a clip starts with. */
export function windowsOf(clips: readonly Clip[], size: number, spread: number, first = false): Source {
  return { spread, examples: clips.flatMap((c, kind) => Array.from({ length: first ? 1 : c.frames.length - size + 1 }, (_, t) => ({ kind, values: c.frames.slice(t, t + size).flatMap(valuesOf) }))) };
}
/**
 * The rest of every run once its first numbers are known: each example's rest, drawn in proportion to how likely the known
 * numbers are under it. For clouds as wide in every direction as these, this is exactly the rest's chance given the known
 * part: what a model that makes a frame from the frames before it learns. (Putting the known part back at every step, as
 * GEN12's mask does, only comes near it.)
 */
export function knowing(source: Source, known: readonly number[], spread: number): Source {
  return { spread, examples: source.examples.map(e => { let sum = 0; for (let i = 0; i < known.length; i++) { const d = known[i] - e.values[i]; sum += d * d; } return { kind: e.kind, prior: -sum / (2 * spread * spread), values: e.values.slice(known.length) }; }) };
}
/** Run k's seed for its i-th sampling: different for every sampling, and still a seed. */
const seedOf = (seed: number, i: number) => (seed + 7919 * i) % 4294967296;

/**
 * One clip: the first `look` + 1 frames together, as a clip starts, then each frame given the `look` before it. With a first frame, that one
 * is given too. Every frame's numbers, −1 dark … 1 bright.
 */
export function madeClip(x: Videoed, look: number, seed: number, first?: string, levels: readonly Level[] = levelsOf({ name: x.schedule, levels: x.levels })): number[][] {
  const length = lengthOf(x.clips), size = look + 1, lamps = valuesOf(x.clips[0].frames[0]).length, source = windowsOf(x.clips, size, x.spread), start = windowsOf(x.clips, size, x.spread, true), schedule = { name: x.schedule, levels: x.levels };
  const made = (from: Source, given: readonly number[][], i: number): number[][] => {
    const stops = sample(given.length ? knowing(from, given.flat(), x.spread) : from, { schedule, steps: x.steps, stir: 0, seed: seedOf(seed, i) }, levels), end = stops[stops.length - 1].values;
    return [...given.map(f => [...f]), ...Array.from({ length: size - given.length }, (_, f) => end.slice(f * lamps, (f + 1) * lamps))];
  };
  const frames = made(start, first === undefined ? [] : [valuesOf(first)], 0);
  for (let f = size, i = 1; f < length; f++, i++) frames.push(made(source, frames.slice(f - look, f), i)[look]);
  return frames;
}

const squares = (a: readonly number[], b: readonly number[]) => a.reduce((sum, v, i) => sum + (v - b[i]) * (v - b[i]), 0);
/** The frame of the clips a made frame is nearest to, by place in framesOf. */
export function nearestFrame(clips: readonly Clip[], frame: readonly number[]): number {
  const all = framesOf(clips).map(valuesOf); let best = 0;
  for (let k = 1; k < all.length; k++) if (squares(frame, all[k]) < squares(frame, all[best])) best = k;
  return best;
}
/** near: the clips' frame each is nearest to; moves: steps from a frame to the next that some clip takes; whole: the clip it is all of, by place, or −1. */
export function reading(clips: readonly Clip[], frames: readonly (readonly number[])[]) {
  const all = framesOf(clips), near = frames.map(f => all[nearestFrame(clips, f)]);
  const moves = near.slice(1).map((b, t) => clips.some(c => c.frames.some((f, k) => f === near[t] && c.frames[k + 1] === b)));
  return { near, moves, whole: clips.findIndex(c => c.frames.every((f, k) => f === near[k])) };
}
/** Of `runs` clips from a seed on: how many are all of one clip, and the mean number of jumps (steps no clip takes). */
export const RUNS = 60;
export function clipSummary(x: Videoed, look: number, seed: number, first?: string, runs = RUNS) {
  const levels = levelsOf({ name: x.schedule, levels: x.levels }); let whole = 0, jumps = 0;
  for (let k = 0; k < runs; k++) {
    const r = reading(x.clips, madeClip(x, look, seedOf(seed, 1000 + k), first, levels));
    if (r.whole >= 0) whole++; jumps += r.moves.filter(m => !m).length;
  }
  return { whole, jumps: jumps / runs };
}

// ---- in a lesson ----------------------------------------------------------------------------------------------------
export const isVideo = (x: { type?: string }): x is VideoExplorer => x.type === 'video';
export type VideoQuery =
  /** Of RUNS clips made one way: how many are all of one clip, or the mean number of jumps. */
  { of: 'video-end'; explorer: Videoed; look: number; first?: string; seed: number; what: 'whole' | 'jumps'; dataset?: undefined };
export const VIDEO_QUERIES = { 'video-end': 'number' } as const satisfies Record<VideoQuery['of'], 'number'>;
export const isVideoQuery = (q: { of: string }): q is VideoQuery => Object.hasOwn(VIDEO_QUERIES, q.of);
const sound = (problems: string[]) => { if (problems.length) throw new Error(problems.join('; ')); };
export function videoQueryValue(q: VideoQuery): number {
  sound([...clipsProblems(q.explorer), ...lookOk(q.look, q.explorer.clips), ...q.first === undefined || framesOf(q.explorer.clips).includes(q.first) ? [] : ['a first frame is one of the clips\' frames'], ...isSeed(q.seed) ? [] : ['a seed must be an integer 0…4294967295']]);
  return clipSummary(q.explorer, q.look, q.seed, q.first)[q.what];
}

const whole = (n: number, from: number, to: number) => Number.isInteger(n) && n >= from && n <= to;
const distinct = (list: readonly unknown[], what: string) => !list.length || new Set(list.map(v => JSON.stringify(v))).size !== list.length ? [`needs distinct ${what}`] : [];
const lookOk = (look: number, clips: readonly Clip[]) => clips.length && whole(look, 0, lengthOf(clips) - 1) ? [] : ['a frame looks at 0 frames before it or more, fewer than a clip has'];
function clipsProblems(x: Videoed): string[] {
  const side = x.clips[0]?.frames[0]?.split('/').length ?? 0, length = x.clips[0]?.frames.length ?? 0;
  const drawn = x.clips.length >= 2 && x.clips.length <= 4 && whole(side, 3, 6) && whole(length, 3, 6) && x.clips.every(c => c.label.trim() && c.frames.length === length && c.frames.every(f => f.split('/').length === side && f.split('/').every(r => r.length === side && /^\d+$/.test(r))));
  return [...drawn ? [] : ['needs two to four clips of 3…6 frames, each frame square, of one size from 3 to 6, in digits'], ...distinct(x.clips.map(c => c.label), 'clips'), ...distinct(x.clips.map(c => c.frames.join(' ')), 'clips'),
    ...SCHEDULES.includes(x.schedule) ? [] : [`the schedules are ${SCHEDULES.join(', ')}`], ...whole(x.levels, 2, 1000) && whole(x.steps, 1, x.levels) ? [] : ['takes 1 step or more, and no more than there are levels'], ...x.spread > 0 && x.spread <= 1 ? [] : ['the spread is above 0']];
}
export function videoProblems(x: VideoExplorer): string[] {
  const viewsOk = x.views.length && new Set(x.views).size === x.views.length && x.views.every(v => (VIDEO_VIEWS as readonly string[]).includes(v));
  return [...!x.title.trim() || !x.description.trim() ? ['needs a title and a description'] : [], ...viewsOk ? [] : [`needs distinct views of ${VIDEO_VIEWS.join(', ')}`], ...clipsProblems(x),
    ...x.ways.length ? [] : ['needs a way to make a clip'], ...distinct(x.ways.map(w => w.label), 'names of ways'), ...distinct(x.ways.map(w => w.look), 'ways'), ...x.ways.flatMap(w => lookOk(w.look, x.clips)),
    ...x.firsts.length === 0 ? [] : distinct(x.firsts, 'first frames'), ...x.firsts.every(i => whole(i, 0, framesOf(x.clips).length - 1)) ? [] : ['a first frame is one of the clips\' frames'], ...isSeed(x.seed) ? [] : ['a seed must be an integer 0…4294967295']];
}
