import { describe, expect, it } from 'vitest';
import { fixedBy, LOOP_END_WORDS, loopProblems, loopRun, messagesOf, type LoopCase, type LoopExplorer, type LoopSettings } from '@/lib/agent/loop';
import { LOOPS } from './support/agent-fixture';

/* AE1 `loop` (docs/curriculum/AG0_AGENT_CAPABILITY.md §5): think, act, look, and when the program stops it. */
const run = (id: string, set: Partial<LoopSettings> = {}, x: LoopExplorer = LOOPS) => loopRun(x, id, set);
const withCase = (id: string, change: Partial<LoopCase>): LoopExplorer => ({ ...LOOPS, cases: LOOPS.cases.map(c => c.id === id ? { ...c, ...change } : c) });
describe('a run', () => {
  it('thinks, acts and looks in turns, until it answers', () => {
    const r = run('sky', { fix: 1 }); expect(r.rounds.map(k => [k.thought, k.call?.tool, k.seen?.ok && k.seen.rows.length])).toEqual([['where is it', 'find_place', 1], ['now the sky', 'sky', 1], ['I know', undefined, undefined]]);
    expect(r).toMatchObject({ end: 'said', done: true, answer: 'rain', models: 3, tools: 2, seconds: 3 * 2 + 1 + 2 }); expect(r.rounds[1].call).toEqual({ id: 'call_2', tool: 'sky', args: { town: 'east' } });
  });
  it('reads everything again each time, so every round is longer than the last', () => {
    const r = run('sky', { fix: 1 }); expect(r.rounds.map(k => k.input)).toEqual([200, 200 + 40 + 30, 200 + 2 * 40 + 30 + 20]); expect(r.tokens).toBe(200 + 270 + 330 + 3 * 40);
  });
  it('asked once it has no tools: it is short, and says what it thinks', () => { expect(run('sky', { way: 'once' })).toMatchObject({ models: 1, tools: 0, tokens: 90, seconds: 2, answer: 'sun', done: false, end: 'said' }); expect(run('sky', { way: 'once' }).rounds).toHaveLength(1); });
  it('tells a request that was refused from one that found nothing', () => {
    const shut: LoopExplorer = { ...withCase('lost', { rules: [{ when: [{ ask: 'close', is: 'failed' }], move: { thought: 'refused', say: 'it would not', answer: 'none' } }, { when: [{ ask: 'close', is: 'empty' }], move: { thought: 'nothing', say: 'there is none', answer: 'x' } }, { when: [], move: { thought: 'close it', call: { key: 'close', tool: 'close', args: { place: 'p1' } } } }] }),
      tools: [...LOOPS.tools, { name: 'close', does: 'closes a place', params: { place: 'its number' }, seconds: 1, tokens: 5, act: { kind: 'set', table: 'places', row: 'place', put: { open: 'no' }, needs: [{ table: 'places', row: 'place', field: 'open', is: 'yes', error: 'it is not open' }] } }] };
    expect(run('lost', {}, shut)).toMatchObject({ end: 'said', answer: 'none', models: 2 }); expect(messagesOf(shut, 'lost')[2]).toMatchObject({ role: 'tool', text: 'it is not open' });
  });
  it('leaves the tables it was given as they were', () => { const before = JSON.stringify(LOOPS.world); run('lend', { check: true }); expect(JSON.stringify(LOOPS.world)).toBe(before); });
});
describe('a wrong step', () => {
  it('is taken unless it is put right, and only there does that help', () => {
    expect(run('sky')).toMatchObject({ done: false, answer: 'sun', models: 2 }); expect(run('sky').rounds.map(r => r.slip)).toEqual([true, false]); expect(run('sky', { fix: 1 }).rounds[0]).toMatchObject({ slip: false, fixed: true });
    expect(run('sky', { fix: 2 })).toMatchObject({ done: false, answer: 'sun' }); expect(run('sky', { fix: 2 }).rounds[1].fixed).toBe(false); expect(fixedBy(LOOPS, 'sky')).toBe(1); expect(fixedBy(LOOPS, 'lost')).toBeUndefined();
  });
});
describe('when it stops', () => {
  it('at the limit, with the last tool already run', () => { for (const most of LOOPS.limits) expect(run('lost', { most })).toMatchObject({ end: 'most', models: most, tools: most, done: false, answer: undefined }); });
  it('when the same step gives the same thing twice in a row', () => {
    expect(run('lost', { same: 'last' })).toMatchObject({ end: 'same', models: 2, tools: 2 }); expect(run('sky', { same: 'last', fix: 1 }).end).toBe('said');
    // Two steps in turn are never the same twice in a row: only the limit stops them.
    const turns = withCase('lost', { rules: [{ when: [{ last: 'a' }], move: { thought: 'the other', call: { key: 'b', tool: 'sky', args: { town: 'north' } } } }, { when: [], move: { thought: 'one', call: { key: 'a', tool: 'find_place', args: { name: 'zooo' } } } }] });
    expect(run('lost', { same: 'last', most: 8 }, turns)).toMatchObject({ end: 'most', models: 8 });
    // Held against every step so far, the third one is the first again.
    expect(run('lost', { same: 'any', most: 8 }, turns)).toMatchObject({ end: 'same', models: 3 }); expect(run('lost', { same: 'any' })).toMatchObject({ end: 'same', models: 2 }); expect(run('sky', { same: 'any', fix: 1 }).end).toBe('said');
    // Another request that finds as little is another step.
    const names = withCase('lost', { rules: [{ when: [{ last: 'a' }], move: { thought: 'the other', call: { key: 'b', tool: 'find_place', args: { name: 'zooooo' } } } }, { when: [], move: { thought: 'one', call: { key: 'a', tool: 'find_place', args: { name: 'zooo' } } } }] }); expect(run('lost', { same: 'last' }, names)).toMatchObject({ end: 'most' }); expect(run('lost', { same: 'any' }, names)).toMatchObject({ end: 'same', models: 3 });
    // A step that finds something else the second time is no such thing.
    const again = withCase('lend', { rules: [{ when: [], move: { thought: 'more', call: { key: 'lend', tool: 'lend', args: { thing: 'ball' } } } }] }); for (const same of ['last', 'any'] as const) expect(run('lend', { same }, again).end).toBe('most');
  });
  it('only when the tables say so, if the program looks', () => {
    expect(run('lend')).toMatchObject({ end: 'said', done: false, models: 1 }); const r = run('lend', { check: true }); expect(r).toMatchObject({ end: 'said', done: true, models: 3, tools: 1 }); expect(r.rounds[0]).toMatchObject({ say: 'it is done', note: 'nothing is lent yet' });
    expect(r.rounds.map(k => k.input)).toEqual([200, 200 + 40 + 15, 200 + 2 * 40 + 15 + 10]); // Stopped right after the work was done: the tables say so, though the model never did.
    expect(run('lend', { check: true, most: 2 })).toMatchObject({ end: 'most', done: true }); expect(run('sky', { fix: 1, most: 2 })).toMatchObject({ end: 'most', done: false, answer: undefined });
    const stubborn = withCase('lend', { rules: [{ when: [], move: { thought: 'done', say: 'it is done' } }] }); expect(run('lend', { check: true }, stubborn)).toMatchObject({ end: 'most', models: 4 });
  });
  it('a program cannot look whether an answer is true: it lets it through', () => { expect(run('sky', { check: true })).toMatchObject({ end: 'said', done: false, models: 2 }); });
  it('says why, in different words', () => { expect(new Set(Object.values(LOOP_END_WORDS)).size).toBe(3); });
});
describe('the messages', () => {
  it('a request and its result go together, under one id', () => {
    const m = messagesOf(LOOPS, 'sky', { fix: 1 }); expect(m.map(k => [k.role, k.id])).toEqual([['user', undefined], ['model', 'call_1'], ['tool', 'call_1'], ['model', 'call_2'], ['tool', 'call_2'], ['model', undefined]]); expect(m.map(k => k.round)).toEqual([0, 1, 1, 2, 2, 3]);
  });
  it('what the program says comes after what the model said', () => { expect(messagesOf(LOOPS, 'lend', { check: true }).map(k => k.role)).toEqual(['user', 'model', 'program', 'model', 'tool', 'model']); });
});
describe('loopProblems', () => {
  it('passes the fixture', () => { expect(loopProblems(LOOPS)).toEqual([]); });
  it.each<[string, LoopExplorer]>([
    ['no case nowhere', { ...LOOPS, case: 'nowhere' }], ['the limit 3 is not offered', { ...LOOPS, settings: { ...LOOPS.settings, most: 3 } }], ['limits are whole numbers above 0, each once', { ...LOOPS, limits: [4, 4] }], ['a switch is offered twice', { ...LOOPS, switches: ['way', 'way'] }],
    ['two tools have the same name', { ...LOOPS, tools: [...LOOPS.tools, LOOPS.tools[0]] }], ['tokens and seconds are whole numbers above 0', { ...LOOPS, model: { ...LOOPS.model, note: 0 } }],
    ['case sky: no tool nothing', withCase('sky', { rules: [{ when: [], move: { thought: 'x', call: { key: 'a', tool: 'nothing', args: {} } } }] })],
    ['case sky: find_place takes name', withCase('sky', { rules: [{ when: [], move: { thought: 'x', call: { key: 'a', tool: 'find_place', args: { town: 'x' } } } }] })],
    ['case sky: a move uses a tool or answers, not both', withCase('sky', { rules: [{ when: [], move: { thought: 'x' } }] })],
    ['case sky: nothing is called ghost', withCase('sky', { rules: [{ when: [{ ask: 'ghost', is: 'done' }], move: { thought: 'x', say: 'y', answer: 'z' } }] })],
    ['case sky: what is true is not in the tables', withCase('sky', { truth: { table: 'skies', row: 's9', field: 'sky' } })],
    ['case lend: needs a goal or a true answer', withCase('lend', { goals: undefined })], ['case lend: has a goal, but nothing for the program to say', withCase('lend', { missing: undefined })],
    ['case lend: is done before it starts', { ...withCase('lend', {}), world: { ...LOOPS.world, lent: { l0: { thing: 'ball' } } } }],
    ['case sky: is never done, however it is put right, and does not say so', withCase('sky', { truth: 'snow' })], ['case lost: is never done, however it is put right, and does not say so', withCase('lost', { never: undefined })], ['case lend: is done, though it says that it never is', withCase('lend', { never: true })],
    ['case sky: rule 4 is never used', withCase('sky', { rules: [...LOOPS.cases[0].rules, { when: [], move: { thought: 'never', say: 'x', answer: 'y' } }] })],
    ['case lost: the answer says 7, which nobody gave the model', withCase('lost', { rules: [{ when: [], move: { thought: 'x', say: 'there are 7', answer: 'none' } }] })],
    ['the switch same changes nothing', { ...LOOPS, cases: LOOPS.cases.filter(c => c.id !== 'lost'), switches: ['same'] }], ['the switch fix changes nothing', { ...LOOPS, cases: LOOPS.cases.filter(c => c.id !== 'sky'), case: 'lost', switches: ['fix'] }],
  ])('%s', (message, x) => { expect(loopProblems(x)).toContain(message); });
  it('a wrong step taken again and again is one mistake: the first time counts', () => {
    const over = withCase('lost', { never: undefined, truth: 'east', rules: [{ when: [{ ask: 'place', is: 'done' }], move: { thought: 'there', say: 'in the east', answer: { from: 'place', field: 'town' } } }, { when: [{ ask: 'place', is: 'empty' }], move: { thought: 'another name', call: { key: 'place', tool: 'find_place', args: { name: 'zoo' } } }, slip: { thought: 'again', call: { key: 'place', tool: 'find_place', args: { name: 'zooo' } } } }, { when: [], move: { thought: 'look', call: { key: 'place', tool: 'find_place', args: { name: 'zooo' } } } }] });
    expect(loopProblems(over)).toEqual([]); expect(fixedBy(over, 'lost')).toBe(2); expect(run('lost', { most: 8, fix: 5 }, over)).toMatchObject({ done: true, models: 6 });
  });
  it('two steps that each put it right leave no one wrong step', () => {
    const find = (name: string) => ({ thought: name, call: { key: 'place', tool: 'find_place', args: { name } } }), either = withCase('lost', { never: undefined, truth: 'east', rules: [
      { when: [{ ask: 'place', is: 'done' }], move: { thought: 'there', say: 'in the east', answer: { from: 'place', field: 'town' } } }, { when: [{ ask: 'place', is: 'new' }], move: find('zoo'), slip: find('zooo') }, { when: [], move: find('zoo'), slip: { thought: 'a guess', say: 'in the west', answer: 'west' } }] });
    expect(loopProblems(either)).toContain('case lost: putting right round 1 or 2 helps, so no one step is the wrong one');
  });
  it('a run without a wrong step has none to put right', () => { const good = withCase('sky', { rules: LOOPS.cases[0].rules.map(({ when, move }) => ({ when, move })) }); expect(run('sky', {}, good).done).toBe(true); expect(fixedBy(good, 'sky')).toBeUndefined(); });
  it('two wrong steps in one run cannot be told apart', () => {
    const two = withCase('sky', { rules: [LOOPS.cases[0].rules[0], LOOPS.cases[0].rules[1], { ...LOOPS.cases[0].rules[2], slip: { thought: 'no', say: 'snow', answer: 'snow' } }] }); expect(loopProblems(two)).toContain('case sky: putting one step right does not help');
  });
});
