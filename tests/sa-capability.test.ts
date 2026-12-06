import { describe, expect, it } from 'vitest';
import { curriculum, getLessonBySlug, lessons } from '@/content/curriculum';
import { CASE_STAGES_BUILT, cicdFromBlueprint, kubeFromBlueprint, llmFromBlueprint, SA_SHAPES, saFromBlueprint } from '@/content/curriculum/lessons';
import { CASE_ACTIVITIES, ISLAND_IDS, ISLAND_PREFIX, LESSON_ACTIVITIES, LESSON_CAPABILITIES, PREPARED_ISLAND_IDS, validateContent, validateCurriculum, type LessonMeta } from '@/content/curriculum/schema';
import { UNITS } from '@/content/curriculum/units';
import { getIsland } from '@/content/world';
import { getActivity } from '@/content/world/activities';
import { lessonsOfIsland } from '@/content/world/catalog';
import planning from '@/content/world/planning-data.json';
import { publishProblems } from '@/lib/curriculum/publish-gate';
import { caseContent, caseLesson, caseMeta } from './support/case-fixture';
import { validateTerminalLessonsFirst } from './support/terminal-replays';

/*
 * SA-0a (docs/curriculum/SA0_MODEL_DIAGRAM_CAPABILITY.md §3, §4): the systems-analysis island prepared for authoring with
 * the case-analysis capability, the two activities bound to it, the two-way binding of capability and content, and the
 * per-lesson mapping SA_SHAPES (SA01–SA05; SA06–SA20 wait for model-diagram and the product owner's decisions). The
 * engine stages CA1–CA3 are tests/case-analysis.test.ts; the exercise UI is tests/case-board-dom.test.tsx. SA-1 (2026-12-04)
 * moved the island to ISLAND_IDS with SA01–SA05. MIS-1 (2026-12-04) published the information-systems island on the same
 * capability (tests/mis-capability.test.ts), so case-analysis is SA's and MIS's.
 */
const meta = caseMeta();

validateTerminalLessonsFirst();

describe('registration: the case-analysis capability and its activities', () => {
  it('registers case-analysis with case-analysis and requirements-board, and nothing of model-diagram', () => {
    expect(LESSON_CAPABILITIES).toContain('case-analysis');
    expect(CASE_ACTIVITIES).toEqual(['case-analysis', 'requirements-board']);
    for (const a of CASE_ACTIVITIES) expect(LESSON_ACTIVITIES).toContain(a);
    expect(LESSON_CAPABILITIES).not.toContain('model-diagram');
    // uml-designer and process-model come with model-diagram; decision-simulation and case-study-board stay blueprint names (§4.3).
    for (const a of ['uml-designer', 'process-model', 'decision-simulation', 'case-study-board']) expect(LESSON_ACTIVITIES, a).not.toContain(a);
  });
  it('binds capability and content both ways', () => {
    expect(validateContent(meta, caseLesson(), curriculum.visualizations)).toEqual([]);
    expect(publishProblems(meta, caseLesson())).toEqual([]);
    const without = { ...caseLesson(), cases: undefined };
    expect(validateContent(meta, without, curriculum.visualizations)).toContain('SA03: the case-analysis capability needs its content');
    const db01 = curriculum.lessons.find(l => l.lessonId === 'DB01')!;
    expect(validateContent(db01, { ...curriculum.contents.DB01!, cases: caseContent() }, curriculum.visualizations)).toContain('DB01: has case-analysis content without the case-analysis capability');
  });
  it('binds each activity to the capability, pairs case-analysis with visualization and (UI-0c) web-code only, and keeps program-code alone', () => {
    // One lesson at a time (its own content only), so each check stays cheap.
    const one = (id: string, patch: Partial<LessonMeta>) => validateCurriculum({ ...curriculum, lessons: curriculum.lessons.filter(l => l.lessonId === id).map(l => ({ ...l, ...patch })),
      contents: { [id]: curriculum.contents[id as LessonMeta['lessonId']] } }).filter(p => p.startsWith(id));
    const problems = (patch: Partial<LessonMeta>) => one('DB01', patch);
    expect(problems({ activity: 'requirements-board' })).toContain('DB01: activity requirements-board needs the case-analysis capability');
    // UI-0c: web-code joined the companions (the product owner's decision, UI0 §6.2a item 1); sql stays rejected
    // (tests/ui-capability.test.ts checks the new pair and the other rejected ones).
    expect(problems({ capabilities: ['sql', 'case-analysis'] })).toContain('DB01: case-analysis is combined with visualization and web-code only');
    expect(problems({ capabilities: ['case-analysis'], queryLanguage: undefined, activity: 'sql-playground' }))
      .toEqual(expect.arrayContaining(['DB01: a case-analysis lesson names case-analysis, requirements-board or challenge-stages as its activity']));
    expect(problems({ capabilities: ['case-analysis', 'visualization'], queryLanguage: undefined, activity: 'challenge-stages' }).filter(p => /combined with|as its activity|needs the case-analysis capability/.test(p))).toEqual([]);
    const f01 = one('F01', { capabilities: ['program-code', 'case-analysis'] });
    expect(f01).toEqual(expect.arrayContaining(['F01: program-code stands alone', 'F01: case-analysis is combined with visualization and web-code only']));
  });
});

describe('saFromBlueprint (SA_SHAPES)', () => {
  it('maps SA01–SA05 only, each matching the blueprint activity', () => {
    expect(Object.keys(SA_SHAPES)).toEqual(['SA01', 'SA02', 'SA03', 'SA04', 'SA05']);
    for (const [id, s] of Object.entries(SA_SHAPES)) expect(s.blueprint, id).toBe(planning.plannedLessons.find(l => l.lessonId === id)!.activity);
  });
  it('maps every row as planned (asserted one by one)', () => {
    const row = (id: string) => { const s = SA_SHAPES[id]; return [s.blueprint, s.activity, s.capabilities, s.optional ?? [], s.visualization, s.stages.join(' ')]; };
    expect(row('SA01')).toEqual(['process-model', 'case-analysis', ['case-analysis'], [], 'none', 'CA1']);
    expect(row('SA02')).toEqual(['decision-simulation', 'case-analysis', ['case-analysis'], [], 'none', 'CA1 CA2']);
    expect(row('SA03')).toEqual(['decision-simulation', 'case-analysis', ['case-analysis'], [], 'none', 'CA1 CA3']);
    expect(row('SA04')).toEqual(['requirements-board', 'requirements-board', ['case-analysis'], [], 'none', 'CA1']);
    expect(row('SA05')).toEqual(['requirements-board', 'requirements-board', ['case-analysis'], [], 'none', 'CA1']);
  });
  it('builds SA01–SA05 from the blueprint: CA1, CA2 and CA3 are built', () => {
    expect(CASE_STAGES_BUILT).toEqual(['CA1', 'CA2', 'CA3']);
    for (const id of Object.keys(SA_SHAPES)) {
      const b = planning.plannedLessons.find(l => l.lessonId === id)!, o = saFromBlueprint(id, 's', 45);
      expect(o, id).toMatchObject({ slug: b.slug, title: b.title, objectives: b.learningObjectives, concepts: b.concepts, prerequisites: b.prerequisites, difficulty: b.difficulty,
        activity: SA_SHAPES[id].activity, capabilities: ['case-analysis'], visualization: 'none', status: 'complete', version: '1.0.0', blueprintId: id });
    }
    expect(() => saFromBlueprint('SA01', 's', 45, true)).toThrow('SA01 has no optional capability');
  });
  it('throws for a lesson that is not mapped yet and for a stage that is not built', () => {
    expect(() => saFromBlueprint('SA06', 's', 45)).toThrow('SA06: no systems-analysis lesson shape for the blueprint activity uml-designer');
    // A row that needs model-diagram (MD1) or a later case stage (CA4) cannot be built: added for this test only.
    const rows = SA_SHAPES as Record<string, (typeof SA_SHAPES)[string]>;
    try {
      rows.SA14 = { blueprint: 'case-study-board', activity: 'case-analysis', capabilities: ['case-analysis'], visualization: 'none', stages: ['CA1', 'CA4'] };
      expect(() => saFromBlueprint('SA14', 's', 45)).toThrow('SA14: the case-analysis stage CA4 is not built yet (the lesson needs CA1, CA4)');
      rows.SA14 = { ...rows.SA14, stages: ['CA1', 'MD5'] };
      expect(() => saFromBlueprint('SA14', 's', 45)).toThrow('SA14: the model-diagram stage MD5 is not built yet (the lesson needs CA1, MD5)');
      rows.SA06 = { blueprint: 'uml-designer', activity: 'uml-designer', capabilities: ['case-analysis'], visualization: 'none', stages: ['MD1'] };
      expect(() => saFromBlueprint('SA06', 's', 45)).toThrow('SA06: the uml-designer activity is not registered yet');
    } finally { delete rows.SA14; delete rows.SA06; }
    expect(Object.keys(SA_SHAPES)).toHaveLength(5);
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
  it('is a curriculum island after networks with SA01–SA05 written in id order and in its units; the rest stay planned outlines without a page', () => {
    // SA-1 moved it to ISLAND_IDS; MIS-0 prepared information-systems and MIS-1 published it (tests/mis-capability.test.ts);
    // UI-0c prepared ui-design and UI-1 published it (tests/ui-capability.test.ts).
    expect(PREPARED_ISLAND_IDS).toEqual([]);
    expect(ISLAND_IDS).toContain('systems-analysis');
    // The world's order in the cs region: PL, DB, CN, SA, MIS (open since MIS-1, right after SA).
    expect(ISLAND_IDS.indexOf('systems-analysis')).toBe(ISLAND_IDS.indexOf('networks') + 1);
    expect(ISLAND_IDS.indexOf('information-systems')).toBe(ISLAND_IDS.indexOf('systems-analysis') + 1);
    expect(ISLAND_PREFIX['systems-analysis']).toBe('SA');
    expect(curriculum.islands.map(i => i.id)).toContain('systems-analysis');
    const written = lessons.filter(l => l.islandId === 'systems-analysis');
    // SA-1: SA01–SA05, every SA_SHAPES row.
    expect(written.map(l => l.lessonId)).toEqual(['SA01', 'SA02', 'SA03', 'SA04', 'SA05']);
    expect(written.map(l => l.lessonId)).toEqual(Object.keys(SA_SHAPES));
    // SA-1: three units, SA01–SA02, SA03 and SA04–SA05.
    expect(UNITS['systems-analysis']).toMatchObject([{ title: '開發生命週期與方法', lessonIds: ['SA01', 'SA02'] }, { title: '可行性與提案', lessonIds: ['SA03'] },
      { title: '需求', lessonIds: ['SA04', 'SA05'] }]);
    expect(UNITS['systems-analysis']).toHaveLength(3);
    expect(UNITS['systems-analysis'].flatMap(u => u.lessonIds)).toEqual(written.map(l => l.lessonId));
    // Every written lesson has its page, follows its SA_SHAPES row and is complete: case-analysis scenarios and exercises,
    // no program tabs; SA01–SA03 are the case-analysis activity, SA04 and SA05 requirements-board.
    for (const l of written) expect(getLessonBySlug(l.slug)?.lessonId, l.slug).toBe(l.lessonId);
    expect(written.map(l => [l.lessonId, l.capabilities, l.activity, l.visualizationType, l.supportedLanguages, l.lessonStatus, l.version, !!curriculum.contents[l.lessonId]?.cases])).toEqual([
      ['SA01', ['case-analysis'], 'case-analysis', 'none', [], 'complete', '1.0.0', true],
      ['SA02', ['case-analysis'], 'case-analysis', 'none', [], 'complete', '1.0.0', true],
      ['SA03', ['case-analysis'], 'case-analysis', 'none', [], 'complete', '1.0.0', true],
      ['SA04', ['case-analysis'], 'requirements-board', 'none', [], 'complete', '1.0.0', true],
      ['SA05', ['case-analysis'], 'requirements-board', 'none', [], 'complete', '1.0.0', true],
    ]);
    const outline = lessonsOfIsland('systems-analysis');
    expect(outline.map(l => l.lessonId)).toEqual(Array.from({ length: 20 }, (_, i) => `SA${String(i + 1).padStart(2, '0')}`));
    expect(outline.slice(0, written.length).every(l => l.lessonStatus === 'complete' && l.href === `/curriculum/${l.slug}`)).toBe(true);
    for (const l of outline.slice(written.length)) {
      expect([l.lessonStatus, l.href], l.lessonId).toEqual(['planned', undefined]);
      expect(getLessonBySlug(l.slug), l.slug).toBeUndefined();
    }
    // The island is open (available) while its 3D landscape stays planned; the case-analysis activities are implemented.
    // MIS-1: the case-analysis activity is SA's and MIS's (MIS01–MIS03); requirements-board stays SA's among the written islands.
    expect(getIsland('systems-analysis')).toMatchObject({ status: 'available', mapState: 'planned' });
    expect(getActivity('case-analysis')).toMatchObject({ availability: 'implemented', subjects: ['systems-analysis', 'information-systems'] });
    expect(getActivity('requirements-board')).toMatchObject({ availability: 'implemented' });
    expect(getActivity('requirements-board')!.subjects).toContain('systems-analysis');
  });
  it('accepts written SA lessons now, and still rejects a lesson of an island that is not a curriculum island', () => {
    const prepared = 'is prepared for authoring, not a curriculum island yet';
    expect(validateCurriculum({ ...curriculum, lessons: [meta], contents: { SA03: caseLesson() } }).filter(p => p.includes(prepared))).toEqual([]);
    // MIS-1 opened information-systems and UI-1 ui-design, the examples before; ux-research is still an outline.
    const elsewhere = { ...meta, islandId: 'ux-research' } as unknown as LessonMeta;
    expect(validateCurriculum({ ...curriculum, lessons: [elsewhere], contents: { SA03: caseLesson() } }))
      .toContain(`SA03: ux-research ${prepared}: move it to ISLAND_IDS with its first written lesson`);
  });
  it('keeps case-analysis to the SA and MIS lessons and the † exercises of UI01–UI03: every other lesson is as it was, and the curriculum is valid', () => {
    // MIS-1: the information-systems lessons are written on the same capability. UI-1: UI01–UI03 add case exercises beside
    // their web-code pages (the owner-approved pairing): they declare the capability and have cases, but their activity is
    // web-code's (dom-explorer, visual-hierarchy). No other lesson declares it.
    for (const l of curriculum.lessons) {
      const cases = l.islandId === 'systems-analysis' || l.islandId === 'information-systems', paired = ['UI01', 'UI02', 'UI03'].includes(l.lessonId);
      expect(l.capabilities.includes('case-analysis'), l.lessonId).toBe(cases || paired);
      expect((CASE_ACTIVITIES as readonly string[]).includes(l.activity ?? ''), l.lessonId).toBe(cases);
      expect(curriculum.contents[l.lessonId]?.cases !== undefined, l.lessonId).toBe(cases || paired);
      if (paired) expect(l.capabilities, l.lessonId).toEqual(['web-code', 'case-analysis']);
    }
    expect(curriculum.lessons.filter(l => l.capabilities.includes('case-analysis')).map(l => l.islandId).filter((id, i, all) => all.indexOf(id) === i)).toEqual(['systems-analysis', 'information-systems', 'ui-design']);
    expect(validateCurriculum(curriculum)).toEqual([]);
  });
});
