import { describe, expect, it } from 'vitest';
import { checkCaseAnswer, referenceCaseAnswer } from '@/lib/case/check';
import { deriveTable, derivedText, resolveScenario } from '@/lib/case/derive';
import { caseQueryValue } from '@/lib/case/query';
import type { CaseExercise, CaseLessonContent, CaseQuery, CaseScenario, CaseTable, DerivedColumn } from '@/lib/case/types';
import { caseContentProblems } from '@/lib/case/validate';
import { funnel, misContent, misExercises, months, options, rfm, stores } from './support/case-mis-fixture';

/*
 * MIS-2 CA7: derived columns (each kind, rounded once when computed), totals, the ratio query, rankings within groups
 * (each aggregate, ties) and matrix counts over several values. Every number is worked out by hand in
 * tests/support/case-mis-fixture.ts or here.
 */
const column = (s: CaseScenario, table: string, name: string) => {
  const t = deriveTable(s.tables!.find(x => x.id === table)!, s);
  return t.rows.map(r => r[t.head.indexOf(name)]);
};
const value = (q: CaseQuery, s: CaseScenario) => caseQueryValue(q, resolveScenario(s));
const shown = (q: CaseQuery, s: CaseScenario) => { const v = value(q, s); return v.type === 'text' ? v.shown : v.value.toFixed(v.decimals) + v.unit; };
const one = (s: CaseScenario, table: Partial<CaseTable>): CaseScenario => ({ ...s, tables: [{ ...s.tables![0], ...table }] });

describe('CA7: derived columns', () => {
  it('add, sub, mul and div (percent), each rounded once to its decimals', () => {
    const m = months(), s = stores();
    expect(column(m, 'monthly', '毛利（萬元）')).toEqual(['40', '47', '36', '54', '49', '60']);
    // 40 ÷ 120 = 33.33…%, 47 ÷ 132 = 35.606…%, 36 ÷ 126 = 28.571…%: one decimal, half toward +∞.
    expect(column(m, 'monthly', '毛利率（%）')).toEqual(['33.3', '35.6', '28.6', '36.0', '34.0', '37.5']);
    expect(column(s, 'branches', '差額（萬元）')).toEqual(['20', '-20', '30', '-10', '-20', '10']);
    expect(column(s, 'branches', '達成率（%）')).toEqual(['120', '80', '125', '90', '75', '117']);
    expect(column(s, 'branches', '加成後營收（萬元）')).toEqual(['126.0', '84.0', '157.5', '94.5', '63.0', '73.5']);
    expect(column(rfm(), 'members', '總分')).toEqual(['6', '5', '4', '2', '4', '4']);
  });
  it('abs, and div rounded up (無條件進位) against half up', () => {
    const s = stores();
    expect(column(s, 'branches', '差距（萬元）')).toEqual(['20', '20', '30', '10', '20', '10']);
    // 4.8, 3.2, 6, 3.6, 2.4, 2.8 staff: rounded up 5, 4, 6, 4, 3, 3 (25); half up would be 5, 3, 6, 4, 2, 3 (23).
    expect(column(s, 'branches', '店員（人）')).toEqual(['5', '4', '6', '4', '3', '3']);
    const half = one(s, { derive: [{ name: '店員（人）', op: 'div', a: { column: '營收（萬元）' }, b: { value: '25' }, decimals: 0 }] });
    expect(column(half, 'branches', '店員（人）')).toEqual(['5', '3', '6', '4', '2', '3']);
    // Rounding up is toward +∞ for negatives too: −2.4 → −2.
    const neg = one(s, { derive: [{ name: 'x', op: 'div', a: { value: '-12' }, b: { value: '5' }, decimals: 0, round: 'up' }] });
    expect(column(neg, 'branches', 'x')[0]).toBe('-2');
  });
  it('change (diff, growth, ratio) leaves the first row blank; cumulative adds from the first row', () => {
    const m = months();
    expect(column(m, 'monthly', '營收差（萬元）')).toEqual(['', '12', '-6', '24', '-6', '16']);
    // −6 ÷ 132 = −4.545…%: one decimal is −4.5 (a half goes toward +∞; this is less than a half).
    expect(column(m, 'monthly', '月增率（%）')).toEqual(['', '10.0', '-4.5', '19.0', '-4.0', '11.1']);
    expect(column(funnel(), 'stages', '逐步轉換率（%）')).toEqual(['', '40.0', '20.0', '50.0', '75.0']);
    expect(column(m, 'monthly', '累計營收（萬元）')).toEqual(['120', '252', '378', '528', '672', '832']);
  });
  it('a blank operand gives a blank value; a later column uses an earlier one as rounded', () => {
    const m = one(months(), { derive: [
      { name: '差', op: 'change', a: '營收（萬元）', mode: 'diff', decimals: 0 },
      { name: '差的兩倍', op: 'mul', a: { column: '差' }, b: { value: '2' }, decimals: 0 },
      { name: '三分之一', op: 'div', a: { column: '營收（萬元）' }, b: { value: '3' }, decimals: 1 },
      { name: '再乘三', op: 'mul', a: { column: '三分之一' }, b: { value: '3' }, decimals: 1 },
    ] });
    expect(column(m, 'monthly', '差的兩倍')).toEqual(['', '24', '-12', '48', '-12', '32']);
    // 132 ÷ 3 = 44.0 exactly, 126 ÷ 3 = 42.0; 160 ÷ 3 = 53.3 (rounded), so 53.3 × 3 = 159.9, not 160.
    expect(column(m, 'monthly', '再乘三').at(-1)).toBe('159.9');
  });
  it('bin gives the label of the first threshold at or below the value; a bin column of numbers is numeric', () => {
    const s = stores(), t = deriveTable(s.tables![0], s);
    expect(column(s, 'branches', '等級')).toEqual(['3', '1', '3', '2', '1', '3']);
    expect(t.numeric).toContain('等級');
    expect(column(rfm(), 'members', 'R分')).toEqual(['3', '3', '2', '1', '1', '3']);
    expect(column(rfm(), 'members', 'F分')).toEqual(['3', '2', '2', '1', '3', '1']);
    const words = one(s, { derive: [{ name: '評語', op: 'bin', a: '營收（萬元）', bins: [{ min: '100', label: '好' }, { min: '0', label: '待加強' }] }] });
    expect(deriveTable(words.tables![0], words).numeric).not.toContain('評語');
  });
  it('rule looks a row up in a decision table and gives the action label (a text column)', () => {
    const r = rfm();
    expect(column(r, 'members', '族群')).toEqual(['忠誠', '潛力', '潛力', '沉睡', '沉睡', '潛力']);
    expect(deriveTable(r.tables![0], r).numeric).not.toContain('族群');
  });
  it('leaves a table without derived columns as it is, and a resolved table as it is', () => {
    const s = options(), r = resolveScenario(s);
    expect(r).toBe(s);
    const m = resolveScenario(months());
    expect(resolveScenario(m)).toBe(m);
    expect(deriveTable(m.tables![0], m)).toBe(m.tables![0]);
  });
  it('throws on bad data: an unknown or text column, division by zero, a value below every bin, a lookup with no single action', () => {
    const s = stores(), t = s.tables![0];
    const bad = (d: DerivedColumn) => () => deriveTable({ ...t, derive: [d] }, s);
    expect(bad({ name: 'x', op: 'add', a: { column: '人數' }, b: { value: '1' }, decimals: 0 })).toThrow('unknown column 人數');
    expect(bad({ name: 'x', op: 'add', a: { column: '地區' }, b: { value: '1' }, decimals: 0 })).toThrow('地區, which is not numeric');
    expect(bad({ name: 'x', op: 'div', a: { value: '1' }, b: { value: '0' }, decimals: 0 })).toThrow('divides by zero in row 1');
    expect(bad({ name: 'x', op: 'bin', a: '營收（萬元）', bins: [{ min: '100', label: '高' }] })).toThrow('row 2 of 營收（萬元） is below every bin');
    expect(bad({ name: '門市', op: 'abs', a: { column: '營收（萬元）' }, decimals: 0 })).toThrow('needs a name no other column has');
    const r = rfm(), segments = r.decisionTables![0];
    const gap = { ...r, decisionTables: [{ ...segments, rules: segments.rules.slice(1) }] };
    expect(() => deriveTable(gap.tables![0], gap)).toThrow('no rule covers');
  });
  it('says how each column is computed, in words', () => {
    const s = stores(), d = (name: string) => s.tables![0].derive!.find(x => x.name === name)!;
    expect(derivedText(d('達成率（%）'), s)).toBe('「達成率（%）」＝ 「營收（萬元）」 ÷ 「目標（萬元）」 × 100%，四捨五入到整數。');
    expect(derivedText(d('店員（人）'), s)).toBe('「店員（人）」＝ 「營收（萬元）」 ÷ 25，無條件進位到整數。');
    expect(derivedText(d('等級'), s)).toBe('「等級」＝ 依「達成率（%）」分級：至少 100 是「3」；至少 90 是「2」；其餘（至少 0）是「1」。');
    const m = months(), growth = m.tables![0].derive!.find(x => x.op === 'change' && x.mode === 'growth')!;
    expect(derivedText(growth, m)).toBe('「月增率（%）」＝ （本列的「營收（萬元）」− 上一列的「營收（萬元）」）÷ 上一列的「營收（萬元）」× 100%（第一列沒有上一列，空白），四捨五入到一位小數。');
    const r = rfm();
    expect(derivedText(r.tables![0].derive!.find(x => x.op === 'rule')!, r)).toBe('「族群」＝ 以決策表「RFM 族群（本課的教學模型）」查出的動作（「R分」取「R分」欄、「F分」取「F分」欄）。');
  });
});

describe('CA7: queries over derived columns, ratio and rankings within groups', () => {
  it('ranks, sums and compares skipping blank cells; a cell on a blank is an error', () => {
    const m = months();
    expect(shown({ query: 'rank', table: 'monthly', by: { column: '月增率（%）' }, order: 'asc', label: '月份', position: 1 }, m)).toBe('3月');
    expect(shown({ query: 'rank', table: 'monthly', by: { column: '月增率（%）' }, order: 'desc', label: '月份' }, m)).toBe('4月 → 6月 → 2月 → 5月 → 3月');
    expect(shown({ query: 'sum', table: 'monthly', column: '營收差（萬元）' }, m)).toBe('40');
    expect(shown({ query: 'count', table: 'monthly', where: [{ column: '月增率（%）', op: '<', value: 0 }] }, m)).toBe('2');
    expect(shown({ query: 'count', table: 'monthly', where: [{ column: '月增率（%）', op: '!=', value: 0 }] }, m)).toBe('5');
    expect(() => value({ query: 'cell', table: 'monthly', column: '月增率（%）', row: 1 }, m)).toThrow('blank');
    expect(shown({ query: 'cell', table: 'monthly', column: '毛利率（%）', where: [{ column: '月份', op: '==', value: '3月' }] }, m)).toBe('28.6');
    expect(shown({ query: 'rank', table: 'stages', by: { column: '逐步轉換率（%）' }, order: 'asc', label: '階段', position: 1 }, funnel())).toBe('加入購物車');
  });
  it('ratio: one value from two (cell, sum, count), rounded once at the end', () => {
    const f = funnel(), at = (stage: string): CaseQuery => ({ query: 'cell', table: 'stages', column: '人數', where: [{ column: '階段', op: '==', value: stage }] });
    expect(value({ query: 'ratio', of: at('付款完成'), to: at('造訪'), percent: true, decimals: 1 }, f)).toEqual({ type: 'number', value: 3, decimals: 1, unit: '%' });
    const s = stores();
    // 南區 300 of 570 = 52.63…%; as a plain ratio with a unit: 300 ÷ 200 = 1.50 倍.
    expect(shown({ query: 'ratio', of: { query: 'sum', table: 'branches', column: '營收（萬元）', where: [{ column: '地區', op: '==', value: '南區' }] }, to: { query: 'sum', table: 'branches', column: '營收（萬元）' }, percent: true, decimals: 2 }, s)).toBe('52.63%');
    expect(shown({ query: 'ratio', of: { query: 'sum', table: 'branches', column: '營收（萬元）', where: [{ column: '地區', op: '==', value: '南區' }] }, to: { query: 'sum', table: 'branches', column: '營收（萬元）', where: [{ column: '地區', op: '==', value: '北區' }] }, decimals: 2, unit: '倍' }, s)).toBe('1.50倍');
    expect(shown({ query: 'ratio', of: { query: 'count', table: 'branches', where: [{ column: '等級', op: '==', value: 3 }] }, to: { query: 'count', table: 'branches' }, percent: true, decimals: 1 }, s)).toBe('50.0%');
    expect(() => value({ query: 'ratio', of: at('造訪'), to: { query: 'count', table: 'stages', where: [{ column: '人數', op: '<', value: 0 }] }, decimals: 1 }, f)).toThrow('zero');
    expect(() => value({ query: 'ratio', of: { query: 'select', table: 'stages', column: '階段', where: [] } as unknown as CaseQuery, to: at('造訪'), decimals: 1 }, f)).toThrow('cell, sum, count or violations');
  });
  it('rank within groups: sum, avg, min, max, count and range of each group', () => {
    const s = stores(), by = { column: '營收（萬元）' };
    const rank = (agg: 'sum' | 'avg' | 'min' | 'max' | 'count' | 'range', order: 'asc' | 'desc', position?: number) =>
      shown({ query: 'rank', table: 'branches', ...agg === 'count' ? {} : { by }, order, label: '地區', group: '地區', agg, ...position ? { position } : {} }, s);
    expect(rank('sum', 'desc')).toBe('南區 → 北區 → 東區');
    expect(rank('min', 'asc')).toBe('南區 → 東區 → 北區');
    expect(rank('max', 'desc')).toBe('南區 → 北區 → 東區');
    expect(rank('count', 'desc')).toBe('南區 → 北區 → 東區');
    expect(rank('range', 'desc')).toBe('南區 → 北區 → 東區');
    // Averages: 北區 100, 南區 100, 東區 70. First place ties; third does not.
    expect(() => rank('avg', 'desc', 1)).toThrow('ties at position 1');
    expect(() => rank('avg', 'desc')).toThrow('ties at positions 1 and 2');
    expect(rank('avg', 'desc', 3)).toBe('東區');
    // The average is exact: 潛力 (2,000 + 3,000 + 300) ÷ 3 = 1,766.66… is below 沉睡's 4,250 and 忠誠's 5,000.
    expect(shown({ query: 'rank', table: 'members', by: { column: 'M（元）' }, order: 'desc', label: '族群', group: '族群', agg: 'avg' }, rfm())).toBe('忠誠 → 沉睡 → 潛力');
    // A filter applies before grouping; a product score works per row.
    expect(shown({ query: 'rank', table: 'payoffs', by: { product: ['機率', '報酬（元）'] }, order: 'desc', label: '方案', group: '方案', agg: 'sum' }, options())).toBe('甲 → 乙');
    // 等級 1 is A2 (北區 80) and B3 (南區 60): 東區 has no row left, so it is not ranked.
    expect(shown({ query: 'rank', table: 'branches', by, order: 'desc', label: '地區', group: '地區', agg: 'sum', where: [{ column: '等級', op: '==', value: 1 }] }, s)).toBe('北區 → 南區');
  });
  it('rank with a group needs its label to be the group, an aggregate and no tie-break; count needs no score', () => {
    const s = stores(), by = { column: '營收（萬元）' };
    const q = (extra: object) => () => value({ query: 'rank', table: 'branches', by, order: 'desc', label: '地區', group: '地區', agg: 'sum', ...extra } as CaseQuery, s);
    expect(q({ label: '門市' })).toThrow('label is the group');
    expect(q({ agg: undefined })).toThrow('needs an aggregate');
    expect(q({ tieBreak: ['目標（萬元）'] })).toThrow('no tie-break');
    expect(() => value({ query: 'rank', table: 'branches', order: 'desc', label: '門市' } as CaseQuery, s)).toThrow('needs a score');
    expect(() => value({ query: 'rank', table: 'branches', by, order: 'desc', label: '門市', agg: 'sum' } as CaseQuery, s)).toThrow('aggregate needs a group');
  });
  it('totals: the scenario says each group sums to a number (checked by the validator)', () => {
    const c = (s: CaseScenario): CaseLessonContent => ({ scenarios: [s], exercises: [] });
    expect(caseContentProblems(c(options()))).toEqual([]);
    const o = options(), t = o.tables![0];
    const off = { ...o, tables: [{ ...t, rows: t.rows.map(r => r[0] === '乙' && r[1] === '差' ? [...r.slice(0, 2), '0.3', r[3]] : r) }] };
    expect(caseContentProblems(c(off))).toEqual(['scenario options: table payoffs: the total of 機率 for 乙 is 1.1; it must be 1']);
    const whole = { ...o, tables: [{ ...t, totals: [{ column: '機率', equals: '2' }] }] };
    expect(caseContentProblems(c(whole))).toEqual([]);
  });
});

describe('CA7: matrix counts over several values (RACI with A／R)', () => {
  const e = misExercises().find(x => x.id === 'm-raci') as CaseExercise & { kind: 'matrix' };
  const s = resolveScenario(options());
  it('counts any of the listed values in a line; the reference passes', () => {
    expect(checkCaseAnswer(e, s, referenceCaseAnswer(e, s))).toEqual({ ok: true, failures: [] });
    // A and R in two cells keep both rules as well as one A／R does.
    expect(checkCaseAnswer(e, s, { 't-plan|cmo': 'A', 't-plan|pm': 'R', 't-run|cmo': 'AR' }).ok).toBe(true);
  });
  it('two accountable people (A and A／R) break the "exactly one" rule; no one responsible breaks the other', () => {
    expect(checkCaseAnswer(e, s, { 't-plan|cmo': 'AR', 't-plan|pm': 'A', 't-run|cmo': 'A', 't-run|pm': 'R' }).failures)
      .toEqual([{ rule: 'matrix.count', key: 't-plan', message: '「訂定年度行銷預算」不符合「每項工作恰好一個 A（A／R 也算）」：目前 2 個。' }]);
    expect(checkCaseAnswer(e, s, { 't-plan|cmo': 'AR', 't-run|cmo': 'A', 't-run|fin': 'C' }).failures)
      .toEqual([{ rule: 'matrix.count', key: 't-run', message: '「執行社群廣告」不符合「每項工作至少一個 R（A／R 也算）」：目前 0 個。' }]);
  });
  it('the validator names an unknown or repeated value in a list', () => {
    const content = (rules: typeof e.rules): CaseLessonContent => ({ scenarios: [options()], exercises: [{ ...e, rules }] });
    expect(caseContentProblems(content(e.rules))).toEqual([]);
    expect(caseContentProblems(content([{ ...e.rules[0], value: ['A', 'X'] } as typeof e.rules[number], e.rules[1]])))
      .toContain('exercise m-raci: rule "每項工作恰好一個 A（A／R 也算）" counts unknown value X');
    expect(caseContentProblems(content([{ ...e.rules[0], value: [] } as typeof e.rules[number], e.rules[1]])))
      .toContain('exercise m-raci: rule "每項工作恰好一個 A（A／R 也算）" counts a value or a list of distinct values');
  });
});

describe('CA7: the fixture content and its validation', () => {
  it('passes the validator, and every exercise\'s reference answer passes its own check', () => {
    const c = misContent();
    expect(caseContentProblems(c)).toEqual([]);
    for (const e of c.exercises) {
      const s = resolveScenario(c.scenarios.find(x => x.id === e.scenario)!);
      expect(checkCaseAnswer(e, s, referenceCaseAnswer(e, s)).ok, e.id).toBe(true);
    }
  });
  it('reports bad derived columns, exercises on shown columns, and a query on a table whose columns are not computed', () => {
    const c = misContent(), m = c.scenarios.find(s => s.id === 'months')!;
    const with_ = (s: CaseScenario, exercises: CaseExercise[] = []): string[] => caseContentProblems({ scenarios: [s], exercises });
    const t = m.tables![0];
    const derive = (d: DerivedColumn[]) => ({ ...m, charts: [], tables: [{ ...t, derive: d }] });
    expect(with_(derive([{ name: 'x', op: 'div', a: { column: '營收（萬元）' }, b: { value: '0' }, decimals: 1 }])))
      .toEqual(['scenario months: table monthly: the derived column x divides by zero in row 1']);
    expect(with_(derive([{ name: 'x', op: 'add', a: { column: '營收（萬元）' }, b: { value: '1' }, decimals: 5 }])))
      .toContain('scenario months: table monthly: the derived column x needs 0–4 decimals');
    expect(with_(derive([{ name: 'x', op: 'bin', a: '營收（萬元）', bins: [{ min: '0', label: '低' }, { min: '130', label: '高' }] }])))
      .toContain('scenario months: table monthly: the bins of x go from the largest threshold down, each different');
    expect(with_(derive(Array.from({ length: 7 }, (_, i) => ({ name: `x${i}`, op: 'abs' as const, a: { column: '營收（萬元）' }, decimals: 0 })))))
      .toContain('scenario months: table monthly has 7 derived columns; at most 6');
    expect(with_(derive([{ name: '成本（萬元）', op: 'abs', a: { column: '營收（萬元）' }, decimals: 0 }])))
      .toContain('scenario months: table monthly: the derived column "成本（萬元）" needs a name no other column has');
    const asks = (q: CaseQuery): CaseExercise => ({ id: 'e', title: 't', statement: 's', hints: ['h'], explanation: 'x', scenario: 'months', kind: 'number',
      blank: { id: 'value', label: '值', query: q }, mistakes: [{ answer: { value: '0' }, rule: 'value.wrong', why: 'w' }] });
    expect(with_(m, [asks({ query: 'sum', table: 'monthly', column: '毛利（萬元）' })]))
      .toContain('exercise e: asks about the derived column 毛利（萬元） of table monthly, which the page shows (only hidden derived columns are asked)');
    expect(with_(m, [asks({ query: 'cell', table: 'monthly', column: '月增率（%）', row: 1 })]).join(' ')).toContain('blank');
  });
  it('a rule column needs a complete decision table and one action per row', () => {
    const r = rfm(), segments = r.decisionTables![0];
    const twice = { ...r, decisionTables: [{ ...segments, rules: [...segments.rules, { id: 'G6', when: { r: '1', f: '1' }, then: ['loyal'] }] }] };
    expect(caseContentProblems({ scenarios: [twice], exercises: [] })).toContain('scenario rfm: table members: the derived column 族群 looks up decision table segments, which must be complete and without contradictions');
  });
});
