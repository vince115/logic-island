import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { curriculum, lessons } from '@/content/curriculum';
import { BATCH, CLEAN, GATES, GEN20, PIPELINES, POINTS, flow, humanItems, vlmItems } from '@/content/curriculum/content/GEN20';
import { validateContent, type LessonMeta } from '@/content/curriculum/schema';
import planning from '@/content/world/planning-data.json';
import { publishProblems } from '@/lib/curriculum/publish-gate';
import { checkDevopsAnswer, devopsContentProblems, devopsQueryValue } from '@/lib/devops/check';
import { pipelineProblems } from '@/lib/devops/pipeline';
import { percent, pipelineById, pipelineChecks, runsOf } from '@/lib/devops/pipeline-check';
import { changed } from './support/validate-lessons';
import { textOf } from './support/lesson-facts';

/* GEN20's prose against D7. Its checks give the lesson a LessonMeta of their own, as tests/gen18-facts.test.ts does; the registered one is compared with it. */
const prose = textOf(GEN20), says = (part: string) => expect(prose).toContain(part), c = GEN20.devops!;
const FILE = readFileSync('src/content/curriculum/content/GEN20.ts', 'utf8');
const x = (id: string) => pipelineById(c, id), runs = (id: string) => runsOf(x(id)).runs, minutes = (id: string) => runs(id).map(r => r.minutes);
const ranIn = (id: string, i: number) => runs(id)[i].stages.filter(s => s.state === 'ran').map(s => s.id);
const stageMinutes = (ids: string[]) => ids.reduce((t, s) => t + flow.stages.find(y => y.id === s)!.minutes, 0);
const gateOf = (id: string, i: number, stage: string) => runs(id)[i].stages.find(s => s.id === stage)!.gate!;

const META: LessonMeta = (() => {
  const b = planning.plannedLessons.find(l => l.lessonId === 'GEN20')!;
  return { lessonId: 'GEN20', islandId: 'generative-ai', slug: b.slug, title: b.title, summary: 's', learningObjectives: b.learningObjectives, concepts: b.concepts, difficulty: b.difficulty as LessonMeta['difficulty'], estimatedMinutes: 75,
    prerequisites: [], apcsRelevance: ['none'], supportedLanguages: [], visualizationType: 'challenge-stages', lessonStatus: 'complete', version: '1.0.0', capabilities: ['devops-explorer', 'visualization'], activity: 'challenge-stages' } as unknown as LessonMeta;
})();

describe('GEN20', () => {
  it('is a whole lesson, ready for the publish gate, and D7 accepts its pipeline', () => {
    expect(planning.plannedLessons.find(l => l.lessonId === 'GEN20')!.activity).toBe('challenge-stages');
    expect(validateContent(META, GEN20, curriculum.visualizations)).toEqual([]); expect(publishProblems(META, GEN20)).toEqual([]);
    expect(devopsContentProblems(c, pipelineChecks)).toEqual([]); expect(pipelineProblems(flow)).toEqual([]);
    expect(GEN20.visualization?.kind).toBe('challenge-stages'); expect(GEN20.sections.length).toBe(7);
  });
  it('the schema lets a devops-explorer capstone name challenge-stages, and nothing else changes', () => {
    const own = { capabilities: ['devops-explorer', 'visualization'] as LessonMeta['capabilities'], activity: 'challenge-stages' as const };
    const refused = /DKR04: a devops-explorer lesson without the terminal names/;
    expect(changed('DKR04', own).join('\n')).not.toMatch(refused);
    expect(changed('DKR04', { ...own, capabilities: ['devops-explorer'] }).join('\n')).toMatch(refused);
    expect(changed('DKR04', { ...own, activity: 'case-analysis' }).join('\n')).toMatch(refused);
    expect(changed('DKR04', { capabilities: ['devops-explorer'], activity: 'pipeline-diagram' }).join('\n')).not.toMatch(refused);
    expect(lessons.find(l => l.lessonId === 'GEN20')).toMatchObject(own);
  });
  it('the gates: 6 of 10, 8 of 10 and 9 of 10', () => {
    expect([GATES.clean, GATES.vlm, GATES.human]).toEqual([6, 8, 9]);
    expect(['screen', 'vlm', 'human'].map(s => percent(flow.stages.find(y => y.id === s)!.gate!.min))).toEqual(['60.0%', '80.0%', '90.0%']);
    says('至少 6 張沒有明顯瑕疵，也就是 60.0%'); says('80.0%'); says('90.0%'); expect(flow.stages).toHaveLength(12);
  });
  it('the batches: 6 of the 8 combinations pass the screen, and a batch costs 10 or 30 points', () => {
    const all = Object.values(CLEAN).flatMap(s => Object.values(s).flatMap(m => Object.values(m))); expect(all).toHaveLength(8); expect(all.filter(n => n >= GATES.clean)).toHaveLength(6);
    expect(CLEAN.p1['8'].A).toBe(4); expect(CLEAN.p2['8'].A).toBe(5); expect(CLEAN.p1['7'].A).toBe(6); expect([BATCH * POINTS.A, BATCH * POINTS.B]).toEqual([10, 30]);
    says('8 種組合裡有 6 種過了初篩'); says('p1 只有 4 張，p2 只有 5 張'); says('6 張，剛好 60.0%'); says('一批 30 點，A 是 10 點'); says('A 每張 1 點，B 每張 3 點');
    const table = GEN20.sections[1].blocks.find(b => b.type === 'table')!; if (table.type !== 'table') throw new Error('table'); expect(table.rows).toHaveLength(8); expect(table.rows.filter(r => r[5] === '過')).toHaveLength(6);
  });
  it('the edit table: f2 adds one unless the VLM is at 10 already, x4 takes two from people and one from the VLM without f2', () => {
    expect([vlmItems('p2', 'B', 'f1', 'x2'), vlmItems('p2', 'B', 'f2', 'x2'), vlmItems('p2', 'B', 'f1', 'x4'), vlmItems('p2', 'B', 'f2', 'x4')]).toEqual([10, 10, 9, 10]);
    expect([humanItems('p2', 'B', 'f1', 'x2'), humanItems('p2', 'B', 'f2', 'x2'), humanItems('p2', 'B', 'f1', 'x4'), humanItems('p2', 'B', 'f2', 'x4')]).toEqual([9, 10, 7, 8]);
    expect(humanItems('p1', 'A', 'f2', 'x2') - humanItems('p1', 'A', 'f1', 'x2')).toBe(1); expect(vlmItems('p1', 'A', 'f1', 'x2') - vlmItems('p1', 'A', 'f1', 'x4')).toBe(1); expect(humanItems('p1', 'B', 'f1', 'x2') - humanItems('p1', 'B', 'f1', 'x4')).toBe(2);
    says('人都多一項；VLM 在 x4 時多一項，在 x2 時本來就是滿分 10 項'); says('人都少 2 項；VLM 在 f1 時少 1 項，在 f2 時還是 10 項');
    expect(['2026-10-17', '2026-10-18'].map(d => new Date(`${d}T00:00:00Z`).getUTCDay())).toEqual([6, 0]); expect(JSON.stringify(GEN20)).toContain('10/17–10/18'); expect(JSON.stringify(GEN20)).not.toContain('10/19'); // a Saturday and a Sunday: the flyer is for a weekend
  });
  it('the checks explorer: the VLM passes all four runs, people stop two', () => {
    const r = runs('gen20-checks'); expect(r.map(y => y.minutes)).toEqual([41, 11, 11, 0]); expect(r.map(y => y.stoppedAt)).toEqual(['review', 'human', 'human', 'review']);
    expect([0, 1, 2].map(i => gateOf('gen20-checks', i, 'vlm').value / 100)).toEqual([10, 9, 10]); expect([0, 1, 2].map(i => gateOf('gen20-checks', i, 'human').value / 100)).toEqual([9, 7, 8]);
    expect(r.every(y => y.stages.find(s => s.id === 'vlm')!.state !== 'failed')).toBe(true); expect(r.filter(y => y.stoppedAt === 'human')).toHaveLength(2);
    expect(r[0].outcome).toBe('waiting'); expect(r[3].stages.every(s => s.state === 'cached' || s.state === 'waiting')).toBe(true); expect(stageMinutes(['brief', 'batch', 'screen', 'pick', 'edit', 'vlm', 'human', 'choose', 'marking', 'save'])).toBe(41);
    expect(stageMinutes(['edit', 'vlm', 'human'])).toBe(11); expect(ranIn('gen20-checks', 1)).toEqual(['edit', 'vlm']);
    says('花 41 分鐘'); says('VLM 認為 9 項符合，90.0%，過了門檻 80.0%'); says('人只認為 7 項符合，70.0%'); says('共 11 分鐘'); says('VLM 認為 10 項符合，人認為 8 項符合'); says('0 分鐘'); says('人擋下了其中兩次');
    says('VLM 的檢查一次也沒有擋下'); says('第 1 次，VLM 認為 10 項符合，人認為 9 項符合');
    expect(percent(gateOf('gen20-checks', 1, 'human').value)).toBe('70.0%'); expect(percent(gateOf('gen20-checks', 1, 'vlm').value)).toBe('90.0%');
  });
  it('the settings explorer: six runs, two final pictures, 70 points, 119 minutes', () => {
    const r = runs('gen20-settings'); expect(r.map(y => y.minutes)).toEqual([31, 11, 33, 33, 11, 0]); expect(r.map(y => y.stoppedAt)).toEqual(['human', 'human', 'review', 'review', 'human', 'review']);
    expect(minutes('gen20-settings').reduce((t, m) => t + m, 0)).toBe(119); says('六次執行加起來 119 分鐘');
    const at5 = [0, 1, 2, 3, 4], human = at5.map(i => gateOf('gen20-settings', i, 'human').value / 100), vlm = at5.map(i => gateOf('gen20-settings', i, 'vlm').value / 100); expect(human).toEqual([7, 8, 9, 10, 8]); expect(vlm).toEqual([8, 9, 10, 10, 10]);
    expect(r.filter(y => y.stages.some(s => s.id === 'human' && s.state !== 'cached' && s.state !== 'skipped')).length * flow.stages.find(s => s.id === 'human')!.minutes).toBe(30); says('人工複核做了 5 次，共 30 分鐘');
    const batches = r.map((y, i) => ranIn('gen20-settings', i).includes('batch')), points = r.reduce((t, y, i) => t + (batches[i] ? BATCH * POINTS[y.versions.model] : 0), 0); expect(batches).toEqual([true, false, true, true, false, false]); expect(points).toBe(70); says('加起來是 70 點'); says('另外 40 點是試出來的'); expect(70 - 30).toBe(40);
    const m = runsOf(x('gen20-settings')).models; expect(m.map(y => y.id)).toEqual(['m1', 'm2']); expect(m[1].versions).toMatchObject({ prompt: 'p2', model: 'B', seed: '7', mask: 'f2', scale: 'x2' }); expect(r[5].versions).toEqual(r[3].versions); expect(r[5].minutes).toBe(0);
    expect(ranIn('gen20-settings', 0)).toHaveLength(6); expect(stageMinutes(['brief', 'batch', 'screen', 'pick', 'edit', 'vlm', 'human'])).toBe(31); expect(stageMinutes(['batch', 'screen', 'pick', 'edit', 'vlm', 'human', 'choose', 'marking', 'save'])).toBe(33);
    says('共 31 分鐘'); says('33 分鐘，這是第一張可以交的成品圖'); says('人認為 10 項符合，33 分鐘，成品圖 2'); says('人只有 8 項，停在人工複核，11 分鐘'); says('用第 4 次做過的結果，0 分鐘');
    expect(rowsOf('gen20-eval').map(r2 => r2.slice(2, 6))).toEqual([['6', '8', '7', '人工複核擋下'], ['6', '9', '8', '人工複核擋下'], ['8', '10', '9', '全部通過'], ['9', '10', '10', '全部通過'], ['9', '10', '8', '人工複核擋下']]);
    says('第 3 次與第 4 次都通過，第 4 次的人工項數 10 比 9 多'); says('差 1 項就是 10.0 個百分點'); expect(percent(100)).toBe('10.0%');
  });
  it('the label explorer: five runs, the label costs 5 minutes, the records say which pictures', () => {
    const r = runs('gen20-label'); expect(r.map(y => y.minutes)).toEqual([41, 5, 33, 5, 0]); expect(minutes('gen20-label').reduce((t, m) => t + m, 0)).toBe(84); says('五次加起來 84 分鐘');
    expect(ranIn('gen20-label', 1)).toEqual(['marking', 'save']); expect(stageMinutes(['marking', 'save'])).toBe(5); expect(r[0].versions).toMatchObject({ prompt: 'p2', model: 'B', mask: 'f2', seed: '7', label: 't1' });
    expect(r[1].versions.label).toBe('t2'); expect(r[4].versions).toEqual(r[1].versions); expect(r[4].minutes).toBe(0); expect(r[0].versions.model).toBe(runsOf(x('gen20-settings')).models[1].versions.model);
    const reg = runsOf(x('gen20-label')), m = reg.models; expect(m.map(y => y.id)).toEqual(['m1', 'm2', 'm3', 'm4']); expect(m.filter(y => y.versions.label === 't1')).toHaveLength(2); expect(m.filter(y => y.versions.seed === '8')).toHaveLength(2);
    says('標示 t1 的成品圖有 2 張'); says('成品圖還是第 2 張'); says('只有來源標示 3 分鐘與寫報告存檔 2 分鐘要重做，共 5 分鐘'); says('從批次生成起全部重做，33 分鐘');
  });
  it('the exercises: the answers are the engine\'s and every typical mistake fails', () => {
    for (const e of c.exercises) { expect(e.mistakes.length).toBeGreaterThanOrEqual(2); for (const m of e.mistakes) expect(checkDevopsAnswer(e, c, m.answer, pipelineChecks).ok, `${e.id}: ${m.why}`).toBe(false); }
    expect(c.exercises.map(e => e.id)).toEqual(['gen20-x-compare', 'gen20-x-vlm', 'gen20-x-late', 'gen20-x-trace', 'gen20-x-what']);
    const ok = (i: number, answer: Record<string, string>) => { const e = c.exercises[i]; expect(checkDevopsAnswer(e, c, answer, pipelineChecks).ok, e.id).toBe(true); };
    ok(0, { second: '11', third: '33', fifth: '人工複核', modelA: '0', prompt2: 'p2' }); ok(2, { stages: '2', minutes: '5', seed: '33', back: '0' }); ok(3, { seed3: '8', label4: 't1', t1: '2', s8: '2' });
    ok(4, { aStages: '5', aMinutes: '23', aStop: '人工複核', seed8: '33' });
    const stop = c.exercises[1]; if (stop.kind !== 'choice') throw new Error('choice'); expect(devopsQueryValue(stop.query, c, pipelineChecks)).toMatchObject({ value: 'human' }); expect(stop.options.map(o => o.value)).toContain('human');
    expect(c.exercises.filter(e => e.kind === 'table')).toHaveLength(4);
  });
  it('the source and the reading date are written down; no bold; the scene is new; no legal claim', () => {
    expect(prose.match(/查閱日期 2026-12-21/g)!.length).toBeGreaterThanOrEqual(2); expect(FILE).toContain('C2PA_Specification.html'); expect(FILE).toContain('2026-12-21'); says('2.2 版（查閱日期 2026-12-21）');
    expect(JSON.stringify(GEN20)).not.toContain('**'); expect(GEN20.examples).toEqual([]); expect(GEN20.exercises).toEqual([]);
    expect(PIPELINES.every(p => p.views?.length === 1 && p.views[0] === 'runs' && p.product === '成品圖')).toBe(true); expect(PIPELINES).toHaveLength(3);
    for (const id of PIPELINES.map(p => p.id)) expect(GEN20.sections.flatMap(s => s.blocks).filter(b => b.type === 'example' && b.id === id)).toHaveLength(1);
    expect(prose).toContain('GEN19'); expect(prose).toContain('也不下法律判斷'); expect(JSON.stringify(GEN20)).not.toMatch(/違法|侵權|依法|合法/);
    expect(prose).not.toMatch(/早餐|蛋餅|河堤|小劇場|社區劇團/); expect(JSON.stringify(GEN20)).toContain('沒有生成任何一張圖，也沒有呼叫任何模型');
    expect(GEN20.visualization!.kind === 'challenge-stages' && GEN20.visualization!.stages).toHaveLength(7);
  });
  it('the quiz: eight questions, each position twice, the right one the longest in at most half', () => {
    expect(GEN20.quiz).toHaveLength(8); expect(GEN20.quiz.every(q => q.options.length === 4)).toBe(true); expect([0, 1, 2, 3].map(i => GEN20.quiz.filter(q => q.answer === i).length)).toEqual([2, 2, 2, 2]);
    const longest = GEN20.quiz.filter(q => q.options.every((o, i) => i === q.answer || [...o].length < [...q.options[q.answer]].length)).length; expect(longest).toBeLessThanOrEqual(4);
    expect(GEN20.quiz.find(q => q.id === 'gen20-q-cost')!.explanation).toContain('70 點'); expect(GEN20.quiz.find(q => q.id === 'gen20-q-cache')!.explanation).toContain('5 分鐘');
  });
});

/** The rows of the first table of a section, by id. */
function rowsOf(section: string): string[][] {
  const t = GEN20.sections.find(s => s.id === section)!.blocks.find(b => b.type === 'table')!; if (t.type !== 'table') throw new Error('table'); return t.rows as string[][];
}
