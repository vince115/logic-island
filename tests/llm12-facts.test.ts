import { expect, it } from 'vitest';
import { curriculum } from '@/content/curriculum';
import { LLM12 } from '@/content/curriculum/content/LLM12';
import { llmFromBlueprint } from '@/content/curriculum/lessons';
import { validateContent } from '@/content/curriculum/schema';
import { publishProblems } from '@/lib/curriculum/publish-gate';
import { checkSchema } from '@/lib/llm/schema-check';
import { candidates, judge, WAYS, type ConstrainExplorer, type SchemaExplorer } from '@/lib/llm/structured';
import { metaOf } from './support/llm-meta';

/* LLM12's prose against the engine: what it says of the five outputs, the two switches and the chances is worked out here. */
const text = JSON.stringify(LLM12.sections), says = (part: string) => expect(text).toContain(part), percent = (p: number) => `${Math.round(p * 100)}%`;
const x = LLM12.llm!.structured![0] as SchemaExplorer, f = LLM12.llm!.structured![1] as ConstrainExplorer;
const rows = (head: string) => { const t = LLM12.sections.flatMap(s => s.blocks).find(b => b.type === 'table' && b.head.includes(head)); if (t?.type !== 'table') throw new Error(head); return t.rows; };
it('the five outputs stop where the lesson says', () => {
  expect(x.outputs.map(o => { const v = judge(x, o.id); return [v.json, v.fits, v.right]; })).toEqual([[false, false, false], [true, false, false], [true, true, false], [false, false, false], [true, true, true]]); says('下面五份輸出');
  const loose = x.outputs.find(o => o.id === 'loose')!; expect(WAYS[loose.way]).toBe('JSON 模式'); const n = (required: boolean, closed: boolean) => judge(x, 'loose', { required, closed }).faults.length; says(`選「第 2 份」，再改成「都不必填」和「可以」，問題就從 ${n(true, true)} 個變成 ${n(false, false)} 個`);
  // The first output is right once the sentence before it is gone, as its note says.
  expect(checkSchema(x.schema, JSON.parse(x.outputs[0].text.slice(x.outputs[0].text.indexOf('{'))))).toEqual([]);
});
it('the table of keywords is the explorer\'s schema', () => {
  const p = x.schema.properties!, cell = (k: string) => rows('關鍵字').find(r => r[0].includes(k))![2]; expect(cell('`type`')).toBe(`\`year\` 是 \`${p.year.type}\``); expect(cell('`enum`')).toBe(`\`urgency\` 只能是${p.urgency.enum!.map(e => `「${e}」`).join('')}`); expect(cell('minimum')).toBe(`\`copies\` 是 ${p.copies.minimum} 到 ${p.copies.maximum}`);
  expect(x.schema.required).toEqual(Object.keys(p)); expect(x.schema.required).toHaveLength(5); expect(cell('`required`')).toBe('五個欄位都要有'); expect(cell('`description`')).toBe(`「${p.copies.description}」`);
  // No keyword of the table is one the checker does not know.
  expect(rows('關鍵字').flatMap(r => [...r[0].matchAll(/`(\w+)`/g)].map(m => m[1])).sort()).toEqual(['additionalProperties', 'description', 'enum', 'maximum', 'minimum', 'properties', 'required', 'type']);
});
it('the second step of the format', () => {
  const list = candidates(f, 'value'), top = list.reduce((a, b) => b.p > a.p ? b : a), quick = list.find(c => c.token === '急')!; expect([top.token, top.allowed]).toEqual(['很急', false]);
  says(`模型原本最想寫「很急」，機率是 ${percent(top.p)}`); says(`「急」就從 ${percent(quick.p)} 變成 ${percent(quick.after)}`);
});
it('the common mistakes: each wrong answer is what its reason comes to', () => {
  const wrong = (id: string) => LLM12.llm!.exercises.find(e => e.id === id)!.mistakes.map(m => m.answer), all = judge(x, 'loose').faults, extra = all.find(v => v.keyword === 'additionalProperties')!, kept = judge(x, 'loose', { required: false, closed: false }).faults.length, list = candidates(f, 'value'), quick = list.find(c => c.token === '急')!, open = list.filter(c => c.allowed).map(c => c.token).join(' | ');
  expect(wrong('llm12-p-faults')).toEqual([{ all: `${all.length - 1}`, missing: 'copies', open: `${kept}` }, { all: `${all.length}`, missing: extra.path, open: `${kept}` }, { all: `${all.length}`, missing: 'copies', open: '0' }]);
  expect(wrong('llm12-p-limits')).toEqual([{ wrong: 'copies', left: open, share: `${quick.p}` }, { wrong: 'copies', left: list.map(c => c.token).join(' | '), share: quick.after.toFixed(1) }]);
});
it('the right answers of the quiz are spread over the positions', () => { const at = [0, 1, 2, 3].map(i => LLM12.quiz.filter(q => q.answer === i).length); expect(at).toEqual([2, 2, 2, 2]); });
it('is complete by the rules a published lesson is held to', () => {
  const meta = metaOf('LLM12', 'large-language-models', llmFromBlueprint('LLM12', 's', 55));
  expect(validateContent(meta, LLM12, curriculum.visualizations)).toEqual([]); expect(publishProblems(meta, LLM12)).toEqual([]);
});
