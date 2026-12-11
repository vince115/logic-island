import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { curriculum, lessons } from '@/content/curriculum';
import { CASE_STAGES_BUILT, dsyFromBlueprint, MODEL_STAGES_BUILT, UX_SHAPES, uxFromBlueprint, WEB_STAGES_BUILT } from '@/content/curriculum/lessons';
import { ISLAND_IDS, ISLAND_PREFIX, PREPARED_ISLAND_IDS, validateCurriculum } from '@/content/curriculum/schema';
import { UNITS } from '@/content/curriculum/units';
import { getIsland } from '@/content/world';
import planning from '@/content/world/planning-data.json';
import { checkCaseAnswer } from '@/lib/case/check';
import { resolveScenario } from '@/lib/case/derive';
import { checkModel } from '@/lib/model/check';
import { validateTerminalLessonsFirst } from './support/terminal-replays';

/*
 * UX-1 (2026-12-11, batch 92, docs/curriculum/UX0_UX_RESEARCH_CAPABILITY.md and UX_RESEARCH_ISLAND.md): the ux-research
 * island (UX 研究島) joins ISLAND_IDS between ui-design and interaction-design with UX01–UX04, on case-analysis alone;
 * UX02 adds model-diagram's BPMN (MD2) beside its cases, as MIS04 does. No capability, activity or engine stage is added.
 * UX-2 (2026-12-11, batch 97): + UX05–UX09, case-analysis alone (UX05 and UX09 with CA7 and CA8: tables and charts).
 */
// The whole-curriculum check below reuses each terminal lesson's replay (SRV-5's pattern, CI's 5 s per test).
validateTerminalLessonsFirst();
const blueprint = (id: string) => planning.plannedLessons.find(l => l.lessonId === id)!;
const IDS = ['UX01', 'UX02', 'UX03', 'UX04', 'UX05', 'UX06', 'UX07', 'UX08', 'UX09'] as const;

describe('registration: the ux-research island (UX-1)', () => {
  it('is a curriculum island between ui-design and interaction-design with the UX prefix and its units; nothing is prepared; its world island is open', () => {
    expect(PREPARED_ISLAND_IDS).toEqual([]);
    expect(ISLAND_IDS.slice(ISLAND_IDS.indexOf('ui-design'), ISLAND_IDS.indexOf('web-foundations'))).toEqual(['ui-design', 'ux-research', 'interaction-design', 'design-systems']);
    expect(ISLAND_PREFIX['ux-research']).toBe('UX');
    expect(UNITS['ux-research'].map(u => [u.title, u.lessonIds])).toEqual([['體驗、流程與研究計畫', ['UX01', 'UX02', 'UX03']], ['質性與量化研究', ['UX04', 'UX05', 'UX06']],
      ['研究整理與呈現', ['UX07', 'UX08', 'UX09']]]);
    expect(curriculum.islands.map(i => i.id)).toEqual([...ISLAND_IDS]);
    expect(getIsland('ux-research')).toMatchObject({ regionId: 'design', order: 2, status: 'available', mapState: 'planned', lessonCount: 15, entryPoints: [
      { id: 'curriculum', target: '/curriculum#island-ux-research' }, { id: 'first-lesson', target: '/curriculum/ux-and-usability' }] });
  });
  it('is recorded in island-capabilities.json as missing until MD7 is built (UX10 waits for it)', () => {
    const data = JSON.parse(readFileSync('docs/curriculum/data/island-capabilities.json', 'utf8')) as { islands: Record<string, { status: string; note?: string }> };
    expect(data.islands['ux-research'].status).toBe('missing');
    for (const word of [/UX-1/, /UX-2/, /UX05–UX09/, /MD7/]) expect(data.islands['ux-research'].note).toMatch(word);
  });
});

describe('uxFromBlueprint (UX_SHAPES)', () => {
  it('maps UX01–UX09 only, each matching the blueprint activity, on built stages, all the case-analysis activity with no panel', () => {
    expect(Object.keys(UX_SHAPES)).toEqual([...IDS]);
    expect(Object.entries(UX_SHAPES).map(([id, s]) => [id, s.blueprint, s.capabilities, s.stages.join(' ')])).toEqual([
      ['UX01', 'case-study-board', ['case-analysis'], 'CA1 CA2'], ['UX02', 'process-model', ['case-analysis', 'model-diagram'], 'CA1 CA2 MD1 MD2'],
      ['UX03', 'requirements-board', ['case-analysis'], 'CA1 CA2'], ['UX04', 'case-study-board', ['case-analysis'], 'CA1 CA2'],
      ['UX05', 'data-explorer', ['case-analysis'], 'CA1 CA2 CA7 CA8'], ['UX06', 'case-study-board', ['case-analysis'], 'CA1 CA2'],
      ['UX07', 'case-study-board', ['case-analysis'], 'CA1 CA2'], ['UX08', 'requirements-board', ['case-analysis'], 'CA1 CA2'],
      ['UX09', 'process-model', ['case-analysis'], 'CA1 CA2 CA7 CA8']]);
    for (const [id, s] of Object.entries(UX_SHAPES)) {
      expect(s.blueprint, id).toBe(blueprint(id).activity);
      expect([s.activity, s.visualization, s.modes], id).toEqual(['case-analysis', 'none', []]);
      for (const stage of s.stages) expect([...CASE_STAGES_BUILT, ...MODEL_STAGES_BUILT, ...WEB_STAGES_BUILT], `${id} ${stage}`).toContain(stage);
    }
  });
  it('builds each lesson from the blueprint: titles, objectives, concepts and prerequisites come from planning-data', () => {
    for (const id of IDS) {
      const b = blueprint(id);
      expect(uxFromBlueprint(id, 's', 45), id).toMatchObject({ slug: b.slug, title: b.title, summary: 's', minutes: 45, objectives: b.learningObjectives, concepts: b.concepts,
        difficulty: id <= 'UX04' ? 'Beginner' : 'Intermediate', prerequisites: b.prerequisites, recommended: b.recommended, apcs: ['none'], activity: 'case-analysis', status: 'complete', version: '1.0.0', blueprintId: id });
    }
  });
  it('refuses lessons of other islands, a lesson with no row yet and a stage that is not built', () => {
    expect(() => uxFromBlueprint('UI01', 's', 45)).toThrow('UI01 is not a UX research lesson of the blueprint');
    expect(() => dsyFromBlueprint('UX01', 's', 45)).toThrow('UX01 is not a design systems lesson of the blueprint');
    for (const id of ['UX10', 'UX15']) expect(() => uxFromBlueprint(id, 's', 45), id).toThrow(`${id}: no ux-research lesson shape`);
    const rows = UX_SHAPES as Record<string, (typeof UX_SHAPES)[string]>, ux02 = rows.UX02;
    try {
      // MD9 is no planned stage, so a new engine stage never breaks this test.
      rows.UX02 = { ...ux02, stages: ['MD2', 'MD9'] };
      expect(() => uxFromBlueprint('UX02', 's', 45)).toThrow('UX02: the model-diagram stage MD9 is not built yet (the lesson needs MD2, MD9)');
    } finally { rows.UX02 = ux02; }
  });
});

describe('the ux-research island: published from UX-1', () => {
  it('publishes UX01–UX09 in id order and in its units, as their UX_SHAPES rows say; the curriculum is valid', () => {
    const ux = lessons.filter(l => l.islandId === 'ux-research');
    expect(ux.map(l => [l.lessonId, l.lessonStatus])).toEqual(IDS.map(id => [id, 'complete']));
    expect(ux.map(l => l.lessonId)).toEqual(UNITS['ux-research'].flatMap(u => u.lessonIds));
    for (const l of ux) {
      const s = UX_SHAPES[l.lessonId], c = curriculum.contents[l.lessonId]!;
      expect([l.activity, l.capabilities, l.visualizationType, l.supportedLanguages], l.lessonId).toEqual([s.activity, s.capabilities, s.visualization, []]);
      expect([!!c.cases, !!c.models, !!c.webCode], l.lessonId).toEqual([true, s.capabilities.includes('model-diagram'), false]);
      expect(c.quiz.length, l.lessonId).toBe(9);
    }
    expect(IDS.map(id => curriculum.contents[id]!.cases!.exercises.map(e => e.kind))).toEqual([
      ['classify', 'decision-table', 'classify', 'classify', 'matrix'], ['classify', 'order', 'table', 'decision-table'],
      ['classify', 'decision-table', 'choice', 'order', 'classify'], ['classify', 'order', 'decision-table', 'classify', 'classify'],
      ['classify', 'decision-table', 'table', 'table', 'classify'], ['order', 'decision-table', 'classify', 'classify', 'classify'],
      ['classify', 'classify', 'table', 'decision-table', 'classify'], ['classify', 'classify', 'decision-table', 'matrix', 'classify'],
      ['classify', 'classify', 'table', 'classify', 'decision-table']]);
    expect(validateCurriculum(curriculum)).toEqual([]);
  });
  it('UX01\'s matrix names its columns by what they assume, and a check never names the cell an answer belongs in', () => {
    const { cases } = curriculum.contents.UX01!, x = cases!.exercises[4];
    if (x.kind !== 'matrix') throw new Error('UX01 ends with a matrix');
    for (const c of x.columns) expect(c.label, c.id).toMatch(new RegExp(`^${c.id} .{4,}`));
    const s = resolveScenario(cases!.scenarios.find(y => y.id === x.scenario)!);
    const tries = [{}, ...x.mistakes!.map(m => m.answer as Record<string, string>)];
    for (const answer of tries) {
      const { ok, failures } = checkCaseAnswer(x, s, answer);
      expect(ok).toBe(false);
      for (const f of failures) expect(f.rule, f.message).toBe('matrix.count');
      for (const f of failures.filter(f => x.rows.some(r => r.id === f.key))) for (const c of x.columns) expect(f.message, f.key).not.toContain(c.label);
    }
    expect(checkCaseAnswer(x, s, x.reference)).toEqual({ ok: true, failures: [] });
  });
  it('UX02 draws the design process in BPMN: the two lanes are given, the answer is not, and every lane the statement names is checked', () => {
    const [x] = curriculum.contents.UX02!.models!.exercises;
    expect([x.kind, x.solution.notation, x.checks.length]).toEqual(['build', 'bpmn', 11]);
    const text = JSON.stringify(x.starter);
    for (const lane of ['研究員', '設計師']) expect(text).toContain(lane);
    for (const task of ['訪談與觀察使用者', '定義要解決的問題', '製作或修改原型', '進行可用性測試', '交付設計規格']) expect(text, task).not.toContain(task);
    // UX-1's review added R11: the statement puts this task in the researcher's lane, and nothing checked it.
    expect(x.checks.filter(c => c.check === 'node' && c.kind === 'task').map(c => c.check === 'node' ? [c.name, c.in] : [])).toEqual([
      ['訪談與觀察使用者', '研究員'], ['製作或修改原型', '設計師'], ['進行可用性測試', '研究員'], ['交付設計規格', '設計師'], ['定義要解決的問題', '研究員']]);
    const d = x.solution, designer = d.groups!.find(g => g.name === '設計師')!.id;
    const moved = { ...d, nodes: d.nodes.map(n => n.name === '定義要解決的問題' ? { ...n, in: designer } : n) };
    expect(checkModel(x, d).ok).toBe(true);
    expect(checkModel(x, moved).failures.map(f => f.rule)).toEqual(['R11']);
  });
  it('UX03 teaches data protection as principles: not legal advice, with its scope, its source and the date it was read (UX0 §6 R2)', () => {
    const notes = curriculum.contents.UX03!.sections.flatMap(s => s.blocks).flatMap(b => b.type === 'callout' && b.title === '本節的範圍' ? [b.text] : []);
    expect(notes).toHaveLength(1);
    for (const word of ['不是法律意見', '以臺灣為背景的教學示例', '全國法規資料庫', '內容檢視日期：2026-12-11']) expect(notes[0], word).toContain(word);
  });
  it('UX-2 teaches descriptive statistics only, and says what the data cannot (UX0 §6 R3)', () => {
    for (const id of ['UX05', 'UX07', 'UX09'] as const) expect(JSON.stringify(curriculum.contents[id]), id).not.toMatch(/信賴區間|顯著水準|顯著性|p 值|假設檢定/);
    const text = (id: (typeof IDS)[number]) => JSON.stringify(curriculum.contents[id]!.sections);
    for (const word of ['抽樣誤差', '回收率', '不等於因果']) expect(text('UX05'), word).toContain(word);
    expect(text('UX07')).toContain('不是用來推算比例');
    expect(text('UX09')).toContain('它不是用儀器測出來的情緒');
  });
  it('UX-2 marks its made-up data, and its lessons do not state the numbers their exercises compute', () => {
    for (const id of ['UX05', 'UX06', 'UX07', 'UX08', 'UX09'] as const) expect(JSON.stringify(curriculum.contents[id]), id).toContain('示意');
    const told = (id: (typeof IDS)[number]) => JSON.stringify([curriculum.contents[id]!.motivation, curriculum.contents[id]!.sections, curriculum.contents[id]!.cases!.exercises.map(e => [e.statement, e.hints])]);
    for (const value of ['37.5', '26.7', '13.3', '76.0']) expect(told('UX05'), value).not.toContain(value);
    for (const value of ['2.9 分', '3.0 分']) expect(told('UX09'), value).not.toContain(value);
  });
  it('UX09\'s journey map is a table and a line chart, not a drawing (UX0 §4 D2); the average at 報名 hides two opposite experiences', () => {
    const { cases, models } = curriculum.contents.UX09!;
    expect(models).toBeUndefined();
    const s = resolveScenario(cases!.scenarios.find(x => x.id === 'ux09-scores')!);
    expect(s.charts!.map(c => [c.kind, c.series])).toEqual([['line', ['正取平均', '候補平均']]]);
    const e = cases!.exercises.find(x => x.id === 'ux09-x-curve')!;
    expect(checkCaseAnswer(e, s, { avg: '2.9', low1: '等待', low2: '繳費', gap: '報名' })).toEqual({ ok: true, failures: [] });
    // The waitlisted parents' lowest stage is not the lowest of all ten.
    expect(checkCaseAnswer(e, s, { avg: '2.9', low1: '報名', low2: '等待', gap: '報名' }).ok).toBe(false);
  });
});
