import { expect, it } from 'vitest';
import { curriculum } from '@/content/curriculum';
import { LLM14 } from '@/content/curriculum/content/LLM14';
import { llmFromBlueprint } from '@/content/curriculum/lessons';
import { validateContent } from '@/content/curriculum/schema';
import { publishProblems } from '@/lib/curriculum/publish-gate';
import { OUTCOMES, ragRun, ranked, vectorOf } from '@/lib/llm/retrieval';
import { metaOf } from './support/llm-meta';

/* LLM14's prose against the engine: the ranking, the sources and the kinds of failure the lesson speaks of. */
const text = JSON.stringify(LLM14.sections), says = (part: string) => expect(text).toContain(part);
const x = LLM14.llm!.passages![0], run = (id: string, k: number) => ragRun(x, id, k), all = (id: string) => ranked(x.list, x.passages, x.questions.find(q => q.id === id)!.text);
it('the lost card: the loan notice comes first, the one with the answer second, and only k decides', () => {
  const [first, second] = all('card'); expect([first.passage.id, second.passage.id]).toEqual(['loan', 'card']); says(`所以借期的公告排第 1，分數是 ${first.score.toFixed(3)}；真正寫著答案的公告排第 2，分數是 ${second.score.toFixed(3)}`);
  expect([1, 2, 3].map(k => run('card', k).outcome)).toEqual(['retrieval', 'grounded', 'grounded']);
  // The story at the top is this question, with the same wrong and right answers.
  const q = x.questions.find(q => q.id === 'card')!; expect(LLM14.motivation).toContain(q.text); expect(LLM14.motivation).toContain(q.missing.claims[0].text); expect(x.passages.find(p => p.id === 'card')!.text).toContain('工本費 50 元');
});
it('the two sources that do not hold: one was never looked up, the other does not say so', () => {
  const colour = run('colour', 1).claims[0]; expect(colour).toMatchObject({ mark: '[2]', support: 'not-looked-up' }); says('選「彩色影印」，回答附了 `[2]`，可是只取回 1 段');
  for (const k of x.ks) { const r = run('renew', k); expect(r.claims[0].support).toBe('does-not'); expect(r.outcome).toBe('generation'); } says('公告卻寫「續借一次」，不是兩次');
});
it('every row of the table of failures is a case of the explorer', () => {
  const table = LLM14.sections.find(s => s.id === 'llm14-failures')!.blocks.find(b => b.type === 'table'); if (table?.type !== 'table') throw new Error('table');
  const named = table.rows.map(r => r[2]); expect(named).toEqual([OUTCOMES.grounded.label, OUTCOMES.generation.label, OUTCOMES.retrieval.label, OUTCOMES['made-up'].label, '正確的結果']);
  expect(new Set(x.questions.flatMap(q => x.ks.map(k => run(q.id, k).outcome)))).toEqual(new Set(['grounded', 'generation', 'retrieval', 'made-up', 'declined']));
});
it('the word list cannot see a negation, and finds another word for the same thing', () => {
  expect(vectorOf(x.list, '週日不開放')).toEqual(vectorOf(x.list, '週日開放')); says('「週日開放」和「週日不開放」會得到一樣的向量');
  expect(x.list.words['關門']).toEqual(x.list.words['閉館']); expect(all('sunday')[0].passage.text).toContain('閉館'); expect(all('sunday')[0].passage.text).not.toContain('關門');
});
it('the programs say what the prose says of them', () => {
  const out = (id: string) => LLM14.examples.find(e => e.id === id)!.output!; expect(out('llm14-e-search').split('\n')[0]).toMatch(/^1\.000 A .*閉館/); expect(out('llm14-e-cite')).toContain("工本費 500 元。[2] → ['編號都存在']");
  const [one, three] = out('llm14-e-diagnose').trim().split('\n'); expect(one).toContain("'檢索失敗': 2"); expect(three).not.toContain('檢索失敗'); for (const l of [one, three]) expect(l).toContain("'生成失敗': 1");
});
it('the common mistakes: each wrong answer is what its reason comes to', () => {
  const wrong = (id: string) => LLM14.llm!.exercises.find(e => e.id === id)!.mistakes.map(m => m.answer), titles = run('card', 2).hits.map(h => h.passage.title);
  expect(wrong('llm14-p-rank')).toEqual([{ rank: '1', titles: titles.join('|') }, { rank: `${run('card', 2).evidenceRank}`, titles: [...titles].reverse().join('|') }]);
});
it('the right answers of the quiz are spread over the positions', () => { expect([0, 1, 2, 3].map(i => LLM14.quiz.filter(q => q.answer === i).length)).toEqual([2, 2, 2, 2]); });
it('is complete by the rules a published lesson is held to', () => {
  const meta = metaOf('LLM14', 'large-language-models', llmFromBlueprint('LLM14', 's', 55));
  expect(validateContent(meta, LLM14, curriculum.visualizations)).toEqual([]); expect(publishProblems(meta, LLM14)).toEqual([]);
});
