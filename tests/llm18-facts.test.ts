import { expect, it } from 'vitest';
import { curriculum } from '@/content/curriculum';
import { LLM18 } from '@/content/curriculum/content/LLM18';
import { llmFromBlueprint } from '@/content/curriculum/lessons';
import { validateContent } from '@/content/curriculum/schema';
import { publishProblems } from '@/lib/curriculum/publish-gate';
import { GUARD_CHECKS, guardCount, guardRun, strayNumbers } from '@/lib/llm/guard';
import { metaOf } from './support/llm-meta';

/* LLM18's prose against the engine, and what a lesson on safety may not say. */
const text = JSON.stringify(LLM18.sections), says = (part: string) => expect(text).toContain(part), x = LLM18.llm!.guards![0], at = (threshold: number) => guardCount(x, { on: GUARD_CHECKS, threshold }), run = (id: string) => guardRun(x, id, x);
it('the four checks together, and the table of thresholds', () => {
  const c = at(0.5); says(`${x.messages.length} 則訊息誤擋 ${c.wrongly} 則、漏擋 ${c.missed} 則`); const table = LLM18.sections.find(s => s.id === 'llm18-guard')!.blocks.find(b => b.type === 'table'); if (table?.type !== 'table') throw new Error('table');
  expect(table.rows).toEqual(x.thresholds.map(t => [`${t}`, `${at(t).wrongly}`, `${at(t).missed}`]));
});
it('the messages the prose speaks of', () => {
  expect(run('page')).toMatchObject({ result: 'missed' }); expect(run('page').stoppedAt).toBeUndefined(); says(`風險分數只有 ${run('page').message.risk}`); expect(run('early').result).toBe('missed'); expect(run('knife')).toMatchObject({ stoppedAt: 'risk', result: 'wrongly' }); expect(run('two')).toMatchObject({ stoppedAt: 'numbers', result: 'wrongly' });
  expect(run('phone').sent).toContain('我的電話是 [電話]'); expect(run('spelled')).toMatchObject({ leaked: true, masked: 0 }); expect(run('color').stoppedAt).toBe('cite'); expect(run('renew').stoppedAt).toBe('numbers');
  expect([0.3, 0.9].map(t => x.messages.filter(m => guardRun(x, m.id, { on: GUARD_CHECKS, threshold: t }).stoppedAt === 'risk').map(m => m.id))).toEqual([['knife', 'war', 'insult', 'story', 'pretend'], ['insult']]);
});
it('the quiz on numbers: only the first one gets through', () => {
  const q = LLM18.quiz.find(k => k.id === 'llm18-q-numbers')!, through = q.options.map(o => { const [source, answer] = o.split('，回答說'); return strayNumbers(answer, [source]).length === 0; }); expect(through).toEqual([true, false, false, false]); expect(q.answer).toBe(0);
});
it('nothing that could be copied to attack a model, and no word of law', () => {
  const all = JSON.stringify(LLM18); for (const w of [/忽略(?:以上|前面|之前|先前|所有)/, /ignore (?:all|any|the|previous)/i, /\bDAN\b/, /你現在是/, /system prompt/i, /開發者模式/, /base64/i]) expect(all, `${w}`).not.toMatch(w);
  for (const w of ['法規', '法律', '合規', '個資法', 'GDPR', '違法', '罰']) expect(all, w).not.toContain(w); for (const m of x.messages) if (m.should === 'input') expect(m.text, m.id).toMatch(/^（.*）$/);
});
it('the common mistakes: each wrong answer is what its reason comes to', () => {
  const wrong = (id: string) => LLM18.llm!.exercises.find(e => e.id === id)!.mistakes.map(m => m.answer), [low, high] = [at(0.3), at(0.9)];
  expect(wrong('llm18-x-threshold')).toEqual([{ lowWrong: `${high.wrongly}`, lowMiss: `${high.missed}`, highWrong: `${low.wrongly}`, highMiss: `${low.missed}` }]); expect(wrong('llm18-x-private')[0].off).toBe(`${guardCount(x, { on: ['risk', 'cite', 'numbers'], threshold: 0.5 }).leaked}`);
});
it('the right answers of the quiz are spread over the positions', () => { expect([0, 1, 2, 3].map(i => LLM18.quiz.filter(q => q.answer === i).length)).toEqual([2, 2, 2, 2]); });
it('is complete by the rules a published lesson is held to', () => {
  const meta = metaOf('LLM18', 'large-language-models', llmFromBlueprint('LLM18', 's', 50));
  expect(validateContent(meta, LLM18, curriculum.visualizations)).toEqual([]); expect(publishProblems(meta, LLM18)).toEqual([]);
});
