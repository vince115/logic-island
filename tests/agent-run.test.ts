import { describe, expect, it } from 'vitest';
import { changedRows, compareProblems, doneCases, runOf, totals, waysOf, type CompareExplorer, type Run } from '@/lib/agent/run';
import { LIBRARY as x } from './support/agent-fixture';

/* AE1 (docs/curriculum/AG0_AGENT_CAPABILITY.md §5): one run of a fixed flow or of an agent, and whether it did what was asked. */
const tools = (run: Run) => run.steps.flatMap(s => s.by === 'tool' ? [s.tool] : []);

describe('a fixed flow', () => {
  it('does its steps in order, and the program decides each of them', () => {
    const run = runOf(x, 'flow', 'plain');
    expect(run.steps.map(s => s.by)).toEqual(['model', 'tool', 'tool']); expect(tools(run)).toEqual(['find_book', 'hold']);
    expect(run.steps.flatMap(s => s.by === 'tool' ? [s.chosen] : [])).toEqual(['program', 'program']); expect([run.end, run.done]).toEqual(['end', true]);
    expect(run.world.holds).toEqual({ holds1: { book: 'b1', reader: 'r1', open: true } });
  });
  it('stops where a tool refuses or finds nothing, and the program says so', () => {
    const east = runOf(x, 'flow', 'east'), typo = runOf(x, 'flow', 'typo');
    expect([east.end, east.done, tools(east)]).toEqual(['stopped', false, ['find_book', 'hold']]); expect(east.steps.at(-1)).toMatchObject({ by: 'program' }); expect(east.world.holds).toEqual({});
    expect(east.steps.at(-2)).toMatchObject({ by: 'tool', result: { ok: false, error: 'not here' } });
    expect([typo.end, tools(typo)]).toEqual(['stopped', ['find_book']]);
  });
  it('leaves out a step whose condition does not hold', () => {
    expect(tools(runOf(x, 'branch', 'plain'))).toEqual(['find_book', 'hold']); expect(tools(runOf(x, 'branch', 'east'))).toEqual(['find_book', 'move', 'hold']); expect(runOf(x, 'branch', 'east').done).toBe(true);
  });
});
describe('an agent', () => {
  it('asks the model before every tool and once more to end', () => {
    const run = runOf(x, 'agent', 'plain');
    expect(run.steps.map(s => s.by)).toEqual(['model', 'tool', 'model', 'tool', 'model']); expect(run.steps.flatMap(s => s.by === 'tool' ? [s.chosen] : [])).toEqual(['model', 'model']);
    expect([run.end, run.done]).toEqual(['said', true]); expect(run.steps.at(-1)).toMatchObject({ text: 'held', say: 'held' });
  });
  it('takes another way when the case is another', () => {
    expect(x.cases.map(c => tools(runOf(x, 'agent', c.id)))).toEqual([['find_book', 'hold'], ['find_book', 'move', 'hold'], ['find_book', 'ask_desk'], ['find_book', 'hold', 'ask_desk']]);
    expect(['flow', 'branch', 'agent'].map(w => doneCases(x, w))).toEqual([1, 2, 4]);
  });
  it('stops at the most calls, and where no rule fits', () => {
    const short = runOf({ ...x, most: 2 }, 'agent', 'plain'); expect([short.end, totals(short).models, tools(short)]).toEqual(['most', 2, ['find_book', 'hold']]); expect(short.steps.at(-1)!.by).toBe('program');
    const lost = runOf({ ...x, rules: x.rules.slice(0, 1) }, 'agent', 'plain'); expect([lost.end, totals(lost).models]).toEqual(['lost', 1]);
  });
  it('what it says does not make it done: the tables do', () => {
    const boast = { ...x, rules: [{ when: [], thought: 'sure', say: 'held' }] }, run = runOf(boast, 'agent', 'plain'); expect([run.end, run.done]).toEqual(['said', false]);
  });
});
describe('what a run takes', () => {
  it('every model call reads all that came before it', () => {
    // 3 calls: 100, 100 + 10 + 20, 100 + 10 + 20 + 10 + 5 read, 10 written each.
    expect(totals(runOf(x, 'agent', 'plain'))).toEqual({ models: 3, tools: 2, input: 375, output: 30, tokens: 405, seconds: 8 });
    expect(totals(runOf(x, 'flow', 'plain'))).toEqual({ models: 1, tools: 2, input: 50, output: 5, tokens: 55, seconds: 4 });
  });
  it('agrees with the formula for equal rounds', () => {
    const same = { ...x, tools: x.tools.map(t => ({ ...t, tokens: 30 })) }, { base, output } = x.model;
    for (const c of x.cases) { const t = totals(runOf(same, 'agent', c.id)), n = t.models; expect(t.input, c.id).toBe(n * base + (output + 30) * n * (n - 1) / 2); }
  });
  it('a run leaves the tables of the next one alone', () => { runOf(x, 'agent', 'east'); expect(x.world.books.b2.place).toBe('east'); expect(runOf(x, 'agent', 'east')).toEqual(runOf(x, 'agent', 'east')); });
});
it('tells which rows are new and which are not what they were', () => {
  expect(changedRows(x.world, runOf(x, 'agent', 'east').world)).toEqual([{ table: 'books', id: 'b2', row: { title: 'B', place: 'home' }, added: false }, { table: 'holds', id: 'holds1', row: { book: 'b2', reader: 'r1', open: true }, added: true }]);
  expect(changedRows(x.world, runOf(x, 'flow', 'typo').world)).toEqual([]);
});
it('names its ways, and refuses one that is not there', () => {
  expect(waysOf(x)).toEqual([{ id: 'flow', label: 'fixed' }, { id: 'branch', label: 'with a branch' }, { id: 'agent', label: 'Agent 自己決定' }]);
  expect(() => runOf(x, 'z', 'plain')).toThrow('no way z'); expect(() => runOf(x, 'agent', 'z')).toThrow('no case z');
});
describe('data that shows nothing is refused', () => {
  const bad = (over: Partial<CompareExplorer>) => compareProblems({ ...x, ...over }).join('; '), [first, ...rest] = x.rules;
  it('the example itself is sound', () => { expect(compareProblems(x)).toEqual([]); });
  it('names that are not there', () => {
    expect(bad({ case: 'z' })).toContain('no case z'); expect(bad({ way: 'z' })).toContain('no way z');
    expect(bad({ rules: [{ ...first, call: { tool: 'fly', args: {} } }, ...rest] })).toContain('no tool fly'); expect(bad({ rules: [{ when: [{ tool: 'fly', is: 'new' }], thought: 'a', say: 'b' }, ...x.rules] })).toContain('no tool fly');
    expect(bad({ rules: [{ ...first, call: { tool: 'find_book', args: {} } }, ...rest] })).toContain('find_book takes title'); expect(bad({ rules: [{ ...first, call: { tool: 'find_book', args: { title: 'A', loud: true } } }, ...rest] })).toContain('find_book takes title');
    expect(bad({ rules: [{ ...first, call: { tool: 'find_book', args: { title: { from: 'request', field: 'name' } } } }, ...rest] })).toContain('no name in the request');
    expect(bad({ tools: x.tools.map(t => t.name === 'move' ? { ...t, act: { kind: 'set', table: 'shelves', row: 'book', put: {} } } : t) })).toContain('no table shelves');
  });
  it('a rule does one thing, and every rule is used', () => {
    expect(bad({ rules: [{ ...first, say: 'and' }, ...rest] })).toContain('rule 1 calls a tool or ends, not both'); expect(bad({ rules: [...x.rules, { when: [{ tool: 'hold', is: 'done' }], thought: 'never', say: 'never' }] })).toContain('rule 8 is never used');
  });
  it('an agent that never ends', () => { expect(bad({ rules: [{ when: [], thought: 'again', call: { tool: 'find_book', args: { title: 'A' } } }] })).toContain('does not end'); });
  it('a comparison in which nothing differs', () => {
    expect(bad({ cases: [x.cases[0]] })).toContain('at least 2 cases'); expect(bad({ cases: [x.cases[0], { ...x.cases[0], id: 'again' }] })).toContain('every way does every case');
    expect(bad({ cases: [x.cases[1], { ...x.cases[1], id: 'again' }], case: 'east' })).toContain('the fixed flow flow does no case');
  });
  it('a goal that holds before anything is done', () => { expect(bad({ cases: [...x.cases, { ...x.cases[0], id: 'given', goals: [{ table: 'books', where: { title: 'A' } }] }] })).toContain('case given is done before it starts'); });
});
