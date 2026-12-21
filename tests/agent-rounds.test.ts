import { describe, expect, it } from 'vitest';
import { fixedRun, roundsDataProblems, roundsProblems, roundsRun, roundsTotals, roundsWay, type RoundsExplorer, type RoundsSettings } from '@/lib/agent/rounds';
import { ROUNDS } from './support/rounds-fixture';

/* AE `rounds` (AG10): looking again until there is enough, against one look. */
const agent = (id: string, set: Partial<RoundsSettings> = {}) => roundsRun(ROUNDS, id, set), fixed = (id: string) => fixedRun(ROUNDS, id);
const way = (id: string, set?: Partial<RoundsSettings>) => { const r = agent(id, set); return `${r.stop} ${r.outcome} ${r.searches}`; };
const patch = (p: Partial<RoundsExplorer>): RoundsExplorer => ({ ...ROUNDS, ...p }), why = (p: Partial<RoundsExplorer>) => roundsProblems(patch(p)).join('\n');

describe('one look, in the documents, with the question as it stands', () => {
  it('finds what the best passage has, and nothing else', () => {
    expect(['ice', 'fee', 'seats', 'total', 'meet', 'hello', 'driver'].map(id => `${fixed(id).outcome} ${fixed(id).known.join()}`)).toEqual(['right ice', 'unsupported ', 'unsupported ', 'partial fee', 'unsupported ', 'right ', 'unsupported ']);
    expect(fixed('ice').events[0].hits.map(h => h.id)).toEqual(['d1']); expect(fixed('total').events[0].hits.map(h => h.id)).toEqual(['d2']);
  });
  it('is one model call: the instruction, the passages and the reply', () => { expect(fixed('ice')).toMatchObject({ calls: 1, searches: 1, tokens: 10 + 10 + 4, inputs: [20] }); expect(fixed('hello').searches).toBe(1); });
  it('is right in two of seven', () => { expect(roundsTotals(ROUNDS, 'fixed')).toEqual({ right: 2, searches: 7, calls: 7, tokens: 24 + 27 + 24 + 26 + 27 + 24 + 26 }); });
});
describe('looking until there is enough', () => {
  it('stops when everything that is needed is known, and asks again in other words when it is not', () => {
    expect(['ice', 'fee', 'seats', 'total', 'meet', 'hello', 'driver'].map(id => way(id))).toEqual(['enough right 1', 'enough right 2', 'enough right 2', 'enough right 2', 'enough right 1', 'direct right 0', 'nothing declined 2']);
    expect(agent('fee').events.map(e => [e.tool, e.query, e.found])).toEqual([['docs', 'ccc', false], ['docs', 'bbb', true]]); expect(agent('seats').events.map(e => e.hits[0].text)).toEqual(['查無「X」這一欄', 'T3，N：12']);
    expect(agent('total').events.map(e => [e.need, e.tool])).toEqual([['price', 'table'], ['fee', 'docs']]);
  });
  it('all seven are right in the end, in ten looks', () => { expect(roundsTotals(ROUNDS, 'agent')).toMatchObject({ right: 7, searches: 10 }); });
  it('counts what the model reads at each call: the instruction and everything looked up so far', () => {
    expect(agent('ice')).toMatchObject({ inputs: [10, 20], calls: 2, tokens: 10 + 20 + 5 + 4 }); expect(agent('fee')).toMatchObject({ inputs: [10, 23, 35], tokens: 68 + 10 + 4 }); expect(agent('seats')).toMatchObject({ inputs: [10, 18, 25], tokens: 53 + 10 + 4 });
    expect(agent('hello')).toMatchObject({ calls: 1, searches: 0, tokens: 14, inputs: [10], events: [] });
    for (const id of ['ice', 'fee', 'seats', 'total', 'meet', 'driver']) { const r = agent(id); expect(r.tokens, id).toBe(r.inputs.reduce((a, b) => a + b, 0) + r.searches * ROUNDS.step + ROUNDS.reply); expect(r.calls, id).toBe(r.searches + 1); }
  });
  it('says each sentence of an answer with the passage that it rests on, and whether that passage says so', () => {
    expect(agent('total').claims).toEqual([{ need: 'price', text: '2100', cites: 'table:T3/F', support: 'says-so' }, { need: 'fee', text: '150', cites: 'd2', support: 'says-so' }]); expect(agent('driver').claims).toEqual([]);
    expect(fixed('total').claims).toEqual([{ need: 'price', text: '2100', cites: 'd2', support: 'does-not' }, { need: 'fee', text: '150', cites: 'd2', support: 'says-so' }]); expect(fixed('driver').claims).toEqual([{ need: 'driver', text: 'a name', cites: 'd2', support: 'does-not' }]);
    // What is written without the evidence leans on what stands in the best passage: a stale one can say so, and the check passes, which is all it can tell.
    expect(fixed('meet').claims).toEqual([{ need: 'place', text: 'old gate', cites: 'd3', support: 'says-so' }]); expect(agent('meet').claims).toEqual([{ need: 'place', text: 'station', cites: 'w1', support: 'says-so' }]);
    expect(agent('seats', { route: 'docs' }).claims).toEqual([]); expect(agent('total', { judge: false }).claims.map(c => c.need)).toEqual(['price', 'fee']);
  });
});
describe('each setting', () => {
  it('rewriting: without it the same words are asked again, until the limit', () => { expect(way('fee', { rewrite: false })).toBe('limit missed 3'); expect(agent('fee', { rewrite: false }).events.map(e => e.query)).toEqual(['ccc', 'ccc', 'ccc']); expect(way('ice', { rewrite: false })).toBe('enough right 1'); });
  it('judging: without it the first look is the last, and what is missing is answered anyway', () => {
    expect(way('fee', { judge: false })).toBe('once unsupported 1'); expect(way('total', { judge: false })).toBe('once partial 1'); expect(way('driver', { judge: false })).toBe('once unsupported 1'); expect(way('ice', { judge: false })).toBe('once right 1'); expect(agent('driver', { judge: false }).claims.map(c => c.support)).toEqual(['does-not']);
  });
  it('the most looks: at the limit it says it could not find, also when the next one would have', () => { expect(way('fee', { most: 1 })).toBe('limit missed 1'); expect(way('fee', { most: 2 })).toBe('enough right 2'); expect(way('total', { most: 2 })).toBe('enough right 2'); expect(way('driver', { most: 2 })).toBe('limit declined 2'); });
  it('the tool: with only the documents the table cannot be read', () => { expect(way('seats', { route: 'docs' })).toBe('nothing missed 2'); expect(way('meet', { route: 'docs' })).toBe('nothing missed 1'); expect(agent('seats', { route: 'docs' }).events.map(e => e.tool)).toEqual(['docs', 'docs']); expect(way('fee', { route: 'docs' })).toBe('enough right 2'); });
  it('skipping: a question that needs nothing is answered at once, or looked up first', () => { expect(way('hello', { skip: 'always' })).toBe('enough right 1'); expect(agent('hello', { skip: 'always' })).toMatchObject({ tokens: 39, calls: 2 }); expect(way('hello', { skip: 'always', judge: false })).toBe('once right 1'); });
  it('the fixed way is also what the agent does with nothing switched on', () => {
    for (const id of ['ice', 'fee', 'seats', 'total', 'meet', 'driver']) expect(roundsWay(ROUNDS, 'fixed', id).outcome, id).toBe(fixed(id).outcome);
    expect(roundsWay(ROUNDS, 'agent', 'fee', { most: 1 })).toEqual(agent('fee', { most: 1 }));
  });
});
describe('what a lesson may not say', () => {
  it('the fixture is sound', () => { expect(roundsProblems(ROUNDS)).toEqual([]); expect(roundsDataProblems(ROUNDS)).toEqual([]); });
  it.each<[string, Partial<RoundsExplorer>]>([
    ['two questions have the same id', { questions: [...ROUNDS.questions, ROUNDS.questions[0]] }], ['two items have the same id', { tools: [...ROUNDS.tools, { id: 'more', kind: 'docs', label: 'x', passages: [{ id: 'd1', title: '1', text: 'a' }, { id: 'd9', title: '9', text: 'bbbb' }] }] }],
    ['question ice: no tool x', { questions: [{ ...ROUNDS.questions[0], needs: [{ ...ROUNDS.questions[0].needs[0], tool: 'x' }] }, ...ROUNDS.questions.slice(1)] }],
    ['question ice: ice has no wording', { questions: [{ ...ROUNDS.questions[0], needs: [{ ...ROUNDS.questions[0].needs[0], ask: [] }] }, ...ROUNDS.questions.slice(1)] }],
    ['question ice: the evidence of ice is in one item of docs, word for word, and in no other', { questions: [{ ...ROUNDS.questions[0], needs: [{ ...ROUNDS.questions[0].needs[0], evidence: 'NOWHERE' }] }, ...ROUNDS.questions.slice(1)] }],
    ['question fee: the last wording of fee does not find its evidence', { questions: [ROUNDS.questions[0], { ...ROUNDS.questions[1], needs: [{ ...ROUNDS.questions[1].needs[0], ask: ['ccc'] }] }, ...ROUNDS.questions.slice(2)] }],
    ['question fee: a wording of fee before the last one finds its evidence already', { questions: [ROUNDS.questions[0], { ...ROUNDS.questions[1], needs: [{ ...ROUNDS.questions[1].needs[0], ask: ['bbb', 'bbb'] }] }, ...ROUNDS.questions.slice(2)] }],
    ['question ice: the passages at 1 and 2 score almost the same for “aaa”', { tools: [{ id: 'docs', kind: 'docs', label: 'documents', passages: [...(ROUNDS.tools[0] as { passages: { id: string; title: string; text: string }[] }).passages, { id: 'd5', title: '5', text: 'aaab' }] }, ...ROUNDS.tools.slice(1)] }],
    ['the most is one of the limits', { settings: { ...ROUNDS.settings, most: 9 } }], ['no question nobody', { question: 'nobody' }], ['the switch most changes nothing', { switches: ['most'], limits: [3], settings: { ...ROUNDS.settings, most: 3 } }],
  ])('%s', (what, p) => { expect(why(p)).toContain(what); });
});
