import { expect, it } from 'vitest';
import { curriculum } from '@/content/curriculum';
import { LLM25 } from '@/content/curriculum/content/LLM25';
import { llmFromBlueprint } from '@/content/curriculum/lessons';
import { validateContent } from '@/content/curriculum/schema';
import { publishProblems } from '@/lib/curriculum/publish-gate';
import { regression, report, type RegressionExplorer } from '@/lib/llm/golden';
import { runCase } from '@/lib/llm/tool';
import { metaOf } from './support/llm-meta';

/* LLM25's prose, its explorers and what its last program prints are three accounts of the same ten questions: each is held to the others. */
const golden = LLM25.llm!.goldens![0] as RegressionExplorer, tool = LLM25.llm!.tools![0], section = (id: string) => JSON.stringify(LLM25.sections.find(s => s.id === id)), program = (id: string) => LLM25.examples.find(e => e.id === id)!, code = (id: string) => program(id).code.Python!, printed = program('llm25-e-eval').output;
const ids = ['a', 'b', 'c'], right = ids.map(id => report(golden, id).right), pct = (v: number) => `${Math.round(v * 100)}%`;
const monthly = [...printed.matchAll(/一個月 3,000 題：([\d.]+) 點/g)].map(m => Number(m[1]));
const rows = (id: string, head: string) => { const t = LLM25.sections.find(s => s.id === id)!.blocks.find(b => b.type === 'table' && b.head.includes(head)); if (t?.type !== 'table') throw new Error(head); return t.rows; };

it('the program and the explorer come to the same: how many are right, and what each change mends and breaks', () => {
  expect([...printed.matchAll(/答對 (\d+)／10/g)].map(m => Number(m[1]))).toEqual(right); expect(right).toEqual([7, 8, 9]);
  const said = [...printed.matchAll(/修好 \[(.*?)\]　弄壞 \[(.*?)\]　必過的壞了 \[(.*?)\]　→ (\S+)/g)].map(m => [m[1], m[2], m[3], m[4]]);
  expect(said).toEqual(['b', 'c'].map(id => { const r = regression(golden, 'a', id), of = (move: string) => r.moves.filter(m => m.move === move).map(m => m.case.id).join(', '); return [of('fixed'), of('broken'), r.blocked.map(c => c.id).join(', '), r.release ? '可以發布' : '不能發布']; }));
  expect(printed).toContain(`丙還是錯的： ['${report(golden, 'c').rows.filter(r => !r.right).map(r => r.case.question).join("', '")}']`);
});
it('the document, the questions, the words an answer needs and the recorded answers are the same in the program and on the page', () => {
  const source = code('llm25-e-eval');
  for (const p of golden.passages) { const [title, ...rest] = p.text.split('：'); expect(source).toMatch(new RegExp(`# ${title}( \\| [\\d-]+)?\\n${rest.join('：')}`)); }
  for (const c of golden.cases) expect(source).toContain(`('${c.question}', [${c.rules.map(r => `'${r.kind === 'contains' ? r.text : ''}'`).join(', ')}], ${c.must ? 'True' : 'False'})`);
  const title = (id: string) => golden.passages.find(p => p.id === id)!.text.split('：')[0];
  for (const v of golden.versions) for (const c of golden.cases) { const run = v.runs[c.id], text = run.answer.map(s => s.text).join(''); expect(source, `${v.id} ${c.id}`).toContain(run.passages.length ? `(${c.id}, '${run.passages.map(title).join(' ')}'): '${text}'` : `NOT_FOUND = '${text}'`); }
  expect(source.startsWith(code('llm25-e-find').split('\nPARTS =')[0])).toBe(true); expect(golden.passages).toHaveLength(9); expect(section('llm25-find')).toContain('一共 9 塊');
});
it('a longer number does not pass for the right one (the reviewer: 110 本, 160 元, 12 元)', () => {
  const said = (id: string, from: string, to: string) => { const text = golden.versions[2].runs[id].answer.map(s => s.text).join(''), passes = (s: string) => golden.cases.find(c => c.id === id)!.rules.every(r => r.kind === 'contains' && s.includes(r.text)); expect(text).toContain(from); return [passes(text), passes(text.replace(from, to))]; };
  expect([said('1', '10 本', '110 本'), said('3', '60 元', '160 元'), said('5', '2 元', '12 元'), said('6', '10 本', '110 本')]).toEqual(Array(4).fill([true, false]));
});
it('the story of the fourth stage: what is missed, and an answer that follows a notice that is out of date', () => {
  const [a, b, c] = ids.map(id => report(golden, id)), said = section('llm25-eval'); expect([a.faults, b.faults, c.faults]).toEqual([{ missed: 3, ignored: 0, source: 0 }, { missed: 1, ignored: 0, source: 1 }, { missed: 1, ignored: 0, source: 0 }]);
  expect(a.rows.filter(r => !r.right).map(r => r.case.kind)).toEqual(['問兩件事', '問兩件事', '問一件事']); expect(said).toContain(`只取回 1 段，答對 ${a.right} 題，沒有達到規格的 8 題`); expect(said).toContain(`乙版答對 ${b.right} 題，分數過了，卻弄壞了必過的第 ${regression(golden, 'a', 'b').blocked[0].id} 題`);
  expect(b.rows[3]).toMatchObject({ recall: 1, faithful: 1, right: false, fault: 'source' }); expect(said).toContain(`丙版答對 ${c.right} 題，沒有弄壞任何一題`); expect(said).toContain('第 10 題還是錯的'); expect(c.rows.find(r => !r.right)!.case.id).toBe('10');
});
it('the specification: three questions that must stay right, and they are the ones named', () => {
  const must = golden.cases.filter(c => c.must); expect(must.map(c => c.id)).toEqual(['3', '4', '7']); expect(section('llm25-spec')).toContain('必過的 3 題是：逾期 15 天罰多少、週日開放到幾點、小林借了哪些書'); expect(section('llm25-spec')).toContain('十題黃金題目答對 8 題以上，必過的 3 題全對');
});
it('the costs handed over are those the program prints', () => {
  const table = rows('llm25-deliver', '必過的題目'); expect(table.map(r => [r[1], r[2], r[3], r[4]])).toEqual(ids.map((id, i) => [`${right[i]}／10`, id === 'b' ? '錯 1 題' : '全對', `${monthly[i].toFixed(1)} 點`, `${(monthly[i] / (3000 * right[i] / 10)).toFixed(3)} 點`]));
  const more = pct(monthly[2] / monthly[0] - 1); expect(section('llm25-deliver')).toContain(`一個月比甲版貴 ${more}`); expect(LLM25.visualization?.kind === 'challenge-stages' && LLM25.visualization.stages[4].detail).toContain(`一個月 ${monthly[2]} 點，比甲版貴 ${more}`);
  expect(LLM25.quiz.find(q => q.id === 'llm25-q-cost')!.prompt).toContain(`貴 ${more}`); expect([(monthly[2] / monthly[0] / 9).toFixed(3), (1 / 7).toFixed(3)]).toEqual(['0.143', '0.143']);
});
it('the renewal: only the look-ups with the one parameter are run', () => {
  expect(tool.cases.map(c => [c.id, runCase(tool, c.id).ran, runCase(tool, c.id).refused?.why])).toEqual([['free', true, undefined], ['reserved', true, undefined], ['none', true, undefined], ['other', false, 'schema'], ['act', false, 'unknown-tool']]);
  for (const [id, row] of Object.entries(tool.rows)) expect(code('llm25-e-renew')).toContain(`'${id}': {'reader': 'u7', 'title': '${row.title}', 'renewed': ${row.renewed ? 'True' : 'False'}, 'reserved': ${row.reserved ? 'True' : 'False'}}`);
  expect(program('llm25-e-renew').output).toContain('續借了嗎？ False\n  u9 來確認： 沒有等待確認的動作\n  確認： 續借完成：《海底兩萬里》\n  再按一次： 沒有等待確認的動作');
});
it('the common mistakes: each wrong answer is what its reason comes to', () => {
  const wrong = (id: string) => LLM25.llm!.exercises.find(e => e.id === id)!.mistakes.map(m => m.answer), b = regression(golden, 'a', 'b'); expect(wrong('llm25-m-change')[0]).toMatchObject({ fixed: `${b.now.right - b.before.right}` }); expect(wrong('llm25-m-final')).toEqual([{ right: `${b.now.right}`, broken: `${b.moves.filter(m => m.move === 'broken').length}`, missed: `${b.now.faults.missed}` }]);
});
it('the five stages are the first five sections, and each names lessons of the island', () => {
  const v = LLM25.visualization; if (v?.kind !== 'challenge-stages') throw new Error('no stages'); expect(v.stages).toHaveLength(5); v.stages.forEach((s, i) => expect(LLM25.sections[i].title.startsWith(`關卡${'一二三四五'[i]}：`), s.title).toBe(true)); expect(v.stages.flatMap(s => s.concepts).every(c => /^LLM(0\d|1\d|2[0-4])$/.test(c))).toBe(true);
});
it('the right answers of the quiz are spread over the positions', () => { expect([0, 1, 2, 3].map(i => LLM25.quiz.filter(q => q.answer === i).length)).toEqual([2, 2, 2, 2]); });
it('is complete by the rules a published lesson is held to', () => {
  const meta = metaOf('LLM25', 'large-language-models', llmFromBlueprint('LLM25', 's', 90)); expect(meta.capabilities).toEqual(['python-code', 'llm-explorer', 'visualization']);
  expect(validateContent(meta, LLM25, curriculum.visualizations)).toEqual([]); expect(publishProblems(meta, LLM25)).toEqual([]);
});
