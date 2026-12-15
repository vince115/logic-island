import { describe, expect, it } from 'vitest';
import { DL24 } from '@/content/curriculum/content/DL24';
import { outcome, type ServingExplorer } from '@/lib/ml/deploy';
import { arrivals, percentile, serve, type Rules } from '@/lib/ml/serving';

/* DL24's prose against the page's own queue: the numbers at the seed the page starts with, and from 16 seeds where the text speaks of every seed. The page shows one decimal. Its exercise programs have to agree with the same engine. */
const one = (v: number) => String(Math.round(v * 10) / 10), text = JSON.stringify(DL24), ml = DL24.ml!, says = (part: string) => expect(text).toContain(part), SEEDS = Array.from({ length: 16 }, (_, i) => i + 1);
const [batch, wait, practice] = ml.explorers as ServingExplorer[], [quick, slow] = wait.costs;
const at = (x: ServingExplorer, every: number, over: Partial<Rules>, seed = x.seed, cost = x.costs[0]) => outcome(arrivals(every, x.count, seed), every, { fixed: cost.fixed, each: cost.each, most: 16, wait: 0, ...over });

describe('how many in a batch', () => {
  it('the numbers at the seed of the page', () => {
    expect([quick.fixed, quick.each, batch.everies, batch.seed, batch.count]).toEqual([8, 1, [12, 50, 6], 1, 400]); says('每批固定 8 ms，每張再加 1 ms，照片平均 12 ms 來一張');
    const alone = at(batch, 12, { most: 1 }).measures, many = at(batch, 12, {}).measures;
    says(`p95 是 ${one(alone.p95)} ms；最多 16 張時是 ${one(many.p95)} ms，p50 也從 ${one(alone.p50)} ms 降到 ${one(many.p50)} ms`); says(`平均一批其實只有 ${one(many.size)} 張`);
  });
  it('from all 16 seeds the batches have the lower p95', () => { for (const s of SEEDS) expect(at(batch, 12, {}, s).measures.p95, `${s}`).toBeLessThan(at(batch, 12, { most: 1 }, s).measures.p95 - 10); says('最多 16 張的 p95 每一次都比較低'); });
  it('few that come make no difference, and many that come are too many for one at a time', () => {
    const [a, b] = [1, 16].map(most => at(batch, 50, { most }).measures); expect(a.p50).toBeCloseTo(b.p50, 9); expect(a.p95 - b.p95).toBeLessThan(1);
    expect([at(batch, 6, { most: 1 }).late, at(batch, 6, {}).late]).toEqual([true, false]); says(`每秒來 ${one(1000 / 6)} 張，最多只做得完 ${one(1000 / (quick.fixed + quick.each))} 張`);
  });
});
describe('waiting for others', () => {
  it('costs the quick machine, from every seed', () => {
    const now = at(wait, 12, {}).measures, later = at(wait, 12, { wait: 20 }).measures; says(`p50 從 ${one(now.p50)} ms 變成 ${one(later.p50)} ms，p95 從 ${one(now.p95)} ms 變成 ${one(later.p95)} ms`);
    for (const s of SEEDS) expect(at(wait, 12, { wait: 20 }, s).measures.p95 - at(wait, 12, {}, s).measures.p95, `${s}`).toBeGreaterThan(13); says('p95 每一次都多了 13 ms 以上');
  });
  it('is neither better nor worse for the slow one', () => {
    expect(slow.fixed).toBe(30); const now = at(wait, 12, {}, 1, slow).measures, later = at(wait, 12, { wait: 20 }, 1, slow).measures; says(`p95 是 ${one(later.p95)} ms，不等是 ${one(now.p95)} ms，差不多`);
    const gaps = SEEDS.map(s => at(wait, 12, { wait: 20 }, s, slow).measures.p95 - at(wait, 12, {}, s, slow).measures.p95); expect(Math.min(...gaps)).toBeLessThan(0); expect(Math.max(...gaps)).toBeGreaterThan(0); expect(Math.max(...gaps.map(Math.abs))).toBeLessThan(5);
  });
});
describe('the exercises', () => {
  const answers = (k: number) => { const e = ml.exercises[k]; if (e.kind !== 'table') throw new Error('table'); return e; };
  it('1: by hand', () => {
    const times = [0, 4, 6, 7, 9, 40], s = serve(times, { fixed: 8, each: 1, most: 3, wait: 0 }); expect(s.batches.map(b => [b.start, b.end, b.size])).toEqual([[0, 9, 1], [9, 20, 3], [20, 29, 1], [40, 49, 1]]); expect(s.late).toEqual([9, 16, 14, 13, 20, 9]);
    // The second wrong answer: five in two batches, with no limit.
    const open = serve(times, { fixed: 8, each: 1, most: 16, wait: 0 }); expect(answers(0).mistakes![1].answer).toEqual({ end: `${open.batches[1].end}`, four: `${open.late[3]}`, five: `${open.late[4]}` });
  });
  it('2: the other hut', () => {
    const show = (most: number, w: number) => at(practice, 30, { most, wait: w }).measures; expect(answers(1).mistakes!.map(m => m.answer)).toEqual([
      { one: one(show(1, 0).p50), eight: one(show(8, 0).p50), wait: one(show(8, 40).p50) }, { one: one(show(1, 0).p95), eight: one(show(8, 0).p95), wait: one(show(8, 40).p95) }]);
    says(`p95 從 ${one(show(1, 0).p95)} ms 降到 ${one(show(8, 0).p95)} ms`); expect(show(8, 40).p50).toBeGreaterThan(show(8, 0).p95);
  });
  it('the program exercises serve and count as the page does', () => {
    const cases = (id: string) => { const e = DL24.exercises.find(x => x.id === id)!; return [...e.samples, ...e.tests].filter(t => t.kind !== 'error').map(t => ({ lines: t.input.trim().split('\n').map(l => l.split(' ').map(Number)), output: t.output })); };
    for (const { lines: [[fixed, each, most], times], output } of cases('dl24-x-queue')) { const s = serve(times, { fixed, each, most, wait: 0 }); expect(output).toBe([...s.batches.map((b, i) => `batch ${i + 1}: ${b.size} from ${b.start} to ${b.end}`), `late: ${s.late.join(' ')}`].join('\n')); }
    for (const { lines: [[warm], took], output } of cases('dl24-x-tail')) { const kept = took.slice(warm); expect(output).toContain(`${kept.length} timings, p50 ${percentile(kept, 0.5).toFixed(1)} ms, p95 ${percentile(kept, 0.95).toFixed(1)} ms`); }
  });
  it('no lesson text gives a time as measured, and the GPU part says it was not run', () => { says('這些時間是設定的'); says('這一段沒有執行過'); says('這一課沒有執行它'); });
});
