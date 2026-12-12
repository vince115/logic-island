import { lookupActions } from './decision';
import { analyzeFinance } from './finance';
import { isDerived } from './query';
import { add, cmp, div, mul, parseDecimal, rat, sub, toDecimal, ZERO, type Rat } from './rational';
import { withSupplyTables } from './supply';
import { withScheduleTables } from './velocity';
import { CASE_LIMITS, type CaseScenario, type CaseTable, type DerivedColumn, type Operand } from './types';

/*
 * MIS-2 CA7: derived columns (docs/curriculum/MIS0_CASE_ANALYSIS_CAPABILITY.md §5.1, §5.6). A table's `derive` lists
 * columns the engine computes, in order, after the authored ones; a later one may use an earlier one. Each value is
 * rounded once, when it is computed, to the column's decimals (rational.ts's roundScaled: a half goes toward +∞, or up
 * to the next value for `round: 'up'`), and written as a table number, so the later columns and every query read the
 * value a learner would write on a worksheet. `change` leaves its first row blank (''); a blank operand gives a blank
 * value, and blank cells take no part in sums, rankings or comparisons (query.ts). bin and rule give labels: a bin column
 * is numeric when every label is a number, a rule column is text. Invalid data throws (the validator reports it).
 * The values are computed once, on the server: resolveScenario gives the scenario with every table's derived columns
 * appended (its `derive` kept, so the page knows which to show), and the board (case-board.tsx) receives that, so the
 * lazily loaded exercise code never carries this module; query.ts refuses a table whose columns are not computed.
 */

const isArithmetic = (d: DerivedColumn): d is DerivedColumn & { decimals: number } => d.op !== 'bin' && d.op !== 'rule';
/** Whether a derived column holds numbers: arithmetic always, a bin when every label is a number, a rule never. */
export const derivedIsNumeric = (d: DerivedColumn) => isArithmetic(d) || (d.op === 'bin' && d.bins.every(b => parseDecimal(b.label) !== undefined));

/** The value rounded up (toward +∞) to `decimals`, exactly. */
function ceilTo(r: Rat, decimals: number): Rat {
  const scale = 10n ** BigInt(decimals), q = r.n * scale;
  return rat(q / r.d + (q % r.d > 0n ? 1n : 0n), scale);
}

interface Work { id: string; head: string[]; rows: string[][]; numeric: string[] }
type Cell = Rat | undefined;

function columnOf(w: Work, d: DerivedColumn, column: string): Cell[] {
  const i = w.head.indexOf(column);
  if (i < 0) throw new Error(`table ${w.id}: the derived column ${d.name} uses unknown column ${column}`);
  if (!w.numeric.includes(column)) throw new Error(`table ${w.id}: the derived column ${d.name} uses ${column}, which is not numeric`);
  return w.rows.map(r => {
    if (r[i] === '') return undefined;
    const v = parseDecimal(r[i]);
    if (!v) throw new Error(`table ${w.id}: ${r[i]} in ${column} is not a number`);
    return v;
  });
}
function operand(w: Work, d: DerivedColumn, o: Operand): Cell[] {
  if ('column' in o) return columnOf(w, d, o.column);
  const v = parseDecimal(o.value ?? '');
  if (!v) throw new Error(`table ${w.id}: the derived column ${d.name} has the constant ${o.value}, which is not a number`);
  return w.rows.map(() => v);
}
const pairs = (a: Cell[], b: Cell[], f: (x: Rat, y: Rat, row: number) => Rat): Cell[] => a.map((x, i) => x && b[i] ? f(x, b[i]!, i) : undefined);

/** One derived column's values as written in the table ('' for a blank). */
function compute(w: Work, d: DerivedColumn, s: CaseScenario): string[] {
  const zero = (y: Rat, row: number) => {
    if (cmp(y, ZERO) === 0) throw new Error(`table ${w.id}: the derived column ${d.name} divides by zero in row ${row + 1}`);
    return y;
  };
  if (d.op === 'bin') {
    return columnOf(w, d, d.a).map((x, row) => {
      if (!x) return '';
      const bin = d.bins.find(b => { const min = parseDecimal(b.min); return min !== undefined && cmp(min, x) <= 0; });
      if (!bin) throw new Error(`table ${w.id}: the value in row ${row + 1} of ${d.a} is below every bin of ${d.name}`);
      return bin.label;
    });
  }
  if (d.op === 'rule') {
    const t = s.decisionTables?.find(x => x.id === d.table);
    if (!t) throw new Error(`table ${w.id}: the derived column ${d.name} looks up unknown decision table ${d.table}`);
    for (const c of t.conditions) if (!(c.id in d.inputs)) throw new Error(`table ${w.id}: the derived column ${d.name} gives no column for condition ${c.id} of ${t.id}`);
    const inputs = Object.entries(d.inputs).map(([condition, column]) => {
      const i = w.head.indexOf(column);
      if (i < 0) throw new Error(`table ${w.id}: the derived column ${d.name} uses unknown column ${column}`);
      return [condition, i] as const;
    });
    return w.rows.map((r, row) => {
      if (inputs.some(([, i]) => r[i] === '')) return '';
      const ids = lookupActions(t, Object.fromEntries(inputs.map(([condition, i]) => [condition, r[i]])));
      if (ids.length !== 1) throw new Error(`table ${w.id}: row ${row + 1} of the derived column ${d.name} gets ${ids.length} actions from ${t.id}; a rule column needs exactly one`);
      return t.actions.find(a => a.id === ids[0])!.label;
    });
  }
  if (!Number.isInteger(d.decimals) || d.decimals < 0 || d.decimals > CASE_LIMITS.maxDecimals) throw new Error(`table ${w.id}: the derived column ${d.name} needs 0–${CASE_LIMITS.maxDecimals} decimals`);
  let values: Cell[];
  switch (d.op) {
    case 'add': values = pairs(operand(w, d, d.a), operand(w, d, d.b), add); break;
    case 'sub': values = pairs(operand(w, d, d.a), operand(w, d, d.b), sub); break;
    case 'mul': values = pairs(operand(w, d, d.a), operand(w, d, d.b), mul); break;
    case 'div': values = pairs(operand(w, d, d.a), operand(w, d, d.b), (x, y, row) => mul(div(x, zero(y, row)), rat(d.percent ? 100 : 1))); break;
    case 'abs': values = operand(w, d, d.a).map(x => x && (cmp(x, ZERO) < 0 ? sub(ZERO, x) : x)); break;
    case 'change': {
      const a = columnOf(w, d, d.a);
      values = a.map((x, row) => {
        const prev = row ? a[row - 1] : undefined;
        if (!x || !prev) return undefined;
        if (d.mode === 'diff') return sub(x, prev);
        return mul(div(d.mode === 'growth' ? sub(x, prev) : x, zero(prev, row)), rat(100));
      });
      break;
    }
    case 'cumulative': {
      let total = ZERO;
      values = columnOf(w, d, d.a).map(x => x && (total = add(total, x)));
      break;
    }
    case 'finance': {
      // MIS-4b CA11: the row's cash flow, named by its id in the `flow` column, analysed as CA3 analyses one (finance.ts).
      const i = w.head.indexOf(d.flow);
      if (i < 0) throw new Error(`table ${w.id}: the derived column ${d.name} uses unknown column ${d.flow}`);
      values = w.rows.map((r, row) => {
        if (r[i] === '') return undefined;
        const f = s.cashFlows?.find(x => x.id === r[i]);
        if (!f) throw new Error(`table ${w.id}: row ${row + 1} of the derived column ${d.name} names a cash flow scenario ${s.id} does not have: no cash flow ${r[i]}`);
        const a = analyzeFinance(f);
        switch (d.metric) {
          case 'npv': return a.npv;
          case 'total-cost': return a.totalCost;
          case 'total-benefit': return a.totalBenefit;
          case 'roi':
            if (!a.roi) throw new Error(`table ${w.id}: the derived column ${d.name} reads cash flow ${f.id}, which spends nothing (no ROI)`);
            return a.roi;
          case 'payback':
            if (!a.payback) throw new Error(`table ${w.id}: the derived column ${d.name} reads cash flow ${f.id}, which never pays back (a payback column needs every flow to pay back; ask about one that does not with a field exercise)`);
            return a.payback;
          default: throw new Error(`table ${w.id}: the derived column ${d.name} has an unknown finance metric ${(d as { metric: string }).metric}`);
        }
      });
      break;
    }
    default: throw new Error(`table ${w.id}: unknown derived operation ${(d as { op: string }).op}`);
  }
  const max = rat(CASE_LIMITS.maxAmount);
  return values.map((x, row) => {
    if (!x) return '';
    const v = d.op === 'div' && d.round === 'up' ? ceilTo(x, d.decimals) : x;
    if (cmp(v, max) > 0 || cmp(v, sub(ZERO, max)) < 0) throw new Error(`table ${w.id}: row ${row + 1} of the derived column ${d.name} is beyond ±${CASE_LIMITS.maxAmount}`);
    return toDecimal(v, d.decimals);
  });
}

/** The table with its derived columns computed and appended (the table itself when it derives none, or is computed already). */
export function deriveTable(t: CaseTable, s: CaseScenario): CaseTable {
  if (isDerived(t)) return t;
  const w: Work = { id: t.id, head: [...t.head], rows: t.rows.map(r => [...r]), numeric: [...t.numeric ?? []] };
  for (const d of t.derive ?? []) {
    if (!d.name?.trim() || w.head.includes(d.name)) throw new Error(`table ${t.id}: the derived column "${d.name}" needs a name no other column has`);
    const values = compute(w, d, s);
    w.head.push(d.name);
    w.rows.forEach((r, i) => r.push(values[i]));
    if (derivedIsNumeric(d)) w.numeric.push(d.name);
  }
  return { ...t, head: w.head, rows: w.rows, numeric: w.numeric };
}
/**
 * The scenario with every table's derived columns computed and (MIS-4a CA10) its supply chain's run appended as virtual
 * tables (supply.ts), and (CA6) its schedule's and velocity's (velocity.ts); the scenario itself when there is nothing
 * to compute.
 */
export function resolveScenario(s: CaseScenario): CaseScenario {
  const derived = (s.tables?.every(isDerived) ?? true) ? s : { ...s, tables: s.tables!.map(t => deriveTable(t, s)) };
  return withScheduleTables(withSupplyTables(derived));
}

const DECIMALS = ['整數', '一位小數', '兩位小數', '三位小數', '四位小數'];
/** CA11: what a finance column computes, in words (the formulas are CA3's, shown with the cash flows). */
const FINANCE_METRIC_TEXT = { npv: '淨現值（NPV，元）', roi: '投資報酬率（ROI，%）', payback: '回收期（年）', 'total-cost': '成本合計（元）', 'total-benefit': '效益合計（元）' } as const;
const operandText = (o: Operand) => 'column' in o ? `「${o.column}」` : o.value;
/** How a derived column is computed, in words (shown under the table, or with an exercise that uses a hidden column). */
export function derivedText(d: DerivedColumn, s: CaseScenario): string {
  const rounding = (up = false) => isArithmetic(d) ? `，${up ? '無條件進位' : '四捨五入'}到${DECIMALS[d.decimals] ?? `${d.decimals} 位小數`}` : '';
  const body = (() => {
    switch (d.op) {
      case 'add': return `${operandText(d.a)} ＋ ${operandText(d.b)}`;
      case 'sub': return `${operandText(d.a)} − ${operandText(d.b)}`;
      case 'mul': return `${operandText(d.a)} × ${operandText(d.b)}`;
      case 'div': return `${operandText(d.a)} ÷ ${operandText(d.b)}${d.percent ? ' × 100%' : ''}`;
      case 'abs': return `${operandText(d.a)} 的絕對值`;
      case 'change': return `${{ diff: `本列的「${d.a}」− 上一列的「${d.a}」`, growth: `（本列的「${d.a}」− 上一列的「${d.a}」）÷ 上一列的「${d.a}」× 100%`, ratio: `本列的「${d.a}」÷ 上一列的「${d.a}」× 100%` }[d.mode]}（第一列沒有上一列，空白）`;
      case 'cumulative': return `由第一列累加到本列的「${d.a}」`;
      case 'finance': return `「${d.flow}」欄指出的現金流量的${FINANCE_METRIC_TEXT[d.metric]}`;
      case 'bin': return `依「${d.a}」分級：${d.bins.map((b, i) => i === d.bins.length - 1 ? `其餘（至少 ${b.min}）是「${b.label}」` : `至少 ${b.min} 是「${b.label}」`).join('；')}`;
      case 'rule': {
        const t = s.decisionTables?.find(x => x.id === d.table);
        const inputs = t?.conditions.map(c => `「${c.label}」取「${d.inputs[c.id]}」欄`).join('、') ?? '';
        return `以決策表「${t?.title ?? d.table}」查出的動作（${inputs}）`;
      }
    }
  })();
  return `「${d.name}」＝ ${body}${rounding(d.op === 'div' && d.round === 'up')}。`;
}
