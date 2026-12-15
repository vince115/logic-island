import { describe, expect, it } from 'vitest';
import { cutWindows, MAX_SERIES, splitProblems, splitWindows, windowProblems, type SplitSpec, type WindowSpec } from '@/lib/ml/windows';

/* ENG-DL7 (docs/curriculum/DL6A_TRANSFER_WINDOWS_ENGINE.md §2.2): how a series becomes examples, and what a split lets the validation rows share with the training rows. */
const day: WindowSpec = { size: 4, ahead: 1, stride: 1 }, time = (gap = 0, share = 0.25): SplitSpec => ({ way: 'time', share, gap }), random = (seed = 1, share = 0.25): SplitSpec => ({ way: 'random', share, seed });
const span = (from: number, count: number) => Array.from({ length: count }, (_, i) => from + i);
/** Counted the slow way, place by place: what the engine says has to agree with this. */
const bySight = (n: number, w: WindowSpec, split: SplitSpec, withInputs = false) => {
  const all = cutWindows(n, w), { parts } = splitWindows(n, w, split), seen = new Set<number>();
  all.forEach((x, i) => { if (parts[i] === 'train') [...span(x.from, w.size), ...span(x.answer, w.ahead)].forEach(p => seen.add(p)); });
  const held = all.filter((_, i) => parts[i] === 'held');
  return { leaked: held.filter(x => [...withInputs ? span(x.from, w.size) : [], ...span(x.answer, w.ahead)].some(p => seen.has(p))).length, past: held.filter(x => span(x.from, w.size).some(p => seen.has(p))).length };
};

describe('cutting a series into windows', () => {
  it('gives as many as fit, each answer right after its input', () => {
    expect(cutWindows(6, day)).toEqual([{ from: 0, answer: 4 }, { from: 1, answer: 5 }]);
    expect(cutWindows(10, { size: 3, ahead: 2, stride: 2 })).toEqual([{ from: 0, answer: 3 }, { from: 2, answer: 5 }, { from: 4, answer: 7 }]);
    for (const size of [1, 4, 7]) for (const ahead of [1, 3]) for (const stride of [1, 2, 5]) for (const n of [12, 25, 40]) {
      const all = cutWindows(n, { size, ahead, stride }), last = all[all.length - 1]; expect(all).toHaveLength(Math.floor((n - size - ahead) / stride) + 1);
      expect(last.answer + ahead).toBeLessThanOrEqual(n); expect(last.answer + ahead + stride).toBeGreaterThan(n);
    }
  });
  it('refuses what does not fit', () => {
    expect(windowProblems(40, day)).toEqual([]); for (const [n, w] of [[40, { ...day, size: 0 }], [40, { ...day, ahead: 1.5 }], [40, { ...day, stride: 0 }], [4, day], [MAX_SERIES + 1, day]] as [number, WindowSpec][]) expect(windowProblems(n, w), JSON.stringify([n, w])).not.toEqual([]);
  });
});

describe('a split by time', () => {
  it('never lets an answer leak, whatever the sizes, while the inputs do reach back into the training days', () => {
    for (const size of [2, 4, 8]) for (const ahead of [1, 2, 4]) for (const stride of [1, 2]) for (const gap of [0, 1, 3]) {
      const w = { size, ahead, stride }, s = splitWindows(40, w, time(gap)), say = JSON.stringify([w, gap]); expect(s.leaked, say).toBe(0); expect(s, say).toMatchObject(bySight(40, w, time(gap)));
    }
    // No gap, and every validation row's answer is new. Taking the inputs for a leak would blame 4 of these 10 rows: there is nothing wrong with them.
    const s = splitWindows(40, day, time()); expect([s.cut, s.held, s.leaked, s.past]).toEqual([30, 10, 0, 4]); expect(bySight(40, day, time(), true).leaked).toBe(4);
  });
  it('keeps every training answer before the cut, and every validation answer after it: what lies across is used by neither', () => {
    const w = { size: 4, ahead: 3, stride: 1 }, all = cutWindows(40, w), s = splitWindows(40, w, time());
    all.forEach((x, i) => { if (s.parts[i] === 'train') expect(x.answer + 3).toBeLessThanOrEqual(s.cut!); else if (s.parts[i] === 'held') expect(x.answer).toBeGreaterThanOrEqual(s.cut!); else expect(x.answer < s.cut! && x.answer + 3 > s.cut!).toBe(true); });
    expect([s.train, s.held, s.unused]).toEqual([24, 8, 2]); expect(s.train + s.held + s.unused).toBe(all.length);
  });
  it('with a gap puts the validation answers so many places further on, not one fewer', () => {
    for (const gap of [1, 3]) { const s = splitWindows(40, day, time(gap)), first = cutWindows(40, day)[s.parts.indexOf('held')]; expect(first.answer).toBe(s.cut! + gap); expect(s.held).toBe(10 - gap); expect(s.unused).toBe(gap); }
  });
});

describe('a random split', () => {
  it('repeats with its seed, uses every window, and leaks', () => {
    const w = day, s = splitWindows(40, w, random(3)), n = cutWindows(40, w).length; expect(s).toEqual(splitWindows(40, w, random(3))); expect(s.parts).not.toEqual(splitWindows(40, w, random(4)).parts);
    expect([s.held, s.train, s.unused, s.cut]).toEqual([Math.round(n / 4), n - Math.round(n / 4), 0, undefined]);
    for (let seed = 0; seed < 40; seed++) { const one = splitWindows(40, w, random(seed)); expect(one.leaked).toBeGreaterThan(one.held / 2); expect(one).toMatchObject(bySight(40, w, random(seed))); }
  });
  it('does not leak where no two windows touch', () => { for (let seed = 0; seed < 10; seed++) expect(splitWindows(40, { size: 4, ahead: 1, stride: 5 }, random(seed))).toMatchObject({ leaked: 0, past: 0 }); });
});

it('a split leaves rows on both sides', () => {
  expect(splitProblems(40, day, time())).toEqual([]); expect(splitProblems(40, day, random())).toEqual([]);
  for (const s of [time(0, 0), time(0, 1), time(-1), time(1.5), time(10), random(-1), random(1, 0.001), random(1, NaN)]) expect(splitProblems(40, day, s), JSON.stringify(s)).not.toEqual([]);
});
