/*
 * How far a share can be trusted (ENG-LLM-D, LLM20): used by the score explorers (src/lib/llm/scores.ts) and by the runs and benchmarks of AG20 and AG21
 * (src/lib/agent/trials.ts, benchmark.ts). A file of its own, so that a lesson about agents does not download the language explorers' engine (LLM-LAZY).
 */
/** 95% of a normal distribution is within so many standard deviations. */
export const Z95 = 1.959963984540054;
/** Wilson's 95% range of a share, from k right of n. */
export function range95(k: number, n: number): [number, number] {
  if (!(n > 0) || k < 0 || k > n) throw new Error(`${k} of ${n} is not a share`);
  const p = k / n, zz = Z95 * Z95, mid = p + zz / (2 * n), half = Z95 * Math.sqrt(p * (1 - p) / n + zz / (4 * n * n)), down = 1 + zz / n;
  // With none or all right the end is exactly 0 or 1; the subtraction would leave a rounding error there.
  return [k === 0 ? 0 : (mid - half) / down, k === n ? 1 : (mid + half) / down];
}
/** Two models on the same questions: were there no difference, how often the questions that only one of them gets right would split at least this unevenly (the sign test, both sides). */
export function splitChance(a: number, b: number): number {
  const n = a + b, few = Math.min(a, b); let ways = 1, sum = 0;
  for (let i = 0; i <= few; i++) { sum += ways; ways = ways * (n - i) / (i + 1); }
  return Math.min(1, 2 * sum / 2 ** n);
}
/** Below this the split is hard to put down to luck. */
export const LIMIT = 0.05;
