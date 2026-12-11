import { CASE_LIMITS, type CaseSchedule, type CaseTable, type ScheduleTask } from './types';

/*
 * CA6: project schedules by the critical path method (docs/curriculum/SA0_MODEL_DIAGRAM_CAPABILITY.md §6.4, §28), on the
 * rules the page states (scheduleRules): finish-to-start only, no lag, whole days, the project starts on day 0.
 *   ES = the largest EF of the tasks before it (0 when there is none), EF = ES + days; the total is the largest EF;
 *   LF = the smallest LS of the tasks after it (the total when there is none), LS = LF − days; total float = LS − ES.
 *   A critical path is a chain of float-0 tasks, each starting the day the one before it ends, from day 0 to the total.
 * The run is read like any table: resolveScenario (derive.ts) appends scheduleTables to the scenario on the server, so
 * cell, select, rank and the rest ask about it, and the exercise board never imports this module. The explorer of a
 * worked example (schedule-explorer.tsx, loaded lazily) does import it: whole numbers only, nothing exact to carry.
 * No top-level calls: schema.ts imports the validator through validate.ts.
 */

/** The ids of the virtual tables. */
export const SCHEDULE_PREFIX = 'schedule:';
export const SCHEDULE_TASKS = 'schedule:tasks';
export const SCHEDULE_SUMMARY = 'schedule:summary';
export const TASKS_HEAD = ['代號', '工作', '天數', '前置工作', '最早開始', '最早完成', '最晚開始', '最晚完成', '總浮時'];
export const CHANGES_HEAD = ['情況', '總工期', '多幾天', '要徑的條數', '要徑'];
/** The summary's first row: the schedule as it is written. */
export const AS_PLANNED = '原計畫';
export const NO_TASK = '（沒有）';
export const isScheduleTable = (id: string) => id.startsWith(SCHEDULE_PREFIX);

export interface TaskRun extends ScheduleTask { es: number; ef: number; ls: number; lf: number; float: number }
export interface ScheduleRun { tasks: TaskRun[]; total: number; /** Each critical path's task ids, in order. */ critical: string[][] }

/** The tasks in an order where every task follows the ones it waits for; throws on an unknown task or a cycle. */
function inOrder(tasks: readonly ScheduleTask[]): ScheduleTask[] {
  const byId = new Map(tasks.map(t => [t.id, t])), state = new Map<string, 'open' | 'done'>(), out: ScheduleTask[] = [];
  const visit = (t: ScheduleTask) => {
    if (state.get(t.id) === 'done') return;
    if (state.get(t.id) === 'open') throw new Error(`task ${t.id} waits for itself (a cycle)`);
    state.set(t.id, 'open');
    for (const id of t.after) {
      const before = byId.get(id);
      if (!before) throw new Error(`task ${t.id} waits for unknown task ${id}`);
      visit(before);
    }
    state.set(t.id, 'done');
    out.push(t);
  };
  tasks.forEach(visit);
  return out;
}

/** The critical path method on the tasks (listed in the order they were given). */
export function analyzeSchedule(tasks: readonly ScheduleTask[]): ScheduleRun {
  const order = inOrder(tasks), run = new Map<string, TaskRun>();
  for (const t of order) {
    const es = Math.max(0, ...t.after.map(id => run.get(id)!.ef));
    run.set(t.id, { ...t, es, ef: es + t.days, ls: 0, lf: 0, float: 0 });
  }
  const total = Math.max(0, ...[...run.values()].map(t => t.ef));
  for (const { id } of [...order].reverse()) {
    const t = run.get(id)!;
    t.lf = Math.min(total, ...[...run.values()].filter(x => x.after.includes(id)).map(x => x.ls));
    t.ls = t.lf - t.days;
    t.float = t.ls - t.es;
  }
  const all = tasks.map(t => run.get(t.id)!), critical: string[][] = [];
  const follow = (t: TaskRun, path: string[]) => {
    if (critical.length > CASE_LIMITS.criticalPaths) return;
    if (t.ef === total) critical.push(path);
    for (const next of all) if (next.after.includes(t.id) && !next.float && next.es === t.ef) follow(next, [...path, next.id]);
  };
  for (const t of all) if (!t.float && t.es === 0) follow(t, [t.id]);
  return { tasks: all, total, critical };
}

/** The tasks with a change's days in place of their own. */
export const changedTasks = (s: CaseSchedule, days: Record<string, number>): ScheduleTask[] => s.tasks.map(t => ({ ...t, days: days[t.id] ?? t.days }));
export const pathText = (path: readonly string[]) => path.join(' → ');
export const afterText = (t: ScheduleTask) => t.after.join('、') || NO_TASK;

/** The run as the scenario's virtual tables: one row a task, then one row for the plan and for each change. */
export function scheduleTables(s: CaseSchedule): CaseTable[] {
  const plan = analyzeSchedule(s.tasks);
  const row = (label: string, r: ScheduleRun) => [label, String(r.total), String(r.total - plan.total), String(r.critical.length), r.critical.map(pathText).join('；')];
  return [
    { id: SCHEDULE_TASKS, title: '各工作的時程（算出，單位：天）', head: [...TASKS_HEAD], numeric: ['天數', ...TASKS_HEAD.slice(4)],
      rows: plan.tasks.map(t => [t.id, t.name, String(t.days), afterText(t), ...[t.es, t.ef, t.ls, t.lf, t.float].map(String)]) },
    { id: SCHEDULE_SUMMARY, title: '總工期與要徑（算出，單位：天）', head: [...CHANGES_HEAD], numeric: CHANGES_HEAD.slice(1, 4),
      rows: [row(AS_PLANNED, plan), ...(s.changes ?? []).map(c => row(c.label, analyzeSchedule(changedTasks(s, c.days))))] },
  ];
}

const whole = (x: unknown, min: number, max: number) => Number.isInteger(x) && (x as number) >= min && (x as number) <= max;
/** What the validator checks in a schedule (validate.ts prefixes the scenario). */
export function scheduleProblems(s: CaseSchedule): string[] {
  const problems: string[] = [], L = CASE_LIMITS;
  const fail = (what: string) => { problems.push(`schedule: ${what}`); };
  if (!Array.isArray(s.tasks) || s.tasks.length < 2 || s.tasks.length > L.scheduleTasks) { fail(`needs 2–${L.scheduleTasks} tasks`); return problems; }
  const ids = s.tasks.map(t => t.id);
  if (new Set(ids).size !== ids.length || ids.some(id => !/^[A-Z]\d?$/.test(id ?? ''))) fail('needs tasks with distinct codes: a capital letter, or one and a digit');
  if (new Set(s.tasks.map(t => t.name?.trim())).size !== ids.length || s.tasks.some(t => !t.name?.trim() || t.name.length > L.scheduleName)) fail(`needs tasks with distinct names of at most ${L.scheduleName} characters`);
  for (const t of s.tasks) {
    if (!whole(t.days, 1, L.scheduleDays)) fail(`task ${t.id}: its days are whole, 1–${L.scheduleDays}`);
    if (new Set(t.after).size !== t.after.length) fail(`task ${t.id}: names a task it waits for twice`);
  }
  if (problems.length) return problems;
  let plan: ScheduleRun;
  try { plan = analyzeSchedule(s.tasks); } catch (err) { fail((err as Error).message); return problems; }
  const changes = s.changes ?? [], labels = [AS_PLANNED, ...changes.map(c => c.label?.trim())];
  if (changes.length > L.scheduleChanges) fail(`has more than ${L.scheduleChanges} changes`);
  if (labels.some(l => !l) || new Set(labels).size !== labels.length) fail(`needs changes with distinct labels (not ${AS_PLANNED})`);
  for (const c of changes) {
    const days = Object.entries(c.days ?? {});
    if (!days.length || days.some(([id, n]) => !ids.includes(id) || !whole(n, 1, L.scheduleDays) || s.tasks.find(t => t.id === id)!.days === n))
      fail(`change ${c.label}: gives one or more of its tasks a different number of days, 1–${L.scheduleDays}`);
    else if (analyzeSchedule(changedTasks(s, c.days)).critical.length > L.criticalPaths) fail(`change ${c.label}: has more than ${L.criticalPaths} critical paths`);
  }
  if (plan.critical.length > L.criticalPaths) fail(`has more than ${L.criticalPaths} critical paths`);
  return problems;
}

/** The fixed rules in words (shown under every schedule). */
export function scheduleRules(): string[] {
  return [
    '專案從第 0 天開始。一個工作的前置工作全部完成之後，它才能開始；中間沒有等待的時間。',
    '由前往後算：最早開始 ＝ 前置工作的最早完成裡最大的一個（沒有前置工作時是 0）；最早完成 ＝ 最早開始 ＋ 天數。總工期 ＝ 全部的最早完成裡最大的一個。',
    '由後往前算：最晚完成 ＝ 後續工作的最晚開始裡最小的一個（沒有後續工作時是總工期）；最晚開始 ＝ 最晚完成 − 天數。',
    '總浮時 ＝ 最晚開始 − 最早開始：這個工作可以晚幾天開始，而不影響總工期。總浮時是 0 的工作，從第 0 天一個接一個連到專案結束，就是要徑。',
  ];
}

/** A change in words: 「「D」由 3 天改成 6 天」. */
export function changeText(s: CaseSchedule, days: Record<string, number>): string {
  return Object.entries(days).map(([id, n]) => { const t = s.tasks.find(x => x.id === id)!; return `「${id} ${t.name}」由 ${t.days} 天改成 ${n} 天`; }).join('，');
}
