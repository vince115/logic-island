import { log10 } from './strict';

/*
 * ME0: the axes of the data explorer's charts, with no code of their own in the page. Pure arithmetic (strict.ts's rule),
 * so the server's SVG and the browser's are the same.
 */
export interface Axis { lo: number; hi: number; ticks: { value: number; label: string }[] }

/** An axis that covers lo…hi, with about `target` round-numbered ticks. */
export function axisFor(lo: number, hi: number, target = 4): Axis {
  if (!(hi > lo)) { const pad = lo ? Math.abs(lo) / 2 : 1; return axisFor(lo - pad, lo + pad, target); }
  const raw = (hi - lo) / target;
  let size = 1, places = 0;
  while (size * 10 <= raw) size *= 10;
  while (size > raw) { size /= 10; places++; }
  const step = raw / size <= 1 ? size : raw / size <= 2 ? 2 * size : raw / size <= 5 ? 5 * size : 10 * size;
  const digits = step >= 1 ? 0 : raw / size > 5 ? places - 1 : places;
  const first = Math.floor(lo / step), last = Math.ceil(hi / step);
  const ticks = Array.from({ length: last - first + 1 }, (_, i) => ({ value: (first + i) * step, label: ((first + i) * step).toFixed(digits).replace(/^-(0\.?0*)$/, '$1') }));
  return { lo: first * step, hi: last * step, ticks };
}
/** A whole number written small and high, as a power. */
export const superscript = (n: number) => String(n).replace(/[-\d]/g, c => c === '-' ? '⁻' : '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(c)]);
/** An axis in powers of ten for positive values; its lo, hi and tick values are the exponents (place log10 of a value on it). */
export function logAxisFor(lo: number, hi: number): Axis {
  const from = Math.floor(log10(lo) + 1e-9), to = Math.max(from + 1, Math.ceil(log10(hi) - 1e-9)), step = Math.ceil((to - from) / 6);
  const label = (k: number) => k > 4 || k < -3 ? `10${superscript(k)}` : k >= 0 ? `1${'0'.repeat(k)}` : `0.${'0'.repeat(-k - 1)}1`;
  const ticks: Axis['ticks'] = [];
  for (let k = from; k <= to; k += step) ticks.push({ value: k, label: label(k) });
  return { lo: from, hi: to, ticks };
}
/** Where a value falls between the pixels `from` and `to`; rounded, so the markup stays short. */
export const place = (axis: Axis, value: number, from: number, to: number) => Math.round((from + (value - axis.lo) / (axis.hi - axis.lo) * (to - from)) * 100) / 100;

/** A statistic as the page shows it: two places more than the column (at most four), without trailing zeros. */
export function shownNumber(x: number, decimals = 0): string {
  if (!Number.isFinite(x)) return '—';
  const text = x.toFixed(Math.min(4, decimals + 2));
  return text.replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '').replace(/^-0$/, '0');
}
/** An error or a coefficient, which a bad fit can make huge: shownNumber, no decimals from 100000, or three digits and a power of ten from 10¹⁰. */
export const shownLarge = (x: number, decimals = 0) => Math.abs(x) >= 1e10 ? x.toExponential(2).replace(/e\+?(-?\d+)$/, (_, k) => ` × 10${superscript(Number(k))}`) : Math.abs(x) >= 1e5 ? x.toFixed(0) : shownNumber(x, decimals);
/** A probability: four decimals, or three digits and a power of ten below 0.01. */
export const shownSmall = (x: number) => x > 0 && x < 0.01 ? x.toExponential(2).replace(/e([-+]\d+)$/, (_, k) => ` × 10${superscript(Number(k))}`) : shownNumber(x, 2);
