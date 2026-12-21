import { expect, it } from 'vitest';
import { AG02 } from '@/content/curriculum/content/AG02';
import { curriculum } from '@/content/curriculum';
import { validateContent, type LessonMeta } from '@/content/curriculum/schema';
import { publishProblems } from '@/lib/curriculum/publish-gate';
import { chainOf, majority, type ChainExplorer, type VoteExplorer } from '@/lib/agent/repeats';
import { planned } from './support/agent-fixture';

/* AG02's prose against the engine: every chance and every wrong step it names is worked out here. Not registered yet (AG01 comes before it). */
const text = JSON.stringify(AG02.sections), says = (part: string) => expect(text).toContain(part), [chain, second, vote] = AG02.agents!.repeats! as [ChainExplorer, ChainExplorer, VoteExplorer], pc = (v: number) => `${(v * 100).toFixed(1)}%`;
it('is a whole lesson of the capability, ready for the publish gate', () => {
  const meta: LessonMeta = planned('AG02', 'prompt-lab'); expect(validateContent(meta, AG02, curriculum.visualizations)).toEqual([]); expect(publishProblems(meta, AG02)).toEqual([]);
});
it('the five answers: one is right, and the others are wrong in four ways', () => {
  const of = (tool: boolean) => chain.chains.map(c => chainOf(chain, c.id, tool)), alone = of(false), tool = of(true);
  expect(alone.map(c => [c.answer, c.right])).toEqual([[144, true], [136, false], [120, false], [180, false], [252, false]]); expect(alone.map(c => c.first && c.steps[c.first - 1].verdict)).toEqual([undefined, 'sum', 'made-up', undefined, 'misread']);
  expect(alone[3].unused.map(f => f.id)).toEqual(['member']); expect(tool.map(c => c.answer)).toEqual([144, 144, 120, 180, 252]);
  const table = AG02.sections.find(s => s.id === 'ag02-check')!.blocks.find(b => b.type === 'table')!; if (table.type !== 'table') throw new Error('a table');
  expect(table.rows.map(r => r[0])).toEqual(chain.chains.slice(1).map((c, i) => `${c.label}：${alone[i + 1].answer} 元`)); for (const [i, c] of chain.chains.entries()) expect(c.sure).toContain(`${alone[i].answer} 元`); expect(chain.chains.every(c => c.sure.includes('確定'))).toBe(true);
});
it('the second question: a calculator mends the last answer only', () => {
  const of = (tool: boolean) => second.chains.map(c => chainOf(second, c.id, tool)); expect(of(false).map(c => [c.answer, c.right])).toEqual([[50, true], [10, false], [80, false], [60, false]]); expect(of(true).map(c => c.answer)).toEqual([50, 10, 80, 50]);
  expect(of(false).map(c => c.unused.map(f => f.id))).toEqual([[], ['books'], ['paid'], []]); says('只有丁變成 50 元。乙忘了乘以兩本書，丙忘了減掉已經付的錢'); for (const [i, c] of second.chains.entries()) expect(c.sure).toContain(`${of(false)[i].answer} 元`);
});
it('the votes', () => {
  const at = (p: number, n: number, alike = 0) => majority(p, n, alike), points = (a: number, b: number) => (Number((a * 100).toFixed(1)) - Number((b * 100).toFixed(1))).toFixed(1);
  says(`問 1 次是 80%，問 5 次取多數是 ${pc(at(0.8, 5))}，問 15 次是 ${pc(at(0.8, 15))}`); says(`從 1 次到 5 次多了 ${points(at(0.8, 5), 0.8)} 個百分點，再到 15 次只多 ${points(at(0.8, 15), at(0.8, 5))} 個，費用卻是 15 倍`);
  says(`問 5 次只剩 ${pc(at(0.4, 5))}，問 15 次剩 ${pc(at(0.4, 15))}`); for (const n of vote.counts) expect(at(0.8, n, 1)).toBeCloseTo(0.8, 12);
  const x = AG02.agents!.exercises.find(e => e.id === 'ag02-x-vote')!; expect(x.explanation).toContain(`問 5 次是 ${pc(at(0.8, 5))}，問 7 次是 ${pc(at(0.8, 7))}`); expect(x.explanation).toContain(`只有 ${pc(at(0.8, 5, 0.5))}`);
});
it('the prompt of the last section has an answer to each of the four mistakes', () => { for (const word of ['虛構的規定', '抄錯的數字', '避免算錯', '漏掉的條件']) says(word); });
