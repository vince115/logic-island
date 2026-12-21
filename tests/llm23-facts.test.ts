import { expect, it } from 'vitest';
import { curriculum } from '@/content/curriculum';
import { LLM21 } from '@/content/curriculum/content/LLM21';
import { LLM23 } from '@/content/curriculum/content/LLM23';
import { llmFromBlueprint } from '@/content/curriculum/lessons';
import { validateContent } from '@/content/curriculum/schema';
import { publishProblems } from '@/lib/curriculum/publish-gate';
import { FP16, FLOATS, gridRun, modelGb, packingOf, storedAs, topOf, weightsOf, WHOLE, type FormatExplorer, type GridExplorer } from '@/lib/llm/quantize';
import { scoresRun, type ScoresExplorer } from '@/lib/llm/scores';
import { metaOf } from './support/llm-meta';

/* LLM23's prose against the engine: what a format keeps, the memory, the grid with and without one large weight, and the score before and after. */
const section = (id: string) => JSON.stringify(LLM23.sections.find(s => s.id === id)), tableOf = (id: string) => { const t = LLM23.sections.find(s => s.id === id)!.blocks.find(b => b.type === 'table'); if (t?.type !== 'table') throw new Error(id); return t.rows; };
const [plain, large, grid] = LLM23.llm!.quantizers! as [FormatExplorer, FormatExplorer, GridExplorer], scores = LLM23.llm!.grades![0] as ScoresExplorer, digits = (v: number, n: number) => `${Number(v.toPrecision(n))}`;

it('the formats: bits, parts and the largest numbers of the table', () => {
  expect(tableOf('llm23-numbers')).toEqual([
    ['FP16', '16', `1 個正負號、${FLOATS.fp16.exponent} 個指數、${FLOATS.fp16.fraction} 個小數`, ((2 - 2 ** -10) * 2 ** 15).toLocaleString('en-US')], ['BF16', '16', `1 個正負號、${FLOATS.bf16.exponent} 個指數、${FLOATS.bf16.fraction} 個小數`, `約 ${((2 - 2 ** -7) * 2 ** 127 / 1e38).toFixed(1)} × 10³⁸`],
    ['INT8', '8', `整數 −${topOf(WHOLE.int8)} 到 ${topOf(WHOLE.int8)}`, '看係數'], ['INT4', '4', `整數 −${topOf(WHOLE.int4)} 到 ${topOf(WHOLE.int4)}`, '看係數']]);
});
it('one number in each format, and what a large neighbour does to it', () => {
  const at = (x: FormatExplorer, n: number, f: 'fp16' | 'bf16' | 'int8' | 'int4') => storedAs(x, n, f), fp = at(plain, 0.1, 'fp16'), four = at(plain, 0.1, 'int4');
  expect(section('llm23-numbers')).toContain(`0.1 在 FP16 變成 ${digits(fp.value!, 6)}，差 ${digits(fp.off!, 3)}；在 INT4 變成 ${digits(four.value!, 6)}，差 ${digits(four.off!, 3)}`); expect(at(plain, -0.0325, 'int4').value).toBe(0); expect(0.0325).toBeLessThan(four.factor! / 2);
  expect(section('llm23-large')).toContain(`0.42 在上一組差 ${digits(at(plain, 0.42, 'int8').off!, 3)}，在這一組變成 ${at(large, 0.42, 'int8').value}`); expect(at(large, 70000, 'fp16').value).toBeUndefined(); expect(section('llm23-large')).toContain(`變成 ${at(large, 70000, 'bf16').value!.toLocaleString('en-US')}`);
});
it('the memory, the same sum as in LLM21', () => {
  const gb = (bits?: number) => `${modelGb(7e9, bits ? packingOf(bits, 32) : FP16).toFixed(2)} GB`; expect(tableOf('llm23-memory').map(r => r[2])).toEqual([gb(), gb(8), gb(4)]); expect(gb(4)).toBe('3.94 GB'); expect(JSON.stringify(LLM21.sections)).toContain('3.94'); expect((modelGb(7e9, packingOf(4, 32)) - 3.5).toFixed(2)).toBe('0.44'); expect(section('llm23-grid')).toContain(`${modelGb(7e9, packingOf(4, 8)).toFixed(2)} GB`);
});
it('the grid: the table, and who is hurt by one large weight', () => {
  const run = (g: number, odd: boolean) => gridRun(grid, 4, g, odd), off = (g: number, odd: boolean) => run(g, odd).off.toFixed(5), said = section('llm23-grid'); expect(tableOf('llm23-grid')).toEqual([['沒有特別大的權重', off(64, false), off(8, false)], ['有一個 0.6', off(64, true), off(8, true)]]);
  expect(said).toContain(`誤差變成 ${(run(64, true).off / run(64, false).off).toFixed(1)} 倍：其他 63 個只剩 ${run(64, true).used} 種整數，${run(64, true).zeros} 個變成 0`); expect(Math.max(...weightsOf(grid, false).map(Math.abs))).toBeLessThan(0.05);
  const mine = Math.floor(grid.odd.at / 8); run(8, true).groups.forEach((g, i) => { if (i !== mine) expect(g).toEqual(run(8, false).groups[i]); else expect(g.factor).toBeGreaterThan(run(8, false).groups[i].factor); });
});
it('the questions: each right answer is right by hand, and the two kinds tell more than the total', () => {
  const sums: Record<string, number> = { '17 × 6': 17 * 6, '一本書': 250 * 0.8 - 20, '從 9:40': 11 * 60 + 15 - (9 * 60 + 40), '3 人平分': 84 / 3 - 5, '影印一張': 24 * 1.5, '一箱 12 瓶': 12 * 7 + 3, '罰款每天': Math.min(60, 15 * 5) }; for (const [start, value] of Object.entries(sums)) expect(scores.cases.find(c => c.input.startsWith(start))!.expected).toBe(`${value}`); expect('日一二三四五六'[(3 + 10) % 7]).toBe('六');
  const all = scoresRun(scores, 'all'), sumsOnly = scoresRun(scores, 'unseen'), [a, b] = [all, sumsOnly].map(r => r.scores.map(s => s.right)), said = section('llm23-quality'); expect(said).toContain(`從 ${a[0]} 題變成 ${a[1]} 題`); expect(said).toContain(`一般題從 ${a[0] - b[0]} 題變成 ${a[1] - b[1]} 題，計算題從 ${b[0]} 題變成 ${b[1]} 題`); expect(said).toContain(`也有 ${(sumsOnly.chance * 100).toFixed(1)}%`); expect(sumsOnly.scores[0].of).toBe(8);
});
it('the common mistakes: each wrong answer is what its reason comes to', () => {
  const wrong = (id: string) => LLM23.llm!.exercises.find(e => e.id === id)!.mistakes.map(m => m.answer as Record<string, string>), gb = (bits: number) => `${Number((13e9 * bits / 8 / 1e9).toFixed(2))}`; expect(wrong('llm23-x-memory')).toEqual([{ fp16: gb(16), int8: gb(8), int4: gb(4) }, { fp16: gb(16 * 8), int8: gb(8.5 * 8), int4: gb(4.5 * 8) }]);
  const factor = 0.75 / 7, eight = (n: number) => storedAs(plain, n, 'int8'); expect(wrong('llm23-x-format')).toEqual([{ whole: '3', back: (3 * factor).toFixed(4), small: '0' }, { whole: `${eight(0.42).whole}`, back: eight(0.42).value!.toFixed(4), small: `${eight(-0.0325).whole}` }]);
  const off = (b: number, g: number, odd: boolean) => gridRun(grid, b, g, odd).off.toFixed(5); expect(wrong('llm23-x-grid')).toEqual([{ eight: off(8, 64, false), four: off(4, 8, false), size: '8.25' }, { eight: off(8, 64, true), four: off(4, 8, true), size: '8' }]);
});
it('the right answers of the quiz are spread over the positions', () => { expect([0, 1, 2, 3].map(i => LLM23.quiz.filter(q => q.answer === i).length)).toEqual([2, 2, 2, 2]); });
it('is complete by the rules a published lesson is held to', () => {
  const meta = metaOf('LLM23', 'large-language-models', llmFromBlueprint('LLM23', 's', 55)); expect(meta).toMatchObject({ activity: 'quantization-lab', capabilities: ['llm-explorer'] });
  expect(validateContent(meta, LLM23, curriculum.visualizations)).toEqual([]); expect(publishProblems(meta, LLM23)).toEqual([]);
});
