import { exp, log } from './strict';

/*
 * ENG-LLM-A (docs/curriculum/LLM0_LANGUAGE_MODEL_CAPABILITY.md §15.4 A): how a loss falls with the size of a model and the
 * tokens it reads, and what a budget buys. The five numbers of the law are the lesson's own, not any real model's, and
 * every chart drawn from them says so. The compute is the usual estimate: 6 operations for each parameter and token of
 * training, 2 for each parameter and token of an answer.
 */
export interface Law { /** What no size gets below. */ floor: number; /** a ÷ parameters^p */ a: number; p: number; /** b ÷ tokens^q */ b: number; q: number }
export const TRAIN_FLOPS = 6, ANSWER_FLOPS = 2;
const above = (v: number) => Number.isFinite(v) && v > 0;
const power = (x: number, y: number) => exp(y * log(x));

export const lawProblems = ({ floor, a, p, b, q }: Law): string[] => [...Number.isFinite(floor) && floor >= 0 ? [] : ['the floor is 0 or more'], ...above(a) && above(b) ? [] : ['a and b are above 0'],
  ...[p, q].every(v => v > 0 && v <= 1) ? [] : ['p and q are above 0 and at most 1']];

/** What the law adds to its floor for a model of so many parameters, and for so many tokens read. */
export function parts(law: Law, params: number, tokens: number): { size: number; data: number } {
  const problems = [...lawProblems(law), ...above(params) && above(tokens) ? [] : ['needs parameters and tokens']]; if (problems.length) throw new Error(problems.join('; '));
  return { size: law.a / power(params, law.p), data: law.b / power(tokens, law.q) };
}
export const loss = (law: Law, params: number, tokens: number) => { const { size, data } = parts(law, params, tokens); return law.floor + size + data; };
export const trainFlops = (params: number, tokens: number) => TRAIN_FLOPS * params * tokens;
export const answerFlops = (params: number, tokens: number) => ANSWER_FLOPS * params * tokens;

/** The tokens a model of this size can read once its answers are paid for; undefined when the answers alone take the whole budget. */
export function tokensFor(budget: number, params: number, answers = 0): number | undefined {
  if (!above(budget) || !above(params) || !(answers >= 0 && Number.isFinite(answers))) throw new Error('needs a budget and a size above 0, and answers of 0 or more');
  const left = budget - answerFlops(params, answers);
  return left > 0 ? left / (TRAIN_FLOPS * params) : undefined;
}
export interface Choice { params: number; /** Undefined: the budget does not reach. */ tokens?: number; loss?: number }
/** What each size makes of the same budget. */
export const choices = (law: Law, sizes: readonly number[], budget: number, answers = 0): Choice[] => sizes.map(params => {
  const tokens = tokensFor(budget, params, answers);
  return tokens === undefined ? { params } : { params, tokens, loss: loss(law, params, tokens) };
});
/** The place of the smallest loss, the smaller size on a tie; −1 when the budget reaches for none. */
export const best = (all: readonly Choice[]) => all.reduce((at, c, i) => c.loss !== undefined && (at < 0 || c.loss < all[at].loss!) ? i : at, -1);

export const MAX_SIZES = 80;
/** The best and the next must be so far apart, as a share of what is above the floor. */
export const CLEAR = 1e-6;
/** What is wrong with a budget a lesson offers: its best size at the end of the list, where a better one may lie beyond, or as good as a tie. */
export function budgetProblems(law: Law, sizes: readonly number[], budget: number, answers = 0): string[] {
  const problems = [...lawProblems(law), ...sizes.length >= 3 && sizes.length <= MAX_SIZES ? [] : [`needs 3 to ${MAX_SIZES} sizes`], ...sizes.every((v, i) => above(v) && (!i || v > sizes[i - 1])) ? [] : ['the sizes go up from above 0'],
    ...above(budget) ? [] : ['the budget is above 0'], ...answers >= 0 && Number.isFinite(answers) ? [] : ['the answers are 0 or more']];
  if (problems.length) return problems;
  const all = choices(law, sizes, budget, answers), at = best(all);
  if (at < 0) return []; // none can be afforded, which the page says
  if (at === 0 || at === all.length - 1) return ['the best size is at the end of the list'];
  const next = all.reduce((low, c, i) => i === at || c.loss === undefined ? low : Math.min(low, c.loss), Infinity);
  return next - all[at].loss! > CLEAR * (all[at].loss! - law.floor) ? [] : ['two sizes are as good as each other'];
}
