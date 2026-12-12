import { columnIndex, isNumeric, scoreOf, tableById } from './query';
import { add, cmp, parseDecimal, rat, toDecimal, ZERO, type Rat } from './rational';
import { CASE_LIMITS, type CaseAnswer, type CaseExercise, type CaseScenario, type CaseScore } from './types';

/*
 * MIS-4b CA11: an investment portfolio (docs/curriculum/MIS0_CASE_ANALYSIS_CAPABILITY.md §5.5). Each item is a card with
 * one row of the exercise's table: its cost (a numeric column, whole 元 or units) and its value (a score of the row, as
 * a ranking scores one: a column, a product of two or a weighted sum). A portfolio keeps the conditions when it holds
 * every mandatory item, holds b whenever it holds a for each `requires` pair [a, b], never holds both of an `excludes`
 * pair, and costs no more than the budget. The engine lists every portfolio (at most 2¹² = 4,096, CASE_LIMITS) and keeps
 * those with the best total value: each of them passes, so the check never says which one is right (check.ts).
 * Exact: costs and values are brought to one denominator and added as whole numbers, one addition per portfolio.
 */

type Portfolio = CaseExercise & { kind: 'portfolio' };
export interface PortfolioItem { id: string; cost: Rat; value: Rat }
export interface PortfolioAnalysis {
  /** The best total value of a portfolio that keeps every condition; undefined when none does. */
  best?: Rat;
  /** Every portfolio with that value, each as its items in the exercise's order, in a fixed order. */
  optimal: string[][];
  /** How many portfolios keep every condition. */
  feasible: number;
}

/** The items with their cost and value, read from the exercise's table; throws when an item has not exactly one row. */
export function portfolioItems(e: Portfolio, s: CaseScenario): PortfolioItem[] {
  const t = tableById(s, e.table), m = columnIndex(t, e.match), c = columnIndex(t, e.cost);
  if (!isNumeric(t, e.cost)) throw new Error(`column ${e.cost} of table ${t.id} is not numeric`);
  return e.items.map(id => {
    const rows = t.rows.filter(r => r[m] === id);
    if (rows.length !== 1) throw new Error(`item ${id} needs exactly one row of ${t.id} whose ${e.match} is ${id}`);
    const cost = parseDecimal(rows[0][c]);
    if (!cost) throw new Error(`table ${t.id}: the cost of ${id} (${rows[0][c]}) is not a number`);
    return { id, cost, value: scoreOf(t, rows[0], e.value) };
  });
}
export const portfolioBudget = (e: Portfolio) => {
  const b = parseDecimal(e.budget ?? '');
  if (!b) throw new Error(`the budget ${e.budget} is not a number`);
  return b;
};
/** The items a learner chose to invest in. */
export const chosenItems = (e: Portfolio, answer: CaseAnswer) => e.items.filter(i => answer[i] === 'yes');

const gcd = (a: bigint, b: bigint): bigint => { while (b) [a, b] = [b, a % b]; return a; };
/** The numerators of `xs` over their least common denominator. */
function scaled(xs: Rat[]): bigint[] {
  const d = xs.reduce((l, x) => l / gcd(l, x.d) * x.d, 1n);
  return xs.map(x => x.n * (d / x.d));
}

export function analyzePortfolio(e: Portfolio, s: CaseScenario): PortfolioAnalysis {
  const items = portfolioItems(e, s), n = items.length;
  if (n > CASE_LIMITS.portfolioItems) throw new Error(`a portfolio has at most ${CASE_LIMITS.portfolioItems} items`);
  const bit = (id: string) => { const i = e.items.indexOf(id); if (i < 0) throw new Error(`${id} is not an item`); return 1 << i; };
  const mandatory = (e.mandatory ?? []).reduce((m, id) => m | bit(id), 0);
  const requires = (e.requires ?? []).map(([a, b]) => [bit(a), bit(b)] as const), excludes = (e.excludes ?? []).map(([a, b]) => bit(a) | bit(b));
  // Costs and the budget over one denominator, values over another: every total is one whole-number addition.
  const costs = scaled([...items.map(x => x.cost), portfolioBudget(e)]), budget = costs.pop()!, values = scaled(items.map(x => x.value));
  const valueOf = (v: bigint) => rat(v, items.reduce((l, x) => l / gcd(l, x.value.d) * x.value.d, 1n));
  const cost = new Array<bigint>(1 << n), value = new Array<bigint>(1 << n);
  cost[0] = 0n; value[0] = 0n;
  let best: bigint | undefined, optimal: number[] = [], feasible = 0;
  for (let mask = 0; mask < 1 << n; mask++) {
    if (mask) {
      const low = 31 - Math.clz32(mask & -mask), rest = mask & (mask - 1);
      cost[mask] = cost[rest] + costs[low];
      value[mask] = value[rest] + values[low];
    }
    if ((mask & mandatory) !== mandatory || cost[mask] > budget) continue;
    if (requires.some(([a, b]) => (mask & a) && !(mask & b)) || excludes.some(x => (mask & x) === x)) continue;
    feasible++;
    if (best === undefined || value[mask] > best) { best = value[mask]; optimal = [mask]; }
    else if (value[mask] === best) optimal.push(mask);
  }
  return { best: best === undefined ? undefined : valueOf(best), optimal: optimal.map(m => e.items.filter((_, i) => m & (1 << i))), feasible };
}

/** A total as the board and the messages write it: at most four decimals, no trailing zeros. */
export const totalText = (r: Rat) => toDecimal(r, CASE_LIMITS.maxDecimals).replace(/\.?0+$/, '') || '0';
/** A number with thousands separators and a real minus sign: "-1234567.5" → "−1,234,567.5". */
export const groupedText = (text: string) => {
  const [whole, frac] = text.split('.');
  return `${whole.replace(/^-/, '−').replace(/\B(?=(\d{3})+(?!\d))/g, ',')}${frac ? `.${frac}` : ''}`;
};

/** A score in words, as the board names a portfolio's value: 「價值」, 「a」×「b」 or 2 ×「a」＋ 3 ×「b」. */
export const scoreText = (by: CaseScore) => 'column' in by ? `「${by.column}」` : 'product' in by ? `「${by.product[0]}」×「${by.product[1]}」`
  : Object.entries(by.weights).map(([c, w]) => `${w} ×「${c}」`).join(' ＋ ');

/** The chosen items' totals and the budget, as shown beside the exercise (plain numbers; the board groups them). */
export function portfolioTotals(e: Portfolio, s: CaseScenario, answer: CaseAnswer) {
  const chosen = new Set(chosenItems(e, answer)), items = portfolioItems(e, s).filter(x => chosen.has(x.id)), budget = portfolioBudget(e);
  const cost = items.reduce((t, x) => add(t, x.cost), ZERO), value = items.reduce((t, x) => add(t, x.value), ZERO);
  return { cost: totalText(cost), value: totalText(value), budget: totalText(budget), over: cmp(cost, budget) > 0 };
}
