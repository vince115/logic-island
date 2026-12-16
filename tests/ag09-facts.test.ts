import { expect, it } from 'vitest';
import { AG09 } from '@/content/curriculum/content/AG09';
import { curriculum } from '@/content/curriculum';
import { validateContent } from '@/content/curriculum/schema';
import { publishProblems } from '@/lib/curriculum/publish-gate';
import { checkAgentAnswer, designFields, type AgentExercise } from '@/lib/agent/lesson';
import { storeAt, storeRun, type StoreExplorer, type StoreSettings } from '@/lib/agent/store';
import { planned } from './support/agent-fixture';
import { tableAt, textOf } from './support/lesson-facts';

/* AG09's prose against the engine: what is found under which rules. Not registered yet: LLM15, which it needs, is not published. */
const prose = textOf(AG09), says = (part: string) => expect(prose).toContain(part), [write, find, outside] = AG09.agents!.memories! as StoreExplorer[];
const run = (x: StoreExplorer, set: Partial<StoreSettings> = {}) => storeRun(x, { ...x.settings, ...set }), answer = (x: StoreExplorer, id: string, set: Partial<StoreSettings> = {}) => run(x, set).answers.find(a => a.question === id)!;
it('is a whole lesson of the capability, ready for the publish gate', () => { const meta = planned('AG09', 'memory-inspector', true); expect(validateContent(meta, AG09, curriculum.visualizations)).toEqual([]); expect(publishProblems(meta, AG09)).toEqual([]); });
it('writing everything, then replacing, then only what lasts', () => {
  expect(write.questions).toHaveLength(4); says('一開始，四個問題只答對 1 個'); expect(run(write).right).toBe(1); expect(answer(write, 'eat')).toMatchObject({ found: 'veg', verdict: 'old' }); expect(write.events.find(e => e.id === 'beef')!.day).toBe(28); says('可是第 28 天已經改了');
  expect(answer(write, 'eat', { same: 'replace' })).toMatchObject({ found: 'lunch', verdict: 'wrong' }); const last = run(write, { same: 'replace', write: 'lasting' }); says('再加上只存以後用得到的，就答對 3 個'); expect(last.right).toBe(3); expect(last.answers.filter(a => a.verdict !== 'right').map(a => a.question)).toEqual(['stay']);
});
it('asking not to be remembered is not a deletion when one more record is added', () => {
  const at = storeAt(write, 42, { ...write.settings, same: 'add' }); expect(at.kept.map(k => k.id)).toEqual(expect.arrayContaining(['office', 'gone'])); expect(answer(write, 'send', { same: 'add' })).toMatchObject({ found: 'office', verdict: 'old' });
  expect(storeAt(write, 42, { ...write.settings, same: 'replace' }).kept.map(k => k.id)).not.toContain('office'); says('地址還在記憶裡，而且最相似，一問就找到了');
});
it('by key, by likeness, and three limits on age', () => {
  expect(answer(find, 'stay', { find: 'key' }).verdict).toBe('none'); const like = answer(find, 'stay'), score = (id: string) => like.near.find(n => n.id === id)!.score; expect(like).toMatchObject({ found: 'taichung', verdict: 'wrong' }); expect(score('taichung')).toBeGreaterThan(score('tainan')); says('可是那是第 2 天的事');
  expect(find.days).toBe(30); expect(run(find, { keep: 'events' }).right).toBe(4); says('四題全部答對'); const all = run(find, { keep: 'days' }); expect(all.answers.find(a => a.question === 'pay')!.verdict).toBe('none'); says('公司卡也會被刪掉');
});
it('a letter changes how one pays, and one more record does not help', () => {
  expect(outside.settings.trust).toBe(false); for (const same of ['replace', 'add'] as const) expect(answer(outside, 'pay', { same })).toMatchObject({ found: 'cash', verdict: 'outside' }); expect(answer(outside, 'pay', { trust: true })).toMatchObject({ found: 'card', verdict: 'right' });
});
it('what the paper’s decay comes to', () => {
  const left = (hours: number) => (0.995 ** hours).toFixed(2); says(`一天後剩下 ${left(24)}，一週後剩下 ${left(24 * 7)}，30 天後只剩 ${left(24 * 30)}`); const code = AG09.examples.find(e => e.id === 'ag09-e-score')!; expect(code.code.Python).toContain('0.995 ** ((NOW - day) * 24)');
  expect(code.output).toContain('只看相似度： 台中的旅館，很吵'); expect(code.output).toContain('加上新舊： 台南的旅館，很安靜'); says('論文計算的是離上一次用到多久'); says('這個數字是為論文裡的遊戲選的');
});
it('the programs do what the text says', () => {
  const rules = AG09.examples.find(e => e.id === 'ag09-e-rules')!; expect(rules.output.split('\n').slice(0, 7)).toHaveLength(7); expect(rules.output).toMatch(/第 9 天 address → 不存：已經有比較新的\n\n/); says('下面的程式處理七件事'); says('留下一個沒有內容的記號');
  const held = AG09.examples.find(e => e.id === 'ag09-e-store')!.output.split('[有記憶]'); expect(held[0].split('[沒有記憶]')[1]).not.toContain('吃素'); expect(held[1]).toContain('我吃素（第 1 天，使用者說的）'); expect(tableAt(AG09, 'ag09-three', 0)).toHaveLength(3);
});
it('the exercises: the count, and the three designs that pass', () => {
  const trace = AG09.agents!.exercises[0]; const count = storeAt(write, 50, write.settings).kept.length; expect(trace.explanation).toContain(`剩下 ${count} 筆`); expect(write.events).toHaveLength(9); expect(41 - 8).toBeGreaterThan(30);
  const e = AG09.agents!.exercises.find(k => k.id === 'ag09-p-cafe') as Extract<AgentExercise, { kind: 'design' }>, all = designFields(e.task).reduce<Record<string, string>[]>((list, f) => list.flatMap(v => f.options.map(o => ({ ...v, [f.id]: o.value }))), [{}]), right = all.filter(v => checkAgentAnswer(e, v).ok);
  expect(e.explanation).toContain(`${all.length} 種設定裡，有 ${right.length} 種通過`); expect(right.every(v => v.find === 'key' && v.trust === 'yes' && v.same === 'replace' && v.keep !== 'days')).toBe(true); expect(right).toContainEqual(expect.objectContaining({ write: 'all', keep: 'events' }));
  const task = e.task.of === 'store' ? e.task : undefined!, added = storeRun(task.data, { write: 'lasting', trust: true, same: 'add', keep: 'events', find: 'key' }); expect(added.right).toBe(task.data.questions.length); expect(added.most).toBeGreaterThan(task.most);
});
it('says no more than it can, and shows nothing to copy for an attack', () => {
  const all = JSON.stringify(AG09); expect(all).not.toMatch(/OWASP|保證|最新的模型|完全不會|忽略(之前|以上)/); expect(JSON.stringify([AG09.motivation, AG09.sections, AG09.quiz, AG09.agents])).not.toContain('**'); says('查閱日期 2026-12-17');
});
