import { expect, it } from 'vitest';
import { curriculum } from '@/content/curriculum';
import { LLM17 } from '@/content/curriculum/content/LLM17';
import { llmFromBlueprint } from '@/content/curriculum/lessons';
import { validateContent } from '@/content/curriculum/schema';
import { publishProblems } from '@/lib/curriculum/publish-gate';
import { answerRank, HYBRID_WAYS, HYBRID_WORDS, hybridRun, meanReciprocal, type HybridWay } from '@/lib/llm/hybrid';
import { metaOf } from './support/llm-meta';

/* LLM17's prose against the engine: who finds what, the sums of RRF, the table of steps, and the programs. */
const text = JSON.stringify(LLM17.sections), says = (part: string) => expect(text).toContain(part);
const x = LLM17.llm!.hybrids![0], rank = (q: string, way: HybridWay, again = false) => answerRank(x, q, way, again), row = (q: string, id: string) => hybridRun(x, q, false).rows.find(r => r.passage.id === id)!;
it('a code and another word for the same thing: each way finds what the other does not', () => {
  expect([rank('code', 'bm25'), rank('code', 'vector')]).toEqual([1, 2]); says('關鍵字把正確的段落排在第 1 名；向量排在第 2 名'); expect(hybridRun(x, 'code', false).order('vector')[0].passage.id).toBe('e205'); expect('E-502' in x.list.words).toBe(false);
  expect(hybridRun(x, 'dark', false).order('bm25')).toEqual([]); expect(rank('dark', 'vector')).toBe(1); says('關鍵字找不到任何一段，向量卻排在第 1 名');
});
it('the sums of RRF', () => {
  const right = row('code', 'e502'), other = row('code', 'e205'); expect([right.ranks.bm25, right.ranks.vector, other.ranks.bm25, other.ranks.vector]).toEqual([1, 2, 3, 1]); says(`BM25 可以是 ${right.bm25.toFixed(3)}`);
  says(`1 ÷ 61 + 1 ÷ 62 = ${right.rrf.toFixed(4)}`); says(`1 ÷ 63 + 1 ÷ 61 = ${other.rrf.toFixed(4)}`); expect(2 / 63).toBeGreaterThan(1 / 61);
  expect(LLM17.llm!.exercises[0].explanation).toContain(`1 ÷ 62 + 1 ÷ 62 = ${row('film', 'sound').rrf.toFixed(4)}`); expect(LLM17.llm!.exercises[0].explanation).toContain(`得到 ${row('film', 'screen').rrf.toFixed(4)}`);
});
it('two that are wrong in the same way stay wrong together; the reranker mends it, and cannot mend what it does not see', () => {
  for (const way of ['bm25', 'vector', 'rrf'] as const) expect(hybridRun(x, 'film', false).order(way)[0].passage.id, way).toBe('screen'); expect(rank('film', 'rerank')).toBe(1);
  expect(rank('it', 'rrf')).toBe(x.candidates + 1); says(`只交給它前 ${x.candidates} 段`); says(`融合之後排第 ${rank('it', 'rrf')} 名`); for (const way of HYBRID_WAYS) expect(rank('it', way, true), way).toBe(1); expect(hybridRun(x, 'it', false).order('rrf')[0].passage.title).toBe('忘記密碼'); says(x.questions[3].rewritten!.text);
});
it('the table of steps', () => {
  const table = LLM17.sections.find(s => s.id === 'llm17-measure')!.blocks.find(b => b.type === 'table'); if (table?.type !== 'table') throw new Error('table');
  const line = (name: string, way: HybridWay, again = false) => [name, ...x.questions.map(q => { const r = rank(q.id, way, again && !!q.rewritten); return r ? `${r}` : '沒有找到'; }), meanReciprocal(x, way, again).toFixed(3)];
  expect(table.head.slice(1, -1)).toEqual(x.questions.map(q => q.label)); expect(table.rows).toEqual([...HYBRID_WAYS.map(w => line(HYBRID_WORDS[w], w)), line('改寫，再重排序', 'rerank', true)]);
});
it('the programs say what the prose says of them', () => {
  const lines = (id: string) => LLM17.examples.find(e => e.id === id)!.output!.trim().split('\n'); const weight = (w: string) => Number(lines('llm17-e-bm25').find(l => l.startsWith(`${w} `))!.split(' ')[1]);
  expect(weight('沒有')).toBeLessThan(weight('印表機')); expect(weight('印表機')).toBeLessThan(weight('E-502')); expect(lines('llm17-e-bm25')[3]).toMatch(/^後蓋/); expect(lines('llm17-e-rrf')[0]).toMatch(/^B /);
  const [fused, two, three] = lines('llm17-e-pipeline').map(l => Number(l.match(/： ([\d.]+)/)![1])); expect(two).toBeGreaterThan(fused); expect(three).toBe(1); expect(two).toBeLessThan(1);
});
it('the common mistakes: each wrong answer is what its reason comes to', () => {
  const wrong = (id: string) => LLM17.llm!.exercises.find(e => e.id === id)!.mistakes.map(m => m.answer);
  expect(wrong('llm17-p-rrf')).toEqual([{ words: `${rank('film', 'bm25')}`, vectors: `${rank('film', 'vector')}`, score: (1 / 62).toFixed(4) }]); expect(wrong('llm17-p-rewrite')).toEqual([{ fused: '4', again: `${rank('it', 'rrf')}`, rewritten: '1' }]);
});
it('the right answers of the quiz are spread over the positions', () => { expect([0, 1, 2, 3].map(i => LLM17.quiz.filter(q => q.answer === i).length)).toEqual([2, 2, 2, 2]); });
it('is complete by the rules a published lesson is held to', () => {
  const meta = metaOf('LLM17', 'large-language-models', llmFromBlueprint('LLM17', 's', 60));
  expect(validateContent(meta, LLM17, curriculum.visualizations)).toEqual([]); expect(publishProblems(meta, LLM17)).toEqual([]);
});
