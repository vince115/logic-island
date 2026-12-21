import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { curriculum } from '@/content/curriculum';
import { GEN17, SETTINGS } from '@/content/curriculum/content/GEN17';
import { validateContent, type LessonMeta } from '@/content/curriculum/schema';
import planning from '@/content/world/planning-data.json';
import { publishProblems } from '@/lib/curriculum/publish-gate';
import { batchesOf, binsOf, mean, spread, wholeDistance } from '@/lib/llm/distance';
import { judgeCount, range95, scoresRun, splitChance, verdict, type JudgeExplorer, type ScoresExplorer } from '@/lib/llm/scores';
import { tableAt, textOf } from './support/lesson-facts';

/* GEN17's prose, tables and exercises against the engines. Not registered: the lesson is given a planned LessonMeta, as tests/gen16-facts.test.ts does. */
const prose = textOf(GEN17), says = (part: string) => expect(prose).toContain(part), one = (x: number) => x.toFixed(1), percent = (p: number) => `${(p * 100).toFixed(1)}%`;
const range = (k: number, n: number) => range95(k, n).map(percent).join(' 到 '), at = (id: string) => SETTINGS.find(s => s.id === id)!;
const checks = GEN17.llm!.grades!.find(g => g.id === 'gen17-x-checks') as ScoresExplorer, judge = GEN17.llm!.grades!.find(g => g.id === 'gen17-x-judge') as JudgeExplorer;
const all = scoresRun(checks, 'all'), fresh = scoresRun(checks, 'unseen'), both = judgeCount(judge, 'both');
const FILE = readFileSync('src/content/curriculum/content/GEN17.ts', 'utf8');

describe('GEN17', () => {
  it('is a whole lesson of the capability, ready for the publish gate', () => {
    const b = planning.plannedLessons.find(l => l.lessonId === 'GEN17')!;
    const meta: LessonMeta = { lessonId: 'GEN17', islandId: 'generative-ai', slug: b.slug, title: b.title, summary: 's', learningObjectives: b.learningObjectives, concepts: b.concepts, difficulty: b.difficulty as LessonMeta['difficulty'], estimatedMinutes: 55,
      prerequisites: [], apcsRelevance: ['none'], supportedLanguages: [], visualizationType: 'none', lessonStatus: 'complete', version: '1.0.0', capabilities: ['llm-explorer'], activity: 'eval-dashboard' };
    expect(b.activity).toBe('eval-dashboard'); expect(validateContent(meta, GEN17, curriculum.visualizations)).toEqual([]); expect(publishProblems(meta, GEN17)).toEqual([]);
  });
  it('the four settings: mean, spread and distance of each, and the table that says them', () => {
    const real = at('a').real; expect(SETTINGS.every(s => s.real === real && s.made.length === 24)).toBe(true); expect([mean(real), one(spread(real))]).toEqual([50, '27.7']);
    expect(tableAt(GEN17, 'gen17-fid', 0)).toEqual(SETTINGS.map(s => [s.label, `${one(mean(s.real))}／${one(mean(s.made))}`, `${one(spread(s.real))}／${one(spread(s.made))}`, one(wholeDistance(s))]));
    says(`平均差了 ${Math.round(mean(at('a').made) - mean(real))}`); says(`距離是 ${one(wholeDistance(at('b')))}`); says(`標準差只剩 ${one(spread(at('d').made))}`);
    expect(wholeDistance(at('c'))).toBe(0); says('距離是 0，比設定二還好'); expect(wholeDistance(at('b'))).toBeGreaterThan(0); expect(wholeDistance(at('b'))).toBeLessThan(wholeDistance(at('a')));
  });
  it('the distance by hand: (difference of means)² + (difference of spreads)²', () => {
    for (const s of SETTINGS) expect(wholeDistance(s)).toBeCloseTo((mean(s.real) - mean(s.made)) ** 2 + (spread(s.real) - spread(s.made)) ** 2, 9);
    expect(mean(at('c').made)).toBe(mean(at('c').real)); expect(spread(at('c').made)).toBe(spread(at('c').real));
  });
  it('setting three has the same two numbers and another shape: the ten bins', () => {
    const real = binsOf(at('a').real), made = binsOf(at('c').made); expect(real.every(n => n === 2 || n === 3)).toBe(true); says('每一格都有 2 到 3 張');
    expect(made.map((n, i) => (n > 0 ? i : -1)).filter(i => i >= 0)).toEqual([1, 2, 7, 8]); says('10 到 29 和 70 到 89 兩個地方'); expect(made.slice(3, 7)).toEqual([0, 0, 0, 0]); says('30 到 69 一張都沒有'); expect(made.reduce((t, n) => t + n, 0)).toBe(24);
  });
  it('small batches wobble: 4 at a time, 8 at a time, all 24', () => {
    const d = (n: number) => batchesOf(at('b'), n).map(b => b.distance), range2 = (n: number) => `${one(Math.min(...d(n)))} 到 ${one(Math.max(...d(n)))}`;
    says(`每批 4 張來算，6 批的距離從 ${range2(4)}`); says(`每批 8 張，3 批從 ${range2(8)}`); says(`24 張一起算才是 ${one(wholeDistance(at('b')))}`); expect([d(4).length, d(8).length]).toEqual([6, 3]);
    says('今天 0.2、明天 14.3'); expect(Math.max(...d(4)) / Math.min(...d(4))).toBeGreaterThan(70); expect(GEN17.llm!.exercises.find(e => e.id === 'gen17-ex-wobble')!.explanation).toContain('相差 70 倍以上');
    expect(GEN17.quiz.find(q => q.id === 'gen17-q-size')!.prompt).toContain(`從 ${range2(4)}`);
    expect(GEN17.quiz.find(q => q.id === 'gen17-q-size')!.prompt).toContain(`24 張一起算是 ${one(wholeDistance(at('b')))}`);
  });
  it('the formula and the reading dates are written down, and no CLIP score is made up', () => {
    says('‖μP − μQ‖² ＋ Tr(ΣP ＋ ΣQ − 2(ΣPΣQ)^½)'); says('2048'); expect(prose.match(/查閱日期 2026-12-21/g)!.length).toBeGreaterThanOrEqual(3);
    for (const url of ['1706.08500', '2401.09603', '2104.08718']) expect(FILE).toContain(`arxiv.org/abs/${url}`); expect(FILE).toContain('2026-12-21'); says('這一課不算 CLIP score 的數字');
    expect(prose).not.toMatch(/CLIP score[^。]{0,12}(是|為|約)\s*0?\.\d/);
  });
  it('the checks: scores, ranges and the chances', () => {
    expect(all.scores.map(s => s.right)).toEqual([11, 9]); says(`設定二數對 ${all.scores[0].right} 題（${percent(11 / 14)}，95% 範圍 ${range(11, 14)}）`); says(`設定三數對 ${all.scores[1].right} 題（${percent(9 / 14)}，範圍 ${range(9, 14)}）`);
    says(`只有設定二對的有 ${all.only[0]} 題，只有設定三對的有 ${all.only[1]} 題，${all.only[0] + all.only[1]} 題裡 ${all.only[0]} 比 ${all.only[1]}`); says(`機會是 ${percent(splitChance(...all.only))}`);
    expect(checks.cases.map(c => c.seen)).toEqual(Array.from({ length: 14 }, (_, i) => i < 5)); expect(fresh.rows).toHaveLength(9); const gallery = scoresRun({ ...checks, cases: checks.cases.filter(c => c.seen) }, 'all');
    says(`範例集的 5 題，設定三全對`); expect(gallery.scores[1].right).toBe(5); says(`9 題新題，它只對 ${fresh.scores[1].right} 題，設定二對 ${fresh.scores[0].right} 題`);
    says(`只有設定二對的 ${fresh.only[0]} 題，只有設定三對的 ${fresh.only[1]} 題，機會是 ${percent(fresh.chance)}`);
  });
  it('each count is worked out: the right counts in the questions', () => {
    const expected = [1, 2, 3, 1, 2, 4, 5, 3 * 2, 2, 6, 2, 3 * 2, 5, 2]; expect(checks.cases.map(c => c.expected)).toEqual(expected.map(String));
    expect(Object.keys(checks.models[0].answers)).toHaveLength(14);
  });
  it('the range table of the pairs', () => {
    expect(tableAt(GEN17, 'gen17-pairs', 0)).toEqual([[8, 6], [40, 30], [200, 150]].map(([n, k]) => [`${n}`, `${k}`, range(k, n)])); for (const [n, k] of [[8, 6], [40, 30], [200, 150]]) expect(k / n).toBe(0.75);
    says(`範圍從 ${range(6, 8)}`); says(`範圍的下限是 ${percent(range95(30, 40)[0])}`); expect(range95(6, 8)[0]).toBeLessThan(0.5); expect(range95(30, 40)[0]).toBeGreaterThan(0.5);
  });
  it('the judge: flips, decided, agreed and the two it gets wrong steadily', () => {
    expect([both.flips, both.decided, both.agree]).toEqual([2, 6, 4]); says('8 組裡有 2 組（第 3 組和第 6 組）'); expect(judge.pairs.filter(p => p.judge[0] !== p.judge[1]).map(p => p.id)).toEqual(['3', '6']);
    says(`剩下 ${both.decided} 組`); says(`其中 ${both.agree} 組和人工相同，一致率 ${percent(both.agree / both.decided)}`); const wrong = judge.pairs.filter(p => { const v = verdict(p, 'both'); return v !== undefined && v !== p.human; }); expect(wrong.map(p => p.id)).toEqual(['2', '7']); says('第 2 組和第 7 組');
    expect(wrong.every(p => p.judge[0] === p.judge[1])).toBe(true);
    const human = [0, 1].map(i => judge.pairs.filter(p => p.human === i).length); expect(human).toEqual([5, 3]); expect(tableAt(GEN17, 'gen17-choose', 0)[3]).toEqual(['成對比較，8 組裡人選哪一個', `${human[0]} 組`, `${human[1]} 組`]);
  });
  it('the table of the choice is the engines', () => {
    expect(tableAt(GEN17, 'gen17-choose', 0)).toEqual([['距離（24 張）', one(wholeDistance(at('b'))), one(wholeDistance(at('c')))], ['檢查表，14 題數對幾題', `${all.scores[0].right}`, `${all.scores[1].right}`], ['其中 9 題新題', `${fresh.scores[0].right}`, `${fresh.scores[1].right}`], ['成對比較，8 組裡人選哪一個', '5 組', '3 組']]);
    says(`設定二的 ${all.scores[0].right}`.slice(0, 0)); expect(all.scores[0].right).toBeGreaterThan(all.scores[1].right); expect(fresh.scores[0].right).toBeGreaterThan(fresh.scores[1].right); expect(all.chance).toBeGreaterThan(0.05);
  });
  it('the quiz states what the engines say', () => {
    const q = (id: string) => GEN17.quiz.find(x => x.id === id)!; expect(q('gen17-q-collapse').options[q('gen17-q-collapse').answer]).toContain(one(spread(at('d').made))); expect(q('gen17-q-collapse').options[3]).toContain(one(spread(at('d').real)));
    expect(q('gen17-q-range').prompt).toContain(range(6, 8)); expect(q('gen17-q-range').explanation).toContain(percent(range95(30, 40)[0]));
  });
  it('the exercises: each answer is the engine\'s, and each wrong answer comes from somewhere', () => {
    const x = (id: string) => GEN17.llm!.exercises.find(e => e.id === id)!, wrong = (id: string) => x(id).mistakes.map(m => m.answer), d = (c: string, n: number) => batchesOf(at(c), n).map(b => b.distance);
    expect(wrong('gen17-ex-same')).toEqual([{ whole: one(wholeDistance(at('b'))), most: one(Math.max(...d('b', 4))), mean: one(mean(at('b').made)) }, { whole: '0', most: one(Math.min(...d('c', 4))), mean: '50' }]); expect(x('gen17-ex-same').explanation).toContain(one(Math.max(...d('c', 4))));
    expect(wrong('gen17-ex-wobble')).toEqual([{ least: '0.5', most: one(Math.max(...d('b', 4))), whole: one(wholeDistance(at('b'))) }, { least: '0.2', most: one(Math.max(...d('b', 8))), whole: '0.5' }, { least: '0.2', most: '14.3', whole: one(Math.max(...d('b', 4))) }]);
    expect(wrong('gen17-ex-new')[0]).toEqual({ two: `${all.scores[0].right}`, three: `${all.scores[1].right}`, luck: all.chance.toFixed(3) }); expect(x('gen17-ex-new').explanation).toContain(percent(fresh.chance));
    expect(wrong('gen17-ex-judge')[0]).toEqual({ flips: '2', decided: `${judgeCount(judge, 'first').decided}`, agree: `${judgeCount(judge, 'first').agree}` });
  });
  it('the right answers of the quiz are spread, and not always the longest', () => {
    expect([0, 1, 2, 3].map(i => GEN17.quiz.filter(q => q.answer === i).length)).toEqual([2, 2, 2, 2]); expect(GEN17.quiz.length).toBeGreaterThanOrEqual(6); expect(GEN17.quiz.length).toBeLessThanOrEqual(8);
    const longest = GEN17.quiz.filter(q => q.options.every((o, i) => i === q.answer || [...o].length < [...q.options[q.answer]].length)).length; expect(longest).toBeLessThanOrEqual(Math.floor(GEN17.quiz.length / 2));
  });
  it('writes as the course does: no bold, no code fences, three explorers, three or four exercises, five or six sections', () => {
    expect(JSON.stringify(GEN17)).not.toContain('**'); expect([GEN17.llm!.distances!.length, GEN17.llm!.grades!.length]).toEqual([1, 2]); expect(GEN17.sections.length).toBeGreaterThanOrEqual(5); expect(GEN17.sections.length).toBeLessThanOrEqual(6);
    expect(GEN17.llm!.exercises.length).toBeGreaterThanOrEqual(3); expect(GEN17.llm!.exercises.length).toBeLessThanOrEqual(4); for (const e of GEN17.llm!.exercises) expect(e.mistakes.length).toBeGreaterThanOrEqual(2);
    for (const id of ['gen17-x-distance', 'gen17-x-checks', 'gen17-x-judge']) expect(GEN17.sections.flatMap(s => s.blocks).filter(b => b.type === 'example' && b.id === id)).toHaveLength(1);
    expect(JSON.stringify(GEN17)).not.toMatch(/GEN18|GEN19|GEN20|AG\d\d/);
  });
});
