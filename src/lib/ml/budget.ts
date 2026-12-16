import { log10, exp, log } from './strict';
import type { MlValue } from './lesson';
import { answerFlops, best, budgetProblems, choices, lawProblems, loss, MAX_SIZES, parts, trainFlops, type Choice, type Law } from './scaling';

/*
 * ENG-LLM-A (docs/curriculum/LLM0_LANGUAGE_MODEL_CAPABILITY.md §15.4 A): what the lesson on scaling laws puts in
 * `content.ml`: a law the lesson makes up, seen along one of its two sizes, and what a budget buys. No dataset.
 * lesson.ts takes it in beside its own, as it does deploy.ts.
 */
export const SCALING_VIEWS = ['curve', 'budget'] as const;
export type ScalingView = typeof SCALING_VIEWS[number];
export interface ScalingExplorer {
  type: 'scaling'; id: string; title: string; description: string; views: ScalingView[]; dataset?: undefined;
  law: Law; /** Parameters and tokens offered, going up. */ sizes: number[]; tokens: number[];
  /** Operations there are, and tokens to be answered with afterwards; the first of each is the one at first. */
  budgets: number[]; answers: number[];
  /** The size and the tokens chosen at first. */
  size: number; read: number;
}
export const isScaling = (x: { type?: string }): x is ScalingExplorer => x.type === 'scaling';

/** Two losses closer than this look the same on the page: the bottom of the curve is flat, and no question asks which of them is best. */
export const FLAT = 0.001;
export interface Bought { all: Choice[]; /** −1: the budget reaches for none. */ at: number; /** The best of the others, when there is one. */ second: number; /** Which is hardly worse. */ flat: boolean }
export function bought(law: Law, sizes: readonly number[], budget: number, answers: number): Bought {
  const all = choices(law, sizes, budget, answers), at = best(all), second = best(all.map((c, i) => i === at ? { params: c.params } : c));
  return { all, at, second, flat: second >= 0 && all[second].loss! - all[at].loss! < FLAT };
}
export type Along = 'size' | 'data';
/** The loss along one of the two, the other held; `alone`: only the part that changes, which is a straight line on two logarithmic axes. */
export const curve = (x: Pick<ScalingExplorer, 'law' | 'sizes' | 'tokens'>, along: Along, held: number, alone: boolean) => (along === 'size' ? x.sizes : x.tokens).map(v => {
  const [params, tokens] = along === 'size' ? [v, held] : [held, v]; return { at: v, value: alone ? parts(x.law, params, tokens)[along] : loss(x.law, params, tokens) };
});
/** What ten times as much leaves of its part. */
export const tenfold = (law: Law, along: Along) => exp(-(along === 'size' ? law.p : law.q) * log(10));
/** 30000000000 as [3, 10], for 3 × 10¹⁰; to so many digits. */
export function mantissa(v: number, digits = 3): [number, number] {
  let k = Math.floor(log10(v) + 1e-12), m = v; for (let n = Math.abs(k); n > 0; n--) m = k > 0 ? m / 10 : m * 10;
  m = Number(m.toFixed(digits - 1)); if (m >= 10) { m = m / 10; k++; } return [m, k];
}

// ---- queries ------------------------------------------------------------------------------------------------------
/** Large answers are asked for in a unit, such as 10²¹ operations: the value is so many of them. */
export type BudgetQuery =
  | { of: 'scaling'; law: Law; params: number; tokens: number; what: 'loss' | Along; dataset?: undefined }
  | { of: 'flops'; params: number; tokens: number; use: 'train' | 'answer'; unit: number; dataset?: undefined }
  /** The best size of the list, or the tokens and the loss of one of them. */
  | { of: 'budget'; law: Law; sizes: number[]; budget: number; answers: number; what: 'best'; unit: number; dataset?: undefined }
  | { of: 'budget'; law: Law; sizes: number[]; budget: number; answers: number; what: 'tokens' | 'loss'; params: number; unit?: number; dataset?: undefined };
const KINDS = ['scaling', 'flops', 'budget'];
export const isBudgetQuery = (q: { of: string }): q is BudgetQuery => KINDS.includes(q.of);
/** A query's value; throws when the budget does not reach, and when the best is hardly better than the next. */
export function budgetQueryValue(q: BudgetQuery): MlValue {
  const number = (value: number, unit = 1): MlValue => { if (!Number.isFinite(value) || !(unit > 0)) throw new Error('it gives no number'); return { type: 'number', value: value / unit }; };
  if (q.of === 'scaling') return number(q.what === 'loss' ? loss(q.law, q.params, q.tokens) : parts(q.law, q.params, q.tokens)[q.what]);
  if (q.of === 'flops') { if (!(q.params > 0 && q.tokens > 0)) throw new Error('needs parameters and tokens'); return number(q.use === 'train' ? trainFlops(q.params, q.tokens) : answerFlops(q.params, q.tokens), q.unit); }
  const problems = budgetProblems(q.law, q.sizes, q.budget, q.answers); if (problems.length) throw new Error(problems.join('; '));
  const { all, at, flat } = bought(q.law, q.sizes, q.budget, q.answers);
  if (q.what === 'best') { if (at < 0) throw new Error('the budget reaches for no size'); if (flat) throw new Error('the next size is as good to the eye: ask something else'); return number(all[at].params, q.unit); }
  const c = all.find(c => c.params === q.params); if (c?.tokens === undefined) throw new Error('the budget does not reach for this size');
  return number(q.what === 'tokens' ? c.tokens : c.loss!, q.unit);
}

// ---- validation ---------------------------------------------------------------------------------------------------
export function scalingProblems(x: ScalingExplorer): string[] {
  const up = (values: number[], least: number, what: string) => values.length >= least && values.length <= MAX_SIZES && values.every((v, i) => Number.isFinite(v) && v > 0 && (!i || v > values[i - 1])) ? [] : [`needs ${least} to ${MAX_SIZES} ${what} that go up`];
  const distinct = (values: number[], ok: (v: number) => boolean, what: string) => values.length && new Set(values).size === values.length && values.every(v => Number.isFinite(v) && ok(v)) ? [] : [`needs distinct ${what}`];
  const problems = [...!x.title.trim() || !x.description.trim() ? ['needs a title and a description'] : [], ...!x.views.length || new Set(x.views).size !== x.views.length || x.views.some(v => !SCALING_VIEWS.includes(v)) ? ['needs views of its own'] : [],
    ...lawProblems(x.law), ...up(x.sizes, 3, 'sizes'), ...up(x.tokens, 3, 'numbers of tokens'), ...distinct(x.budgets, v => v > 0, 'budgets'), ...distinct(x.answers, v => v >= 0, 'numbers of answers'),
    ...x.sizes.includes(x.size) && x.tokens.includes(x.read) ? [] : ['the size and the tokens at first are of the lists']];
  return problems.length ? problems : x.budgets.flatMap(b => x.answers.flatMap(a => budgetProblems(x.law, x.sizes, b, a).map(p => `budget ${b}, answers ${a}: ${p}`)));
}
