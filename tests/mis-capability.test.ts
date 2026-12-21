import { describe, expect, it } from 'vitest';
import { curriculum, getLessonBySlug, lessons } from '@/content/curriculum';
import { CASE_STAGES_BUILT, cicdFromBlueprint, kubeFromBlueprint, llmFromBlueprint, MIS_SHAPES, misFromBlueprint, MODEL_STAGES_BUILT, saFromBlueprint } from '@/content/curriculum/lessons';
import { CASE_ACTIVITIES, ISLAND_IDS, ISLAND_PREFIX, LESSON_ACTIVITIES, LESSON_CAPABILITIES, PREPARED_ISLAND_IDS, validateContent, validateCurriculum, type LessonContent, type LessonMeta } from '@/content/curriculum/schema';
import { UNITS } from '@/content/curriculum/units';
import { cardName } from '@/lib/case/check';
import { getIsland } from '@/content/world';
import { getActivity } from '@/content/world/activities';
import { lessonsOfIsland } from '@/content/world/catalog';
import planning from '@/content/world/planning-data.json';
import { publishProblems } from '@/lib/curriculum/publish-gate';
import { caseLesson } from './support/case-fixture';
import { misLesson, misMeta as fixtureMeta } from './support/case-mis-fixture';
import { onIslands, validateOwnLessons } from './support/validate-lessons';

/*
 * MIS-0 (docs/curriculum/MIS0_CASE_ANALYSIS_CAPABILITY.md §3, §4.4): the information-systems island (管理資訊系統島)
 * prepared for authoring on the existing case-analysis capability, with no new capability, activity or engine stage,
 * and the per-lesson mapping MIS_SHAPES (MIS01–MIS03: built stages only, no product owner's decision). MIS04 and MIS05
 * wait for the decision on teaching MIS04's process models without drawings (§9.1, item 1), MIS06 on for CA7–CA11 too.
 * The case-analysis engine is tests/case-analysis.test.ts; SA's use of it is tests/sa-capability.test.ts. MIS-1
 * (2026-12-04) moved the island to ISLAND_IDS (after systems-analysis) with MIS01–MIS03, every MIS_SHAPES row. MIS-2
 * (2026-12-06) mapped and published MIS04 (step tables, the product owner's decision, §9.1a) and MIS05. MIS-3a
 * (2026-12-06, §14) built the engine stages CA7, CA8 and CA9, registered kpi-dashboard on case-analysis and mapped
 * MIS06–MIS09 (no lesson written: an engine-only batch). MIS-4a (2026-12-09, §16) built CA10 (the supply-chain run) and
 * the SQL dataset warehouse, and mapped MIS10–MIS14 (no lesson written: an engine-only batch); MIS15 on wait for CA11.
 */
const blueprint = (id: string) => planning.plannedLessons.find(l => l.lessonId === id)!;
/** An MIS lesson as a writer would declare it, from misFromBlueprint. */
const misMeta = (id: string): LessonMeta => {
  const o = misFromBlueprint(id, '以示意的組織說明資訊系統（測試用大綱）。', 45);
  return { lessonId: id as LessonMeta['lessonId'], islandId: 'information-systems', slug: o.slug, title: o.title, summary: o.summary, learningObjectives: o.objectives,
    difficulty: o.difficulty, estimatedMinutes: o.minutes, prerequisites: o.prerequisites, concepts: o.concepts, apcsRelevance: o.apcs, supportedLanguages: [],
    visualizationType: o.visualization, lessonStatus: 'complete', version: '1.0.0', capabilities: o.capabilities, activity: o.activity,
    ...(o.recommended?.length ? { recommended: o.recommended } : {}) };
};

validateOwnLessons(onIslands('information-systems'));

describe('registration: the information-systems island on the case-analysis capability', () => {
  it('is a curriculum island after systems-analysis with the MIS prefix (prepared in MIS-0, moved to ISLAND_IDS in MIS-1)', () => {
    // MIS-1: the island is the last of the cs region (PL, DB, CN, SA, MIS); UI-0c then prepared ui-design, which UI-1 published;
    // IXD-0 prepared interaction-design, which IXD-1a published.
    expect(PREPARED_ISLAND_IDS).toEqual([]);
    expect(ISLAND_IDS).toContain('information-systems');
    expect(ISLAND_IDS.indexOf('information-systems')).toBe(ISLAND_IDS.indexOf('systems-analysis') + 1);
    expect(ISLAND_PREFIX['information-systems']).toBe('MIS');
    expect(curriculum.islands.map(i => i.id)).toContain('information-systems');
  });
  it('adds no capability and only the kpi-dashboard activity (with CA8, MIS-3a): model-diagram is SA\'s (MD1, MD2), and MIS04 and MIS08 use it from 1.1.0 (MIS-BPMN)', () => {
    expect(LESSON_CAPABILITIES).toContain('case-analysis');
    // MD1 registered model-diagram for SA06 (the use-case notation); MD2 built BPMN, which MIS04 and MIS08 take in their
    // 1.1.0 (MIS-BPMN, the † of §9.1a): they are the only MIS rows that name model-diagram or an MD stage, both MD1 and MD2.
    expect(LESSON_CAPABILITIES).toContain('model-diagram');
    expect(MODEL_STAGES_BUILT).toEqual(['MD1', 'MD2', 'MD3', 'MD4', 'MD5', 'MD6', 'MD7']);
    const modelRows = Object.entries(MIS_SHAPES).filter(([, shape]) => [...shape.capabilities, ...shape.stages].some(x => /^(model-diagram|MD\d)$/.test(x)));
    expect(modelRows.map(([id, shape]) => [id, shape.capabilities, shape.stages.filter(x => x.startsWith('MD'))])).toEqual([
      ['MIS04', ['case-analysis', 'model-diagram'], ['MD1', 'MD2']], ['MIS08', ['case-analysis', 'model-diagram'], ['MD1', 'MD2']]]);
    // MIS-3a: kpi-dashboard is registered with CA8 (§4.3), bound to case-analysis.
    expect(CASE_ACTIVITIES).toEqual(['case-analysis', 'requirements-board', 'kpi-dashboard']);
    expect(LESSON_ACTIVITIES).toContain('kpi-dashboard');
    // The other blueprint names of the MIS lessons stay unregistered (§4.3).
    for (const a of ['case-study-board', 'decision-simulation']) expect(LESSON_ACTIVITIES, a).not.toContain(a);
    // ENG-ML1a registered data-explorer on ml-explorer, the machine-learning island's; MIS06 stays a case-analysis lesson.
    expect(MIS_SHAPES.MIS06.activity).toBe('case-analysis');
    // MD2 registered process-model on model-diagram (SA07's); MIS04 and MIS08 keep the case-analysis activity.
    expect(LESSON_ACTIVITIES).toContain('process-model');
    for (const id of ['MIS04', 'MIS08']) expect(MIS_SHAPES[id].activity, id).toBe('case-analysis');
    // MIS-3a: CA7, CA8 and CA9 are built, and UI-3 built CA4 (the contrast query); MIS-4a: CA10 (the supply-chain run);
    // MIS-4b: CA11 (portfolios, several cash flows). CA5 (SA's name) is not; CA6 (SA17's schedules) is.
    expect(CASE_STAGES_BUILT).toEqual(['CA1', 'CA2', 'CA3', 'CA4', 'CA6', 'CA7', 'CA8', 'CA9', 'CA10', 'CA11']);
    expect(CASE_STAGES_BUILT).not.toContain('CA5');
  });
  it('lets an MIS lesson be written and validated, and accepts it in the curriculum now that the island is in ISLAND_IDS', () => {
    const meta = misMeta('MIS01'), content: LessonContent = { ...caseLesson(), lessonId: 'MIS01' };
    expect(validateContent(meta, content, curriculum.visualizations)).toEqual([]);
    expect(publishProblems(meta, content)).toEqual([]);
    // MIS-0 rejected it only because the island was prepared, not a curriculum island; MIS-1 moved the island to
    // ISLAND_IDS, so the lesson has no problem of its own (the islands left without lessons are reported by island).
    const f01 = curriculum.lessons.find(l => l.lessonId === 'F01')!;
    const problems = validateCurriculum({ ...curriculum, lessons: [f01, meta], contents: { F01: curriculum.contents.F01, MIS01: content } });
    expect(problems.filter(p => p.startsWith('MIS01'))).toEqual([]);
    expect(problems.filter(p => p.includes('is prepared for authoring'))).toEqual([]);
  });
});

describe('misFromBlueprint (MIS_SHAPES)', () => {
  it('maps MIS01–MIS20 (MIS-2 added MIS04 and MIS05, MIS-3a MIS06–MIS09, MIS-4a MIS10–MIS14, MIS-4a of 2026-12-12 MIS15–MIS16, MIS-4b of 2026-12-12 MIS17–MIS19, MIS-5 MIS20), each matching the blueprint activity', () => {
    expect(Object.keys(MIS_SHAPES)).toEqual(['MIS01', 'MIS02', 'MIS03', 'MIS04', 'MIS05', 'MIS06', 'MIS07', 'MIS08', 'MIS09', 'MIS10', 'MIS11', 'MIS12', 'MIS13', 'MIS14', 'MIS15', 'MIS16', 'MIS17', 'MIS18', 'MIS19', 'MIS20']);
    for (const [id, s] of Object.entries(MIS_SHAPES)) expect(s.blueprint, id).toBe(blueprint(id).activity);
  });
  it('maps every row as planned (asserted one by one)', () => {
    const row = (id: string) => { const s = MIS_SHAPES[id]; return [s.blueprint, s.activity, s.capabilities, s.optional ?? [], s.visualization, s.stages.join(' ')]; };
    expect(row('MIS01')).toEqual(['case-study-board', 'case-analysis', ['case-analysis'], [], 'none', 'CA1']);
    expect(row('MIS02')).toEqual(['case-study-board', 'case-analysis', ['case-analysis'], [], 'none', 'CA1']);
    expect(row('MIS03')).toEqual(['decision-simulation', 'case-analysis', ['case-analysis'], [], 'none', 'CA1 CA2']);
    // MIS-2: MIS04 is taught with step tables (the product owner's decision, MIS0 §9.1a). MIS-BPMN (1.1.0): + model-diagram
    // (MD1, MD2) for its BPMN diagrams; the activity stays case-analysis.
    expect(row('MIS04')).toEqual(['process-model', 'case-analysis', ['case-analysis', 'model-diagram'], [], 'none', 'CA1 CA2 MD1 MD2']);
    expect(row('MIS05')).toEqual(['cost-calculator', 'case-analysis', ['case-analysis'], [], 'none', 'CA1 CA2']);
    // MIS-3a (§3.1): data quality on CA7 and CA9; the dashboards on kpi-dashboard with CA7 and CA8; MIS08's ERP processes
    // as step tables like MIS04 (BPMN waits for MD2, no optional capability yet); MIS09's RFM segments add CA2.
    expect(row('MIS06')).toEqual(['data-explorer', 'case-analysis', ['case-analysis'], [], 'none', 'CA1 CA7 CA9']);
    expect(row('MIS07')).toEqual(['kpi-dashboard', 'kpi-dashboard', ['case-analysis'], [], 'none', 'CA1 CA7 CA8']);
    // MIS-BPMN (1.1.0): MIS08 adds BPMN as MIS04 does.
    expect(row('MIS08')).toEqual(['process-model', 'case-analysis', ['case-analysis', 'model-diagram'], [], 'none', 'CA1 CA2 MD1 MD2']);
    expect(row('MIS09')).toEqual(['kpi-dashboard', 'kpi-dashboard', ['case-analysis'], [], 'none', 'CA1 CA2 CA7 CA8']);
    // MIS-4a (§3.1): the supply-chain run on CA10 (its summary charted with CA8, safety stock with CA7); MIS11 on the
    // database island's sql and er-diagram with the warehouse dataset (not an engine stage; case-analysis is not paired
    // with sql, §9.1 item 2); BI dashboards; DSS on decision tables and derived columns; IT governance on CA7.
    expect(row('MIS10')).toEqual(['decision-simulation', 'case-analysis', ['case-analysis'], [], 'none', 'CA1 CA7 CA8 CA10']);
    expect(row('MIS11')).toEqual(['sql-playground', 'sql-playground', ['sql', 'er-diagram'], [], 'none', '']);
    expect(row('MIS12')).toEqual(['kpi-dashboard', 'kpi-dashboard', ['case-analysis'], [], 'none', 'CA1 CA7 CA8']);
    expect(row('MIS13')).toEqual(['decision-simulation', 'case-analysis', ['case-analysis'], [], 'none', 'CA1 CA2 CA7']);
    expect(row('MIS14')).toEqual(['case-study-board', 'case-analysis', ['case-analysis'], [], 'none', 'CA1 CA7']);
    // MIS-4a of 2026-12-12 (MIS0 §19): information security on a CA2 risk matrix, CA7 SLE, ALE and net benefit, CA8 the
    // grid; privacy, ethics and regulation on CA1 and CA2. Neither needs CA11.
    expect(row('MIS15')).toEqual(['decision-simulation', 'case-analysis', ['case-analysis'], [], 'none', 'CA1 CA2 CA7 CA8']);
    expect(row('MIS16')).toEqual(['case-study-board', 'case-analysis', ['case-analysis'], [], 'none', 'CA1 CA2']);
    // MIS-4b of 2026-12-12 (MIS0 §21): IT project portfolios (CA3 for each cash flow, CA11's portfolio), digital
    // transformation and the success and failure cases on built stages.
    expect(row('MIS17')).toEqual(['cost-calculator', 'case-analysis', ['case-analysis'], [], 'none', 'CA1 CA2 CA3 CA7 CA11']);
    expect(row('MIS18')).toEqual(['case-study-board', 'case-analysis', ['case-analysis'], [], 'none', 'CA1 CA2 CA7 CA8']);
    expect(row('MIS19')).toEqual(['case-study-board', 'case-analysis', ['case-analysis'], [], 'none', 'CA1 CA7']);
    // MIS-5 (MIS0 §22): the capstone's five stages, as SA20's, on built stages.
    expect(row('MIS20')).toEqual(['challenge-stages', 'challenge-stages', ['case-analysis', 'visualization'], [], 'challenge-stages', 'CA1 CA2 CA3 CA7 CA8 CA11']);
  });
  it('builds MIS01–MIS03 from the blueprint: titles, objectives and prerequisites come from planning-data', () => {
    expect(['MIS01', 'MIS02', 'MIS03'].map(id => [id, misFromBlueprint(id, 's', 45).title, misFromBlueprint(id, 's', 45).prerequisites])).toEqual([
      ['MIS01', '資訊系統與組織', ['F01']], ['MIS02', '資訊系統的類型', ['MIS01']], ['MIS03', '資訊系統策略與競爭優勢', ['MIS01']]]);
    for (const id of Object.keys(MIS_SHAPES)) {
      const b = blueprint(id), o = misFromBlueprint(id, 's', 45);
      expect(o.objectives.length, id).toBeGreaterThanOrEqual(3);
      expect(o, id).toMatchObject({ slug: b.slug, title: b.title, summary: 's', minutes: 45, objectives: b.learningObjectives, concepts: b.concepts, difficulty: b.difficulty,
        prerequisites: b.prerequisites, recommended: b.recommended, apcs: ['none'], activity: MIS_SHAPES[id].activity, capabilities: [...MIS_SHAPES[id].capabilities], visualization: MIS_SHAPES[id].visualization,
        status: 'complete', version: '1.0.0', blueprintId: id });
    }
    expect(() => misFromBlueprint('MIS01', 's', 45, true)).toThrow('MIS01 has no optional capability');
  });
  it('has a row for every lesson of the blueprint and throws for one without (MIS04 and MIS05 have rows since MIS-2, MIS06–MIS09 since MIS-3a, MIS10–MIS14 since MIS-4a, MIS15–MIS20 since 2026-12-12)', () => {
    expect(misFromBlueprint('MIS04', 's', 45)).toMatchObject({ activity: 'case-analysis', capabilities: ['case-analysis', 'model-diagram'] });
    expect(misFromBlueprint('MIS05', 's', 45)).toMatchObject({ activity: 'case-analysis', capabilities: ['case-analysis'] });
    expect(misFromBlueprint('MIS20', 's', 75)).toMatchObject({ activity: 'challenge-stages', capabilities: ['case-analysis', 'visualization'], visualization: 'challenge-stages', prerequisites: ['MIS18', 'MIS19'] });
    // Every lesson has its row since MIS-5: the message is checked with MIS20's row taken out for a moment.
    const rows = MIS_SHAPES as Record<string, (typeof MIS_SHAPES)[string]>, capstone = rows.MIS20;
    try { delete rows.MIS20; expect(() => misFromBlueprint('MIS20', 's', 45)).toThrow('MIS20: no information-systems lesson shape for the blueprint activity challenge-stages'); } finally { rows.MIS20 = capstone; }
  });
  it('builds MIS06–MIS09 now that CA7, CA8 and CA9 are built (MIS-3a): titles and prerequisites from planning-data, kpi-dashboard for the dashboards', () => {
    expect(['MIS06', 'MIS07', 'MIS08', 'MIS09'].map(id => { const o = misFromBlueprint(id, 's', 50); return [id, o.title, o.activity, o.capabilities, o.prerequisites]; })).toEqual([
      ['MIS06', '資料治理與資料品質', 'case-analysis', ['case-analysis'], ['MIS02', 'DB01']],
      ['MIS07', '電子商務與數位平台', 'kpi-dashboard', ['case-analysis'], ['MIS03']],
      ['MIS08', '企業資源規劃 ERP', 'case-analysis', ['case-analysis', 'model-diagram'], ['MIS04']],
      ['MIS09', '顧客關係管理 CRM', 'kpi-dashboard', ['case-analysis'], ['MIS08']],
    ]);
    for (const id of ['MIS06', 'MIS07', 'MIS08', 'MIS09']) expect(() => misFromBlueprint(id, 's', 50, true), id).toThrow(`${id} has no optional capability`);
  });
  it('builds MIS10–MIS14 now that CA10 and the warehouse dataset are built (MIS-4a): MIS11 on sql and er-diagram, the others on case-analysis', () => {
    expect(['MIS10', 'MIS11', 'MIS12', 'MIS13', 'MIS14'].map(id => { const o = misFromBlueprint(id, 's', 55); return [id, o.title, o.activity, o.capabilities, o.prerequisites, o.recommended]; })).toEqual([
      ['MIS10', '供應鏈管理 SCM', 'case-analysis', ['case-analysis'], ['MIS08'], []],
      ['MIS11', '資料倉儲與 OLAP', 'sql-playground', ['sql', 'er-diagram'], ['MIS06', 'DB03'], ['DB08', 'DB10']],
      ['MIS12', '商業智慧', 'kpi-dashboard', ['case-analysis'], ['MIS11'], ['MIS07']],
      ['MIS13', '決策支援系統', 'case-analysis', ['case-analysis'], ['MIS12'], []],
      ['MIS14', 'IT 治理', 'case-analysis', ['case-analysis'], ['MIS03', 'MIS05'], []],
    ]);
    for (const id of ['MIS10', 'MIS11', 'MIS12', 'MIS13', 'MIS14']) expect(() => misFromBlueprint(id, 's', 55, true), id).toThrow(`${id} has no optional capability`);
  });
  it('builds MIS15–MIS16 on built stages (MIS-4a of 2026-12-12, MIS0 §19): titles, prerequisites and recommendations from planning-data', () => {
    expect(['MIS15', 'MIS16'].map(id => { const o = misFromBlueprint(id, 's', 55); return [id, o.title, o.activity, o.capabilities, o.difficulty, o.prerequisites, o.recommended]; })).toEqual([
      ['MIS15', '資訊安全管理與風險', 'case-analysis', ['case-analysis'], 'Advanced', ['MIS14'], ['CN18']],
      ['MIS16', '資訊倫理、隱私與法規', 'case-analysis', ['case-analysis'], 'Intermediate', ['MIS06'], ['MIS15']],
    ]);
    for (const id of ['MIS15', 'MIS16']) expect(() => misFromBlueprint(id, 's', 55, true), id).toThrow(`${id} has no optional capability`);
  });
  it('builds MIS17–MIS19 now that CA11 is built (MIS-4b of 2026-12-12, MIS0 §21): titles, prerequisites and recommendations from planning-data', () => {
    expect(['MIS17', 'MIS18', 'MIS19'].map(id => { const o = misFromBlueprint(id, 's', 55); return [id, o.title, o.activity, o.capabilities, o.difficulty, o.prerequisites, o.recommended]; })).toEqual([
      ['MIS17', 'IT 專案組合與投資評估', 'case-analysis', ['case-analysis'], 'Advanced', ['MIS14'], ['SA03', 'SA17']],
      ['MIS18', '數位轉型', 'case-analysis', ['case-analysis'], 'Advanced', ['MIS03', 'MIS04'], ['MIS12', 'MIS07']],
      ['MIS19', '資訊系統成敗個案分析', 'case-analysis', ['case-analysis'], 'Advanced', ['MIS17'], ['MIS08', 'SA01']],
    ]);
    for (const id of ['MIS17', 'MIS18', 'MIS19']) expect(() => misFromBlueprint(id, 's', 55, true), id).toThrow(`${id} has no optional capability`);
  });
  it('registers kpi-dashboard on case-analysis, implemented since MIS-3 (MIS07, MIS09 and, since MIS-4b, MIS12: complete lessons, name it)', () => {
    // MIS-3a registered it planned; MIS-3 published MIS07 and MIS09, so it is implemented with its text equivalent.
    expect(getActivity('kpi-dashboard')).toMatchObject({ availability: 'implemented', version: '1.0.0', subjects: ['information-systems', 'cloud-infrastructure'], tier: 'T1' });
    // CLD-5: and CLD13, the cloud island's cost lesson, on the same case-analysis boards.
    expect(lessons.filter(l => l.activity === 'kpi-dashboard').map(l => [l.lessonId, l.lessonStatus])).toEqual([['MIS07', 'complete'], ['MIS09', 'complete'], ['MIS12', 'complete'], ['CLD13', 'complete']]);
    expect(getActivity('kpi-dashboard')!.accessibility.textAlternative).toMatch(/^每張圖都有等效的表格/);
    // A kpi-dashboard lesson needs case-analysis (one lesson at a time, its own content only, as sa-capability checks it).
    expect(fixtureMeta().activity).toBe('kpi-dashboard');
    const db01 = validateCurriculum({ ...curriculum, lessons: curriculum.lessons.filter(l => l.lessonId === 'DB01').map(l => ({ ...l, activity: 'kpi-dashboard' as const })),
      contents: { DB01: curriculum.contents.DB01 } }).filter(p => p.startsWith('DB01'));
    expect(db01).toContain('DB01: activity kpi-dashboard needs the case-analysis capability');
  });
  it('passes the CA7–CA9 fixture lesson (an MIS07-shaped kpi-dashboard lesson, never published: MIS07 is its own lesson since MIS-3) through validateContent and the publish gate', () => {
    const meta = fixtureMeta(), content = misLesson();
    expect(validateContent(meta, content, curriculum.visualizations)).toEqual([]);
    expect(publishProblems(meta, content)).toEqual([]);
    expect(new Set(content.cases!.exercises.map(e => e.kind))).toEqual(new Set(['field', 'number', 'table', 'matrix', 'rules']));
    // MIS-3 published MIS07 with its own scenarios; none of the fixture's is in the curriculum.
    const fixtureIds = new Set(content.cases!.scenarios.map(s => s.id));
    expect(curriculum.contents.MIS07!.cases!.scenarios.map(s => s.id).every(id => id.startsWith('mis07-'))).toBe(true);
    expect(Object.values(curriculum.contents).flatMap(c => c?.cases?.scenarios ?? []).filter(s => fixtureIds.has(s.id))).toEqual([]);
  });
  it('throws for a stage that is not built, a two-digit one included, and for an activity that is not registered', () => {
    // Rows the design plans (§3.1), added for this test only.
    const rows = MIS_SHAPES as Record<string, (typeof MIS_SHAPES)[string]>, saved = { ...rows };
    try {
      // MIS-3a built CA7–CA9 and UI-3 built CA4, so a row needing CA5 (SA's, not built) stands in for MIS-0's CA7 case.
      rows.MIS06 = { blueprint: 'data-explorer', activity: 'case-analysis', capabilities: ['case-analysis'], visualization: 'none', stages: ['CA1', 'CA5', 'CA9'] };
      expect(() => misFromBlueprint('MIS06', 's', 45)).toThrow('MIS06: the case-analysis stage CA5 is not built yet (the lesson needs CA1, CA5, CA9)');
      // MIS-4a built CA10 and MIS-4b CA11, so a row needing CA12 (planned nowhere) is the two-digit stage that is not built.
      rows.MIS15 = { blueprint: 'decision-simulation', activity: 'case-analysis', capabilities: ['case-analysis'], visualization: 'none', stages: ['CA1', 'CA2', 'CA12'] };
      expect(() => misFromBlueprint('MIS15', 's', 45)).toThrow('MIS15: the case-analysis stage CA12 is not built yet (the lesson needs CA1, CA2, CA12)');
      // MD2–MD6 are built (2026-12-09, 2026-12-11, 2026-12-12); a model-diagram stage after them is not.
      rows.MIS08 = { blueprint: 'process-model', activity: 'case-analysis', capabilities: ['case-analysis'], visualization: 'none', stages: ['CA1', 'MD8'] };
      expect(() => misFromBlueprint('MIS08', 's', 45)).toThrow('MIS08: the model-diagram stage MD8 is not built yet (the lesson needs CA1, MD8)');
      // kpi-dashboard is registered since MIS-3a, and data-explorer since ENG-ML1a; the blueprint's cost-calculator has been registered since AG23 for the agent-explorer.
      rows.MIS06 = { blueprint: 'data-explorer', activity: 'decision-simulation', capabilities: ['case-analysis'], visualization: 'none', stages: ['CA1'] };
      expect(() => misFromBlueprint('MIS06', 's', 45)).toThrow('MIS06: the decision-simulation activity is not registered yet');
      rows.MIS02 = { ...rows.MIS02, stages: ['CA1', 'XY1'] };
      expect(() => misFromBlueprint('MIS02', 's', 45)).toThrow('MIS02: unknown engine stage XY1');
    } finally { for (const id of Object.keys(rows)) delete rows[id]; Object.assign(rows, saved); }
    expect(Object.keys(MIS_SHAPES)).toEqual(['MIS01', 'MIS02', 'MIS03', 'MIS04', 'MIS05', 'MIS06', 'MIS07', 'MIS08', 'MIS09', 'MIS10', 'MIS11', 'MIS12', 'MIS13', 'MIS14', 'MIS15', 'MIS16', 'MIS17', 'MIS18', 'MIS19', 'MIS20']);
  });
  it('refuses lessons of other islands; other builders refuse MIS lessons', () => {
    expect(() => misFromBlueprint('SA01', 's', 45)).toThrow('SA01 is not a management information systems lesson of the blueprint');
    expect(() => misFromBlueprint('DB01', 's', 45)).toThrow(/not a management information systems lesson/);
    expect(() => misFromBlueprint('MIS99', 's', 45)).toThrow(/not a management information systems lesson/);
    expect(() => saFromBlueprint('MIS01', 's', 45)).toThrow(/not a systems analysis and design lesson/);
    expect(() => cicdFromBlueprint('MIS02', 's', 45)).toThrow(/not a DevOps and CI\/CD lesson/);
    expect(() => kubeFromBlueprint('MIS03', 's', 45)).toThrow(/not a Kubernetes and reliability lesson/);
    expect(() => llmFromBlueprint('MIS01', 's', 45)).toThrow(/not a large-language-models or generative-ai lesson/);
  });
});

describe('the information-systems island: prepared in MIS-0, published from MIS-1', () => {
  it('every published case scenario names its cards apart: no two cards share the 24-character name its selects and messages use', () => {
    // MIS-4b: MIS12's first draft had two cards that began with the same 24 characters (the same goal), so two selects
    // of one exercise had the same accessible name; the E2E board walk found it. Checked here on every island's lessons.
    for (const l of lessons) for (const s of curriculum.contents[l.lessonId]?.cases?.scenarios ?? []) {
      const names = (s.cards ?? []).map(c => cardName(s, c.id));
      expect(names.filter((n, i) => names.indexOf(n) !== i), `${l.lessonId} ${s.id}`).toEqual([]);
    }
  });
  it('has MIS01–MIS20 written in id order and in its units, each with its page: the island is complete', () => {
    const written = lessons.filter(l => l.islandId === 'information-systems');
    // MIS-1: MIS01–MIS03, every MIS_SHAPES row. MIS-2: + MIS04–MIS05, every MIS_SHAPES row still. MIS-3a mapped MIS06–MIS09
    // without writing them (an engine-only batch); MIS-3 wrote them: every MIS_SHAPES row is a written lesson again.
    // MIS-4a mapped MIS10–MIS14 without writing them (an engine-only batch); MIS-4b wrote them: every row is a written lesson again.
    // MIS-4a of 2026-12-12 maps and writes MIS15–MIS16 together (no new stage), MIS-4b MIS17–MIS19 (CA11), MIS-5 MIS20: all of them.
    expect(written.map(l => l.lessonId)).toEqual(['MIS01', 'MIS02', 'MIS03', 'MIS04', 'MIS05', 'MIS06', 'MIS07', 'MIS08', 'MIS09', 'MIS10', 'MIS11', 'MIS12', 'MIS13', 'MIS14', 'MIS15', 'MIS16', 'MIS17', 'MIS18', 'MIS19', 'MIS20']);
    expect(Object.keys(MIS_SHAPES)).toEqual(written.map(l => l.lessonId));
    // MIS-1: two units, MIS01–MIS02 and MIS03. MIS-2: + 流程與 IT 基礎建設 (MIS04–MIS05). MIS-3: + 資料治理與資料品質 (MIS06)
    // and 企業系統 (MIS07–MIS09; MIS10 joins it after CA10). MIS-4b: MIS10 joins 企業系統; + 資料倉儲與商業智慧 (MIS11–MIS12),
    // 決策支援 (MIS13) and 治理、風險與法規 (MIS14). MIS-4a of 2026-12-12: MIS15–MIS16 join 治理、風險與法規 (no CA11 needed); MIS-4b: + 投資、轉型與成敗 (MIS17–MIS19); MIS-5: + 綜合專題 (MIS20).
    expect(UNITS['information-systems']).toMatchObject([{ title: '資訊系統與組織', lessonIds: ['MIS01', 'MIS02'] }, { title: '策略與競爭優勢', lessonIds: ['MIS03'] },
      { title: '流程與 IT 基礎建設', lessonIds: ['MIS04', 'MIS05'] }, { title: '資料治理與資料品質', lessonIds: ['MIS06'] },
      { title: '企業系統', lessonIds: ['MIS07', 'MIS08', 'MIS09', 'MIS10'] }, { title: '資料倉儲與商業智慧', lessonIds: ['MIS11', 'MIS12'] },
      { title: '決策支援', lessonIds: ['MIS13'] }, { title: '治理、風險與法規', lessonIds: ['MIS14', 'MIS15', 'MIS16'] },
      { title: '投資、轉型與成敗', lessonIds: ['MIS17', 'MIS18', 'MIS19'] }, { title: '綜合專題', lessonIds: ['MIS20'] }]);
    expect(UNITS['information-systems']).toHaveLength(10);
    expect(UNITS['information-systems'].flatMap(u => u.lessonIds)).toEqual(written.map(l => l.lessonId));
    // Every written lesson has its page, follows its MIS_SHAPES row and the blueprint, and is complete: case-analysis
    // scenarios and exercises, no program tabs; the minutes are MIS-1's, MIS-2's, MIS-3's, MIS-4b's and MIS-4a's and MIS-4b's (2026-12-12). MIS07, MIS09 and MIS12 are
    // kpi-dashboard. MIS11 is the one SQL lesson (sql-playground on the database island's sql and er-diagram, MIS0 §9.1a item 2):
    // SQL and ER content on the warehouse dataset, no cases (tests/curriculum-sql.test.ts and curriculum-db.test.ts check them).
    // MIS-BPMN: MIS04 and MIS08 are 1.1.0 with model-diagram and their BPMN models; every other row is as it was.
    for (const l of written) expect(getLessonBySlug(l.slug)?.lessonId, l.slug).toBe(l.lessonId);
    expect(written.map(l => [l.lessonId, l.slug, l.title, l.capabilities, l.activity, l.visualizationType, l.supportedLanguages, l.lessonStatus, l.version, l.estimatedMinutes, l.prerequisites, !!curriculum.contents[l.lessonId]?.cases, !!curriculum.contents[l.lessonId]?.models])).toEqual([
      ['MIS01', 'information-systems-in-organizations', '資訊系統與組織', ['case-analysis'], 'case-analysis', 'none', [], 'complete', '1.0.0', 45, ['F01'], true, false],
      ['MIS02', 'types-of-information-systems', '資訊系統的類型', ['case-analysis'], 'case-analysis', 'none', [], 'complete', '1.0.0', 50, ['MIS01'], true, false],
      ['MIS03', 'is-strategy-and-competitive-advantage', '資訊系統策略與競爭優勢', ['case-analysis'], 'case-analysis', 'none', [], 'complete', '1.0.0', 55, ['MIS01'], true, false],
      ['MIS04', 'business-process-management', '業務流程管理與改善', ['case-analysis', 'model-diagram'], 'case-analysis', 'none', [], 'complete', '1.1.0', 55, ['MIS01'], true, true],
      ['MIS05', 'it-infrastructure-and-cloud-services', 'IT 基礎建設與雲端服務', ['case-analysis'], 'case-analysis', 'none', [], 'complete', '1.0.0', 60, ['MIS02'], true, false],
      ['MIS06', 'data-governance-and-quality', '資料治理與資料品質', ['case-analysis'], 'case-analysis', 'none', [], 'complete', '1.0.0', 55, ['MIS02', 'DB01'], true, false],
      ['MIS07', 'e-commerce-and-digital-platforms', '電子商務與數位平台', ['case-analysis'], 'kpi-dashboard', 'none', [], 'complete', '1.0.0', 55, ['MIS03'], true, false],
      ['MIS08', 'erp-systems', '企業資源規劃 ERP', ['case-analysis', 'model-diagram'], 'case-analysis', 'none', [], 'complete', '1.1.0', 55, ['MIS04'], true, true],
      ['MIS09', 'crm-systems', '顧客關係管理 CRM', ['case-analysis'], 'kpi-dashboard', 'none', [], 'complete', '1.0.0', 55, ['MIS08'], true, false],
      ['MIS10', 'supply-chain-management-systems', '供應鏈管理 SCM', ['case-analysis'], 'case-analysis', 'none', [], 'complete', '1.0.0', 60, ['MIS08'], true, false],
      ['MIS11', 'data-warehousing-and-olap', '資料倉儲與 OLAP', ['sql', 'er-diagram'], 'sql-playground', 'none', [], 'complete', '1.0.0', 60, ['MIS06', 'DB03'], false, false],
      ['MIS12', 'business-intelligence', '商業智慧', ['case-analysis'], 'kpi-dashboard', 'none', [], 'complete', '1.0.0', 60, ['MIS11'], true, false],
      ['MIS13', 'decision-support-systems', '決策支援系統', ['case-analysis'], 'case-analysis', 'none', [], 'complete', '1.0.0', 60, ['MIS12'], true, false],
      ['MIS14', 'it-governance', 'IT 治理', ['case-analysis'], 'case-analysis', 'none', [], 'complete', '1.0.0', 55, ['MIS03', 'MIS05'], true, false],
      ['MIS15', 'information-security-management', '資訊安全管理與風險', ['case-analysis'], 'case-analysis', 'none', [], 'complete', '1.0.0', 60, ['MIS14'], true, false],
      ['MIS16', 'privacy-ethics-and-regulation', '資訊倫理、隱私與法規', ['case-analysis'], 'case-analysis', 'none', [], 'complete', '1.0.0', 55, ['MIS06'], true, false],
      ['MIS17', 'it-project-portfolio-management', 'IT 專案組合與投資評估', ['case-analysis'], 'case-analysis', 'none', [], 'complete', '1.0.0', 60, ['MIS14'], true, false],
      ['MIS18', 'digital-transformation', '數位轉型', ['case-analysis'], 'case-analysis', 'none', [], 'complete', '1.0.0', 60, ['MIS03', 'MIS04'], true, false],
      ['MIS19', 'is-success-and-failure-cases', '資訊系統成敗個案分析', ['case-analysis'], 'case-analysis', 'none', [], 'complete', '1.0.0', 55, ['MIS17'], true, false],
      ['MIS20', 'mis-capstone', '管理資訊系統島綜合專題', ['case-analysis', 'visualization'], 'challenge-stages', 'challenge-stages', [], 'complete', '1.0.0', 75, ['MIS18', 'MIS19'], true, false],
    ]);
    expect([!!curriculum.contents.MIS11?.sql, curriculum.contents.MIS11?.sql?.dataset, !!curriculum.contents.MIS11?.er]).toEqual([true, 'warehouse', true]);
    for (const l of written) expect([l.slug, l.learningObjectives, l.concepts, l.difficulty, l.recommended ?? []], l.lessonId)
      .toEqual([blueprint(l.lessonId).slug, blueprint(l.lessonId).learningObjectives, blueprint(l.lessonId).concepts, blueprint(l.lessonId).difficulty, blueprint(l.lessonId).recommended]);
    const outline = lessonsOfIsland('information-systems');
    expect(outline.map(l => l.lessonId)).toEqual(Array.from({ length: 20 }, (_, i) => `MIS${String(i + 1).padStart(2, '0')}`));
    expect(outline.every(l => l.lessonStatus === 'complete' && l.href === `/curriculum/${l.slug}`)).toBe(true);
    // The island is complete (MIS-5) while its 3D landscape stays planned; the case-analysis activity is SA's and MIS's now
    // (UI-3: and UI's, whose UI10 names it; IXD-1a: and IXD's, whose IXD03 names it; DSY-1: and DSY's, whose DSY01 names it).
    expect(getIsland('information-systems')).toMatchObject({ status: 'complete', mapState: 'planned' });
    expect(getActivity('case-analysis')).toMatchObject({ availability: 'implemented', subjects: ['systems-analysis', 'information-systems', 'ui-design', 'ux-research', 'interaction-design', 'design-systems', 'cloud-infrastructure', 'generative-ai'] }); // CLD-1: CLD01–CLD02; GEN-8: GEN19
  });
  it('MIS17–MIS20 give no answer away by position or length: no board lists its items category by category, and the right quiz option is the longest in at most half the questions', () => {
    for (const id of ['MIS17', 'MIS18', 'MIS19', 'MIS20'] as const) {
      const c = curriculum.contents[id]!;
      for (const e of c.cases!.exercises) {
        if (e.kind !== 'classify') continue;
        const kinds = e.items.map(i => e.answer[i]), runs = kinds.filter((k, i) => k !== kinds[i - 1]).length;
        expect(runs, `${e.id}: ${kinds.join(' ')}`).toBeGreaterThan(new Set(kinds).size);
      }
      const longest = c.quiz.filter(q => q.options.every((o, i) => i === q.answer || o.length < q.options[q.answer].length)).map(q => q.id);
      expect(longest.length, longest.join(' ')).toBeLessThanOrEqual(c.quiz.length / 2);
    }
  });
  it('adds MIS01–MIS20 and changes no other lesson: case-analysis is SA01–SA06, SA12 and SA14–SA20, MIS01–MIS20 but MIS11, (UI-1) UI01–UI03\'s † exercises and (IXD-1a, IXD-1b, IXD-2, IXD-3, IXD-4) IXD01–IXD14, and every lesson is on a curriculum island', () => {
    // MIS-2: + MIS04–MIS05. MIS-3: + MIS06–MIS09 (MIS07 and MIS09 are kpi-dashboard, on case-analysis). MIS-4b: + MIS10, MIS12–MIS14 (MIS11 is SQL). MIS-4a of 2026-12-12: + MIS15–MIS16, MIS-4b MIS17–MIS19, MIS-5 MIS20 (the capstone). SA-2a: + SA06 (its use-case description is case-analysis beside its model-diagram). UI-1: + UI01–UI03,
    // whose † case exercises sit beside their web-code pages (UI0 §6.2a item 1). UI-3: + UI10 (a case-analysis lesson on
    // CA4's contrast query) and UI11 (its † case exercises). UI-4: + UI14 (its † case exercise). UI-5: + UI15 (the capstone's † case exercises).
    // IXD-1a: + IXD01–IXD03 (case-analysis is each lesson's own capability there, beside web-code). IXD-1b: + IXD04–IXD05. IXD-2: + IXD06–IXD10. IXD-3: + IXD11–IXD13. IXD-4: + IXD14 (the capstone). DSY-1: + DSY01–DSY03. DSY-2: + DSY04–DSY06. DSY-3: + DSY07–DSY10. DSY-4: + DSY11–DSY12. SA-4: + SA12, SA14–SA16. SA-5: + SA17–SA19. SA-6: + SA20. GEN-8: + GEN19.
    expect(curriculum.lessons.filter(l => l.capabilities.includes('case-analysis')).map(l => l.lessonId)).toEqual(['SA01', 'SA02', 'SA03', 'SA04', 'SA05', 'SA06', 'SA12', 'SA14', 'SA15', 'SA16', 'SA17', 'SA18', 'SA19', 'SA20', 'MIS01', 'MIS02', 'MIS03', 'MIS04', 'MIS05', 'MIS06', 'MIS07', 'MIS08', 'MIS09', 'MIS10', 'MIS12', 'MIS13', 'MIS14', 'MIS15', 'MIS16', 'MIS17', 'MIS18', 'MIS19', 'MIS20', 'GEN19', 'UI01', 'UI02', 'UI03', 'UI10', 'UI11', 'UI14', 'UI15', 'UX01', 'UX02', 'UX03', 'UX04', 'UX05', 'UX06', 'UX07', 'UX08', 'UX09', 'UX10', 'UX11', 'UX12', 'UX13', 'UX14', 'UX15', 'IXD01', 'IXD02', 'IXD03', 'IXD04', 'IXD05', 'IXD06', 'IXD07', 'IXD08', 'IXD09', 'IXD10', 'IXD11', 'IXD12', 'IXD13', 'IXD14', 'DSY01', 'DSY02', 'DSY03', 'DSY04', 'DSY05', 'DSY06', 'DSY07', 'DSY08', 'DSY09', 'DSY10', 'DSY11', 'DSY12', 'CLD01', 'CLD02', 'CLD05', 'CLD06', 'CLD08', 'CLD12', 'CLD13']); // CLD-1: CLD01–CLD02; CLD-2: CLD05; CLD-3a: CLD06 (cloud-capability.test.ts)
    for (const l of curriculum.lessons) expect((ISLAND_IDS as readonly string[]).includes(l.islandId), l.lessonId).toBe(true);
    expect(Object.keys(curriculum.contents).filter(id => id.startsWith('MIS'))).toEqual(['MIS01', 'MIS02', 'MIS03', 'MIS04', 'MIS05', 'MIS06', 'MIS07', 'MIS08', 'MIS09', 'MIS10', 'MIS11', 'MIS12', 'MIS13', 'MIS14', 'MIS15', 'MIS16', 'MIS17', 'MIS18', 'MIS19', 'MIS20']);
  });
});
