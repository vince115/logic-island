import { describe, expect, it } from 'vitest';
import { PATTERNS, patternDataProblems, patternProblems, patternRun, patternTotals, promptsOf, simplest, type PatternData, type PatternExplorer } from '@/lib/agent/patterns';
import { SHOP } from './support/agent-fixture';

/* AE2 `patterns` (AG11): the same letter through six ways of putting model calls together. Every number is worked out by hand here. */
const run = (pattern: (typeof PATTERNS)[number], id: string) => patternRun(SHOP, pattern, id), fates = (pattern: (typeof PATTERNS)[number], id: string) => Object.fromEntries(run(pattern, id).fates.map(f => [f.task, f.fate]));
describe('one call', () => {
  it('has the rules of every kind with it, so it looks after fewer things', () => {
    // 5 things at a time, less one for each further kind of rules: 3 kinds leave 3.
    const r = run('single', 'return'); expect(r.events).toHaveLength(1); expect(r.events[0]).toMatchObject({ who: 'answer', input: 100 + 3 * 400 + 50, output: 30 + 20 + 40, at: 0, to: 2 + 1 + 1 + 2 });
    expect(fates('single', 'return')).toEqual({ may: 'done', sum: 'done', back: 'done', sorry: 'missed' }); expect(r.right).toBe(false); expect(run('single', 'where').right).toBe(true);
  });
});
describe('a chain', () => {
  it('goes through all its steps, each with its own rules only, reads what was written, and knows nothing else', () => {
    const r = run('chain', 'where'); expect(r.events.map(e => [e.who, e.tasks])).toEqual([['step', ['status', 'date']], ['step', []]]); expect(r.events[1]).toMatchObject({ input: 100 + 400 + 50 + 30, output: 10, at: 4, to: 6 });
    expect(fates('chain', 'where')).toEqual({ status: 'done', date: 'done' }); expect(fates('chain', 'return')).toEqual({ may: 'done', sum: 'done', back: 'done', sorry: 'done' }); expect(fates('chain', 'two')).toMatchObject({ unlock: 'unplanned', status: 'done' });
  });
});
describe('a route', () => {
  it('carries one kind’s rules, looks after more, and cannot do what another kind needs', () => {
    const r = run('route', 'return'); expect(r.events.map(e => e.who)).toEqual(['sort', 'answer']); expect(r.events[0]).toMatchObject({ input: 150, output: 10, at: 0, to: 2 }); expect(r.events[1]).toMatchObject({ input: 100 + 400 + 50 }); expect(r.right).toBe(true);
    expect(fates('route', 'two')).toEqual({ unlock: 'done', status: 'rules', date: 'rules' });
  });
});
describe('parts at the same time', () => {
  it('takes as long as the slowest, and a part does not see what another writes', () => {
    const r = run('parallel', 'return'); expect(new Set(r.events.map(e => e.at))).toEqual(new Set([0])); expect(r.seconds).toBe(Math.max(...r.events.map(e => e.to))); expect(fates('parallel', 'return')).toEqual({ may: 'done', sum: 'early', back: 'early', sorry: 'done' });
    expect(run('parallel', 'where').right).toBe(true);
  });
});
describe('one that shares out the work', () => {
  it('works out the parts from the letter, keeps together what belongs together, and puts it together at the end', () => {
    const r = run('workers', 'two'); expect(r.events.map(e => e.who)).toEqual(['split', 'work', 'work', 'join']); expect(r.events.slice(1, 3).map(e => e.tasks)).toEqual([['unlock'], ['status', 'date']]); expect(r.events[1].at).toBe(r.events[2].at); expect(r.events[3].at).toBe(Math.max(r.events[1].to, r.events[2].to)); expect(r.right).toBe(true);
    expect(r.events[3]).toMatchObject({ input: 100 + 20 + 30, output: 50 }); expect(run('workers', 'return').right).toBe(true); expect(run('workers', 'return').events[1].tasks).toEqual(['may', 'sum', 'back']);
  });
});
describe('one that looks it over', () => {
  it('finds what is missing or wrong, and writes it again until nothing is', () => {
    const r = run('review', 'angry'); expect(fates('single', 'angry')).toEqual({ status: 'done', sorry: 'slip' }); expect(r.events.map(e => [e.who, e.tasks])).toEqual([['answer', ['status', 'sorry']], ['check', ['sorry']], ['again', ['sorry']], ['check', []]]); expect(r.right).toBe(true);
    expect(r.events[1]).toMatchObject({ input: 100 + 1200 + 50 + 35, output: 10 }); expect(r.events[2]).toMatchObject({ input: 100 + 1200 + 50 + 35 + 10, output: 35 }); expect(run('review', 'where').events).toHaveLength(2);
  });
  it('gives up after three', () => { const hard: PatternData = { ...SHOP, focus: 3, cases: [{ id: 'x', label: 'x', tokens: 50, kinds: ['order', 'refund', 'account'], tasks: ['status', 'date', 'may', 'sum', 'back'] }] }; const r = patternRun(hard, 'review', 'x'); expect(r.events.filter(e => e.who === 'again')).toHaveLength(2); expect(r.right).toBe(false); });
});
describe('all of them', () => {
  it('counts the letters that are right, the tokens and the slowest', () => { const t = patternTotals(SHOP, 'route'); expect(t).toEqual({ right: SHOP.cases.filter(c => run('route', c.id).right).length, tokens: SHOP.cases.reduce((n, c) => n + run('route', c.id).tokens, 0), slowest: Math.max(...SHOP.cases.map(c => run('route', c.id).seconds)) }); });
  it('says how many prompts each takes to write', () => expect(PATTERNS.map(p => promptsOf(SHOP, p))).toEqual([1, 2, 4, 3, 3, 2]));
  it('the simplest that does it is the one with the fewest prompts, and the fewest tokens among those', () => {
    expect(simplest({ ...SHOP, cases: SHOP.cases.filter(c => c.id === 'where') })).toBe('single'); expect(simplest({ ...SHOP, cases: SHOP.cases.filter(c => ['where', 'return'].includes(c.id)) })).toBe('chain'); expect(simplest(SHOP)).toBe('review'); expect(simplest(SHOP, { seconds: 5 })).toBeUndefined();
  });
});
describe('what can be wrong with the data', () => {
  const broken = (patch: Partial<PatternData>) => patternDataProblems({ ...SHOP, ...patch });
  it('is nothing here', () => expect(patternDataProblems(SHOP)).toEqual([]));
  it('finds what does not fit', () => {
    expect(broken({ cases: [...SHOP.cases, SHOP.cases[0]] })).toContain('two cases have the same id'); expect(broken({ tasks: [...SHOP.tasks, SHOP.tasks[0]] })).toContain('two tasks have the same id'); expect(broken({ steps: [['nothing']] })).toContain('no task nothing'); expect(broken({ parts: [['status'], ['status']] })).toContain('status is in two parts'); expect(broken({ steps: [['sum'], ['may']] })).toContain('step 1: sum needs may, which comes later');
    expect(broken({ focus: 2 })).toContain('with the rules of 3 kinds a call has no room for a task'); expect(broken({ cases: [{ ...SHOP.cases[0], kinds: ['refund'] }] })).toContain('case where: status is of a kind that the case is not'); expect(broken({ cases: [{ ...SHOP.cases[0], slips: ['sorry'] }] })).toContain('case where: sorry slips, and is not one of its tasks'); expect(broken({ cases: [{ ...SHOP.cases[0], tasks: ['sum'], kinds: ['refund'] }] })).toContain('case where: sum needs may, which is not there before it'); expect(broken({ model: { ...SHOP.model, base: 0 } })).toContain('tokens and seconds are whole numbers above 0');
  });
  const explorer: PatternExplorer = { ...SHOP, view: 'patterns', id: 'x', title: 't', description: 'd', case: 'where', pattern: 'single', offered: PATTERNS };
  it('an explorer offers ways that differ, and each letter can be done by one of them', () => {
    expect(patternProblems(explorer)).toEqual([]); expect(patternProblems({ ...explorer, case: 'none' })).toContain('no case none'); expect(patternProblems({ ...explorer, offered: ['single'] })).toContain('there are at least two patterns to choose from'); expect(patternProblems({ ...explorer, pattern: 'chain', offered: ['single', 'route'] })).toContain('chain is not offered'); expect(patternProblems({ ...explorer, offered: ['single', 'route'] })).toContain('case angry: none of the patterns does it');
  });
});
