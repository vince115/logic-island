import { describe, expect, it } from 'vitest';
import { checkCaseAnswer, referenceCaseAnswer } from '@/lib/case/check';
import { resolveScenario } from '@/lib/case/derive';
import { caseQueryValue } from '@/lib/case/query';
import { toDecimal } from '@/lib/case/rational';
import { analyzeSchedule, changeText, CHANGES_HEAD, scheduleProblems, scheduleRules, TASKS_HEAD } from '@/lib/case/schedule';
import { CASE_LIMITS, type CaseExercise, type CaseQuery, type CaseScenario, type CaseSchedule, type CaseVelocity, type ScheduleTask } from '@/lib/case/types';
import { caseContentProblems } from '@/lib/case/validate';
import { analyzeVelocity, velocityProblems, velocityRules, withScheduleTables } from '@/lib/case/velocity';
import { schedule, velocity } from './support/schedule-fixture';

/*
 * CA6: schedules and velocity (docs/curriculum/SA0_MODEL_DIAGRAM_CAPABILITY.md §6.4, §28). The numbers are the hand-worked
 * example of tests/support/schedule-fixture.ts; an independent implementation (every path of the network, written apart
 * from schedule.ts) cross-checks random networks from a fixed seed.
 */
const plan = () => schedule().schedule!;
const withDays = (days: Record<string, number>) => analyzeSchedule(plan().tasks.map(t => ({ ...t, days: days[t.id] ?? t.days })));
const shown = (q: CaseQuery, s: CaseScenario) => { const v = caseQueryValue(q, resolveScenario(s)); return v.type === 'text' ? v.shown : v.value; };

describe('the critical path method, by hand', () => {
  it('earliest and latest days, floats, the total and the one critical path', () => {
    const r = analyzeSchedule(plan().tasks);
    expect(r.tasks.map(t => [t.id, t.es, t.ef, t.ls, t.lf, t.float])).toEqual([['A', 0, 3, 0, 3, 0], ['B', 3, 7, 3, 7, 0], ['C', 3, 5, 5, 7, 2], ['D', 7, 12, 7, 12, 0], ['E', 3, 6, 9, 12, 6], ['F', 12, 14, 12, 14, 0]]);
    expect([r.total, r.critical]).toEqual([14, [['A', 'B', 'D', 'F']]]);
  });
  it('a float used up makes a second critical path; past it the project is later', () => {
    expect([withDays({ C: 4 }).total, withDays({ C: 4 }).critical]).toEqual([14, [['A', 'B', 'D', 'F'], ['A', 'C', 'D', 'F']]]);
    expect([withDays({ C: 5 }).total, withDays({ C: 5 }).critical]).toEqual([15, [['A', 'C', 'D', 'F']]]);
    expect([withDays({ E: 9 }).total, withDays({ E: 9 }).critical.length]).toEqual([14, 2]);
    expect(withDays({ D: 3 }).total).toBe(12);
  });
  it('tasks that start together or end together: several starts and ends, each its own chain', () => {
    const r = analyzeSchedule([{ id: 'A', name: 'a', days: 2, after: [] }, { id: 'B', name: 'b', days: 5, after: [] }, { id: 'C', name: 'c', days: 3, after: ['A'] }, { id: 'D', name: 'd', days: 1, after: ['A'] }]);
    expect([r.total, r.critical, r.tasks.map(t => t.float)]).toEqual([5, [['A', 'C'], ['B']], [0, 0, 0, 2]]);
  });
  it('two float-0 tasks in a row that only meet by date are not one path', () => {
    // A 3 → B 3 and C 3 → D 3: A is not before D, though D starts the day A ends.
    const r = analyzeSchedule([{ id: 'A', name: 'a', days: 3, after: [] }, { id: 'B', name: 'b', days: 3, after: ['A'] }, { id: 'C', name: 'c', days: 3, after: [] }, { id: 'D', name: 'd', days: 3, after: ['C'] }]);
    expect(r.critical).toEqual([['A', 'B'], ['C', 'D']]);
  });
  it('a task listed before the ones it waits for is scheduled the same; the list keeps its order', () => {
    const r = analyzeSchedule([...plan().tasks].reverse());
    expect(r.tasks.map(t => t.id)).toEqual(['F', 'E', 'D', 'C', 'B', 'A']);
    expect([r.total, r.critical]).toEqual([14, [['A', 'B', 'D', 'F']]]);
  });
  it('a cycle or an unknown task is refused', () => {
    expect(() => analyzeSchedule([{ id: 'A', name: 'a', days: 1, after: ['B'] }, { id: 'B', name: 'b', days: 1, after: ['A'] }])).toThrow(/cycle/);
    expect(() => analyzeSchedule([{ id: 'A', name: 'a', days: 1, after: ['Z'] }])).toThrow('task A waits for unknown task Z');
  });
});

describe('cross-checked against every path of random networks', () => {
  it('the total is the longest path, a float is the total less the longest path through the task, a critical path is a longest one', () => {
    let seed = 20261212;
    const next = (n: number) => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor(seed / 65536) % n; };
    let several = 0;
    for (let round = 0; round < 120; round++) {
      const size = 3 + next(6);
      const tasks: ScheduleTask[] = Array.from({ length: size }, (_, i) => ({ id: String.fromCharCode(65 + i), name: `t${i}`, days: 1 + next(4),
        after: Array.from({ length: i }, (_, k) => String.fromCharCode(65 + k)).filter(() => next(3) === 0) }));
      const paths: string[][] = [];
      const walk = (path: string[]) => {
        const nexts = tasks.filter(t => t.after.includes(path.at(-1)!));
        if (!nexts.length) paths.push(path); else nexts.forEach(t => walk([...path, t.id]));
      };
      tasks.filter(t => !t.after.length).forEach(t => walk([t.id]));
      const length = (p: string[]) => p.reduce((n, id) => n + tasks.find(t => t.id === id)!.days, 0);
      const longest = Math.max(...paths.map(length)), r = analyzeSchedule(tasks);
      expect(r.total, JSON.stringify(tasks)).toBe(longest);
      for (const t of r.tasks) {
        expect(t.float, `${t.id} of ${JSON.stringify(tasks)}`).toBe(longest - Math.max(...paths.filter(p => p.includes(t.id)).map(length)));
        expect([t.ef - t.es, t.lf - t.ls, t.lf - t.ef]).toEqual([t.days, t.days, t.float]);
      }
      const critical = paths.filter(p => length(p) === longest).map(p => p.join());
      if (critical.length <= CASE_LIMITS.criticalPaths) expect(r.critical.map(p => p.join()).sort(), JSON.stringify(tasks)).toEqual([...critical].sort());
      if (critical.length > 1) several++;
    }
    expect(several).toBeGreaterThan(5);
  });
});

describe('velocity, by hand', () => {
  it('the average of the last sprints; the sprints needed, rounded up; the fastest and the slowest', () => {
    const r = analyzeVelocity(velocity().velocity!);
    expect([r.used, r.total, toDecimal(r.velocity, 1), r.sprints, r.fastest, r.slowest]).toEqual([[24, 21, 27], 72, '24.0', 5, 4, 5]);
    // Exactly whole: 96 ÷ 24 = 4, not 5. One point more: 5.
    expect(analyzeVelocity({ sprints: [24, 21, 27], last: 3, remaining: 96 }).sprints).toBe(4);
    expect(analyzeVelocity({ sprints: [24, 21, 27], last: 3, remaining: 97 }).sprints).toBe(5);
    expect(analyzeVelocity({ sprints: [1, 1, 30], last: 1, remaining: 30 })).toMatchObject({ used: [30], sprints: 1, fastest: 1, slowest: 1 });
  });
  it('works on the exact average, and refuses numbers where rounding it first changes the answer', () => {
    // 61 ÷ 3 = 20.33…: 61 points are exactly 3 sprints, though 61 ÷ 20.3 is just over 3.
    expect(analyzeVelocity({ sprints: [20, 20, 21], last: 3, remaining: 61 }).sprints).toBe(3);
    expect(velocityProblems({ sprints: [20, 20, 21], last: 3, remaining: 61 })).toEqual(['velocity: the sprints needed (3) change when the velocity is rounded first; use other numbers']);
    // 62 ÷ 3 = 20.67 → 20.7: 62 points are 3 sprints either way.
    expect(velocityProblems({ sprints: [20, 21, 21], last: 3, remaining: 62 })).toEqual([]);
    // The other way: the rounded average is above the exact one (20.65 → 20.7 for 413 ÷ 20), so one point over 2 sprints looks like 2.
    const up: CaseVelocity = { sprints: [...Array.from({ length: 13 }, () => 21), ...Array.from({ length: 7 }, () => 20)], last: 20, remaining: 827 };
    expect([toDecimal(analyzeVelocity(up).velocity, 1), analyzeVelocity(up).sprints]).toEqual(['20.7', 41]);
    expect(velocityProblems(up)).toEqual(['velocity: the sprints needed (41) change when the velocity is rounded first; use other numbers']);
  });
});

describe('virtual tables', () => {
  it('a schedule gives its tasks and its summary, a velocity one row; appended once by resolveScenario', () => {
    const s = resolveScenario(schedule());
    expect(s.tables!.map(t => t.id)).toEqual(['schedule:tasks', 'schedule:summary']);
    expect(s.tables![0]).toMatchObject({ head: TASKS_HEAD, numeric: ['天數', '最早開始', '最早完成', '最晚開始', '最晚完成', '總浮時'] });
    expect(s.tables![0].rows.slice(0, 4)).toEqual([['A', '訪談需求', '3', '（沒有）', '0', '3', '0', '3', '0'], ['B', '設計畫面', '4', 'A', '3', '7', '3', '7', '0'],
      ['C', '建資料庫', '2', 'A', '3', '5', '5', '7', '2'], ['D', '寫程式', '5', 'B、C', '7', '12', '7', '12', '0']]);
    expect(s.tables![1]).toMatchObject({ head: CHANGES_HEAD, rows: [['原計畫', '14', '0', '1', 'A → B → D → F'], ['C 多 2 天', '14', '0', '2', 'A → B → D → F；A → C → D → F'],
      ['C 多 3 天', '15', '1', '1', 'A → C → D → F'], ['D 少 2 天', '12', '-2', '1', 'A → B → D → F']] });
    expect(resolveScenario(s)).toBe(s);
    expect(withScheduleTables(s)).toBe(s);
    const v = resolveScenario(velocity());
    expect(v.tables!.map(t => [t.id, t.rows])).toEqual([['velocity:summary', [['3', '72', '24.0', '100', '5', '4', '5']]]]);
    expect(resolveScenario({ ...schedule(), velocity: velocity().velocity }).tables!.map(t => t.id)).toEqual(['schedule:tasks', 'schedule:summary', 'velocity:summary']);
  });
  it('the usual queries read them: a float, the total, the critical tasks in any order, the largest float, the sprints', () => {
    const s = schedule(), at = (value: string) => [{ column: '情況', op: '==' as const, value }];
    expect(shown({ query: 'cell', table: 'schedule:tasks', column: '總浮時', where: [{ column: '代號', op: '==', value: 'C' }] }, s)).toBe(2);
    expect(shown({ query: 'cell', table: 'schedule:summary', column: '總工期', where: at('原計畫') }, s)).toBe(14);
    expect(shown({ query: 'cell', table: 'schedule:summary', column: '多幾天', where: at('C 多 3 天') }, s)).toBe(1);
    expect(caseQueryValue({ query: 'select', table: 'schedule:tasks', column: '代號', where: [{ column: '總浮時', op: '==', value: 0 }] }, resolveScenario(s)))
      .toMatchObject({ type: 'text', list: ['A', 'B', 'D', 'F'], unordered: true });
    expect(shown({ query: 'rank', table: 'schedule:tasks', by: { column: '總浮時' }, order: 'desc', label: '工作', position: 1 }, s)).toBe('準備資料');
    expect(caseQueryValue({ query: 'cell', table: 'velocity:summary', column: '速度', row: 1, unit: '點' }, resolveScenario(velocity()))).toMatchObject({ value: 24, decimals: 1, unit: '點' });
  });
  it('an exercise on the critical tasks takes them in any order and rejects the wrong ones', () => {
    const e: CaseExercise = { id: 'x-path', title: '要徑', statement: '哪些工作在要徑上？', hints: ['找總浮時是 0 的。'], explanation: 'A、B、D、F。', scenario: 'plan', mistakes: [{ answer: { value: 'A、C、D、F' }, rule: 'value.wrong', why: '走了短的那一條' }],
      kind: 'field', blank: { id: 'path', label: '要徑上的工作', query: { query: 'select', table: 'schedule:tasks', column: '代號', where: [{ column: '總浮時', op: '==', value: 0 }] } } };
    const s = resolveScenario(schedule());
    expect(checkCaseAnswer(e, s, referenceCaseAnswer(e, s)).ok).toBe(true);
    for (const value of ['F、D、B、A', 'A, B, D, F', 'a b d f']) expect(checkCaseAnswer(e, s, { value }).ok, value).toBe(true);
    for (const value of ['A、C、D、F', 'A、B、D', 'A、B、C、D、F']) expect(checkCaseAnswer(e, s, { value }).ok, value).toBe(false);
    expect(caseContentProblems({ scenarios: [schedule()], exercises: [e] })).toEqual([]);
  });
});

describe('what the validator refuses', () => {
  const sched = (over: Partial<CaseSchedule>) => scheduleProblems({ ...plan(), ...over });
  const task = (over: Partial<ScheduleTask>) => sched({ changes: undefined, tasks: plan().tasks.map(t => t.id === 'C' ? { ...t, ...over } : t) });
  it('a schedule of the wrong shape', () => {
    expect(scheduleProblems(plan())).toEqual([]);
    expect(sched({ tasks: plan().tasks.slice(0, 1) })).toEqual(['schedule: needs 2–30 tasks']);
    expect(task({ id: 'c' })[0]).toMatch(/distinct codes/);
    expect(task({ id: 'B' })[0]).toMatch(/distinct codes/);
    expect(task({ name: '訪談需求' })[0]).toMatch(/distinct names/);
    expect(task({ name: '一二三四五六七八九十一二三四五' })[0]).toMatch(/at most 14/);
    expect(task({ days: 0 })).toEqual(['schedule: task C: its days are whole, 1–90']);
    expect(task({ days: 2.5 })).toHaveLength(1);
    expect(task({ after: ['A', 'A'] })).toEqual(['schedule: task C: names a task it waits for twice']);
    expect(task({ after: ['F'] })[0]).toMatch(/cycle/);
    expect(task({ after: ['Z'] })).toEqual(['schedule: task C waits for unknown task Z']);
  });
  it('changes without labels, that change nothing, or too many critical paths', () => {
    expect(sched({ changes: [{ label: '原計畫', days: { C: 4 } }] })).toEqual(['schedule: needs changes with distinct labels (not 原計畫)']);
    expect(sched({ changes: [{ label: 'x', days: { C: 2 } }] })[0]).toMatch(/a different number of days/);
    expect(sched({ changes: [{ label: 'x', days: { Z: 2 } }] })[0]).toMatch(/a different number of days/);
    expect(sched({ changes: [{ label: 'x', days: {} }] })[0]).toMatch(/a different number of days/);
    const wide = ['A', 'B', 'C', 'D', 'E'].map(id => ({ id, name: id, days: 2, after: [] }));
    expect(scheduleProblems({ tasks: wide })).toEqual(['schedule: has more than 4 critical paths']);
    expect(scheduleProblems({ tasks: wide.slice(0, 4) })).toEqual([]);
  });
  it('a velocity of the wrong shape', () => {
    expect(velocityProblems(velocity().velocity!)).toEqual([]);
    expect(velocityProblems({ sprints: [20], last: 1, remaining: 10 })[0]).toMatch(/2–26 sprints/);
    expect(velocityProblems({ sprints: [20, 0], last: 1, remaining: 10 })[0]).toMatch(/1–1000 whole points/);
    expect(velocityProblems({ sprints: [20, 22], last: 3, remaining: 10 })).toEqual(['velocity: averages the last 1 or more of its sprints']);
    expect(velocityProblems({ sprints: [20, 22], last: 2, remaining: 0 })).toEqual(['velocity: has 1–100000 whole points remaining']);
  });
  it('a lesson: a written table with the engine\'s name, a chart of a computed table, a question whose answer the page shows', () => {
    const ask = (query: CaseQuery, scenario: CaseScenario): string[] => caseContentProblems({ scenarios: [scenario], exercises: [{ id: 'x', title: 't', statement: 's', hints: ['h'], explanation: 'e', scenario: scenario.id,
      mistakes: [{ answer: { value: '999' }, rule: 'value.wrong', why: 'w' }], kind: 'number', blank: { id: 'b', label: 'l', query } }] });
    const total: CaseQuery = { query: 'cell', table: 'schedule:summary', column: '總工期', row: 1 }, speed: CaseQuery = { query: 'cell', table: 'velocity:summary', column: '速度', row: 1 };
    expect(ask(total, schedule())).toEqual([]);
    expect(ask(total, schedule(true))).toEqual(['exercise x: asks about the computed table schedule:summary of scenario plan, whose worked example shows it']);
    expect(ask(speed, velocity())).toEqual([]);
    expect(ask(speed, velocity(true))).toEqual(['exercise x: asks about the computed table velocity:summary of scenario speed, whose worked example shows it']);
    const table = (id: string) => caseContentProblems({ scenarios: [{ id: 's', title: 't', description: 'd', tables: [{ id, title: 't', head: ['a'], rows: [['1']] }] }], exercises: [] });
    for (const id of ['schedule:tasks', 'velocity:x']) expect(table(id)).toEqual([`scenario s: table ${id}: ids starting with schedule: or velocity: are the engine's`]);
    expect(caseContentProblems({ scenarios: [{ ...schedule(), charts: [{ id: 'c', title: 't', table: 'schedule:tasks', kind: 'bar', x: '代號', series: ['天數'] }] }], exercises: [] })[0]).toMatch(/needs a title and a table of the scenario/);
    expect(caseContentProblems({ scenarios: [{ id: 'empty', title: 't', description: 'd' }], exercises: [] })[0]).toMatch(/a schedule or a velocity$/);
  });
});

describe('the rules in words', () => {
  it('say how every number is worked out, and name a change', () => {
    expect(scheduleRules()).toHaveLength(4);
    for (const word of ['最早開始', '最早完成', '最晚開始', '最晚完成', '總工期', '總浮時', '要徑']) expect(scheduleRules().join('')).toContain(word);
    expect(velocityRules(velocity().velocity!)[0]).toBe('速度 ＝ 最近 3 個 Sprint 完成點數的平均，四捨五入到一位小數。只算完成的故事，做到一半的不算。');
    expect(changeText(plan(), { C: 5, D: 3 })).toBe('「C 建資料庫」由 2 天改成 5 天，「D 寫程式」由 5 天改成 3 天');
  });
});
