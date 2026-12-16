import { expect, it } from 'vitest';
import { AG04 } from '@/content/curriculum/content/AG04';
import { curriculum } from '@/content/curriculum';
import { validateContent } from '@/content/curriculum/schema';
import { longOf, outputOf, picked, rightOnes, wordingOf, type ChoiceExplorer, type OutputExplorer, type Wordings } from '@/lib/agent/choice';
import { checkAgentAnswer, designFields, type AgentExercise } from '@/lib/agent/lesson';
import { publishProblems } from '@/lib/curriculum/publish-gate';
import { planned } from './support/agent-fixture';
import { tableAt, textOf } from './support/lesson-facts';

/* AG04's prose against the engine: every count it says is worked out here. Not registered yet: LLM10, which comes before AG03, is not published. */
const prose = textOf(AG04), says = (part: string) => expect(prose).toContain(part), n = (v: number) => v.toLocaleString('en-US');
const [words, size, out] = AG04.agents!.choices as [ChoiceExplorer, ChoiceExplorer, OutputExplorer], VAGUE = words.start, ALL: Wordings = { find: 'clear', mine: 'clear', rent: 'clear' };
const takes = (x: ChoiceExplorer, set: string, v: Wordings) => x.requests.map(r => { const p = picked(x, set, v, r.id); return p.tool === undefined ? undefined : wordingOf(x, v, p.tool).name; });
it('is a whole lesson of the capability, ready for the publish gate', () => {
  const meta = planned('AG04', 'tool-call-trace'); expect(validateContent(meta, AG04, curriculum.visualizations)).toEqual([]); expect(publishProblems(meta, AG04)).toEqual([]);
});
it('vague: everything goes to one tool and two are right by luck; clear: all six', () => {
  expect(takes(words, 'shop', VAGUE)).toEqual(Array(6).fill('rental')); expect(rightOnes(words, 'shop', VAGUE)).toBe(2); says('六個要求全部送到 `rental`，只有兩個剛好是對的'); for (const t of ['find', 'mine']) says(`「${wordingOf(words, VAGUE, t).description.slice(0, -1)}」`);
  expect(rightOnes(words, 'shop', ALL)).toBe(6); says('把三個工具都改清楚，六個全部選對');
  const ways = ['vague', 'clear'].flatMap(find => ['vague', 'clear'].flatMap(mine => ['vague', 'clear'].map(rent => ({ find, mine, rent })))); expect(ways.filter(v => rightOnes(words, 'shop', v) === 6)).toEqual([ALL]);
});
it('one tool made clear puts two right and one wrong', () => {
  const before = takes(words, 'shop', VAGUE), after = takes(words, 'shop', { ...VAGUE, find: 'clear' }), changed = words.requests.filter((_, i) => before[i] !== after[i]).map(r => r.id); expect(changed).toEqual(['tent', 'lamp', 'this']);
  expect(words.requests.find(r => r.id === 'this')!.text).toBe('就訂這頂帳篷。'); expect(after.at(-1)).toBe('search_gear'); says('「就訂這頂帳篷。」本來是對的，現在卻被送到 `search_gear`');
});
it('five tools, three and one', () => {
  expect(size.sets.map(s => [s.tools.length, rightOnes(size, s.id, size.start)])).toEqual([[5, 4], [3, 6], [1, 6]]); const wrong = size.requests.filter(r => !picked(size, 'many', size.start, r.id).right).map(r => r.text); expect(wrong).toHaveLength(2); says(`切成五個時，${wrong.map(w => `「${w}」`).join('和')}選錯了`);
  says(`名稱和說明也從 ${longOf(size, 'many', size.start)} 個字減到 ${longOf(size, 'few', size.start)} 個字`);
});
it('what the shop gives back', () => {
  const few = ['name', 'code', 'price', 'left'], all = outputOf(out, out.start, 40); says(`全部回傳是 ${n(all.tokens)} 個 token`); expect(all.answers).toHaveLength(4); const trimmed = outputOf(out, few, 5); says(`再限制成 5 筆，剩下 ${trimmed.tokens} 個`); expect(trimmed.answers).toEqual(['tell', 'stock', 'rent']); says('第四件事「一共有幾種」做不到了'); says('「共 40 筆，這裡是前 5 筆。');
  expect(outputOf(out, few.filter(f => f !== 'code'), 5).answers).not.toContain('rent');
});
it('only one wording of the lost and found fits, and only what is needed is given back', () => {
  const [write, give] = AG04.agents!.exercises.filter(e => e.kind === 'design') as Extract<AgentExercise, { kind: 'design' }>[]; const ways = (e: typeof write) => designFields(e.task).reduce<Record<string, string>[]>((l, f) => l.flatMap(v => f.options.map(o => ({ ...v, [f.id]: o.value }))), [{}]).filter(v => checkAgentAnswer(e, v).ok);
  expect(ways(write)).toEqual([write.answer]); expect(ways(give)).toEqual([give.answer]); if (write.task.of === 'choice') expect(longOf(write.task.data, 'office', { ...write.answer, find: 'c' })).toBeGreaterThan(write.task.long);
});
it('says what the sources say, with the date, and that its model is no model', () => {
  says('查閱日期 2026-12-16'); says('完整版是 206 個 token，精簡版是 72 個'); says('少於 20 個，並說明這只是參考值'); says('探索器只比較字詞像不像'); says('要用你的模型測'); expect(tableAt(AG04, 'ag04-write', 0)).toHaveLength(5); expect(JSON.stringify(AG04)).not.toMatch(/TODO|Opus|Sonnet|GPT/);
});
