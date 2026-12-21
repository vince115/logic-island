import { expect, it } from 'vitest';
import { AG14 } from '@/content/curriculum/content/AG14';
import { AG16 } from '@/content/curriculum/content/AG16';
import { SA04 } from '@/content/curriculum/content/SA04';
import { curriculum } from '@/content/curriculum';
import { validateContent } from '@/content/curriculum/schema';
import { publishProblems } from '@/lib/curriculum/publish-gate';
import { approvalRun, askFor, END_WORDS, riskOf, settingsOf, type ApprovalExplorer, type ApprovalStart } from '@/lib/agent/approval';
import { checkAgentAnswer, designFields, type AgentExercise } from '@/lib/agent/lesson';
import { planned } from './support/agent-fixture';
import { tableAt, textOf } from './support/lesson-facts';

/* AG16's prose against the engine (it is not registered in this copy, so the gate is run here), and its exercises against their own answers. */
const prose = textOf(AG16), says = (part: string) => expect(prose).toContain(part), [ask, answers, wait] = AG16.agents!.flows! as ApprovalExplorer[], n = (x: number) => x.toLocaleString('en-US');
const run = (x: ApprovalExplorer, id: string, set: Partial<ApprovalStart> = {}) => approvalRun(x, id, settingsOf(x, id, { ...x.start, ...set }));
const exercise = (id: string) => AG16.agents!.exercises.find(e => e.id === id)!, design = (id: string) => exercise(id) as Extract<AgentExercise, { kind: 'design' }>;
const every = (e: Extract<AgentExercise, { kind: 'design' }>) => designFields(e.task).reduce<Record<string, string>[]>((list, f) => list.flatMap(v => f.options.map(o => ({ ...v, [f.id]: o.value }))), [{}]);

it('is a whole lesson of the capability, ready for the publish gate, with no program', () => {
  const meta = planned('AG16', 'agent-workflow'); expect(validateContent(meta, AG16, curriculum.visualizations)).toEqual([]); expect(publishProblems(meta, AG16)).toEqual([]); expect(AG16.examples).toEqual([]); expect(AG16.exercises).toEqual([]);
  expect(AG16.sections.length).toBeGreaterThanOrEqual(5); expect(AG16.sections.length).toBeLessThanOrEqual(6); expect(AG16.agents!.flows).toHaveLength(3); expect(AG16.agents!.exercises.length).toBeGreaterThanOrEqual(3); expect(AG16.agents!.exercises.length).toBeLessThanOrEqual(4);
  expect(AG16.agents!.exercises.some(e => e.kind === 'design')).toBe(true); for (const e of AG16.agents!.exercises) expect(e.mistakes.length, e.id).toBeGreaterThanOrEqual(2);
});
it('the risk table is what the engine works out, and the rule in words is the engine’s', () => {
  const rows = tableAt(AG16, 'ag16-why', 0), steps = [...new Map(['usual', 'wrong'].flatMap(id => ask.cases.find(c => c.id === id)!.steps).map(s => [s.action, s])).values()];
  const order = ['table', 'reply', 'dun', 'refund', 'pay', 'notice'], words = { easy: '可以改回來', hard: '要花功夫才能挽回', never: '做了就收不回' } as const, levels = { low: '低風險', mid: '中風險', high: '高風險' } as const;
  expect(rows.map(r => r[0])).toEqual(order.map(id => ask.actions.find(a => a.id === id)!.label));
  for (const [i, id] of order.entries()) { const a = ask.actions.find(x => x.id === id)!, s = steps.find(k => k.action === id)!, r = riskOf(a.undo, s); expect(rows[i], id).toEqual([a.label, words[a.undo], s.amount ? `NT$${n(s.amount)}` : '沒有', `${s.people} 人`, String(r.points), levels[r.level]]); }
  for (const part of ['可以改回來 0 分，要花功夫才能挽回 1 分，做了就收不回 2 分', '1,000 元以上 1 分，10,000 元以上 2 分', '2 人以上 1 分，20 人以上 2 分', '總分 0 到 2 分是低風險，3 分是中風險，4 分以上是高風險']) says(part);
  expect([riskOf('never', { amount: 0, people: 1 }).points, riskOf('hard', { amount: 12000, people: 1 }).points, riskOf('never', { amount: 0, people: 80 }).points]).toEqual([2, 3, 4]); says('退費 12,000 元就到 3 分'); expect(JSON.stringify(SA04.sections)).toContain('利害關係人'); expect(JSON.stringify(SA04.sections)).toContain('影響力');
});
it('the four ways to ask, on the day with one mistake', () => {
  const none = run(ask, 'wrong', { ask: 'none' }), high = run(ask, 'wrong', { ask: 'high' }), mid = run(ask, 'wrong', { ask: 'mid' }), all = run(ask, 'wrong', { ask: 'all' }), usual = run(ask, 'usual', { ask: 'mid' });
  expect(none).toMatchObject({ harms: ['refund'], unreviewed: ['dun', 'notice'] }); says('做錯 1 件'); says('卻沒有人看過，有 2 件'); expect(high).toMatchObject({ questions: 1, harms: ['refund'], unreviewed: ['dun'] }); says('問 1 次，是全校通知'); expect(askFor(ask, 'wrong', 'high')).toEqual(['notice']);
  expect(mid).toMatchObject({ questions: 3, waited: 440, harms: [], unreviewed: [] }); says('問 3 次，一共等了 440 秒'); expect(mid.steps.at(-1)).toMatchObject({ outcome: 'edited', done: { amount: 1200, people: 1 } }); says('改成 1,200 元');
  expect(all).toMatchObject({ questions: 4, blind: 1, harms: ['refund'] }); says('問 4 次'); expect(all.steps.at(-1)).toMatchObject({ action: 'refund', careful: false, waited: 5 }); says('從第 4 次起不看就按核准，只花 5 秒'); expect(ask.human).toEqual({ careful: 3, blind: 5 });
  expect(usual).toMatchObject({ questions: 2, waited: 360, harms: [], unreviewed: [], end: 'done' }); expect(askFor(ask, 'usual', 'mid')).toEqual(['dun', 'pay']); says('這樣問 2 次（催繳信和貨款），一共等 360 秒'); expect(ask.actions.find(a => a.id === 'table')!.allow).toEqual([]); says('更新班表可以改回來，沒有設關卡');
  expect(all.steps.filter(s => s.asked).map(s => s.action)).toEqual(['reply', 'dun', 'notice', 'refund']);
});
it('the three answers, and what each leaves outside', () => {
  const rows = tableAt(AG16, 'ag16-answers', 0), wrong = run(answers, 'wrong'), refused = run(answers, 'refused'), none = run(answers, 'refused', { ask: 'none' });
  expect(rows.map(r => r[0])).toEqual(['核准', '修改', '拒絕']); expect(answers.cases.find(c => c.id === 'usual')!.steps.find(s => s.action === 'dun')).toMatchObject({ amount: 6800, reply: 'approve' }); expect(wrong.steps.at(-1)).toMatchObject({ outcome: 'edited', done: { amount: 1200 } });
  expect(refused).toMatchObject({ end: 'rejected', stoppedAt: 'refund', questions: 1, waited: 180, did: ['table', 'reply'] }); says('問 1 次，等 180 秒，已經做的只有更新班表和回信，後面的全校通知不做'); expect(none.did).toEqual(['table', 'reply', 'refund', 'notice']); expect(none.harms).toEqual(['refund']); says('退費 12,000 元就匯出去了，連全校通知也寄了');
  expect(ask.actions.find(a => a.id === 'pay')!.allow).toEqual(['approve', 'reject']); says('貨款關卡只開核准和拒絕，不開修改'); expect(ask.cases.find(c => c.id === 'refused')!.steps.find(s => s.action === 'refund')!.right).toBeNull();
});
it('the wait: lost, cancelled, handed over, done after a long wait', () => {
  const base = run(wait, 'silent'), saved = run(wait, 'silent', { save: true }), long = run(wait, 'silent', { save: true, timeout: 7200 }), unsaved = run(wait, 'silent', { timeout: 7200 }), short = run(wait, 'silent', { timeout: 300, onTimeout: 'escalate' }), handed = run(wait, 'silent', { save: true, onTimeout: 'escalate' });
  expect(wait.holds).toBe(600); says('最多撐 600 秒'); expect(base).toMatchObject({ end: 'lost', stoppedAt: 'pay', waited: 600 }); says('等了 600 秒，程式就重新啟動'); expect(wait.cases.find(c => c.id === 'silent')!.steps.find(s => s.action === 'pay')!.wait).toBe(5400); says('主任 5,400 秒以後才回覆');
  expect(saved).toMatchObject({ end: 'timeout', waited: 1800 }); says('等到 1,800 秒，這一步取消'); expect(long).toMatchObject({ end: 'done', waited: 5500, seconds: 5552, redone: ['pay', 'notice'], tokens: 2850 }); says('一共等了 5,500 秒，全部 5,552 秒'); says('token 從 1,200 變成 2,850'); expect(base.tokens).toBe(1200); expect(unsaved).toMatchObject({ end: 'lost', waited: 600 });
  const table = tableAt(AG16, 'ag16-wait', 0), shown = [base, saved, short, long, unsaved];
  const short5 = { ...END_WORDS, timeout: '沒有人回覆，這一步取消', handed: '交給人處理' }; expect(table.map(r => [r[1], r[2], r[3]])).toEqual(shown.map(r => [short5[r.end], `${n(r.waited)} 秒`, String(r.redone.length)])); expect(table.map(r => r[0])).toEqual(['不存檔，最多等 1,800 秒，取消', '存檔，最多等 1,800 秒，取消', '不存檔，最多等 300 秒，交給人處理', '存檔，最多等 7,200 秒', '不存檔，最多等 7,200 秒']);
  expect(short).toMatchObject({ end: 'handed', waited: 300 }); expect(handed).toMatchObject({ end: 'handed', handed: ['pay'] }); expect(wait.timeouts).toEqual([300, 1800, 7200]); expect(run(wait, 'usual', { timeout: 300 }).end).toBe('done'); says('最多等 300 秒，不存檔也撐得過去');
});
it('the hand-over, and the limit on the amount', () => {
  const over = run(wait, 'silent', { over: 20000 }), usual = run(wait, 'usual', { over: 20000 }), cancel = run(wait, 'silent', { save: true });
  expect(over).toMatchObject({ end: 'handed', questions: 0, seconds: 23, handed: ['pay'] }); says('問人 0 次，23 秒就交出去'); expect(usual).toMatchObject({ end: 'handed', stoppedAt: 'pay' }); says('平常的一天也一樣，貨款交給人'); expect(wait.overs).toEqual([20000]); says('超過 20,000 元'); expect(wait.cases.find(c => c.id === 'silent')!.steps.find(s => s.action === 'pay')!.amount).toBe(48000);
  expect(END_WORDS.timeout).toBe('沒有人回覆，這一步取消，停在這裡'); expect(END_WORDS.handed).toBe('交給人處理，Agent 不再做'); says('「沒有人回覆，這一步取消」'); says('「交給人處理，Agent 不再做」'); expect(cancel.did).not.toContain('pay');
});
it('the first table of questions agrees with its own answers', () => {
  const e = exercise('ag16-p-read'); if (e.kind !== 'table') throw new Error('table'); expect(checkAgentAnswer(e, Object.fromEntries(e.blanks.map(b => [b.id, String(b.answer)]))).ok).toBe(true);
  const w = run(ask, 'wrong', { ask: 'mid' }); expect(w.waited).toBe(90 + 150 + 200); expect(e.explanation).toContain('等 90 加 150 加 200，共 440 秒'); expect(e.explanation).toContain('有關卡的動作有 4 個'); expect(e.explanation).toContain('主任不在，不存檔，600 秒就不見了');
});
it('which actions are asked: of all the choices one passes, and every typical mistake fails', () => {
  const e = design('ag16-p-ask'); expect(every(e)).toHaveLength(32); expect(every(e).filter(a => checkAgentAnswer(e, a).ok)).toEqual([e.answer]);
  const wrong = approvalRun(ask, 'wrong', { ...settingsOf(ask, 'wrong', e.task.of === 'approval' ? e.task.fixed : ask.start), ask: ['dun', 'notice', 'refund'] }); expect(wrong.questions).toBe(3); expect(run(ask, 'usual', { ask: 'mid' }).questions).toBe(2); expect(e.explanation).toContain('「有一件弄錯了」問 3 次'); expect(e.explanation).toContain('變成 4 次');
  for (const m of e.mistakes) expect(checkAgentAnswer(e, m.answer).ok).toBe(false); expect(e.task).toMatchObject({ questions: 3 });
});
it('the wait: several ways pass, the lesson’s one among them, and every typical mistake fails', () => {
  const e = design('ag16-p-wait'), pass = every(e).filter(a => checkAgentAnswer(e, a).ok); expect(every(e)).toHaveLength(2 * 3 * 2 * 2); expect(pass).toContainEqual(e.answer); expect(pass).toContainEqual({ save: 'no', timeout: '300', onTimeout: 'escalate', over: '0' }); expect(pass).toHaveLength(3);
  expect(run(wait, 'silent', { save: true, onTimeout: 'escalate' }).seconds).toBe(1823); expect(e.explanation).toContain('共 1,823 秒'); for (const m of e.mistakes) expect(checkAgentAnswer(e, m.answer).ok).toBe(false);
  expect(run(wait, 'silent', { save: true, timeout: 7200 }).seconds).toBeGreaterThan(3000); expect(run(wait, 'usual', { over: 20000 }).end).toBe('handed');
});
it('sorting: every item has its reason, and each mistake gets something wrong', () => {
  const e = exercise('ag16-p-sort'); if (e.kind !== 'classify') throw new Error('classify'); expect(e.items).toHaveLength(5); expect(e.categories).toHaveLength(3); for (const m of e.mistakes) expect(checkAgentAnswer(e, m.answer).ok).toBe(false);
  const ids = Object.fromEntries(e.items.map(i => [i.id, i.answer])); expect(ids).toEqual({ table: 0, reply: 0, notice: 1, refund: 1, lease: 2 }); expect(riskOf('easy', { amount: 0, people: 0 }).level).toBe('low'); expect(riskOf('never', { amount: 0, people: 80 }).level).toBe('high'); expect(riskOf('hard', { amount: 12000, people: 1 }).level).toBe('mid');
});
it('the quiz: eight questions, the right one is not always the longest or in the same place', () => {
  expect(AG16.quiz).toHaveLength(8); const at = AG16.quiz.map(q => q.answer); expect(new Set(at).size).toBe(4); for (const p of [0, 1, 2, 3]) expect(at.filter(a => a === p).length).toBeLessThanOrEqual(3);
  const longest = AG16.quiz.filter(q => q.options[q.answer].length === Math.max(...q.options.map(o => o.length))); expect(longest.length).toBeLessThanOrEqual(3); expect(riskOf('never', { amount: 0, people: 80 }).points).toBe(4); expect(riskOf('hard', { amount: 1200, people: 1 }).points).toBe(2);
  for (const q of AG16.quiz) expect(q.options, q.id).toHaveLength(4); expect(AG16.quiz.find(q => q.id === 'ag16-q-edit')!.options[3]).toBe('先改工具的參數，再執行'); expect(AG16.quiz.find(q => q.id === 'ag16-q-lost')!.prompt).toContain('600 秒');
});
it('says what the sources say, with the date, and no more; and what the other lessons teach', () => {
  expect(prose.match(/查閱日期 2026-12-21/g)!.length).toBeGreaterThanOrEqual(5); expect(JSON.stringify(AG16)).not.toMatch(/最新的模型|保證安全|完全隔離|絕對安全|研究顯示|研究證明/); expect(JSON.stringify([AG16.motivation, AG16.sections, AG16.quiz, AG16.agents])).not.toContain('**'); expect(prose).not.toMatch(/頁面.{0,6}(真的)?呼叫了模型(?!，)/);
  says('頁面沒有呼叫模型，也沒有寄出任何東西'); says('`interrupt()`'); says('`Command(resume=...)`'); says('`thread_id`'); says('節點不是從 `interrupt()` 那一行接著跑，而是從節點的開頭整個重跑'); says('`interrupt()` 之前的程式會再跑一次'); says('approve 照 Agent 提的內容執行，edit 先改參數再執行，reject 不執行，並把理由回給 Agent'); says('`allowed_decisions`'); says('大幅度的修改可能讓模型重新規劃'); says('在檢查點或遇到阻礙的時候暫停');
  says('不是公認的標準'); says('第 4 次起不看是課程的假設，不是研究的結論');
  // The other lessons: AG14 hands the pause to this lesson, and names the key; AG17 is only named here; permissions and sandboxes are named without a number, because AG19 is not published yet.
  expect(JSON.stringify(AG14.sections)).toContain('是 AG16 的內容'); expect(JSON.stringify(AG14.sections)).toContain('冪等鍵'); for (const id of ['AG17', 'AG14', 'SA04']) says(id); says('權限與沙箱'); expect(prose).not.toMatch(/AG(19|2\d)/); says('這是示範的取捨'); expect(prose).not.toMatch(/AG15/); expect(prose).not.toMatch(/沙箱.{0,20}(設定|隔離範圍)/);
});
it('every explorer says what it is, with its own id', () => { for (const x of [ask, answers, wait]) { expect(x.view).toBe('approval'); expect(x.description.length).toBeGreaterThan(20); } expect(new Set(AG16.agents!.flows!.map(f => f.id)).size).toBe(3); });
