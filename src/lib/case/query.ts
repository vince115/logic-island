import type { AnswerValue } from '@/lib/answers/match';
import { actionsText, analyzeDecisionTable, combinationCount, lookupActions } from './decision';
import { analyzeFinance } from './finance';
import { add, cmp, decimalsOf, mul, parseDecimal, rat, sum, toNumber, ZERO, type Rat } from './rational';
import type { CaseFilter, CaseQuery, CaseScenario, CaseScore, CaseTable, DecisionTable } from './types';

/*
 * SA-0a CA1–CA3: the value of a query, computed from the exercise's scenario (§6.3). A query that names something the
 * scenario does not have, selects other than exactly one row for a cell, ranks with a tie at the position asked, or
 * looks up an uncovered or contradictory combination throws: the validator reports it as a content problem.
 * Numbers are exact (rational.ts): a table number keeps the most decimals its column is written with; finance values are
 * whole 元, years and percentages to one decimal.
 */

const byId = <T extends { id: string }>(list: readonly T[] | undefined, id: string, what: string): T => {
  const found = list?.find(x => x.id === id);
  if (!found) throw new Error(`no ${what} ${id}`);
  return found;
};
export const tableById = (s: CaseScenario, id: string) => byId(s.tables, id, 'table');
export const decisionTableById = (s: CaseScenario, id: string): DecisionTable => byId(s.decisionTables, id, 'decision table');

export function columnIndex(t: CaseTable, column: string): number {
  const i = t.head.indexOf(column);
  if (i < 0) throw new Error(`table ${t.id} has no column ${column}`);
  return i;
}
export const isNumeric = (t: CaseTable, column: string) => !!t.numeric?.includes(column);
function numberAt(t: CaseTable, row: readonly string[], column: string): Rat {
  if (!isNumeric(t, column)) throw new Error(`column ${column} of table ${t.id} is not numeric`);
  const v = parseDecimal(row[columnIndex(t, column)]);
  if (!v) throw new Error(`table ${t.id}: ${row[columnIndex(t, column)]} in ${column} is not a number`);
  return v;
}
/** The most decimals a numeric column is written with: its values keep that precision. */
export const columnDecimals = (t: CaseTable, column: string) => Math.max(0, ...t.rows.map(r => decimalsOf(r[columnIndex(t, column)])));

function holds(t: CaseTable, row: readonly string[], f: CaseFilter): boolean {
  if ((f.value === undefined) === (f.other === undefined)) throw new Error(`a filter on ${f.column} compares with a value or another column`);
  const numeric = isNumeric(t, f.column) && (f.other === undefined || isNumeric(t, f.other));
  if (numeric) {
    const a = numberAt(t, row, f.column), b = f.other !== undefined ? numberAt(t, row, f.other) : parseDecimal(String(f.value));
    if (!b) throw new Error(`a filter on ${f.column} compares with a number, not ${f.value}`);
    const c = cmp(a, b);
    return { '==': c === 0, '!=': c !== 0, '<': c < 0, '<=': c <= 0, '>': c > 0, '>=': c >= 0 }[f.op];
  }
  if (f.op !== '==' && f.op !== '!=') throw new Error(`a filter on the text column ${f.column} uses == or != only`);
  const a = row[columnIndex(t, f.column)], b = f.other !== undefined ? row[columnIndex(t, f.other)] : String(f.value);
  return (a === b) === (f.op === '==');
}
export const rowsWhere = (t: CaseTable, where: readonly CaseFilter[] = []) => t.rows.filter(r => where.every(f => holds(t, r, f)));

function scoreOf(t: CaseTable, row: readonly string[], by: CaseScore): Rat {
  if ('column' in by) return numberAt(t, row, by.column);
  if ('product' in by) return mul(numberAt(t, row, by.product[0]), numberAt(t, row, by.product[1]));
  const weights = Object.entries(by.weights);
  if (!weights.length || weights.some(([, w]) => !Number.isInteger(w))) throw new Error('a weighted score needs whole-number weights');
  return sum(weights.map(([column, w]) => mul(numberAt(t, row, column), rat(w))));
}

/** The decimals a score keeps: its column's, the two columns' together for a product, the most of a weighted sum's. */
function scoreDecimals(t: CaseTable, by: CaseScore): number {
  if ('column' in by) return columnDecimals(t, by.column);
  if ('product' in by) return columnDecimals(t, by.product[0]) + columnDecimals(t, by.product[1]);
  return Math.max(0, ...Object.keys(by.weights).map(c => columnDecimals(t, c)));
}
const num = (r: Rat, decimals: number, unit = ''): AnswerValue => ({ type: 'number', value: toNumber(r, decimals), decimals, unit });
const text = (shown: string, aliases: string[] = []): AnswerValue => ({ type: 'text', value: shown, shown, aliases: [shown, ...aliases] });
/** A list of words (labels of rows or actions); `unordered` when any order is right. */
function list(items: string[], unordered: boolean): AnswerValue {
  if (!items.length) return text('（沒有）', ['沒有', '無', 'none']);
  const shown = items.join(unordered ? '、' : ' → ');
  return { type: 'text', value: shown, shown, aliases: [items.join('、'), items.join(', ')], list: items, ...unordered ? { unordered: true } : {} };
}
export const NEVER_PAYS_BACK = '期間內無法回收';

/** A query's value, computed from the scenario; throws when the scenario cannot answer it. */
export function caseQueryValue(q: CaseQuery, s: CaseScenario): AnswerValue {
  switch (q.query) {
    case 'cell': {
      const t = tableById(s, q.table);
      const rows = q.row !== undefined ? (Number.isInteger(q.row) && t.rows[q.row - 1] ? [t.rows[q.row - 1]] : []) : rowsWhere(t, q.where);
      if (rows.length !== 1) throw new Error(`the cell query on ${t.id} selects ${rows.length} rows; it needs exactly one`);
      return isNumeric(t, q.column) ? num(numberAt(t, rows[0], q.column), columnDecimals(t, q.column), q.unit) : text(rows[0][columnIndex(t, q.column)]);
    }
    case 'sum': {
      const t = tableById(s, q.table);
      if ((q.column === undefined) === (q.by === undefined)) throw new Error(`the sum on ${t.id} names a column or a score (by), not both`);
      const by: CaseScore = q.by ?? { column: q.column! };
      return num(rowsWhere(t, q.where).reduce((acc, r) => add(acc, scoreOf(t, r, by)), ZERO), scoreDecimals(t, by), q.unit);
    }
    case 'count': return num(rat(rowsWhere(tableById(s, q.table), q.where).length), 0, q.unit);
    case 'select': {
      const t = tableById(s, q.table), i = columnIndex(t, q.column);
      return list(rowsWhere(t, q.where).map(r => r[i]), true);
    }
    case 'rank': {
      const t = tableById(s, q.table), label = columnIndex(t, q.label), sign = q.order === 'desc' ? -1 : 1;
      const keyed = rowsWhere(t, q.where).map(r => ({ r, keys: [scoreOf(t, r, q.by), ...(q.tieBreak ?? []).map(c => numberAt(t, r, c))] }));
      const compare = (a: typeof keyed[number], b: typeof keyed[number]) => { for (const [i, k] of a.keys.entries()) { const c = cmp(k, b.keys[i]); if (c) return sign * c; } return 0; };
      keyed.sort(compare);
      const tie = (i: number) => i >= 0 && i + 1 < keyed.length && compare(keyed[i], keyed[i + 1]) === 0;
      if (q.position !== undefined) {
        const i = q.position - 1;
        if (!Number.isInteger(q.position) || !keyed[i]) throw new Error(`the ranking of ${t.id} has no position ${q.position}`);
        if (tie(i - 1) || tie(i)) throw new Error(`the ranking of ${t.id} ties at position ${q.position}`);
        return text(keyed[i].r[label]);
      }
      const at = keyed.findIndex((_, i) => tie(i));
      if (at >= 0) throw new Error(`the ranking of ${t.id} ties at positions ${at + 1} and ${at + 2}`);
      return list(keyed.map(k => k.r[label]), false);
    }
    case 'rule': {
      const t = decisionTableById(s, q.table), ids = lookupActions(t, q.when);
      const labels = t.actions.filter(a => ids.includes(a.id)).map(a => a.label);
      const shown = ids.length ? labels.join('、') : actionsText(t, []);
      return { type: 'text', value: ids.join(','), shown, aliases: [shown, labels.join(', '), ...ids.length === 1 ? [ids[0]] : []] };
    }
    case 'decision': {
      const t = decisionTableById(s, q.table), a = analyzeDecisionTable(t);
      const n = { combinations: combinationCount(t), uncovered: a.uncovered.length, contradictions: a.contradictions.length, rules: t.rules.length }[q.metric];
      if (n === undefined) throw new Error(`unknown decision metric ${q.metric}`);
      return num(rat(n), 0, q.metric === 'rules' ? '條' : '種');
    }
    case 'finance': {
      if (!s.finance) throw new Error(`scenario ${s.id} has no cash flows`);
      const f = analyzeFinance(s.finance);
      const year = (xs: Rat[]) => {
        if (q.year === undefined || !Number.isInteger(q.year) || !xs[q.year]) throw new Error(`${q.metric} needs a year of the cash flows (0…${xs.length - 1})`);
        return xs[q.year];
      };
      switch (q.metric) {
        case 'net': return num(year(f.net), 0, '元');
        case 'cumulative': return num(year(f.cumulative), 0, '元');
        case 'discounted': return num(year(f.discounted), 0, '元');
        case 'total-cost': return num(f.totalCost, 0, '元');
        case 'total-benefit': return num(f.totalBenefit, 0, '元');
        case 'payback': return f.payback ? num(f.payback, 1, '年') : text(NEVER_PAYS_BACK, ['無法回收', '不會回收', '沒有回收', '回收不了']);
        case 'roi': {
          if (!f.roi) throw new Error(`scenario ${s.id}: ROI needs a cost`);
          return num(f.roi, 1, '%');
        }
        case 'npv': return num(f.npv, 0, '元');
      }
      throw new Error(`unknown finance metric ${(q as { metric: string }).metric}`);
    }
  }
}

