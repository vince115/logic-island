import { describe, expect, it } from 'vitest';
import { curriculum, getLessonBySlug, lessons } from '@/content/curriculum';
import { CASE_STAGES_BUILT, cicdFromBlueprint, kubeFromBlueprint, llmFromBlueprint, MODEL_STAGES_BUILT, SA_SHAPES, saFromBlueprint } from '@/content/curriculum/lessons';
import { CASE_ACTIVITIES, ISLAND_IDS, ISLAND_PREFIX, LESSON_ACTIVITIES, LESSON_CAPABILITIES, MODEL_ACTIVITIES, PREPARED_ISLAND_IDS, validateContent, validateCurriculum, type LessonMeta } from '@/content/curriculum/schema';
import { UNITS } from '@/content/curriculum/units';
import { getIsland } from '@/content/world';
import { getActivity } from '@/content/world/activities';
import { lessonsOfIsland } from '@/content/world/catalog';
import planning from '@/content/world/planning-data.json';
import { publishProblems } from '@/lib/curriculum/publish-gate';
import { caseContent, caseLesson, caseMeta } from './support/case-fixture';
import { onIslands, validateOwnLessons } from './support/validate-lessons';

/*
 * SA-0a (docs/curriculum/SA0_MODEL_DIAGRAM_CAPABILITY.md §3, §4): the systems-analysis island prepared for authoring with
 * the case-analysis capability, the two activities bound to it, the two-way binding of capability and content, and the
 * per-lesson mapping SA_SHAPES (SA01–SA05; SA06–SA20 wait for model-diagram and the product owner's decisions). The
 * engine stages CA1–CA3 are tests/case-analysis.test.ts; the exercise UI is tests/case-board-dom.test.tsx. SA-1 (2026-12-04)
 * moved the island to ISLAND_IDS with SA01–SA05. MIS-1 (2026-12-04) published the information-systems island on the same
 * capability (tests/mis-capability.test.ts), so case-analysis is SA's and MIS's. MD1 (SA-0b, 2026-12-06) registered
 * model-diagram with uml-designer and the SA06 row (model-diagram + case-analysis, MD1 + CA1); its own registration and
 * pairing are tests/model-capability.test.ts, its engine tests/model-diagram.test.ts. SA-2a (2026-12-06) published SA06
 * (使用案例建模), the first lesson on model-diagram, so uml-designer is implemented.
 */
const meta = caseMeta();

validateOwnLessons(onIslands('systems-analysis'));

describe('registration: the case-analysis capability and its activities', () => {
  it('registers case-analysis with case-analysis and requirements-board (and, MIS-3a, kpi-dashboard); model-diagram brings uml-designer (MD1) and process-model (MD2)', () => {
    expect(LESSON_CAPABILITIES).toContain('case-analysis');
    // MIS-3a (MIS0 §14): kpi-dashboard, the information-systems island's dashboards, joined with CA8.
    expect(CASE_ACTIVITIES).toEqual(['case-analysis', 'requirements-board', 'kpi-dashboard']);
    for (const a of CASE_ACTIVITIES) expect(LESSON_ACTIVITIES).toContain(a);
    // MD1: model-diagram is registered with uml-designer; MD2 adds process-model; decision-simulation and
    // case-study-board stay blueprint names (§4.3).
    expect(LESSON_CAPABILITIES).toContain('model-diagram');
    expect(MODEL_ACTIVITIES).toEqual(['uml-designer', 'process-model']);
    for (const a of MODEL_ACTIVITIES) expect(LESSON_ACTIVITIES).toContain(a);
    for (const a of ['decision-simulation', 'case-study-board']) expect(LESSON_ACTIVITIES, a).not.toContain(a);
  });
  it('binds capability and content both ways', () => {
    expect(validateContent(meta, caseLesson(), curriculum.visualizations)).toEqual([]);
    expect(publishProblems(meta, caseLesson())).toEqual([]);
    const without = { ...caseLesson(), cases: undefined };
    expect(validateContent(meta, without, curriculum.visualizations)).toContain('SA03: the case-analysis capability needs its content');
    const db01 = curriculum.lessons.find(l => l.lessonId === 'DB01')!;
    expect(validateContent(db01, { ...curriculum.contents.DB01!, cases: caseContent() }, curriculum.visualizations)).toContain('DB01: has case-analysis content without the case-analysis capability');
  });
  it('binds each activity to the capability, pairs case-analysis with visualization, (UI-0c) web-code and (MD3) program-code only', () => {
    // One lesson at a time (its own content only), so each check stays cheap.
    const one = (id: string, patch: Partial<LessonMeta>) => validateCurriculum({ ...curriculum, lessons: curriculum.lessons.filter(l => l.lessonId === id).map(l => ({ ...l, ...patch })),
      contents: { [id]: curriculum.contents[id as LessonMeta['lessonId']] } }).filter(p => p.startsWith(id));
    const problems = (patch: Partial<LessonMeta>) => one('DB01', patch);
    expect(problems({ activity: 'requirements-board' })).toContain('DB01: activity requirements-board needs the case-analysis capability');
    // UI-0c: web-code joined the companions (the product owner's decision, UI0 §6.2a item 1); sql stays rejected
    // (tests/ui-capability.test.ts checks the new pair and the other rejected ones).
    expect(problems({ capabilities: ['sql', 'case-analysis'] })).toContain('DB01: case-analysis is combined with model-diagram and visualization and web-code and program-code only');
    expect(problems({ capabilities: ['case-analysis'], queryLanguage: undefined, activity: 'sql-playground' }))
      .toEqual(expect.arrayContaining(['DB01: a case-analysis lesson names case-analysis, requirements-board, kpi-dashboard or challenge-stages as its activity']));
    expect(problems({ capabilities: ['case-analysis', 'visualization'], queryLanguage: undefined, activity: 'challenge-stages' }).filter(p => /combined with|as its activity|needs the case-analysis capability/.test(p))).toEqual([]);
    const f01 = one('F01', { capabilities: ['program-code', 'case-analysis'] });
    // MD3 (§14.1a, 1): program-code takes case-analysis (what F01 lacks is only the content).
    expect(f01).toEqual(['F01: the case-analysis capability needs its content']);
  });
});

describe('saFromBlueprint (SA_SHAPES)', () => {
  it('maps SA01–SA20 (MD1 added SA06, MD2 SA07, MD3 SA08, MD4 SA09, MD5 SA10; SA-3 SA11; MD6 SA12; SA-4 SA13–SA16; CA6 SA17; SA-5 SA18–SA19; SA-6 SA20), each matching the blueprint activity', () => {
    expect(Object.keys(SA_SHAPES)).toEqual(['SA01', 'SA02', 'SA03', 'SA04', 'SA05', 'SA06', 'SA07', 'SA08', 'SA09', 'SA10', 'SA11', 'SA12', 'SA13', 'SA14', 'SA15', 'SA16', 'SA17', 'SA18', 'SA19', 'SA20']);
    for (const [id, s] of Object.entries(SA_SHAPES)) expect(s.blueprint, id).toBe(planning.plannedLessons.find(l => l.lessonId === id)!.activity);
  });
  it('maps every row as planned (asserted one by one)', () => {
    const row = (id: string) => { const s = SA_SHAPES[id]; return [s.blueprint, s.activity, s.capabilities, s.optional ?? [], s.visualization, s.stages.join(' ')]; };
    expect(row('SA01')).toEqual(['process-model', 'case-analysis', ['case-analysis'], [], 'none', 'CA1']);
    expect(row('SA02')).toEqual(['decision-simulation', 'case-analysis', ['case-analysis'], [], 'none', 'CA1 CA2']);
    expect(row('SA03')).toEqual(['decision-simulation', 'case-analysis', ['case-analysis'], [], 'none', 'CA1 CA3']);
    expect(row('SA04')).toEqual(['requirements-board', 'requirements-board', ['case-analysis'], [], 'none', 'CA1']);
    expect(row('SA05')).toEqual(['requirements-board', 'requirements-board', ['case-analysis'], [], 'none', 'CA1']);
    // MD1: the use-case diagram on model-diagram, the use-case description's flows on case-analysis (§3).
    expect(row('SA06')).toEqual(['uml-designer', 'uml-designer', ['model-diagram', 'case-analysis'], [], 'none', 'MD1 CA1']);
    // MD2: BPMN and the two DFD levels on model-diagram alone.
    expect(row('SA07')).toEqual(['process-model', 'process-model', ['model-diagram'], [], 'none', 'MD1 MD2']);
    // MD3: class diagrams on model-diagram; program-code is its † (§14.1a, 1).
    expect(row('SA08')).toEqual(['uml-designer', 'uml-designer', ['model-diagram'], ['program-code'], 'none', 'MD1 MD3']);
    // MD4: sequence diagrams beside a class diagram, on model-diagram alone.
    expect(row('SA09')).toEqual(['uml-designer', 'uml-designer', ['model-diagram'], [], 'none', 'MD1 MD3 MD4']);
    // MD5: an activity diagram and a state machine; program-code is its †.
    expect(row('SA10')).toEqual(['uml-designer', 'uml-designer', ['model-diagram'], ['program-code'], 'none', 'MD1 MD2 MD5']);
    // SA-3: the design principles: a program lesson (the refactoring exercise) whose † is class diagrams, taken from the start.
    expect(row('SA11')).toEqual(['uml-designer', 'uml-designer', ['model-diagram', 'program-code'], [], 'none', 'MD1 MD3']);
    // MD6: architecture diagrams on model-diagram, the weighted comparison of styles on case-analysis. The blueprint's
    // architecture-diagram is a name on the page only: the notation's activity is uml-designer.
    expect(row('SA12')).toEqual(['architecture-diagram', 'uml-designer', ['model-diagram', 'case-analysis'], [], 'none', 'MD1 MD6 CA1']);
    // SA-4: the patterns as SA11; the form on case-analysis (CA2's severity table, CA4's contrast) with an activity diagram;
    // C4 and ADR as SA12; testing is a program lesson with the conditional-branch visualization and cases beside it.
    expect(row('SA13')).toEqual(['uml-designer', 'uml-designer', ['model-diagram', 'program-code'], [], 'none', 'MD1 MD3 MD6']);
    expect(row('SA14')).toEqual(['case-study-board', 'case-analysis', ['case-analysis', 'model-diagram'], [], 'none', 'CA1 CA2 CA4 MD1 MD2 MD5']);
    expect(row('SA15')).toEqual(['architecture-diagram', 'uml-designer', ['model-diagram', 'case-analysis'], [], 'none', 'MD1 MD6 CA1']);
    expect(row('SA16')).toEqual(['conditional-branch', 'case-analysis', ['case-analysis', 'program-code'], [], 'conditional-branch', 'CA1 CA2']);
    // SA-5: the project's schedule (CA6) and going live, on case-analysis; maintenance is a program lesson as SA16, without a
    // visualization. SA-6: the capstone, the island's one challenge-stages lesson.
    expect(row('SA17')).toEqual(['decision-simulation', 'case-analysis', ['case-analysis'], [], 'none', 'CA1 CA6 CA7']);
    expect(row('SA18')).toEqual(['deployment-simulator', 'case-analysis', ['case-analysis'], [], 'none', 'CA1 CA2 CA7']);
    expect(row('SA19')).toEqual(['decision-simulation', 'case-analysis', ['case-analysis', 'program-code'], [], 'none', 'CA1 CA7']);
    expect(row('SA20')).toEqual(['challenge-stages', 'challenge-stages', ['model-diagram', 'case-analysis', 'visualization'], [], 'challenge-stages', 'MD1 MD3 MD4 MD5 MD6 CA1']);
  });
  it('builds SA01–SA20 from the blueprint: CA1–CA4, CA6 and MD1–MD7 are built', () => {
    // MIS-3a built CA7, CA8 and CA9 for the information-systems island; UI-3 built CA4 (UI10's contrast query, which SA14
    // uses too); MIS-4a built CA10 (MIS10's supply-chain run) and MIS-4b CA11 (portfolios). Of these SA's rows use CA4, and CA7 since SA-5; CA6 is SA17's own.
    expect(CASE_STAGES_BUILT).toEqual(['CA1', 'CA2', 'CA3', 'CA4', 'CA6', 'CA7', 'CA8', 'CA9', 'CA10', 'CA11']);
    expect(CASE_STAGES_BUILT).not.toContain('CA5');
    expect(MODEL_STAGES_BUILT).toEqual(['MD1', 'MD2', 'MD3', 'MD4', 'MD5', 'MD6', 'MD7']);
    for (const id of Object.keys(SA_SHAPES)) {
      const b = planning.plannedLessons.find(l => l.lessonId === id)!, o = saFromBlueprint(id, 's', 45);
      expect(o, id).toMatchObject({ slug: b.slug, title: b.title, objectives: b.learningObjectives, concepts: b.concepts, prerequisites: b.prerequisites, difficulty: b.difficulty,
        activity: SA_SHAPES[id].activity, capabilities: ['SA06', 'SA12', 'SA15'].includes(id) ? ['model-diagram', 'case-analysis'] : id === 'SA11' || id === 'SA13' ? ['model-diagram', 'program-code'] : ['SA07', 'SA08', 'SA09', 'SA10'].includes(id) ? ['model-diagram'] : id === 'SA14' ? ['case-analysis', 'model-diagram'] : id === 'SA16' || id === 'SA19' ? ['case-analysis', 'program-code'] : id === 'SA20' ? ['model-diagram', 'case-analysis', 'visualization'] : ['case-analysis'], visualization: id === 'SA16' ? 'conditional-branch' : id === 'SA20' ? 'challenge-stages' : 'none', status: 'complete', version: '1.0.0', blueprintId: id });
    }
    expect(() => saFromBlueprint('SA01', 's', 45, true)).toThrow('SA01 has no optional capability');
    // MD3 brought program-code pairing (†, §14.1a, 1): SA08 has it, and MD5's SA10.
    expect(Object.keys(SA_SHAPES).filter(id => SA_SHAPES[id].optional)).toEqual(['SA08', 'SA10']);
    expect(saFromBlueprint('SA08', 's', 45, true).capabilities).toEqual(['model-diagram', 'program-code']);
    expect(() => saFromBlueprint('SA06', 's', 45, true)).toThrow('SA06 has no optional capability');
    expect(() => saFromBlueprint('SA07', 's', 45, true)).toThrow('SA07 has no optional capability');
  });
  it('throws for a lesson that is not mapped yet and for a stage that is not built', () => {
    // A row that needs a model-diagram stage after MD1, or a case stage that is not built (CA5), cannot be built; one that
    // needs CA4 (built in UI-3) can. Added for this test only.
    const rows = SA_SHAPES as Record<string, (typeof SA_SHAPES)[string]>, sa02 = rows.SA02, sa10 = rows.SA10, sa17 = rows.SA17;
    try {
      // SA-6: every lesson has its row, so one loses it here.
      rows.SA17 = undefined!;
      expect(() => saFromBlueprint('SA17', 's', 45)).toThrow(/^SA17: no systems-analysis lesson shape for the blueprint activity /);
      rows.SA17 = { blueprint: 'decision-simulation', activity: 'case-analysis', capabilities: ['case-analysis'], visualization: 'none', stages: ['CA1', 'CA4'] };
      expect(saFromBlueprint('SA17', 's', 45)).toMatchObject({ activity: 'case-analysis', capabilities: ['case-analysis'], blueprintId: 'SA17' });
      rows.SA17 = { ...rows.SA17, stages: ['CA1', 'CA4', 'CA5'] };
      expect(() => saFromBlueprint('SA17', 's', 45)).toThrow('SA17: the case-analysis stage CA5 is not built yet (the lesson needs CA1, CA4, CA5)');
      rows.SA17 = { ...rows.SA17, stages: ['CA1', 'MD8'] };
      expect(() => saFromBlueprint('SA17', 's', 45)).toThrow('SA17: the model-diagram stage MD8 is not built yet (the lesson needs CA1, MD8)');
      rows.SA10 = { ...sa10, stages: ['MD1', 'MD8'] };
      expect(() => saFromBlueprint('SA10', 's', 45)).toThrow('SA10: the model-diagram stage MD8 is not built yet (the lesson needs MD1, MD8)');
      // An activity that is not registered stops the builder (decision-simulation stays a blueprint name, §4.3).
      rows.SA02 = { ...rows.SA02, activity: 'decision-simulation' };
      expect(() => saFromBlueprint('SA02', 's', 45)).toThrow('SA02: the decision-simulation activity is not registered yet');
    } finally { rows.SA17 = sa17; rows.SA10 = sa10; rows.SA02 = sa02; }
    expect(SA_SHAPES.SA02.activity).toBe('case-analysis');
    expect(Object.keys(SA_SHAPES)).toHaveLength(20);
  });
  it('refuses lessons of other islands; other builders refuse SA lessons', () => {
    expect(() => saFromBlueprint('MIS01', 's', 45)).toThrow('MIS01 is not a systems analysis and design lesson of the blueprint');
    expect(() => saFromBlueprint('DB01', 's', 45)).toThrow(/not a systems analysis and design lesson/);
    expect(() => cicdFromBlueprint('SA01', 's', 45)).toThrow(/not a DevOps and CI\/CD lesson/);
    expect(() => kubeFromBlueprint('SA02', 's', 45)).toThrow(/not a Kubernetes and reliability lesson/);
    expect(() => llmFromBlueprint('SA03', 's', 45)).toThrow(/not a large-language-models or generative-ai lesson/);
  });
});

describe('the systems-analysis island: prepared in SA-0a, published from SA-1', () => {
  it('is a curriculum island after networks with SA01–SA20 written in id order and in its units: the island is complete', () => {
    // SA-1 moved it to ISLAND_IDS; MIS-0 prepared information-systems and MIS-1 published it (tests/mis-capability.test.ts);
    // UI-0c prepared ui-design and UI-1 published it (tests/ui-capability.test.ts); IXD-0 prepared interaction-design
    // and IXD-1a published it (tests/ixd-capability.test.ts): nothing is prepared.
    expect(PREPARED_ISLAND_IDS).toEqual([]);
    expect(ISLAND_IDS).toContain('systems-analysis');
    // The world's order in the cs region: PL, DB, CN, SA, MIS (open since MIS-1, right after SA).
    expect(ISLAND_IDS.indexOf('systems-analysis')).toBe(ISLAND_IDS.indexOf('networks') + 1);
    expect(ISLAND_IDS.indexOf('information-systems')).toBe(ISLAND_IDS.indexOf('systems-analysis') + 1);
    expect(ISLAND_PREFIX['systems-analysis']).toBe('SA');
    expect(curriculum.islands.map(i => i.id)).toContain('systems-analysis');
    const written = lessons.filter(l => l.islandId === 'systems-analysis');
    // SA-1: SA01–SA05. SA-2a: + SA06 (MD1 made it writable). MD2 mapped SA07; SA-2b writes it. MD3 maps SA08 and MD4 SA09; SA-2c
    // writes both. MD5 maps SA10; SA-3 maps SA11 and writes both. MD6 maps SA12; SA-4 maps SA13–SA16 and writes the five. CA6 maps SA17; SA-5 writes SA17–SA19 and SA-6 SA20: all of them.
    expect(written.map(l => l.lessonId)).toEqual(['SA01', 'SA02', 'SA03', 'SA04', 'SA05', 'SA06', 'SA07', 'SA08', 'SA09', 'SA10', 'SA11', 'SA12', 'SA13', 'SA14', 'SA15', 'SA16', 'SA17', 'SA18', 'SA19', 'SA20']);
    expect(Object.keys(SA_SHAPES).filter(id => !written.some(l => l.lessonId === id))).toEqual([]);
    // SA-1: three units, SA01–SA02, SA03 and SA04–SA05. SA-2a: + 使用案例與建模 (SA06). SA-2b: SA07 joins it. SA-2c: SA08 and SA09 too. SA-3: SA10 too, and 設計原則 (SA11). SA-4: + 架構與設計模式 (SA12–SA13), 介面與使用者體驗 (SA14) and 設計文件與品質 (SA15–SA16). SA-5: + 專案、上線與維護 (SA17–SA19). SA-6: + 綜合專題 (SA20).
    expect(UNITS['systems-analysis']).toMatchObject([{ title: '開發生命週期與方法', lessonIds: ['SA01', 'SA02'] }, { title: '可行性與提案', lessonIds: ['SA03'] },
      { title: '需求', lessonIds: ['SA04', 'SA05'] }, { title: '使用案例與建模', lessonIds: ['SA06', 'SA07', 'SA08', 'SA09', 'SA10'] }, { title: '設計原則', lessonIds: ['SA11'] },
      { title: '架構與設計模式', lessonIds: ['SA12', 'SA13'] }, { title: '介面與使用者體驗', lessonIds: ['SA14'] }, { title: '設計文件與品質', lessonIds: ['SA15', 'SA16'] },
      { title: '專案、上線與維護', lessonIds: ['SA17', 'SA18', 'SA19'] }, { title: '綜合專題', lessonIds: ['SA20'] }]);
    expect(UNITS['systems-analysis']).toHaveLength(10);
    expect(UNITS['systems-analysis'].flatMap(u => u.lessonIds)).toEqual(written.map(l => l.lessonId));
    // Every written lesson has its page, follows its SA_SHAPES row and is complete: case-analysis scenarios and exercises,
    // no program tabs; SA01–SA03 are the case-analysis activity, SA04 and SA05 requirements-board. SA-2a: SA06 is
    // uml-designer, with model-diagram's diagrams and exercise beside its cases. SA-2b: SA07 is process-model, model-diagram
    // alone (BPMN and DFD diagrams and exercises, no cases). SA-2c: SA08 and SA09 are uml-designer on model-diagram (class
    // and sequence diagrams), SA08 with the same classes as programs in four languages (†).
    // SA-3: so are SA10 (activity and state diagrams) and SA11 (class diagrams), both with programs in four languages.
    // SA-4: SA12 and SA15 are uml-designer with cases (architecture diagrams), SA13 is uml-designer with programs, SA14 is
    // case-analysis with an activity diagram, SA16 case-analysis with programs and the conditional-branch visualization.
    // SA-5: SA17 and SA18 are case-analysis alone, SA19 with programs. SA-6: SA20 is challenge-stages, with diagrams and cases.
    for (const l of written) expect(getLessonBySlug(l.slug)?.lessonId, l.slug).toBe(l.lessonId);
    expect(written.map(l => [l.lessonId, l.capabilities, l.activity, l.visualizationType, l.supportedLanguages, l.lessonStatus, l.version, !!curriculum.contents[l.lessonId]?.cases, !!curriculum.contents[l.lessonId]?.models])).toEqual([
      ['SA01', ['case-analysis'], 'case-analysis', 'none', [], 'complete', '1.0.0', true, false],
      ['SA02', ['case-analysis'], 'case-analysis', 'none', [], 'complete', '1.0.0', true, false],
      ['SA03', ['case-analysis'], 'case-analysis', 'none', [], 'complete', '1.0.0', true, false],
      ['SA04', ['case-analysis'], 'requirements-board', 'none', [], 'complete', '1.0.0', true, false],
      ['SA05', ['case-analysis'], 'requirements-board', 'none', [], 'complete', '1.0.1', true, false],
      ['SA06', ['model-diagram', 'case-analysis'], 'uml-designer', 'none', [], 'complete', '1.0.1', true, true],
      ['SA07', ['model-diagram'], 'process-model', 'none', [], 'complete', '1.0.0', false, true],
      ['SA08', ['model-diagram', 'program-code'], 'uml-designer', 'none', ['C++', 'Java', 'Python', 'JavaScript'], 'complete', '1.0.0', false, true],
      ['SA09', ['model-diagram'], 'uml-designer', 'none', [], 'complete', '1.0.0', false, true],
      ['SA10', ['model-diagram', 'program-code'], 'uml-designer', 'none', ['C++', 'Java', 'Python', 'JavaScript'], 'complete', '1.0.0', false, true],
      ['SA11', ['model-diagram', 'program-code'], 'uml-designer', 'none', ['C++', 'Java', 'Python', 'JavaScript'], 'complete', '1.0.0', false, true],
      ['SA12', ['model-diagram', 'case-analysis'], 'uml-designer', 'none', [], 'complete', '1.0.0', true, true],
      ['SA13', ['model-diagram', 'program-code'], 'uml-designer', 'none', ['C++', 'Java', 'Python', 'JavaScript'], 'complete', '1.0.0', false, true],
      ['SA14', ['case-analysis', 'model-diagram'], 'case-analysis', 'none', [], 'complete', '1.0.0', true, true],
      ['SA15', ['model-diagram', 'case-analysis'], 'uml-designer', 'none', [], 'complete', '1.0.1', true, true],
      ['SA16', ['case-analysis', 'program-code'], 'case-analysis', 'conditional-branch', ['C++', 'Java', 'Python', 'JavaScript'], 'complete', '1.0.0', true, false],
      ['SA17', ['case-analysis'], 'case-analysis', 'none', [], 'complete', '1.0.0', true, false],
      ['SA18', ['case-analysis'], 'case-analysis', 'none', [], 'complete', '1.0.0', true, false],
      ['SA19', ['case-analysis', 'program-code'], 'case-analysis', 'none', ['C++', 'Java', 'Python', 'JavaScript'], 'complete', '1.0.0', true, false],
      ['SA20', ['model-diagram', 'case-analysis', 'visualization'], 'challenge-stages', 'challenge-stages', [], 'complete', '1.0.0', true, true],
    ]);
    const outline = lessonsOfIsland('systems-analysis');
    expect(outline.map(l => l.lessonId)).toEqual(Array.from({ length: 20 }, (_, i) => `SA${String(i + 1).padStart(2, '0')}`));
    expect(outline.slice(0, written.length).every(l => l.lessonStatus === 'complete' && l.href === `/curriculum/${l.slug}`)).toBe(true);
    for (const l of outline.slice(written.length)) {
      expect([l.lessonStatus, l.href], l.lessonId).toEqual(['planned', undefined]);
      expect(getLessonBySlug(l.slug), l.slug).toBeUndefined();
    }
    // SA-6: every lesson is open, so the island is complete, while its 3D landscape stays planned; the case-analysis activities are implemented.
    // MIS-1: the case-analysis activity is SA's and MIS's (MIS01–MIS03); requirements-board stays SA's among the written islands.
    // UI-3: and UI's (UI10 names it; the † case exercises of UI01–UI03 and UI11, and UI-4's UI14, sit under their web-code activity;
    // UI-5's UI15 under challenge-stages). IXD-1a: and IXD's (IXD01–IXD03's case exercises; IXD-4's IXD14 under challenge-stages).
    // DSY-1: and DSY's (DSY01 names it; DSY02 and DSY03's case exercises sit beside their pages).
    expect(getIsland('systems-analysis')).toMatchObject({ status: 'complete', mapState: 'planned' });
    expect(getActivity('case-analysis')).toMatchObject({ availability: 'implemented', subjects: ['systems-analysis', 'information-systems', 'generative-ai', 'ui-design', 'ux-research', 'interaction-design', 'design-systems', 'cloud-infrastructure'] }); // CLD-1: CLD01–CLD02
    expect(getActivity('requirements-board')).toMatchObject({ availability: 'implemented' });
    expect(getActivity('requirements-board')!.subjects).toContain('systems-analysis');
    // MD1: uml-designer stayed planned (with the planned requirement) until SA06 was written. SA-2a: SA06 is complete, so
    // it is implemented, for the systems-analysis island only, with its text equivalent described. SA-2c: class and sequence diagrams (SA08, SA09) are in it. SA-3: activity and state diagrams (SA10).
    expect(getActivity('uml-designer')).toMatchObject({ availability: 'implemented', version: '1.0.0', subjects: ['systems-analysis'],
      accessibility: { keyboard: true, textAlternative: '每張圖下方都有文字版（使用案例圖的每個參與者、使用案例與系統邊界，每條關係的種類、方向與條件；類別圖的每個類別與它的屬性和操作、多重性；循序圖依先後列出的每一則訊息與片段；活動圖的每個步驟、泳道與控制流的守衛；狀態圖每條轉移的事件、守衛與動作、每個狀態忽略的事件，以及狀態表；架構圖由上到下的每一層、每個元素的種類，以及每條關係由誰指向誰）；編輯器是有標籤的表單控制項，從詞庫選詞新增元素、成員與訊息、選兩端新增關係，不需要拖曳；檢查結果逐項列出並以 role="status" 宣告，比記法本身嚴格的規則都標明「本課的規則」' } });
  });
  it('accepts written SA lessons now, and still rejects a lesson of an island that is not a curriculum island', () => {
    const prepared = 'is prepared for authoring, not a curriculum island yet';
    expect(validateCurriculum({ ...curriculum, lessons: [meta], contents: { SA03: caseLesson() } }).filter(p => p.includes(prepared))).toEqual([]);
    // MIS-1 opened information-systems and UI-1 ui-design, the examples before, UX-1 ux-research, DL-1 deep-learning and AG-1 ai-agents, the last outline: the lab island, which never has lessons, is the example now.
    const elsewhere = { ...meta, islandId: 'labs' } as unknown as LessonMeta;
    expect(validateCurriculum({ ...curriculum, lessons: [elsewhere], contents: { SA03: caseLesson() } }))
      .toContain(`SA03: labs ${prepared}: move it to ISLAND_IDS with its first written lesson`);
  });
  it('keeps case-analysis to the SA lessons but SA07–SA11 and SA13, the MIS lessons, UI10, the † exercises of UI01–UI03, UI11, UI14 and UI15, and IXD01–IXD14: every other lesson is as it was', () => {
    // MIS-1: the information-systems lessons are written on the same capability. SA-2a: a lesson that also declares
    // model-diagram (SA06) may name its activity instead (uml-designer), and only it. UI-1: UI01–UI03 add case exercises
    // beside their web-code pages (the owner-approved pairing): they declare the capability and have cases, but their
    // activity is web-code's (dom-explorer, visual-hierarchy). No other lesson declares it. UI-3: UI11 adds its † case
    // exercises the same way; UI10 is a case-analysis lesson (CA4's contrast query, the case-analysis activity) whose †
    // part is a web-code page: it declares ['case-analysis', 'web-code']. UI-4: UI14 adds its † case exercise as UI11 does.
    // UI-5: UI15, the capstone, adds its † case exercises to a challenge-stages lesson (web-code with visualization).
    // IXD-1a: on the interaction design island case-analysis is each lesson's own capability (no †): IXD01 and IXD02 are
    // web-code first (dom-explorer) with case exercises beside their pages, as the paired UI lessons are; IXD03 is a
    // case-analysis lesson whose pages are web-code's fixed examples: it declares ['case-analysis', 'web-code'], as UI10 does.
    // IXD-1b: IXD04 and IXD05 are web-code first with case exercises beside their pages, as IXD01 and IXD02. IXD-2: so are
    // IXD06, IXD07, IXD09 and IXD10; IXD08 is case-analysis first with web-code pages beside it, as IXD03. IXD-3: IXD11 is
    // web-code first with case exercises; IXD12 and IXD13 are case-analysis first with web-code pages beside them. IXD-4:
    // IXD14, the capstone, is a challenge-stages lesson with case-analysis its own (its row: web-code, case-analysis, visualization).
    // SA-2b: SA07 is model-diagram alone (BPMN and DFD, process-model), without case-analysis. SA-2c: so are SA08 (with program-code beside it) and SA09, both uml-designer. SA-3: so are SA10 and SA11, both with program-code. SA-4: and SA13.
    // SA-4: SA12 and SA15 are paired as SA06 (uml-designer); SA14 keeps the case-analysis activity, as MIS04 does; SA16 is case-analysis with program-code. SA-5: so is SA19. SA-6: SA20, the capstone, is a challenge-stages lesson as IXD14, on model-diagram.
    // DSY-1: DSY01 is case-analysis first with two fixed web-code pages, as IXD03; DSY02 and DSY03 are web-code first with case exercises.
    // DSY-2: DSY06 is case-analysis first, as DSY01; DSY04 and DSY05 are web-code first with case exercises, as DSY02.
    // DSY-3: DSY07 and DSY10 are web-code first; DSY08 is case-analysis first with fixed pages; DSY09 is case-analysis alone.
    // DSY-4: DSY11 is model-diagram with case-analysis under process-model (BPMN), as SA06 is under uml-designer; DSY12, the
    // capstone, is a challenge-stages lesson as IXD14.
    // MIS-BPMN: MIS04 and MIS08 add model-diagram for BPMN in 1.1.0 but keep the case-analysis activity (their case exercises
    // come first); every other lesson with both names a model activity (SA06's uml-designer).
    // UX-1: the UX research lessons are case-analysis alone; UX02 adds model-diagram for BPMN and keeps the case-analysis activity, as MIS04 does.
    // UX-3: so do UX10 (site maps) and UX12 (BPMN). UX-4: UX13 is case-analysis first with web-code pages, as IXD08; UX15, the
    // capstone, is a challenge-stages lesson as SA20, its cases first.
    const keepsCase = ['SA14', 'MIS04', 'MIS08', 'UX02', 'UX10', 'UX12'];
    for (const l of curriculum.lessons) {
      const modelOnly = ['SA07', 'SA08', 'SA09', 'SA10', 'SA11', 'SA13'].includes(l.lessonId);
      // MIS-4b: MIS11 is the information-systems island's SQL lesson (sql-playground on sql and er-diagram, MIS0 §9.1a item 2), not case-analysis.
      // CLD-1: the cloud infrastructure island's case lessons (CLD01, CLD02; CLD-2: CLD05; CLD-3a: CLD06; CLD-3b: CLD08; CLD-5: CLD12, CLD13) are case-analysis only (cloud-capability.test.ts);
      // CLD03 (terminal), CLD04 (network-protocol) and CLD07 (architecture-diagram) are not.
      const cases = (l.islandId === 'systems-analysis' && !modelOnly) || (l.islandId === 'information-systems' && l.lessonId !== 'MIS11') || ['CLD01', 'CLD02', 'CLD05', 'CLD06', 'CLD08', 'CLD12', 'CLD13'].includes(l.lessonId) || l.islandId === 'ux-research' || l.lessonId === 'GEN19' /* GEN-8: rights and labels */ || ['UI10', 'IXD03', 'IXD08', 'IXD12', 'IXD13', 'DSY01', 'DSY06', 'DSY08', 'DSY09', 'DSY11'].includes(l.lessonId), paired = ['UI01', 'UI02', 'UI03', 'UI11', 'UI14', 'UI15', 'IXD01', 'IXD02', 'IXD04', 'IXD05', 'IXD06', 'IXD07', 'IXD09', 'IXD10', 'IXD11', 'IXD14', 'DSY02', 'DSY03', 'DSY04', 'DSY05', 'DSY07', 'DSY10', 'DSY12'].includes(l.lessonId);
      const model = l.capabilities.includes('model-diagram'), capstone = l.lessonId === 'SA20' || l.lessonId === 'UX15', mis20 = l.lessonId === 'MIS20'; // MIS-5: a case capstone, without diagrams
      expect(l.capabilities.includes('case-analysis'), l.lessonId).toBe(cases || paired);
      expect((CASE_ACTIVITIES as readonly string[]).includes(l.activity ?? ''), l.lessonId).toBe(cases && !mis20 && (!model || keepsCase.includes(l.lessonId)));
      expect((MODEL_ACTIVITIES as readonly string[]).includes(l.activity ?? ''), l.lessonId).toBe((cases && model && !capstone && !keepsCase.includes(l.lessonId)) || modelOnly);
      if (mis20) expect([l.capabilities, l.activity], l.lessonId).toEqual([['case-analysis', 'visualization'], 'challenge-stages']);
      if (capstone) expect([l.capabilities, l.activity], l.lessonId).toEqual([l.lessonId === 'UX15' ? ['case-analysis', 'model-diagram', 'visualization'] : ['model-diagram', 'case-analysis', 'visualization'], 'challenge-stages']);
      if (keepsCase.includes(l.lessonId)) expect([l.capabilities, l.activity], l.lessonId).toEqual([['case-analysis', 'model-diagram'], 'case-analysis']);
      if (modelOnly) expect([l.capabilities, l.activity], l.lessonId).toEqual(l.lessonId === 'SA07' ? [['model-diagram'], 'process-model'] : [l.lessonId === 'SA09' ? ['model-diagram'] : ['model-diagram', 'program-code'], 'uml-designer']);
      expect(curriculum.contents[l.lessonId]?.cases !== undefined, l.lessonId).toBe(cases || paired);
      if (paired) expect([l.capabilities, l.activity], l.lessonId).toEqual(l.lessonId === 'UI15' ? [['web-code', 'visualization', 'case-analysis'], 'challenge-stages']
        : l.lessonId === 'IXD14' || l.lessonId === 'DSY12' ? [['web-code', 'case-analysis', 'visualization'], 'challenge-stages'] : [['web-code', 'case-analysis'], l.activity]);
      if (['UI10', 'UX13', 'IXD03', 'IXD08', 'IXD12', 'IXD13', 'DSY01', 'DSY06', 'DSY08'].includes(l.lessonId)) expect(l.capabilities, l.lessonId).toEqual(['case-analysis', 'web-code']);
    }
    // MIS-BPMN: MIS04 and MIS08 join with BPMN (1.1.0). UX-1: so does UX02; UX-3: UX10 (site maps) and UX12; UX-4: UX15, the capstone. DSY-4: so does DSY11. SA-2c: SA08 and SA09 (class and sequence diagrams). SA-3: SA10 and SA11. SA-4: SA12–SA15. SA-6: SA20.
    expect(curriculum.lessons.filter(l => l.capabilities.includes('model-diagram')).map(l => l.lessonId)).toEqual(['SA06', 'SA07', 'SA08', 'SA09', 'SA10', 'SA11', 'SA12', 'SA13', 'SA14', 'SA15', 'SA20', 'MIS04', 'MIS08', 'UX02', 'UX10', 'UX12', 'UX15', 'DSY11']);
    expect(curriculum.lessons.filter(l => l.capabilities.includes('case-analysis')).map(l => l.islandId).filter((id, i, all) => all.indexOf(id) === i)).toEqual(['systems-analysis', 'information-systems', 'generative-ai', 'ui-design', 'ux-research', 'interaction-design', 'design-systems', 'cloud-infrastructure']);
  });
});
