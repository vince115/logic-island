import { describe, expect, it } from 'vitest';
import { curriculum } from '@/content/curriculum';
import { validateContent, type LessonContent } from '@/content/curriculum/schema';
import { publishProblems } from '@/lib/curriculum/publish-gate';
import { checkCaseAnswer, matchesCaseValue, parseCaseNumber, referenceCaseAnswer, referenceOrder, scenarioOf } from '@/lib/case/check';
import { analyzeDecisionTable, combinations, firstDifference, lookupActions } from '@/lib/case/decision';
import { analyzeFinance } from '@/lib/case/finance';
import { caseQueryValue } from '@/lib/case/query';
import { add, parseDecimal, rat, roundScaled, toDecimal } from '@/lib/case/rational';
import type { CaseExercise, CaseFinance, CaseLessonContent, CaseQuery, CaseScenario, DecisionTable } from '@/lib/case/types';
import { caseContentProblems } from '@/lib/case/validate';
import { campus, caseContent, caseLesson, caseMeta, defects, exercises, finance, methods, slow, stories } from './support/case-fixture';

/*
 * SA-0a: the case-analysis engine, CA1 (classify, order, matrix, value questions over tables), CA2 (decision tables) and
 * CA3 (payback, ROI, NPV). Every number is worked out by hand in tests/support/case-fixture.ts or here. Each exercise
 * kind: its reference answer passes, other right answers pass, and each typical mistake fails on the rule it names.
 */
const ex = <K extends CaseExercise['kind']>(id: string) => exercises().find(e => e.id === id) as CaseExercise & { kind: K };
const content = caseContent();
const check = (e: CaseExercise, answer: Record<string, string>) => checkCaseAnswer(e, scenarioOf(content.scenarios, e), answer);
const rules = (e: CaseExercise, answer: Record<string, string>) => [...new Set(check(e, answer).failures.map(f => f.rule))];
const value = (q: CaseQuery, s: CaseScenario) => caseQueryValue(q, s);

describe('exact numbers and the one rounding rule', () => {
  it('reads decimals exactly and rounds a half toward +∞, as the devops-explorer does', () => {
    expect(parseDecimal('-3.50')).toEqual(rat(-7, 2));
    expect([parseDecimal('1,200'), parseDecimal('1e3'), parseDecimal('')]).toEqual([undefined, undefined, undefined]);
    expect([toDecimal(rat(245, 100), 1), toDecimal(rat(-245, 100), 1), toDecimal(rat(25, 10), 0), toDecimal(rat(-25, 10), 0), toDecimal(rat(-1, 3), 2)]).toEqual(['2.5', '-2.4', '3', '-2', '-0.33']);
    expect(roundScaled(rat(1, 3), 4)).toBe(3333n);
    // 0.1 + 0.2 is exactly 0.3 here (it is not in floating point).
    expect(toDecimal(add(parseDecimal('0.1')!, parseDecimal('0.2')!), 20)).toBe('0.30000000000000000000');
  });
});

describe('CA1: classify (accept, distinct, limits)', () => {
  it('passes the reference and an accepted category; a wrong or missing category names its rule and item', () => {
    const e = ex<'classify'>('x-phases');
    expect(check(e, referenceCaseAnswer(e, campus()))).toEqual({ ok: true, failures: [] });
    expect(check(e, { ...e.answer, w5: 'build' }).ok).toBe(true);
    const wrong = check(e, { ...e.answer, w5: 'design' });
    expect(wrong.failures).toEqual([{ rule: 'classify.category', key: 'w5', message: '「撰寫並執行借書功能的單元測試」不屬於「設計」。' }]);
    expect(check(e, { ...e.answer, w7: '' }).failures).toEqual([{ rule: 'classify.missing', key: 'w7', message: '「修正上線後回報的逾期罰款計算錯誤」還沒有分類。' }]);
    expect(rules(e, { ...e.answer, w1: 'no-such-category' })).toEqual(['classify.missing']);
  });
  it('distinct: a category holds one item at most', () => {
    const e = ex<'classify'>('x-deliverables');
    expect(check(e, e.answer).ok).toBe(true);
    const twice = check(e, { ...e.answer, d2: 'design' });
    expect(twice.failures.map(f => f.rule)).toEqual(['classify.category', 'classify.distinct']);
    expect(twice.failures[1].message).toBe('「設計」放了 2 個項目（「需求規格書」、「系統設計書」）；每個類別最多一個。');
  });
  it('limits: every split that keeps the fixed items and the capacity passes; going over names the total', () => {
    const e = ex<'classify'>('x-moscow');
    expect(check(e, e.answer).ok).toBe(true);
    // S4 may be Must too: 3 + 3 + 2 = 8 ≤ 8 still fits.
    expect(check(e, { ...e.answer, S4: 'must' }).ok).toBe(true);
    expect(check(e, { ...e.answer, S3: 'must' }).failures).toEqual([{ rule: 'classify.limit', key: 'must', message: '「Must」的「估點」合計 11，超過上限 8。' }]);
    // S1 is fixed (no accepted alternative): moving it breaks the category, not the limit.
    expect(rules(e, { ...e.answer, S1: 'should' })).toEqual(['classify.category']);
    // A lower limit is checked the same way.
    const withMin = { ...e, limits: { ...e.limits!, min: { should: 6 } } };
    expect(check(withMin, e.answer).failures).toEqual([{ rule: 'classify.limit', key: 'should', message: '「Should」的「估點」合計 5，少於下限 6。' }]);
  });
});

describe('CA1: order (total and partial)', () => {
  it('a total order: only the reference passes; a pair in the wrong order is named', () => {
    const e = ex<'order'>('x-sdlc');
    expect(referenceOrder(e)).toEqual(['p-plan', 'p-analysis', 'p-design', 'p-build', 'p-test', 'p-deploy']);
    expect(check(e, referenceCaseAnswer(e, campus())).ok).toBe(true);
    expect(check(e, { order: 'p-plan,p-analysis,p-design,p-test,p-build,p-deploy' }).failures)
      .toEqual([{ rule: 'order.before', key: 'p-test', message: '「測試」排在「實作」之前；「實作」要先於「測試」。' }]);
    expect(rules(e, { order: 'p-plan p-plan p-analysis p-design p-build p-test' })).toEqual(['order.missing']);
    expect(check(e, { order: e.items.join(',') }).ok).toBe(false);
  });
  it('a partial order: every one of its 12 linear extensions passes and no other order does', () => {
    const e = ex<'order'>('x-golive');
    const perms = (xs: string[]): string[][] => xs.length <= 1 ? [xs] : xs.flatMap((x, i) => perms([...xs.slice(0, i), ...xs.slice(i + 1)]).map(p => [x, ...p]));
    const keeps = (p: string[]) => e.before.every(([a, b]) => p.indexOf(a) < p.indexOf(b));
    const all = perms(e.items);
    expect(all).toHaveLength(120);
    for (const p of all) expect(check(e, { order: p.join(',') }).ok, p.join()).toBe(keeps(p));
    // switch last; backup before migrate; train and notice anywhere before it: 4! ÷ 2 = 12.
    expect(all.filter(keeps)).toHaveLength(12);
  });
});

describe('CA1: matrix', () => {
  const e = ex<'matrix'>('x-trace');
  it('passes the reference and any other matrix that keeps the rules', () => {
    expect(check(e, e.reference).ok).toBe(true);
    expect(check(e, { ...e.reference, 'R1|D2': 'x', 'R3|T1': 'x' }).ok).toBe(true);
  });
  it('names the rule and the line or cell that breaks it', () => {
    const noTest = Object.fromEntries(Object.entries(e.reference).filter(([k]) => k !== 'R3|T3'));
    expect(check(e, noTest).failures).toEqual([
      { rule: 'matrix.count', key: 'R3', message: '「R3 續借」不符合「每個需求至少有一個測試」：目前 0 個。' },
      { rule: 'matrix.count', key: 'T3', message: '「T3 續借測試」不符合「每個測試都驗證某個需求（沒有孤兒測試）」：目前 0 個。' },
    ]);
    expect(rules(e, { ...e.reference, 'R2|T2': '', 'R2|T1': 'x', 'R1|T2': 'x' })).toEqual(['matrix.cell']);
    // FIX-MATRIX: a cell the learner filled is named; a cell left blank is not (that would say where the answer goes).
    const cellRule = (must: boolean, value: string): typeof e => ({ ...e, rules: [{ rule: 'cell', label: '規則', row: 'R2', column: 'T2', value, must }] });
    expect(check(cellRule(false, 'x'), { 'R2|T2': 'x' }).failures).toEqual([{ rule: 'matrix.cell', key: 'R2|T2', message: expect.stringContaining(' × ') }]);
    expect(check(cellRule(true, 'x'), { 'R2|T2': 'y' }).failures.at(-1)).toEqual({ rule: 'matrix.cell', key: 'R2|T2', message: expect.stringContaining(' × ') });
    const blank = check(cellRule(true, 'x'), {}).failures;
    expect(blank).toEqual([{ rule: 'matrix.cell', key: 'R2', message: expect.stringMatching(/^「R2[^×]*」不符合「規則」。$/) }]);
    expect(rules(e, { ...e.reference, 'R1|D2': 'maybe' })).toEqual(['matrix.value']);
    expect(check(e, {}).ok).toBe(false);
  });
  it('checks a RACI chart: exactly one A and at least one R in each row', () => {
    const raci: CaseExercise = { id: 'raci', title: 'RACI', statement: 's', hints: ['h'], explanation: 'e', scenario: 'stories', kind: 'matrix',
      rows: [{ id: 'plan', label: '排定版本' }, { id: 'test', label: '驗收測試' }], columns: [{ id: 'po', label: '產品負責人' }, { id: 'dev', label: '開發者' }, { id: 'qa', label: '測試人員' }],
      values: ['R', 'A', 'C', 'I'].map(id => ({ id, label: id })),
      rules: [{ rule: 'count', label: '每項工作恰好一個 A', per: 'row', value: 'A', min: 1, max: 1 }, { rule: 'count', label: '每項工作至少一個 R', per: 'row', value: 'R', min: 1 }],
      reference: { 'plan|po': 'A', 'plan|dev': 'R', 'test|po': 'A', 'test|qa': 'R', 'test|dev': 'C' }, mistakes: [] };
    expect(checkCaseAnswer(raci, stories(), (raci as { reference: Record<string, string> }).reference).ok).toBe(true);
    expect(checkCaseAnswer(raci, stories(), { 'plan|po': 'A', 'plan|dev': 'A', 'test|po': 'A', 'test|qa': 'R' }).failures.map(f => [f.rule, f.key])).toEqual([['matrix.count', 'plan'], ['matrix.count', 'plan']]);
  });
});

describe('CA1: value questions answered by queries over the tables', () => {
  const d = defects();
  it('computes cell, sum (of a column and of a product), count, select and rank', () => {
    expect(value({ query: 'sum', table: 'found', by: { product: ['缺陷數', '每個缺陷的修正成本（元）'] }, unit: '元' }, d)).toEqual({ type: 'number', value: 60800, decimals: 0, unit: '元' });
    expect(value({ query: 'sum', table: 'found', column: '缺陷數' }, d)).toMatchObject({ value: 27 });
    expect(value({ query: 'count', table: 'found', where: [{ column: '缺陷數', op: '>', value: 5 }] }, d)).toMatchObject({ value: 2 });
    expect(value({ query: 'cell', table: 'found', column: '缺陷數', row: 4 }, d)).toMatchObject({ value: 5 });
    expect(value({ query: 'cell', table: 'found', column: '階段', where: [{ column: '缺陷數', op: '==', value: 10 }] }, d)).toMatchObject({ type: 'text', shown: '實作' });
    expect(value({ query: 'select', table: 'kanban', column: '欄', where: [{ column: '卡片數', op: '>', other: 'WIP 上限' }] }, d)).toMatchObject({ type: 'text', shown: '開發' });
    expect(value({ query: 'rank', table: 'found', by: { product: ['缺陷數', '每個缺陷的修正成本（元）'] }, order: 'desc', label: '階段', position: 1 }, d)).toMatchObject({ shown: '上線後' });
    expect(value({ query: 'rank', table: 'found', by: { column: '缺陷數' }, order: 'asc', label: '階段' }, d)).toMatchObject({ list: ['上線後', '需求', '測試', '設計', '實作'] });
    // A weighted sum: 缺陷數 × 2 + 每個缺陷的修正成本 × 1 → 需求 208, 設計 512, 實作 1220, 測試 3010, 上線後 15004.
    expect(value({ query: 'rank', table: 'found', by: { weights: { 缺陷數: 2, '每個缺陷的修正成本（元）': 1 } }, order: 'asc', label: '階段', position: 2 }, d)).toMatchObject({ shown: '設計' });
  });
  it('keeps a column\'s decimals and matches typed numbers exactly (full-width digits, commas, units)', () => {
    const s: CaseScenario = { id: 's', title: 't', description: 'd', tables: [{ id: 't', title: 't', head: ['項', '金額'], rows: [['a', '1.25'], ['b', '2']], numeric: ['金額'] }] };
    const v = value({ query: 'sum', table: 't', column: '金額', unit: '萬元' }, s);
    expect(v).toEqual({ type: 'number', value: 3.25, decimals: 2, unit: '萬元' });
    expect(['3.25', '３.２５', '3.250', '3.25 萬元'].map(t => matchesCaseValue(v, t))).toEqual([true, true, true, true]);
    expect(['3.2', '3.3', '3'].map(t => matchesCaseValue(v, t))).toEqual([false, false, false]);
    expect([parseCaseNumber('60,800 元'), parseCaseNumber('15.4%'), parseCaseNumber('2.5 年'), parseCaseNumber('很多')]).toEqual([60800, 15.4, 2.5, undefined]);
    const list = value({ query: 'select', table: 'found', column: '階段', where: [{ column: '每個缺陷的修正成本（元）', op: '>=', value: 1200 }] }, defects());
    expect(['實作、測試、上線後', '上線後, 實作, 測試', '測試 實作 上線後', '實作、測試'].map(t => matchesCaseValue(list, t))).toEqual([true, true, true, false]);
  });
  it('reads the Unicode minus (U+2212) the tables print, and the full-width minus (U+FF0D), as a minus sign (SA-1)', () => {
    expect([parseCaseNumber('−20000'), parseCaseNumber('－20,000 元'), parseCaseNumber('-20000'), parseCaseNumber('− 3.5 %')]).toEqual([-20000, -20000, -20000, -3.5]);
    const v = { type: 'number' as const, value: -87.5, decimals: 1, unit: '元' };
    expect(['−87.5', '－87.5', '-87.5 元', '−87.50', '−８７.５', '87.5', '−87.4'].map(t => matchesCaseValue(v, t))).toEqual([true, true, true, true, true, false, false]);
    // Only as the sign: a minus between or after the digits, or two of them, is still not a number.
    expect([parseCaseNumber('20−5'), parseCaseNumber('5−'), parseCaseNumber('−−5'), parseCaseNumber('−')]).toEqual([undefined, undefined, undefined, undefined]);
    // Through the check: a cumulative cash flow typed with either minus passes, as the hyphen-minus does.
    const e = exercises().find(x => x.id === 'x-feasibility')!;
    for (const minus of ['−', '－', '-']) expect(checkCaseAnswer(e, finance(), { payback: '2.5', roi: '15.4', npv: '8930', cum2: `${minus}20,000 元` }).ok, minus).toBe(true);
  });
  it('refuses a cell that is not exactly one row, a tie at the position asked and text compared by size', () => {
    expect(() => value({ query: 'cell', table: 'found', column: '缺陷數', where: [{ column: '缺陷數', op: '>', value: 4 }] }, d)).toThrow('selects 3 rows; it needs exactly one');
    const tied: CaseScenario = { ...d, tables: [{ ...d.tables![0], rows: [...d.tables![0].rows, ['驗收', '10', '100']] }] };
    expect(() => value({ query: 'rank', table: 'found', by: { column: '缺陷數' }, order: 'desc', label: '階段', position: 1 }, tied)).toThrow('ties at position 1');
    expect(value({ query: 'rank', table: 'found', by: { column: '缺陷數' }, order: 'desc', label: '階段', position: 1, tieBreak: ['每個缺陷的修正成本（元）'] }, tied)).toMatchObject({ shown: '實作' });
    expect(() => value({ query: 'rank', table: 'found', by: { column: '缺陷數' }, order: 'desc', label: '階段' }, tied)).toThrow('ties at positions 1 and 2');
    expect(() => value({ query: 'count', table: 'found', where: [{ column: '階段', op: '>', value: '設計' }] }, d)).toThrow('uses == or != only');
    expect(() => value({ query: 'sum', table: 'nope', column: '缺陷數' }, d)).toThrow('no table nope');
  });
  it('checks number, field, choice and table exercises: reference passes, each mistake fails on its rule', () => {
    for (const id of ['x-total-cost', 'x-costliest', 'x-counts', 'x-most', 'x-method', 'x-feasibility', 'x-never']) {
      const e = ex(id), s = scenarioOf(content.scenarios, e);
      expect(check(e, referenceCaseAnswer(e, s)).ok, id).toBe(true);
      for (const m of e.mistakes) expect(rules(e, m.answer), `${id}: ${m.why}`).toContain(m.rule);
    }
    expect(referenceCaseAnswer(ex('x-counts'), defects())).toEqual({ many: '2', test: '5', pricey: '實作、測試、上線後', wip: '開發' });
    expect(check(ex('x-total-cost'), { value: '' }).failures).toEqual([{ rule: 'value.missing', key: 'value', message: '還沒有填「各階段的修正成本合計（元）」。' }]);
    expect(check(ex('x-total-cost'), { value: '六萬' }).failures[0]).toMatchObject({ rule: 'value.format', message: '「各階段的修正成本合計（元）」要填一個數字（整數）。' });
    expect(check(ex('x-most'), {}).failures).toEqual([{ rule: 'choice.missing', message: '還沒有選擇答案。' }]);
  });
});

describe('CA2: decision tables', () => {
  const t = methods().decisionTables![0];
  it('expands every combination, the first condition slowest, and finds none uncovered or contradictory', () => {
    expect(combinations(t).map(c => `${c.req}${c.size}${c.reg}`)).toEqual(['是小是', '是小否', '是大是', '是大否', '否小是', '否小否', '否大是', '否大否']);
    const a = analyzeDecisionTable(t);
    expect([a.combinations.length, a.uncovered.length, a.contradictions.length]).toEqual([8, 0, 0]);
    expect(a.combinations.map(c => c.rules.join('+'))).toEqual(['R1', 'R2', 'R1', 'R2', 'R1', 'R3', 'R1', 'R4']);
    expect(['combinations', 'rules', 'uncovered', 'contradictions'].map(metric => value({ query: 'decision', table: 'choose', metric } as CaseQuery, methods()))).toMatchObject([{ value: 8 }, { value: 4 }, { value: 0 }, { value: 0 }]);
  });
  it('looks up the actions of a combination; an uncovered or contradictory one cannot be looked up', () => {
    expect(lookupActions(t, { req: '否', size: '小', reg: '否' })).toEqual(['scrum']);
    expect(value({ query: 'rule', table: 'choose', when: { req: '是', size: '大', reg: '是' } }, methods())).toMatchObject({ value: 'v', shown: 'V 模型' });
    const gap: DecisionTable = { ...t, rules: t.rules.filter(r => r.id !== 'R4') };
    expect(analyzeDecisionTable(gap).uncovered.map(c => c.combo)).toEqual([{ req: '否', size: '大', reg: '否' }]);
    expect(() => lookupActions(gap, { req: '否', size: '大', reg: '否' })).toThrow('no rule covers 「需求穩定」是「否」、「團隊規模」是「大」、「法規要求嚴格」是「否」');
    const clash: DecisionTable = { ...t, rules: [...t.rules, { id: 'R5', when: { size: '小' }, then: ['scrum'] }] };
    expect(analyzeDecisionTable(clash).contradictions.map(c => c.rules.join('+'))).toEqual(['R1+R5', 'R2+R5', 'R1+R5']);
    expect(() => lookupActions(clash, { req: '是', size: '小', reg: '是' })).toThrow('rules R1, R5 contradict');
    expect(() => lookupActions(t, { req: '否', size: '小' })).toThrow('needs one of 是, 否 for reg');
  });
  it('treats equivalent tables written differently as the same policy', () => {
    const merged: DecisionTable = { ...t, rules: [{ id: 'A', when: { reg: '是' }, then: ['v'] }, { id: 'B', when: { reg: '否', size: '大' }, then: ['iter'] },
      { id: 'C', when: { req: '是', size: '小', reg: '否' }, then: ['iter'] }, { id: 'D', when: { req: '否', size: '小', reg: '否' }, then: ['scrum'] }] };
    expect(firstDifference(t, merged)).toBeUndefined();
    expect(firstDifference(t, { ...merged, rules: merged.rules.map(r => r.id === 'D' ? { ...r, then: ['iter'] } : r) })?.combo).toEqual({ req: '否', size: '小', reg: '否' });
  });
  it('checks the decision-table exercise: complete, without contradiction and the same policy; the message never gives the action', () => {
    const e = ex<'decision-table'>('x-complete');
    expect(referenceCaseAnswer(e, methods())).toEqual({ 'R3.req': '否', 'R3.size': '小', 'R3.reg': '否', 'R3.v': 'no', 'R3.scrum': 'yes', 'R3.iter': 'no', 'R4.size': '大' });
    expect(check(e, referenceCaseAnswer(e, methods())).ok).toBe(true);
    const [contradiction, incomplete, differs, missing] = e.mistakes.map(m => check(e, m.answer).failures);
    expect(contradiction).toEqual([{ rule: 'decision.contradiction', message: '規則 R3、R4 都涵蓋 「需求穩定」是「否」、「團隊規模」是「大」、「法規要求嚴格」是「否」，動作卻不同。' }]);
    expect(incomplete.map(f => f.rule)).toEqual(['decision.incomplete', 'decision.contradiction']);
    expect(incomplete[0].message).toBe('沒有任何規則涵蓋這個組合：「需求穩定」是「否」、「團隊規模」是「大」、「法規要求嚴格」是「否」。');
    expect(differs).toEqual([{ rule: 'decision.differs', message: '「需求穩定」是「否」、「團隊規模」是「小」、「法規要求嚴格」是「否」 時的動作和政策不同。' }]);
    expect(differs[0].message).not.toMatch(/Scrum|迭代/);
    expect(missing.map(f => f.key)).toEqual(['R3.reg', 'R3.v', 'R3.scrum', 'R3.iter']);
    expect(new Set(missing.map(f => f.rule))).toEqual(new Set(['decision.missing']));
  });
});

describe('CA3: payback, ROI and NPV (§6.4)', () => {
  const f = finance().finance!;
  const v = (metric: string, year?: number, s = finance()) => value({ query: 'finance', metric, year } as CaseQuery, s);
  /** NPV by another route: one fraction over (10000 + r)^T, in BigInt, rounded half up. */
  function npvCrossCheck(x: CaseFinance): bigint {
    const D = 10000n + BigInt(x.rateBasisPoints), T = BigInt(x.years.length - 1);
    const num = x.years.reduce((acc, y, t) => acc + BigInt(y.benefit - y.cost) * 10000n ** BigInt(t) * D ** (T - BigInt(t)), 0n), den = D ** T;
    const twice = 2n * num + den, q = twice / (2n * den);
    return twice % (2n * den) !== 0n && twice < 0n ? q - 1n : q;
  }
  it('works out the hand-checked case: payback 2.5 years, ROI 15.4%, NPV 8,930 元', () => {
    const a = analyzeFinance(f);
    expect(a.net.map(n => toDecimal(n, 0))).toEqual(['-100000', '40000', '40000', '40000']);
    expect(a.cumulative.map(n => toDecimal(n, 0))).toEqual(['-100000', '-60000', '-20000', '20000']);
    expect([v('payback'), v('roi'), v('npv')]).toEqual([{ type: 'number', value: 2.5, decimals: 1, unit: '年' }, { type: 'number', value: 15.4, decimals: 1, unit: '%' }, { type: 'number', value: 8930, decimals: 0, unit: '元' }]);
    // 40,000 ÷ 1.05 = 38,095.238095…, ÷ 1.1025 = 36,281.179138…, ÷ 1.157625 = 34,553.503941…; −100,000 + 108,929.921175… .
    expect(toDecimal(a.npv, 6)).toBe('8929.921175');
    expect([v('discounted', 1).value, v('net', 2).value, v('cumulative', 2).value, v('total-cost').value, v('total-benefit').value]).toEqual([38095, 40000, -20000, 130000, 150000]);
    expect(npvCrossCheck(f)).toBe(8930n);
    expect(() => v('net')).toThrow('net needs a year of the cash flows (0…3)');
  });
  it('agrees with the independent BigInt computation on many cash flows', () => {
    let seed = 7;
    const next = () => (seed = (seed * 1103515245 + 12345) % 2147483648);
    for (let i = 0; i < 200; i++) {
      const x: CaseFinance = { rateBasisPoints: next() % 5001, years: Array.from({ length: 2 + next() % 10 }, () => ({ cost: next() % 1_000_000, benefit: next() % 1_000_000 })) };
      expect(roundScaled(analyzeFinance(x).npv, 0), JSON.stringify(x)).toBe(npvCrossCheck(x));
    }
  });
  it('rounds a half toward +∞ (once, when shown), and handles never paying back and paying back at year 0', () => {
    // ROI exactly 12.25% → 12.3; −12.25% → −12.2.
    const roi = (benefit: number) => v('roi', undefined, { ...finance(), finance: { rateBasisPoints: 0, years: [{ cost: 10000, benefit: 0 }, { cost: 0, benefit }] } }).value;
    expect([roi(11225), roi(8775)]).toEqual([12.3, -12.2]);
    // NPV exactly −87.5 and 2.5 at 28%: 16 ÷ 1.28 = 12.5.
    const npv = (cost: number) => v('npv', undefined, { ...finance(), finance: { rateBasisPoints: 2800, years: [{ cost, benefit: 0 }, { cost: 0, benefit: 16 }] } }).value;
    expect([npv(100), npv(10)]).toEqual([-87, 3]);
    expect(v('payback', undefined, slow())).toMatchObject({ type: 'text', shown: '期間內無法回收' });
    expect(matchesCaseValue(v('payback', undefined, slow()), '無法回收')).toBe(true);
    expect(v('payback', undefined, { ...finance(), finance: { rateBasisPoints: 500, years: [{ cost: 0, benefit: 0 }, { cost: 0, benefit: 10 }] } }).value).toBe(0);
    // A payback with a long fraction: 2 + 1 ÷ 3 = 2.333… → 2.3.
    expect(v('payback', undefined, { ...finance(), finance: { rateBasisPoints: 0, years: [{ cost: 7, benefit: 0 }, { cost: 0, benefit: 3 }, { cost: 0, benefit: 3 }, { cost: 0, benefit: 3 }] } }).value).toBe(2.3);
    expect(() => v('roi', undefined, { ...finance(), finance: { rateBasisPoints: 0, years: [{ cost: 0, benefit: 1 }, { cost: 0, benefit: 1 }] } })).toThrow('ROI needs a cost');
  });
});

describe('validation (caseContentProblems, through validateContent with the lesson id)', () => {
  const meta = caseMeta();
  const broken = (edit: (c: CaseLessonContent) => void): string[] => { const c = caseContent(); edit(c); return validateContent(meta, { ...caseLesson(), cases: c }, curriculum.visualizations); };
  const x = (c: CaseLessonContent, id: string) => c.exercises.find(e => e.id === id)!;
  it('passes the fixture lesson, which uses every exercise kind, through validateContent and the publish gate', () => {
    expect(caseContentProblems(caseContent())).toEqual([]);
    expect(validateContent(meta, caseLesson(), curriculum.visualizations)).toEqual([]);
    expect(publishProblems(meta, caseLesson())).toEqual([]);
    expect(new Set(exercises().map(e => e.kind))).toEqual(new Set(['classify', 'order', 'matrix', 'number', 'field', 'table', 'choice', 'decision-table']));
  });
  it('reports a reference answer that fails and a typical mistake that passes or fails on another rule', () => {
    expect(broken(c => { (x(c, 'x-phases') as { answer: Record<string, string> }).answer.w5 = 'nope'; })).toContain('SA03: exercise x-phases: item w5 needs a category in answer');
    expect(broken(c => { (x(c, 'x-moscow') as { limits: { max: Record<string, number> } }).limits.max.must = 5; }))
      .toContain('SA03: exercise x-moscow: the reference answer fails its own check: classify.limit 「Must」的「估點」合計 6，超過上限 5。');
    expect(broken(c => { x(c, 'x-sdlc').mistakes[0].answer = { order: 'p-plan,p-analysis,p-design,p-build,p-test,p-deploy' }; }))
      .toContain('SA03: exercise x-sdlc: the typical mistake "先測試再實作：沒有程式可以測。" passes the check');
    expect(broken(c => { x(c, 'x-total-cost').mistakes[0].rule = 'value.format'; }))
      .toContain('SA03: exercise x-total-cost: the typical mistake "只把每個缺陷的成本加起來，沒有乘上缺陷數。" fails on value.wrong, not on value.format');
    expect(broken(c => { x(c, 'x-most').mistakes[0].answer = { value: '3' }; })).toContain('SA03: exercise x-most: the typical mistake "上線後的修正最貴，不是缺陷最多。" answers value, which the exercise does not ask');
    expect(broken(c => { x(c, 'x-trace').mistakes = []; })).toContain('SA03: exercise x-trace: needs at least one typical mistake (it shows the check rejects it)');
  });
  it('reports data that cannot answer: a choice with two right options, a cycle, a starting order or empty matrix that passes', () => {
    expect(broken(c => { (x(c, 'x-most') as { options: { value: string; label: string }[] }).options[1] = { value: '實作', label: '實作階段' }; }))
      .toContain('SA03: exercise x-most: the data (實作) makes "實作", "實作階段" right; exactly one option must be');
    expect(broken(c => { (x(c, 'x-golive') as { before: [string, string][] }).before.push(['g-switch', 'g-backup']); })).toContain('SA03: exercise x-golive: the before pairs form a cycle');
    expect(broken(c => { (x(c, 'x-golive') as { items: string[] }).items = ['g-backup', 'g-train', 'g-notice', 'g-migrate', 'g-switch']; })).toContain('SA03: exercise x-golive: the starting order already keeps every pair');
    expect(broken(c => { (x(c, 'x-trace') as { rules: unknown[] }).rules = [{ rule: 'count', label: '最多一個', per: 'row', value: 'x', max: 1 }]; }))
      .toContain('SA03: exercise x-trace: an empty matrix already keeps every rule');
    expect(broken(c => { (x(c, 'x-costliest') as { blank: { query: CaseQuery } }).blank.query = { query: 'rank', table: 'found', by: { column: '缺陷數' }, order: 'desc', label: '階段', position: 9 }; }))
      .toContain('SA03: exercise x-costliest: blank value: the ranking of found has no position 9');
    expect(broken(c => { (x(c, 'x-never') as { kind: string }).kind = 'number'; })).toContain('SA03: exercise x-never: blank value: a number exercise asks for a number (this one is 期間內無法回收)');
  });
  it('reports scenarios that are ragged, not numeric or too large, decision tables that are wrong, and answers a worked example shows', () => {
    expect(broken(c => { c.scenarios[2].tables![0].rows[0] = ['需求', '4']; })).toContain('SA03: scenario defects: table found is ragged');
    expect(broken(c => { c.scenarios[2].tables![0].rows[0][1] = '四'; })).toContain('SA03: scenario defects: table found: 四 in 缺陷數 is not a number with at most 4 decimals and a magnitude up to 10000000000');
    expect(broken(c => { c.scenarios[3].decisionTables![0].rules[0].when.reg = '也許'; })).toContain('SA03: scenario methods: decision table choose: rule R1: 也許 is not a value of reg');
    expect(broken(c => { c.scenarios[3].decisionTables![0].conditions.push(...['a', 'b', 'c', 'd'].map(id => ({ id, label: id, values: ['1', '2', '3'] }))); }))
      .toEqual(expect.arrayContaining(['SA03: scenario methods: decision table choose: needs 1–6 conditions', 'SA03: scenario methods: decision table choose: has 648 combinations; at most 256']));
    expect(broken(c => { c.scenarios[3].decisionTables![0].rules.pop(); })).toContain('SA03: exercise x-complete: the policy\'s table choose must be complete and without contradictions');
    expect(broken(c => { c.scenarios[3].decisionTables![0].expand = true; })).toEqual(expect.arrayContaining(['SA03: scenario methods: decision table choose is an exercise\'s, so it cannot expand its combinations',
      'SA03: exercise x-method: asks about decision table choose, whose expanded combinations show the answer']));
    expect(broken(c => { c.scenarios[4].finance!.worked = true; })).toContain('SA03: exercise x-feasibility: asks about the cash flows of scenario finance, whose worked example shows the answers');
    expect(broken(c => { c.scenarios[4].finance!.years[1].cost = 1.5; })).toContain('SA03: scenario finance: finance: year 1 cost is whole 元 from 0 to 10000000000');
    expect(broken(c => { c.scenarios[4].finance!.rateBasisPoints = 6000; })).toContain('SA03: scenario finance: finance: the rate is whole basis points 0–5000');
    expect(broken(c => { c.exercises[0].scenario = 'nowhere'; })).toContain('SA03: exercise x-phases: names unknown scenario nowhere');
  });
  it('counts scenarios as examples and case exercises as exercises; each scenario must be shown', () => {
    const hidden: LessonContent = { ...caseLesson(), sections: caseLesson().sections.map(s => ({ ...s, blocks: s.blocks.filter(b => !(b.type === 'example' && b.id === 'slow')) })) };
    expect(validateContent(meta, hidden, curriculum.visualizations)).toContain('SA03: example slow is never shown');
    const none: LessonContent = { ...caseLesson(), cases: { ...caseContent(), exercises: [] } };
    expect(validateContent(meta, none, curriculum.visualizations)).toContain('SA03: needs at least one exercise');
    const few: LessonContent = { ...caseLesson(), cases: { scenarios: caseContent().scenarios.slice(0, 2), exercises: [] }, sections: caseLesson().sections.map(s => ({ ...s, blocks: s.blocks.filter(b => b.type !== 'example' || ['campus', 'stories'].includes(b.id)) })) };
    expect(validateContent(meta, few, curriculum.visualizations)).toContain('SA03: needs at least 3 examples');
  });
});
