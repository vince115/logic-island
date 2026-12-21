import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { AG24 } from '@/content/curriculum/content/AG24';
import { AG05 } from '@/content/curriculum/content/AG05';
import { AG20 } from '@/content/curriculum/content/AG20';
import { AG22 } from '@/content/curriculum/content/AG22';
import { curriculum } from '@/content/curriculum';
import { validateContent } from '@/content/curriculum/schema';
import { publishProblems } from '@/lib/curriculum/publish-gate';
import { agentContentProblems, checkAgentAnswer, referenceAnswer } from '@/lib/agent/lesson';
import { criticalOf, diffOf, earliestWrong, maskOf, privateIn, regressionRun, rowsOf, showsError, slowestOf, totalsOf, type TraceExplorer } from '@/lib/agent/trace';
import { planned } from './support/agent-fixture';
import { textOf } from './support/lesson-facts';

/* AG24's prose against the engine: spans of four failed runs of a library's agent, the root cause, the run after the fix, and the old cases run again. It is not registered in this copy. */
const [read, cause, regress] = AG24.agents!.traces! as TraceExplorer[], prose = textOf(AG24), says = (part: string) => expect(prose).toContain(part);
const c = (id: string) => read.cases.find(k => k.id === id)!, t = (id: string, side: 'failed' | 'fixed' = 'failed') => totalsOf(c(id)[side]);

it('is a whole lesson of the capability, ready for the publish gate', () => {
  const meta = planned('AG24', 'tool-call-trace'); expect(validateContent(meta, AG24, curriculum.visualizations)).toEqual([]); expect(publishProblems(meta, AG24)).toEqual([]); expect(agentContentProblems(AG24.agents!)).toEqual([]);
  expect(AG24.sections.length).toBeGreaterThanOrEqual(5); expect(AG24.sections.length).toBeLessThanOrEqual(7); expect(AG24.agents!.traces).toHaveLength(3); expect(AG24.agents!.exercises.map(e => e.kind)).toEqual(['table', 'table', 'classify', 'table']); expect(AG24.quiz).toHaveLength(8);
  expect(AG24.examples).toEqual([]); expect(AG24.exercises).toEqual([]); expect(JSON.stringify(AG24)).not.toContain('print(');
});
it('the first trace: spans, time and tokens by kind, the slowest span and the spans that take half', () => {
  const a = t('renew'), rows = rowsOf(c('renew').failed); expect([a.spans, a.ms, a.tokens, a.depth]).toEqual([4, 5200, 1160, 1]); says('這次執行有 4 個 span，一共花 5.2 秒，用了 1,160 個 token'); expect(a.by).toEqual({ task: { n: 1, ms: 500, tokens: 0 }, model: { n: 2, ms: 3800, tokens: 1160 }, tool: { n: 1, ms: 900, tokens: 0 } });
  says('任務 0.5 秒、模型呼叫 3.8 秒、工具呼叫 0.9 秒，剛好是 5.2 秒'); says('任務自己的時間是 0.5 秒'); expect(slowestOf(rows).span.name).toBe('模型回覆'); expect(slowestOf(rows).self).toBe(2000); says('自己花 2.0 秒'); const k = criticalOf(rows, 5200); expect([k.rows.map(r => r.span.name), k.ms]).toEqual([['模型回覆', '模型決定'], 3800]); says('這一次是 2 個：模型回覆和模型決定，加起來 3.8 秒');
  const l = t('loop'); expect([l.spans, l.ms, l.tokens]).toEqual([7, 8900, 1830]); says('它有 7 個 span，花 8.9 秒，用了 1,830 個 token'); expect(rowsOf(c('loop').failed).filter(r => r.span.kind === 'model').map(r => r.span.tokens)).toEqual([450, 610, 770]); says('450、610、770');
  for (const x of read.cases) for (const side of ['failed', 'fixed'] as const) { const tt = t(x.id, side); expect(tt.by.task.ms + tt.by.model.ms + tt.by.tool.ms, `${x.id} ${side}`).toBe(tt.ms); }
});
it('the root cause is not where the error shows', () => {
  const at = (id: string) => { const rows = rowsOf(c(id).failed), w = earliestWrong(c(id).failed)!, e = showsError(c(id).failed); return [rows.findIndex(r => r.span.id === w.id) + 1, e ? rows.findIndex(r => r.span.id === e.id) + 1 : 0]; };
  expect(at('renew')).toEqual([2, 3]); expect(at('branch')).toEqual([2, 0]); expect(at('loop')).toEqual([4, 1]); expect(at('notice')).toEqual([4, 0]);
  says('根因是第 2 個 span（模型決定），出錯的是第 3 個（預約）'); says('根因是第 2 個，卻沒有任何 span 顯示出錯'); says('根因是第 4 個 span，第二次呼叫同樣的查詢，最後只有最外面的任務顯示出錯'); says('根因是第 4 個，整次執行沒有任何 span 顯示出錯');
  for (const x of read.cases) { expect(earliestWrong(x.failed)!.kind, x.id).toBe('model'); expect(diffOf(x).first!.id).toBe(earliestWrong(x.failed)!.id); } expect(read.cases.map(x => x.cause)).toEqual(['tool', 'args', 'loop', 'early']);
  expect(showsError(c('loop').failed)!.kind).toBe('task'); expect(c('renew').failed.find(s => s.id === 's2')!.fine).toBe(true); expect(c('branch').failed.every(s => s.status === 'ok')).toBe(true);
});
it('the runs after the fix, set beside the failed ones', () => {
  const d = (id: string) => diffOf(c(id)); expect([d('renew').changed, d('renew').same]).toEqual([4, 0]); says('「選錯工具」的 4 個 span 都改變了'); expect([d('loop').changed, d('loop').same, d('loop').failedOnly, d('loop').ms, d('loop').tokens]).toEqual([2, 2, 3, 4100, 770]);
  says('「迴圈卡住」只有 2 個改變、2 個沒變，後面 3 個 span 不再出現，總時間從 8.9 秒少到 4.8 秒，少了 4.1 秒，token 少了 770 個'); expect(t('loop', 'fixed').ms).toBe(4800); expect([d('notice').ms, d('notice').tokens, d('notice').fixedOnly]).toEqual([-2000, -780, 2]); says('總時間多了 2.0 秒，token 多了 780 個');
  expect([d('branch').ms, d('renew').ms]).toEqual([100, 500]); expect(AG24.sections.find(s => s.id === 'ag24-fix')!.blocks.some(b => b.type === 'p' && b.text.includes('多了一次工具呼叫和一次模型呼叫'))).toBe(true);
});
it('the old cases run again: what each fix mends, breaks and leaves', () => {
  const r = (f: string, scope: 'one' | 'all' = 'all') => regressionRun(regress, f, scope); expect(regress.evalSet).toHaveLength(9); expect(regress.evalSet.filter(e => e.base)).toHaveLength(7); expect(regress.evalSet.filter(e => e.id !== regress.target && e.base)).toHaveLength(7); says('有 8 個舊案例，7 個過，1 個不過'); says('變成 9 個案例，7 個過');
  expect([r('f1').fixed.length, r('f1').broken.length, r('f1').passed, r('f1').verdict]).toEqual([1, 0, 8, 'safe']); expect([r('f2').fixed.length, r('f2').broken, r('f2').passed]).toEqual([1, ['e8'], 7]); expect(regress.evalSet.find(e => e.id === 'e8')!.label).toBe('說「再借一次」');
  expect([r('f3').broken, r('f3').passed]).toEqual([['e3', 'e4', 'e5'], 5]); expect([r('f4').verdict, r('f4').passed, r('f4').fixed.length]).toEqual(['notfixed', 7, 0]); expect(r('f4').before).toBe(7);
  says('修好 1 個，沒有壞掉的，9 個案例有 8 個過'); says('修好 1 個，壞掉 1 個'); says('9 個案例有 7 個過'); says('修好 1 個，壞掉 3 個'); says('9 個案例只有 5 個過'); says('新案例還是沒過。9 個案例有 7 個過，和修正前一樣');
  expect(['f1', 'f2', 'f3'].map(f => r(f, 'one').verdict)).toEqual(['unknown', 'unknown', 'unknown']); expect(r('f2', 'one').brokenSeen).toEqual([]); expect(r('f2').brokenSeen).toEqual(['e8']);
});
it('the traces hold personal data, and a masked record does not', () => {
  const failed = read.cases.map(x => x.failed), spans = failed.flat(); expect(spans).toHaveLength(19); expect(spans.filter(privateIn)).toHaveLength(9); says('一共 19 個 span，其中 9 個的輸入或輸出有讀者證號'); expect(maskOf('證號 L-20418')).toBe('證號 L-xxxxx'); says('把 L-20418 變成 L-xxxxx'); expect(maskOf('x'.repeat(30))).toBe(`${'x'.repeat(24)}…`); says('這一課的設定是 24 個字');
  for (const s of spans) expect(maskOf(s.input + s.output)).not.toMatch(/L-\d{5}/);
});
it('the explorers start where the lesson says, and each offers what its text asks of it', () => {
  expect(read.settings).toMatchObject({ case: 'renew', side: 'failed', mark: '' }); expect(read.switches).toEqual(['case', 'filter', 'show']); expect(cause.switches).toEqual(['case', 'side', 'mark']); expect(regress.switches).toEqual(['fix', 'scope']); expect(regress.settings.scope).toBe('one');
  expect([read, cause, regress].map(x => x.parts)).toEqual([['sum'], ['cause', 'diff'], ['regression']]); expect(read.cases.map(x => x.label)).toEqual(['選錯工具', '參數錯誤', '迴圈卡住', '提前結束']);
});
it('the exercises: the reference passes, each typical mistake fails, and the numbers of their explanations', () => {
  const ex = AG24.agents!.exercises; for (const e of ex) { expect(checkAgentAnswer(e, referenceAnswer(e)).ok, e.id).toBe(true); expect(e.mistakes.length).toBeGreaterThanOrEqual(2); for (const m of e.mistakes) expect(checkAgentAnswer(e, m.answer).ok, `${e.id}: ${m.why}`).toBe(false); }
  const [p1, p2, p3, p4] = ex; expect(p1.explanation).toContain('共 7 個 span，全部 8,900 毫秒'); expect(p1.explanation).toContain('3,300 毫秒'); expect(p1.explanation).toContain('450 + 610 + 770 = 1,830'); expect(p1.explanation).toContain('總時間的一半是 4,450'); expect(1700 + 1600).toBe(3300); expect(3300 + 1500).toBe(4800);
  expect(p2.explanation).toContain('少了 4,100 毫秒'); expect(p3.kind === 'classify' && p3.items.map(i => i.answer)).toEqual([1, 0, 2, 3, 1, 0]); expect(p4.explanation).toContain('壞掉 3 個');
  expect(p2.mistakes.length + p4.mistakes.length).toBeGreaterThanOrEqual(8); expect(p1.kind).toBe('table'); expect(p4.kind).toBe('table');
});
it('the quiz: eight questions, every place twice, and the right one is the longest in at most half', () => {
  const at = AG24.quiz.map(q => q.answer); for (const p of [0, 1, 2, 3]) expect(at.filter(a => a === p).length, `place ${p}`).toBe(2);
  const longest = AG24.quiz.filter(q => q.options[q.answer].length === Math.max(...q.options.map(o => o.length))); expect(longest.length).toBeLessThanOrEqual(4); for (const q of AG24.quiz) { expect(q.options).toHaveLength(4); expect(new Set(q.options).size).toBe(4); }
  expect(AG24.quiz[2].prompt).toContain('450、610、770'); expect(AG24.quiz[0].explanation).toContain('預約'); expect(AG24.quiz[6].prompt).toContain('修好 1 個，壞掉 1 個');
});
it('says what the sources say, with the date, and no more; and what the other lessons teach', () => {
  expect(prose.match(/查閱日期 2026-12-21/g)!.length).toBeGreaterThanOrEqual(2); expect(JSON.stringify(AG24)).not.toMatch(/最新的模型|保證安全|完全隔離|絕對安全/); expect(JSON.stringify([AG24.motivation, AG24.sections, AG24.quiz.map(q => [q.prompt, q.options, q.explanation]), AG24.agents])).not.toContain('**');
  says('OpenTelemetry 的文件把追蹤說成一個請求走過程式的路徑'); says('預設是 Unset，意思是這個操作完成了，沒有出錯'); says('在約定裡是選擇性記錄（Opt-In）的屬性，文件並警告它們可能含有敏感資訊'); says('這份約定的狀態是 Development，內容還在改');
  const head = readFileSync(join(__dirname, '../src/content/curriculum/content/AG24.ts'), 'utf8'); for (const url of ['opentelemetry.io/docs/concepts/signals/traces/', 'github.com/open-telemetry/semantic-conventions-genai']) expect(head).toContain(url); expect(head).toContain('2026-12-21');
  const text = (x: typeof AG20) => JSON.stringify([x.sections, x.quiz]); expect(text(AG05)).toContain('軌跡'); expect(text(AG20)).toContain('評估資料集'); expect(text(AG22)).toContain('重試'); says('AG05'); says('AG20'); says('AG22'); says('AG23'); says('AG08'); says('AG04');
  expect(AG24.sections.flatMap(s => s.blocks).filter(b => b.type === 'example').map(b => (b as { id: string }).id)).toEqual(['ag24-e-read', 'ag24-e-cause', 'ag24-e-regress']);
});
