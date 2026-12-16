import { describe, expect, it } from 'vitest';
import { answerFlops, best, budgetProblems, choices, lawProblems, loss, parts, tokensFor, trainFlops, type Law } from '@/lib/ml/scaling';

// Fourth roots of round numbers, worked out by hand: 10^8 → 100, 10^12 → 1000.
const law: Law = { floor: 1.8, a: 60, p: 0.25, b: 60, q: 0.25 };
const sizes = Array.from({ length: 121 }, (_, i) => 10 ** (7 + i / 20)).filter((_, i) => i % 2 === 0).slice(0, 61);

describe('the loss and its parts', () => {
  it('by hand', () => {
    const { size, data } = parts(law, 1e8, 1e12);
    expect(size).toBeCloseTo(0.6, 12); expect(data).toBeCloseTo(0.06, 12); expect(loss(law, 1e8, 1e12)).toBeCloseTo(2.46, 12);
    expect(trainFlops(1e9, 2e10)).toBe(1.2e20); expect(answerFlops(1e9, 500)).toBe(1e12);
  });
  it('falls with either, never below the floor; 16 times the size halves its part', () => {
    expect(loss(law, 1e9, 1e12)).toBeLessThan(loss(law, 1e8, 1e12)); expect(loss(law, 1e8, 1e13)).toBeLessThan(loss(law, 1e8, 1e12)); expect(loss(law, 1e30, 1e30)).toBeGreaterThan(law.floor);
    expect(parts(law, 16e8, 1e12).size).toBeCloseTo(0.3, 12);
  });
});
describe('a budget', () => {
  it('training and answers together spend it exactly', () => {
    for (const answers of [0, 1e12, 1e13]) for (const params of [1e8, 1e9, 2e9]) { const tokens = tokensFor(1e23, params, answers)!; expect((trainFlops(params, tokens) + answerFlops(params, answers)) / 1e23).toBeCloseTo(1, 12); }
    expect(tokensFor(1e20, 1e10, 5e9), 'the answers take it all').toBeUndefined(); expect(tokensFor(1e20, 1e10, 4.9e9)).toBeGreaterThan(0);
  });
  it('the best size is the minimum the law has', () => {
    for (const [budget, answers] of [[1e21, 0], [1e22, 0], [1e23, 0], [1e23, 1e12], [1e23, 1e13]]) {
      const all = choices(law, sizes, budget, answers), at = best(all); expect(budgetProblems(law, sizes, budget, answers)).toEqual([]);
      for (const c of all) if (c.loss !== undefined) expect(c.loss).toBeGreaterThanOrEqual(all[at].loss!);
      // With p = q and a = b and no answers, the two parts are equal: as many parameters as tokens, √(budget ÷ 6).
      if (!answers) expect(Math.abs(Math.log10(all[at].params / Math.sqrt(budget / 6)))).toBeLessThanOrEqual(0.05 + 1e-9);
    }
  });
  it('more answers: a smaller best size', () => {
    const at = [0, 1e12, 1e13].map(answers => sizes[best(choices(law, sizes, 1e23, answers))]); expect(at[1]).toBeLessThan(at[0]); expect(at[2]).toBeLessThan(at[1]);
  });
  it('a tie goes to the smaller, and none can be afforded is −1', () => {
    expect(best([{ params: 1, loss: 2 }, { params: 2, loss: 2 }])).toBe(0); expect(best([{ params: 1 }, { params: 2, loss: 3 }])).toBe(1); expect(best(choices(law, [1e10, 1e11, 1e12], 1e20, 1e12))).toBe(-1);
  });
});
it('refuses what does not teach', () => {
  expect(lawProblems({ ...law, a: 0 })).not.toEqual([]); expect(lawProblems({ ...law, q: 1.2 })).not.toEqual([]); expect(lawProblems({ ...law, floor: -1 })).not.toEqual([]); expect(lawProblems({ ...law, p: NaN })).not.toEqual([]);
  expect(budgetProblems(law, [1e7, 1e8, 1e9], 1e23)).toEqual(['the best size is at the end of the list']); expect(budgetProblems(law, [1e9, 1e8, 1e10], 1e23)).toEqual(['the sizes go up from above 0']);
  expect(budgetProblems(law, [1e9, 1e11, 1e11 * (1 + 1e-9), 1e13], 1.2e23)).toEqual(['two sizes are as good as each other']); expect(budgetProblems(law, [1e10, 1e11, 1e12], 1e20, 1e12), 'none can be afforded: the page says so').toEqual([]);
  expect(() => loss(law, 0, 1)).toThrow(); expect(() => tokensFor(1e20, 1e9, -1)).toThrow();
});
