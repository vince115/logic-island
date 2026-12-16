import { expect, it } from 'vitest';
import { curriculum } from '@/content/curriculum';
import { LLM24 } from '@/content/curriculum/content/LLM24';
import { llmFromBlueprint } from '@/content/curriculum/lessons';
import { validateContent } from '@/content/curriculum/schema';
import { publishProblems } from '@/lib/curriculum/publish-gate';
import { meets } from '@/lib/llm/evals';
import { regression, report, watched, type FaultsExplorer, type WatchExplorer } from '@/lib/llm/golden';
import { metaOf } from './support/llm-meta';

/* LLM24's prose against the engine: the three kinds of mistakes, what each version mends and breaks, the averages that hide it, and the rules that catch too little. */
const section = (id: string) => JSON.stringify(LLM24.sections.find(s => s.id === id)), golden = LLM24.llm!.goldens![0] as FaultsExplorer, watch = LLM24.llm!.goldens![2] as WatchExplorer, pct = (v: number) => `${(v * 100).toFixed(0)}%`;
const a = report(golden, 'a'), b = report(golden, 'b'), c = report(golden, 'c'), ids = (l: { case: { id: string } }[]) => l.map(x => x.case.id);

it('the version people use: nine right, and three mistakes of three kinds', () => {
  expect([golden.cases.length, a.right]).toEqual([12, 9]); expect(a.rows.filter(r => r.fault).map(r => [r.case.id, r.fault])).toEqual([['4', 'source'], ['8', 'missed'], ['9', 'ignored']]); expect(section('llm24-faults')).toContain('12 題答對 9 題，答錯的 3 題'); expect(a.rows[3]).toMatchObject({ recall: 1, faithful: 1, right: false });
});
it('the second version: the same total, two mended, two broken, one of them a question that must stay right', () => {
  const r = regression(golden, 'a', 'b'), of = (m: string) => ids(r.moves.filter(x => x.move === m)); expect(b.right).toBe(a.right); expect([of('fixed'), of('broken'), of('wrong')]).toEqual([['8', '9'], ['3', '12'], ['4']]); expect(r.blocked.map(x => x.id)).toEqual(['3']); expect(r.release).toBe(false); expect(b.rows[4]).toMatchObject({ right: true, faithful: 0.5 });
  const said = section('llm24-change'); expect(said).toContain('修好了第 8、9 題，弄壞了第 3、12 題'); expect(said).toContain(`取回率從 ${pct(a.recall)} 升到 ${pct(b.recall)}，忠實度從 ${pct(a.faithful)} 升到 ${pct(b.faithful)}`); expect(Math.min(60, 15 * 5)).toBe(60); expect(15 * 5).toBe(75);
});
it('the third version: one hint more, ten right, and the one still broken is one that was not found', () => { const r = regression(golden, 'a', 'c'); expect(c.right).toBe(10); expect(r.release).toBe(true); expect(ids(r.moves.filter(x => x.move === 'broken'))).toEqual(['12']); expect(c.rows[11]).toMatchObject({ fault: 'missed', recall: 0.5 }); expect(section('llm24-change')).toContain('一共答對 10 題'); });
it('the requests: the mean says one is faster, p95 and the cost of a right answer say something else', () => {
  const [x, y] = ['a', 'c'].map(id => watched(watch, id)), n = (v: number) => `${Number(v.toFixed(2))}`, said = section('llm24-online'); expect(said).toContain(`甲版平均 ${n(x.mean)} 秒，丙版 ${n(y.mean)} 秒`); expect(said).toContain(`甲版的 p95 是 ${x.p95} 秒，丙版只有 ${y.p95} 秒`); expect(watch.logs[0].requests.filter(q => q.seconds >= 8).map(q => q.state)).toEqual(['failed', 'failed']);
  expect(said).toContain(`丙版每個請求 ${n(y.each)} 點，比甲版的 ${n(x.each)} 點貴了 ${pct(y.each / x.each - 1)}`); expect(said).toContain(`甲版只答對 ${x.right} 個，丙版答對 ${y.right} 個，所以每答對一個，甲版要 ${n(x.perRight)} 點，丙版要 ${n(y.perRight)} 點，只貴 ${pct(y.perRight / x.perRight - 1)}`);
});
it('the rules: the traps the text names are traps, and no rule passes an answer marked wrong by hand', () => {
  expect(meets({ name: 'r', kind: 'contains', text: '10 本' }, '最多 110 本')).toBe(true); expect(golden.cases[0].rules.every(r => meets(r, '最多 110 本'))).toBe(false); const q = LLM24.quiz.find(x => x.id === 'llm24-q-rule')!; expect(q.options.map(o => meets({ name: 'r', kind: 'contains', text: '5 元' }, o))).toEqual([false, true, false, false]);
  expect(golden.cases[9].expected).toBe(`${(3 - 1) * 20} 元`); expect(golden.cases[11].expected).toContain(`${3 * 5} 元`); expect(ids(a.rows.filter(r => r.case.must))).toEqual(['3', '11']);
});
it('the common mistakes: each wrong answer is what its reason comes to', () => {
  const wrong = (id: string) => LLM24.llm!.exercises.find(e => e.id === id)!.mistakes.map(m => m.answer as Record<string, string>), over = (xs: (number | undefined)[]) => (xs.reduce<number>((s, x) => s + (x ?? 0), 0) / 12).toFixed(2), moved = (from: string, to: string, m: string) => `${regression(golden, from, to).moves.filter(x => x.move === m).length}`;
  expect(wrong('llm24-x-means')).toEqual([{ old: over(a.rows.map(r => r.recall)), new: over(b.rows.map(r => r.recall)), faithful: over(c.rows.map(r => r.faithful)) }, { old: '91', new: '95', faithful: '95' }]);
  expect(wrong('llm24-x-release')).toEqual([{ fixed: moved('a', 'b', 'fixed'), broken: moved('a', 'b', 'broken'), rules: '5' }, { fixed: moved('b', 'c', 'fixed'), broken: moved('b', 'c', 'broken'), rules: '5' }]); expect(b.rows[11].faithful).toBeLessThan(1);
});
it('the right answers of the quiz are spread over the positions', () => { expect([0, 1, 2, 3].map(i => LLM24.quiz.filter(q => q.answer === i).length)).toEqual([2, 2, 2, 2]); });
it('is complete by the rules a published lesson is held to', () => {
  const meta = metaOf('LLM24', 'large-language-models', llmFromBlueprint('LLM24', 's', 55)); expect(meta).toMatchObject({ activity: 'eval-dashboard', capabilities: ['llm-explorer'] });
  expect(validateContent(meta, LLM24, curriculum.visualizations)).toEqual([]); expect(publishProblems(meta, LLM24)).toEqual([]);
});
