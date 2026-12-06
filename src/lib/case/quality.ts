import { normWord } from '@/lib/answers/match';
import { cmp, parseDecimal } from './rational';
import type { CaseScenario, CaseTable, QualityRule } from './types';

/*
 * MIS-2 CA9: data-quality rules as data (docs/curriculum/MIS0_CASE_ANALYSIS_CAPABILITY.md §5.3). A scenario's `rules` is
 * its rule library; each rule checks one column of one of its tables (as written, not a derived column) row by row.
 * A blank cell (only spaces, or nothing) is judged by `required` only: every other rule skips it. The formats are this
 * site's simplified rules, not full standards: email has exactly one @, text on both sides, a dot after the @ and no
 * space; date is YYYY-MM-DD and a day that exists (leap years included); digits is 0–9 only, of a length when one is
 * given. Dates become whole day numbers (no Date, so no time zone). A row violates a set of rules when it breaks at
 * least one; rows are named by the table's `key` column.
 */

const LEAP = (y: number) => y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0);
const MONTH = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
/** A YYYY-MM-DD date that exists, as a whole day number (days from civil, so differences are days); undefined otherwise. */
export function dayNumber(text: string): number | undefined {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  if (!m) return undefined;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  if (mo < 1 || mo > 12 || d < 1 || d > (mo === 2 && LEAP(y) ? 29 : MONTH[mo - 1])) return undefined;
  const yy = mo <= 2 ? y - 1 : y, era = Math.floor(yy / 400), yoe = yy - era * 400, doy = Math.floor((153 * ((mo + 9) % 12) + 2) / 5) + d - 1;
  return era * 146097 + yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy;
}
/** The simplified email rule: exactly one @, text before and after it, a dot after it, no white space. */
export function isEmail(text: string): boolean {
  if (/\s/.test(text)) return false;
  const parts = text.split('@');
  return parts.length === 2 && !!parts[0] && !!parts[1] && parts[1].includes('.');
}
export const isBlank = (cell: string | undefined) => !cell?.trim();

const tableOf = (s: CaseScenario, id: string): CaseTable => {
  const t = s.tables?.find(x => x.id === id);
  if (!t) throw new Error(`no table ${id}`);
  return t;
};
const indexOf = (t: CaseTable, column: string) => {
  const i = t.head.indexOf(column);
  if (i < 0) throw new Error(`table ${t.id} has no column ${column}`);
  return i;
};

/** For each row of the rule's table, whether it breaks the rule. */
export function ruleViolations(rule: QualityRule, s: CaseScenario): boolean[] {
  const t = tableOf(s, rule.table), i = indexOf(t, rule.column), cells = t.rows.map(r => r[i]);
  if (rule.check === 'required') return cells.map(isBlank);
  const judged = (f: (cell: string, row: number) => boolean) => cells.map((c, row) => !isBlank(c) && f(c, row));
  switch (rule.check) {
    case 'unique': {
      const norm = (c: string) => rule.normalize ? normWord(c) : c;
      const seen = new Map<string, number>();
      for (const c of cells) if (!isBlank(c)) seen.set(norm(c), (seen.get(norm(c)) ?? 0) + 1);
      return judged(c => seen.get(norm(c))! > 1);
    }
    case 'one-of': return judged(c => !rule.values.includes(c));
    case 'range': {
      const min = rule.min !== undefined ? parseDecimal(rule.min) : undefined, max = rule.max !== undefined ? parseDecimal(rule.max) : undefined;
      return judged(c => { const v = parseDecimal(c); return !v || (!!min && cmp(v, min) < 0) || (!!max && cmp(v, max) > 0); });
    }
    case 'format': return judged(c => rule.format === 'email' ? !isEmail(c) : rule.format === 'date' ? dayNumber(c) === undefined
      : !/^[0-9]+$/.test(c) || (rule.length !== undefined && c.length !== rule.length));
    case 'in': {
      const ref = tableOf(s, rule.ref.table), j = indexOf(ref, rule.ref.column), values = new Set(ref.rows.map(r => r[j]));
      return judged(c => !values.has(c));
    }
    case 'same-as': {
      if (!t.key) throw new Error(`table ${t.id} needs a key column to compare rows with ${rule.ref.table}`);
      const k = indexOf(t, t.key), ref = tableOf(s, rule.ref.table), rk = indexOf(ref, rule.ref.key), rc = indexOf(ref, rule.ref.column);
      return judged((c, row) => { const other = ref.rows.find(r => r[rk] === t.rows[row][k]); return !!other && other[rc] !== c; });
    }
    case 'not-older': {
      const asOf = dayNumber(rule.asOf);
      if (asOf === undefined) throw new Error(`rule ${rule.id}: ${rule.asOf} is not a date`);
      return judged(c => { const d = dayNumber(c); return d !== undefined && asOf - d > rule.days; });
    }
  }
  throw new Error(`rule ${(rule as { id: string }).id} has an unknown check`);
}

export const qualityRuleById = (s: CaseScenario, id: string): QualityRule => {
  const r = s.rules?.find(x => x.id === id);
  if (!r) throw new Error(`no quality rule ${id}`);
  return r;
};
/** The rows of `table` (indexes) that break at least one of the rules, each of which must check that table. */
export function caughtRows(s: CaseScenario, table: string, ruleIds: readonly string[]): number[] {
  const t = tableOf(s, table), hit = t.rows.map(() => false);
  for (const id of ruleIds) {
    const rule = qualityRuleById(s, id);
    if (rule.table !== table) throw new Error(`rule ${id} checks table ${rule.table}, not ${table}`);
    ruleViolations(rule, s).forEach((v, i) => { if (v) hit[i] = true; });
  }
  return hit.flatMap((v, i) => v ? [i] : []);
}
/** The row names (the `key` column) of a table. */
export function rowKeys(s: CaseScenario, table: string): string[] {
  const t = tableOf(s, table);
  if (!t.key) throw new Error(`table ${t.id} needs a key column to name its rows`);
  const k = indexOf(t, t.key);
  return t.rows.map(r => r[k]);
}

/** A rule's check in words (the rule library on the page). */
export function qualityRuleText(rule: QualityRule, s: CaseScenario): string {
  const col = `「${rule.column}」`, title = (id: string) => `「${s.tables?.find(t => t.id === id)?.title ?? id}」`;
  switch (rule.check) {
    case 'required': return `${col}不可空白`;
    case 'unique': return `${col}不可重複${rule.normalize ? '（先把全形轉半形、去掉頭尾空白、連續空白當一個、不分大小寫再比較）' : '（照寫法比較）'}`;
    case 'one-of': return `${col}是${rule.values.map(v => `「${v}」`).join('、')}之一`;
    case 'range': return `${col}是數字，${rule.min !== undefined && rule.max !== undefined ? `介於 ${rule.min} 與 ${rule.max} 之間（含）` : rule.min !== undefined ? `至少 ${rule.min}` : `至多 ${rule.max}`}`;
    case 'format': return rule.format === 'email' ? `${col}符合本站簡化的 Email 規則：恰好一個 @、前後都有文字、@ 之後有「.」、沒有空白`
      : rule.format === 'date' ? `${col}是存在的日期，寫成 YYYY-MM-DD` : `${col}只有數字 0–9${rule.length !== undefined ? `，恰好 ${rule.length} 位` : ''}`;
    case 'in': return `${col}的值出現在${title(rule.ref.table)}的「${rule.ref.column}」欄`;
    case 'same-as': return `${col}與${title(rule.ref.table)}中「${rule.ref.key}」相同那一列的「${rule.ref.column}」相同（對不到的列不在這條規則檢查）`;
    case 'not-older': return `${col}的日期距 ${rule.asOf} 不超過 ${rule.days} 天`;
  }
}
