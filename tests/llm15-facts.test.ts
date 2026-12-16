import { expect, it } from 'vitest';
import { curriculum } from '@/content/curriculum';
import { LLM15 } from '@/content/curriculum/content/LLM15';
import { llmFromBlueprint } from '@/content/curriculum/lessons';
import { validateContent } from '@/content/curriculum/schema';
import { publishProblems } from '@/lib/curriculum/publish-gate';
import { nearest } from '@/lib/llm/embedding';
import { meanRecall, nearestRun } from '@/lib/llm/graph-search';
import { metaOf } from './support/llm-meta';

/* LLM15's prose against the engine: the walk, the table of widths, the books, and the programs' own walk of the same graph. */
const text = JSON.stringify(LLM15.sections), says = (part: string) => expect(text).toContain(part);
const x = LLM15.llm!.graphs![0], space = LLM15.llm!.embeddings![0].space, output = (id: string) => LLM15.examples.find(e => e.id === id)!.output!;
it('query 1: what a walk that keeps three misses, and one that keeps six does not', () => {
  const r = nearestRun(x, 'q1', 3), found = r.found.map(f => f.id), exact = r.exact.map(e => e.id), missed = exact.filter(e => !found.includes(e)), instead = found.filter(f => !exact.includes(f));
  expect(missed).toHaveLength(1); says(`記住 3 個，走 ${r.steps.length} 步就停了，只算了 ${r.count} 次，卻漏掉 ${missed[0]}，拿到比較遠的 ${instead[0]}`);
  const wide = nearestRun(x, 'q1', 6); expect(wide.recall).toBe(1); says('改成記住 6 個，多走幾步，3 個就都找到了'); expect(LLM15.llm!.exercises.find(e => e.id === 'llm15-p-walk')!.explanation).toContain(`多算 ${wide.count - r.count} 次`);
});
it('the table of widths, and the program that walks the same graph', () => {
  const table = LLM15.sections.find(s => s.id === 'llm15-recall')!.blocks.find(b => b.type === 'table'); if (table?.type !== 'table') throw new Error('table');
  const rows = x.widths.map(w => { const m = meanRecall(x, w); return [`${w}`, `${Math.round(m.recall * 100)}%`, m.count.toFixed(1)]; }); expect(table.rows).toEqual([...rows, ['全部都算', '100%', x.points.length.toFixed(1)]]);
  for (const w of x.widths) { const m = meanRecall(x, w); expect(output('llm15-e-graph')).toContain(`記住 ${String(w).padStart(2)} 個：recall@3 = ${m.recall.toFixed(3)}，平均算 ${m.count} 次`); }
  const source = LLM15.examples.find(e => e.id === 'llm15-e-graph')!.code.Python!, pairs = (from: string) => [...source.slice(source.indexOf(`${from} = [`), source.indexOf(']', source.indexOf(`${from} = [`))).matchAll(/\((\d+), (\d+)\)/g)].map(m => [+m[1], +m[2]]);
  expect(pairs('POINTS')).toEqual(x.points.map(p => [p.x, p.y])); expect(pairs('QUERIES')).toEqual(x.queries.map(q => [q.x, q.y]));
});
it('the sizes it speaks of', () => { says(`就要 ${(1e6 * 768 * 4 / 1e9).toFixed(2)} GB`); });
it('the books: the sea story comes before the octopus, whose sea is larger', () => {
  const [first, second] = nearest(space, 'q-sea', 2), at = (id: string) => space.items.find(i => i.id === id)!.vector; expect([first.id, second.id]).toEqual(['ship', 'octopus']); expect(at('octopus')[2]).toBeGreaterThan(at('ship')[2]); expect(at('octopus')[3]).toBeLessThan(at('ship')[3]);
  expect(nearest(space, 'q-plant', 1)[0].id).toBe('moon');
});
it('filtering after the search leaves one of the two', () => { const [before, after] = output('llm15-e-filter').trim().split('\n').map(l => l.match(/'[^']+'/g)!.length); expect([before, after]).toEqual([2, 1]); });
it('the quiz: three of four, in another order', () => { const a = [...'abcd'], b = [...'baed']; expect(b.filter(v => a.includes(v)).length / 4).toBe(0.75); expect(LLM15.quiz.find(q => q.id === 'llm15-q-recall')!.options[2]).toBe('75%'); });
it('the common mistakes: each wrong answer is what its reason comes to', () => {
  const wrong = (id: string) => LLM15.llm!.exercises.find(e => e.id === id)!.mistakes.map(m => m.answer), r = nearestRun(x, 'q1', 3), ids = (all: { id: string }[]) => all.map(a => a.id).join(' '), count6 = `${nearestRun(x, 'q1', 6).count}`;
  expect(wrong('llm15-p-walk')).toEqual([{ found3: ids(r.exact), recall3: r.recall.toFixed(2), count6 }, { found3: ids(r.found), recall3: '1', count6 }]);
  expect(wrong('llm15-p-top')).toEqual([{ value: nearest(space, 'q-sea', 2).map(n => n.label).reverse().join('|') }]);
});
it('the right answers of the quiz are spread over the positions', () => { expect([0, 1, 2, 3].map(i => LLM15.quiz.filter(q => q.answer === i).length)).toEqual([2, 2, 2, 2]); });
it('is complete by the rules a published lesson is held to', () => {
  const meta = metaOf('LLM15', 'large-language-models', llmFromBlueprint('LLM15', 's', 60));
  expect(validateContent(meta, LLM15, curriculum.visualizations)).toEqual([]); expect(publishProblems(meta, LLM15)).toEqual([]);
});
