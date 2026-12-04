/*
 * SA-0a: exact rational numbers on BigInt for case-analysis (sums of table columns, ROI, payback, NPV). Nothing is a
 * floating-point number until a value is shown, and the one rounding rule is defined here: roundScaled.
 */

/** n / d with d > 0, in lowest terms. */
export interface Rat { readonly n: bigint; readonly d: bigint }

const abs = (x: bigint) => x < 0n ? -x : x;
function gcd(a: bigint, b: bigint): bigint { a = abs(a); b = abs(b); while (b) [a, b] = [b, a % b]; return a || 1n; }
export function rat(n: bigint | number, d: bigint | number = 1n): Rat {
  let nn = BigInt(n), dd = BigInt(d);
  if (dd === 0n) throw new Error('division by zero');
  if (dd < 0n) { nn = -nn; dd = -dd; }
  const g = gcd(nn, dd);
  return { n: nn / g, d: dd / g };
}
/** Written out, not rat(0): a call at the top of a module would keep it (and all case code) in every page that imports schema.ts. */
export const ZERO: Rat = { n: 0n, d: 1n };
export const add = (a: Rat, b: Rat) => rat(a.n * b.d + b.n * a.d, a.d * b.d);
export const sub = (a: Rat, b: Rat) => rat(a.n * b.d - b.n * a.d, a.d * b.d);
export const mul = (a: Rat, b: Rat) => rat(a.n * b.n, a.d * b.d);
export const div = (a: Rat, b: Rat) => rat(a.n * b.d, a.d * b.n);
/** −1, 0 or 1 as a is less than, equal to or greater than b. */
export const cmp = (a: Rat, b: Rat) => { const x = a.n * b.d - b.n * a.d; return x < 0n ? -1 : x > 0n ? 1 : 0; };
export const sum = (xs: readonly Rat[]) => xs.reduce(add, ZERO);

/** Floor division for a positive divisor (BigInt division truncates toward zero). */
function floorDiv(a: bigint, b: bigint): bigint { const q = a / b; return a % b !== 0n && a < 0n ? q - 1n : q; }

const DECIMAL = /^-?\d+(?:\.\d+)?$/;
/** A table cell or an author's number as written: "1200", "-3.5", "0.25" (no commas, no units). */
export function parseDecimal(text: string): Rat | undefined {
  const t = text.trim();
  if (!DECIMAL.test(t)) return undefined;
  const [whole, frac = ''] = t.replace('-', '').split('.');
  const value = rat(BigInt(whole + frac), 10n ** BigInt(frac.length));
  return t.startsWith('-') ? rat(-value.n, value.d) : value;
}
/** How many decimals a number is written with ("3.50" → 2). */
export const decimalsOf = (text: string) => text.trim().split('.')[1]?.length ?? 0;

/**
 * The rounding rule of case-analysis, defined once (the devops-explorer's roundHalfUp, history.ts): the value times
 * 10^decimals, plus one half, rounded down. A half always goes up, toward +∞: 2.45 → 2.5 and −2.45 → −2.4 at one decimal,
 * 1234.5 → 1235 and −1234.5 → −1234 at none. Returns the rounded value times 10^decimals.
 */
export function roundScaled(r: Rat, decimals: number): bigint {
  const scale = 10n ** BigInt(decimals);
  return floorDiv(2n * r.n * scale + r.d, 2n * r.d);
}
/** The value rounded (roundScaled) and written with exactly `decimals` decimals: "-3.40", "1235". */
export function toDecimal(r: Rat, decimals: number): string {
  const scaled = roundScaled(r, decimals), scale = 10n ** BigInt(decimals), a = abs(scaled);
  const whole = (a / scale).toString(), frac = decimals ? `.${(a % scale).toString().padStart(decimals, '0')}` : '';
  return `${scaled < 0n ? '-' : ''}${whole}${frac}`;
}
/** The rounded value as a JavaScript number (exact for the magnitudes CASE_LIMITS allows). */
export const toNumber = (r: Rat, decimals: number) => Number(toDecimal(r, decimals));
/** Whether a rational is a whole number. */
export const isWhole = (r: Rat) => r.d === 1n;
