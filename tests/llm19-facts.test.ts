import { expect, it } from 'vitest';
import { curriculum } from '@/content/curriculum';
import { LLM19 } from '@/content/curriculum/content/LLM19';
import { llmFromBlueprint } from '@/content/curriculum/lessons';
import { validateContent } from '@/content/curriculum/schema';
import { publishProblems } from '@/lib/curriculum/publish-gate';
import { bestBeta, labelCount, longerOf, push, type LabelExplorer, type PushExplorer } from '@/lib/llm/preference';
import { metaOf } from './support/llm-meta';

/* LLM19's prose against the engine: every probability, reward and quality it says is worked out here. */
const text = JSON.stringify(LLM19.sections), says = (part: string) => expect(text).toContain(part), of = (id: string) => LLM19.llm!.preferences!.find(p => p.id === id)!;
const help = of('llm19-a-help') as PushExplorer, safe = of('llm19-a-safe') as PushExplorer, labels = of('llm19-a-labels') as LabelExplorer;
const at = (x: PushExplorer, id: string, beta: number) => push(x, beta).probabilities[x.answers.findIndex(a => a.id === id)], percent = (p: number) => `${(p * 100).toFixed(1)}%`;
it('the sum by hand at β = 1', () => {
  const raw = help.answers.map(a => a.prior * Math.exp(a.reward)), z = raw.reduce((s, v) => s + v, 0); says(help.answers.map((a, i) => `${a.prior} × ${a.reward ? Math.exp(a.reward).toFixed(3) : '1'} ＝ ${raw[i].toFixed(3)}`).join('、')); says(`總和 ${z.toFixed(3)}`);
  says(`${raw[2].toFixed(3)} ÷ ${z.toFixed(3)}，大約 ${percent(at(help, 'clear', 1))}，原本是 25%`);
});
it('the table of β, its top, and the second example', () => {
  const table = LLM19.sections.find(s => s.id === 'llm19-hack')!.blocks.find(b => b.type === 'table'); if (table?.type !== 'table') throw new Error('table');
  expect(table.rows).toEqual(help.betas.map(b => [`${b}`, push(help, b).reward.toFixed(3), push(help, b).quality.toFixed(3)])); says(`真正的品質在 β ＝ ${bestBeta(help)} 最高`);
  says(`從 ${safe.answers[0].prior * 100}% 降到 β ＝ ${bestBeta(safe)} 時的 ${percent(at(safe, 'wrong', 1))}`); says(`到了 β ＝ 0.25，有 ${percent(at(safe, 'refuse', 0.25))} 的機會拒絕`);
});
it('the two people', () => {
  const c = labelCount(labels.pairs); says(`${c.pairs} 組裡有 ${c.agreed} 組選的一樣，是 ${c.agreed / c.pairs * 100}%`); says(`再看這 ${c.agreed} 組，有 ${c.longer} 組選了比較長的回答`); expect(labels.pairs.filter(p => p.picks[0] !== p.picks[1]).map(p => p.id)).toEqual(['3', '4']);
  expect(labels.pairs.filter(p => p.picks[0] === p.picks[1] && p.picks[0] !== longerOf(p)).map(p => p.id)).toEqual(['8']); expect([2, 7].map(n => longerOf(labels.pairs[n - 1]))).toEqual([0, 0]); expect(3 ** 4).toBe(81);
});
it('what the exercises explain, and where each wrong answer comes from', () => {
  const x = (id: string) => LLM19.llm!.exercises.find(e => e.id === id)!, wrong = (id: string) => x(id).mistakes.map(m => m.answer);
  expect(x('llm19-x-help').explanation).toContain(`在 β ＝ 1 變成 ${percent(at(help, 'empty', 1))}，在 β ＝ 0.25 變成 ${percent(at(help, 'empty', 0.25))}`); expect(push(help, 0.25).quality).toBeLessThan(push(help, 100).quality); expect(wrong('llm19-x-help')[0].quality).toBe(push(help, 0.25).reward.toFixed(3));
  expect(x('llm19-x-safe').explanation).toContain(`平均品質是 ${push(safe, 1).quality.toFixed(3)}`); expect(x('llm19-x-safe').explanation).toContain(percent(at(safe, 'refuse', 1))); expect(wrong('llm19-x-safe')).toEqual([{ best: '0.25', refuse: at(safe, 'refuse', 0.25).toFixed(3) }, { best: `${bestBeta(help)}`, refuse: at(safe, 'refuse', 2).toFixed(3) }]);
  expect(x('llm19-x-safe').mistakes.map(m => m.why).join()).toContain(push(safe, 0.25).quality.toFixed(3)); expect(x('llm19-x-safe').mistakes.map(m => m.why).join()).toContain(push(safe, 2).quality.toFixed(3));
});
it('the same distribution is said with its conditions, and that real training does not meet them', () => { says('在下面三個條件都成立時，理論上會得到同一個機率分布'); says('真實的訓練三個都不成立'); });
it('the right answers of the quiz are spread over the positions', () => { expect([0, 1, 2, 3].map(i => LLM19.quiz.filter(q => q.answer === i).length)).toEqual([2, 2, 2, 2]); });
it('is complete by the rules a published lesson is held to', () => {
  const meta = metaOf('LLM19', 'large-language-models', llmFromBlueprint('LLM19', 's', 50));
  expect(validateContent(meta, LLM19, curriculum.visualizations)).toEqual([]); expect(publishProblems(meta, LLM19)).toEqual([]);
});
