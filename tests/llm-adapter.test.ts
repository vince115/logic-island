import { describe, expect, it } from 'vitest';
import { adapterProblems, errorOf, inGb, learned, methodsOf, plus, roomOf, RATE, SIZE, STEPS, taskOf, times, train, trainAll, turned, type MemoryExplorer, type RankExplorer } from '@/lib/llm/adapter';
import { bitsEach, bytesOf, FOUR_BITS, FP16 } from '@/lib/llm/memory';

const x: RankExplorer = { view: 'rank', id: 'r', title: 't', description: 'd', seed: 6, change: 2, sizes: [8, 12, 40], size: 8, ranks: [1, 2, 4], method: 'none' };
/** The rank of a matrix, by elimination. */
const rankOf = (m: number[][]) => { const a = m.map(r => [...r]); let rank = 0; for (let c = 0; c < a[0].length; c++) { let p = rank; for (let i = rank; i < a.length; i++) if (Math.abs(a[i][c]) > Math.abs(a[p][c])) p = i; if (rank >= a.length || Math.abs(a[p][c]) < 1e-9) continue; [a[rank], a[p]] = [a[p], a[rank]]; for (let i = rank + 1; i < a.length; i++) { const f = a[i][c] / a[rank][c]; for (let j = c; j < a[0].length; j++) a[i][j] -= f * a[rank][j]; } rank++; } return rank; };
describe('training with a low rank (ENG-LLM-K, LLM21)', () => {
  it('the task: what has to change has the rank it says, and fewer examples are the first of many', () => {
    for (const change of [1, 2, 5]) { const t = taskOf({ seed: 6, change }, 40), clean = t.heldX.slice(0, SIZE); /* held answers have no noise, so they give the right weights back */ const right = turned(solve(clean, t.heldY.slice(0, SIZE))); expect(rankOf(plus(right, t.weights, -1).map(r => r.map(v => Math.abs(v) < 1e-7 ? 0 : v))), `${change}`).toBe(change); }
    expect(taskOf(x, 8).x).toEqual(taskOf(x, 40).x.slice(0, 8)); expect(taskOf(x, 8).y).toEqual(taskOf(x, 40).y.slice(0, 8));
  });
  it('before the first step B is 0, so nothing has changed; afterwards the merged weights answer as the two parts do', () => {
    const none = train(x, 12, 'none'); for (const m of methodsOf(x)) expect(train(x, 12, m).shown[0]).toEqual({ ...none.shown[0] }); expect(none.shown.every(s => s.held === none.held)).toBe(true);
    const t = taskOf(x, 12), r = train(x, 12, 2), merged = times(t.heldX, turned(r.merged)), apart = plus(times(t.heldX, turned(t.weights)), times(times(t.heldX, turned(r.a!)), turned(r.b!))); merged.forEach((row, i) => row.forEach((v, j) => expect(v).toBeCloseTo(apart[i][j], 10))); expect(rankOf(plus(r.merged, t.weights, -1))).toBe(2);
  });
  it('the slope is the slope: the first step of every method against small differences', () => {
    const t = taskOf(x, 12), one = (m: number[][], i: number, j: number, by: number) => m.map((r, p) => r.map((v, q) => p === i && q === j ? v + by : v)), loss = (m: number[][]) => SIZE * errorOf(m, t.x, t.y), h = 1e-5;
    const step = plus(firstStep(12), t.weights, -1); for (const [i, j] of [[0, 0], [3, 5], [7, 2]]) expect(step[i][j]).toBeCloseTo(-RATE * (loss(one(t.weights, i, j, h)) - loss(one(t.weights, i, j, -h))) / (2 * h), 6);
  });
  it('a change of rank 2: rank 1 cannot learn it, rank 2 can, and every weight at once learns 8 examples by heart', () => {
    const [none, full, one, two, four] = trainAll(x, 8); expect(full.train).toBeLessThan(0.001); expect(full.held).toBeGreaterThan(2 * two.held); expect(one.held).toBeGreaterThan(5 * two.held); expect(none.held).toBeGreaterThan(one.held); expect(four.held).toBeGreaterThan(two.held);
    expect([none, full, one, two, four].map(t => t.learned)).toEqual([0, 64, 16, 32, 64]); expect(learned(2)).toBe(32); expect(two.shown.map(s => s.step)).toEqual([0, 10, 50, 100, 300, STEPS]);
    const wide = trainAll({ ...x, change: 8 }, 40); expect(wide[1].held).toBeLessThan(0.1 * wide[4].held); // a change that needs every rank
  });
  it('refuses what a lesson may not have', () => {
    expect(adapterProblems(x)).toEqual([]); const bad = (over: Partial<RankExplorer>, re: RegExp) => expect(adapterProblems({ ...x, ...over }).join('\n')).toMatch(re);
    bad({ seed: -1 }, /seed/); bad({ change: 9 }, /rank from 1/); bad({ sizes: [40, 8] }, /from few to many/); bad({ size: 10 }, /from few to many/); bad({ ranks: [1, 5] }, /more numbers than there are/); bad({ method: 3 }, /shown first/); bad({ seed: 5 }, /too close/);
  });
});
describe('how much room tuning takes', () => {
  const m: MemoryExplorer = { view: 'memory', id: 'm', title: 't', description: 'd', params: 7e9, layers: 32, width: 4096, matrices: 4, ranks: [8, 16, 64], rank: 16, kind: 'full' };
  it('the sums of the specification', () => {
    expect([bitsEach(FP16), bitsEach(FOUR_BITS)]).toEqual([16, 4.5]); expect([bytesOf(7e9, FP16), bytesOf(7e9, FOUR_BITS)]).toEqual([14e9, 3.9375e9]);
    expect(roomOf(m, 'full', 16)).toEqual({ learned: 7e9, frozen: 0, weights: 14e9, slopes: 14e9, states: 56e9, total: 84e9 }); const lora = roomOf(m, 'lora', 16), q = roomOf(m, 'qlora', 16); expect(lora.learned).toBe(16_777_216);
    expect([lora.frozen, lora.total, q.frozen, q.total].map(v => inGb(v).toFixed(2))).toEqual(['14.00', '14.20', '3.94', '4.14']); expect(roomOf(m, 'lora', 64).total - 14e9).toBe(4 * (lora.total - 14e9));
  });
  it('refuses what a lesson may not have', () => { expect(adapterProblems(m)).toEqual([]); expect(adapterProblems({ ...m, rank: 4 }).join()).toMatch(/two or more ranks/); expect(adapterProblems({ ...m, params: 1e9 }).join()).toMatch(/more weights than the whole/); expect(adapterProblems({ ...m, ranks: [16, 2048] }).join()).toMatch(/as large as/); expect(adapterProblems({ ...m, width: 0.5 }).join()).toMatch(/whole numbers/); });
});
/** The weights after one step on all of them, by the public pieces: 2 ÷ n × (M XᵀX − YᵀX). */
function firstStep(size: number) { const t = taskOf(x, size), g = plus(times(t.weights, times(turned(t.x), t.x)), times(turned(t.y), t.x), -1); return plus(t.weights, g, -RATE * 2 / size); }
/** X for which a × X = b. */
function solve(a: number[][], b: number[][]) { const n = a.length, m = a.map((r, i) => [...r, ...b[i]]); for (let c = 0; c < n; c++) { let p = c; for (let i = c; i < n; i++) if (Math.abs(m[i][c]) > Math.abs(m[p][c])) p = i; [m[c], m[p]] = [m[p], m[c]]; for (let i = 0; i < n; i++) if (i !== c) { const f = m[i][c] / m[c][c]; for (let j = c; j < m[0].length; j++) m[i][j] -= f * m[c][j]; } } return m.map((r, i) => r.slice(n).map(v => v / r[i])); }
