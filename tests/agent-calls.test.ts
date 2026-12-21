import { describe, expect, it } from 'vitest';
import { callsProblems, callsRun, type CallsExplorer, type Settings } from '@/lib/agent/calls';
import { CENTRE } from './support/agent-fixture';

/* AE1 `calls` (docs/curriculum/AG0_AGENT_CAPABILITY.md §5, AG03): what a model asks for, what the program checks and runs, and what goes back. */
const run = (id: string, settings: Partial<Settings> = {}, x: CallsExplorer = CENTRE) => callsRun(x, id, settings);
const back = (id: string, settings: Partial<Settings> = {}, round = 0) => run(id, settings).rounds[round].answers.map(a => `${a.id} ${a.status} ${a.at}`);

describe('a round trip', () => {
  it('asks, runs, sends the results back and asks again, until the model has an answer', () => {
    const r = run('join'); expect(r.rounds.map(t => t.requests.map(q => `${q.id} ${q.tool} ${JSON.stringify(q.args)}`))).toEqual([['call_1 find_class {"day":"sat"}'], ['call_2 sign_up {"course":"c1","people":2}'], []]);
    expect(r.rounds.at(-1)!.say).toBe('c1 for 2'); expect([r.end, r.done, r.models, r.ran, r.seconds]).toEqual(['said', true, 3, 2, 2 * 3 + 3 + 1]); expect(Object.values(r.world.signed)).toEqual([{ course: 'c1', people: 2 }]); expect(CENTRE.world.signed).toEqual({});
  });
  it('several requests of one turn run together or one after the other: the results are the same, the order and the time are not', () => {
    expect(back('both')).toEqual(['call_2 done 1', 'call_1 done 3']); expect(back('both', { together: false })).toEqual(['call_1 done 3', 'call_2 done 4']);
    expect([run('both').seconds, run('both', { together: false }).seconds]).toEqual([4 + 3, 4 + 4]);
    const found = (together: boolean) => Object.fromEntries(run('both', { together }).rounds[0].answers.map(a => [a.id, a.rows.map(row => row.id)])); expect(found(true)).toEqual(found(false)); expect(found(true).call_1).toEqual(['c1']);
  });
});
describe('whether a tool is used at all', () => {
  it('auto leaves it to the model, any makes it use one, none takes them away', () => {
    expect(run('bring').rounds.map(t => t.requests.length)).toEqual([0]); expect([run('bring').done, run('bring').rounds[0].guess]).toEqual([false, true]);
    expect(run('bring', { mode: 'any' }).rounds.map(t => t.requests.map(q => q.tool))).toEqual([['read_rules'], []]); expect(run('bring', { mode: 'any' }).done).toBe(true);
    const none = run('join', { mode: 'none' }); expect([none.models, none.ran, none.done, none.rounds[0].say]).toEqual([1, 0, false, 'cannot look']);
  });
  it('any only speaks of the first request: a turn that asks anyway is the same', () => { expect(run('join', { mode: 'any' })).toEqual(run('join')); });
});
describe('what goes wrong', () => {
  it('a request that is not by the schema is refused before it runs, and the model is told', () => {
    const r = run('many'); expect(r.rounds[0].answers).toMatchObject([{ id: 'call_1', status: 'refused', error: 'people：不能大於 6', at: 0 }]); expect([r.ran, r.refused, r.done, r.end]).toEqual([0, 1, true, 'said']); expect(r.world.signed).toEqual({});
  });
  it('without the check the tool does what it is told', () => { const r = run('many', { check: false }); expect(Object.values(r.world.signed)).toEqual([{ course: 'c1', people: 12 }]); expect([r.ran, r.refused, r.done]).toEqual([1, 0, false]); });
  it('a refused request takes no time: run together its answer is the first, one by one it waits its turn', () => {
    const x: CallsExplorer = { ...CENTRE, cases: CENTRE.cases.map(c => c.id === 'both' ? { ...c, turns: [{ ...c.turns[0], asks: [c.turns[0].asks![0], { key: 'sun', tool: 'find_class', args: { day: 'never' } }] }, c.turns[1]] } : c) };
    const at = (together: boolean) => run('both', { together }, x).rounds[0].answers.map(a => `${a.id} ${a.status} ${a.at}`); expect(at(true)).toEqual(['call_2 refused 0', 'call_1 done 3']); expect(at(false)).toEqual(['call_1 done 3', 'call_2 refused 3']); expect(run('both', {}, x).done).toBe(false);
  });
  it('a tool that is not there is refused, checked or not', () => { for (const check of [true, false]) expect(run('gone', { check }).rounds[0].answers[0]).toMatchObject({ status: 'refused', error: '沒有 cancel_all 這個工具' }); });
  it('a tool that fails says why, and the model goes on from there; a program that does not send it back stops', () => {
    const told = run('full'); expect(told.rounds[0].answers[0]).toMatchObject({ status: 'failed', error: 'it is full' }); expect([told.end, told.done, told.models]).toEqual(['said', true, 3]);
    const not = run('full', { tell: false }); expect([not.end, not.done, not.models]).toEqual(['broke', false, 1]); expect(run('many', { tell: false }).end).toBe('broke');
  });
  it('nothing found is an answer, not a failure', () => { const r = run('none-there', { tell: false }); expect(r.rounds[0].answers[0]).toMatchObject({ status: 'empty', rows: [] }); expect(r.end).toBe('said'); });
  it('a case or a request that is not there', () => { expect(() => run('zz')).toThrow('no case zz'); });
});
describe('what is refused as a lesson', () => {
  const change = (patch: Partial<CallsExplorer>) => callsProblems({ ...CENTRE, ...patch }).join('; ');
  const ofCase = (id: string, patch: object) => change({ cases: CENTRE.cases.map(c => c.id === id ? { ...c, ...patch } : c) }), caseOf = (id: string) => CENTRE.cases.find(c => c.id === id)!;
  it('the example itself is sound', () => { expect(callsProblems(CENTRE)).toEqual([]); });
  it('tools: a keyword that would be passed over, a parameter the tool needs and the schema does not, a name with a space', () => {
    const tool = (patch: object) => change({ tools: CENTRE.tools.map((t, i) => i ? t : { ...t, ...patch }) });
    expect(tool({ parameters: { type: 'object', properties: { day: { type: 'string', pattern: 'x' } }, required: ['day'], additionalProperties: false } })).toContain('pattern is not supported');
    expect(tool({ parameters: { type: 'object', properties: { day: { type: 'string' } }, additionalProperties: false } })).toContain('find_class needs day'); expect(tool({ name: 'find class' })).toContain('find class is no name'); expect(tool({ description: ' ' })).toContain('has no description');
    expect(tool({ parameters: { type: 'object', properties: { day: { type: 'string' } }, required: ['day'] } })).toContain('find_class takes parameters it does not know');
  });
  it('cases: two requests with one key, an unknown one, a turn that asks and ends, one that is never reached', () => {
    const join = caseOf('join').turns;
    expect(ofCase('join', { turns: [{ ...join[0], asks: [...join[0].asks!, ...join[0].asks!] }, ...join.slice(1)] })).toContain('two requests are called look'); expect(ofCase('join', { turns: [{ ...join[0], when: [{ ask: 'zz', is: 'new' }] }, ...join.slice(1)] })).toContain('no request zz');
    expect(ofCase('join', { turns: [{ ...join[0], say: 'x' }, ...join.slice(1)] })).toContain('asks or ends, not both'); expect(ofCase('join', { turns: [...join, { when: [], thought: 't', say: 'never' }] })).toContain('turn 4 is never used');
    expect(ofCase('join', { turns: join.slice(0, 2) })).toContain('no turn fits'); expect(ofCase('join', { wants: '' })).toContain('has an empty text'); expect(ofCase('join', { goals: [], knows: [] })).toContain('has no goal');
  });
  it('a request that needs another of the same turn, or that reads what another one changes', () => {
    const both = caseOf('both').turns, asks = both[0].asks!;
    expect(ofCase('both', { turns: [{ ...both[0], asks: [asks[0], { ...asks[1], args: { day: { from: 'sat', field: 'day' } } }] }, ...both.slice(1)] })).toContain('sun needs sat, which is asked in the same turn');
    expect(ofCase('both', { turns: [{ ...both[0], asks: [...asks, { key: 'in', tool: 'sign_up', args: { course: 'c1', people: 1 } }, { key: 'mine', tool: 'my_classes', args: { course: 'c1' } }] }, ...both.slice(1)] })).toContain('mine reads signed, which in changes in the same turn');
  });
  it('an answer with a number nobody gave the model, unless it is marked as a guess', () => {
    const turns = caseOf('join').turns; expect(ofCase('join', { turns: [...turns.slice(0, 2), { ...turns[2], say: '900 for 2' }] })).toContain('says 900, which nobody gave the model');
    const bring = caseOf('bring').turns; expect(ofCase('bring', { turns: bring.map(t => ({ ...t, guess: undefined })) })).toContain('says 50, which nobody gave the model'); expect(ofCase('join', { turns: turns.map((t, i) => i === 2 ? { ...t, guess: true } : t) })).toContain('is no guess');
  });
  it('a first turn without a request has one for any, and only that one', () => { expect(ofCase('bring', { forced: undefined })).toContain('says nothing of what it asks when it has to'); expect(ofCase('join', { forced: caseOf('bring').forced })).toContain('asks by itself'); });
  it('a switch that changes nothing, and a start that is not there', () => {
    expect(change({ cases: [caseOf('join'), caseOf('bring')], case: 'join', switches: ['check'] })).toContain('the switch check changes nothing'); expect(change({ case: 'zz' })).toContain('no case zz'); expect(change({ switches: ['mode', 'mode'] })).toContain('a switch is offered twice');
    expect(change({ most: 1 })).toContain('does not end');
  });
});
