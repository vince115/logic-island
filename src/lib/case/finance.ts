import { add, cmp, div, mul, rat, sub, sum, ZERO, type Rat } from './rational';
import { CASE_LIMITS, type CaseFinance, type CaseScenario } from './types';

/*
 * SA-0a CA3: the fixed arithmetic of a feasibility study (docs/curriculum/SA0_MODEL_DIAGRAM_CAPABILITY.md §6.4). Year 0
 * is the initial investment; amounts are whole 元. Net flow Nₜ = benefit − cost; cumulative Cₜ = N₀ + … + Nₜ.
 * - Payback: the first year t with Cₜ ≥ 0; 0 when t = 0, otherwise (t − 1) + (−Cₜ₋₁) ÷ Nₜ (one decimal when shown);
 *   no such year within the data: 期間內無法回收. A later negative cumulative does not undo it (the first crossing counts).
 * - ROI = (Σ benefit − Σ cost) ÷ Σ cost × 100% (one decimal when shown); undefined when Σ cost is 0.
 * - NPV = Σ Nₜ × 10000ᵗ ÷ (10000 + r)ᵗ, r in basis points (500 = 5%), added as exact fractions and rounded to whole 元
 *   only when shown; the discounted flow of one year is shown rounded the same way (rounded flows may not add up to it).
 * All exact (rational.ts); rounding is rational.ts's roundScaled, the one rule of the capability.
 */

export interface FinanceAnalysis {
  net: Rat[]; cumulative: Rat[]; discounted: Rat[];
  totalCost: Rat; totalBenefit: Rat;
  /** Years to pay back, exact; undefined when the data never pays back. */
  payback?: Rat;
  /** Return on investment in percent, exact; undefined when nothing is spent. */
  roi?: Rat;
  npv: Rat;
}

export function analyzeFinance(f: CaseFinance): FinanceAnalysis {
  const net = f.years.map(y => rat(y.benefit - y.cost));
  const cumulative: Rat[] = [];
  net.forEach((n, t) => cumulative.push(t ? add(cumulative[t - 1], n) : n));
  const base = 10000n, rate = base + BigInt(f.rateBasisPoints);
  const discounted = net.map((n, t) => mul(n, rat(base ** BigInt(t), rate ** BigInt(t))));
  const totalCost = rat(f.years.reduce((s, y) => s + y.cost, 0)), totalBenefit = rat(f.years.reduce((s, y) => s + y.benefit, 0));
  const t = cumulative.findIndex(c => cmp(c, ZERO) >= 0);
  const payback = t < 0 ? undefined : t === 0 ? ZERO : add(rat(t - 1), div(sub(ZERO, cumulative[t - 1]), net[t]));
  const roi = cmp(totalCost, ZERO) === 0 ? undefined : mul(div(sub(totalBenefit, totalCost), totalCost), rat(100));
  return { net, cumulative, discounted, totalCost, totalBenefit, payback, roi, npv: sum(discounted) };
}

/**
 * MIS-4b CA11: the cash flow a query reads: the scenario's one `finance`, or the one of its `cashFlows` that `flow` names
 * (a scenario with several must be asked about one of them).
 */
export function financeOf(s: CaseScenario, flow?: string): CaseFinance {
  if (s.cashFlows?.length) {
    if (flow === undefined) throw new Error(`scenario ${s.id} has several cash flows; a finance query must name one of its cash flows (flow)`);
    const f = s.cashFlows.find(x => x.id === flow);
    if (!f) throw new Error(`scenario ${s.id} has no cash flow ${flow}`);
    return f;
  }
  if (flow !== undefined) throw new Error(`scenario ${s.id} has no cash flow ${flow} (it has no cashFlows)`);
  if (!s.finance) throw new Error(`scenario ${s.id} has no cash flows`);
  return s.finance;
}

/** The shape checks of cash flows (whole 元, the §6.2 limits). */
export function financeProblems(f: CaseFinance): string[] {
  const problems: string[] = [];
  if (!Number.isInteger(f.rateBasisPoints) || f.rateBasisPoints < 0 || f.rateBasisPoints > CASE_LIMITS.maxRateBasisPoints)
    problems.push(`finance: the rate is whole basis points 0–${CASE_LIMITS.maxRateBasisPoints}`);
  if (f.years.length < 2 || f.years.length > CASE_LIMITS.financeYears + 1) problems.push(`finance: year 0 and 1–${CASE_LIMITS.financeYears} more years`);
  for (const [t, y] of f.years.entries())
    for (const [k, v] of [['cost', y.cost], ['benefit', y.benefit]] as const)
      if (!Number.isSafeInteger(v) || v < 0 || v > CASE_LIMITS.maxAmount) problems.push(`finance: year ${t} ${k} is whole 元 from 0 to ${CASE_LIMITS.maxAmount}`);
  return problems;
}

/** The rate as written for a learner: 500 → 5%, 750 → 7.5%. */
export const rateText = (basisPoints: number) => `${(basisPoints / 100).toString()}%`;
