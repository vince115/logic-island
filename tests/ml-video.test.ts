import { describe, expect, it } from 'vitest';
import { mulberry32 } from '@/lib/llm/prng';
import { density, guess, levelsOf, sample, SCHEDULES, type Source } from '@/lib/ml/diffusion';
import { normal } from '@/lib/ml/strict';
import { clipSummary, framesOf, knowing, madeClip, nearestFrame, reading, videoProblems, videoQueryValue, windowsOf, type Clip, type VideoExplorer } from '@/lib/ml/video';

/* ENG-GEN5 (docs/curriculum/GEN2_GENERATIVE_ENGINES.md §8): clips made frame by frame or at once, with GEN05's diffusion. */
const dot = (r: number, c: number) => Array.from({ length: 4 }, (_, i) => Array.from({ length: 4 }, (_, j) => i === r && j === c ? '9' : '0').join('')).join('/');
const CLIPS: Clip[] = [
  { label: '往右', frames: [0, 1, 2, 3].map(t => dot(1, t)) },
  { label: '往下', frames: [0, 1, 2, 3].map(t => dot(t, 1)) },
  { label: '往左', frames: [3, 2, 1, 0].map(t => dot(2, t)) },
];
const X = { clips: CLIPS, spread: 0.3, schedule: 'cosine' as const, levels: 100, steps: 20 };
const EXPLORER: VideoExplorer = { type: 'video', id: 'v', title: 't', description: 'd', views: ['frames', 'counts'], ...X, ways: [{ label: '各格分開', look: 0 }, { label: '整段一起', look: 3 }], firsts: [0], seed: 1 };

describe('ENG-GEN5: a prior on an example', () => {
  const plain: Source = { spread: 0.3, examples: [{ values: [-1, 0.5] }, { values: [0.8, -0.2] }, { values: [0.1, 0.9] }] };
  const weighted: Source = { ...plain, examples: plain.examples.map((e, k) => ({ ...e, prior: [0, -1.5, 0.7][k] })) };
  it('changes nothing at all when there is none, and a prior of 0 everywhere is the same as none', () => {
    const L = levelsOf({ name: 'cosine', levels: 100 })[40], x = [0.2, -0.1], zero = { ...plain, examples: plain.examples.map(e => ({ ...e, prior: 0 })) };
    expect(guess(zero, x, L)).toEqual(guess(plain, x, L));
    expect(density(zero, x, L)).toBeCloseTo(density(plain, x, L), 12);
  });
  it('is the guess that the slope of the density with the same priors gives (Tweedie), at every level', () => {
    for (const name of SCHEDULES) for (const i of [5, 40, 80]) { const L = levelsOf({ name, levels: 100 })[i], x = [0.3, -0.4], h = 1e-5, g = guess(weighted, x, L);
      [0, 1].forEach(k => expect(g.noise[k]).toBeCloseTo(-L.noise * (density(weighted, x.map((v, j) => j === k ? v + h : v), L) - density(weighted, x.map((v, j) => j === k ? v - h : v), L)) / (2 * h), 6)); }
  });
  it('weighs an example by e^prior: at the highest level the shares are the priors\' own', () => {
    const top = levelsOf({ name: 'cosine', levels: 100 })[100], shares = guess(weighted, [0, 0], top).shares, e = [0, -1.5, 0.7].map(Math.exp), all = e.reduce((a, b) => a + b, 0);
    // At the top the signal is next to nothing, so where an example is hardly counts.
    shares.forEach((s, k) => expect(s).toBeCloseTo(e[k] / all, 3));
  });
  it('the density with priors integrates to 1 (a grid on one number)', () => {
    const one: Source = { spread: 0.3, examples: [{ values: [-1], prior: 0.4 }, { values: [1], prior: -0.9 }] }, L = levelsOf({ name: 'cosine', levels: 100 })[30];
    let sum = 0; for (let v = -6; v <= 6; v += 0.001) sum += Math.exp(density(one, [v], L)) * 0.001;
    expect(sum).toBeCloseTo(1, 5);
  });
});

describe('ENG-GEN5: the rest of a run once its start is known', () => {
  it('is exactly the chance of the rest given the start: draws from it match the draws of the whole kept where the start fits', () => {
    // Two numbers; each example a cloud. Knowing the first number, the second's mean is the examples' second numbers weighed by how likely the first is under each.
    const whole: Source = { spread: 0.5, examples: [{ values: [-1, 2] }, { values: [1, -2] }, { values: [0.5, 1] }] }, known = [0.2], rest = knowing(whole, known, 0.5);
    const w = whole.examples.map(e => Math.exp(-((known[0] - e.values[0]) ** 2) / (2 * 0.25))), all = w.reduce((a, b) => a + b, 0), mean = whole.examples.reduce((s, e, k) => s + w[k] * e.values[1], 0) / all;
    const top = levelsOf({ name: 'cosine', levels: 100 })[100], g = guess(rest, [0], top);
    g.shares.forEach((s, k) => expect(s).toBeCloseTo(w[k] / all, 3));
    expect(rest.examples.map(e => e.values)).toEqual([[2], [-2], [1]]);
    // The mean of many draws of the rest, made by sample(), is the exact mean.
    let sum = 0; const runs = 3000; for (let k = 0; k < runs; k++) { const stops = sample(rest, { schedule: { name: 'cosine', levels: 100 }, steps: 50, stir: 1, seed: 100 + k }); sum += stops[stops.length - 1].values[0]; }
    expect(Math.abs(sum / runs - mean)).toBeLessThan(0.1);
  });
  it('is not what putting the known part back at every step gives (GEN12\'s mask): that one jumps where this one never does', () => {
    // A known frame that two clips share: GEN12's way often ends at a frame no clip goes to next.
    const pairs = windowsOf(CLIPS, 2, 0.3), lamps = 16, prev = CLIPS[0].frames[1].replaceAll('/', '');
    const values = [...[...prev].map(c => 2 * Number(c) / 9 - 1), ...Array<number>(lamps).fill(0)], mask = values.map((_, i) => i < lamps);
    const next = (k: number, exact: boolean) => { const stops = sample(exact ? knowing(pairs, values.slice(0, lamps), 0.3) : pairs, { schedule: { name: 'cosine', levels: 100 }, steps: 20, stir: 0, seed: k, ...exact ? {} : { given: { values, mask } } }); const end = stops[stops.length - 1].values; return exact ? end : end.slice(lamps); };
    const fits = (k: number, exact: boolean) => { const f = framesOf(CLIPS)[nearestFrame(CLIPS, next(k, exact))]; return CLIPS.some(c => c.frames.some((g, t) => g === CLIPS[0].frames[1] && c.frames[t + 1] === f)); };
    const seeds = Array.from({ length: 60 }, (_, k) => k + 1);
    expect(seeds.every(k => fits(k, true))).toBe(true);
    expect(seeds.filter(k => !fits(k, false)).length).toBeGreaterThan(0);
  });
});

describe('ENG-GEN5: clips', () => {
  it('with the whole clip at once, every clip is one of the examples', () => {
    expect(clipSummary(X, 3, 1)).toEqual({ whole: 60, jumps: 0 });
  });
  it('frame by frame with no look back, no clip is whole and most steps are jumps', () => {
    const s = clipSummary(X, 0, 1); expect(s.whole).toBe(0); expect(s.jumps).toBeGreaterThan(2);
  });
  it('looking one frame back never jumps, yet turns where two clips cross; two frames back is enough here', () => {
    for (const seed of [1, 100, 200, 300, 400]) {
      const one = clipSummary(X, 1, seed), two = clipSummary(X, 2, seed);
      expect(one.jumps).toBe(0); expect(one.whole).toBeGreaterThan(5); expect(one.whole).toBeLessThan(45);
      expect(two).toEqual({ whole: 60, jumps: 0 });
    }
  });
  it('a given first frame stays as it was, and every clip then starts there', () => {
    const first = CLIPS[0].frames[0];
    for (const look of [0, 1, 3]) { const made = madeClip(X, look, 7, first); expect(made[0]).toEqual([...first.replaceAll('/', '')].map(c => 2 * Number(c) / 9 - 1)); }
    // From the start of 往右 the whole clip at once can only be 往右.
    for (let k = 0; k < 20; k++) expect(reading(CLIPS, madeClip(X, 3, k, first)).whole).toBe(0);
  });
  it('the same seed makes the same clip, and another seed another one somewhere', () => {
    expect(madeClip(X, 1, 5)).toEqual(madeClip(X, 1, 5));
    expect(Array.from({ length: 10 }, (_, k) => JSON.stringify(reading(CLIPS, madeClip(X, 0, k)).near)).some(n => n !== JSON.stringify(reading(CLIPS, madeClip(X, 0, 0)).near))).toBe(true);
  });
  it('a clip starts as a clip starts: the first frames come from the clips\' first frames', () => {
    const starts = new Set(CLIPS.map(c => c.frames[0]));
    for (const look of [0, 1, 2]) for (let k = 0; k < 20; k++) expect(starts.has(reading(CLIPS, madeClip(X, look, k)).near[0])).toBe(true);
  });
  it('reads a clip: its nearest frames, which steps some clip takes, and the clip it is all of', () => {
    const v = (art: string) => [...art.replaceAll('/', '')].map(c => 2 * Number(c) / 9 - 1), noisy = (art: string, k: number) => { const next = mulberry32(k); return v(art).map(x => x + 0.2 * normal(next)); };
    expect(reading(CLIPS, CLIPS[1].frames.map(noisy))).toEqual({ near: CLIPS[1].frames, moves: [true, true, true], whole: 1 });
    // Right, then down from where the two cross: every step is taken by some clip, the whole by none.
    const turned = [dot(1, 0), dot(1, 1), dot(2, 1), dot(3, 1)];
    expect(reading(CLIPS, turned.map(v))).toMatchObject({ moves: [true, true, true], whole: -1 });
    expect(reading(CLIPS, [dot(1, 0), dot(3, 3), dot(1, 2), dot(1, 3)].map(v)).moves).toEqual([false, false, true]);
  });
});

describe('ENG-GEN5: in a lesson', () => {
  it('a query gives what the explorer counts', () => {
    expect(videoQueryValue({ of: 'video-end', explorer: X, look: 1, seed: 100, what: 'whole' })).toBe(clipSummary(X, 1, 100).whole);
    expect(videoQueryValue({ of: 'video-end', explorer: X, look: 0, first: CLIPS[0].frames[0], seed: 1, what: 'jumps' })).toBe(clipSummary(X, 0, 1, CLIPS[0].frames[0]).jumps);
    expect(() => videoQueryValue({ of: 'video-end', explorer: X, look: 4, seed: 1, what: 'whole' })).toThrow(/fewer than a clip has/);
    expect(() => videoQueryValue({ of: 'video-end', explorer: X, look: 1, first: dot(0, 0), seed: 1, what: 'whole' })).toThrow(/first frame/);
  });
  it('an explorer is sound, and what is wrong with one is said', () => {
    expect(videoProblems(EXPLORER)).toEqual([]);
    expect(videoProblems({ ...EXPLORER, clips: [CLIPS[0]] })).toContain('needs two to four clips of 3…6 frames, each frame square, of one size from 3 to 6, in digits');
    expect(videoProblems({ ...EXPLORER, clips: [CLIPS[0], { ...CLIPS[1], frames: CLIPS[1].frames.slice(0, 3) }] })).toContain('needs two to four clips of 3…6 frames, each frame square, of one size from 3 to 6, in digits');
    expect(videoProblems({ ...EXPLORER, ways: [{ label: 'a', look: 0 }, { label: 'b', look: 0 }] })).toContain('needs distinct ways');
    expect(videoProblems({ ...EXPLORER, firsts: [99] })).toContain('a first frame is one of the clips\' frames');
    expect(videoProblems({ ...EXPLORER, views: [] })).toContain('needs distinct views of frames, counts');
  });
});
