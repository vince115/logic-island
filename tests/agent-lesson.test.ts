import { describe, expect, it } from 'vitest';
import { agentContentProblems, agentValue, checkAgentAnswer, referenceAnswer, type AgentExercise, type AgentLessonContent, type AgentQuery } from '@/lib/agent/lesson';

/* AG-1: content.agents: what an exercise may ask of the explorers, how an answer is checked, and what is refused. */
const look = { tool: 'find', args: { name: { from: 'request', field: 'name' } } };
const base: AgentLessonContent = {
  runs: [{
    view: 'compare', id: 'r', title: 't', description: 'd', case: 'a', way: 'flow', most: 5, model: { base: 100, output: 10, seconds: 2 },
    world: { things: { t1: { name: 'A' } }, notes: {} },
    tools: [{ name: 'find', does: 'f', params: { name: 'n' }, seconds: 1, tokens: 20, act: { kind: 'find', table: 'things', by: { name: 'name' } } }, { name: 'note', does: 'n', params: { name: 'n' }, seconds: 1, tokens: 5, act: { kind: 'add', table: 'notes', put: { name: { param: 'name' } } } }],
    rules: [{ when: [{ tool: 'find', is: 'new' }], thought: 'look', call: look }, { when: [{ tool: 'note', is: 'new' }], thought: 'note', call: { ...look, tool: 'note' } }, { when: [], thought: 'end', say: 'noted' }],
    flows: [{ id: 'flow', label: 'fixed', steps: [{ by: 'tool', name: 'find', call: look }, { by: 'tool', name: 'note', call: { ...look, tool: 'note' } }] }],
    cases: [{ id: 'a', label: 'A', text: 'A', request: { name: 'A' }, wants: 'w', goals: [{ table: 'notes', where: { name: 'A' } }] }, { id: 'b', label: 'B', text: 'B', request: { name: 'B' }, wants: 'w', goals: [{ table: 'notes', where: { name: 'B' } }] }],
  }],
  repeats: [
    { view: 'vote', id: 'v', title: 't', description: 'd', chances: [0.4, 0.8], chance: 0.8, counts: [1, 3, 5], count: 1, alikes: [0, 0.5], alike: 0, tokens: 300 },
    { view: 'chain', id: 'c', title: 't', description: 'd', question: 'q', facts: [{ id: 'x', label: 'x', value: 2 }, { id: 'y', label: 'y', value: 3 }], chain: 'ok', chains: [
      { id: 'ok', label: 'A', sure: 's', steps: [{ kind: 'take', text: 'x', fact: 'x', says: 2 }, { kind: 'take', text: 'y', fact: 'y', says: 3 }, { kind: 'work', text: 'z', a: 1, op: '×', b: 2, says: 6 }] },
      { id: 'no', label: 'B', sure: 's', steps: [{ kind: 'take', text: 'x', fact: 'x', says: 2 }, { kind: 'take', text: 'y', fact: 'y', says: 3 }, { kind: 'work', text: 'z', a: 1, op: '×', b: 2, says: 5 }] }] },
  ],
  exercises: [],
};
const ask = (q: AgentQuery) => agentValue(q, base);
const words = { title: 't', statement: 's', hints: ['h'], explanation: 'e' };
const count: AgentExercise = { ...words, id: 'x1', kind: 'table', blanks: [{ id: 'n', label: 'calls', query: { of: 'run-models', explorer: 'r', way: 'agent', case: 'a' }, answer: 3 }, { id: 'w', label: 'who', query: { of: 'run-by', explorer: 'r', way: 'agent', case: 'a', step: 2 }, answer: '工具', options: ['模型', '工具', '你的程式'] }, { id: 'p', label: 'chance', query: { of: 'vote-right', explorer: 'v', chance: 0.8, count: 3 }, answer: 0.896, tolerance: 0.01 }], mistakes: [{ answer: { n: '2', w: '工具', p: '0.896' }, why: 'forgot the last one' }] };
const pick: AgentExercise = { ...words, id: 'x2', kind: 'choice', query: { of: 'run-done', explorer: 'r', way: 'flow', case: 'b' }, options: ['有做到', '沒有做到'], answer: 1, mistakes: [{ answer: { choice: '0' }, why: 'trusted it' }] };
const sort: AgentExercise = { ...words, id: 'x3', kind: 'classify', categories: ['flow', 'agent'], items: [{ id: 'i1', text: 'same steps', answer: 0, why: 'known' }, { id: 'i2', text: 'unknown steps', answer: 1, why: 'open' }], mistakes: [{ answer: { i1: '1', i2: '1' }, why: 'agents for all' }] };
const withThese = (...exercises: AgentExercise[]): AgentLessonContent => ({ ...base, exercises });

describe('what an exercise may ask', () => {
  it.each<[AgentQuery, string | number]>([
    [{ of: 'run-models', explorer: 'r', way: 'agent', case: 'a' }, 3], [{ of: 'run-tools', explorer: 'r', way: 'agent', case: 'a' }, 2], [{ of: 'run-tokens', explorer: 'r', way: 'agent', case: 'a' }, 405], [{ of: 'run-seconds', explorer: 'r', way: 'flow', case: 'a' }, 2],
    [{ of: 'run-done', explorer: 'r', way: 'agent', case: 'b' }, '有做到'], [{ of: 'run-done', explorer: 'r', way: 'flow', case: 'b' }, '沒有做到'], [{ of: 'run-end', explorer: 'r', way: 'flow', case: 'b' }, '固定步驟沒寫到這種情況'], [{ of: 'run-cases', explorer: 'r', way: 'flow' }, 1],
    [{ of: 'run-by', explorer: 'r', way: 'agent', case: 'a', step: 1 }, '模型'], [{ of: 'run-tool', explorer: 'r', way: 'agent', case: 'a', step: 4 }, 'note'],
    [{ of: 'vote-right', explorer: 'v', chance: 0.8, count: 3 }, 0.896], [{ of: 'vote-right', explorer: 'v', chance: 0.8, count: 3, alike: 0.5 }, 0.848], [{ of: 'vote-tokens', explorer: 'v', count: 5 }, 1500], [{ of: 'vote-fewest', explorer: 'v', chance: 0.8, target: 0.9 }, 5],
    [{ of: 'chain-first', explorer: 'c', chain: 'no' }, 3], [{ of: 'chain-answer', explorer: 'c', chain: 'no' }, 5], [{ of: 'chain-answer', explorer: 'c', chain: 'no', tool: true }, 6], [{ of: 'chain-verdict', explorer: 'c', chain: 'no', step: 3 }, '算錯'],
  ])('%j', (q, value) => { if (typeof value === 'number') expect(ask(q)).toBeCloseTo(value, 9); else expect(ask(q)).toBe(value); });
  it('refuses what is not there', () => {
    expect(() => ask({ of: 'run-models', explorer: 'z', way: 'agent', case: 'a' })).toThrow('no comparison z'); expect(() => ask({ of: 'vote-tokens', explorer: 'c', count: 1 })).toThrow('no vote c'); expect(() => ask({ of: 'chain-first', explorer: 'v', chain: 'no' })).toThrow('no chain explorer v');
    expect(() => ask({ of: 'run-by', explorer: 'r', way: 'agent', case: 'a', step: 9 })).toThrow('no step 9'); expect(() => ask({ of: 'run-tool', explorer: 'r', way: 'agent', case: 'a', step: 1 })).toThrow('step 1 is no tool'); expect(() => ask({ of: 'chain-first', explorer: 'c', chain: 'ok' })).toThrow('no wrong step'); expect(() => ask({ of: 'chain-verdict', explorer: 'c', chain: 'ok', step: 4 })).toThrow('no step 4');
    expect(() => ask({ of: 'vote-right', explorer: 'v', chance: 0.7, count: 3 })).toThrow('0.7 is not offered'); expect(() => ask({ of: 'vote-right', explorer: 'v', chance: 0.8, count: 7 })).toThrow('7 is not offered'); expect(() => ask({ of: 'vote-fewest', explorer: 'v', chance: 0.4, target: 0.9 })).toThrow('no count');
  });
});
describe('an answer', () => {
  it('is checked by its value, and the reference answer passes', () => {
    for (const e of [count, pick, sort]) { expect(checkAgentAnswer(e, referenceAnswer(e)), e.id).toEqual({ ok: true, messages: [] }); for (const m of e.mistakes) expect(checkAgentAnswer(e, m.answer).ok, e.id).toBe(false); }
    expect(checkAgentAnswer(count, { n: ' 3 ', w: '工具', p: '90%' }).ok).toBe(true); expect(checkAgentAnswer(count, { n: '3', w: '工具', p: '0.91' }).ok).toBe(false);
  });
  it('says which part is missing, not a number or wrong, and never gives the answer away', () => {
    expect(checkAgentAnswer(count, { n: 'three', w: '模型' }).messages).toEqual(['「calls」要填一個數字（可以用小數，例如 0.25，或百分比 25%）。', '「who」不對：回到探索器，照題目的設定再看一次。', '還沒有填「chance」。']);
    expect(checkAgentAnswer(pick, {}).messages).toEqual(['還沒有選擇答案。']); expect(checkAgentAnswer(sort, { i1: '1' }).messages).toEqual(['「same steps」的分類不對。', '還沒有分類「unknown steps」。']);
  });
});
describe('content that is refused', () => {
  const bad = (...e: AgentExercise[]) => agentContentProblems(withThese(...e)).join('; ');
  it('the example itself is sound', () => { expect(agentContentProblems(withThese(count, pick, sort))).toEqual([]); });
  it('an answer that does not follow from the data', () => {
    expect(bad({ ...count, blanks: [{ ...count.blanks[0], answer: 4 }], mistakes: [{ answer: { n: '2' }, why: 'w' }] })).toContain('the answer 4 does not follow from the data (3)'); expect(bad({ ...pick, answer: 0 })).toContain('not only');
    expect(bad({ ...count, blanks: [{ ...count.blanks[2], tolerance: undefined }], mistakes: [{ answer: { p: '1' }, why: 'w' }] })).toContain('needs a tolerance'); expect(bad({ ...count, blanks: [{ ...count.blanks[1], options: ['模型', '你的程式'] }], mistakes: [{ answer: { w: '模型' }, why: 'w' }] })).toContain('is not one of its options');
  });
  it('a mistake that passes, or that answers what is not asked', () => { expect(bad({ ...pick, mistakes: [{ answer: { choice: '1' }, why: 'w' }] })).toContain('passes the check'); expect(bad({ ...pick, mistakes: [{ answer: { n: '1' }, why: 'w' }] })).toContain('which the exercise does not ask'); });
  it('the same id twice, no explorer, an empty text, a category without an item', () => {
    expect(bad(count, { ...pick, id: 'x1' })).toContain('duplicate id x1'); expect(agentContentProblems({ exercises: [pick] }).join()).toContain('at least one explorer'); expect(bad({ ...pick, statement: ' ' })).toContain('needs a title'); expect(bad({ ...sort, categories: ['flow', 'agent', 'other'] })).toContain('nothing belongs to other');
    expect(agentContentProblems({ ...base, runs: [{ ...base.runs![0], case: 'z' }] }).join()).toContain('run r: no case z'); expect(agentContentProblems({ ...base, repeats: [{ ...base.repeats![0], title: '' }] }).join()).toContain('explorer v needs a title');
  });
});
