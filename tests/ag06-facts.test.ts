import { expect, it } from 'vitest';
import { AG06 } from '@/content/curriculum/content/AG06';
import { curriculum } from '@/content/curriculum';
import { validateContent } from '@/content/curriculum/schema';
import { publishProblems } from '@/lib/curriculum/publish-gate';
import { checkAgentAnswer, designFields, type AgentExercise } from '@/lib/agent/lesson';
import { loopRun, messagesOf, type LoopExplorer, type LoopSettings } from '@/lib/agent/loop';
import { planned } from './support/agent-fixture';
import { tableAt, textOf } from './support/lesson-facts';

/* AG06's prose against the engine and its programs. Not registered yet: LLM12, which the lessons before it need, is not published. */
const prose = textOf(AG06), says = (part: string) => expect(prose).toContain(part), x = AG06.agents!.runs![0] as LoopExplorer, run = (id: string, set: Partial<LoopSettings> = {}) => loopRun(x, id, set), n = (v: number) => v.toLocaleString('en-US');
const output = (id: string) => AG06.examples.find(e => e.id === id)!.output!;
it('is a whole lesson of the capability, ready for the publish gate', () => {
  const meta = planned('AG06', 'agent-workflow', true); expect(validateContent(meta, AG06, curriculum.visualizations)).toEqual([]); expect(publishProblems(meta, AG06)).toEqual([]);
});
it('the three ends of the first program are the ones in the table', () => {
  const rows = tableAt(AG06, 'ag06-four', 0); for (const [i, [name, status, turns]] of [['改正以後完成', 'done', 4], ['請求寫到一半', 'max_tokens', 2], ['一直查同一個', 'max_turns', 6]].entries()) { expect(output('ag06-e-loop')).toContain(`${name} → ${status}，${turns} 輪`); expect(rows[i][0]).toBe(`\`${status}\``); expect(rows[i][1]).toContain(String(turns)); }
  expect(output('ag06-e-loop')).toContain("tool call_2 錯誤 KeyError: 'a9'");
});
it('how the history grows, and that each request has its result right after it', () => {
  const list = messagesOf(x, 'both'), r = run('both'); says(`結束時有 ${list.length} 則訊息：使用者的 1 則、${r.tools} 個請求、${r.tools} 個結果`); says(`第 1 輪讀 ${r.rounds[0].input} 個 token，到第 ${r.models} 輪變成 ${r.rounds.at(-1)!.input} 個`);
  for (const c of x.cases) for (const check of [true, false]) { const all = messagesOf(x, c.id, { check }); for (const [i, m] of all.entries()) if (m.role === 'model' && m.id) expect(all[i + 1]).toMatchObject({ role: 'tool', id: m.id }); expect(all.filter(m => m.role === 'tool').length).toBe(all.filter(m => m.role === 'model' && m.id).length); }
});
it('believed at once against looked up in the tables', () => {
  const trusted = run('half'), checked = run('half', { check: true }); expect([trusted.done, checked.done]).toEqual([false, true]); says(`直接相信它，${trusted.models} 輪就結束，結果是沒有做到`); says(`它補做以後在第 ${checked.models} 輪完成`); says(`多花的兩輪，讓 token 從 ${n(trusted.tokens)} 個變成 ${n(checked.tokens)} 個`); expect(checked.models - trusted.models).toBe(2);
  for (const most of x.limits) expect(run('claim', { check: true, most })).toMatchObject({ end: 'most', done: false }); expect(run('both', { most: 3 })).toMatchObject({ end: 'most', done: true }); says('把探索器的上限改成 3 次，「公開並放上首頁」會因為到達上限而結束，可是兩件事其實都做好了');
  expect(output('ag06-e-done')).toMatch(/^1 工具 publish a1\n2 退回 .*\n3 工具 pin a1\n4 完成 .*\n結果： done\n/); expect(output('ag06-e-done').trimEnd().endsWith('結果： max_turns')).toBe(true);
});
it('what the guard stops, rightly and wrongly, and what the log shows', () => {
  expect(output('ag06-e-stop')).toContain('輪流查 → 停'); expect(output('ag06-e-stop')).toContain('換名稱 → 沒有停'); expect(output('ag06-e-stop')).toContain('等匯出 → 停'); expect(output('ag06-e-stop')).toContain('等匯出，最多重複 5 次 → 沒有停');
  expect(output('ag06-e-log')).not.toContain('0912'); expect(output('ag06-e-log')).toContain("(2, 'book_room', {'room': 'B2', 'hours': 30})"); says('這裡是第 2 輪的 `book_room`，`hours` 填了 30');
});
it('of the eighteen designs, two do everything within the tokens', () => {
  const e = AG06.agents!.exercises.find(k => k.kind === 'design') as Extract<AgentExercise, { kind: 'design' }>, ways = designFields(e.task).reduce<Record<string, string>[]>((list, f) => list.flatMap(v => f.options.map(o => ({ ...v, [f.id]: o.value }))), [{}]); expect(ways).toHaveLength(18);
  expect(ways.filter(w => checkAgentAnswer(e, w).ok).map(w => Object.values(w).join(' '))).toEqual(['6 last yes', '6 any yes']); expect(e.explanation).toContain(`${n(run('claim', { check: true, most: 12 }).tokens)} 個 token`); expect(run('half', { check: true }).models).toBe(5); expect(run('cover', { same: 'last' }).models).toBe(3);
});
it('says what the sources say, with the date, and no more', () => {
  expect(tableAt(AG06, 'ag06-reason', 0).map(r => r[0])).toEqual(['tool_use', 'end_turn', 'max_tokens', 'pause_turn', 'refusal', 'model_context_window_exceeded'].map(k => `\`${k}\``)); says('`error_max_turns`'); says('`MaxTurnsExceeded`'); expect(prose.match(/查閱日期 2026-12-16/g)!.length).toBeGreaterThanOrEqual(2);
  const all = JSON.stringify(AG06); expect(all).not.toMatch(/Opus|Sonnet|GPT|最新的模型|保證/); expect(JSON.stringify([AG06.motivation, AG06.sections, AG06.quiz, AG06.agents])).not.toContain('**'); const code = [...AG06.examples.map(e => e.code.Python!), ...AG06.exercises.map(e => e.solution.Python!)].join('\n'); expect(new Set([...code.matchAll(/^(?:import|from) (\w+)/gm)].map(m => m[1]))).toEqual(new Set(['json', 'sys']));
});
