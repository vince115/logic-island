import { log } from '@/lib/ml/strict';
import { evaluateAlert, type AlertCondition, type AlertResult, type AlertRule, conditionIssues, SEVERITIES } from './alerts';
import { roundHalfUp } from './history';
import { incidentProblems, type Incident } from './incident';
import type { MetricSeries } from './series';

/*
 * OPS-ENGINES devops-explorer stage D9 (docs/curriculum/OPS5_ENGINES.md §7): how far what a model receives has moved from
 * what it was built on, window by window (days or weeks), beside how often its answers were right. Authored data (示意資料):
 * - A feature is a set of bins with a count for each: numbers cut into ranges (`ordered`), or categories such as the topics
 *   of the questions. The reference is what is compared with; every window has counts of its own.
 * - PSI = Σ (current − reference) × ln(current ÷ reference) over the bins' shares. An empty bin's share counts as 0.0001;
 *   the other shares stay as they are (they are not scaled again, so the sum is then a little over 1).
 * - An ordered feature also has the largest gap between the two cumulative shares: the Kolmogorov–Smirnov statistic of the
 *   binned data. No p-value is given.
 * - Distances are compared, asked and shown in thousandths, rounded half up to a whole number. ln comes from strict.ts,
 *   which gives the same bits in every browser; a distance closer than 10⁻⁶ to the edge of a rounding is refused as well.
 * - Right answers come late: those of window w are known from window w + delay on.
 * The alert rules are D3's (alerts.ts) on the distances, with a window in the place of a minute.
 */
export const FLOOR = 0.0001;
export const MAX_WINDOWS = 60;
export const MAX_FEATURES = 6;
export const MAX_BINS = 12;
export const MAX_COUNT = 1_000_000;
const EDGE = 1e-6;

export interface DriftFeature {
  id: string; label: string;
  /** Whether the bins have an order (ranges of a number). */
  ordered: boolean;
  /** What comes out of the model (the kinds of its answers), not what goes in. */
  output?: true;
  bins: string[];
  /** A count for each bin, and the same for every window. */
  reference: number[]; windows: number[][];
}
export interface DriftScenario {
  /** What a window is: 天 or 週. */
  windowLabel: string;
  features: DriftFeature[];
  /** Answers checked in each window: how many, how many were right, and after how many windows that is known. */
  labels?: { delay: number; correct: number[]; total: number[] };
  /** When something was really wrong, [start, end) in windows. */
  incidents?: Incident[];
  /** Rules on a feature's distance (its id is the series), in thousandths. */
  rules?: AlertRule[];
}

const shares = (counts: readonly number[]) => { const total = counts.reduce((a, b) => a + b, 0); return counts.map(c => c / total); };
/** Each bin's two shares as they are counted, and what it adds to the distance. */
export function psiParts(reference: readonly number[], current: readonly number[]): { reference: number; current: number; part: number }[] {
  const a = shares(reference), b = shares(current);
  return a.map((x, i) => { const r = Math.max(x, FLOOR), c = Math.max(b[i], FLOOR); return { reference: r, current: c, part: r === c ? 0 : (c - r) * log(c / r) }; });
}
export const psi = (reference: readonly number[], current: readonly number[]) => psiParts(reference, current).reduce((a, p) => a + p.part, 0);
export const psiThousandths = (reference: readonly number[], current: readonly number[]) => Math.round(psi(reference, current) * 1000);
/** The largest gap between the cumulative shares (for an ordered feature). */
export function cdfGap(reference: readonly number[], current: readonly number[]): number {
  const total = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0), m = total(reference), n = total(current);
  let a = 0, b = 0, most = 0;
  // Over a common denominator the differences are whole numbers, so equal shares are no gap at all.
  reference.forEach((x, i) => { a += x; b += current[i]; most = Math.max(most, Math.abs(a * n - b * m)); });
  return most / (m * n);
}

/** A feature's distances as a series of the dashboard's kind, one value for each window. */
export const driftSeries = (f: DriftFeature): MetricSeries => ({ id: f.id, label: `${f.label}的 PSI × 1000`, unit: '‰', signal: 'saturation', values: f.windows.map(w => psiThousandths(f.reference, w)) });
export function driftAlert(s: DriftScenario, feature: string, rule: AlertCondition): AlertResult {
  const f = s.features.find(x => x.id === feature);
  if (!f) throw new Error(`no feature ${feature}`);
  return evaluateAlert(rule, driftSeries(f), f.windows.length, s.incidents ?? []);
}
/** The share of right answers (‰) of every window whose answers are known at the end of window `now`. */
export function qualityOf(s: DriftScenario, now: number): { window: number; permille: number }[] {
  const l = s.labels;
  return l ? l.correct.flatMap((c, window) => window + l.delay <= now && l.total[window] ? [{ window, permille: roundHalfUp(c * 1000, l.total[window]) }] : []) : [];
}

const whole = (x: unknown, min: number, max: number) => Number.isInteger(x) && (x as number) >= min && (x as number) <= max;
const countsOf = (xs: readonly number[], bins: number) => xs.length === bins && xs.every(x => whole(x, 0, MAX_COUNT)) && xs.some(x => x > 0);

/** Everything that makes a scenario unusable. */
export function driftProblems(s: DriftScenario): string[] {
  const problems: string[] = [];
  if (!s.windowLabel?.trim()) problems.push('needs a word for its window');
  if (!s.features.length || s.features.length > MAX_FEATURES) return [...problems, `needs 1…${MAX_FEATURES} features`];
  const ids = new Set<string>(), windows = s.features[0].windows.length;
  if (!whole(windows, 1, MAX_WINDOWS)) problems.push(`needs 1…${MAX_WINDOWS} windows`);
  for (const f of s.features) {
    const at = `feature ${f.id}`, before = problems.length;
    if (!f.id?.trim() || !f.label?.trim()) problems.push('a feature needs an id and a label');
    if (ids.has(f.id)) problems.push(`duplicate id ${f.id}`);
    ids.add(f.id);
    if (f.bins.length < 2 || f.bins.length > MAX_BINS || new Set(f.bins).size !== f.bins.length || f.bins.some(b => !b.trim())) problems.push(`${at}: needs 2…${MAX_BINS} bins with different names`);
    if (!countsOf(f.reference, f.bins.length)) problems.push(`${at}: the reference has a whole number for each bin, not all 0`);
    f.windows.forEach((w, i) => { if (!countsOf(w, f.bins.length)) problems.push(`${at}, window ${i + 1}: a whole number for each bin, not all 0`); });
    if (f.windows.length !== windows) problems.push(`${at}: every feature has the same number of windows`);
    if (problems.length === before) f.windows.forEach((w, i) => {
      const x = psi(f.reference, w) * 1000;
      if (Math.abs(x - Math.floor(x) - 0.5) < EDGE) problems.push(`${at}, window ${i + 1}: the distance is too near the edge of a rounding`);
    });
  }
  const l = s.labels;
  if (l && (!whole(l.delay, 0, MAX_WINDOWS) || l.correct.length !== windows || l.total.length !== windows || l.total.some((n, i) => !whole(n, 0, MAX_COUNT) || !whole(l.correct[i], 0, n))))
    problems.push('labels: a delay ≥ 0, and for every window how many were checked and, of those, how many were right');
  if (problems.length) return problems;
  if (s.incidents) problems.push(...incidentProblems(s.incidents, windows));
  const series = s.features.map(driftSeries);
  for (const r of s.rules ?? []) {
    if (!r.id?.trim() || !r.label?.trim()) problems.push('a rule needs an id and a label');
    if (ids.has(r.id)) problems.push(`duplicate id ${r.id}`);
    ids.add(r.id);
    if (!(SEVERITIES as readonly string[]).includes(r.severity)) problems.push(`rule ${r.id}: severity is one of ${SEVERITIES.join(', ')}`);
    problems.push(...conditionIssues(r, series, windows).map(i => `rule ${r.id}: ${i.en}`));
  }
  return problems;
}
