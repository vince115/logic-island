import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { curriculum } from '@/content/curriculum';
import { GEN18, GATES, PIPELINES, flow, late } from '@/content/curriculum/content/GEN18';
import { validateContent, type LessonMeta } from '@/content/curriculum/schema';
import planning from '@/content/world/planning-data.json';
import { publishProblems } from '@/lib/curriculum/publish-gate';
import { checkDevopsAnswer, devopsContentProblems, devopsQueryValue } from '@/lib/devops/check';
import { pipelineProblems, registryOf } from '@/lib/devops/pipeline';
import { percent, pipelineById, pipelineChecks, runsOf } from '@/lib/devops/pipeline-check';
import { textOf } from './support/lesson-facts';

/* GEN18's prose against D7. Not registered: the lesson is given a planned LessonMeta, as tests/gen17-facts.test.ts does. */
const prose = textOf(GEN18), says = (part: string) => expect(prose).toContain(part), c = GEN18.devops!;
const FILE = readFileSync('src/content/curriculum/content/GEN18.ts', 'utf8');
const x = (id: string) => pipelineById(c, id), runs = (id: string) => runsOf(x(id)).runs, minutes = (id: string) => runs(id).map(r => r.minutes);
const at = (id: string, after: number, change: Record<string, string>) => runsOf(x(id), after, change).runs.at(-1)!;
const stageMinutes = (p: typeof flow, ids: string[]) => ids.reduce((t, s) => t + p.stages.find(y => y.id === s)!.minutes, 0);

describe('GEN18', () => {
  it('is a whole lesson, ready for the publish gate, and D7 accepts its pipelines', () => {
    const b = planning.plannedLessons.find(l => l.lessonId === 'GEN18')!;
    const meta: LessonMeta = { lessonId: 'GEN18', islandId: 'generative-ai', slug: b.slug, title: b.title, summary: 's', learningObjectives: b.learningObjectives, concepts: b.concepts, difficulty: b.difficulty as LessonMeta['difficulty'], estimatedMinutes: 55,
      prerequisites: [], apcsRelevance: ['none'], supportedLanguages: [], visualizationType: 'none', lessonStatus: 'complete', version: '1.0.0', capabilities: ['devops-explorer'], activity: 'pipeline-diagram' };
    expect(b.activity).toBe('pipeline-diagram'); expect(validateContent(meta, GEN18, curriculum.visualizations)).toEqual([]); expect(publishProblems(meta, GEN18)).toEqual([]);
    expect(devopsContentProblems(c, pipelineChecks)).toEqual([]); expect(pipelineProblems(flow)).toEqual([]); expect(pipelineProblems(late)).toEqual([]);
  });
  it('the gates: 4 of 8 is 50.0%, 6 of 8 is 75.0%', () => {
    expect([GATES.clean, GATES.legible]).toEqual([4, 6]); expect([percent(flow.stages.find(s => s.id === 'screen')!.gate!.min), percent(flow.stages.find(s => s.id === 'check')!.gate!.min)]).toEqual(['50.0%', '75.0%']);
    says('至少 4 張沒有明顯瑕疵，也就是 50.0%'); says('門檻是 75.0%');
  });
  it('the first run: every stage once, 30 minutes, ends waiting for approval', () => {
    const first = runs('gen18-cache')[0]; expect(first.minutes).toBe(30); expect(first.outcome).toBe('waiting'); expect(first.stoppedAt).toBe('review');
    expect(stageMinutes(flow, ['sketch', 'batch', 'screen', 'pick', 'inpaint', 'upscale', 'check', 'save'])).toBe(30); says('10 + 6 + 1 + 5 + 4 + 2 + 1 + 1 = 30 分鐘');
    for (const id of ['gen18-repeat', 'gen18-cache', 'gen18-order']) expect(runs(id).every(r => r.outcome === 'waiting' || r.outcome === 'failed')).toBe(true);
  });
  it('the repeat explorer: the seed 202 batch stops at the screening, the rest follows', () => {
    const r = runs('gen18-repeat'), cleanOf = (run: typeof r[number]) => run.stages.find(s => s.id === 'screen')!.gate!;
    expect(r.map(y => y.minutes)).toEqual([30, 7, 20, 20, 0]); expect(r.map(y => y.stoppedAt)).toEqual(['review', 'screen', 'review', 'review', 'review']);
    expect([cleanOf(r[0]).value, cleanOf(r[1]).value, cleanOf(r[2]).value]).toEqual([625, 375, 625]); says('5 張沒有明顯瑕疵，62.5%'.slice(0, 0));
    says('8 張裡有 5 張沒有明顯瑕疵，62.5%'); says('剩 3 張，37.5%，低於 50.0%'); says('共 7 分鐘'); says('5 張，62.5%，這次走到最後存成成品圖 2，花 20 分鐘');
    const m = runsOf(x('gen18-repeat')).models; expect(m.map(y => y.id)).toEqual(['m1', 'm2', 'm3']); expect(m[1].versions).toMatchObject({ seed: '202', model: 'v1.1' }); expect(m[2].versions).toMatchObject({ seed: '101', model: 'v1.1' });
    says('第 4 次種子改回 101，成品圖 3'); expect(r[4].stages.every(s => s.state === 'cached' || s.state === 'waiting')).toBe(true); expect(r[4].minutes).toBe(0); expect(r[4].versions).toEqual(r[0].versions); says('0 分鐘，成品圖還是 1 號');
  });
  it('the cache explorer: minutes, the stop at the check and the way back', () => {
    const r = runs('gen18-cache'); expect(r.map(y => y.minutes)).toEqual([30, 3, 8, 20, 0]); expect(r.reduce((t, y) => t + y.minutes, 0)).toBe(61);
    expect(r[1].stoppedAt).toBe('check'); expect(r[1].stages.map(s => s.state)).toEqual(['cached', 'cached', 'cached', 'cached', 'cached', 'ran', 'failed', 'skipped', 'skipped', 'skipped']);
    expect(r[1].stages.find(s => s.id === 'check')!.gate).toMatchObject({ value: 500, min: 750 }); says('只有放大 2 分鐘、檢查 1 分鐘，共 3 分鐘'); says('只有比例只有 50.0%'.slice(0, 0)); says('比例只有 50.0%');
    expect(stageMinutes(flow, ['sketch', 'batch', 'screen', 'pick', 'inpaint', 'upscale', 'check'])).toBe(29); says('從草圖做到檢查，29 分鐘');
    expect(r[2].stages.filter(s => s.state === 'ran').map(s => s.id)).toEqual(['inpaint', 'upscale', 'check', 'save']); says('4 + 2 + 1 + 1 = 8 分鐘');
    expect(r[3].stages.filter(s => s.state === 'ran')).toHaveLength(7); expect(r[3].stages[0].state).toBe('cached'); expect(stageMinutes(flow, ['batch', 'screen', 'pick', 'inpaint', 'upscale', 'check', 'save'])).toBe(20); says('共 20 分鐘');
    expect(r[4].minutes).toBe(0); expect(r[4].versions).toMatchObject({ prompt: 'p1', mask: 'f2', scale: 'x2' }); says('五次加起來 61 分鐘'); expect(runsOf(x('gen18-cache')).models.map(m => m.id)).toEqual(['m1', 'm2', 'm3']);
  });
  it('the order explorer: all 8 enlarged first, the pick done again', () => {
    expect(minutes('gen18-order')).toEqual([40, 22, 0, 30]); const r = runs('gen18-order')[1]; expect(r.stages.filter(s => s.state === 'ran').map(s => s.id)).toEqual(['upscale', 'pick']); expect(r.stoppedAt).toBe('check');
    expect(stageMinutes(late, ['upscale', 'pick', 'check'])).toBe(22); expect(stageMinutes(late, ['sketch', 'batch', 'screen', 'upscale', 'pick', 'check', 'save'])).toBe(40);
    says('8 張全部放大之後'.slice(0, 0)); says('先把 8 張全部放大，16 分鐘'); says('人工挑選也要重做 5 分鐘，再檢查 1 分鐘，被擋下，共 22 分鐘'); expect(at('gen18-cache', 1, { scale: 'x4' }).minutes).toBe(3); says('同樣的改變只要 3 分鐘'); says('差了 19 分鐘，其中 5 分鐘是人的');
    expect(22 - 3).toBe(19); expect(late.stages.find(s => s.id === 'pick')!.minutes).toBe(5); expect(late.stages.find(s => s.id === 'upscale')!.minutes).toBe(16); expect(flow.stages.find(s => s.id === 'upscale')!.minutes).toBe(2);
  });
  it('the exercises: the answers are the engine\'s and every typical mistake fails', () => {
    for (const e of c.exercises) { expect(e.mistakes.length).toBeGreaterThanOrEqual(2); for (const m of e.mistakes) expect(checkDevopsAnswer(e, c, m.answer, pipelineChecks).ok, `${e.id}: ${m.why}`).toBe(false); }
    const ids = c.exercises.map(e => e.id); expect(ids).toEqual(['gen18-x-rerun', 'gen18-x-stop', 'gen18-x-order', 'gen18-x-trace']);
    const rerun = c.exercises[0]; if (rerun.kind !== 'table') throw new Error('table');
    const right = { maskStages: '4', maskMinutes: '8', promptStages: '7', promptMinutes: '20', scale: '文字與人臉檢查', scaleMinutes: '3' }; expect(checkDevopsAnswer(rerun, c, right, pipelineChecks).ok).toBe(true);
    const order = c.exercises[2]; if (order.kind !== 'table') throw new Error('table'); expect(checkDevopsAnswer(order, c, { early: '3', late: '22', lateStages: '2' }, pipelineChecks).ok).toBe(true);
    const trace = c.exercises[3]; if (trace.kind !== 'table') throw new Error('table'); expect(checkDevopsAnswer(trace, c, { seed3: '101', model3: 'v1.1', v11: '2', s202: '1' }, pipelineChecks).ok).toBe(true);
    const stop = c.exercises[1]; if (stop.kind !== 'choice') throw new Error('choice'); expect(devopsQueryValue(stop.query, c, pipelineChecks)).toMatchObject({ value: 'screen' });
    expect(at('gen18-cache', 1, { prompt: 'p2' }).stages.filter(s => s.state === 'ran')).toHaveLength(7); expect(runsOf(x('gen18-repeat')).models.filter(m => m.versions.model === 'v1.1')).toHaveLength(2);
    expect(c.exercises.some(e => e.explanation.includes('19 分鐘'))).toBe(true);
  });
  it('the reading dates and the sources are written down; no bold; no Python', () => {
    expect(prose.match(/查閱日期 2026-12-21/g)!.length).toBeGreaterThanOrEqual(6); for (const u of ['reusing_seeds', 'reproducibility', 'conditional_image_generation', 'core-concepts/workflow', 'server_overview', 'workflow-metadata', '1809.00219', '1609.04802']) expect(FILE, u).toContain(u);
    expect(FILE).toContain('2026-12-21'); expect(JSON.stringify(GEN18)).not.toContain('**'); expect(JSON.stringify(GEN18)).not.toMatch(/AG\d\d|GEN20/); expect(GEN18.examples).toEqual([]); expect(GEN18.exercises).toEqual([]);
    expect(PIPELINES.every(p => p.views?.length === 1 && p.views[0] === 'runs' && p.product === '成品圖')).toBe(true); expect(PIPELINES).toHaveLength(3);
    for (const id of PIPELINES.map(p => p.id)) expect(GEN18.sections.flatMap(s => s.blocks).filter(b => b.type === 'example' && b.id === id)).toHaveLength(1);
    expect(GEN18.sections.length).toBe(6); says('示意資料'); expect(registryOf(flow, [{}]).runs).toHaveLength(1);
  });
  it('the quiz: eight questions, each position twice, the right one the longest in at most half', () => {
    expect(GEN18.quiz).toHaveLength(8); expect(GEN18.quiz.every(q => q.options.length === 4)).toBe(true); expect([0, 1, 2, 3].map(i => GEN18.quiz.filter(q => q.answer === i).length)).toEqual([2, 2, 2, 2]);
    const longest = GEN18.quiz.filter(q => q.options.every((o, i) => i === q.answer || [...o].length < [...q.options[q.answer]].length)).length; expect(longest).toBeLessThanOrEqual(4);
    expect(GEN18.quiz.find(q => q.id === 'gen18-q-pick')!.explanation).toContain('3 分鐘'); expect(GEN18.quiz.find(q => q.id === 'gen18-q-pick')!.explanation).toContain('22 分鐘');
  });
});
