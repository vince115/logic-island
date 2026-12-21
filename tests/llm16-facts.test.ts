import { expect, it } from 'vitest';
import { curriculum } from '@/content/curriculum';
import { LLM16 } from '@/content/curriculum/content/LLM16';
import { llmFromBlueprint } from '@/content/curriculum/lessons';
import { validateContent } from '@/content/curriculum/schema';
import { publishProblems } from '@/lib/curriculum/publish-gate';
import { chunkRun, type ChunkWay } from '@/lib/llm/chunking';
import { metaOf } from './support/llm-meta';

/* LLM16's prose against the engine: what each way of cutting finds, the table of sizes, the price of an overlap. */
const text = JSON.stringify(LLM16.sections), says = (part: string) => expect(text).toContain(part);
const x = LLM16.llm!.chunkings![0], run = (q: string, way: ChunkWay, size: number, overlap = 0) => chunkRun(x, q, { way, size, overlap });
it('a high score without the answer; the same size cut at the joints has it', () => {
  const r = run('sunday', 'fixed', 20), best = r.all[0].chunk; expect(r.rank).toBeUndefined(); says(`第 1 名的分數高達 ${r.all[0].score.toFixed(3)}，內容卻停在「${best.text.slice(-3)}」，答案在下一段`);
  expect(r.chunks[r.all[0].number].text).toContain('下午五點'); expect(run('sunday', 'recursive', 20)).toMatchObject({ rank: 1, found: true }); expect(run('sunday', 'recursive', 20).all[0].chunk.text).toBe('週日提早閉館，只開放到下午五點。');
});
it('the table of sizes', () => {
  const table = LLM16.sections.find(s => s.id === 'llm16-size')!.blocks.find(b => b.type === 'table'); if (table?.type !== 'table') throw new Error('table');
  expect(table.rows).toEqual(x.sizes.map(size => { const r = run('sunday', 'fixed', size); return [`${size} 字`, `${r.chunks.length}`, r.all[0].score.toFixed(3), r.found ? '有' : '沒有，被切開', `${r.sent}`]; }));
});
it('the overlap: a whole answer, in the second place, for nearly twice the chunks', () => {
  const none = run('card', 'fixed', 20), ten = run('card', 'fixed', 20, 10); expect(none.rank).toBeUndefined(); says(`重疊 10 個字，就有一段是完整的，排在第 ${ten.rank} 名`); says(`同一份公告從 ${none.chunks.length} 段變成 ${ten.chunks.length} 段`);
  for (const r of [none, ten]) expect(r.all[0].chunk.text.endsWith('工')).toBe(true);
});
it('the choice at the end: by headings, 40 characters, both answers and few characters', () => {
  const both = x.questions.map(q => run(q.id, 'heading', 40)); expect(both.every(r => r.found)).toBe(true); says(`放進提示的也只有 ${both[0].sent} 和 ${both[1].sent} 個字`);
  for (const way of x.ways) for (const size of x.sizes) { const other = x.questions.map(q => run(q.id, way, size)); if (other.every(r => r.found)) expect(other.reduce((s, r) => s + r.sent, 0), `${way} ${size}`).toBeGreaterThanOrEqual(both[0].sent + both[1].sent); }
});
it('the sentence that needs its heading', () => { const c = run('card', 'heading', 40).all[0].chunk; expect(c.heading).toBe('借書證'); expect(c.text).not.toContain('借書證'); });
it('the programs say what the prose says of them', () => {
  const out = (id: string) => LLM16.examples.find(e => e.id === id)!.output!; expect(out('llm16-e-html')).not.toMatch(/首頁|版權|color/); expect(out('llm16-e-html').trim().split('\n')).toHaveLength(3);
  expect(out('llm16-e-sync')).toContain('要算向量的段落： 2'); expect(out('llm16-e-recursive').split('遞迴：')[1]).toContain('\n  週日提早閉館，只開放到下午五點。');
  expect(3 + 1).toBe(Number(LLM16.quiz.find(q => q.id === 'llm16-q-hash')!.options[2]));
});
it('the common mistakes: each wrong answer is what its reason comes to', () => {
  const wrong = (id: string) => LLM16.llm!.exercises.find(e => e.id === id)!.mistakes.map(m => m.answer), best = (size: number) => run('sunday', 'fixed', size).all[0].score.toFixed(3), ten = run('card', 'fixed', 20, 10);
  expect(wrong('llm16-p-size')).toEqual([{ best20: best(80), best80: best(20), sent80: `${run('sunday', 'fixed', 80).sent}` }]);
  expect(wrong('llm16-p-overlap')).toEqual([{ none: '1', ten: `${ten.rank}`, count: `${ten.chunks.length}` }, { none: '0', ten: '1', count: `${ten.chunks.length}` }]);
});
it('the right answers of the quiz are spread over the positions', () => { expect([0, 1, 2, 3].map(i => LLM16.quiz.filter(q => q.answer === i).length)).toEqual([2, 2, 2, 2]); });
it('is complete by the rules a published lesson is held to', () => {
  const meta = metaOf('LLM16', 'large-language-models', llmFromBlueprint('LLM16', 's', 55));
  expect(validateContent(meta, LLM16, curriculum.visualizations)).toEqual([]); expect(publishProblems(meta, LLM16)).toEqual([]);
});
