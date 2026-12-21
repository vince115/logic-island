import { describe, expect, it } from 'vitest';
import { bestLength, cacheProblems, cacheRun, draftProblems, draftRound, draftRun, gain, keepChance, keptShare, positionBytes, remainder, slotsProblems, slotsRun, speedProblems, wordsARound, type CacheExplorer, type DraftExplorer, type SlotsExplorer, type SpeedExplorer } from '@/lib/llm/inference';
import { mulberry32 } from '@/lib/llm/prng';

const named = { id: 'x', title: 't', description: 'd' };
const cache: CacheExplorer = { view: 'cache', ...named, seed: 3, prompt: ['圖書館', '週日', '開', '嗎', '？'], answer: ['開', '到', '五', '點'], cached: true, model: { layers: 32, heads: 8, size: 128 } };
describe('a cache of keys and values (ENG-LLM-L, LLM22)', () => {
  it('reads the prompt once and then one position at a time; without it, everything again', () => {
    const a = cacheRun(cache, true), b = cacheRun(cache, false), n = cache.answer.length, p = cache.prompt.length; expect(a.steps.map(s => [s.computed, s.reused, s.stored])).toEqual([[5, 0, 5], [1, 5, 6], [1, 6, 7], [1, 7, 8]]); expect(b.steps.map(s => [s.computed, s.reused, s.stored])).toEqual([[5, 0, 0], [6, 0, 0], [7, 0, 0], [8, 0, 0]]);
    expect(a.total).toBe(p + n - 1); expect(b.total).toBe(n * p + n * (n - 1) / 2);
  });
  it('changes nothing that the model works out, to the last bit; the steps differ from one another', () => {
    for (const seed of [1, 2, 3, 4, 5]) { const a = cacheRun({ ...cache, seed }, true).steps, b = cacheRun({ ...cache, seed }, false).steps; a.forEach((s, i) => expect(s.last, `${seed} ${i}`).toEqual(b[i].last)); expect(new Set(a.map(s => s.last.join())).size).toBe(a.length); }
  });
  it('the size of a position, and a lesson that cannot be', () => { expect(positionBytes(cache.model)).toBe(131072); expect(cacheProblems(cache)).toEqual([]); expect(cacheProblems({ ...cache, answer: ['開'] })).toHaveLength(1); expect(cacheProblems({ ...cache, seed: -1, model: { ...cache.model, layers: 0.5 } })).toHaveLength(2); });
});

const slots: SlotsExplorer = { view: 'slots', ...named, slots: 2, way: 'static', requests: [{ id: 'a', label: '甲', arrive: 1, length: 6 }, { id: 'b', label: '乙', arrive: 1, length: 2 }, { id: 'c', label: '丙', arrive: 1, length: 3 }, { id: 'd', label: '丁', arrive: 3, length: 2 }] };
describe('places in a batch', () => {
  it('static: nobody comes in before all have finished; continuous: as soon as there is a place', () => {
    const s = slotsRun(slots, 'static'), c = slotsRun(slots, 'continuous'); expect(s.finish).toEqual({ a: 6, b: 2, c: 9, d: 8 }); expect([s.steps, s.unused]).toEqual([9, 5]); expect(c.finish).toEqual({ a: 6, b: 2, c: 5, d: 7 }); expect([c.steps, c.unused]).toEqual([7, 1]);
    expect(s.rows[2]).toEqual([{ state: 'write', request: 'a' }, { state: 'held', request: 'b' }]); expect(c.rows[2]).toEqual([{ state: 'write', request: 'a' }, { state: 'write', request: 'c' }]);
  });
  it('in either way every request writes all of its tokens, once a step, and never before it arrives', () => {
    const u = mulberry32(11), whole = (n: number) => 1 + Math.floor(u() * n);
    for (let i = 0; i < 200; i++) { let t = 1; const requests = Array.from({ length: 3 + whole(5) }, (_, k) => ({ id: `${k}`, label: '', arrive: t += Math.floor(u() * 3), length: whole(6) })), x = { ...slots, slots: 1 + whole(3), requests };
      for (const way of ['static', 'continuous'] as const) { const r = slotsRun(x, way); for (const q of requests) { const at = r.rows.flatMap((row, s) => row.filter(c => c.state === 'write' && c.request === q.id).map(() => s + 1)); expect(at).toHaveLength(q.length); expect(new Set(at).size).toBe(q.length); expect(at[0]).toBeGreaterThanOrEqual(q.arrive); expect(at.at(-1)).toBe(r.finish[q.id]); if (way === 'static') expect(r.rows[at[0] - 1].every(c => c.state !== 'held')).toBe(true); } expect(r.unused).toBe(r.steps * x.slots - requests.reduce((a, q) => a + q.length, 0)); } }
  });
  it('a continuous batch never leaves a place empty while somebody waits', () => { const r = slotsRun(slots, 'continuous'); r.rows.forEach((row, i) => { if (row.some(c => c.state !== 'write')) expect(slots.requests.every(q => q.arrive > i + 1 || r.rows.slice(0, i + 1).some(o => o.some(c => c.request === q.id)))).toBe(true); }); });
  it('a lesson that cannot be', () => { expect(slotsProblems(slots)).toEqual([]); expect(slotsProblems({ ...slots, slots: 4 })).toHaveLength(1); expect(slotsProblems({ ...slots, requests: slots.requests.map(r => ({ ...r, arrive: 1, length: 2 })) })).toEqual(['the two ways take equally long: there is nothing to see']); expect(slotsProblems({ ...slots, requests: [...slots.requests].reverse() })).toHaveLength(1); });
});

const draft: DraftExplorer = { view: 'draft', ...named, words: ['甲', '乙', '丙'], start: 0, big: [[0.1, 0.6, 0.3], [0.5, 0.2, 0.3], [0.25, 0.25, 0.5]], small: [[0.2, 0.7, 0.1], [0.3, 0.3, 0.4], [0.5, 0.25, 0.25]], lengths: [1, 2, 3], length: 2, rounds: 4, seed: 5 };
/** Every way a round can go, with its chance: which words are drafted, where the first is refused, and what is added. `add` is where the word after a refusal comes from. */
function everyRound(x: DraftExplorer, from: number, length: number, add: (p: number[], q: number[]) => number[] = remainder): { written: number[]; chance: number }[] {
  const out: { written: number[]; chance: number }[] = [], go = (at: number, left: number, written: number[], chance: number) => {
    if (!left) { x.big[at].forEach((p, w) => out.push({ written: [...written, w], chance: chance * p })); return; }
    x.small[at].forEach((q, w) => { const keep = keepChance(x.big[at][w], q); go(w, left - 1, [...written, w], chance * q * keep); if (keep < 1) add(x.big[at], x.small[at]).forEach((r, e) => out.push({ written: [...written, e], chance: chance * q * (1 - keep) * r })); });
  };
  go(from, length, [], 1); return out;
}
/** The chances of the first two words, when rounds follow one another. */
const firstTwo = (x: DraftExplorer, length: number, add?: (p: number[], q: number[]) => number[]) => { const sum = x.words.map(() => x.words.map(() => 0)); for (const r of everyRound(x, x.start, length, add)) if (r.written.length > 1) sum[r.written[0]][r.written[1]] += r.chance; else for (const next of everyRound(x, r.written[0], length, add)) sum[r.written[0]][next.written[0]] += r.chance * next.chance; return sum; };
describe('a small model writes ahead (speculative decoding)', () => {
  it('keeps the chances of the large model exactly, whatever the length of the draft', () => { for (const g of [1, 2, 3]) firstTwo(draft, g).forEach((row, a) => row.forEach((v, b) => expect(v, `${g} ${a}${b}`).toBeCloseTo(draft.big[0][a] * draft.big[a][b], 12))); });
  it('would not, if a refused word were drawn again from the large model itself', () => { const wrong = firstTwo(draft, 2, p => p), off = Math.max(...wrong.flatMap((row, a) => row.map((v, b) => Math.abs(v - draft.big[0][a] * draft.big[a][b])))); expect(off).toBeGreaterThan(0.01); });
  it('the share that is kept is what the two have in common', () => { const p = draft.big[0], q = draft.small[0]; expect(keptShare(p, q)).toBeCloseTo(0.8, 12); expect(keptShare(p, q)).toBeCloseTo(q.reduce((s, v, i) => s + v * keepChance(p[i], v), 0), 12); expect(remainder(p, q)).toEqual([0, 0, 1]); expect(() => remainder(p, p)).toThrow('agree'); });
  it('a round: in order, until the first refusal, and always one word of the large model', () => {
    let refusals = 0, full = 0; for (let seed = 0; seed < 300; seed++) { const r = draftRound(draft, 0, 3, mulberry32(seed)); expect(r.drafted).toHaveLength(3); expect(r.checks.slice(0, -1).every(c => c.kept)).toBe(true); expect(r.written).toEqual([...r.checks.filter(c => c.kept).map(c => c.word), r.extra]); expect(r.refused).toBe(!r.checks.at(-1)!.kept); for (const c of r.checks) expect(c.kept).toBe(c.u < c.chance); if (r.refused) { refusals++; const last = r.checks.at(-1)!; expect(draft.big[last.after][r.extra]).toBeGreaterThan(draft.small[last.after][r.extra]); } else { full++; expect(r.written).toHaveLength(4); } } expect(refusals).toBeGreaterThan(50); expect(full).toBeGreaterThan(50);
  });
  it('the same seed, the same rounds; each starts where the last one stopped', () => { const a = draftRun(draft, 2), b = draftRun(draft, 2); expect(a).toEqual(b); expect(a.rounds).toHaveLength(4); a.rounds.slice(1).forEach((r, i) => expect(r.checks[0].after).toBe(a.rounds[i].written.at(-1))); expect(a.written).toBe(a.rounds.reduce((s, r) => s + r.written.length, 0)); });
  it('a lesson that cannot be', () => { expect(draftProblems(draft)).toEqual([]); expect(draftProblems({ ...draft, big: [[0.1, 0.6, 0.4], ...draft.big.slice(1)] })).toHaveLength(1); expect(draftProblems({ ...draft, small: draft.big })).toHaveLength(1); expect(draftProblems({ ...draft, length: 5 })).toHaveLength(1); });
});

const speed: SpeedExplorer = { view: 'speed', ...named, keeps: [0.5, 0.8, 0.9], keep: 0.8, costs: [0.05, 0.1, 0.3], cost: 0.1, most: 8 };
describe('what a draft is worth', () => {
  it('words in a round: the formula, and the sum over every way it can go', () => { for (const a of speed.keeps) for (const g of [0, 1, 4, 8]) { let left = 1, mean = 0; for (let k = 0; k < g; k++) { mean += left * (1 - a) * (k + 1); left *= a; } mean += left * (g + 1); expect(wordsARound(a, g)).toBeCloseTo(mean, 12); expect(wordsARound(a, g)).toBeCloseTo((1 - a ** (g + 1)) / (1 - a), 12); } });
  it('without a draft nothing is gained; too long a draft loses again; a small model that costs much is worth little', () => { expect(gain(0.8, 0.1, 0)).toBe(1); const best = bestLength(speed, 0.8, 0.1); expect(best).toBeGreaterThan(1); expect(best).toBeLessThan(8); expect(gain(0.5, 0.3, 8)).toBeLessThan(1); expect(bestLength(speed, 0.9, 0.05)).toBeGreaterThan(bestLength(speed, 0.5, 0.05)); });
  it('a lesson that cannot be', () => { expect(speedProblems(speed)).toEqual([]); expect(speedProblems({ ...speed, keep: 0.7 })).toHaveLength(1); expect(speedProblems({ ...speed, most: 20 })).toHaveLength(1); });
});
