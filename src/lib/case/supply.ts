import { add, div, mul, rat, roundScaled, sub, toDecimal, type Rat } from './rational';
import { CASE_LIMITS, type CaseScenario, type CaseSupply, type CaseTable } from './types';

/*
 * MIS-4a CA10: the supply-chain cycle simulation (docs/curriculum/MIS0_CASE_ANALYSIS_CAPABILITY.md §5.4, §5.6, §16).
 * A scenario's `supply` is run week by week on five fixed rules, the lesson's teaching simplification (the text states
 * them, supplyRules):
 *   1. In week t the first tier receives the end customers' demand Dₜ; tier i receives tier i − 1's order of the week.
 *   2. The forecast Fₜ is this week's demand received (`last`), or the exact average of the last n weeks (`average`; the
 *      weeks before week 1 count as week 1's value); with `share` every tier forecasts from Dₜ instead. Before the run
 *      the chain is steady: F₀ is week 1's value.
 *   3. The order Oₜ = demand received + (lead time + 1) × (Fₜ − Fₜ₋₁), rounded to a whole number (roundScaled: a half
 *      toward +∞), and 0 when that is below 0 (nothing is returned; what is cut off is never made up later).
 *   4. Upstream always ships in full; week t's arrival is the order of week t − lead time (week 1's order before week 1),
 *      and the inventory Iₜ = Iₜ₋₁ + arrival − demand received (below 0 is a backlog), I₀ the tier's `start`.
 *   5. A tier's range is its largest order − its smallest; its amplification is that range ÷ the end demand's range
 *      (two decimals). Ranges, not variances, so a learner can work them out by hand.
 * resolveScenario (derive.ts) appends the run as virtual tables (supplyTables), so cell, select, rank and the CA8
 * charts read them like any table, on the server; the exercise board gets them computed and never imports this module.
 * The week-by-week explorer (supply-explorer.tsx, loaded lazily on worked examples only) has no engine code: the server
 * runs every setting it offers (explorerRuns) and passes the plain numbers, so neither this module nor rational.ts is
 * ever loaded on the client.
 * No top-level calls: schema.ts imports the validator through validate.ts (§7).
 */

/** The ids of the virtual tables: `supply:<tier id>` and `supply:summary`. */
export const SUPPLY_PREFIX = 'supply:';
export const SUPPLY_SUMMARY = 'supply:summary';
export const SUPPLY_HEAD = ['週', '收到的需求', '到貨', '訂單', '庫存'];
export const SUMMARY_HEAD = ['層', '訂單最小', '訂單最大', '訂單全距', '放大倍數'];
export const isSupplyTable = (id: string) => id.startsWith(SUPPLY_PREFIX);
export const supplyTableId = (tier: string) => `${SUPPLY_PREFIX}${tier}`;
export const weekLabel = (week: number) => `第 ${week} 週`;

export interface SupplyWeek {
  /** The demand this tier received (the end demand, or the tier below's order). */
  received: number;
  /** The exact forecast Fₜ. */
  forecast: Rat;
  arrival: number;
  order: number;
  /** The rounded order was below 0 and is 0. */
  cut: boolean;
  inventory: number;
}
export interface SupplyTierRun { id: string; label: string; leadTime: number; weeks: SupplyWeek[]; min: number; max: number; range: number; amplification: Rat }
export interface SupplyRun { demand: number[]; demandRange: number; tiers: SupplyTierRun[] }

const range = (xs: readonly number[]) => Math.max(...xs) - Math.min(...xs);

/** Fₜ for every week of a series (rule 2). */
function forecasts(series: readonly number[], forecast: CaseSupply['forecast']): Rat[] {
  if (forecast === 'last') return series.map(x => rat(x));
  const n = forecast.average;
  return series.map((_, t) => {
    let total = 0;
    for (let k = t - n + 1; k <= t; k++) total += series[Math.max(0, k)];
    return rat(total, n);
  });
}

/** The run of a supply chain (rules 1–5). Throws when the end demand never changes (the amplification divides by 0). */
export function simulateSupply(s: CaseSupply): SupplyRun {
  const demandRange = range(s.demand);
  if (!demandRange) throw new Error('the end demand never changes, so the amplification divides by zero');
  let received = s.demand;
  const shared = s.share ? forecasts(s.demand, s.forecast) : undefined;
  const tiers = s.tiers.map((tier): SupplyTierRun => {
    const f = shared ?? forecasts(received, s.forecast);
    // Rule 3: F₀ is week 1's value, so the week-1 change is 0.
    const rounded = received.map((r, t) => Number(roundScaled(add(rat(r), mul(rat(tier.leadTime + 1), sub(f[t], f[Math.max(0, t - 1)]))), 0)));
    const placed = rounded.map(o => Math.max(0, o));
    // Rule 4: an order arrives lead-time weeks later; before week 1 the chain was steady at week 1's order.
    let inventory = tier.start;
    const weeks = received.map((r, t): SupplyWeek => {
      const arrival = placed[Math.max(0, t - tier.leadTime)];
      inventory += arrival - r;
      return { received: r, forecast: f[t], arrival, order: placed[t], cut: rounded[t] < 0, inventory };
    });
    received = placed;
    return { id: tier.id, label: tier.label, leadTime: tier.leadTime, weeks, min: Math.min(...placed), max: Math.max(...placed), range: range(placed),
      amplification: div(rat(range(placed)), rat(demandRange)) };
  });
  return { demand: [...s.demand], demandRange, tiers };
}

/** The run as the scenario's virtual tables: one per tier, then the summary. */
export function supplyTables(s: CaseSupply): CaseTable[] {
  const run = simulateSupply(s);
  return [
    ...run.tiers.map((t): CaseTable => ({ id: supplyTableId(t.id), title: `${t.label}的逐週紀錄（模擬算出）`, head: [...SUPPLY_HEAD], numeric: SUPPLY_HEAD.slice(1),
      rows: t.weeks.map((w, i) => [weekLabel(i + 1), String(w.received), String(w.arrival), String(w.order), String(w.inventory)]) })),
    { id: SUPPLY_SUMMARY, title: '各層訂單的波動（模擬算出）', head: [...SUMMARY_HEAD], numeric: SUMMARY_HEAD.slice(1),
      rows: run.tiers.map(t => [t.label, String(t.min), String(t.max), String(t.range), toDecimal(t.amplification, 2)]) },
  ];
}
/** The scenario with its supply chain's virtual tables appended (itself when it has none, or has them already). */
export function withSupplyTables(s: CaseScenario): CaseScenario {
  if (!s.supply || s.tables?.some(t => t.id === SUPPLY_SUMMARY)) return s;
  return { ...s, tables: [...s.tables ?? [], ...supplyTables(s.supply)] };
}

const whole = (x: unknown, min: number, max: number) => Number.isInteger(x) && (x as number) >= min && (x as number) <= max;
/** What the validator checks in a supply chain (validate.ts prefixes the scenario). */
export function supplyProblems(s: CaseSupply): string[] {
  const problems: string[] = [];
  const fail = (what: string) => problems.push(`supply: ${what}`);
  const L = CASE_LIMITS;
  if (!Array.isArray(s.tiers) || s.tiers.length < 2 || s.tiers.length > L.supplyTiers) fail(`needs 2–${L.supplyTiers} tiers`);
  else {
    if (new Set(s.tiers.map(t => t.id)).size !== s.tiers.length || s.tiers.some(t => !/^[a-z][a-z0-9-]*$/.test(t.id ?? '') || t.id === 'summary'))
      fail('needs tiers with distinct ids of lower-case letters, digits and hyphens (not summary)');
    if (new Set(s.tiers.map(t => t.label?.trim())).size !== s.tiers.length || s.tiers.some(t => !t.label?.trim())) fail('needs tiers with distinct labels');
    for (const t of s.tiers) {
      if (!whole(t.leadTime, 0, L.supplyLeadTime)) fail(`tier ${t.id}: the lead time is whole weeks 0–${L.supplyLeadTime}`);
      if (!whole(t.start, 0, L.supplyStart)) fail(`tier ${t.id}: the starting inventory is a whole number 0–${L.supplyStart}`);
    }
  }
  if (!Array.isArray(s.demand) || s.demand.length < 2 || s.demand.length > L.supplyWeeks) fail(`needs 2–${L.supplyWeeks} weeks of demand`);
  else if (s.demand.some(d => !whole(d, 0, L.supplyDemand))) fail(`the demand is whole numbers 0–${L.supplyDemand}`);
  if (s.forecast !== 'last' && !(typeof s.forecast === 'object' && whole(s.forecast?.average, 1, L.supplyAverage))) fail(`the forecast is last or the average of 1–${L.supplyAverage} weeks`);
  if (typeof s.share !== 'boolean') fail('says whether the tiers share the end demand (share)');
  if (s.worked !== undefined && typeof s.worked !== 'boolean') fail('worked is true or false');
  if (problems.length) return problems;
  try {
    const run = simulateSupply(s);
    for (const t of run.tiers) for (const w of t.weeks) if (Math.abs(w.inventory) > L.maxAmount || w.order > L.maxAmount) { fail(`tier ${t.id} goes beyond ±${L.maxAmount}`); break; }
  } catch (err) { fail((err as Error).message); }
  return problems;
}

/** How the scenario forecasts, in words. */
export function forecastText(s: Pick<CaseSupply, 'forecast' | 'share'>): string {
  const of = s.share ? '終端需求' : '收到的需求';
  return s.forecast === 'last' ? `本週${of}` : `最近 ${s.forecast.average} 週${of}的平均`;
}
/** The five rules in words, with the scenario's forecast and sharing (shown under every supply scenario). */
export function supplyRules(s: CaseSupply): string[] {
  const average = s.forecast === 'last' ? '' : `（不足 ${s.forecast.average} 週時，第 1 週以前都當成第 1 週的值；平均不四捨五入）`;
  return [
    '每一週，第一層（最下游）收到的需求是終端顧客的需求；往上游的每一層，收到的需求是下游那一層同一週的訂單。',
    `預測：${s.share ? '各層分享了終端的銷售資料，每一層都' : '每一層'}以${forecastText(s)}當作本週的預測${average}。開始之前供應鏈是穩定的：第 0 週的預測等於第 1 週的值。`,
    '訂單 ＝ 本週收到的需求 ＋（前置時間 ＋ 1）×（本週的預測 − 上週的預測），四捨五入到整數；小於 0 時訂 0（不退貨，被截掉的部分之後也不補回）。',
    '上游一律足量出貨；第 t 週到貨的是第 t − 前置時間 週的訂單（第 1 週以前的訂單當成第 1 週的訂單）；庫存 ＝ 上週的庫存 ＋ 本週到貨 − 本週收到的需求，負數表示欠貨。',
    '一層的訂單全距 ＝ 最大的訂單 − 最小的訂單；放大倍數 ＝ 這一層訂單的全距 ÷ 終端需求的全距，四捨五入到兩位小數。',
  ];
}

/** One setting of the explorer, as plain numbers and words (no exact rationals: it is sent to the client). */
export interface ExplorerRun {
  forecast: string;
  demand: number[];
  demandRange: number;
  tiers: { id: string; label: string; range: number; amplification: string; weeks: { received: number; arrival: number; order: number; cut: boolean; inventory: number }[] }[];
}
/** What the explorer offers: its forecast choices, the run of each choice with and without sharing, and the scenario's own. */
export interface ExplorerData { options: { value: string; label: string }[]; runs: Record<string, ExplorerRun>; initial: { share: boolean; forecast: string } }
/** The key of a setting in ExplorerData.runs. */
export const explorerKey = (share: boolean, forecast: string) => `${share ? 'share' : 'none'}:${forecast}`;
/** Every setting the explorer offers (this week's value, the average of 2–4 weeks, and the scenario's own), run on the server. */
export function explorerRuns(s: CaseSupply): ExplorerData {
  const own = s.forecast === 'last' ? 'last' : String(s.forecast.average);
  const values = ['last', '2', '3', '4'];
  if (!values.includes(own)) values.splice(1, 0, own);
  const runs: Record<string, ExplorerRun> = {};
  for (const share of [false, true]) for (const value of values) {
    const forecast: CaseSupply['forecast'] = value === 'last' ? 'last' : { average: Number(value) };
    const r = simulateSupply({ ...s, forecast, share });
    runs[explorerKey(share, value)] = { forecast: forecastText({ forecast, share }), demand: r.demand, demandRange: r.demandRange,
      tiers: r.tiers.map(t => ({ id: t.id, label: t.label, range: t.range, amplification: toDecimal(t.amplification, 2),
        weeks: t.weeks.map(w => ({ received: w.received, arrival: w.arrival, order: w.order, cut: w.cut, inventory: w.inventory })) })) };
  }
  return { options: values.map(v => ({ value: v, label: v === 'last' ? '本週的值' : `最近 ${v} 週的平均` })), runs, initial: { share: s.share, forecast: own } };
}
