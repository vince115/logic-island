import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { curriculum } from '@/content/curriculum';
import { GEN19, GEN19_REVIEWED, GEN19_SOURCES } from '@/content/curriculum/content/GEN19';
import { validateContent, type LessonMeta } from '@/content/curriculum/schema';
import planning from '@/content/world/planning-data.json';
import { checkCaseAnswer, referenceCaseAnswer } from '@/lib/case/check';
import { resolveScenario } from '@/lib/case/derive';
import { publishProblems } from '@/lib/curriculum/publish-gate';
import type { CaseExercise } from '@/lib/case/types';
import { textOf } from './support/lesson-facts';

/*
 * GEN19's prose, sources, exercises and quiz. The lesson is not registered yet (GEN17 and GEN18 come first, so its number would
 * not follow the last one), so the meta is made here from the blueprint, as a complete lesson, and run through validateContent and
 * the publish gate. The legal content is principle-level and says it still needs a professional's review; this test keeps
 * the date, the sources, that label and the places where the prose and the exercises must agree.
 */
const source = readFileSync(new URL('../src/content/curriculum/content/GEN19.ts', import.meta.url), 'utf8');
const tables = GEN19.sections.flatMap(s => s.blocks.flatMap(b => b.type === 'table' ? [b.head.join('\n'), ...b.rows.map(r => r.join('\n'))] : [])).join('\n');
const allText = JSON.stringify(GEN19), prose = `${textOf(GEN19)}\n${tables}`, says = (part: string) => expect(prose).toContain(part);
const blueprint = planning.plannedLessons.find(l => l.lessonId === 'GEN19')!;
const meta: LessonMeta = { lessonId: 'GEN19' as LessonMeta['lessonId'], islandId: 'generative-ai', slug: blueprint.slug, title: blueprint.title, summary: 's',
  learningObjectives: blueprint.learningObjectives, concepts: blueprint.concepts, difficulty: blueprint.difficulty as LessonMeta['difficulty'], estimatedMinutes: 55,
  prerequisites: ['GEN01', 'AIF19'], recommended: ['GEN14'], apcsRelevance: ['none'], supportedLanguages: [], visualizationType: 'none', lessonStatus: 'complete', version: '1.0.0',
  capabilities: ['case-analysis'], activity: 'case-analysis' };
const cases = GEN19.cases!, scenario = (id: string) => resolveScenario(cases.scenarios.find(s => s.id === id)!), exercise = (id: string) => cases.exercises.find(e => e.id === id)!;
const sectionText = (id: string) => JSON.stringify(GEN19.sections.find(s => s.id === id));

describe('GEN19', () => {
  it('is a whole lesson of the blueprint, ready for the publish gate', () => {
    expect(blueprint.slug).toBe('generative-copyright-and-watermarking'); expect(blueprint.activity).toBe('case-study-board'); expect(blueprint.prerequisites).toEqual(['GEN01', 'AIF19']); expect(blueprint.recommended).toEqual(['GEN14']);
    expect(validateContent(meta, GEN19, curriculum.visualizations)).toEqual([]); expect(publishProblems(meta, GEN19)).toEqual([]);
  });
  it('covers the four objectives and the five concepts, in five or six sections, with no bold and no program', () => {
    expect(GEN19.sections.length).toBeGreaterThanOrEqual(5); expect(GEN19.sections.length).toBeLessThanOrEqual(6);
    expect(GEN19.examples).toEqual([]); expect(GEN19.exercises).toEqual([]);
    const by: Record<string, string[]> = { 訓練資料授權: ['gen19-training'], 深偽: ['gen19-deepfake'], 隱形浮水印: ['gen19-marks'], 'C2PA 內容憑證': ['gen19-marks'], 揭露政策: ['gen19-policy'] };
    expect(Object.keys(by)).toEqual(blueprint.concepts);
    for (const [concept, ids] of Object.entries(by)) for (const id of ids) expect(sectionText(id), concept).toContain(concept === 'C2PA 內容憑證' ? '內容憑證' : concept);
    // objectives: contested training and output rights; deepfake and likeness; the three marks; a disclosure and use policy
    for (const part of ['訓練資料授權', '著作權', '深偽', '肖像', '可見浮水印', '隱形浮水印', 'C2PA', '揭露政策', '使用政策']) says(part);
    expect(allText).not.toContain('**'); expect(allText.match(/`/g)?.length ?? 0).toBe(0);
  });
  it('keeps the sources, their date and the label that a professional still has to review it', () => {
    expect(GEN19_REVIEWED).toBe('2026-12-21');
    expect(source).toContain('2026-12-21'); expect(prose.match(/查閱日期 2026-12-21/g)!.length).toBeGreaterThanOrEqual(5);
    expect(GEN19_SOURCES.length).toBeGreaterThanOrEqual(12);
    for (const s of GEN19_SOURCES) { expect(s.url).toMatch(/^https:\/\//); expect(source.match(new RegExp(s.url.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g'))!.length).toBeGreaterThanOrEqual(2); } // in the header and in the list
    expect(new Set(GEN19_SOURCES.map(s => s.url)).size).toBe(GEN19_SOURCES.length);
    const note = GEN19.sections.flatMap(s => s.blocks).find(b => b.type === 'callout' && b.title.includes('專業人士審閱'));
    expect(note).toBeDefined(); expect(JSON.stringify(note)).toContain('還沒有人審閱過'); expect(JSON.stringify(note)).toContain('不是法律意見');
    expect((note as { title: string }).title).toContain('尚待專業人士審閱，不是法律意見'); expect(GEN19.motivation).toContain('尚待專業人士審閱，不是法律意見');
    says('2025 年 9 月 25 日初步批准，2026 年 7 月 20 日最終批准');
    for (const claimed of ['已通過審閱', '已經審閱', '律師審閱過', '專業人士已審閱']) expect(allText).not.toContain(claimed);
  });
  it('says only what the sources say about Taiwan and about the cases, with their dates', () => {
    for (const part of ['1141017b', '2025 年 10 月 17 日', '第 3 條與第 10 條', '完全由 AI 的演算功能獨立完成', '司法機關', '第 65 條', '第 328 期', '第 28 章之 1', '第 319-4 條', '民國 115 年 12 月 11 日']) says(part);
    for (const part of ['2025 年 6 月 25 日', '2025 年 9 月 25 日', '2026 年 12 月 10 日', '2026-12-11', '2026-12-20', '還在爭議中']) says(part);
    for (const part of ['2.2 版（2025 年 5 月）', '2.5 版', '偽陽性率低於一百萬分之一', '百分之十', 'NeurIPS 2024', '2024 年發表在 Nature']) says(part);
    for (const part of ['沒有出現「深度偽造」這個詞', '沒有逐一查證', '不是法律意見']) says(part);
    // no penalties and no steps for making a deepfake or removing a mark
    for (const banned of ['有期徒刑', '罰金', '新臺幣', '新台幣', '步驟如下', '去除浮水印的方法', '移除浮水印的方法', '如何製作深偽']) expect(allText, banned).not.toContain(banned);
    // the points the marks are about
    for (const part of ['裁掉就沒有了', '偵測是統計判斷', '重新截圖得到的是另一個新檔案', '沒有憑證，不代表是假的', '有憑證，也不代表內容是真的']) says(part);
  });
  it('points only at lessons whose content says it', () => {
    for (const [id, title] of [['GEN01', '學習資料分布，再取樣'], ['GEN14', '語音複製：同意與濫用'], ['AIF19', '問責與治理']] as const) {
      expect(source, id).toContain(id === 'GEN01' ? '學習資料分布，再取樣' : id === 'GEN14' ? 'GEN14' : '「問責與治理」');
      const file = readFileSync(new URL(`../src/content/curriculum/content/${id}.ts`, import.meta.url), 'utf8'); expect(file, id).toContain(title);
    }
    expect(readFileSync(new URL('../src/content/curriculum/content/GEN14.ts', import.meta.url), 'utf8')).toContain('沒有本人同意，標示或不收錢都不能補救');
    says('標示不等於取得授權或同意'); says('也不能代替本人的同意（GEN14）');
  });
  it('the cases: twelve in four kinds, eleven in three, a policy matrix and a check order', () => {
    expect(cases.exercises.map(e => [e.id, e.kind])).toEqual([['gen19-x-risks', 'classify'], ['gen19-x-uses', 'classify'], ['gen19-x-policy', 'matrix'], ['gen19-x-check', 'order']]);
    const count = (e: CaseExercise & { kind: 'classify' }) => Object.values(e.answer).reduce<Record<string, number>>((n, c) => ({ ...n, [c]: (n[c] ?? 0) + 1 }), {});
    const risks = exercise('gen19-x-risks') as CaseExercise & { kind: 'classify' }, uses = exercise('gen19-x-uses') as CaseExercise & { kind: 'classify' };
    expect(count(risks)).toEqual({ input: 3, output: 3, likeness: 3, disclosure: 3 }); expect(count(uses)).toEqual({ ok: 4, ask: 3, no: 4 });
    expect(risks.accept).toEqual({ 'r-testimonial': ['likeness'], 'r-voice': ['input'] });
    // every scenario is shown, once, in a section; the policy scenarios say they are the studio's own
    for (const s of cases.scenarios) expect(GEN19.sections.flatMap(x => x.blocks).filter(b => b.type === 'example' && b.id === s.id)).toHaveLength(1);
    expect(scenario('gen19-uses').description).toContain('不是法律的要求'); expect(scenario('gen19-matrix').description).toContain('不是法律的要求');
    for (const s of ['gen19-risks', 'gen19-uses', 'gen19-matrix', 'gen19-check']) expect(prose + JSON.stringify(scenario(s))).toContain('虛構');
  });
  it('every exercise has a reference that passes, mistakes that fail on their rule, hints and a reason', () => {
    for (const e of cases.exercises) {
      const s = scenario(e.scenario);
      expect(checkCaseAnswer(e, s, referenceCaseAnswer(e, s)).ok, e.id).toBe(true);
      expect(e.hints.length, e.id).toBeGreaterThanOrEqual(2); expect(e.explanation.length, e.id).toBeGreaterThan(120); expect(e.mistakes.length, e.id).toBeGreaterThanOrEqual(3);
      for (const m of e.mistakes) { const r = checkCaseAnswer(e, s, m.answer); expect(r.ok, `${e.id}: ${m.why}`).toBe(false); expect(r.failures.map(f => f.rule), `${e.id}: ${m.why}`).toContain(m.rule); expect(m.why.length).toBeGreaterThan(20); }
    }
  });
  it('the order: the starting order breaks it, and a different valid order is accepted', () => {
    const e = exercise('gen19-x-check') as CaseExercise & { kind: 'order' }, s = scenario(e.scenario);
    expect(checkCaseAnswer(e, s, { order: e.items.join(',') }).ok).toBe(false);
    expect(checkCaseAnswer(e, s, { order: 'c-keep,c-source,c-mark,c-cred,c-judge,c-ask,c-report' }).ok).toBe(true);
    expect(checkCaseAnswer(e, s, { order: 'c-keep,c-cred,c-mark,c-source,c-judge,c-ask,c-report' }).ok).toBe(true);
  });
  it('the matrix: the listed rules never name a cell they require, and the studio rules match the prose', () => {
    const e = exercise('gen19-x-policy') as CaseExercise & { kind: 'matrix' }, s = scenario(e.scenario);
    const label = (xs: { id: string; label: string }[], id: string) => xs.find(x => x.id === id)!.label, words = (t: string) => t.split(/[\s與、，：（）()「」`]+/).filter(w => w.length > 1);
    for (const r of e.rules) {
      const required = r.rule === 'cell' && r.must ? [label(e.columns, r.column)] : r.rule === 'count' && r.of && r.lines && r.min === r.of.length ? r.of.map(id => label(r.per === 'row' ? e.columns : e.rows, id)) : [];
      for (const w of required.flatMap(words)) expect(r.label, r.label).not.toContain(w);
    }
    expect(new Set(e.rules.map(r => r.label)).size).toBe(e.rules.length);
    // an empty board keeps nothing, and a cell the learner left blank is never named by the check
    expect(checkCaseAnswer(e, s, {}).ok).toBe(false);
    const blanked = { ...e.reference, 'ad|consent': '' }, { failures } = checkCaseAnswer(e, s, blanked);
    for (const f of failures) expect(f.message).not.toContain(`${label(e.rows, 'ad')} × ${label(e.columns, 'consent')}`);
    // consent only where there is a real person's voice or portrait; a draft stays inside
    expect(Object.keys(e.reference).filter(k => k.endsWith('|consent') && e.reference[k]).sort()).toEqual(['ad|consent', 'voice|consent']);
    expect(Object.keys(e.reference).filter(k => k.startsWith('draft|'))).toEqual(['draft|license']);
  });
  it('the quiz: eight questions, every position used, the right one not always the longest', () => {
    expect(GEN19.quiz).toHaveLength(8); expect(new Set(GEN19.quiz.map(q => q.id)).size).toBe(8);
    const where = [0, 1, 2, 3].map(i => GEN19.quiz.filter(q => q.answer === i).length);
    expect(where.every(n => n >= 2), `answers by place ${where}`).toBe(true); expect(Math.max(...where)).toBeLessThanOrEqual(3);
    const longest = GEN19.quiz.filter(q => { const lengths = q.options.map(o => o.length); return lengths[q.answer] === Math.max(...lengths); });
    expect(longest.length, longest.map(q => q.id).join()).toBeLessThanOrEqual(3);
    for (const q of GEN19.quiz) { expect(q.options).toHaveLength(4); expect(new Set(q.options).size).toBe(4); expect(q.explanation.length).toBeGreaterThan(60); }
    // the answers the prose backs
    const right = (id: string) => { const q = GEN19.quiz.find(x => x.id === id)!; return q.options[q.answer]; };
    expect(right('gen19-q-output')).toContain('完全由 AI 獨立完成'); expect(right('gen19-q-law')).toContain('電腦合成或其他科技方法'); expect(right('gen19-q-visible')).toContain('裁掉');
    expect(right('gen19-q-invisible')).toContain('不是所有編輯'); expect(right('gen19-q-c2pa')).toContain('不單憑這一點下結論'); expect(right('gen19-q-cases')).toContain('13 位原告');
    expect(right('gen19-q-policy')).toContain('書面同意');
  });
});
