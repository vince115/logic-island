import { contrastRatio, isLargeText, luminance, luminanceRatio, THRESHOLDS, toHex } from '@/lib/contrast';
import { BOLD_NO, BOLD_YES, COLOR_CELL, CONTRAST_MEASURES, pairAt, roundBoth } from './contrast-query';
import { rowsWhere } from './query';
import { cmp, parseDecimal, ZERO } from './rational';
import type { CaseQuery, CaseScenario, CaseTable } from './types';

/*
 * UI-3 CA4: what caseContentProblems (validate.ts, through validate-stages.ts) checks in colour tables and contrast
 * queries (docs/curriculum/UI0_DESIGN_LAB_CAPABILITY.md, "CA4 對比查詢"). Colours: every cell of a colour column, and of
 * a contrast query's text and background columns, is #rrggbb. CA4 measures solid colours only, so a value with
 * transparency (#rrggbbaa, rgba()), a gradient, an image or a colour name is rejected, never measured. A size column is
 * numeric (px above 0); a bold column holds 是 or 否 (as the scenarios' yes/no columns do). Rounding: no answer depends
 * on it. A ratio the query reads (ratio, level, fix) is more than NEAR_THRESHOLD from 3, 4.5 and 7 (so 4.497, shown
 * 4.50 when rounded half up, is never asked), and the ratio a learner works out from the two luminances rounded to four
 * decimals (down or half up, both of which a luminance blank accepts) rounds to an accepted ratio (ratio) and is on the
 * same side of the thresholds that decide the answer (level, fix). Luminance blanks have no such rule: both roundings
 * of the exact value are accepted.
 */

type ContrastQuery = CaseQuery & { query: 'contrast' };
/** A ratio this close to a threshold has a level that rounding could decide. */
export const NEAR_THRESHOLD = 0.005;
/** WCAG's text thresholds: 3 (large AA), 4.5 (normal AA, large AAA) and 7 (normal AAA). A function: no top-level call. */
const thresholds = () => [THRESHOLDS.large.AA, THRESHOLDS.normal.AA, THRESHOLDS.normal.AAA];

function colorCells(t: CaseTable, column: string, fail: (what: string) => void) {
  const i = t.head.indexOf(column);
  if (i < 0 || t.numeric?.includes(column)) { fail(`table ${t.id}: the colour column ${column} is not a text column of the table`); return; }
  t.rows.forEach((r, n) => {
    if (!COLOR_CELL.test(r[i] ?? '')) fail(`table ${t.id}: "${r[i]}" in ${column} (row ${n + 1}) is not a #rrggbb colour; CA4 measures solid colours only (no transparency, gradient, image or colour name)`);
  });
}
/** A table's colour columns (`colors`): named once each, text columns of #rrggbb cells. */
export function colorColumnProblems(t: CaseTable, fail: (what: string) => void) {
  if (t.colors === undefined) return;
  if (!t.colors.length || new Set(t.colors).size !== t.colors.length) fail(`table ${t.id} names its colour columns (colors), each once`);
  for (const c of new Set(t.colors)) colorCells(t, c, fail);
}

/** The rounding rules on the rows a contrast query reads. */
function roundingProblems(q: ContrastQuery, t: CaseTable, rows: readonly string[][]): string[] {
  const out: string[] = [];
  if (q.measure === 'luminance-text' || q.measure === 'luminance-background') return out;
  for (const r of rows) {
    const p = pairAt(q, t, r), exact = contrastRatio(p.text, p.background);
    const who = q.measure === 'fix' ? `the candidate ${r[t.head.indexOf(q.label)]} (${toHex(p.text)} on ${toHex(p.background)})` : `${toHex(p.text)} on ${toHex(p.background)}`;
    const near = thresholds().find(x => Math.abs(exact - x) <= NEAR_THRESHOLD);
    if (near !== undefined) { out.push(`${who} has the ratio ${exact.toFixed(4)}, within ${NEAR_THRESHOLD} of ${near}:1, so the answer would depend on rounding; choose colours further from it`); continue; }
    const a = roundBoth(luminance(p.text), 4), b = roundBoth(luminance(p.background), 4);
    const hand = [a.down, a.halfUp].flatMap(x => [b.down, b.halfUp].map(y => luminanceRatio(x, y)));
    if (q.measure === 'ratio') {
      const right = roundBoth(exact, 2), accepted = [right.down, right.halfUp];
      const off = hand.flatMap(h => { const x = roundBoth(h, 2); return [x.down, x.halfUp]; }).find(x => !accepted.includes(x));
      if (off !== undefined) out.push(`${who}: the ratio worked out from luminances rounded to four decimals rounds to ${off.toFixed(2)}, which the check does not accept (it accepts ${[...new Set(accepted)].map(x => x.toFixed(2)).join(' and ')}); choose another pair`);
      continue;
    }
    const own = isLargeText(p.px!, p.bold) ? THRESHOLDS.large : THRESHOLDS.normal;
    const crossed = (q.measure === 'level' ? [own.AA, own.AAA] : [own.AA]).find(x => hand.some(h => (h >= x) !== (exact >= x)));
    if (crossed !== undefined) out.push(`${who}: worked out from luminances rounded to four decimals, the ratio is on the other side of ${crossed}:1 than the exact ${exact.toFixed(4)}, so the answer would depend on rounding; choose another pair`);
  }
  return out;
}

/** A contrast query's columns, colours, size and bold columns, the fix's candidates, and the rounding rules. */
export function contrastProblems(q: ContrastQuery, s: CaseScenario): string[] {
  const out: string[] = [], fail = (what: string) => out.push(`the contrast query on ${q.table}: ${what}`);
  const t = s.tables?.find(x => x.id === q.table);
  if (!t) return out; // the query itself reports an unknown table
  if (!(CONTRAST_MEASURES as readonly string[]).includes(q.measure)) { fail(`its measure is ${CONTRAST_MEASURES.join(', ')}, not ${q.measure}`); return out; }
  const fix = q.measure === 'fix', sized = fix || q.measure === 'level';
  const where = (q.where ?? []).flatMap(f => f.other === undefined ? [f.column] : [f.column, f.other]);
  const named = [q.text, q.background, q.size, q.bold, ...fix ? [q.label, q.change] : [], ...where].filter((c): c is string => c !== undefined);
  const missing = [...new Set(named.filter(c => !t.head.includes(c)))];
  if (missing.length) { fail(`table ${t.id} has no column ${missing.join(', ')}`); return out; }
  if (q.text === q.background) fail(`compares ${q.text} with itself`);
  colorCells(t, q.text, fail);
  if (q.background !== q.text) colorCells(t, q.background, fail);
  if (sized && q.size === undefined) fail(`a ${q.measure} query needs the size column (size)`);
  if (!sized && (q.size !== undefined || q.bold !== undefined)) fail('only level and fix read a size or a bold column');
  const column = (name: string) => t.rows.map(r => r[t.head.indexOf(name)]);
  if (q.size !== undefined) {
    const bad = column(q.size).find(c => !parseDecimal(c ?? '') || !(Number(c) > 0));
    if (!t.numeric?.includes(q.size) || bad !== undefined) fail(`the size column ${q.size} is numeric and holds px above 0${bad !== undefined ? `, not "${bad}"` : ''}`);
  }
  if (q.bold !== undefined) {
    const bad = column(q.bold).find(c => c !== BOLD_YES && c !== BOLD_NO);
    if (bad !== undefined) fail(`the bold column ${q.bold} holds ${BOLD_YES} or ${BOLD_NO}, not "${bad}"`);
  }
  let rows: string[][];
  const row = q.measure === 'fix' ? undefined : q.row;
  try { rows = row !== undefined ? t.rows.filter((_, i) => i === row - 1) : rowsWhere(t, q.where); } catch { return out; } // the query reports a bad filter
  if (fix) {
    const labels = rows.map(r => r[t.head.indexOf(q.label)]), changes = rows.map(r => parseDecimal(r[t.head.indexOf(q.change)] ?? ''));
    if (t.numeric?.includes(q.label)) fail(`the label column ${q.label} is a text column`);
    if (!t.numeric?.includes(q.change)) fail(`the change column ${q.change} is numeric`);
    else if (changes.some(v => !v || cmp(v, ZERO) < 0)) fail(`the change column ${q.change} holds a number of 0 or more in every row it compares`);
    if (rows.length < 2) fail(`compares ${rows.length} row${rows.length === 1 ? '' : 's'}; a fix compares at least two candidates`);
    if (labels.some(l => !l?.trim()) || new Set(labels).size !== labels.length) fail(`the candidates' labels (${q.label}) are distinct and not blank`);
  }
  if (out.length || (!fix && rows.length !== 1)) return out; // the query reports a row it cannot select
  return roundingProblems(q, t, rows).map(p => `the contrast query on ${q.table}: ${p}`);
}
