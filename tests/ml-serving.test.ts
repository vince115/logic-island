import { describe, expect, it } from 'vitest';
import { mulberry32 } from '@/lib/llm/prng';
import { arrivals, capacity, load, measures, percentile, serve, type Rules } from '@/lib/ml/serving';

/* ENG-DL10: the worker against five requests worked out by hand, and against one that goes through the time tick by tick. */
const rules: Rules = { fixed: 8, each: 1, most: 3, wait: 0 };
describe('the worker', () => {
  it('serves five requests as by hand', () => {
    const at = [0, 2, 4, 5, 30];
    expect(serve(at, { ...rules, most: 1 })).toEqual({ batches: [0, 9, 18, 27, 36].map((start, first) => ({ start, end: start + 9, first, size: 1 })), late: [9, 16, 23, 31, 15] });
    expect(serve(at, rules)).toEqual({ batches: [{ start: 0, end: 9, first: 0, size: 1 }, { start: 9, end: 20, first: 1, size: 3 }, { start: 30, end: 39, first: 4, size: 1 }], late: [9, 18, 16, 15, 9] });
    // Waiting 10 ms at most: full after 4 ms; the fourth waits from 5, but the worker is not free before 15; the fifth waits for nobody.
    expect(serve(at, { ...rules, wait: 10 })).toEqual({ batches: [{ start: 4, end: 15, first: 0, size: 3 }, { start: 15, end: 24, first: 3, size: 1 }, { start: 40, end: 49, first: 4, size: 1 }], late: [15, 13, 11, 19, 19] });
    expect(measures(at, serve(at, rules))).toEqual({ p50: 15, p95: 18, second: 5 / 39 * 1000, size: 5 / 3 });
  });
  it('does what a worker who looks at the line every millisecond does', () => {
    const next = mulberry32(5); let differs = 0;
    for (let k = 0; k < 200; k++) {
      const n = 1 + Math.floor(next() * 30), at: number[] = []; let t = 0; for (let i = 0; i < n; i++) at.push(t += Math.floor(next() * 9));
      const r = { fixed: Math.floor(next() * 12), each: 1 + Math.floor(next() * 3), most: 1 + Math.floor(next() * 5), wait: Math.floor(next() * 15) }, late: number[] = []; let busy = 0, done = 0, forgot = 0;
      for (let now = 0; done < n; now++) while (now >= busy && done < n && at[done] <= now) { let here = 0; while (done + here < n && at[done + here] <= now) here++;
        if (here < r.most && now < at[done] + r.wait) break; const size = Math.min(here, r.most); busy = now + r.fixed + r.each * size; for (let i = 0; i < size; i++) late.push(busy - at[done + i]); done += size; }
      expect(serve(at, r).late, JSON.stringify({ at, r })).toEqual(late);
      // One who forgot that the batch before is not done yet would be found out.
      for (const b of serve(at, r).batches) { const alone = Math.max(at[b.first], Math.min(b.first + r.most <= n ? at[b.first + r.most - 1] : Infinity, at[b.first] + r.wait)); if (alone < b.start) forgot++; } if (forgot) differs++;
    }
    expect(differs).toBeGreaterThan(100);
  });
  it('refuses rules and times that make no sense', () => {
    for (const wrong of [{ fixed: -1 }, { fixed: 0, each: 0 }, { most: 0 }, { most: 65 }, { most: 1.5 }, { wait: NaN }]) expect(() => serve([1], { ...rules, ...wrong })).toThrow();
    expect(() => serve([], rules)).toThrow(); expect(() => serve([2, 1], rules)).toThrow(); for (const a of [[0, 5, 1], [5, 0, 1], [5, 1001, 1], [5, 5, -1]]) expect(() => arrivals(a[0], a[1], a[2])).toThrow();
  });
});
describe('the numbers', () => {
  it('a percentile is one of the values: the smallest that so many do not go over', () => {
    const v = Array.from({ length: 20 }, (_, i) => 20 - i); expect([0.05, 0.5, 0.95, 1].map(s => percentile(v, s))).toEqual([1, 10, 19, 20]); expect(percentile([7], 0.5)).toBe(7); expect(v[0]).toBe(20); expect(() => percentile([], 0.5)).toThrow(); expect(() => percentile(v, 0)).toThrow();
  });
  it('the arrivals are as far apart as asked on average, in order, and the same for a seed', () => {
    const at = arrivals(6, 1000, 1), gaps = at.map((t, i) => t - (i ? at[i - 1] : 0)); expect(gaps.every(g => g >= 0)).toBe(true); expect(at[999] / 1000).toBeGreaterThan(5.4); expect(at[999] / 1000).toBeLessThan(6.6); expect(arrivals(6, 1000, 1)).toEqual(at); expect(arrivals(6, 1000, 2)).not.toEqual(at);
    // Exponential gaps: about 37% are longer than the mean.
    const long = gaps.filter(g => g > 6).length; expect(long).toBeGreaterThan(310); expect(long).toBeLessThan(430);
  });
  it('at a load of 1 or more the line grows with the count; below it, it does not', () => {
    const one = { ...rules, most: 1 }, many = { ...rules, most: 16 }, p95 = (n: number, r: Rules) => measures(arrivals(6, n, 1), serve(arrivals(6, n, 1), r)).p95;
    expect(capacity(one)).toBeCloseTo(1000 / 9, 10); expect(load(6, one)).toBeCloseTo(1.5, 10); expect(load(6, many)).toBeCloseTo(0.25, 10);
    expect(p95(1000, one)).toBeGreaterThan(2 * p95(400, one)); expect(p95(1000, many)).toBeLessThan(1.3 * p95(400, many));
  });
});
