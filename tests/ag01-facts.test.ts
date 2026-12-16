import { expect, it } from 'vitest';
import { AG01 } from '@/content/curriculum/content/AG01';
import { curriculum } from '@/content/curriculum';
import { validateContent, type LessonMeta } from '@/content/curriculum/schema';
import { publishProblems } from '@/lib/curriculum/publish-gate';
import { agentValue } from '@/lib/agent/lesson';
import { doneCases, runOf, totals, waysOf } from '@/lib/agent/run';
import { planned } from './support/agent-fixture';

/* AG01's prose against the engine: every count it says is worked out here. Not registered yet: LLM10, which comes before it, is not published. */
const text = JSON.stringify(AG01.sections), says = (part: string) => expect(text).toContain(part), [x, withdraw, giveBack] = AG01.agents!.runs!.filter(r => r.view === 'compare'), n = (v: number) => v.toLocaleString('en-US');
const run = (way: string, id: string) => runOf(x, way, id), of = (way: string, id: string) => totals(run(way, id)), tools = (way: string, id: string) => run(way, id).steps.flatMap(s => s.by === 'tool' ? [s.result.ok ? s.tool : `${s.tool}!`] : []);
it('is a whole lesson of the capability, ready for the publish gate', () => {
  const meta: LessonMeta = planned('AG01', 'agent-workflow'); expect(validateContent(meta, AG01, curriculum.visualizations)).toEqual([]); expect(publishProblems(meta, AG01)).toEqual([]);
});
it('how many each way does, and why the others do not', () => {
  expect(waysOf(x).map(w => [w.id, doneCases(x, w.id)])).toEqual([['fixed', 1], ['branch', 2], ['agent', 4]]); expect(x.cases).toHaveLength(5); says('做到四種');
  expect(x.cases.map(c => run('fixed', c.id).end)).toEqual(['end', 'stopped', 'stopped', 'stopped', 'end']); expect(['typo', 'overdue'].map(c => run('branch', c).end)).toEqual(['stopped', 'stopped']);
  expect(run('agent', 'edition')).toMatchObject({ end: 'said', done: false }); expect(run('agent', 'edition').world['預約']).toEqual({ 預約1: { 書: 'b4', 讀者: 'r1' } }); expect(run('agent', 'edition').steps.at(-1)).toMatchObject({ say: expect.stringContaining('已經預約好了') });
});
it('what they cost', () => {
  const [flow, agent] = [of('fixed', 'shelf'), of('agent', 'shelf')]; says(`問模型 ${flow.models} 次，用 ${flow.tokens} 個 token`); says(`要問 ${agent.models} 次，用 ${n(agent.tokens)} 個 token，大約是 ${(agent.tokens / flow.tokens).toFixed(1)} 倍`); says(`固定步驟用 ${flow.seconds} 秒，Agent 用 ${agent.seconds} 秒`);
  says(`只要 ${of('branch', 'east').tokens} 個 token，Agent 要 ${n(of('agent', 'east').tokens)} 個`); says(`探索器裡設為 ${x.most} 次`);
});
it('what the agent does after a refusal', () => {
  expect(tools('agent', 'east')).toEqual(['find_book', 'hold!', 'transfer', 'hold']); expect(tools('branch', 'east')).toEqual(['find_book', 'transfer', 'hold']); expect(tools('fixed', 'east')).toEqual(['find_book', 'hold!']);
  expect(tools('agent', 'typo')).toEqual(['find_book', 'find_by_author', 'hold']); expect(tools('agent', 'overdue')).toEqual(['find_book', 'hold!', 'tell_desk']);
  const east = run('agent', 'east').steps.map(s => s.by); expect(east.filter((_, i) => i % 2 === 0)).toEqual(Array(5).fill('model')); expect(east.filter((_, i) => i % 2 === 1)).toEqual(Array(4).fill('tool'));
});
it('asking first: what it keeps from happening, and how long it takes', () => {
  expect(waysOf(withdraw).map(w => [w.id, doneCases(withdraw, w.id)])).toEqual([['act', 1], ['ask', 2], ['agent', 3]]); const signed = (way: string) => runOf(withdraw, way, 'signed');
  expect(signed('act')).toMatchObject({ end: 'end', done: false }); expect(signed('act').world['館藏'].b2['狀態']).toBe('已下架'); expect(['ask', 'agent'].map(w => signed(w).world['館藏'].b2['狀態'])).toEqual(['在架上', '在架上']);
  says(`直接下架要 ${totals(runOf(withdraw, 'act', 'old')).seconds} 秒，先問館長要 ${totals(runOf(withdraw, 'ask', 'old')).seconds} 秒`);
});
it('returning a book: the program does all three without a model, the agent forgets one record', () => {
  expect(waysOf(giveBack).map(w => [w.id, doneCases(giveBack, w.id)])).toEqual([['program', 3], ['agent', 2]]); for (const c of giveBack.cases) { expect(totals(runOf(giveBack, 'program', c.id))).toMatchObject({ models: 0, tokens: 0 }); expect(totals(runOf(giveBack, 'agent', c.id)).tokens).toBe(4070); }
  const wanted = runOf(giveBack, 'agent', 'wanted'); expect(wanted).toMatchObject({ done: false, end: 'said' }); expect(wanted.world['還書紀錄']).toEqual({}); says('Agent 每本書用 4,070 個 token，處理「有人預約的書」時，通知完就說還書完成，漏了還書紀錄');
});
it('the levels of the table are those of the exercise, and the concepts the mistakes rest on', () => {
  const table = AG01.sections.find(s => s.id === 'ag01-levels')!.blocks.find(b => b.type === 'table')!, level = AG01.agents!.exercises.find(e => e.id === 'ag01-x-level')!; if (table.type !== 'table' || level.kind !== 'classify') throw new Error('a table and a classification');
  expect(table.rows.map(r => r[0])).toEqual(level.categories); const asked = AG01.quiz.find(q => q.id === 'ag01-q-level')!; expect([...asked.options].sort()).toEqual([...level.categories].sort());
  const end = AG01.agents!.exercises.find(e => e.id === 'ag01-x-runs')!; if (end.kind !== 'table') throw new Error('a table'); expect(end.blanks.map(b => agentValue(b.query, AG01.agents!))).toEqual(end.blanks.map(b => b.answer));
});
