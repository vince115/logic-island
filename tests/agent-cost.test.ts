import { describe, expect, it } from 'vitest';
import { costDataProblems, costProblems, costRun, costTotals, type CostExplorer, type CostSettings } from '@/lib/agent/cost';
import { COST } from './support/cost-fixture';

/*
 * AE1 `cost` (docs/curriculum/AG0_AGENT_CAPABILITY.md §5), AG23: the model calls and the tool calls of one task, and what they cost in points and seconds.
 * The numbers below are worked out by hand from tests/support/cost-fixture.ts: a call costs round((fresh × price × 100% or 125% + cached × price × 10% + output × price) / 100,000).
 */
const S: CostSettings = { cache: false, pick: 'big', tools: 'parallel', check: true, rounds: 99, budget: 1e9 };
const run = (id: string, more: Partial<CostSettings> = {}, x: CostExplorer = COST) => costRun(x, id, { ...S, ...more });
const sum = (r: ReturnType<typeof run>) => ({ calls: r.calls.length, input: r.input, cached: r.cached, output: r.output, cost: r.cost, read: r.read, write: r.write, wait: r.wait, ms: r.ms });

describe('one task, with every call of the big model, no cache', () => {
  it('reads what has been said so far on each call, writes what the step says, and waits for the tool', () => {
    const r = run('two'); expect(r.calls.map(c => [c.step, c.tier, c.input, c.cached, c.output, c.cost, c.at, c.read, c.write, c.wait])).toEqual([['s1', 'big', 1200, 0, 100, 170, 0, 1200, 1000, 2000], ['s2', 'big', 1600, 0, 200, 260, 4200, 1600, 2000, 0]]);
    expect(sum(r)).toEqual({ calls: 2, input: 2800, cached: 0, output: 300, cost: 430, read: 2800, write: 3000, wait: 2000, ms: 7800 }); expect(r.end).toBe('right'); expect(r.redone).toBe(0);
  });
  it('three steps: two tools at the same time take as long as the slower one, a tool that cannot run together is waited for on its own', () => {
    const r = run('hard'); expect(r.calls.map(c => [c.input, c.cost, c.at, c.wait])).toEqual([[1200, 170, 0, 4000], [1800, 230, 6200, 3000], [2000, 300, 12000, 0]]); expect(sum(r)).toEqual({ calls: 3, input: 5000, cached: 0, output: 400, cost: 700, read: 5000, write: 4000, wait: 7000, ms: 16000 });
  });
  it('one by one, the same tokens and the same cost take two seconds more', () => {
    const p = run('hard'), s = run('hard', { tools: 'serial' }); expect(s.calls.map(c => c.wait)).toEqual([6000, 3000, 0]); expect(s.ms).toBe(18000); expect(s.ms - p.ms).toBe(2000);
    expect([s.input, s.output, s.cost, s.cached]).toEqual([p.input, p.output, p.cost, p.cached]);
  });
});
describe('the prompt cache', () => {
  it('reads the part that is the same from the beginning at 10%, and writes the rest at 125%', () => {
    const r = run('two', { cache: true }); expect(r.calls.map(c => [c.input, c.cached, c.cost, c.read])).toEqual([[1200, 0, 200, 1200], [1600, 1200, 162, 500]]);
    // 400 × 1,000 ms + 1,200 × 100 ms per 1,000 = 520 ms, rounded to 100 ms.
    expect(sum(r)).toEqual({ calls: 2, input: 2800, cached: 1200, output: 300, cost: 362, read: 1700, write: 3000, wait: 2000, ms: 6700 }); expect(r.cost).toBeLessThan(run('two').cost);
  });
  it('a task of one call only pays the write price, so the cache costs more', () => { expect(run('one', { cache: true }).cost).toBe(200); expect(run('one').cost).toBe(170); expect(run('one').ms).toBe(2200); });
  it('is gone when a tool takes longer than it lives: the next call writes everything again', () => {
    const on = run('wait', { cache: true }), off = run('wait'); expect(on.calls.map(c => [c.input, c.cached, c.cost, c.at])).toEqual([[1200, 0, 200, 0], [1400, 0, 225, 77200]]); expect(off.cost).toBe(360); expect(on.cost).toBe(425); expect(off.ms).toBe(79600);
    const longer = run('wait', { cache: true }, { ...COST, model: { ...COST.model, ttl: 120 } }); expect(longer.calls[1]).toMatchObject({ cached: 1200, cost: 87 }); expect(longer.cost).toBe(287);
  });
});
describe('small and big models', () => {
  it('a small model on a hard step gets it wrong, and without a check the answer is wrong, cheaply', () => {
    const r = run('hard', { pick: 'small', check: false }); expect(r.calls.map(c => [c.tier, c.cost])).toEqual([['small', 68], ['small', 92], ['small', 120]]); expect(sum(r)).toMatchObject({ cost: 280, ms: 11100, read: 2500, write: 1600, wait: 7000 }); expect(r.end).toBe('wrong'); expect(r.wrongAt).toBe('s2');
  });
  it('with a check the program does the wrong step and the ones after it again with the big model, and it costs more than the big model alone', () => {
    const r = run('hard', { pick: 'small' }); expect(r.calls.map(c => [c.step, c.tier, c.input, c.cost, c.redo])).toEqual([['s1', 'small', 1200, 68, false], ['s2', 'small', 1800, 92, false], ['s3', 'small', 2000, 120, false], ['s2', 'big', 1800, 230, true], ['s3', 'big', 2000, 300, true]]);
    expect(sum(r)).toMatchObject({ calls: 5, cost: 810, ms: 20900, wait: 10000 }); expect(r.end).toBe('right'); expect(r.redone).toBe(2); expect(r.cost).toBeGreaterThan(run('hard').cost); expect(r.ms).toBeGreaterThan(run('hard').ms);
  });
  it('small for the easy steps and big for the hard one is right, and cheaper than all big', () => {
    const r = run('hard', { pick: 'mixed' }); expect(r.calls.map(c => [c.tier, c.cost])).toEqual([['small', 68], ['big', 230], ['small', 120]]); expect(sum(r)).toMatchObject({ cost: 418, ms: 12600 }); expect(r.end).toBe('right'); expect(r.redone).toBe(0);
  });
  it('each model has its own cache: the big one reads nothing from what the small one wrote', () => {
    const r = run('hard', { pick: 'mixed', cache: true }); expect(r.calls.map(c => [c.tier, c.input, c.cached, c.cost, c.read])).toEqual([['small', 1200, 0, 80, 600], ['big', 1800, 0, 275, 1800], ['small', 2000, 1200, 85, 500]]); expect(sum(r)).toMatchObject({ cost: 440, cached: 1200, ms: 12100 });
  });
  it('a case with no hard step is the same for every choice that is right', () => { expect(run('two', { pick: 'small' }).end).toBe('right'); expect(run('two', { pick: 'small', check: false }).redone).toBe(0); });
});
describe('limits', () => {
  it('rounds: the call that would be one too many is not made, and the task stops where it is', () => {
    const r = run('hard', { rounds: 2 }); expect(r.end).toBe('rounds'); expect(r.stoppedAt).toBe('s3'); expect(r.calls).toHaveLength(2); expect(r.cost).toBe(400); expect(r.ms).toBe(12000); expect(run('hard', { rounds: 3 }).end).toBe('right');
  });
  it('budget: a call that would go past it is not made; exactly the budget is allowed', () => {
    const r = run('hard', { budget: 500 }); expect(r.end).toBe('budget'); expect(r.stoppedAt).toBe('s3'); expect(r.cost).toBe(400); expect(run('hard', { budget: 400 }).end).toBe('budget'); expect(run('hard', { budget: 700 }).end).toBe('right'); expect(run('hard', { budget: 699 }).end).toBe('budget');
    const none = run('hard', { budget: 100 }); expect(none).toMatchObject({ end: 'budget', stoppedAt: 's1', cost: 0, ms: 0 }); expect(none.calls).toHaveLength(0);
  });
  it('the redo is counted too: a check that needs more calls than are allowed leaves the task unfinished', () => { const r = run('hard', { pick: 'small', rounds: 4 }); expect(r.end).toBe('rounds'); expect(r.stoppedAt).toBe('s3'); expect(r.calls).toHaveLength(4); });
  it('a task is not done when it is stopped, and the totals count the ones that are', () => {
    expect(costTotals(COST, S)).toEqual({ right: 4, cost: 1660, slowest: 79600 }); expect(costTotals(COST, { ...S, rounds: 2 }).right).toBe(3); expect(costTotals(COST, { ...S, pick: 'small', check: false }).right).toBe(3);
  });
});
describe('what is refused', () => {
  it('says what is not there', () => { expect(() => run('x')).toThrow('no case x'); });
  it('the fixture is a good explorer', () => { expect(costProblems(COST)).toEqual([]); });
  it('the data: whole numbers, known tools, a hard step to get wrong, a price for each model', () => {
    const bad = (patch: Partial<CostExplorer>) => costProblems({ ...COST, ...patch }).join('\n');
    expect(bad({ cases: [{ ...COST.cases[0], steps: [{ id: 's1', label: 'x', writes: 10, tools: ['nope'] }] }] })).toContain('step s1: no tool nope');
    expect(bad({ cases: [{ ...COST.cases[0], steps: [{ id: 's1', label: 'x', writes: 0, tools: [] }] }] })).toContain('whole numbers above 0'); expect(bad({ model: { ...COST.model, read: 120 } })).toContain('a cache hit costs less than a token read without the cache, and a write costs more');
    expect(bad({ cases: [COST.cases[0], COST.cases[0]] })).toContain('two cases have the same id'); expect(bad({ case: 'x' })).toContain('no case x'); expect(bad({ settings: { ...COST.settings, rounds: 4 } })).toContain('rounds 4 is not offered');
    expect(bad({ cases: [{ ...COST.cases[0], steps: [{ id: 's1', label: 'x', writes: 10, tools: ['a'] }, { id: 's1', label: 'y', writes: 10, tools: [] }] }] })).toContain('two steps of case one have the same id');
    expect(bad({ cases: [COST.cases[0], { ...COST.cases[0], id: 'two', steps: [{ id: 's1', label: 'x', writes: 10, tools: ['a'] }] }] })).toContain('the last step of case two uses a tool: nobody reads what it gives back');
    expect(costDataProblems(COST)).toEqual([]);
  });
  it('shows what a switch is for: no case where the cache dearer, none faster in parallel, no hard step, no limit that stops anything', () => {
    const only = (...ids: string[]): CostExplorer => ({ ...COST, case: ids[0], cases: COST.cases.filter(c => ids.includes(c.id)) });
    expect(costProblems(only('two', 'hard')).join()).toContain('no case in which the cache costs more'); expect(costProblems(only('one', 'wait')).join()).toContain('no case in which the cache costs less');
    expect(costProblems(only('one', 'two', 'wait')).join()).toContain('no case in which tools at the same time are faster'); expect(costProblems(only('one', 'two', 'hard')).join()).not.toContain('the cache');
    expect(costProblems(only('one', 'two')).join()).toContain('no case in which a small model gets a step wrong');
    expect(costProblems({ ...COST, rounds: [5, 8], budgets: [1500, 800], settings: { ...COST.settings, rounds: 8 } }).join()).toContain('the smallest rounds stops nothing');
    expect(costProblems({ ...COST, budgets: [1500], rounds: [2, 8] }).join()).toContain('the switch limits needs two budgets');
  });
});
