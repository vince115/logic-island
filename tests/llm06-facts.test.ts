import { describe, expect, it } from 'vitest';
import { LLM06 } from '@/content/curriculum/content/LLM06';
import { bought, budgetQueryValue, curve, mantissa, tenfold, type ScalingExplorer } from '@/lib/ml/budget';
import { superscript } from '@/lib/ml/chart';
import { answerFlops, loss, tokensFor, trainFlops } from '@/lib/ml/scaling';
import { blanksOf, type MlExercise } from '@/lib/ml/lesson';
import { SCALING } from './support/scaling-example';

/* LLM06's prose, tables and mistakes against the engine, and the coordinator's four conditions of 2026-12-16. */
const text = JSON.stringify(LLM06.sections), says = (part: string) => expect(text).toContain(part), three = (v: number) => v.toFixed(3);
const big = (v: number) => { const [m, k] = mantissa(v); return m === 1 ? `10${superscript(k)}` : `${m} × 10${superscript(k)}`; };
const [line, budget, serve, practice] = LLM06.ml!.explorers as ScalingExplorer[], { law, sizes } = budget, at = (b: number, a: number, n: number) => bought(law, sizes, b, a).all.find(c => c.params === n)!, top = (b: number, a: number) => { const r = bought(law, sizes, b, a); return r.all[r.at]; };
const exercise = (id: string) => LLM06.ml!.exercises.find(e => e.id === id)!, wrong = (id: string, i: number) => Object.values(exercise(id).mistakes[i].answer).map(Number);

describe('LLM06 says what the page computes', () => {
  it('uses the law the coordinator checked, in every explorer', () => { for (const x of [line, budget, serve, practice]) expect([x.law, x.sizes, x.tokens]).toEqual([SCALING.law, SCALING.sizes, SCALING.tokens]); says('固定的部分 2，加上 400 ÷ 參數量的 0.35 次方，加上 1200 ÷ token 數的 0.35 次方'); });
  it('the sums of the first section', () => {
    for (const [n, t] of [[1e9, 1e12], [1e10, 1e12], [1e11, 1e11]]) says(JSON.stringify([big(n), big(t), big(trainFlops(n, t))]));
    expect([Math.round(1e23 / 1e17), Math.round(1e6 / 86400)]).toEqual([1e6, 12]); says('10²³ 次就要 10⁶ 秒，大約 12 天');
  });
  it('the curve: what ten times as much buys', () => {
    const L = (n: number) => loss(law, n, 1e12); says(`損失從 ${three(L(1e8))} 降到 ${three(L(1e9))}，少了 ${three(L(1e8) - L(1e9))}`); says(`從 ${three(L(1e11))} 降到 ${three(L(1e12))}，少了 ${three(L(1e11) - L(1e12))}`);
    says(`變成原來的 ${three(tenfold(law, 'size'))} 倍`); expect(curve(line, 'size', line.read, false).at(-1)!.value).toBeLessThan(loss(law, 1e12, 1e12));
  });
  it('the budget: the two who argue, the best, the flat bottom, and a hundred times as much', () => {
    const first = at(1e23, 0, 7e11), second = at(1e23, 0, 1e9), best = top(1e23, 0), near = at(1e23, 0, 2e10);
    says(`只讀得起 ${big(first.tokens!)} 個 token，損失 ${three(first.loss!)}`); says(`能讀 ${big(second.tokens!)} 個，損失 ${three(second.loss!)}`); says(`中間的 ${big(best.params)} 讀 ${big(best.tokens!)} 個，損失 ${three(best.loss!)}`);
    expect(near.loss! - best.loss!).toBeLessThan(0.001); says(`2 × 10¹⁰ 的損失是 ${three(near.loss!)}，只差不到 0.001`); says('最低點附近很平，差一點的大小幾乎一樣好');
    const small = top(1e21, 0); says(`最好的參數量從 ${big(small.params)} 變成 ${big(best.params)}，token 數從 ${big(small.tokens!)} 變成 ${big(best.tokens!)}`); expect([best.params / small.params, best.tokens! / small.tokens!].map(v => Math.round(v * 1e6) / 1e6)).toEqual([10, 10]);
    expect((best.tokens! / best.params).toFixed(1)).toBe('18.5'); says('大約是每個參數 18.5 個 token'); says('不能當成佐證');
    expect(trainFlops(7e10, 1.4e12) / trainFlops(2.8e11, 3e11)).toBeCloseTo(1.17, 2); says('差不多的訓練運算量');
  });
  it('with answers: smaller, and it reads more; some and then all out of reach', () => {
    for (const [a, name] of [[0, '不回答'], [1e12, '10¹²'], [1e13, '10¹³']] as const) { const b = top(1e23, a); says(JSON.stringify([name, big(b.params), big(b.tokens!), three(b.loss!)])); }
    expect(at(1e23, 1e13, 1e10).tokens).toBeUndefined(); expect(answerFlops(1e10, 1e13)).toBe(2e23); expect(bought(law, sizes, 1e21, 1e13).at).toBe(-1); expect(serve.budgets).toContain(1e21); expect(serve.answers).toContain(1e13); expect(answerFlops(1.5e10, 1e13) / 3e22).toBeCloseTo(10, 9);
  });
  it('asks for the best only where the gap shows, and the right answers stand in every place', () => {
    const asked = LLM06.ml!.exercises.flatMap(e => blanksOf(e as MlExercise)).map(b => b.query).filter(q => q.of === 'budget' && q.what === 'best'); expect(asked).toHaveLength(4);
    for (const q of asked) if (q.of === 'budget') { expect(() => budgetQueryValue(q)).not.toThrow(); const r = bought(q.law, q.sizes, q.budget, q.answers); expect(Number(three(r.all[r.second].loss!)) - Number(three(r.all[r.at].loss!)), 'seen at the three decimals shown').toBeGreaterThan(0); }
    expect(new Set(LLM06.quiz.map(q => q.answer)).size).toBe(4);
  });
  it('the wrong answers are what the mistakes give', () => {
    const close = (given: number[], wanted: number[]) => given.forEach((v, i) => expect(v).toBeCloseTo(wanted[i], 2));
    close(wrong('llm06-m-flops', 1), [2 * 2e10 * 3e12 / 1e23, 2 * 4e10 * 3e12 / 1e23, 4]); close(wrong('llm06-m-flops', 2), [3.6, 7.2, 6 * 2e10 * 1e12 / 1e22]);
    close(wrong('llm06-m-share', 0), [tokensFor(1e23, 2e10, 0)! / 1e12, tokensFor(1e23, 1e10, 0)! / 1e12, top(1e23, 0).params / 1e10]); close(wrong('llm06-m-share', 1), [(1e23 - 4e22) / (2 * 2e10) / 1e12, (1e23 - 2e22) / (2 * 1e10) / 1e12, 1.5]);
  });
});
