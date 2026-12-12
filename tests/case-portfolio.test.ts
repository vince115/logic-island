import { describe, expect, it } from 'vitest';
import { checkCaseAnswer, referenceCaseAnswer } from '@/lib/case/check';
import { resolveScenario } from '@/lib/case/derive';
import { analyzeFinance } from '@/lib/case/finance';
import { analyzePortfolio, portfolioTotals } from '@/lib/case/portfolio';
import { caseQueryValue } from '@/lib/case/query';
import { toDecimal } from '@/lib/case/rational';
import { CASE_LIMITS, type CaseAnswer, type CaseCashFlow, type CaseExercise, type CaseFinance, type CaseLessonContent, type CaseQuery, type CaseScenario } from '@/lib/case/types';
import { caseContentProblems } from '@/lib/case/validate';

/*
 * MIS-4b CA11: investment portfolios and several cash flows in one scenario (docs/curriculum/MIS0_CASE_ANALYSIS_CAPABILITY.md
 * §5.5, §19.3). The portfolio numbers are §5.5's hand-worked example: budget 1,000; A 400/50, B 300/40, C 500/60, D 200/20,
 * E 300/35 → A, B, E (value 125, the only best); with D mandatory → B, C, D (value 120).
 */
type Portfolio = CaseExercise & { kind: 'portfolio' };

const PROJECTS: [string, number, number][] = [['A', 400, 50], ['B', 300, 40], ['C', 500, 60], ['D', 200, 20], ['E', 300, 35]];
function scenario(rows = PROJECTS): CaseScenario {
  return {
    id: 's', title: '五個 IT 專案', description: '每個專案的成本與價值。',
    cards: rows.map(([id]) => ({ id, text: `專案 ${id}` })),
    tables: [{ id: 'projects', title: '專案', head: ['專案', '成本', '價值'], numeric: ['成本', '價值'], rows: rows.map(([id, c, v]) => [id, String(c), String(v)]) }],
  };
}
function exercise(over: Partial<Portfolio> = {}, rows = PROJECTS): Portfolio {
  return {
    id: 'x', title: '排出投資組合', statement: '在預算內選出價值最高的組合。', hints: ['先算每個組合的成本。'], explanation: '列舉所有組合。',
    scenario: 's', kind: 'portfolio', items: rows.map(([id]) => id), table: 'projects', match: '專案', cost: '成本', value: { column: '價值' }, budget: '1000',
    mistakes: [{ answer: { A: 'yes', B: 'yes', C: 'yes' }, rule: 'portfolio.budget', why: '超過預算。' }], ...over,
  };
}
const pick = (...ids: string[]): CaseAnswer => Object.fromEntries(ids.map(id => [id, 'yes']));
const check = (e: Portfolio, answer: CaseAnswer, s = scenario()) => checkCaseAnswer(e, s, answer);
const rules = (e: Portfolio, answer: CaseAnswer, s = scenario()) => check(e, answer, s).failures.map(f => f.rule);
const chosen = (a: CaseAnswer) => Object.keys(a).filter(k => a[k] === 'yes').sort();

describe('the best portfolio, by hand (§5.5)', () => {
  it('budget 1,000: A, B and E, value 125, the only best', () => {
    const e = exercise(), a = analyzePortfolio(e, scenario());
    expect([toDecimal(a.best!, 0), a.optimal.length, a.optimal[0]]).toEqual(['125', 1, ['A', 'B', 'E']]);
    expect(chosen(referenceCaseAnswer(e, scenario()))).toEqual(['A', 'B', 'E']);
    expect(check(e, pick('A', 'B', 'E')).ok).toBe(true);
  });
  it('with D mandatory the best becomes B, C and D, value 120', () => {
    const e = exercise({ mandatory: ['D'] }), a = analyzePortfolio(e, scenario());
    expect([toDecimal(a.best!, 0), a.optimal]).toEqual(['120', [['B', 'C', 'D']]]);
    expect(check(e, pick('B', 'C', 'D')).ok).toBe(true);
    expect(rules(e, pick('A', 'B', 'E'))).toEqual(['portfolio.mandatory']);
  });
  it('over the budget: the totals are named, not the items to drop', () => {
    const r = check(exercise(), pick('A', 'B', 'C'));
    expect(r.failures.map(f => [f.rule, f.message])).toEqual([['portfolio.budget', '成本合計 1,200，超過預算 1,000。']]);
  });
  it('within every condition but not the best: says a better one exists, never which', () => {
    const r = check(exercise(), pick('A', 'B', 'D'));
    expect(r.failures.map(f => f.rule)).toEqual(['portfolio.optimal']);
    expect(r.failures[0].message).toBe('符合所有條件，價值合計 110；還有符合條件、價值更高的組合。');
    for (const id of ['A', 'B', 'C', 'D', 'E']) expect(r.failures[0].message).not.toContain(`專案 ${id}`);
  });
  it('choosing nothing fails', () => {
    expect(rules(exercise(), {})).toEqual(['portfolio.optimal']);
  });
  it('every portfolio with the best value passes (ties)', () => {
    const rows: [string, number, number][] = [['A', 400, 50], ['B', 300, 40], ['C', 300, 40]];
    const e = exercise({ budget: '700', mistakes: [{ answer: pick('B', 'C'), rule: 'portfolio.optimal', why: '價值較低。' }] }, rows), s = scenario(rows);
    expect(analyzePortfolio(e, s).optimal).toEqual([['A', 'B'], ['A', 'C']]);
    expect([check(e, pick('A', 'B'), s).ok, check(e, pick('A', 'C'), s).ok, check(e, pick('B', 'C'), s).ok]).toEqual([true, true, false]);
  });
});

describe('the conditions, in order', () => {
  it('requires: choosing C needs D too', () => {
    const e = exercise({ requires: [['C', 'D']] });
    expect(rules(e, pick('B', 'C'))).toEqual(['portfolio.requires']);
    expect(check(e, pick('B', 'C')).failures[0].message).toBe('選了「專案 C」就要一起投資「專案 D」。');
    // A, B and E do not choose C, so the condition does not apply and they are still the best.
    expect(check(e, pick('A', 'B', 'E')).ok).toBe(true);
  });
  it('requires changes the best: with A needing D, A, B and E is out and B, C, D (120) is the best', () => {
    // With A: A, D and B (900, 110) at most; without A: B, C, D (1,000, 120) beats C, D, E (1,000, 115).
    const e = exercise({ requires: [['A', 'D']] });
    expect(analyzePortfolio(e, scenario()).optimal).toEqual([['B', 'C', 'D']]);
    expect(rules(e, pick('A', 'B', 'E'))).toEqual(['portfolio.requires']);
  });
  it('excludes: A and B at most one of them', () => {
    const e = exercise({ excludes: [['A', 'B']] });
    expect(rules(e, pick('A', 'B', 'E'))).toEqual(['portfolio.excludes']);
    expect(check(e, pick('A', 'B', 'E')).failures[0].message).toBe('「專案 A」和「專案 B」互斥，最多投資一個。');
    // Without A and B together: B, C, D (1,000, 120) beats C, D, E (1,000, 115) and A, C (900, 110).
    expect(analyzePortfolio(e, scenario()).optimal).toEqual([['B', 'C', 'D']]);
  });
  it('several broken conditions are all named; optimality only when every condition holds', () => {
    const e = exercise({ mandatory: ['D'], excludes: [['A', 'B']] });
    expect(rules(e, pick('A', 'B', 'C'))).toEqual(['portfolio.mandatory', 'portfolio.excludes', 'portfolio.budget']);
  });
  it('totals for the board: cost, value and budget of the current choice', () => {
    expect(portfolioTotals(exercise(), scenario(), pick('A', 'B'))).toEqual({ cost: '700', value: '90', budget: '1000', over: false });
    expect(portfolioTotals(exercise(), scenario(), pick('A', 'B', 'C')).over).toBe(true);
  });
  it('the value may be a score: a weighted sum of two columns', () => {
    const s: CaseScenario = { ...scenario(), tables: [{ id: 'projects', title: '專案', head: ['專案', '成本', '效益', '策略'], numeric: ['成本', '效益', '策略'],
      rows: [['A', '400', '5', '3'], ['B', '300', '4', '1'], ['C', '500', '6', '2'], ['D', '200', '2', '2'], ['E', '300', '3', '1']] }] };
    const e = exercise({ value: { weights: { 效益: 2, 策略: 3 } } });
    // A 19, B 11, C 18, D 10, E 9 within 1,000: A, B, D (900, 40) beats A, B, E (1,000, 39) and C, D, E (1,000, 37).
    expect(analyzePortfolio(e, s).optimal).toEqual([['A', 'B', 'D']]);
  });
  it('twelve items, 4,096 portfolios, are checked well within the 5 s test limit', () => {
    const rows = Array.from({ length: CASE_LIMITS.portfolioItems }, (_, i): [string, number, number] => [`P${i + 1}`, 100 + 37 * i, 10 + ((i * 7) % 13)]);
    const e = exercise({ budget: '2000', requires: [['P1', 'P2']], excludes: [['P3', 'P4']] }, rows), s = scenario(rows);
    const start = performance.now();
    for (let i = 0; i < 20; i++) analyzePortfolio(e, s);
    expect(performance.now() - start).toBeLessThan(2000);
    expect(check(e, referenceCaseAnswer(e, s), s).ok).toBe(true);
  });
});

describe('the validator', () => {
  const content = (e: Portfolio, s = scenario()): CaseLessonContent => ({ scenarios: [s], exercises: [e] });
  it('a sound portfolio exercise has no problems', () => {
    expect(caseContentProblems(content(exercise()))).toEqual([]);
  });
  it('needs a feasible portfolio, and choosing nothing must fail', () => {
    expect(caseContentProblems(content(exercise({ mandatory: ['A', 'C', 'D'] })))).toContainEqual(expect.stringMatching(/no portfolio keeps every condition/));
    expect(caseContentProblems(content(exercise({ mandatory: ['A'], excludes: [['A', 'B'], ['B', 'A']] })))).toContainEqual(expect.stringMatching(/repeats a pair/));
    const zero: [string, number, number][] = [['A', 400, 0], ['B', 300, 0]];
    expect(caseContentProblems(content(exercise({ budget: '1000', mistakes: [{ answer: pick('A'), rule: 'portfolio.optimal', why: 'x' }] }, zero), scenario(zero))))
      .toContainEqual(expect.stringMatching(/choosing nothing already passes/));
  });
  it('mandatory items that exclude each other leave no feasible portfolio', () => {
    expect(caseContentProblems(content(exercise({ mandatory: ['A', 'B'], excludes: [['A', 'B']] })))).toContainEqual(expect.stringMatching(/no portfolio keeps every condition/));
  });
  it('items, rows and columns must exist; at most twelve items; one row each', () => {
    expect(caseContentProblems(content(exercise({ items: ['A', 'B', 'Z'] })))).toContainEqual(expect.stringMatching(/item Z is not a card/));
    expect(caseContentProblems(content(exercise({ cost: '費用' })))).toContainEqual(expect.stringMatching(/no column 費用/));
    expect(caseContentProblems(content(exercise({ requires: [['A', 'Z']] })))).toContainEqual(expect.stringMatching(/names an unknown item/));
    expect(caseContentProblems(content(exercise({ budget: '一千' })))).toContainEqual(expect.stringMatching(/budget/));
    const many = Array.from({ length: 13 }, (_, i): [string, number, number] => [`P${i}`, 100, 10]);
    expect(caseContentProblems(content(exercise({}, many), scenario(many)))).toContainEqual(expect.stringMatching(/2–12 distinct items/));
    const twice = scenario(); twice.tables![0].rows.push(['A', '1', '1']);
    expect(caseContentProblems(content(exercise(), twice))).toContainEqual(expect.stringMatching(/item A needs exactly one row/));
  });
  it('a typical mistake must fail on the rule it names', () => {
    expect(caseContentProblems(content(exercise({ mistakes: [{ answer: pick('A', 'B', 'C'), rule: 'portfolio.optimal', why: 'x' }] }))))
      .toContainEqual(expect.stringMatching(/fails on portfolio.budget, not on portfolio.optimal/));
  });
});

describe('several cash flows in one scenario (CA3 for each)', () => {
  const flows: CaseCashFlow[] = [
    { id: 'crm', label: 'CRM 升級', rateBasisPoints: 500, years: [{ cost: 1_000_000, benefit: 0 }, { cost: 100_000, benefit: 500_000 }, { cost: 100_000, benefit: 600_000 }, { cost: 100_000, benefit: 600_000 }] },
    { id: 'erp', label: 'ERP 模組', rateBasisPoints: 500, years: [{ cost: 2_000_000, benefit: 0 }, { cost: 200_000, benefit: 700_000 }, { cost: 200_000, benefit: 800_000 }, { cost: 200_000, benefit: 900_000 }] },
    { id: 'old', label: '舊系統延用', rateBasisPoints: 800, years: [{ cost: 300_000, benefit: 0 }, { cost: 50_000, benefit: 100_000 }] },
  ];
  const many: CaseScenario = { id: 's', title: '三個方案', description: '每個方案的現金流量。', cashFlows: flows,
    tables: [{ id: 'plans', title: '方案', head: ['方案', '現金流量'], rows: flows.map(f => [f.label, f.id]),
      derive: [{ name: 'NPV', op: 'finance', flow: '現金流量', metric: 'npv', decimals: 0 }, { name: 'ROI', op: 'finance', flow: '現金流量', metric: 'roi', decimals: 1 }] }] };
  const single = (f: CaseFinance): CaseScenario => ({ id: 's', title: 't', description: 'd', finance: { rateBasisPoints: f.rateBasisPoints, years: f.years } });
  const value = (q: CaseQuery, s: CaseScenario) => { const v = caseQueryValue(q, resolveScenario(s)); return v.type === 'text' ? v.shown : v.value; };
  it('each metric of a flow equals CA3 on that flow alone', () => {
    for (const f of flows) for (const metric of ['npv', 'roi', 'payback', 'total-cost', 'total-benefit'] as const) {
      if (metric === 'payback' && f.id === 'old') continue;
      expect(value({ query: 'finance', metric, flow: f.id }, many), `${f.id} ${metric}`).toEqual(value({ query: 'finance', metric }, single(f)));
    }
    for (const metric of ['net', 'cumulative', 'discounted'] as const)
      expect(value({ query: 'finance', metric, flow: 'erp', year: 2 }, many)).toEqual(value({ query: 'finance', metric, year: 2 }, single(flows[1])));
    expect(value({ query: 'finance', metric: 'payback', flow: 'old' }, many)).toBe(value({ query: 'finance', metric: 'payback' }, single(flows[2])));
  });
  it('with several flows a finance query must name one', () => {
    expect(() => caseQueryValue({ query: 'finance', metric: 'npv' }, resolveScenario(many))).toThrow(/name one of its cash flows/);
    expect(() => caseQueryValue({ query: 'finance', metric: 'npv', flow: 'nope' }, resolveScenario(many))).toThrow(/no cash flow nope/);
  });
  it('a finance column: each row reads the flow its cell names, rounded once to the column', () => {
    const t = resolveScenario(many).tables![0];
    expect(t.head).toEqual(['方案', '現金流量', 'NPV', 'ROI']);
    for (const [i, f] of flows.entries()) {
      const a = analyzeFinance(f);
      expect(t.rows[i].slice(2)).toEqual([toDecimal(a.npv, 0), toDecimal(a.roi!, 1)]);
    }
    expect(t.numeric).toEqual(['NPV', 'ROI']);
  });
  it('a payback column needs every flow to pay back; a blank flow cell stays blank', () => {
    const payback = { ...many, tables: [{ ...many.tables![0], derive: [{ name: '回收期', op: 'finance' as const, flow: '現金流量', metric: 'payback' as const, decimals: 1 }] }] };
    expect(() => resolveScenario(payback)).toThrow(/never pays back/);
    const blank = { ...payback, tables: [{ ...payback.tables[0], rows: [['CRM 升級', 'crm'], ['尚未估算', '']] }] };
    expect(resolveScenario(blank).tables![0].rows.map(r => r[2])).toEqual([toDecimal(analyzeFinance(flows[0]).payback!, 1), '']);
  });
  it('the validator: at most twelve flows with distinct ids and labels, each of CA3\'s shape', () => {
    const problems = (s: CaseScenario) => caseContentProblems({ scenarios: [s], exercises: [] });
    expect(problems(many)).toEqual([]);
    expect(problems({ ...many, cashFlows: [...flows, { ...flows[0] }] })).toContainEqual(expect.stringMatching(/cash flows need distinct ids and labels/));
    expect(problems({ ...many, cashFlows: Array.from({ length: 13 }, (_, i) => ({ ...flows[0], id: `f${i}`, label: `方案 ${i}` })) })).toContainEqual(expect.stringMatching(/at most 12 cash flows/));
    expect(problems({ ...many, cashFlows: [{ ...flows[0], rateBasisPoints: -1 }, flows[1]] })).toContainEqual(expect.stringMatching(/cash flow crm: finance: the rate/));
    expect(problems({ ...many, finance: flows[0] })).toContainEqual(expect.stringMatching(/either one cash flow .finance. or several .cashFlows./));
    expect(problems({ ...many, tables: [{ ...many.tables![0], rows: [['X', 'nope']] }] })).toContainEqual(expect.stringMatching(/no cash flow nope/));
  });
  it('the validator: a question about a flow\'s metric that a shown finance column already gives is refused', () => {
    const ask = (s: CaseScenario, metric: 'npv' | 'roi'): string[] => caseContentProblems({ scenarios: [s], exercises: [{ id: 'q', title: 't', statement: 's', hints: ['h'], explanation: 'e',
      scenario: 's', kind: 'number', blank: { id: 'v', label: 'ERP 的值', query: { query: 'finance', metric, flow: 'erp' } }, mistakes: [{ answer: { value: '1' }, rule: 'value.wrong', why: 'w' }] }] });
    const shown = { ...many, tables: [{ ...many.tables![0], derive: many.tables![0].derive!.map(d => d.name === 'NPV' ? { ...d, show: true } : d) }] };
    expect(ask(shown, 'npv')).toContainEqual(expect.stringMatching(/asks for the npv of cash flow erp, which table plans shows in NPV/));
    expect(ask(shown, 'roi')).toEqual([]);
    expect(ask(many, 'npv')).toEqual([]);
  });
});
