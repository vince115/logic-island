import { describe, expect, it } from 'vitest';
import { curriculum } from '@/content/curriculum';
import { GEN16, PICTURES, VLM_PIPELINE } from '@/content/curriculum/content/GEN16';
import { validateContent, type LessonMeta } from '@/content/curriculum/schema';
import planning from '@/content/world/planning-data.json';
import { publishProblems } from '@/lib/curriculum/publish-gate';
import { callsOf, firstSettings, numbersOf, type StagesExplorer } from '@/lib/ml/assemble';
import { lettersAfter, patchesOf, sentAs } from '@/lib/ml/image-tokens';
import { tableAt, textOf } from './support/lesson-facts';

/* GEN16's prose, tables and programs against the engine. Not registered yet: LLM10, which comes before it, is not published. */
const prose = textOf(GEN16), says = (part: string) => expect(prose).toContain(part), n = (v: number) => v.toLocaleString('en-US');
const [parts, pictures] = GEN16.ml!.explorers as [StagesExplorer, typeof PICTURES], size = (s: { width: number; height: number }) => `${n(s.width)} × ${n(s.height)}`, one = (v: number) => String(Math.round(v * 10) / 10);
const tokens = (id: string, shrink = 1) => patchesOf(sentAs(pictures, id, shrink), pictures.rule.patch).tokens, example = (id: string) => GEN16.examples.find(e => e.id === id)!;

describe('GEN16', () => {
  it('is a whole lesson of the capability, ready for the publish gate', () => {
    const b = planning.plannedLessons.find(l => l.lessonId === 'GEN16')!;
    const meta: LessonMeta = { lessonId: 'GEN16', islandId: 'generative-ai', slug: b.slug, title: b.title, summary: 's', learningObjectives: b.learningObjectives, concepts: b.concepts, difficulty: b.difficulty as LessonMeta['difficulty'], estimatedMinutes: 55,
      prerequisites: [], apcsRelevance: ['none'], supportedLanguages: ['Python'], visualizationType: 'none', lessonStatus: 'complete', version: '1.0.0', capabilities: ['python-code', 'ml-explorer'], activity: 'multimodal-pipeline' };
    expect(validateContent(meta, GEN16, curriculum.visualizations)).toEqual([]); expect(publishProblems(meta, GEN16)).toEqual([]);
  });
  it('the four parts: the table, the patches and the 784 times', () => {
    const first = firstSettings(parts.settings); expect(first).toEqual({ width: 896, height: 896, answer: 200 }); expect(parts.stages).toEqual(VLM_PIPELINE.stages);
    expect(tableAt(GEN16, 'gen16-parts', 0)).toEqual(parts.stages.slice(0, 3).map(s => [s.label, n(numbersOf(s.out, first))]));
    const { across, down, tokens: all } = patchesOf({ width: 896, height: 896 }, pictures.rule.patch); says(`切成 ${across} × ${down} ＝ ${n(all)} 塊`); expect(numbersOf(parts.stages[2].out, first)).toBe(all * 4096);
    for (const width of [896, 448, 1344]) expect(numbersOf(parts.versus!.out, { ...first, width }) / numbersOf(parts.stages[2].out, { ...first, width })).toBe(784); says('會是 784 倍');
    expect(callsOf(parts.stages[3], { ...first, width: 1344, answer: 50 })).toBe(50);
  });
  it('the four pictures: sizes, tokens and letters', () => {
    expect(tableAt(GEN16, 'gen16-tokens', 0)).toEqual(pictures.pictures.map(p => [p.label, size(p), size(sentAs(pictures, p.id, 1)), n(tokens(p.id)), `${p.letters} → ${one(lettersAfter(pictures, p.id, 1))} px`]));
    says(`字的高度從 30 px 變成 ${one(lettersAfter(pictures, 'receipt', 1))} px`); says(`token 從 ${tokens('receipt')} 個變成 3 × ${n(tokens('third'))} ＝ ${n(3 * tokens('third'))} 個`);
    expect([sentAs(pictures, 'menu', 0.5), tokens('menu', 0.5)]).toEqual([sentAs(pictures, 'menu', 1), tokens('menu')]); says('先自己縮成 50%，送出的大小和 token 數完全一樣');
    expect(tokens('menu', 0.25)).toBeLessThan(tokens('menu')); says(`最小的字也只剩 ${one(lettersAfter(pictures, 'menu', 0.25))} px`);
    says(`每塊 ${pictures.rule.patch} px，最長邊最多 ${n(pictures.rule.edge)} px，最多 ${n(pictures.rule.most)} 個 token`);
  });
  it('the program of the lesson gives what the explorer gives', () => {
    const lines = example('gen16-e-tokens').output!.split('\n');
    pictures.pictures.forEach((p, i) => { const s = sentAs(pictures, p.id, 1); expect(lines[i]).toContain(`${p.width} × ${p.height} → ${s.width} × ${s.height}，${tokens(p.id)} 個 token`); });
    expect(lines.at(-1)).toContain(String(3 * tokens('third')));
  });
  it('base64 makes the data a third larger, and the checks catch the second and the third receipt', () => {
    const [, raw, coded] = example('gen16-e-request').output!.match(/(\d+) bytes，編碼後 (\d+)/)!.map(Number); expect(coded / raw).toBeCloseTo(4 / 3, 2); says('變大約三分之一');
    expect(example('gen16-e-check').output!.split('\n').map(l => l.includes('可以存'))).toEqual([true, false, false]); expect(example('gen16-e-check').output).toContain('1280'); expect(GEN16.motivation).toContain('「1,280」變成「1,230」');
  });
  it('works out the quiz', () => {
    const answer = (id: string) => { const q = GEN16.quiz.find(q => q.id === id)!; return q.options[q.answer]; };
    expect(answer('gen16-q-count')).toBe(String(patchesOf({ width: 300, height: 280 }, 28).tokens)); expect(GEN16.quiz.find(q => q.id === 'gen16-q-shrink')!.prompt).toContain(`長邊 ${n(sentAs(pictures, 'menu', 1).width)} px`);
  });
});
