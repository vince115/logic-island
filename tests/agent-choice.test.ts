import { describe, expect, it } from 'vitest';
import { choiceProblems, knownWords, longOf, outputOf, outputProblems, picked, rightOnes, type ChoiceExplorer, type OutputExplorer } from '@/lib/agent/choice';
import { OUTPUT, TOOLBOX } from './support/agent-fixture';

/* AE3 (docs/curriculum/AG0_AGENT_CAPABILITY.md §5, AG04): which tool is taken for a request, by the words of its name and description, and what a tool gives back. */
const versions = (find: string) => ({ ...TOOLBOX.start, find });

describe('which tool is taken', () => {
  it('knows the words of its list, the longest first, each once, in small or capital letters', () => {
    expect(knownWords(TOOLBOX, 'Sign up, sign up: FIND a class')).toEqual(['sign up', 'find', 'class']); expect(knownWords(TOOLBOX, 'handles things')).toEqual([]); expect(knownWords(TOOLBOX, 'search_class')).toEqual(['search', 'class']);
  });
  it('is the one whose words are the most like the request', () => {
    const clear = picked(TOOLBOX, 'small', versions('clear'), 'r1'); expect([clear.tool, clear.right]).toEqual(['find', true]); expect(clear.scores.map(s => s.tool)).toEqual(['find', 'join']);
    // [1,0,0]+[0.1,0.1,1] with [0.9,0.1,0]+[0.1,0.1,1]+[1,0,0], worked out by hand.
    expect(clear.scores[0].score).toBeCloseTo((1.1 * 2 + 0.1 * 0.2 + 1) / (Math.hypot(1.1, 0.1, 1) * Math.hypot(2, 0.2, 1)), 12); expect(clear.gap).toBeCloseTo(clear.scores[0].score - clear.scores[1].score, 12);
  });
  it('a vague description knows none of the words, so another tool is taken', () => { const r = picked(TOOLBOX, 'small', versions('vague'), 'r1'); expect([r.tool, r.right, r.scores.at(-1)]).toEqual(['join', false, { tool: 'find', score: 0 }]); });
  it('two that say the same cannot be told apart', () => { const r = picked(TOOLBOX, 'small', versions('same'), 'r2'); expect([r.tool, r.right, r.gap]).toEqual([undefined, false, 0]); });
  it('one tool for everything is always taken; how many are right, and how long the descriptions are', () => {
    expect(picked(TOOLBOX, 'one', TOOLBOX.start, 'r1')).toMatchObject({ tool: 'both', right: true }); expect([rightOnes(TOOLBOX, 'small', versions('vague')), rightOnes(TOOLBOX, 'small', versions('clear')), rightOnes(TOOLBOX, 'one', TOOLBOX.start)]).toEqual([1, 2, 2]);
    expect(longOf(TOOLBOX, 'small', versions('clear'))).toBe('search_class'.length + 'find a class'.length + 'join'.length + 'sign up for a class'.length);
  });
  it('a set, a request or a wording that is not there', () => { expect(() => picked(TOOLBOX, 'zz', TOOLBOX.start, 'r1')).toThrow('no set zz'); expect(() => picked(TOOLBOX, 'small', TOOLBOX.start, 'zz')).toThrow('no request zz'); expect(() => picked(TOOLBOX, 'small', versions('zz'), 'r1')).toThrow('no wording zz of find'); });
});
describe('a toolbox that is refused as a lesson', () => {
  const change = (patch: Partial<ChoiceExplorer>) => choiceProblems({ ...TOOLBOX, ...patch }).join('; ');
  it('the example itself is sound', () => { expect(choiceProblems(TOOLBOX)).toEqual([]); });
  it('vectors, sets and requests that do not fit', () => {
    expect(change({ words: { ...TOOLBOX.words, find: [1, 0] } })).toContain('find has 2 numbers, not 3'); expect(change({ words: { ...TOOLBOX.words, find: [0, 0, 0] } })).toContain('find says nothing'); expect(change({ words: { ...TOOLBOX.words, Find: [1, 0, 0] } })).toContain('Find is not in small letters');
    expect(change({ sets: [{ id: 'small', label: 'x', tools: ['find', 'zz'] }, TOOLBOX.sets[1]] })).toContain('no tool zz'); expect(change({ set: 'zz' })).toContain('no set zz'); expect(change({ start: { find: 'vague' } })).toContain('no wording for join');
    expect(change({ requests: [{ id: 'r1', text: 'find me a class', right: ['find', 'join', 'both'] }, TOOLBOX.requests[1]] })).toContain('request r1 has 2 right tools in small'); expect(change({ requests: [TOOLBOX.requests[0], { id: 'r2', text: 'hello', right: ['join', 'both'] }] })).toContain('request r2 has none of the words');
  });
  it('a wording that is always right, always wrong, or a matter of rounding', () => {
    const only = (id: string) => ({ tools: TOOLBOX.tools.map(t => t.id === 'find' ? { ...t, versions: t.versions.filter(v => v.id === id) } : t), start: versions(id) });
    expect(change(only('clear'))).toContain('no wording goes wrong'); expect(change(only('vague'))).toContain('no wording is right for every request');
    expect(change({ words: { ...TOOLBOX.words, find: [0.1001, 0.1, 1], class: [0.1, 0.1, 1], search: [0.1, 0.1001, 1], 'sign up': [0.1, 0.1002, 1] } })).toContain('is a matter of less than 0.001');
  });
});
describe('what a tool gives back', () => {
  it('costs its fields times its rows, and answers the questions whose fields are there', () => {
    expect(outputOf(OUTPUT, ['name', 'uuid'], 40)).toEqual({ tokens: 960, answers: ['what', 'all'] }); expect(outputOf(OUTPUT, ['name', 'code'], 5)).toEqual({ tokens: 30, answers: ['what', 'in'] }); expect(outputOf(OUTPUT, [], 5)).toEqual({ tokens: 0, answers: [] });
    expect(() => outputOf(OUTPUT, ['zz'], 5)).toThrow('no field zz'); expect(() => outputOf(OUTPUT, [], 7)).toThrow('7 rows are not offered');
  });
  it('more rows than were found cost nothing more', () => { expect(outputOf({ ...OUTPUT, found: 3 }, ['name'], 40).tokens).toBe(12); });
  it('is refused as a lesson when a field answers everything or nothing needs one', () => {
    const change = (patch: Partial<OutputExplorer>) => outputProblems({ ...OUTPUT, ...patch }).join('; '); expect(outputProblems(OUTPUT)).toEqual([]);
    expect(change({ questions: [{ id: 'q', text: 'q', needs: ['zz'] }] })).toContain('no field zz'); expect(change({ row: 7 })).toContain('7 rows are not offered'); expect(change({ start: ['zz'] })).toContain('no field zz'); expect(change({ fields: OUTPUT.fields.filter(f => f.id !== 'uuid'), start: ['name'] })).toContain('every field is needed');
    expect(change({ fields: OUTPUT.fields.map(f => ({ ...f, tokens: 0 })) })).toContain('whole numbers above 0'); expect(change({ questions: [{ id: 'q', text: ' ', needs: [] }] })).toContain('needs a text and a field');
  });
});
