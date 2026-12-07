import type { AnswerValue } from '@/lib/answers/match';
import { checkContrast, contrastRatio, luminance, parseHex, type Rgb } from '@/lib/contrast';
import { cmp, parseDecimal, type Rat } from './rational';
import type { CaseQuery, CaseTable } from './types';

/*
 * UI-3 CA4 (docs/curriculum/UI0_DESIGN_LAB_CAPABILITY.md §3.6 and "CA4 對比查詢"): the contrast query, on the exercise
 * board too (query.ts calls it, as it does every value query). The formula is src/lib/contrast.ts's alone (WCAG 2.x
 * relative luminance with the 0.04045 sRGB threshold, the contrast ratio, isLargeText, checkContrast): nothing here
 * computes a luminance or a threshold of its own. Only solid #rrggbb pairs are measured; transparency, gradients and
 * images cannot be written in a colour cell, so CA4 claims nothing about them.
 *
 * Rounding: a ratio is asked to two decimals and a luminance to four, and a number blank takes the value rounded down
 * (how the colour lab shows a ratio, formatRatio) or rounded half up (by hand). A value within ROUNDING_SNAP of a
 * rounding boundary, in units of its last decimal, is on it: the floating-point error of the formula there is about
 * 1e-12 (#00ff00's luminance is 0.7152, but times 10,000 it is 7151.999999999999), while over all 16,777,216 colours
 * the nearest luminance that truly is not on a four-decimal boundary is 1.4e-8 from it. Levels compare the exact ratio.
 */

type ContrastQuery = CaseQuery & { query: 'contrast' };
/** A colour cell: # and six hexadecimal digits (either case), nothing else. */
export const COLOR_CELL = /^#[0-9a-fA-F]{6}$/;
/** How a bold column writes yes and no (as the scenarios' yes/no columns do). */
export const BOLD_YES = '是', BOLD_NO = '否';
/** The level below AA. */
export const BELOW_AA = '未達 AA';
export const ROUNDING_SNAP = 1e-9;
export const CONTRAST_MEASURES = ['ratio', 'luminance-text', 'luminance-background', 'level', 'fix'] as const;

function cellOf(t: CaseTable, row: readonly string[], column: string): string {
  const i = t.head.indexOf(column);
  if (i < 0) throw new Error(`table ${t.id} has no column ${column}`);
  return row[i];
}
/** A #rrggbb cell as 0–255 channels; anything else throws. */
export function colorAt(t: CaseTable, row: readonly string[], column: string): Rgb {
  const cell = cellOf(t, row, column);
  if (!COLOR_CELL.test(cell)) throw new Error(`table ${t.id}: "${cell}" in ${column} is not a #rrggbb colour (CA4 measures solid colours only)`);
  return parseHex(cell)!;
}
/** A positive size in px from a numeric column. */
export function sizeAt(t: CaseTable, row: readonly string[], column: string): number {
  const cell = cellOf(t, row, column), px = Number(cell);
  if (!t.numeric?.includes(column) || !parseDecimal(cell) || !(px > 0)) throw new Error(`table ${t.id}: the size column ${column} holds numbers of px above 0 (it is numeric), not "${cell}"`);
  return px;
}
export function boldAt(t: CaseTable, row: readonly string[], column: string): boolean {
  const cell = cellOf(t, row, column);
  if (cell !== BOLD_YES && cell !== BOLD_NO) throw new Error(`table ${t.id}: the bold column ${column} holds ${BOLD_YES} or ${BOLD_NO}, not "${cell}"`);
  return cell === BOLD_YES;
}
/** A row's pair, and its text size when the query names one (not bold when it names no bold column). */
export function pairAt(q: ContrastQuery, t: CaseTable, row: readonly string[]) {
  return { text: colorAt(t, row, q.text), background: colorAt(t, row, q.background),
    px: q.size === undefined ? undefined : sizeAt(t, row, q.size), bold: q.bold !== undefined && boldAt(t, row, q.bold) };
}
/** The WCAG level of a pair for its text size, on the exact ratio (checkContrast: isLargeText and THRESHOLDS). */
export function levelOf(text: Rgb, background: Rgb, px: number, bold: boolean): string {
  const c = checkContrast(text, background, px, bold);
  return c.AAA ? 'AAA' : c.AA ? 'AA' : BELOW_AA;
}

/** x rounded down and half up to `decimals`, a value within ROUNDING_SNAP of a boundary taken as on it (x ≥ 0). */
export function roundBoth(x: number, decimals: number): { down: number; halfUp: number } {
  const scale = 10 ** decimals, s = x * scale, near = Math.round(s);
  if (Math.abs(s - near) < ROUNDING_SNAP) return { down: near / scale, halfUp: near / scale };
  const floor = Math.floor(s), half = Math.abs(s - floor - 0.5) < ROUNDING_SNAP;
  return { down: floor / scale, halfUp: (half ? floor + 1 : Math.round(s)) / scale };
}
const rounded = (x: number, decimals: number, ratio = false): AnswerValue => {
  const roundings = { ...roundBoth(x, decimals), ...ratio ? { ratio } : {} };
  return { type: 'number', value: roundings.down, decimals, unit: '', roundings };
};
const word = (w: string, aliases: string[] = []): AnswerValue => ({ type: 'text', value: w, shown: w, aliases: [w, ...aliases] });

/** The candidate fix: the label of the row that reaches AA with the smallest change; none or a tie at the top throws. */
function fix(q: ContrastQuery & { measure: 'fix' }, t: CaseTable, rows: readonly (readonly string[])[]): AnswerValue {
  if (!q.size) throw new Error(`the fix query on ${t.id} needs the size column (size)`);
  if (!t.numeric?.includes(q.change)) throw new Error(`the fix query on ${t.id}: its change column ${q.change} is not numeric`);
  const passing = rows.filter(r => { const p = pairAt(q, t, r); return checkContrast(p.text, p.background, p.px!, p.bold).AA; }).map(r => {
    const v = parseDecimal(cellOf(t, r, q.change));
    if (!v) throw new Error(`table ${t.id}: a ${q.change} cell is blank or not a number`);
    return { label: cellOf(t, r, q.label), change: v as Rat };
  }).sort((a, b) => cmp(a.change, b.change));
  if (!passing.length) throw new Error(`no row of ${t.id} that the fix query reads reaches AA`);
  if (passing.length > 1 && !cmp(passing[0].change, passing[1].change)) throw new Error(`the fix query on ${t.id} ties: ${passing[0].label} and ${passing[1].label} reach AA with the same change`);
  return word(passing[0].label);
}

/** A contrast measure of the rows the query selects (exactly one, except for fix); throws when the data cannot answer it. */
export function contrastValue(q: ContrastQuery, t: CaseTable, rows: readonly (readonly string[])[]): AnswerValue {
  if (q.text === q.background) throw new Error(`the contrast query on ${t.id} compares ${q.text} with itself`);
  if (q.measure === 'fix') return fix(q, t, rows);
  const p = pairAt(q, t, rows[0]);
  switch (q.measure) {
    case 'ratio': return rounded(contrastRatio(p.text, p.background), 2, true);
    case 'luminance-text': return rounded(luminance(p.text), 4);
    case 'luminance-background': return rounded(luminance(p.background), 4);
    case 'level': {
      if (p.px === undefined) throw new Error(`the level query on ${t.id} needs the size column (size)`);
      const level = levelOf(p.text, p.background, p.px, p.bold);
      return word(level, level === BELOW_AA ? ['未達AA'] : []);
    }
  }
  throw new Error(`unknown contrast measure ${(q as { measure: string }).measure}`);
}
