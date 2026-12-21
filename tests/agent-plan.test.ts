import { describe, expect, it } from 'vitest';
import { PLAN_END_WORDS, planFor, planProblems, planRun, scheduleOf, todoAt, type PlanCase, type PlanExplorer, type PlanSettings } from '@/lib/agent/plan';
import { PLAN } from './support/agent-fixture';

/* AE2 `plan` (docs/curriculum/AG0_AGENT_CAPABILITY.md §5): planned at once or step by step, and what is done when a step fails. */
const run = (id: string, set: Partial<PlanSettings> = {}, x: PlanExplorer = PLAN) => planRun(x, id, set), steps = { way: 'steps' } as const, replan = { fail: 'replan' } as const, retry = { fail: 'retry' } as const;
const work = (id: string, set: Partial<PlanSettings> = {}) => run(id, set).events.flatMap(e => e.kind === 'work' ? [e.jobs.map(j => `${j.id} ${j.got}`).join(', ')] : []);
const withCase = (id: string, change: Partial<PlanCase>): PlanExplorer => ({ ...PLAN, cases: PLAN.cases.map(c => c.id === id ? { ...c, ...change } : c) });
const ids = (list?: readonly { id: string }[]) => list?.map(j => j.id);

describe('the plan', () => {
  it('is the least work that gets there, in an order that works', () => { expect(ids(planFor(PLAN, []))).toEqual(['a', 'b', 'c', 'e']); });
  it('leaves out what is there already', () => { expect(ids(planFor(PLAN, ['A', 'B']))).toEqual(['c', 'e']); });
  it('goes round a job that is gone, and by way of a need that has turned up', () => {
    expect(ids(planFor(PLAN, ['A', 'B'], { gone: new Set(['c']) }))).toEqual(['d', 'e']); expect(ids(planFor(PLAN, ['A', 'B'], { more: new Map([['c', ['U']]]) }))).toEqual(['u', 'c', 'e']);
    // The round way is shorter once the need costs more than the other job.
    const dear = { ...PLAN, jobs: PLAN.jobs.map(j => j.id === 'u' ? { ...j, seconds: 25 } : j) }; expect(ids(planFor(dear, ['A', 'B'], { more: new Map([['c', ['U']]]) }))).toEqual(['d', 'e']);
  });
  it('is not there when nothing gives the last thing', () => { expect(planFor(PLAN, [], { gone: new Set(['e']) })).toBeUndefined(); });
});
describe('planned at once', () => {
  it('asks the model once, and does together what waits for nothing', () => {
    expect(work('smooth')).toEqual(['a done, b done', 'c done', 'e done']); expect(run('smooth')).toMatchObject({ end: 'done', done: true, models: 1, tokens: 200 + 4 * 15, seconds: 2 + 20 + 30 + 10, wasted: [] });
  });
  it('or one after another', () => { expect(work('smooth', { together: false })).toEqual(['a done', 'b done', 'c done', 'e done']); expect(run('smooth', { together: false }).seconds).toBe(2 + 70); });
  it('stops at a step that fails, with the others of its batch done', () => { expect(work('busy')).toEqual(['a done, b done', 'c busy']); expect(run('busy')).toMatchObject({ end: 'stopped', done: false, models: 1 }); });
  it('tries again: that helps when the trouble was for the moment, and only then', () => {
    expect(work('busy', retry)).toEqual(['a done, b done', 'c busy', 'c done', 'e done']); expect(run('busy', retry)).toMatchObject({ done: true, models: 1, seconds: 62 + 30 });
    expect(work('gone', retry)).toEqual(['a done, b done', 'c gone', 'c gone', 'c gone']); expect(run('gone', retry)).toMatchObject({ end: 'stopped', done: false }); expect(run('needs', retry).end).toBe('stopped');
  });
  it('plans again with what it has and what it has heard', () => {
    const r = run('busy', replan); expect(r).toMatchObject({ done: true, models: 2, seconds: 62 + 30 + 2 }); expect(r.tokens).toBe(260 + 200 + 60 + 100 + 50 + 25 + 2 * 15);
    expect(work('gone', replan)).toEqual(['a done, b done', 'c gone', 'd done', 'e done']); expect(run('gone', replan)).toMatchObject({ done: true, wasted: ['a'] }); expect(run('gone')).toMatchObject({ done: false, wasted: [] }); expect(work('needs', replan)).toEqual(['a done, b done', 'c needs', 'u done', 'c done', 'e done']); expect(run('needs', replan).wasted).toEqual([]);
  });
  it('says that it cannot be done when no plan is left', () => { const r = run('never', replan); expect(r).toMatchObject({ end: 'none', done: false, models: 2 }); expect(r.events.at(-1)).toMatchObject({ kind: 'model', what: 'replan', plan: undefined }); });
});
describe('step by step', () => {
  it('asks before every step and once more at the end, and reads all of it each time', () => {
    const r = run('smooth', steps); expect(work('smooth', steps)).toEqual(['a done', 'b done', 'c done', 'e done']); expect(r.events.flatMap(e => e.kind === 'model' ? [e.input] : [])).toEqual([200, 340, 430, 550, 620]); expect(r).toMatchObject({ done: true, models: 5, tokens: 2140 + 5 * 40, seconds: 5 * 2 + 70 });
  });
  it('sees a failure by itself, whatever the program does with one', () => { for (const fail of ['stop', 'retry', 'replan'] as const) { expect(work('gone', { ...steps, fail })).toEqual(['a done', 'b done', 'c gone', 'd done', 'e done']); expect(run('busy', { ...steps, fail }).done).toBe(true); } expect(run('never', steps).end).toBe('none'); });
});
describe('the list of things to do', () => {
  const at = (id: string, set: Partial<PlanSettings>, n: number) => todoAt(run(id, set), n).map(t => `${t.id} ${t.state}`);
  it('follows the plan, one event after another', () => { expect(at('smooth', {}, 0)).toEqual([]); expect(at('smooth', {}, 1)).toEqual(['a todo', 'b todo', 'c todo', 'e todo']); expect(at('smooth', {}, 2)).toEqual(['a done', 'b done', 'c todo', 'e todo']); expect(at('smooth', {}, 4)).toEqual(['a done', 'b done', 'c done', 'e done']); });
  it('keeps what failed, and shows what a new plan adds and drops', () => {
    expect(at('gone', replan, 3)).toEqual(['a done', 'b done', 'c failed', 'e todo']); expect(at('gone', replan, 4)).toEqual(['a done', 'b done', 'c failed', 'd todo', 'e todo']); expect(at('needs', replan, 4)).toEqual(['a done', 'b done', 'c todo', 'e todo', 'u todo'].sort((x, y) => 'abucde'.indexOf(x[0]) - 'abucde'.indexOf(y[0])));
    const drops = withCase('gone', { trouble: [{ job: 'a', kind: 'gone', error: 'closed' }] }); expect(todoAt(run('gone', replan, drops), 3).map(t => `${t.id} ${t.state}`)).toEqual(['a failed', 'b done', 'c dropped', 'd todo', 'e todo']);
  });
});
describe('a schedule of one\'s own', () => {
  it('runs batch by batch', () => { expect(scheduleOf(PLAN, { a: 1, b: 1, c: 2, e: 3 })).toEqual({ early: [], unneeded: [], reached: true, seconds: 20 + 30 + 10 }); });
  it('says what is too early, what nobody needs, and whether it gets there', () => {
    expect(scheduleOf(PLAN, { a: 1, b: 1, c: 1, e: 2 })).toMatchObject({ early: [{ id: 'c', missing: ['A'] }, { id: 'e', missing: ['C'] }], reached: false }); expect(scheduleOf(PLAN, { a: 1, b: 1, c: 2, e: 3, x: 1 })).toMatchObject({ unneeded: ['x'], reached: true });
    // Two ways to the same thing: the later one is for nothing.
    expect(scheduleOf(PLAN, { a: 1, b: 1, d: 1, c: 2, e: 3 })).toMatchObject({ unneeded: ['a', 'c'], reached: true, seconds: 50 + 30 + 10 }); expect(scheduleOf(PLAN, {})).toEqual({ early: [], unneeded: [], reached: false, seconds: 0 });
  });
});
describe('planProblems', () => {
  it('passes the fixture', () => { expect(planProblems(PLAN)).toEqual([]); expect(new Set(Object.values(PLAN_END_WORDS)).size).toBe(3); });
  const jobs = (change: (j: PlanExplorer['jobs'][number]) => object) => ({ ...PLAN, jobs: PLAN.jobs.map(j => ({ ...j, ...change(j) })) });
  it.each<[string, PlanExplorer]>([
    ['no case nowhere', { ...PLAN, case: 'nowhere' }], ['two jobs have the same id', jobs(j => j.id === 'x' ? { id: 'a' } : {})], ['two cases have the same id', { ...PLAN, cases: [...PLAN.cases, PLAN.cases[0]] }], ['nothing gives Z', { ...PLAN, goal: 'Z' }], ['nothing gives Q', jobs(j => j.id === 'a' ? { needs: ['Q'] } : {})],
    ['there are 2 to 10 jobs', { ...PLAN, jobs: PLAN.jobs.slice(0, 1) }], ['tokens and seconds are whole numbers above 0', { ...PLAN, model: { ...PLAN.model, line: 0 } }], ['a text is empty', jobs(j => j.id === 'a' ? { label: ' ' } : {})], ['a switch is offered twice', { ...PLAN, switches: ['way', 'way'] }],
    ['case busy: no job z', withCase('busy', { trouble: [{ job: 'z', kind: 'busy', error: 'x' }] })], ['case needs: a need that turns up has to be named, and only then', withCase('needs', { trouble: [{ job: 'c', kind: 'needs', error: 'x' }] })], ['case needs: nothing gives V', withCase('needs', { trouble: [{ job: 'c', kind: 'needs', needs: 'V', error: 'x' }] })],
    ['case busy: two troubles with c', withCase('busy', { trouble: [{ job: 'c', kind: 'busy', error: 'x' }, { job: 'c', kind: 'gone', error: 'y' }] })], ['case busy: the trouble with d never comes', withCase('busy', { trouble: [{ job: 'd', kind: 'busy', error: 'x' }] })],
    ['case never: cannot be done, and does not say so', withCase('never', { never: undefined })], ['case gone: can be done, though it says that it cannot', withCase('gone', { never: true })], ['there is no case without trouble', { ...PLAN, cases: PLAN.cases.slice(1), case: 'busy' }],
    ['job x is never done, and does not say so', jobs(j => j.id === 'x' ? { extra: undefined } : {})], ['job a is done, though it says that nobody needs it', jobs(j => j.id === 'a' ? { extra: true } : {})],
    ['the switch together changes nothing', { ...jobs(j => j.id === 'b' ? { needs: ['A'] } : j.id === 'c' ? { needs: ['B'] } : {}), switches: ['together'] }], ['the switch fail changes nothing', { ...PLAN, cases: PLAN.cases.slice(0, 1), jobs: PLAN.jobs.filter(j => 'abce'.includes(j.id)), switches: ['fail'] }],
  ])('%s', (message, x) => { expect(planProblems(x)).toContain(message); });
});
