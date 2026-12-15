/*
 * ME0 (ENG-ML1a): arithmetic that gives the same bits in every JavaScript engine. The standard leaves Math.exp, Math.log,
 * Math.pow, `**` and the trigonometric functions to the implementation, and Node, Chromium, Firefox and WebKit do differ,
 * so a number computed on the server and again in the browser could disagree. Everything under src/lib/ml uses + − × ÷ and
 * Math.sqrt (exact by IEEE 754) and, for e^x and ln x, the two functions here. tests/ml-engine.test.ts scans the folder for
 * the forbidden functions and pins bit patterns.
 */
const LN2 = 0.6931471805599453;
// ln 2 in two parts: the first has trailing zero bits, so k × LN2_HI is exact for the k that occur.
const LN2_HI = 0.693147180369123816490;
const LN2_LO = 1.90821492927058770002e-10;

/** 2^k for an integer k, by exact doublings. */
function powerOfTwo(k: number): number {
  let result = 1, base = k < 0 ? 0.5 : 2;
  for (let n = Math.abs(k); n; n >>= 1) { if (n & 1) result *= base; base *= base; }
  return result;
}

/** e^x (about 3 units in the last place): x = k ln 2 + r, then the Taylor series of e^r. */
export function exp(x: number): number {
  if (Number.isNaN(x)) return NaN;
  if (x > 709) return Infinity;
  if (x < -745) return 0;
  const k = Math.round(x / LN2), r = x - k * LN2_HI - k * LN2_LO;
  let term = 1, sum = 1;
  for (let i = 1; i <= 18; i++) { term = term * r / i; sum += term; }
  return k < -1000 ? sum * powerOfTwo(k + 100) * powerOfTwo(-100) : sum * powerOfTwo(k);
}

/** ln x: x = 2^k m with m near 1, then ln m = 2 artanh((m − 1) / (m + 1)). */
export function log(x: number): number {
  if (!(x > 0)) return x === 0 ? -Infinity : NaN;
  if (x === Infinity) return Infinity;
  let k = 0;
  while (x > 1.4142135623730951) { x /= 2; k++; }
  while (x < 0.7071067811865476) { x *= 2; k--; }
  const f = (x - 1) / (x + 1), z = f * f;
  let s = 0;
  for (let i = 27; i >= 1; i -= 2) s = s * z + 1 / i;
  return k * LN2_HI + (2 * f * s + k * LN2_LO);
}

export const HALF_PI = 1.5707963267948966;
/** sin(x) for 0 ≤ x ≤ π/2, by its Taylor series. */
export const sine = (x: number) => { let term = x, sum = x; for (let k = 1; k < 14; k++) { term = -term * x * x / ((2 * k) * (2 * k + 1)); sum += term; } return sum; };

const LN10 = 2.302585092994046;
export const log10 = (x: number) => log(x) / LN10;

/** A draw that is close to standard normal: twelve uniform draws, less six (mean 0, variance 1, within ±6). */
export function gaussian(uniform: () => number): number {
  let sum = -6;
  for (let i = 0; i < 12; i++) sum += uniform();
  return sum;
}

/** A standard normal draw by Marsaglia's polar method: only +, −, ×, ÷, a square root and ln. It takes two uniform draws, or more when they fall outside the circle. */
export function normal(uniform: () => number): number {
  for (;;) {
    const a = 2 * uniform() - 1, b = 2 * uniform() - 1, s = a * a + b * b;
    if (s > 0 && s < 1) return a * Math.sqrt(-2 * log(s) / s);
  }
}

const SCALES = [1, 10, 100, 1000, 10000, 100000, 1000000];
export const MAX_DECIMALS = SCALES.length - 1;
/** x rounded to `decimals` places (0…6), halves towards +∞. */
export const roundTo = (x: number, decimals: number) => Math.round(x * SCALES[decimals]) / SCALES[decimals];
