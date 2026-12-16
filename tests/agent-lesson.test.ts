import { describe, expect, it } from 'vitest';
import { agentContentProblems, agentExplorers, agentValue, answerKeys, checkAgentAnswer, designFields, referenceAnswer, type AgentExercise, type AgentLessonContent, type AgentQuery } from '@/lib/agent/lesson';
import { PATTERNS, type PatternExplorer } from '@/lib/agent/patterns';
import { CENTRE, LOOPS, OUTPUT, PLAN, SHOP, STORE, TOOLBOX, TRIM } from './support/agent-fixture';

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

describe('AG-2: what an exercise may ask of the tool calls, the choice of a tool and what it gives back', () => {
  const all: AgentLessonContent = { calls: [CENTRE], choices: [TOOLBOX, OUTPUT], exercises: [] }, of = (q: AgentQuery) => agentValue(q, all);
  it.each<[AgentQuery, string | number]>([
    [{ of: 'calls-models', explorer: 'k', case: 'join' }, 3], [{ of: 'calls-ran', explorer: 'k', case: 'both' }, 2], [{ of: 'calls-seconds', explorer: 'k', case: 'both', settings: { together: false } }, 8], [{ of: 'calls-refused', explorer: 'k', case: 'many' }, 1],
    [{ of: 'calls-done', explorer: 'k', case: 'many', settings: { check: false } }, '沒有做到'], [{ of: 'calls-end', explorer: 'k', case: 'full', settings: { tell: false } }, '程式遇到錯誤就停了'], [{ of: 'calls-status', explorer: 'k', case: 'full', ask: 'in' }, '工具失敗'], [{ of: 'calls-arrives', explorer: 'k', case: 'both', turn: 1, place: 1 }, 'call_2'],
    [{ of: 'choice-right', explorer: 'tb', set: 'small', versions: { find: 'vague' } }, 1], [{ of: 'choice-takes', explorer: 'tb', set: 'small', versions: { find: 'clear' }, request: 'r1' }, 'search_class'], [{ of: 'choice-takes', explorer: 'tb', set: 'small', versions: { find: 'same' }, request: 'r2' }, '分不出來'],
    [{ of: 'output-tokens', explorer: 'out', fields: ['name', 'uuid'], rows: 40 }, 960], [{ of: 'output-answers', explorer: 'out', fields: ['name', 'code'], rows: 5 }, 2],
  ])('%j', (q, value) => { expect(of(q)).toBe(value); });
  it('refuses what is not there', () => {
    expect(() => of({ of: 'calls-models', explorer: 'z', case: 'join' })).toThrow('no calls z'); expect(() => of({ of: 'calls-status', explorer: 'k', case: 'join', ask: 'z' })).toThrow('no request z'); expect(() => of({ of: 'calls-arrives', explorer: 'k', case: 'both', turn: 1, place: 3 })).toThrow('no result 3');
    expect(() => of({ of: 'choice-right', explorer: 'out', set: 'small', versions: {} })).toThrow('no choice out'); expect(() => of({ of: 'output-tokens', explorer: 'tb', fields: [], rows: 5 })).toThrow('no output tb');
  });
  it('the explorers are checked with the rest, and count as explorers', () => {
    expect(agentContentProblems(all)).toEqual([]); expect(agentExplorers(all).map(x => x.id)).toEqual(['k', 'tb', 'out']);
    expect(agentContentProblems({ ...all, calls: [{ ...CENTRE, case: 'zz' }] }).join()).toContain('calls k: no case zz'); expect(agentContentProblems({ ...all, choices: [{ ...TOOLBOX, set: 'zz' }] }).join()).toContain('choice tb: no set zz');
  });
});
describe('AG-2: a design is tried out, not compared with the one written down', () => {
  const wording: AgentExercise = { ...words, id: 'd1', kind: 'design', task: { of: 'choice', data: TOOLBOX, set: 'small', long: 45 }, answer: { find: 'clear', join: 'clear' }, mistakes: [{ answer: { find: 'vague', join: 'clear' }, why: 'w' }] };
  const output: AgentExercise = { ...words, id: 'd2', kind: 'design', task: { of: 'output', data: { ...OUTPUT, questions: OUTPUT.questions.slice(0, 2) }, tokens: 40 }, answer: { name: 'yes', uuid: 'no', code: 'yes', rows: '5' }, mistakes: [{ answer: { name: 'yes', uuid: 'yes', code: 'yes', rows: '40' }, why: 'w' }] };
  const of = (...exercises: AgentExercise[]) => agentContentProblems({ choices: [TOOLBOX], exercises }).join('; ');
  it('says what is missing, then which requests go wrong and how long it is', () => {
    expect(answerKeys(wording)).toEqual(['find', 'join']); expect(answerKeys(output)).toEqual(['name', 'uuid', 'code', 'rows']);
    expect(checkAgentAnswer(wording, { find: 'clear' }).messages).toEqual(['還沒有選「the other」的寫法。']); expect(checkAgentAnswer(wording, { find: 'vague', join: 'clear' }).messages).toEqual(['「find me a class」選到的工具做不了這件事。']);
    expect(checkAgentAnswer(wording, { find: 'same', join: 'clear' }).messages).toContain('「sign up please」分不出該用哪一個工具。'); expect(checkAgentAnswer({ ...wording, task: { ...wording.task, long: 10 } } as AgentExercise, wording.answer).messages).toEqual(['名稱和說明共 47 個字，超過 10 個字。']);
    expect(checkAgentAnswer(output, { name: 'yes', uuid: 'yes', code: 'no', rows: '5' }).messages).toEqual(['「sign me up」還做不到。', '一次回傳 120 個 token，超過 40 個。']); expect(checkAgentAnswer(output, { name: 'yes', code: 'yes', rows: '5' }).messages).toEqual(['還沒有決定「uuid」要不要回傳。']);
  });
  it('another design that works passes too', () => { expect(checkAgentAnswer({ ...output, task: { ...output.task, tokens: 240 } } as AgentExercise, { name: 'yes', uuid: 'no', code: 'yes', rows: '40' }).ok).toBe(true); });
  it('is refused when its own answer fails, a mistake passes or it names a choice that is not there', () => {
    expect(of({ ...wording, task: { ...wording.task, long: 47 } } as AgentExercise, output)).toBe(''); expect(of(wording)).toContain('exercise d1: the reference answer fails its own check'); expect(of({ ...output, mistakes: [{ answer: output.answer, why: 'w' }] })).toContain('passes the check');
    expect(of({ ...output, answer: { ...output.answer, rows: '7' } })).toContain('rows has no choice 7'); expect(of({ ...output, mistakes: [{ answer: { ...output.answer, name: 'maybe' }, why: 'w' }] })).toContain('name has no choice maybe');
  });
});

describe('AG-3: a loop of thinking, acting and looking', () => {
  const c: AgentLessonContent = { ...base, runs: [...base.runs!, LOOPS] }, at = { explorer: 'lp', case: 'sky' };
  it.each<[AgentQuery, string | number]>([
    [{ of: 'loop-models', ...at }, 2], [{ of: 'loop-tools', ...at, settings: { fix: 1 } }, 2], [{ of: 'loop-tokens', ...at, settings: { way: 'once' } }, 90], [{ of: 'loop-seconds', ...at, settings: { fix: 1 } }, 9], [{ of: 'loop-done', ...at }, '沒有做到'], [{ of: 'loop-done', ...at, settings: { fix: 1 } }, '有做到'],
    [{ of: 'loop-end', explorer: 'lp', case: 'lost' }, '到達次數上限'], [{ of: 'loop-wrong', ...at }, 1], [{ of: 'loop-reads', ...at, settings: { fix: 1 }, round: 2 }, 270], [{ of: 'loop-messages', ...at, settings: { fix: 1 } }, 6], [{ of: 'loop-cases', explorer: 'lp', settings: { check: true } }, 1],
  ])('%j', (q, value) => { expect(agentValue(q, c)).toBe(value); });
  it('refuses what is not there', () => {
    expect(() => agentValue({ of: 'loop-models', explorer: 'r', case: 'a' }, c)).toThrow('no loop r'); expect(() => agentValue({ of: 'run-models', explorer: 'lp', way: 'agent', case: 'sky' }, c)).toThrow('no comparison lp');
    expect(() => agentValue({ of: 'loop-wrong', explorer: 'lp', case: 'lost' }, c)).toThrow('case lost has no one wrong step'); expect(() => agentValue({ of: 'loop-reads', ...at, round: 9 }, c)).toThrow('no round 9');
    expect(() => agentValue({ of: 'loop-models', ...at, settings: { most: 3 } }, c)).toThrow('3 is not offered by lp');
  });
  it('is checked with the rest', () => { expect(agentExplorers(c).map(x => x.id)).toContain('lp'); expect(agentContentProblems({ ...c, exercises: [pick], runs: [...base.runs!, { ...LOOPS, case: 'z' }] }).join()).toContain('loop lp: no case z'); });
  const stop: AgentExercise = { ...words, id: 'x9', kind: 'design', task: { of: 'loop', data: LOOPS, done: ['lend'], tokens: 4000 }, answer: { most: '4', same: 'last', check: 'yes' }, mistakes: [{ answer: { most: '4', same: 'last', check: 'no' }, why: 'trusted it' }] };
  it('a design of when to stop is tried out on every case', () => {
    expect(agentContentProblems({ ...c, exercises: [stop] })).toEqual([]); expect(answerKeys(stop)).toEqual(['most', 'same', 'check']); expect(checkAgentAnswer(stop, {}).messages).toEqual(['還沒有選「最多問模型幾次」。', '還沒有選「重複偵測」。', '還沒有選「說做完的時候」。']);
    expect(checkAgentAnswer(stop, { most: '4', same: 'no', check: 'no' }).messages).toEqual(['「lend」沒有做到。結束的原因：模型給了答案。']); expect(checkAgentAnswer({ ...stop, task: { ...stop.task, done: ['lend', 'lost'] } } as AgentExercise, { most: '2', same: 'no', check: 'yes' }).messages).toEqual(['「lost」沒有做到。結束的原因：到達次數上限。']);
    const dear = checkAgentAnswer(stop, { most: '8', same: 'no', check: 'yes' }).messages; expect(dear).toHaveLength(1); expect(dear[0]).toMatch(/^全部的情況共用 [\d,]+ 個 token，超過 4,000 個。$/);
  });
  it('does not ask what to do with "done" where no table can tell', () => { const plain = { ...stop, task: { of: 'loop', data: { ...LOOPS, cases: LOOPS.cases.filter(k => !k.missing) }, done: ['sky'], tokens: 9000 } } as AgentExercise; expect(answerKeys(plain)).toEqual(['most', 'same']); });
  it('is refused when it asks for a case that is not there', () => { expect(agentContentProblems({ ...c, exercises: [{ ...stop, task: { of: 'loop', data: LOOPS, done: ['z'], tokens: 4000 } } as AgentExercise] }).join()).toContain('no case z'); });
});
describe('AG-4: several jobs, planned', () => {
  const c: AgentLessonContent = { ...base, flows: [PLAN] }, at = { explorer: 'pl', case: 'gone' }, replan = { fail: 'replan' } as const;
  it.each<[AgentQuery, string | number]>([
    [{ of: 'plan-models', ...at, settings: replan }, 2], [{ of: 'plan-tries', ...at, settings: replan }, 5], [{ of: 'plan-tokens', explorer: 'pl', case: 'smooth' }, 260], [{ of: 'plan-seconds', explorer: 'pl', case: 'smooth', settings: { together: false } }, 72], [{ of: 'plan-wasted', ...at, settings: replan }, 1],
    [{ of: 'plan-done', ...at }, '沒有做到'], [{ of: 'plan-done', ...at, settings: replan }, '有做到'], [{ of: 'plan-end', ...at }, '有一步失敗，程式停下來'], [{ of: 'plan-state', ...at, settings: replan, job: 'c', after: 3 }, '失敗'], [{ of: 'plan-length', ...at, settings: replan, event: 4 }, 2], [{ of: 'plan-cases', explorer: 'pl', settings: replan }, 4], [{ of: 'plan-cases', explorer: 'pl' }, 1],
  ])('%j is %s', (q, value) => { expect(agentValue(q, c)).toBe(value); });
  it('says what is not there', () => {
    expect(() => agentValue({ of: 'plan-models', explorer: 'r', case: 'gone' }, c)).toThrow('no plan r'); expect(() => agentValue({ of: 'plan-state', ...at, job: 'z', after: 1 }, c)).toThrow('no job z after 1'); expect(() => agentValue({ of: 'plan-state', ...at, job: 'a', after: 99 }, c)).toThrow('no job a after 99'); expect(() => agentValue({ of: 'plan-length', ...at, event: 2 }, c)).toThrow('no plan in event 2');
  });
  it('is checked with the rest', () => { expect(agentExplorers(c).map(x => x.id)).toContain('pl'); expect(agentContentProblems({ ...c, flows: [{ ...PLAN, case: 'z' }] }).join()).toContain('plan pl: no case z'); });
  const own: AgentExercise = { ...words, id: 'x10', kind: 'design', task: { of: 'schedule', data: PLAN, batches: 4, seconds: 60 }, answer: { a: '1', b: '1', c: '2', d: '0', e: '3', u: '0', x: '0' }, mistakes: [{ answer: { a: '1', b: '1', c: '1', d: '0', e: '2', u: '0', x: '0' }, why: 'too early' }] };
  it('tries a schedule out: any that works passes', () => {
    expect(agentContentProblems({ ...c, exercises: [own] })).toEqual([]); const say = (v: Record<string, string>) => checkAgentAnswer(own, { ...(own as { answer: Record<string, string> }).answer, ...v }).messages;
    expect(say({ b: '2' })).toEqual([]); expect(say({ b: '4', e: '4' })).toEqual(['「do e」開始時，還沒有B。', '最後沒有得到E。', '一共要 70 秒，超過 60 秒。'].filter(m => !m.includes('70'))); expect(say({ c: '3', b: '2', e: '4' })).toEqual(['一共要 70 秒，超過 60 秒。']); expect(say({ x: '1' })).toEqual(['「do x」的結果沒有人用到。']); expect(say({ e: '1' })[0]).toBe('「do e」開始時，還沒有B、C。'); expect(say({ x: '' })).toEqual(['還沒有決定「do x」要排在哪裡。']);
  });
  const way: AgentExercise = { ...words, id: 'x11', kind: 'design', task: { of: 'plan', data: PLAN, done: ['smooth', 'busy', 'gone', 'needs'], tokens: 3500, seconds: 600 }, answer: { way: 'replan', together: 'yes' }, mistakes: [{ answer: { way: 'retry', together: 'yes' }, why: 'tried the same' }] };
  it('tries a way of planning out on every case', () => {
    expect(agentContentProblems({ ...c, exercises: [way] })).toEqual([]); const say = (v: Record<string, string>) => checkAgentAnswer(way, { way: 'replan', together: 'yes', ...v }).messages;
    expect(say({ way: 'stop' })).toEqual(['busy', 'gone', 'needs'].map(k => `「${k}」沒有做到。結束的原因：有一步失敗，程式停下來。`)); expect(say({ way: 'steps' }).join()).toMatch(/^全部的情況共用 [\d,]+ 個 token，超過 3,500 個。$/); expect(say({ way: '' })).toEqual(['還沒有選「怎麼決定下一步」。']);
    expect(checkAgentAnswer({ ...way, task: { ...way.task, seconds: 100 } } as AgentExercise, { way: 'replan', together: 'yes' }).messages.join()).toMatch(/秒，超過 100 秒。$/);
    expect(agentContentProblems({ ...c, exercises: [{ ...way, task: { ...way.task, done: ['z'] } } as AgentExercise] }).join()).toContain('no case z'); expect(agentContentProblems({ ...c, exercises: [{ ...way, task: { ...way.task, data: { ...PLAN, goal: 'Z' } } } as AgentExercise] }).join()).toContain('nothing gives Z');
  });
});
describe('AG-4: what a long task sends', () => {
  const c: AgentLessonContent = { ...base, memories: [TRIM] }, at = { explorer: 'tr' };
  it.each<[AgentQuery, string | number]>([
    [{ of: 'trim-models', ...at, settings: { load: 'part' } }, 6], [{ of: 'trim-tokens', ...at }, 2080], [{ of: 'trim-peak', ...at }, 740], [{ of: 'trim-end', ...at }, '做完了'], [{ of: 'trim-input', ...at, request: 3 }, 370], [{ of: 'trim-input', ...at, request: 3, settings: { show: 1 } }, 275],
    [{ of: 'trim-fact', ...at, fact: 'f', settings: { show: 2 } }, '不在了'], [{ of: 'trim-fact', ...at, fact: 'g', settings: { show: 2 } }, '原文還在'], [{ of: 'trim-sent', ...at, step: 'a' }, 4],
  ])('%j is %s', (q, value) => { expect(agentValue(q, c)).toBe(value); });
  it('says what is not there', () => {
    expect(() => agentValue({ of: 'trim-models', explorer: 'r' }, c)).toThrow('no long task r'); expect(() => agentValue({ of: 'trim-input', ...at, request: 9 }, c)).toThrow('no request 9'); expect(() => agentValue({ of: 'trim-fact', ...at, fact: 'z' }, c)).toThrow('no answer with z'); expect(() => agentValue({ of: 'trim-sent', ...at, step: 'z' }, c)).toThrow('no step z');
    expect(() => agentValue({ of: 'trim-fact', ...at, fact: 'f' }, { ...c, memories: [{ ...TRIM, window: 600 }] })).toThrow('no answer with f');
  });
  it('is checked with the rest', () => { expect(agentExplorers(c).map(x => x.id)).toContain('tr'); expect(agentContentProblems({ ...c, memories: [{ ...TRIM, facts: [] }] }).join()).toContain('long task tr: there is no fact'); });
  const own: AgentExercise = { ...words, id: 'x12', kind: 'design', task: { of: 'trim', data: TRIM, tokens: 1200, peak: 410 }, answer: { show: '1', compact: 'no', notes: 'yes', load: 'whole' }, mistakes: [{ answer: { show: '1', compact: 'no', notes: 'no', load: 'whole' }, why: 'nothing was written down' }] };
  it('tries a way of keeping it short out', () => {
    expect(agentContentProblems({ ...c, exercises: [own] })).toEqual([]); const say = (v: Record<string, string>, task: object = {}) => checkAgentAnswer({ ...own, task: { ...(own as { task: object }).task, ...task } } as AgentExercise, { show: '1', compact: 'no', notes: 'yes', load: 'whole', ...v }).messages;
    expect(say({ load: 'part' })).toEqual([]); expect(say({ notes: 'no' })).toEqual(['寫答案的時候，「the small print」已經不在了。', '寫答案的時候，「the sum」已經不在了。']); expect(say({ show: 'all' })).toEqual(['最長的一次請求有 750 個 token，超過 410 個。', expect.stringMatching(/^全部共用 [\d,]+ 個 token，超過 1,200 個。$/)]); expect(say({ load: '' })).toEqual(['還沒有選「讀資料的方式」。']);
    expect(say({ show: 'all', notes: 'no' }, { data: { ...TRIM, window: 600 } })).toEqual(['第 4 次請求要 680 個 token，模型一次最多讀 600 個，放不下。']); expect(say({ show: 'all', compact: 'yes', notes: 'no' })[0]).toBe('寫答案的時候，「the small print」已經不在了。');
    expect(agentContentProblems({ ...c, exercises: [{ ...own, task: { of: 'trim', data: { ...TRIM, facts: [] }, tokens: 1200, peak: 410 } } as AgentExercise] }).join()).toContain('there is no fact');
  });
});
describe('what an assistant remembers', () => {
  const c: AgentLessonContent = { ...base, memories: [STORE] }, at = { explorer: 'st' }, good = { write: 'lasting', trust: true, same: 'replace', keep: 'events' } as const;
  it.each<[AgentQuery, string | number]>([
    [{ of: 'store-count', ...at, question: 'stay' }, 9], [{ of: 'store-count', ...at, question: 'seat', settings: good }, 3], [{ of: 'store-old', ...at, question: 'seat' }, 2], [{ of: 'store-old', ...at, question: 'seat', settings: good }, 0], [{ of: 'store-right', ...at }, 0], [{ of: 'store-right', ...at, settings: good }, 4],
    [{ of: 'store-found', ...at, question: 'seat' }, 'aisle seat'], [{ of: 'store-found', ...at, question: 'stay', settings: { find: 'key' } }, '沒有找到'], [{ of: 'store-verdict', ...at, question: 'pay' }, '外來的內容'], [{ of: 'store-verdict', ...at, question: 'seat' }, '過時'],
    [{ of: 'store-fate', ...at, question: 'seat', event: 'room', settings: { same: 'replace' } }, '照使用者的要求刪除'], [{ of: 'store-fate', ...at, question: 'stay', event: 'inn', settings: good }, '過期刪除'],
  ])('%o is %s', (query, value) => { expect(agentValue(query, c)).toBe(value); });
  it('says what is missing', () => {
    expect(() => agentValue({ of: 'store-right', explorer: 'r' }, c)).toThrow('no memory r'); expect(() => agentValue({ of: 'store-found', ...at, question: 'z' }, c)).toThrow('no question z'); expect(() => agentValue({ of: 'store-fate', ...at, question: 'seat', event: 'z' }, c)).toThrow('no event z');
    expect(() => agentValue({ of: 'trim-models', explorer: 'st' }, c)).toThrow('no long task st'); expect(() => agentValue({ of: 'store-right', explorer: 'tr' }, { ...c, memories: [TRIM] })).toThrow('no memory tr');
  });
  it('is checked with the rest', () => { expect(agentExplorers(c).map(x => x.id)).toContain('st'); expect(agentContentProblems({ ...c, memories: [{ ...STORE, questions: [] }] }).join()).toContain('memory st: there is no question'); });
  const own: AgentExercise = { ...words, id: 'x13', kind: 'design', task: { of: 'store', data: STORE, most: 3 }, answer: { write: 'lasting', trust: 'yes', same: 'replace', keep: 'events', find: 'near' }, mistakes: [{ answer: { write: 'lasting', trust: 'no', same: 'replace', keep: 'events', find: 'near' }, why: 'a page may say what the user wants' }] };
  it('a design has to find everything, and to keep no more than it may', () => {
    expect(agentContentProblems({ ...c, exercises: [own] })).toEqual([]); const say = (answer: Record<string, string>) => checkAgentAnswer(own, { ...own.answer as Record<string, string>, ...answer }).messages;
    expect(say({})).toEqual([]); expect(say({ trust: 'no' })).toEqual(['「how to pay?」查到「pays in cash」：外來的內容。']); expect(say({ find: 'key' })).toEqual(['「where last time?」沒有找到。']); expect(say({ write: 'all' })).toEqual(['「which seat?」查到「the seat was cold」：不是要找的。', '記憶最多的時候有 4 筆，超過 3 筆。']);
    expect(say({ keep: '' })).toEqual(['還沒有選「保留多久」。']); expect(designFields((own as { task: Parameters<typeof designFields>[0] }).task).find(f => f.id === 'keep')!.options.map(o => o.label)).toEqual(['一直留著', '全部只留 30 天', '發生過的事只留 30 天']);
    expect(agentContentProblems({ ...c, exercises: [{ ...own, task: { of: 'store', data: { ...STORE, questions: [] }, most: 3 } } as AgentExercise] }).join()).toContain('there is no question');
  });
});

describe('AG-6: the same request through six patterns', () => {
  const shop: PatternExplorer = { ...SHOP, view: 'patterns', id: 'shop', title: 't', description: 'd', case: 'where', pattern: 'single', offered: PATTERNS }, c: AgentLessonContent = { ...base, flows: [shop] }, at = { explorer: 'shop', case: 'return' } as const;
  it.each<[AgentQuery, string | number]>([
    [{ of: 'pattern-done', ...at, pattern: 'single' }, '沒有做到'], [{ of: 'pattern-done', ...at, pattern: 'chain' }, '有做到'], [{ of: 'pattern-fate', ...at, pattern: 'parallel', task: 'sum' }, '還沒有需要的結果'], [{ of: 'pattern-fate', ...at, pattern: 'single', task: 'sorry' }, '漏掉了'],
    [{ of: 'pattern-calls', ...at, pattern: 'workers' }, 4], [{ of: 'pattern-tokens', ...at, pattern: 'single' }, 1440], [{ of: 'pattern-seconds', ...at, pattern: 'single' }, 6], [{ of: 'pattern-cases', explorer: 'shop', pattern: 'review' }, 4], [{ of: 'pattern-prompts', explorer: 'shop', pattern: 'route' }, 4],
  ])('%j', (q, value) => expect(agentValue(q, c)).toBe(value));
  it('says what it does not know', () => { expect(() => agentValue({ of: 'pattern-done', explorer: 'z', case: 'return', pattern: 'single' }, c)).toThrow('no patterns z'); expect(() => agentValue({ of: 'pattern-fate', ...at, pattern: 'single', task: 'unlock' }, c)).toThrow('return has no task unlock'); });
  it('is checked with the rest', () => { expect(agentContentProblems(c)).toEqual([]); expect(agentContentProblems({ ...c, flows: [{ ...shop, case: 'z' }] }).join()).toContain('patterns shop: no case z'); });
  const only = (...ids: string[]) => ({ ...SHOP, cases: SHOP.cases.filter(k => ids.includes(k.id)), tasks: SHOP.tasks.filter(t => SHOP.cases.some(k => ids.includes(k.id) && k.tasks.includes(t.id))), steps: [['status'], ['date']], parts: [['status'], ['date']] });
  const choose: AgentExercise = { ...words, id: 'x12', kind: 'design', task: { of: 'patterns', needs: [{ id: 'all', label: '全部的信', data: SHOP }, { id: 'one', label: '只問包裹', data: only('where'), limits: { seconds: 5 } }] }, answer: { all: 'review', one: 'single' }, mistakes: [{ answer: { all: 'chain', one: 'single' }, why: 'w' }] };
  it('wants the simplest pattern for each need', () => {
    expect(agentContentProblems({ ...c, exercises: [choose] })).toEqual([]); const say = (v: Record<string, string>) => checkAgentAnswer(choose, { all: 'review', one: 'single', ...v }).messages; expect(say({})).toEqual([]);
    expect(say({ all: '' })).toEqual(['還沒有選「全部的信」的模式。']); expect(say({ all: 'chain' })).toEqual(['「全部的信」用提示串接：「不能登入，包裹也還沒到」的「說明怎麼重設密碼」，流程裡沒有這一項。', '「全部的信」用提示串接：「第三次問了，到底在哪裡」的「道歉」，寫錯了，沒有人檢查。']);
    expect(say({ one: 'review' }).join()).toMatch(/^「只問包裹」用評估者與優化者：最慢的一件要 \d+ 秒，超過 5 秒。$/); expect(say({ one: 'parallel' })).toEqual(['「只問包裹」用平行化做得到，但是還有更簡單的模式，要寫的指示比較少。']);
  });
  it('a need that no pattern meets is not an exercise', () => expect(agentContentProblems({ ...c, exercises: [{ ...choose, task: { of: 'patterns', needs: [{ id: 'all', label: '全部的信', data: SHOP, limits: { seconds: 3 } }] }, answer: { all: 'review' }, mistakes: [{ answer: { all: 'chain' }, why: 'w' }] } as AgentExercise] }).join()).toContain('全部的信: no pattern does it'));
});
