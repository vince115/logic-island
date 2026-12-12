import { confusionAt, type Confusion } from './classification';
import type { MlDataset } from './data';
import type { Part } from './prep';
import { errorsOf, predictRow, targetOf, type Fit, type RegressionScore } from './regression';

/*
 * ENG-ML8a (ME6, docs/curriculum/ML8A_METRIC_EXPLORER.md): what a confusion matrix says, the ROC and precision–recall
 * curves and their summaries, and the cost of the mistakes. Everything is counted from (truth, probability) pairs, so the
 * areas are ratios of whole numbers; only the order of the probabilities matters, and `rankDoubt` and `thresholdDoubt` say
 * when rounding decides it. Regression's MAE, RMSE and R² come from regression.ts (errorsOf).
 */
const NEAR = 1e-9;
export interface Scored { y: number; p: number }
/** A ratio whose denominator can be 0 is undefined then (no one was called positive, or no one is). */
const ratio = (a: number, b: number) => b > 0 ? a / b : undefined;

export const RATES = ['accuracy', 'precision', 'recall', 'specificity', 'fpr', 'f1'] as const;
export type Rate = typeof RATES[number];
export function rateOf(c: Confusion, rate: Rate): number | undefined {
  switch (rate) {
    case 'accuracy': return ratio(c.tp + c.tn, c.tp + c.fp + c.fn + c.tn);
    case 'precision': return ratio(c.tp, c.tp + c.fp);
    case 'recall': return ratio(c.tp, c.tp + c.fn);
    case 'specificity': return ratio(c.tn, c.tn + c.fp);
    case 'fpr': return ratio(c.fp, c.tn + c.fp);
    case 'f1': return fBeta(c, 1);
  }
}
/** The harmonic mean of precision and recall, recall counting β times as much: (1 + β²)TP / ((1 + β²)TP + β²FN + FP). */
export function fBeta(c: Confusion, beta: number): number | undefined {
  if (!(beta > 0)) throw new Error('β is more than 0');
  const b = beta * beta;
  return ratio((1 + b) * c.tp, (1 + b) * c.tp + b * c.fn + c.fp);
}
/** What the mistakes cost: so much for a false alarm, so much for a miss. */
export const costOf = (c: Confusion, cost: { fp: number; fn: number }) => c.fp * cost.fp + c.fn * cost.fn;

/** A point of the curves: the counts when everything at or above `threshold` is positive (undefined: nothing is). */
export interface CurvePoint extends Confusion { threshold?: number }
/** Every distinct outcome, from nothing called positive to everything: one point per distinct probability, highest first. */
export function curveOf(list: readonly Scored[]): CurvePoint[] {
  const sorted = [...list].sort((a, b) => b.p - a.p), P = list.filter(x => x.y === 1).length, N = list.length - P;
  const points: CurvePoint[] = [{ tp: 0, fp: 0, fn: P, tn: N }];
  let tp = 0, fp = 0;
  sorted.forEach((x, i) => {
    if (x.y === 1) tp++; else fp++;
    if (i + 1 === sorted.length || sorted[i + 1].p !== x.p) points.push({ threshold: x.p, tp, fp, fn: P - tp, tn: N - fp });
  });
  return points;
}
const both = (list: readonly Scored[]) => list.some(x => x.y === 1) && list.some(x => x.y !== 1);
/** The area under the ROC curve: the share of (positive, negative) pairs where the positive has the higher probability, a tie counting half. */
export function aucOf(list: readonly Scored[]): number | undefined {
  if (!both(list)) return undefined;
  const points = curveOf(list), end = points[points.length - 1];
  let twice = 0;
  for (let i = 1; i < points.length; i++) twice += (points[i].fp - points[i - 1].fp) * (points[i].tp + points[i - 1].tp);
  return twice / (2 * end.tp * end.fp);
}
/** Average precision: the precision at each threshold, weighted by the recall it adds (no line drawn between the points). */
export function averagePrecision(list: readonly Scored[]): number | undefined {
  if (!both(list)) return undefined;
  const points = curveOf(list), P = points[points.length - 1].tp;
  let sum = 0;
  for (let i = 1; i < points.length; i++) sum += (points[i].tp - points[i - 1].tp) * (points[i].tp / (points[i].tp + points[i].fp));
  return sum / P;
}
/** The thresholds with the least cost among `candidates`, in their order. */
export function cheapest(list: readonly Scored[], candidates: readonly number[], cost: { fp: number; fn: number }): { thresholds: number[]; cost: number } {
  if (!candidates.length) throw new Error('no thresholds to choose from');
  const costs = candidates.map(t => costOf(confusionAt(list, t), cost)), least = costs.reduce((a, b) => Math.min(a, b));
  return { thresholds: candidates.filter((_, i) => costs[i] === least), cost: least };
}

/** The thresholds the page offers: 5% to 95%, 5% apart. Written out, so that loading the lesson schema computes nothing (tests/ml-lazy.test.ts). */
export const THRESHOLDS: readonly number[] = [0.05, 0.1, 0.15, 0.2, 0.25, 0.3, 0.35, 0.4, 0.45, 0.5, 0.55, 0.6, 0.65, 0.7, 0.75, 0.8, 0.85, 0.9, 0.95];

// ---- a regression's errors -------------------------------------------------------------------------------------------
export interface Residual { row: number; truth: number; said: number }
/** A part's rows in table order, with what the model said. */
export const residualsOf = (d: MlDataset, fit: Fit, part: Part): Residual[] =>
  [...fit.split[part]].sort((a, b) => a - b).map(row => ({ row, truth: targetOf(d, fit.spec, row), said: predictRow(d, fit, row) }));
/** The row the model misses by most; undefined when rounding decides between two. */
export function worstOf(list: readonly Residual[]): Residual | undefined {
  const off = (x: Residual) => Math.abs(x.truth - x.said), [first, second] = [...list].sort((a, b) => off(b) - off(a));
  return first && (!second || off(first) - off(second) > NEAR * Math.max(1, off(first))) ? first : undefined;
}
/** The same rows with the worst one's truth moved `extra` further from what the model said: one bad row, every metric. */
export function withOutlier(list: readonly Residual[], extra: number): Residual[] {
  const worst = worstOf(list);
  if (!worst) throw new Error('two rows are missed by the same amount, so none is the worst');
  return list.map(x => x === worst ? { ...x, truth: x.truth + (x.truth > x.said ? extra : -extra) } : x);
}
export const scoreOfResiduals = (list: readonly Residual[]): RegressionScore => errorsOf(list.map(x => x.truth), list.map(x => x.said));

// ---- what rounding could change -------------------------------------------------------------------------------------
/** Why the order of the probabilities, and so the curves and their areas, is not settled: two of different classes almost equal. */
export function rankDoubt(list: readonly Scored[]): string | undefined {
  const sorted = [...list].sort((a, b) => a.p - b.p);
  for (let i = 0; i < sorted.length; i++) for (let j = i + 1; j < sorted.length && sorted[j].p - sorted[i].p < NEAR; j++)
    if (sorted[j].y !== sorted[i].y && sorted[j].p !== sorted[i].p) return 'a positive and a negative have almost the same probability: rounding decides which is higher';
  return undefined;
}
/** Why the counts at this threshold are not settled: a probability almost on it. */
export const thresholdDoubt = (list: readonly Scored[], threshold: number): string | undefined =>
  list.some(x => Math.abs(x.p - threshold) < NEAR) ? `a probability is almost exactly ${threshold}: rounding decides which side it is on` : undefined;
