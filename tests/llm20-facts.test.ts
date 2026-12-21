import { expect, it } from 'vitest';
import { curriculum } from '@/content/curriculum';
import { LLM20 } from '@/content/curriculum/content/LLM20';
import { llmFromBlueprint } from '@/content/curriculum/lessons';
import { validateContent } from '@/content/curriculum/schema';
import { publishProblems } from '@/lib/curriculum/publish-gate';
import { flips, judgeCount, range95, scoresRun, splitChance, verdict, type JudgeExplorer, type ScoresExplorer } from '@/lib/llm/scores';
import { metaOf } from './support/llm-meta';

/* LLM20's prose against the engine: every score, range and count it says is worked out here, and so is the right answer to each of the twenty questions. */
const text = JSON.stringify(LLM20.sections), says = (part: string) => expect(text).toContain(part), of = (id: string) => LLM20.llm!.grades!.find(g => g.id === id)!;
const scores = of('llm20-a-scores') as ScoresExplorer, judge = of('llm20-a-judge') as JudgeExplorer, guide = of('llm20-a-guide') as JudgeExplorer;
const percent = (p: number) => `${(p * 100).toFixed(1)}%`, range = (k: number, n: number) => range95(k, n).map(percent).join(' 到 '), all = scoresRun(scores, 'all'), fresh = scoresRun(scores, 'unseen');
it('the twenty questions: each right answer, worked out', () => {
  const sum = (n: number) => n * (n + 1) / 2, rabbits = (heads: number, feet: number) => (feet - 2 * heads) / 2, cheaper = (both: number, more: number) => (both - more) / 2;
  const snail = (deep: number, up: number, down: number) => { let at = 0; for (let day = 1; ; day++) { at += up; if (at >= deep) return day; at -= down; } }, saw = (parts: number, each: number) => (parts - 1) * each;
  const end = 14 * 60 + 40 + 95, week = '日一二三四五六';
  expect(scores.cases.map(c => c.expected)).toEqual([rabbits(35, 94), sum(100), cheaper(110, 100), snail(10, 3, 2), 100 / (100 / 5), saw(5, 3), rabbits(20, 56), sum(60), cheaper(130, 100), snail(12, 4, 2), 30 / (30 / 6), saw(6, 4), 240 / 30, 100 - 3 * 25,
    `${Math.floor(end / 60)}:${end % 60}`, 5 * 18 - 27, 8 * 7 / 2, `星期${week[(2 + 3 + 1) % 7]}`, 800 * 0.75 - 50, 2000 / 400].map(String));
});
it('the model that learned the answers: right on the six puzzles, and the old answer on each of their copies', () => {
  expect(scores.cases.map(c => c.seen)).toEqual(Array.from({ length: 20 }, (_, i) => i < 6)); const a = (i: number) => scores.models[0].answers[`${i}`];
  for (let i = 1; i <= 6; i++) { expect(all.rows[i - 1].right[0]).toBe(true); expect(all.rows[i + 5].right[0]).toBe(false); expect(a(i + 6)).toBe(a(i)); }
  says('前 6 題是流傳很久的經典題'); says('第 7 到第 12 題是同樣的題目，只換了數字');
});
it('the scores, all of them and the new ones', () => {
  says(`20 題裡，模型甲答對 ${all.scores[0].right} 題，模型乙答對 ${all.scores[1].right} 題`); says(`甲的通過率是 70.0%，範圍從 ${range(14, 20)}`); says(`只有甲答對的有 ${all.only[0]} 題，只有乙答對的有 ${all.only[1]} 題，就像丟 ${all.only[0] + all.only[1]} 次硬幣得到 ${all.only[0]} 次正面`);
  says(`只算 ${fresh.rows.length} 題新題，甲答對 ${fresh.scores[0].right} 題，乙答對 ${fresh.scores[1].right} 題`); says(`只有乙答對的是 ${fresh.only[1]} 題，只有甲答對的是 ${fresh.only[0]} 題`); expect(all.chance).toBe(1); says(`如果是 8 比 1，光靠運氣就這麼不平均的機會只有 ${percent(splitChance(8, 1))}`);
  const table = LLM20.sections.find(s => s.id === 'llm20-scores')!.blocks.find(b => b.type === 'table'); if (table?.type !== 'table') throw new Error('table');
  expect(table.rows).toEqual([20, 100, 500, 2000].map(n => [`${n}`, `${n * 7 / 10}`, range(n * 7 / 10, n)]));
});
it('the judge, asked plainly and with a guide', () => {
  const plain = judgeCount(judge, 'both'), better = judgeCount(guide, 'both'), ids = (x: JudgeExplorer) => x.pairs.filter(p => { const v = verdict(p, 'both'); return v !== undefined && v !== p.human; }).map(p => p.id);
  says(`8 組裡有 ${plain.flips} 組，只是把兩個回答對調`); says(`評了 16 次，有 ${plain.first} 次選先放的`); says(`剩下的 ${plain.decided} 組裡，和人工一樣的只有 ${plain.agree} 組：第 1 組和第 6 組`); expect(ids(judge)).toEqual(['1', '6']);
  for (const id of ['1', '6']) { const p = judge.pairs.find(q => q.id === id)!, v = p.judge[0]; expect([...p.answers[v]].length).toBeGreaterThan([...p.answers[1 - v]].length); }
  says(`翻轉的從 ${plain.flips} 組變成 ${better.flips} 組。有結論的 ${better.decided} 組裡，有 ${better.agree} 組和人工一樣，一致率從 ${percent(plain.agree / plain.decided)} 升到 ${percent(better.agree / better.decided)}`); expect(ids(guide)).toEqual(['1']);
  // Only the judge changes between the two.
  expect(guide.pairs.map(p => [p.question, p.answers, p.human])).toEqual(judge.pairs.map(p => [p.question, p.answers, p.human])); expect(judge.pairs.filter(flips).every(p => p.judge[0] === 0 && p.judge[1] === 1)).toBe(true);
});
it('what the exercises explain, and where each wrong answer comes from', () => {
  const x = (id: string) => LLM20.llm!.exercises.find(e => e.id === id)!, wrong = (id: string) => x(id).mistakes.map(m => m.answer);
  expect(wrong('llm20-x-unseen')).toEqual([{ a: `${all.scores[0].right}`, b: `${all.scores[1].right}`, luck: `${all.chance}` }, { a: '8', b: '10', luck: `${fresh.chance * 100}` }]); expect(x('llm20-x-unseen').explanation).toContain(percent(fresh.chance));
  const first = judgeCount(judge, 'first'), swapped = judgeCount(judge, 'swapped'); expect(x('llm20-x-judge').explanation).toContain(`甲先放時是 ${first.agree} 組，乙先放時是 ${swapped.agree} 組`); expect(wrong('llm20-x-judge')).toEqual([{ swapped: `${first.agree}`, flips: '3', both: '3' }, { swapped: '5', flips: '3', both: `${judgeCount(judge, 'both').decided}` }]);
  expect(x('llm20-x-guide').explanation).toContain(`從 ${judgeCount(judge, 'both').first} 次降到 ${judgeCount(guide, 'both').first} 次`); expect(wrong('llm20-x-guide')[1].first).toBe(`${judgeCount(judge, 'both').first}`); expect(verdict(guide.pairs[2], 'both')).toBeUndefined();
});
it('it stays with evaluation before release, and says what it cannot show', () => { says('這一課只做離線評估'); says('題目是真的，模型的回答和評審的選擇是課程寫的'); expect(JSON.stringify(LLM20)).not.toMatch(/OPS15|LLM24/); });
it('the right answers of the quiz are spread over the positions', () => { expect([0, 1, 2, 3].map(i => LLM20.quiz.filter(q => q.answer === i).length)).toEqual([2, 2, 2, 2]); });
it('is complete by the rules a published lesson is held to', () => {
  const meta = metaOf('LLM20', 'large-language-models', llmFromBlueprint('LLM20', 's', 50));
  expect(validateContent(meta, LLM20, curriculum.visualizations)).toEqual([]); expect(publishProblems(meta, LLM20)).toEqual([]);
});
