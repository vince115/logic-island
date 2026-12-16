import { expect, it } from 'vitest';
import { AG05 } from '@/content/curriculum/content/AG05';
import { curriculum } from '@/content/curriculum';
import { validateContent } from '@/content/curriculum/schema';
import { publishProblems } from '@/lib/curriculum/publish-gate';
import { checkAgentAnswer, designFields, type AgentExercise } from '@/lib/agent/lesson';
import { fixedBy, loopRun, type LoopExplorer, type LoopSettings } from '@/lib/agent/loop';
import { planned } from './support/agent-fixture';
import { tableAt, textOf } from './support/lesson-facts';

/* AG05's prose against the engine: every round, count and token it says is worked out here. Not registered yet: LLM12, which its first lessons need, is not published. */
const prose = textOf(AG05), says = (part: string) => expect(prose).toContain(part), [trace, repair, stop] = AG05.agents!.runs! as LoopExplorer[], n = (v: number) => v.toLocaleString('en-US');
const run = (x: LoopExplorer, id: string, set: Partial<LoopSettings> = {}) => loopRun(x, id, set);
it('is a whole lesson of the capability, ready for the publish gate', () => {
  const meta = planned('AG05', 'agent-workflow'); expect(validateContent(meta, AG05, curriculum.visualizations)).toEqual([]); expect(publishProblems(meta, AG05)).toEqual([]);
});
it('the first question goes through four rounds, and each needs what was seen before', () => {
  const r = run(trace, 'night'); says(`「觀星夜會下雨嗎」走了 ${r.models} 輪`); expect(r).toMatchObject({ done: true, tools: 3 }); const [event, place, sky] = r.rounds.map(k => k.seen?.ok ? k.seen.rows[0] : undefined);
  expect(r.rounds[2].call!.args).toEqual({ town: place!['鄉鎮'], date: event!['日期'] }); expect(sky!['天氣']).toBe('下雨'); const [thought, act, seen] = tableAt(AG05, 'ag05-parts', 0); expect(thought[3]).toBe(r.rounds[1].thought); expect(act[3]).toBe(`\`${r.rounds[1].call!.tool}(name=${place!['名稱']})\``); expect(seen[3]).toBe(`鄉鎮：${place!['鄉鎮']}，容納人數：${place!['容納人數']}`);
});
it('asked once against thinking, acting and looking', () => {
  const rows = tableAt(AG05, 'ag05-once', 0), right = (done: boolean) => done ? '答對' : '答錯'; expect(rows.map(r => r[0])).toEqual(['night', 'hour', 'tower'].map(id => trace.cases.find(c => c.id === id)!.label));
  for (const [i, id] of ['night', 'hour', 'tower'].entries()) {
    const once = run(trace, id, { way: 'once' }), loop = run(trace, id, { fix: fixedBy(trace, id) ?? 0 }); expect(rows[i][1]).toBe(`「${once.rounds[0].say}」${right(once.done)}，${n(once.tokens)} 個 token`); expect(loop.done).toBe(true); expect(rows[i][2]).toMatch(new RegExp(`答對，${n(loop.tokens)} 個 token$`));
  }
  expect(rows[2][2]).toContain(`改正第 ${fixedBy(trace, 'tower')} 輪以後，查到 40 人`); expect(run(trace, 'hour').tools).toBe(0);
});
it('each of the three has one wrong step, and it is the one the table names', () => {
  const rows = tableAt(AG05, 'ag05-wrong', 0), ids = ['beach', 'tower', 'stars']; expect(rows.map(r => r[0])).toEqual(ids.map(id => trace.cases.find(c => c.id === id)!.label)); for (const [i, id] of ids.entries()) expect(rows[i][1]).toMatch(new RegExp(`^第 ${fixedBy(trace, id)} 輪：`));
  const beach = run(trace, 'beach'); expect([beach.rounds[2].thought.slice(0, 9), beach.rounds[2].call!.args.date]).toEqual(['淨灘是 12/19', '12/19']); expect(beach.rounds[0].seen).toMatchObject({ rows: [{ 日期: '12/20' }] }); expect(run(trace, 'beach', { fix: 4 })).toMatchObject({ done: false }); expect(beach.models).toBe(4); expect(beach.answer).toBe('會下雨');
  const tower = run(trace, 'tower').rounds[0]; expect([tower.thought.includes('望高台'), tower.call!.args.name]).toEqual([true, '望高寮']); expect(run(trace, 'stars').rounds[1]).toMatchObject({ slip: true, say: '坐得下。' }); expect(run(trace, 'stars').rounds[1].call).toBeUndefined();
});
it('the three mistakes of looking things up are the ones the list names, and what is put right is another action', () => {
  expect(repair.cases.map(c => [c.id, fixedBy(repair, c.id)])).toEqual([['mic', 2], ['cable', 2], ['all', 3]]); for (const c of repair.cases) { says(`「${c.label}」`); expect(run(repair, c.id).done).toBe(false); expect(run(repair, c.id, { fix: fixedBy(repair, c.id)! }).done).toBe(true); }
  expect(run(repair, 'mic').rounds[0].seen).toEqual({ ok: true, rows: [] }); const again = run(repair, 'cable').rounds; expect(new Set(again.map(r => r.call!.tool))).toEqual(new Set(['find_item'])); expect(JSON.stringify(again[0].seen)).not.toContain('日'); expect(run(repair, 'cable', { fix: 2 }).rounds[1].call!.tool).toBe('find_loan'); expect(run(repair, 'all').tools).toBe(2);
});
it('what the limits cost, and what each one misses', () => {
  const [eight, sixteen] = [8, 16].map(most => run(stop, 'typo', { most }).tokens); says(`在最多 8 次時，用掉 ${n(eight)} 個 token。改成 16 次，是 ${n(sixteen)} 個`); expect(sixteen / eight).toBeGreaterThan(2.8); expect(sixteen / eight).toBeLessThan(3);
  const [most, last, any] = tableAt(AG05, 'ag05-stop-s', 0); expect(most[2]).toContain(`「哪一場會下雨」需要 ${run(stop, 'two').models} 次，上限 4 次就斷了`); expect(run(stop, 'two', { most: 4 }).done).toBe(false); expect(run(stop, 'night', { most: 4 }).done).toBe(true); expect(last[1]).toContain(`第 ${run(stop, 'typo', { same: 'last' }).models} 次就停`); expect(run(stop, 'swap', { same: 'last' }).end).toBe('most'); expect(any[1]).toBe(`輪流查的情況，第 ${run(stop, 'swap', { same: 'any' }).models} 次就停`);
  for (const c of stop.cases) for (const same of ['last', 'any'] as const) if (['night', 'two'].includes(c.id)) expect(run(stop, c.id, { same }).done).toBe(true);
});
it('of the six designs, only comparing with every step before is cheap enough', () => {
  const e = AG05.agents!.exercises.find(x => x.kind === 'design') as Extract<AgentExercise, { kind: 'design' }>, [most, same] = designFields(e.task); expect(designFields(e.task)).toHaveLength(2);
  expect(most.options.flatMap(m => same.options.flatMap(s => checkAgentAnswer(e, { most: m.value, same: s.value }).ok ? [`${m.value} ${s.value}`] : []))).toEqual(['12 any', '20 any']);
});
it('says what the sources say, with the date, and no more', () => {
  expect(tableAt(AG05, 'ag05-once', 1).map(r => r.slice(1).join())).toEqual(['28.7%,57.1%', '29.4%,56.3%', '25.7%,58.9%', '27.4%,60.9%', '35.1%,62.0%', '34.2%,64.6%']); expect(tableAt(AG05, 'ag05-wrong', 1).map(r => r.slice(1).join())).toEqual(['56%,0%', '16%,47%', '不會發生,23%', '28%,29%']);
  says('PaLM-540B'); says('一共 200 段'); says('HotpotQA 最多走 7 步，在 FEVER 最多 5 步'); says('查閱日期 2026-12-16'); says('不能用來預測你的模型'); const all = JSON.stringify(AG05); expect(all).not.toMatch(/Opus|Sonnet|GPT|最新的模型|保證/); expect(all).not.toContain('**');
});
