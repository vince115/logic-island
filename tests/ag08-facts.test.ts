import { expect, it } from 'vitest';
import { AG08 } from '@/content/curriculum/content/AG08';
import { curriculum } from '@/content/curriculum';
import { validateContent } from '@/content/curriculum/schema';
import { publishProblems } from '@/lib/curriculum/publish-gate';
import { checkAgentAnswer, designFields, type AgentExercise } from '@/lib/agent/lesson';
import { sentInFull, trimRun, type TrimExplorer, type TrimSettings } from '@/lib/agent/trim';
import { planned } from './support/agent-fixture';
import { tableAt, textOf } from './support/lesson-facts';

/* AG08's prose against the engine. Not registered yet: LLM12, which the lessons before it need, is not published. */
const prose = textOf(AG08), says = (part: string) => expect(prose).toContain(part), n = (v: number) => v.toLocaleString('en-US'), [grow, clear, fit] = AG08.agents!.memories! as TrimExplorer[], sum = (list: readonly number[]) => list.reduce((a, b) => a + b, 0);
const run = (x: typeof grow, set: Partial<TrimSettings> = {}) => trimRun(x, set), step = (id: string) => grow.steps.find(s => s.id === id)!;
it('is a whole lesson of the capability, ready for the publish gate', () => { const meta = planned('AG08', 'memory-inspector'); expect(validateContent(meta, AG08, curriculum.visualizations)).toEqual([]); expect(publishProblems(meta, AG08)).toEqual([]); });
it('how a task grows: the last request, the minutes, and the sum by the formula', () => {
  const r = run(grow), last = r.requests.at(-1)!, results = sum(grow.steps.map(s => s.result)); says(`最後一次請求有 ${n(last.input)} 個 token。其中 ${n(results)} 個是工具結果，超過九成`); expect(results / last.input).toBeGreaterThan(0.9); says(`八步加起來才 ${n(grow.steps.length * grow.model.call)} 個`); expect(grow.steps).toHaveLength(8);
  const times = sentInFull(r, 'minutes'); says(`會議紀錄只有 ${n(step('minutes').result)} 個 token，卻完整送了 ${times} 次，一共讀進 ${n(times * step('minutes').result)} 個。整件事用掉 ${n(r.tokens)} 個`);
  const all = (steps: number) => 2000 * steps * (steps + 1) / 2; expect(tableAt(AG08, 'ag08-longer', 0)).toEqual([5, 10, 20].map(k => [String(k), n(all(k)), `${Math.round(all(k) / all(5) * 10) / 10} 倍`])); says('步數變成兩倍，總量大約變成四倍'); expect(all(30) / all(15)).toBeCloseTo(4, 0);
});
it('what the paper measured, as it is in its tables', () => {
  // Liu et al. 2023, Table 6 (20 documents, index 0, 4, 9, 14, 19) and Table 1 (closed book).
  const rows = tableAt(AG08, 'ag08-worse', 0), first = [75.8, 57.2, 53.8, 55.4, 63.2], second = [59.9, 55.9, 56.8, 57.2, 60.1]; expect(rows).toEqual([1, 5, 10, 15, 20].map((at, i) => [`第 ${at} 份`, `${first[i]}%`, `${second[i]}%`]));
  says('也能答對 56.1%'); expect(Math.min(...first)).toBeLessThan(56.1); expect(first[3]).toBeLessThan(56.1); says('平均約 2,900 個 token'); says('這些是 2023 年的模型，不能直接套用到現在的'); says('要用自己的題目量'); says('Chroma 是賣資料庫的公司');
});
it('clearing, and clearing with notes', () => {
  const all = run(clear), once = run(clear, { show: 1 }), noted = run(clear, { show: 1, notes: true }); says(`整件事從 ${n(all.tokens)} 個 token 降到 ${n(once.tokens)} 個`); expect(once.kept).toEqual([]); says('三件重點都不在了'); says(`token 只多了 ${n(noted.tokens - once.tokens)} 個，三件事都還在`); expect(noted.kept).toHaveLength(3);
  const quarters = clear.steps.filter(s => s.part), more = run(clear, { load: 'part' }).models - all.models; expect(quarters).toHaveLength(4); says(`加起來有 ${n(sum(quarters.map(s => s.result)))} 個 token。先搜尋再讀，只要 ${n(sum(quarters.map(s => s.part!.find.result + s.part!.read.result)))} 個，代價是多問了模型 ${more} 次`);
});
it('what fits, and what is still there', () => {
  const r = run(fit); expect(r.end).toBe('over'); says(`第 ${r.requests.length} 次請求就放不下了`); expect(fit.title).toContain(n(fit.window));
  const ways: Partial<TrimSettings>[] = [{ show: 1 }, { compact: true }, { load: 'part' }, { show: 1, notes: true }, { show: 1, notes: true, load: 'part' }], rows = tableAt(AG08, 'ag08-together', 0);
  for (const [i, set] of ways.entries()) { const w = run(fit, set); expect(rows[i].slice(1, 3)).toEqual([n(w.tokens), n(w.peak)]); expect(rows[i][3]).toBe(w.kept.length === 3 ? '都在' : w.kept.length ? '少了電梯的限制' : '都不在了'); } expect(run(fit, { compact: true }).kept).toEqual(['budget', 'often']); expect(rows).toHaveLength(ways.length);
});
it('the exercises: the sum of the explanation, and several designs that pass', () => {
  const e = AG08.agents!.exercises.find(k => k.id === 'ag08-p-design') as Extract<AgentExercise, { kind: 'design' }>, task = e.task.of === 'trim' ? e.task : undefined!, all = designFields(task).reduce<Record<string, string>[]>((list, f) => list.flatMap(v => f.options.map(o => ({ ...v, [f.id]: o.value }))), [{}]), right = all.filter(w => checkAgentAnswer(e, w).ok);
  expect(all).toHaveLength(32); expect(right.length).toBeGreaterThan(2); expect(right.length).toBeLessThan(10); for (const w of right) expect(w.notes).toBe('yes');
  const best = trimRun(task.data, { show: 1, notes: true, load: 'part' }), other = trimRun(task.data, { show: 1, notes: true }); expect(e.explanation).toContain(`共用 ${n(best.tokens)} 個 token，最長的一次是 ${n(best.peak)} 個`); expect(e.explanation).toContain(`一次讀整份也可以：${n(other.tokens)} 個，最長 ${n(other.peak)} 個`); expect(e.statement).toContain(n(task.data.limit)); expect(e.statement).toContain(`${n(Math.max(...task.data.steps.map(s => s.result)))} 個 token 的客服對話`);
  const count = AG08.agents!.exercises[0].explanation; expect(1500 + 80 + 60 + step('q1').result + 60 + step('q2').result).toBe(10500); expect(count).toContain('＝ 10,500'); const sums = run(fit, { compact: true }); expect(count).toContain(`全部保留要 ${run(clear).models} 次請求；摘要做了 ${sums.requests.filter(r => r.kind === 'summary').length} 次，共 ${sums.models} 次`);
});
it('says no more than it can', () => { const all = JSON.stringify(AG08); expect(all).not.toContain('**'); expect(all).not.toMatch(/保證|最新的模型|完全不會/); expect(all.match(/GPT-3\.5-Turbo/g)).toHaveLength(1); });
