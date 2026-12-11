import { add, cmp, decimalsOf, div, mul, parseDecimal, rat, sub, toDecimal, ZERO, type Rat } from './rational';
import type { CaseChart, CaseTable } from './types';

/*
 * MIS-2 CA8: the geometry of a scenario's bar and line charts (docs/curriculum/MIS0_CASE_ANALYSIS_CAPABILITY.md §5.2),
 * a pure function of the chart and its table (the scenario's table, derived columns computed), so the same input always
 * draws the same SVG. No chart library: case-chart.tsx draws this on the server. The value axis starts at `axisFrom`
 * (0 by default) and is ticked at a readable step (1, 2 or 5 × 10ⁿ, at most five intervals); a bar is drawn from the
 * axis start, so a truncated axis exaggerates differences, which is what the chart query's visual ratio measures
 * (query.ts). Coordinates are worked out exactly and rounded to 0.1 px. The chart's text version is its table, already
 * on the page; chartCaption says what the picture shows in words.
 */

export const CHART_BOX = { left: 64, right: 16, top: 28, plot: 200, bottom: 40, note: 18, bar: 20, gap: 4, pad: 14 } as const;
const STEPS = [1, 2, 5];

/** The smallest step 1, 2 or 5 × 10ⁿ (n from −4) that covers `range` in at most five intervals; 1 for an empty range. */
export function niceStep(range: Rat): Rat {
  if (cmp(range, ZERO) <= 0) return rat(1);
  for (let k = -4; k <= 12; k++) for (const m of STEPS) {
    const step = k < 0 ? rat(m, 10n ** BigInt(-k)) : rat(BigInt(m) * 10n ** BigInt(k));
    if (cmp(mul(step, rat(5)), range) >= 0) return step;
  }
  return rat(10n ** 13n);
}
/** A number with thousands separators and the Unicode minus, as the case tables print amounts. */
export const grouped = (text: string) => text.replace(/^-/, '−').replace(/^(−?)(\d+)/, (_, sign: string, whole: string) => sign + whole.replace(/\B(?=(\d{3})+(?!\d))/g, ','));
const px = (r: Rat) => Number(toDecimal(r, 1));
/** A label's width in px at the chart's 12 px text: CJK characters are square, others about half. */
const labelWidth = (text: string) => [...text].reduce((w, ch) => w + (/[⺀-￯]/.test(ch) ? 12 : 7), 0);

export interface ChartGeometry {
  width: number; height: number;
  /** The plot box: x from left to right, y from top to bottom (the axis start). */
  left: number; right: number; top: number; bottom: number;
  from: string; step: string;
  ticks: { y: number; label: string }[];
  categories: { label: string; x: number; slotX: number; slotWidth: number; highlight: boolean }[];
  bars: { series: number; category: number; x: number; y: number; width: number; height: number; label?: string }[];
  lines: { series: number; d: string; points: { x: number; y: number; label?: string }[] }[];
  /** 「數值軸從 … 開始」 under the labels when the axis does not start at 0. */
  note?: { x: number; y: number; text: string };
}

/** The values of a chart's series, row by row (the validator makes sure they are numbers, not blank). */
export function seriesValues(c: CaseChart, t: CaseTable): Rat[][] {
  return c.series.map(name => {
    const i = t.head.indexOf(name);
    return t.rows.map(r => {
      const v = parseDecimal(r[i] ?? '');
      if (!v) throw new Error(`chart ${c.id}: ${r[i]} in ${name} is not a number`);
      return v;
    });
  });
}

export function chartGeometry(c: CaseChart, t: CaseTable): ChartGeometry {
  const B = CHART_BOX, values = seriesValues(c, t), x = t.head.indexOf(c.x), labels = t.rows.map(r => r[x]);
  const from = parseDecimal(c.axisFrom ?? '0') ?? ZERO, all = values.flat();
  const max = all.reduce((m, v) => cmp(v, m) > 0 ? v : m, from), step = niceStep(sub(max, from));
  // Intervals: the range in steps, rounded up (at least one), so the axis top is at or above the largest value.
  const ratio = div(sub(max, from), step), intervals = Number(ratio.n / ratio.d + (ratio.n % ratio.d ? 1n : 0n)) || 1;
  const top = add(from, mul(step, rat(intervals))), span = sub(top, from);
  const bars = c.kind === 'bar' ? values.length * (B.bar + B.gap) - B.gap : 0;
  const slot = Math.min(160, Math.max(48, bars + 2 * B.pad, ...labels.map(l => labelWidth(l) + 10)));
  const right = B.left + labels.length * slot, bottom = B.top + B.plot;
  const y = (v: Rat) => px(sub(rat(bottom), mul(div(sub(v, from), span), rat(B.plot))));
  const decimals = Math.max(decimalsOf(toDecimal(step, 4).replace(/\.?0+$/, '')), decimalsOf(c.axisFrom ?? '0'));
  const ticks = Array.from({ length: intervals + 1 }, (_, k) => { const v = add(from, mul(step, rat(k))); return { y: y(v), label: grouped(toDecimal(v, decimals)) }; });
  const highlight = new Set(c.highlight ?? []);
  const categories = labels.map((label, i) => ({ label, x: B.left + i * slot + slot / 2, slotX: B.left + i * slot, slotWidth: slot, highlight: highlight.has(label) }));
  const one = values.length === 1, written = (v: Rat) => grouped(toDecimal(v, Math.max(...t.rows.map(r => decimalsOf(r[t.head.indexOf(c.series[0])] ?? '')))));
  const geometry: ChartGeometry = { width: right + B.right, height: bottom + B.bottom + (cmp(from, ZERO) ? B.note : 0), left: B.left, right, top: B.top, bottom,
    from: toDecimal(from, decimalsOf(c.axisFrom ?? '0')), step: toDecimal(step, decimals), ticks, categories, bars: [], lines: [] };
  if (c.kind === 'bar') {
    values.forEach((series, k) => series.forEach((v, i) => {
      const left = B.left + i * slot + (slot - bars) / 2 + k * (B.bar + B.gap), top = y(v);
      geometry.bars.push({ series: k, category: i, x: left, y: top, width: B.bar, height: Number((bottom - top).toFixed(1)), ...one ? { label: written(v) } : {} });
    }));
  } else {
    values.forEach((series, k) => {
      const points = series.map((v, i) => ({ x: categories[i].x, y: y(v), ...one ? { label: written(v) } : {} }));
      geometry.lines.push({ series: k, points, d: points.map((p, i) => `${i ? 'L' : 'M'}${p.x},${p.y}`).join(' ') });
    });
  }
  if (cmp(from, ZERO)) {
    const note = geometry.note = { x: B.left, y: bottom + B.bottom + 12, text: `數值軸從 ${grouped(geometry.from)} 開始，不是從 0 開始` };
    // With one or two categories the note is wider than the plot: the picture widens to hold it (the plot does not).
    geometry.width = Math.max(geometry.width, note.x + labelWidth(note.text) + B.right);
  }
  return geometry;
}

const KIND = { bar: '長條圖', line: '折線圖' } as const;
/** Series are told apart by fill pattern (bars) or line style (lines), never by colour alone. */
export const SERIES_STYLE = { bar: ['實心', '斜線', '圓點', '格紋'], line: ['實線、圓點', '虛線、方塊', '點線、三角形', '長短線、菱形'] } as const;
/** The chart in words: its kind, axes, axis start, series and highlighted categories; the numbers are in its table. */
export function chartCaption(c: CaseChart, t: CaseTable, g: ChartGeometry): string {
  const series = c.series.map((name, k) => `「${name}」（${SERIES_STYLE[c.kind][k]}）`).join('、');
  return `${KIND[c.kind]}。橫軸是「${c.x}」，共 ${t.rows.length} 個；數值軸是${series}，從 ${grouped(g.from)} 開始${cmp(parseDecimal(g.from) ?? ZERO, ZERO) ? '（截斷的軸會放大差距）' : ''}，每格 ${grouped(g.step)}。`
    + `${c.highlight?.length ? `標出（斜線底色與 ★）的項目：${c.highlight.map(h => `「${h}」`).join('、')}。` : ''}數字見「${t.title}」表格。`;
}
/** The chart's accessible name: what it is and where its numbers are. */
export const chartName = (c: CaseChart, t: CaseTable) => `${c.title}：${KIND[c.kind]}，數字見「${t.title}」表格`;
