import { describe, expect, it } from 'vitest';
import { checkCaseAnswer, referenceCaseAnswer } from '@/lib/case/check';
import { resolveScenario } from '@/lib/case/derive';
import { caseQueryValue } from '@/lib/case/query';
import { toDecimal } from '@/lib/case/rational';
import { simulateSupply, SUMMARY_HEAD, SUPPLY_HEAD, supplyProblems, supplyRules, supplyTables, withSupplyTables } from '@/lib/case/supply';
import { caseContentProblems } from '@/lib/case/validate';
import { CASE_LIMITS, type CaseExercise, type CaseLessonContent, type CaseScenario, type CaseSupply } from '@/lib/case/types';
import { supply } from './support/case-fixture';

/*
 * MIS-4a CA10: the supply-chain cycle simulation (docs/curriculum/MIS0_CASE_ANALYSIS_CAPABILITY.md §5.4, §16). Every
 * number is the hand-worked example of tests/support/case-fixture.ts or worked out here; an independent implementation
 * (integers only, written apart from supply.ts) cross-checks a grid of chains.
 */
const run = (s: CaseScenario) => simulateSupply(s.supply!);
const orders = (s: CaseSupply, tier: number) => simulateSupply(s).tiers[tier].weeks.map(w => w.order);
const chain = (over: Partial<CaseSupply> = {}): CaseSupply => ({ ...supply().supply!, ...over });

describe('the hand-worked example (§5.4)', () => {
  it('orders, ranges and amplification without sharing', () => {
    const r = run(supply());
    expect(r.demandRange).toBe(4);
    expect(r.tiers.map(t => t.weeks.map(w => w.order))).toEqual([[10, 10, 22, 2, 10, 10], [10, 10, 46, 0, 26, 10]]);
    expect(r.tiers.map(t => [t.min, t.max, t.range, toDecimal(t.amplification, 2)])).toEqual([[2, 22, 20, '5.00'], [0, 46, 46, '11.50']]);
  });
  it('sharing the end demand: the wholesaler forecasts from Dₜ and its range drops from 46 to 30', () => {
    const r = run(supply(true));
    expect(r.tiers.map(t => t.weeks.map(w => w.order))).toEqual([[10, 10, 22, 2, 10, 10], [10, 10, 30, 0, 10, 10]]);
    expect(r.tiers.map(t => toDecimal(t.amplification, 2))).toEqual(['5.00', '7.50']);
  });
  it('arrivals and inventories: lead time 1, steady before week 1', () => {
    const [retailer, wholesaler] = run(supply()).tiers;
    expect(retailer.weeks.map(w => [w.received, w.arrival, w.inventory])).toEqual([[10, 10, 20], [10, 10, 20], [14, 10, 16], [10, 22, 28], [10, 2, 20], [10, 10, 20]]);
    expect(wholesaler.weeks.map(w => [w.received, w.arrival, w.inventory])).toEqual([[10, 10, 30], [10, 10, 30], [22, 10, 18], [2, 46, 62], [10, 0, 52], [10, 26, 68]]);
  });
});

describe('the rules', () => {
  it('cuts a negative order to 0 and never makes it up (rule 3)', () => {
    const w = run(supply()).tiers[1].weeks;
    expect(w.map(x => x.cut)).toEqual([false, false, false, true, false, false]);
    // Week 5 is 10 + 2 × (10 − 2) = 26 from week 4's forecast 2, not from the −38 cut off.
    expect(w[4].order).toBe(26);
    // A deeper fall: the retailer's own order is cut, and the wholesaler receives the 0.
    const drop = simulateSupply(chain({ demand: [20, 20, 5, 20, 20] }));
    expect(drop.tiers[0].weeks.map(x => x.order)).toEqual([20, 20, 0, 50, 20]);
    expect(drop.tiers[1].weeks.map(x => x.received)).toEqual([20, 20, 0, 50, 20]);
  });
  it('averages exactly and rounds the order once, a half toward +∞ (rules 2 and 3)', () => {
    // Average of 2, lead time 0: F = 10, 10, 11.5, 11.5 → week 3: 13 + 1 × 1.5 = 14.5 → 15; week 4: 10 + 0 = 10.
    const up = simulateSupply(chain({ tiers: [{ id: 'a', label: 'A', leadTime: 0, start: 0 }, { id: 'b', label: 'B', leadTime: 0, start: 0 }], demand: [10, 10, 13, 10], forecast: { average: 2 } }));
    expect(up.tiers[0].weeks.map(w => toDecimal(w.forecast, 2))).toEqual(['10.00', '10.00', '11.50', '11.50']);
    expect(up.tiers[0].weeks.map(w => w.order)).toEqual([10, 10, 15, 10]);
    // F = 10, 10, 8.5 → week 3: 7 + 1 × (−1.5) = 5.5 → 6 (a half goes up, never down to 5).
    expect(orders(chain({ tiers: up.tiers.map(t => ({ id: t.id, label: t.label, leadTime: 0, start: 0 })), demand: [10, 10, 7], forecast: { average: 2 } }), 0)).toEqual([10, 10, 6]);
    // Average of 3 in week 2 pads the missing week with week 1's value: (10 + 10 + 16) ÷ 3 = 12.
    const pad = simulateSupply(chain({ demand: [10, 16, 16], forecast: { average: 3 } }));
    expect(pad.tiers[0].weeks.map(w => toDecimal(w.forecast, 2))).toEqual(['10.00', '12.00', '14.00']);
    // Lead time 1: week 2 = 16 + 2 × 2 = 20, week 3 = 16 + 2 × 2 = 20.
    expect(pad.tiers[0].weeks.map(w => w.order)).toEqual([10, 20, 20]);
  });
  it('a lead time of 0 receives the order the same week; of 2, two weeks later', () => {
    const zero = simulateSupply(chain({ tiers: [{ id: 'a', label: 'A', leadTime: 0, start: 5 }, { id: 'b', label: 'B', leadTime: 2, start: 5 }] }));
    expect(zero.tiers[0].weeks.map(w => w.arrival)).toEqual(zero.tiers[0].weeks.map(w => w.order));
    const b = zero.tiers[1].weeks;
    expect(b.map(w => w.arrival)).toEqual([b[0].order, b[0].order, b[0].order, b[1].order, b[2].order, b[3].order]);
  });
  it('shares lower the amplification of every upstream tier on these chains', () => {
    const cases: CaseSupply[] = [
      chain(),
      chain({ demand: [8, 8, 8, 12, 12, 12, 12, 12, 12, 12] }),
      chain({ demand: [20, 20, 26, 20, 18, 20, 20, 24, 20, 20], forecast: { average: 2 } }),
      { tiers: [0, 1, 2, 3].map(i => ({ id: `t${i}`, label: `第 ${i + 1} 層`, leadTime: 2, start: 50 })), demand: [10, 10, 12, 10, 10, 10, 10, 10], forecast: 'last', share: false },
    ];
    for (const c of cases) {
      const without = simulateSupply(c).tiers, withShare = simulateSupply({ ...c, share: true }).tiers;
      expect(withShare[0].range, 'the first tier sees the end demand anyway').toBe(without[0].range);
      for (let i = 1; i < without.length; i++) expect(withShare[i].range, `${c.demand.join(',')} tier ${i + 1}`).toBeLessThan(without[i].range);
    }
  });
  it('states the rules in words, with the scenario\'s forecast and sharing', () => {
    expect(supplyRules(chain())[1]).toContain('每一層以本週收到的需求當作本週的預測');
    expect(supplyRules(chain({ share: true, forecast: { average: 3 } }))[1]).toContain('各層分享了終端的銷售資料，每一層都以最近 3 週終端需求的平均當作本週的預測（不足 3 週時');
    expect(supplyRules(chain())).toHaveLength(5);
  });
});

/** An independent implementation: integers only (forecasts scaled by n), the rounding written as floor((2a + b) ÷ 2b). */
function reference(s: CaseSupply) {
  const n = s.forecast === 'last' ? 1 : s.forecast.average;
  const scaled = (xs: number[]) => xs.map((_, t) => { let sum = 0; for (let k = t - n + 1; k <= t; k++) sum += xs[k < 0 ? 0 : k]; return sum; });
  const floorDiv = (a: number, b: number) => Math.floor(a / b);
  let received = s.demand;
  return s.tiers.map(tier => {
    const f = scaled(s.share ? s.demand : received);
    const placed = received.map((r, t) => {
      const num = r * n + (tier.leadTime + 1) * (f[t] - f[t ? t - 1 : 0]);
      return Math.max(0, floorDiv(2 * num + n, 2 * n));
    });
    let inv = tier.start;
    const inventory = received.map((r, t) => (inv += placed[t - tier.leadTime < 0 ? 0 : t - tier.leadTime] - r));
    received = placed;
    return { placed, inventory };
  });
}

describe('cross-checked against an independent implementation', () => {
  it('agrees on every order and inventory of a grid of chains', () => {
    const demands = [[10, 10, 14, 10, 10, 10], [30, 35, 28, 40, 40, 22, 30, 31, 29, 30], [0, 5, 0, 5, 9, 9, 3, 7], [100, 100, 100, 160, 100, 60, 100, 100, 100, 100, 130, 100]];
    let checked = 0;
    for (const demand of demands) for (const forecast of ['last', { average: 2 }, { average: 3 }, { average: 4 }] as const) for (const share of [false, true]) for (const lead of [0, 1, 3]) {
      const s: CaseSupply = { tiers: [0, 1, 2].map(i => ({ id: `t${i}`, label: `T${i}`, leadTime: (lead + i) % 5, start: 40 })), demand, forecast, share };
      const mine = simulateSupply(s).tiers, theirs = reference(s);
      expect(mine.map(t => t.weeks.map(w => w.order)), JSON.stringify(s)).toEqual(theirs.map(t => t.placed));
      expect(mine.map(t => t.weeks.map(w => w.inventory)), JSON.stringify(s)).toEqual(theirs.map(t => t.inventory));
      checked++;
    }
    expect(checked).toBe(96);
  });
});

describe('virtual tables', () => {
  it('one table per tier and a summary, appended once by resolveScenario', () => {
    const s = resolveScenario(supply());
    expect(s.tables!.map(t => t.id)).toEqual(['supply:retailer', 'supply:wholesaler', 'supply:summary']);
    expect(s.tables![1]).toMatchObject({ head: SUPPLY_HEAD, rows: [['第 1 週', '10', '10', '10', '30'], ['第 2 週', '10', '10', '10', '30'], ['第 3 週', '22', '10', '46', '18'],
      ['第 4 週', '2', '46', '0', '62'], ['第 5 週', '10', '0', '26', '52'], ['第 6 週', '10', '26', '10', '68']] });
    expect(s.tables![2]).toMatchObject({ head: SUMMARY_HEAD, rows: [['零售商', '2', '22', '20', '5.00'], ['批發商', '0', '46', '46', '11.50']] });
    expect(resolveScenario(s)).toBe(s);
    expect(withSupplyTables(s)).toBe(s);
    expect(supplyTables(supply().supply!)).toEqual(s.tables);
  });
  it('the usual queries read them: a week\'s order, a range, the largest swing, an amplification', () => {
    const s = resolveScenario(supply());
    const shown = (q: Parameters<typeof caseQueryValue>[0]) => { const v = caseQueryValue(q, s); return v.type === 'text' ? v.shown : v.value; };
    expect(caseQueryValue({ query: 'cell', table: 'supply:wholesaler', column: '訂單', where: [{ column: '週', op: '==', value: '第 3 週' }], unit: '箱' }, s)).toMatchObject({ value: 46, unit: '箱' });
    expect(caseQueryValue({ query: 'cell', table: 'supply:summary', column: '放大倍數', where: [{ column: '層', op: '==', value: '批發商' }] }, s)).toMatchObject({ value: 11.5, decimals: 2 });
    expect(shown({ query: 'rank', table: 'supply:summary', by: { column: '訂單全距' }, order: 'desc', label: '層', position: 1 })).toBe('批發商');
    expect(shown({ query: 'select', table: 'supply:wholesaler', column: '週', where: [{ column: '庫存', op: '>', value: 50 }] })).toBe('第 4 週、第 5 週、第 6 週');
  });
});

const exercise = (over: Partial<CaseExercise> = {}): CaseExercise => ({
  id: 'x-range', title: '批發商的放大倍數', statement: '算出批發商的放大倍數。', hints: ['先算訂單的全距。'], explanation: '46 ÷ 4 ＝ 11.50。', scenario: 'supply',
  mistakes: [{ answer: { value: '5' }, rule: 'value.wrong', why: '算成零售商的' }], kind: 'number',
  blank: { id: 'amp', label: '放大倍數', query: { query: 'cell', table: 'supply:summary', column: '放大倍數', where: [{ column: '層', op: '==', value: '批發商' }] } }, ...over,
} as CaseExercise);
const content = (s: CaseScenario, e = exercise()): CaseLessonContent => ({ scenarios: [s], exercises: [e] });

describe('validation', () => {
  it('passes an exercise on a supply chain that is not worked; its reference passes and its mistake fails', () => {
    expect(caseContentProblems(content(supply()))).toEqual([]);
    const s = resolveScenario(supply()), e = exercise();
    expect(checkCaseAnswer(e, s, referenceCaseAnswer(e, s)).ok).toBe(true);
    expect(checkCaseAnswer(e, s, { value: '11.50 倍' }).ok).toBe(true);
  });
  it('refuses an exercise about a worked example\'s run, or about a table a chart draws', () => {
    const worked = { ...supply(), supply: { ...supply().supply!, worked: true } };
    expect(caseContentProblems(content(worked))).toContain('exercise x-range: asks about the supply table supply:summary of scenario supply, whose worked example shows it');
    const charted: CaseScenario = { ...supply(), charts: [{ id: 'amp', title: '放大倍數', table: 'supply:summary', kind: 'bar', x: '層', series: ['放大倍數'] }] };
    expect(caseContentProblems(content(charted))).toContain('exercise x-range: asks about the supply table supply:summary of scenario supply, which a chart shows');
    // A chart query asks how the chart looks, so it may read the drawn table.
    const chartQuery = exercise({ blank: { id: 'v', label: '看起來的倍數', query: { query: 'chart', chart: 'amp', metric: 'actual-ratio', a: '批發商', b: '零售商', decimals: 2 } } } as Partial<CaseExercise>);
    expect(caseContentProblems(content(charted, chartQuery))).toEqual([]);
  });
  it('checks the chain\'s shape and limits', () => {
    const bad = (over: Partial<CaseSupply>) => supplyProblems(chain(over));
    expect(bad({ tiers: [chain().tiers[0]] })).toEqual([`supply: needs 2–${CASE_LIMITS.supplyTiers} tiers`]);
    expect(bad({ tiers: [0, 1, 2, 3, 4].map(i => ({ id: `t${i}`, label: `${i}`, leadTime: 1, start: 0 })) })).toEqual(['supply: needs 2–4 tiers']);
    expect(bad({ tiers: [{ id: 'a', label: 'A', leadTime: 5, start: 0 }, { id: 'a', label: 'A', leadTime: 1, start: -1 }] })).toEqual([
      'supply: needs tiers with distinct ids of lower-case letters, digits and hyphens (not summary)', 'supply: needs tiers with distinct labels',
      'supply: tier a: the lead time is whole weeks 0–4', 'supply: tier a: the starting inventory is a whole number 0–100000']);
    expect(bad({ demand: Array(27).fill(1) })).toEqual(['supply: needs 2–26 weeks of demand']);
    expect(bad({ demand: [1, 2.5] })).toEqual(['supply: the demand is whole numbers 0–10000']);
    expect(bad({ demand: [10, 10, 10] })).toEqual(['supply: the end demand never changes, so the amplification divides by zero']);
    expect(bad({ forecast: { average: 5 } })).toEqual(['supply: the forecast is last or the average of 1–4 weeks']);
    expect(supplyProblems(chain())).toEqual([]);
  });
  it('reports a supply problem with its scenario, and an authored table named like a virtual one', () => {
    expect(caseContentProblems(content({ ...supply(), supply: chain({ demand: [3, 3] }) }))).toEqual(['scenario supply: supply: the end demand never changes, so the amplification divides by zero']);
    const named: CaseScenario = { ...supply(), tables: [{ id: 'supply:mine', title: '自己的表', head: ['週'], rows: [['1']] }] };
    expect(caseContentProblems(content(named))).toContain('scenario supply: table supply:mine: ids starting with supply: are the supply chain\'s (the engine computes them)');
  });
  it('a scenario with only a supply chain has data', () => {
    expect(caseContentProblems(content(supply())).some(p => p.includes('needs data'))).toBe(false);
  });
});
