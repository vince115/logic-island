import { expect, it } from 'vitest';
import { curriculum } from '@/content/curriculum';
import { LLM13 } from '@/content/curriculum/content/LLM13';
import { llmFromBlueprint } from '@/content/curriculum/lessons';
import { validateContent } from '@/content/curriculum/schema';
import { publishProblems } from '@/lib/curriculum/publish-gate';
import { runCase, TOOL_STEPS, type ToolExplorer } from '@/lib/llm/tool';
import { metaOf } from './support/llm-meta';

/* LLM13's prose against the engine: what each case comes to, and what the lesson says of the tool and of the six steps. */
const text = JSON.stringify(LLM13.sections), says = (part: string) => expect(text).toContain(part);
const x = LLM13.llm!.tools![0] as ToolExplorer, p = x.tool.parameters.properties!, count = p.count, at = (id: string) => runCase(x, id);
const rows = (head: string) => { const t = LLM13.sections.flatMap(s => s.blocks).find(b => b.type === 'table' && b.head.includes(head)); if (t?.type !== 'table') throw new Error(head); return t.rows; };
it('the six steps, and the model in two of them', () => {
  expect(TOOL_STEPS).toHaveLength(6); expect(TOOL_STEPS.filter(s => s.who === 'model').map(s => s.label)).toEqual(['提出請求', '回答']); says('一次函式呼叫有六個步驟，其中模型出現兩次');
  expect(TOOL_STEPS.slice(2, 5).map(s => s.kind)).toEqual(['check', 'run', 'return']); says('第 3 步沒有通過，第 4 步就不執行，但是第 5 步仍然要送回一個結果');
});
it('what the five cases come to: only two are run, and each gets a result with its own id', () => {
  expect(x.cases.map(c => [c.id, at(c.id).ran, at(c.id).refused?.why])).toEqual([['found', true, undefined], ['none', true, undefined], ['over', false, 'schema'], ['cut', false, 'not-json'], ['other', false, 'unknown-tool']]);
  for (const c of x.cases) expect(at(c.id).result.id).toBe(c.request.id);
  expect(at('none').result.content).toEqual({ found: false });
});
it('the table of descriptions is the tool itself', () => {
  const good = (part: string) => rows('寫清楚').find(r => r[0] === part)![2]; expect(good('名稱')).toBe(`\`${x.tool.name}\``); expect(good('用途')).toBe(x.tool.description); expect(good('參數')).toBe(`\`item\`：${p.item.description}`); expect(good('限制')).toBe(`\`count\`：${count.description}，${count.minimum} 到 ${count.maximum} 的整數`);
});
it('the numbers of the story', () => {
  const asked = JSON.parse(x.cases.find(c => c.id === 'over')!.request.arguments).count; says(`規格可以擋下 ${asked}，因為它大於 ${count.maximum}`); expect(LLM13.motivation).toContain(`只剩 ${x.rows['籃球'].left} 顆`);
});
it('the common mistakes: each wrong answer is what its reason comes to', () => {
  const wrong = (id: string) => LLM13.llm!.exercises.find(e => e.id === id)!.mistakes.map(m => m.answer), found = at('found'), over = at('over').refused!;
  expect(wrong('llm13-p-result')).toEqual([{ left: `${found.input!.count}`, place: x.rows['籃球'].place }]); expect(over.why === 'schema' && over.faults.map(f => f.keyword)).toEqual(['maximum', 'additionalProperties']);
  expect(wrong('llm13-p-refused')).toEqual([{ fields: over.why === 'schema' ? over.faults[0].path : '', error: (at('other').result.content as { error: string }).error }]);
});
it('the right answers of the quiz are spread over the positions', () => { const at = [0, 1, 2, 3].map(i => LLM13.quiz.filter(q => q.answer === i).length); expect(at).toEqual([2, 2, 2, 2]); });
it('is complete by the rules a published lesson is held to', () => {
  const meta = metaOf('LLM13', 'large-language-models', llmFromBlueprint('LLM13', 's', 50));
  expect(validateContent(meta, LLM13, curriculum.visualizations)).toEqual([]); expect(publishProblems(meta, LLM13)).toEqual([]);
});
