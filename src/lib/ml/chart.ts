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
/** Where a value falls between the pixels `from` and `to`; rounded, so the markup stays short. */
export const place = (axis: Axis, value: number, from: number, to: number) => Math.round((from + (value - axis.lo) / (axis.hi - axis.lo) * (to - from)) * 100) / 100;

/** A statistic as the page shows it: two places more than the column (at most four), without trailing zeros. */
export function shownNumber(x: number, decimals = 0): string {
  if (!Number.isFinite(x)) return '—';
  const text = x.toFixed(Math.min(4, decimals + 2));
  return text.replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '').replace(/^-0$/, '0');
}
