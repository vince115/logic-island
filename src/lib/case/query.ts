import type { AnswerValue } from '@/lib/answers/match';
import { contrastValue } from './contrast-query';
import { actionsText, analyzeDecisionTable, combinationCount, lookupActions } from './decision';
import { analyzeFinance, financeOf } from './finance';
import { caughtRows, rowKeys } from './quality';
import { cmp, decimalsOf, div, mul, parseDecimal, rat, sub, sum, toNumber, ZERO, type Rat } from './rational';
import type { CaseChart, CaseFilter, CaseQuery, CaseScenario, CaseScore, CaseTable, DecisionTable, GroupAggregate } from './types';

/*
 * SA-0a CA1–CA3: the value of a query, computed from the exercise's scenario (§6.3). A query that names something the
 * scenario does not have, selects other than exactly one row for a cell, ranks with a tie at the position asked, or
 * looks up an uncovered or contradictory combination throws: the validator reports it as a content problem.
 * Numbers are exact (rational.ts): a table number keeps the most decimals its column is written with; finance values are
 * whole 元, years and percentages to one decimal.
 * MIS-2 (MIS0 §14): the scenario's derived columns are computed before it gets here (derive.ts resolveScenario, on the
 * server), so this module, which the exercise board carries, never computes them; a blank cell ('', a derived column's
 * first change) takes no part in a sum, a ranking or a comparison. ratio (CA7) divides two exact values and rounds once;
 * a ranking may score groups (CA7); violations (CA9) and chart (CA8) read the rule library and the charts.
 * UI-3: contrast (CA4) measures a row's colour pair with src/lib/contrast.ts (contrast-query.ts).
 */

const byId = <T extends { id: string }>(list: readonly T[] | undefined, id: string, what: string): T => {
  const found = list?.find(x => x.id === id);
  if (!found) throw new Error(`no ${what} ${id}`);
  return found;
};
/** Whether a table's derived columns are computed: its head ends with their names (derive.ts resolveScenario). */
export const isDerived = (t: CaseTable) => !t.derive?.length || t.derive.every((d, i) => t.head[t.head.length - t.derive!.length + i] === d.name);
export function tableById(s: CaseScenario, id: string): CaseTable {
  const t = byId(s.tables, id, 'table');
  if (!isDerived(t)) throw new Error(`table ${t.id} has derived columns to compute first (derive.ts resolveScenario)`);
  return t;
}
export const decisionTableById = (s: CaseScenario, id: string): DecisionTable => byId(s.decisionTables, id, 'decision table');

export function columnIndex(t: CaseTable, column: string): number {
  const i = t.head.indexOf(column);
  if (i < 0) throw new Error(`table ${t.id} has no column ${column}`);
  return i;
}
export const isNumeric = (t: CaseTable, column: string) => !!t.numeric?.includes(column);
function numberAt(t: CaseTable, row: readonly string[], column: string): Rat {
  if (!isNumeric(t, column)) throw new Error(`column ${column} of table ${t.id} is not numeric`);
  if (row[columnIndex(t, column)] === '') throw new Error(`table ${t.id}: a ${column} cell is blank`);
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
    if (row[columnIndex(t, f.column)] === '' || (f.other !== undefined && row[columnIndex(t, f.other)] === '')) return false;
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
/** The columns a score reads. */
export const scoreColumns = (by?: CaseScore): string[] => !by ? [] : 'column' in by ? [by.column] : 'product' in by ? [...by.product] : Object.keys(by.weights);
/** The rows `where` selects whose `columns` are all filled in (blank cells are skipped). */
const filled = (t: CaseTable, columns: readonly string[], where?: readonly CaseFilter[]) => rowsWhere(t, where).filter(r => columns.every(c => r[columnIndex(t, c)] !== ''));

/** A row's score: its column, the product of two columns or a weighted sum (rankings; CA11's portfolio value). */
export function scoreOf(t: CaseTable, row: readonly string[], by: CaseScore): Rat {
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
      const t = tableById(s, q.table), row = cellRow(t, q), cell = row[columnIndex(t, q.column)];
      if (cell === '') throw new Error(`the cell query on ${t.id} selects a blank cell of ${q.column}`);
      return isNumeric(t, q.column) ? num(numberAt(t, row, q.column), columnDecimals(t, q.column), q.unit) : text(cell);
    }
    case 'sum': {
      const t = tableById(s, q.table);
      return num(exactValue(q, s), scoreDecimals(t, q.by ?? { column: q.column! }), q.unit);
    }
    case 'count': return num(exactValue(q, s), 0, q.unit);
    case 'select': {
      const t = tableById(s, q.table), i = columnIndex(t, q.column);
      return list(rowsWhere(t, q.where).map(r => r[i]), true);
    }
    case 'rank': return rank(q, s);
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
      const f = analyzeFinance(financeOf(s, q.flow));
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
    case 'ratio': {
      const to = exactValue(q.to, s);
      if (!cmp(to, ZERO)) throw new Error('the ratio divides by zero');
      return num(mul(div(exactValue(q.of, s), to), rat(q.percent ? 100 : 1)), q.decimals, q.unit ?? (q.percent ? '%' : ''));
    }
    case 'violations': {
      const rows = caughtRows(s, q.table, q.rules), keys = rowKeys(s, q.table);
      return q.metric === 'rows' ? list(rows.map(i => keys[i]), true) : num(exactValue(q, s), 0, q.unit ?? '筆');
    }
    case 'chart': {
      const c = byId(s.charts, q.chart, 'chart'), t = tableById(s, c.table), x = columnIndex(t, c.x);
      const series = q.series ?? (c.series.length === 1 ? c.series[0] : '');
      if (!c.series.includes(series)) throw new Error(`the chart query on ${c.id} names one of its series (${c.series.join(', ')})`);
      const at = (label: string) => {
        const row = t.rows.find(r => r[x] === label);
        if (!row) throw new Error(`chart ${c.id} has no category ${label}`);
        return sub(numberAt(t, row, series), q.metric === 'visual-ratio' ? axisStart(c) : ZERO);
      };
      const b = at(q.b);
      if (!cmp(b, ZERO)) throw new Error(`the chart query on ${c.id} divides by zero: ${q.b} is ${q.metric === 'visual-ratio' ? 'at the axis start' : '0'}`);
      return num(div(at(q.a), b), q.decimals, '倍');
    }
    case 'contrast': {
      const t = tableById(s, q.table);
      return contrastValue(q, t, q.measure === 'fix' ? rowsWhere(t, q.where) : [cellRow(t, q)]);
    }
  }
}

/** Where a chart's value axis starts. */
export const axisStart = (c: CaseChart) => parseDecimal(c.axisFrom ?? '0') ?? ZERO;
function cellRow(t: CaseTable, q: { query: string; row?: number; where?: CaseFilter[] }): string[] {
  const rows = q.row !== undefined ? (Number.isInteger(q.row) && t.rows[q.row - 1] ? [t.rows[q.row - 1]] : []) : rowsWhere(t, q.where);
  if (rows.length !== 1) throw new Error(`the ${q.query} query on ${t.id} selects ${rows.length} rows; it needs exactly one`);
  return rows[0];
}
/** A number query's exact value (a ratio's part): a numeric cell, a sum, a count, or a violations count. */
function exactValue(q: CaseQuery, s: CaseScenario): Rat {
  switch (q.query) {
    case 'cell': return numberAt(tableById(s, q.table), cellRow(tableById(s, q.table), q), q.column);
    case 'sum': {
      const t = tableById(s, q.table);
      if ((q.column === undefined) === (q.by === undefined)) throw new Error(`the sum on ${t.id} names a column or a score (by), not both`);
      const by: CaseScore = q.by ?? { column: q.column! };
      return sum(filled(t, scoreColumns(by), q.where).map(r => scoreOf(t, r, by)));
    }
    case 'count': return rat(rowsWhere(tableById(s, q.table), q.where).length);
    case 'violations': {
      if (q.metric === 'rows') break;
      const caught = caughtRows(s, q.table, q.rules).length;
      return rat(q.metric === 'count' ? caught : rowKeys(s, q.table).length - caught);
    }
  }
  throw new Error(`a ratio divides a cell, sum, count or violations count, not ${q.query}`);
}

function aggregate(agg: GroupAggregate, xs: Rat[]): Rat {
  const max = () => xs.reduce((m, x) => cmp(x, m) > 0 ? x : m), min = () => xs.reduce((m, x) => cmp(x, m) < 0 ? x : m);
  return { sum: () => sum(xs), avg: () => div(sum(xs), rat(xs.length)), min, max, count: () => rat(xs.length), range: () => sub(max(), min()) }[agg]();
}
/** A ranking of rows, or of groups (CA7): the name at `position`, or the whole order; a tie where it matters throws. */
function rank(q: CaseQuery & { query: 'rank' }, s: CaseScenario): AnswerValue {
  const t = tableById(s, q.table), label = columnIndex(t, q.label), sign = q.order === 'desc' ? -1 : 1;
  if (q.agg !== undefined && q.group === undefined) throw new Error(`the ranking of ${t.id}: an aggregate needs a group`);
  if (q.group !== undefined) {
    if (q.label !== q.group) throw new Error(`the ranking of ${t.id} by group ${q.group}: its label is the group`);
    if (q.agg === undefined) throw new Error(`the ranking of ${t.id} by group ${q.group} needs an aggregate (sum, avg, min, max, count or range)`);
    if (q.tieBreak?.length) throw new Error(`the ranking of ${t.id} by group ${q.group} has no tie-break`);
  }
  if (!q.by && q.agg !== 'count') throw new Error(`the ranking of ${t.id} needs a score (by)`);
  const rows = filled(t, [...scoreColumns(q.by), ...q.tieBreak ?? []], q.where);
  let keyed: { name: string; keys: Rat[] }[];
  if (q.group === undefined) keyed = rows.map(r => ({ name: r[label], keys: [scoreOf(t, r, q.by!), ...(q.tieBreak ?? []).map(c => numberAt(t, r, c))] }));
  else {
    const groups = new Map<string, Rat[]>();
    for (const r of rows) if (r[label] !== '') groups.set(r[label], [...groups.get(r[label]) ?? [], q.by ? scoreOf(t, r, q.by) : ZERO]);
    keyed = [...groups].map(([name, xs]) => ({ name, keys: [aggregate(q.agg!, xs)] }));
  }
  const compare = (a: typeof keyed[number], b: typeof keyed[number]) => { for (const [i, k] of a.keys.entries()) { const c = cmp(k, b.keys[i]); if (c) return sign * c; } return 0; };
  keyed.sort(compare);
  const tie = (i: number) => i >= 0 && i + 1 < keyed.length && compare(keyed[i], keyed[i + 1]) === 0;
  if (q.position !== undefined) {
    const i = q.position - 1;
    if (!Number.isInteger(q.position) || !keyed[i]) throw new Error(`the ranking of ${t.id} has no position ${q.position}`);
    if (tie(i - 1) || tie(i)) throw new Error(`the ranking of ${t.id} ties at position ${q.position}`);
    return text(keyed[i].name);
  }
  const at = keyed.findIndex((_, i) => tie(i));
  if (at >= 0) throw new Error(`the ranking of ${t.id} ties at positions ${at + 1} and ${at + 2}`);
  return list(keyed.map(k => k.name), false);
}

