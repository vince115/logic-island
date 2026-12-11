import { cmp, div, rat, toDecimal, type Rat } from './rational';
import { isScheduleTable, SCHEDULE_TASKS, scheduleTables } from './schedule';
import { CASE_LIMITS, type CaseScenario, type CaseTable, type CaseVelocity } from './types';

/*
 * CA6: a Scrum team's velocity (docs/curriculum/SA0_MODEL_DIAGRAM_CAPABILITY.md §6.4, §28), on the rules the page states
 * (velocityRules): the average of the points completed in the last `last` sprints, shown to one decimal; the sprints
 * still needed are the remaining points ÷ the velocity, rounded up, worked out on the exact average (⌈remaining × k ÷
 * total⌉); the fastest and slowest forecasts divide by the best and the worst of those sprints instead. The validator
 * refuses numbers where rounding the average first would give a different answer. Read as the virtual table
 * `velocity:summary` (withScheduleTables, which also appends schedule.ts's tables). No top-level calls.
 */
export const VELOCITY_SUMMARY = 'velocity:summary';
export const VELOCITY_HEAD = ['採計的 Sprint 數', '點數合計', '速度', '剩餘點數', '還要幾個 Sprint', '最快幾個 Sprint', '最慢幾個 Sprint'];
const isVelocityTable = (id: string) => id.startsWith('velocity:');
/** A table the CA6 engine computes: a schedule's or a velocity's. */
export const isPlanTable = (id: string) => isScheduleTable(id) || isVelocityTable(id);
/** Whether the page shows a CA6 table: its scenario is a worked example. */
export const planTableShown = (id: string, s: CaseScenario) => isScheduleTable(id) ? !!s.schedule?.worked : isVelocityTable(id) && !!s.velocity?.worked;

export interface VelocityRun { used: number[]; total: number; velocity: Rat; sprints: number; fastest: number; slowest: number }
/** a ÷ b rounded up, for whole a ≥ 0 and b > 0. */
const ceilDiv = (a: number, b: number) => Math.ceil(a / b);

export function analyzeVelocity(v: CaseVelocity): VelocityRun {
  const used = v.sprints.slice(-v.last), total = used.reduce((a, b) => a + b, 0);
  return { used, total, velocity: div(rat(total), rat(used.length)), sprints: ceilDiv(v.remaining * used.length, total),
    fastest: ceilDiv(v.remaining, Math.max(...used)), slowest: ceilDiv(v.remaining, Math.min(...used)) };
}
export function velocityTable(v: CaseVelocity): CaseTable {
  const r = analyzeVelocity(v);
  return { id: VELOCITY_SUMMARY, title: '速度與還要幾個 Sprint（算出）', head: [...VELOCITY_HEAD], numeric: [...VELOCITY_HEAD],
    rows: [[String(r.used.length), String(r.total), toDecimal(r.velocity, 1), String(v.remaining), String(r.sprints), String(r.fastest), String(r.slowest)]] };
}

/** The scenario with its CA6 virtual tables appended (itself when it has no schedule or velocity, or has them already). */
export function withScheduleTables(s: CaseScenario): CaseScenario {
  if ((!s.schedule && !s.velocity) || s.tables?.some(t => t.id === SCHEDULE_TASKS || t.id === VELOCITY_SUMMARY)) return s;
  return { ...s, tables: [...s.tables ?? [], ...s.schedule ? scheduleTables(s.schedule) : [], ...s.velocity ? [velocityTable(s.velocity)] : []] };
}

const whole = (x: unknown, min: number, max: number) => Number.isInteger(x) && (x as number) >= min && (x as number) <= max;
/** What the validator checks in a velocity (validate.ts prefixes the scenario). */
export function velocityProblems(v: CaseVelocity): string[] {
  const problems: string[] = [], L = CASE_LIMITS;
  const fail = (what: string) => { problems.push(`velocity: ${what}`); };
  if (!Array.isArray(v.sprints) || v.sprints.length < 2 || v.sprints.length > L.velocitySprints || v.sprints.some(p => !whole(p, 1, L.velocityPoints)))
    fail(`needs 2–${L.velocitySprints} sprints of 1–${L.velocityPoints} whole points`);
  if (!whole(v.last, 1, v.sprints?.length ?? 0)) fail('averages the last 1 or more of its sprints');
  if (!whole(v.remaining, 1, L.velocityRemaining)) fail(`has 1–${L.velocityRemaining} whole points remaining`);
  if (problems.length) return problems;
  const r = analyzeVelocity(v), shown = div(rat(v.remaining), rat(BigInt(toDecimal(r.velocity, 1).replace('.', '')), 10n));
  // ⌈remaining ÷ the rounded velocity⌉ must be the same number: sprints − 1 < shown ≤ sprints.
  if (cmp(shown, rat(r.sprints)) > 0 || cmp(shown, rat(r.sprints - 1)) <= 0) fail(`the sprints needed (${r.sprints}) change when the velocity is rounded first; use other numbers`);
  return problems;
}

/** The fixed rules in words (shown under every velocity). */
export function velocityRules(v: CaseVelocity): string[] {
  return [
    `速度 ＝ 最近 ${v.last} 個 Sprint 完成點數的平均，四捨五入到一位小數。只算完成的故事，做到一半的不算。`,
    '還要幾個 Sprint ＝ 剩餘點數 ÷ 速度，無條件進位：剩下一點點，也要用掉一個 Sprint。',
    `最快與最慢：把速度換成這 ${v.last} 個 Sprint 裡最高與最低的點數，用同樣的方法算。`,
  ];
}
