import { expect, it } from 'vitest';
import { AG03 } from '@/content/curriculum/content/AG03';
import { curriculum } from '@/content/curriculum';
import { validateContent } from '@/content/curriculum/schema';
import { publishProblems } from '@/lib/curriculum/publish-gate';
import { callsRun, type Settings } from '@/lib/agent/calls';
import { planned } from './support/agent-fixture';
import { tableAt, textOf } from './support/lesson-facts';

/* AG03's prose against the engine: every count, time and status it says is worked out here. Not registered yet: LLM10, which comes before it, is not published. */
const prose = textOf(AG03), says = (part: string) => expect(prose).toContain(part), [mode, rounds, errors] = AG03.agents!.calls!;
const run = (x: typeof mode, id: string, set: Partial<Settings> = {}) => callsRun(x, id, set), said = (x: typeof mode, id: string, set: Partial<Settings> = {}) => run(x, id, set).rounds.at(-1)!.say;
it('is a whole lesson of the capability, ready for the publish gate', () => {
  const meta = planned('AG03', 'tool-call-trace', true); expect(validateContent(meta, AG03, curriculum.visualizations)).toEqual([]); expect(publishProblems(meta, AG03)).toEqual([]);
});
it('what each of the three modes does', () => {
  expect(run(mode, 'bring')).toMatchObject({ done: false, ran: 0 }); expect(run(mode, 'bring').rounds[0]).toMatchObject({ guess: true, say: '帶一條毛巾就可以了。' }); says('它說「帶一條毛巾就可以了」，可是規定寫的是圍裙和鞋子');
  expect(run(mode, 'bring', { mode: 'any' })).toMatchObject({ done: true, ran: 1 }); expect(said(mode, 'bring', { mode: 'any' })).toContain('圍裙');
  expect([run(mode, 'thanks').models, run(mode, 'thanks', { mode: 'any' }).models]).toEqual([1, 2]); says('多花一次往返'); for (const c of mode.cases) expect(run(mode, c.id, { mode: 'none' }).ran).toBe(0);
});
it('the seconds of each conversation, and who comes back first', () => {
  const s = (id: string, together = true) => run(rounds, id, { together }).seconds; says(`「一次問兩件事」同時執行要 ${s('both')} 秒，一個接一個要 ${s('both', false)} 秒`); says(`「先比較，再報名」差得更多：${s('trip')} 秒和 ${s('trip', false)} 秒`); says(`「報名」兩種都是 ${s('join')} 秒`); expect(s('join', false)).toBe(s('join'));
  expect(run(rounds, 'join').rounds.every(r => r.requests.length <= 1)).toBe(true); expect(run(rounds, 'both').rounds[0].requests.map(r => [r.id, r.tool])).toEqual([['call_1', 'find_class'], ['call_2', 'read_rule']]); expect(run(rounds, 'both').rounds[0].answers.map(a => a.id)).toEqual(['call_2', 'call_1']); expect(rounds.cases.every(c => run(rounds, c.id).done)).toBe(true);
});
it('what is stopped before it runs, what fails, and what is left when the program gives up', () => {
  const first = (id: string, set = {}) => run(errors, id, set).rounds[0].answers[0]; expect(first('many')).toMatchObject({ status: 'refused', error: expect.stringContaining('不能大於 6') }); says('模型讀到「不能大於 6」'); expect(Object.values(run(errors, 'many').world['報名'])).toEqual([]);
  expect(Object.values(run(errors, 'many', { check: false }).world['報名'])).toEqual([{ 課程: 'c1', 人數: 12 }]); says('資料表就多了一筆 12 人的報名'); expect(run(errors, 'many', { check: false }).done).toBe(false);
  expect(first('full')).toMatchObject({ status: 'failed', error: '這堂課額滿了，請改選別的日期' }); says('「這堂課額滿了，請改選別的日期」'); expect(Object.values(run(errors, 'full').world['報名'])).toEqual([{ 課程: 'c1', 人數: 1 }]);
  expect(run(errors, 'full', { tell: false })).toMatchObject({ models: 1, end: 'broke', done: false }); says('對話在第一輪就斷了'); expect([first('word').status, first('cancel').status]).toEqual(['refused', 'refused']); expect(errors.cases.every(c => run(errors, c.id).done)).toBe(true);
});
it('the tools of the explorer are the ones the prose and the first program describe', () => {
  const { sign_up, find_class } = Object.fromEntries(errors.tools.map(t => [t.name, t])); expect(tableAt(AG03, 'ag03-set', 0).slice(1)).toEqual([['說明', '做什麼、什麼時候用、有什麼限制', sign_up.description], ['參數的 JSON Schema', expect.any(String), '`people` 是整數，必填，1 到 6']]);
  expect(sign_up.parameters).toMatchObject({ properties: { people: { type: 'integer', minimum: 1, maximum: 6 } }, required: ['class_id', 'people'] }); const code = AG03.examples[0].code.Python!; for (const t of [sign_up, find_class]) expect(code).toContain(t.description);
});
it('says what the sources say, with the date, and no more', () => {
  says('查閱日期 2026-12-16'); says('有些模型不接受強制使用工具，送出會得到 400 錯誤'); says('每個請求剛好要有一個結果，失敗的也要'); says('`disable_parallel_tool_use`');
  const all = JSON.stringify(AG03); expect(all).not.toMatch(/Opus|Sonnet|GPT|最新的模型|保證選對/); const code = [...AG03.examples.map(e => e.code.Python!), ...AG03.exercises.map(e => e.solution.Python!)].join('\n'); expect(code).not.toMatch(/import (requests|urllib|http|socket|random|time)|https?:|eval\(/);
});
