import { describe, expect, it } from 'vitest';
import { curriculum } from '@/content/curriculum';
import { MIS_SHAPES, MODEL_STAGES_BUILT, SA_SHAPES, saFromBlueprint } from '@/content/curriculum/lessons';
import { CASE_ACTIVITIES, LESSON_ACTIVITIES, LESSON_CAPABILITIES, MODEL_ACTIVITIES, validateContent, validateCurriculum, type LessonContent, type LessonMeta } from '@/content/curriculum/schema';
import { getActivity } from '@/content/world/activities';
import planning from '@/content/world/planning-data.json';
import { publishProblems } from '@/lib/curriculum/publish-gate';
import { SA06 } from '@/content/curriculum/content/SA06';
import { modelContent, modelLesson, modelMeta } from './support/model-fixture';
import { problemsWith, validateOwnLessons } from './support/validate-lessons';

/*
 * MD1 (SA-0b; docs/curriculum/SA0_MODEL_DIAGRAM_CAPABILITY.md §4, §7, "MD1 實作紀錄"): the model-diagram capability's
 * registration. The capability and its uml-designer activity, the two-way binding of capability and `content.models`,
 * the pairing (model-diagram with case-analysis and visualization, and case-analysis with it; since MD3 both with
 * program-code, tests/model-class-capability.test.tsx), the SA06 row (uml-designer, model-diagram + case-analysis, MD1 + CA1), the stages that are
 * not built, and every published lesson exactly as before. A synthetic SA06 lesson (tests/support/model-fixture.ts) passes
 * the validator and the publish gate; it is not registered. The engine is tests/model-diagram.test.ts, the editor
 * tests/model-editor-dom.test.tsx. SA-2a (2026-12-06) published the real SA06 (content/SA06.ts): it is the one lesson that
 * declares model-diagram, uml-designer is implemented, and every other published lesson is as before.
 */
const meta = modelMeta();

validateOwnLessons(curriculum.lessons.filter(l => l.capabilities.includes('model-diagram')));

describe('registration: the model-diagram capability and its activity', () => {
  it('registers model-diagram with uml-designer (MD1) and process-model (MD2)', () => {
    expect(LESSON_CAPABILITIES).toContain('model-diagram');
    expect(MODEL_ACTIVITIES).toEqual(['uml-designer', 'process-model']);
    // UI-1 registered visual-hierarchy (web-code's, UI0 UI-0c record) after uml-designer; MD2 appends process-model.
    // Side by side in this order, wherever later islands (AG-1) add theirs.
    expect(LESSON_ACTIVITIES.slice(LESSON_ACTIVITIES.indexOf('uml-designer')).slice(0, 3)).toEqual(['uml-designer', 'visual-hierarchy', 'process-model']);
    expect(MODEL_STAGES_BUILT).toEqual(['MD1', 'MD2', 'MD3', 'MD4', 'MD5', 'MD6', 'MD7']);
  });
  it('binds capability and content both ways', () => {
    expect(validateContent(meta, modelLesson(), curriculum.visualizations)).toEqual([]);
    expect(validateContent(meta, { ...modelLesson(), models: undefined }, curriculum.visualizations)).toContain('SA06: the model-diagram capability needs its content');
    const db01 = curriculum.lessons.find(l => l.lessonId === 'DB01')!;
    expect(validateContent(db01, { ...curriculum.contents.DB01!, models: modelContent() }, curriculum.visualizations))
      .toContain('DB01: has model-diagram content without the model-diagram capability');
    // The validator's own problems come with the lesson id.
    const broken: LessonContent = { ...modelLesson(), models: { ...modelContent(), diagrams: [{ ...modelContent().diagrams[0], shows: ['uc.orphan'] }, ...modelContent().diagrams.slice(1)] } };
    expect(validateContent(meta, broken, curriculum.visualizations)).toEqual(['SA06: diagram uc-cafeteria: says it shows uc.orphan, which it does not break']);
  });
  it('counts diagrams as examples and model exercises as exercises, each diagram shown in a section', () => {
    const hidden: LessonContent = { ...modelLesson(), sections: modelLesson().sections.map(s => ({ ...s, blocks: s.blocks.filter(b => !(b.type === 'example' && b.id === 'uc-wrong')) })) };
    expect(validateContent(meta, hidden, curriculum.visualizations)).toEqual(['SA06: example uc-wrong is never shown']);
    // Without the case-analysis part (and its capability) the lesson still has three examples and an exercise.
    const alone: LessonMeta = { ...meta, capabilities: ['model-diagram'] };
    expect(validateContent(alone, { ...modelLesson(), cases: undefined, sections: modelLesson().sections.map(s => ({ ...s, blocks: s.blocks.filter(b => !(b.type === 'example' && b.id === 'borrow-flow')) })) }, curriculum.visualizations)).toEqual([]);
    const two: LessonContent = { ...modelLesson(), cases: undefined, models: { ...modelContent(), diagrams: modelContent().diagrams.slice(0, 2), exercises: [] } };
    const problems = validateContent(alone, { ...two, sections: two.sections.map(s => ({ ...s, blocks: s.blocks.filter(b => b.type !== 'example' || ['uc-cafeteria', 'uc-generalization'].includes(b.id)) })) }, curriculum.visualizations);
    expect(problems).toEqual(['SA06: needs at least 3 examples', 'SA06: needs at least one exercise']);
  });
  it('pairs model-diagram with case-analysis, visualization and (MD3) program-code only, and binds uml-designer to it', () => {
    // One lesson at a time (its own content only), so each check stays cheap.
    const one = (id: string, patch: Partial<LessonMeta>) => validateCurriculum({ ...curriculum, lessons: curriculum.lessons.filter(l => l.lessonId === id).map(l => ({ ...l, ...patch })),
      contents: { [id]: curriculum.contents[id as LessonMeta['lessonId']] } }).filter(p => p.startsWith(id));
    const db01 = (patch: Partial<LessonMeta>) => one('DB01', patch);
    expect(db01({ activity: 'uml-designer' })).toContain('DB01: activity uml-designer needs the model-diagram capability');
    expect(db01({ activity: 'process-model' })).toContain('DB01: activity process-model needs the model-diagram capability');
    expect(db01({ capabilities: ['sql', 'model-diagram'] })).toContain('DB01: model-diagram is combined with case-analysis and visualization and program-code only');
    expect(db01({ capabilities: ['model-diagram'], queryLanguage: undefined, activity: 'sql-playground' }))
      .toEqual(expect.arrayContaining(['DB01: a model-diagram lesson names uml-designer, process-model or challenge-stages as its activity']));
    // With case-analysis, either capability's activity will do (SA06: uml-designer; SA14 will be case-analysis), or a capstone.
    const studio = /combined with|as its activity|needs the (model-diagram|case-analysis) capability/;
    for (const activity of ['uml-designer', 'process-model', ...CASE_ACTIVITIES] as const)
      expect(db01({ capabilities: ['model-diagram', 'case-analysis'], queryLanguage: undefined, activity }).filter(p => studio.test(p)), activity).toEqual([]);
    expect(db01({ capabilities: ['model-diagram', 'case-analysis', 'visualization'], queryLanguage: undefined, activity: 'challenge-stages' }).filter(p => studio.test(p))).toEqual([]);
    // Said once, by case-analysis (the list names both capabilities' activities).
    expect(db01({ capabilities: ['model-diagram', 'case-analysis'], queryLanguage: undefined, activity: 'sql-playground' }).filter(p => studio.test(p)))
      .toEqual(['DB01: a case-analysis lesson names case-analysis, requirements-board, kpi-dashboard, uml-designer, process-model or challenge-stages as its activity']);
    // MD3 (§14.1a, 1): program-code takes model-diagram (what F01 lacks is only the content); with sql it is still rejected.
    expect(one('F01', { capabilities: ['program-code', 'model-diagram'] })).toEqual(['F01: the model-diagram capability needs its content']);
    expect(one('F01', { capabilities: ['program-code', 'sql'] })).toContain('F01: program-code stands alone (model-diagram and case-analysis are its only companions)');
  });
});

describe('the SA06 row and the stages that are not built', () => {
  it('maps SA06 to uml-designer on model-diagram and case-analysis, with MD1 and CA1, built from the blueprint', () => {
    expect(SA_SHAPES.SA06).toEqual({ blueprint: 'uml-designer', activity: 'uml-designer', capabilities: ['model-diagram', 'case-analysis'], visualization: 'none', stages: ['MD1', 'CA1'] });
    const b = planning.plannedLessons.find(l => l.lessonId === 'SA06')!;
    expect(saFromBlueprint('SA06', 's', 50)).toMatchObject({ slug: 'use-case-modeling', title: b.title, objectives: b.learningObjectives, concepts: b.concepts,
      prerequisites: ['SA05'], activity: 'uml-designer', capabilities: ['model-diagram', 'case-analysis'], visualization: 'none', status: 'complete', version: '1.0.0', blueprintId: 'SA06' });
    expect(meta).toMatchObject({ lessonId: 'SA06', capabilities: ['model-diagram', 'case-analysis'], activity: 'uml-designer', supportedLanguages: [] });
  });
  it('maps SA07 (MD2), SA08 (MD3), SA09 (MD4), SA10 (MD5), SA11 (MD3, SA-3), SA12 (MD6), SA-4\'s SA13–SA16 and SA-6\'s SA20, and throws for the model-diagram stage after MD7', () => {
    expect(Object.keys(SA_SHAPES).at(-1)).toBe('SA20');
    expect(SA_SHAPES.SA07).toEqual({ blueprint: 'process-model', activity: 'process-model', capabilities: ['model-diagram'], visualization: 'none', stages: ['MD1', 'MD2'] });
    // MD3: class diagrams alone, or with the same classes as programs (†), as SA-2c writes it.
    expect(SA_SHAPES.SA08).toEqual({ blueprint: 'uml-designer', activity: 'uml-designer', capabilities: ['model-diagram'], optional: ['program-code'], visualization: 'none', stages: ['MD1', 'MD3'] });
    // MD4: sequence diagrams, beside a class diagram.
    expect(SA_SHAPES.SA09).toEqual({ blueprint: 'uml-designer', activity: 'uml-designer', capabilities: ['model-diagram'], visualization: 'none', stages: ['MD1', 'MD3', 'MD4'] });
    // MD5: activity diagrams (on MD2's flow core) and state machines, alone or with the state machine as a program (†).
    expect(SA_SHAPES.SA10).toEqual({ blueprint: 'uml-designer', activity: 'uml-designer', capabilities: ['model-diagram'], optional: ['program-code'], visualization: 'none', stages: ['MD1', 'MD2', 'MD5'] });
    // SA-3: the design principles, a program lesson with class diagrams beside it.
    expect(SA_SHAPES.SA11).toEqual({ blueprint: 'uml-designer', activity: 'uml-designer', capabilities: ['model-diagram', 'program-code'], visualization: 'none', stages: ['MD1', 'MD3'] });
    // MD6: architecture diagrams, beside the weighted comparison of styles (a case); it names the activity this notation belongs to.
    expect(SA_SHAPES.SA12).toEqual({ blueprint: 'architecture-diagram', activity: 'uml-designer', capabilities: ['model-diagram', 'case-analysis'], visualization: 'none', stages: ['MD1', 'MD6', 'CA1'] });
    // SA-4: the patterns' class diagrams (MD3) and what a change affects (MD6); the form's flow (MD5's activity diagram); C4 (MD6); SA16 has no diagrams.
    expect(SA_SHAPES.SA13).toEqual({ blueprint: 'uml-designer', activity: 'uml-designer', capabilities: ['model-diagram', 'program-code'], visualization: 'none', stages: ['MD1', 'MD3', 'MD6'] });
    expect(SA_SHAPES.SA14).toEqual({ blueprint: 'case-study-board', activity: 'case-analysis', capabilities: ['case-analysis', 'model-diagram'], visualization: 'none', stages: ['CA1', 'CA2', 'CA4', 'MD1', 'MD2', 'MD5'] });
    expect(SA_SHAPES.SA15).toEqual({ blueprint: 'architecture-diagram', activity: 'uml-designer', capabilities: ['model-diagram', 'case-analysis'], visualization: 'none', stages: ['MD1', 'MD6', 'CA1'] });
    expect(SA_SHAPES.SA16.capabilities).not.toContain('model-diagram');
    // SA-5 has no diagrams; SA-6, the capstone, draws with all of MD1 and MD3–MD6.
    for (const id of ['SA17', 'SA18', 'SA19']) expect(SA_SHAPES[id].capabilities, id).not.toContain('model-diagram');
    expect(SA_SHAPES.SA20).toEqual({ blueprint: 'challenge-stages', activity: 'challenge-stages', capabilities: ['model-diagram', 'case-analysis', 'visualization'], visualization: 'challenge-stages', stages: ['MD1', 'MD3', 'MD4', 'MD5', 'MD6', 'CA1'] });
    const rows = SA_SHAPES as Record<string, (typeof SA_SHAPES)[string]>, sa20 = rows.SA20;
    try {
      for (const stage of ['MD8']) {
        rows.SA20 = { blueprint: 'challenge-stages', activity: 'uml-designer', capabilities: ['model-diagram'], visualization: 'none', stages: ['MD1', stage] };
        expect(() => saFromBlueprint('SA20', 's', 45), stage).toThrow(`SA20: the model-diagram stage ${stage} is not built yet (the lesson needs MD1, ${stage})`);
      }
    } finally { rows.SA20 = sa20; }
    expect(Object.keys(SA_SHAPES)).toEqual(['SA01', 'SA02', 'SA03', 'SA04', 'SA05', 'SA06', 'SA07', 'SA08', 'SA09', 'SA10', 'SA11', 'SA12', 'SA13', 'SA14', 'SA15', 'SA16', 'SA17', 'SA18', 'SA19', 'SA20']);
    // MIS shares the stage families: MIS04 and MIS08 take model-diagram (MD1, MD2) in their 1.1.0 (MIS-BPMN), no other MIS row.
    expect(Object.entries(MIS_SHAPES).filter(([, s]) => s.capabilities.includes('model-diagram')).map(([id, s]) => [id, s.stages])).toEqual([
      ['MIS04', ['CA1', 'CA2', 'MD1', 'MD2']], ['MIS08', ['CA1', 'CA2', 'MD1', 'MD2']]]);
  });
});

describe('the synthetic SA06 lesson (tests/support/model-fixture.ts)', () => {
  it('passes the validator and the publish gate, and is valid in a curriculum, but is not registered', () => {
    expect(validateContent(meta, modelLesson(), curriculum.visualizations)).toEqual([]);
    expect(publishProblems(meta, modelLesson())).toEqual([]);
    // SA-2a: in place of the published SA06, the curriculum would have no problem at all.
    expect(problemsWith({ lessons: curriculum.lessons.map(l => l.lessonId === 'SA06' ? meta : l), contents: { SA06: modelLesson() } })).toEqual([]);
    // SA-2a: what is registered is the lesson's own content (content/SA06.ts), once, never the fixture.
    expect(curriculum.lessons.filter(l => l.lessonId === 'SA06')).toHaveLength(1);
    expect(curriculum.contents.SA06).toBe(SA06);
    expect(curriculum.contents.SA06!.models!.exercises.map(e => e.id)).not.toEqual(modelContent().exercises.map(e => e.id));
  });
});

describe('every published lesson: SA06 (SA-2a), SA07 (SA-2b), SA08 and SA09 (SA-2c), SA10 and SA11 (SA-3), SA12–SA15 (SA-4), SA20 (SA-6), MIS04 and MIS08 (MIS-BPMN), DSY11 (DSY-4), UX02 (UX-1), UX10 and UX12 (UX-3) and UX15 (UX-4) on model-diagram, every other as before', () => {
  it('only SA06–SA15, SA20, MIS04, MIS08, UX02, UX10, UX12, UX15 and DSY11 declare model-diagram and have models; SA06, SA08–SA13 and SA15 name uml-designer, SA07 and DSY11 process-model, SA14, MIS04, MIS08, UX02, UX10 and UX12 keep case-analysis, SA20 and UX15 are challenge-stages; both activities are implemented', () => {
    for (const l of curriculum.lessons) {
      const uml = ['SA06', 'SA08', 'SA09', 'SA10', 'SA11', 'SA12', 'SA13', 'SA15'].includes(l.lessonId), sa07 = l.lessonId === 'SA07', mis = ['MIS04', 'MIS08', 'SA14'].includes(l.lessonId), dsy11 = l.lessonId === 'DSY11', ux = ['UX02', 'UX10', 'UX12'].includes(l.lessonId), capstone = ['SA20', 'UX15'].includes(l.lessonId);
      expect(l.capabilities.includes('model-diagram'), l.lessonId).toBe(uml || sa07 || mis || dsy11 || ux || capstone);
      expect(l.activity === 'uml-designer', l.lessonId).toBe(uml);
      expect(l.activity === 'process-model', l.lessonId).toBe(sa07 || dsy11);
      expect(curriculum.contents[l.lessonId]?.models !== undefined, l.lessonId).toBe(uml || sa07 || mis || dsy11 || ux || capstone);
    }
    // MIS-BPMN: MIS04 and MIS08 are 1.1.0, their case exercises first (the case-analysis activity) and one BPMN example and one
    // BPMN exercise each, beside the cases they had in 1.0.0.
    for (const id of ['MIS04', 'MIS08'] as const) {
      expect(curriculum.lessons.find(l => l.lessonId === id), id).toMatchObject({ capabilities: ['case-analysis', 'model-diagram'], activity: 'case-analysis', lessonStatus: 'complete', version: '1.1.0' });
      const c = curriculum.contents[id]!;
      expect([c.models!.diagrams.map(d => d.diagram.notation), c.models!.exercises.map(e => e.solution.notation), !!c.cases], id).toEqual([['bpmn'], ['bpmn'], true]);
    }
    // SA-2a: SA06 has the content its shape asks for: model diagrams and exercises beside the use-case description's cases.
    expect(curriculum.lessons.find(l => l.lessonId === 'SA06')).toMatchObject({ capabilities: ['model-diagram', 'case-analysis'], activity: 'uml-designer', lessonStatus: 'complete', version: '1.0.1' });
    expect([SA06.models!.diagrams.length > 0, SA06.models!.exercises.length > 0, !!SA06.cases]).toEqual([true, true, true]);
    // MD1: uml-designer stayed planned until a lesson used it; SA-2a: SA06 is complete, so it is implemented.
    expect(getActivity('uml-designer')).toMatchObject({ availability: 'implemented', version: '1.0.0', subjects: ['systems-analysis'] });
    // SA-2b: SA07 is model-diagram alone, BPMN and DFD diagrams and exercises (no use-case description); MD2's process-model
    // stayed planned until SA07 used it, so it is implemented now, described by its own text equivalent.
    expect(curriculum.lessons.find(l => l.lessonId === 'SA07')).toMatchObject({ capabilities: ['model-diagram'], activity: 'process-model', lessonStatus: 'complete', version: '1.0.0' });
    const sa07 = curriculum.contents.SA07!;
    expect([[...new Set(sa07.models!.diagrams.map(d => d.diagram.notation))].sort(), [...new Set(sa07.models!.exercises.map(e => e.solution.notation))].sort(), !!sa07.cases])
      .toEqual([['bpmn', 'dfd'], ['bpmn', 'dfd'], false]);
    // SA-2c: SA08 is class diagrams (MD3) with the same classes as programs, SA09 sequence diagrams (MD4) with the class
    // diagrams they are compared with; each exercise of SA09 uses one of the two notations, or both (one fixed beside).
    const notations = (id: 'SA08' | 'SA09' | 'SA10' | 'SA11' | 'SA12' | 'SA13' | 'SA14' | 'SA15' | 'SA20' | 'UX10' | 'UX12' | 'UX15') => { const m = curriculum.contents[id]!.models!; return [[...new Set(m.diagrams.map(d => d.diagram.notation))].sort(), m.exercises.map(e => [e.solution.notation, ...(e.fixed ?? []).map(f => f.diagram.notation)]), !!curriculum.contents[id]!.cases]; };
    expect(curriculum.lessons.find(l => l.lessonId === 'SA08')).toMatchObject({ capabilities: ['model-diagram', 'program-code'], activity: 'uml-designer', lessonStatus: 'complete', version: '1.0.0' });
    expect(notations('SA08')).toEqual([['class'], [['class'], ['class'], ['class']], false]);
    expect(curriculum.lessons.find(l => l.lessonId === 'SA09')).toMatchObject({ capabilities: ['model-diagram'], activity: 'uml-designer', lessonStatus: 'complete', version: '1.0.0' });
    expect(notations('SA09')).toEqual([['class', 'sequence'], [['sequence'], ['sequence', 'class'], ['class', 'sequence']], false]);
    // SA-3: SA10 is an activity diagram and state machines (MD5), with the state machine as a program; SA11 is class
    // diagrams (MD3) beside the refactoring program.
    expect(curriculum.lessons.find(l => l.lessonId === 'SA10')).toMatchObject({ capabilities: ['model-diagram', 'program-code'], activity: 'uml-designer', lessonStatus: 'complete', version: '1.0.0' });
    expect(notations('SA10')).toEqual([['activity', 'state'], [['activity'], ['state'], ['state']], false]);
    expect(curriculum.lessons.find(l => l.lessonId === 'SA11')).toMatchObject({ capabilities: ['model-diagram', 'program-code'], activity: 'uml-designer', lessonStatus: 'complete', version: '1.0.0' });
    expect(notations('SA11')).toEqual([['class'], [['class'], ['class'], ['class']], false]);
    // SA-4: SA12 and SA15 are architecture diagrams (MD6) with cases; SA15's container diagram is beside its context diagram.
    // SA13 is class diagrams beside programs; SA14 is cases with an activity diagram.
    for (const [id, version] of [['SA12', '1.0.0'], ['SA15', '1.0.1']] as const) expect(curriculum.lessons.find(l => l.lessonId === id), id).toMatchObject({ capabilities: ['model-diagram', 'case-analysis'], activity: 'uml-designer', lessonStatus: 'complete', version });
    expect(notations('SA12')).toEqual([['component'], [['component'], ['component']], true]);
    expect(curriculum.lessons.find(l => l.lessonId === 'SA13')).toMatchObject({ capabilities: ['model-diagram', 'program-code'], activity: 'uml-designer', lessonStatus: 'complete', version: '1.0.0' });
    expect(notations('SA13')).toEqual([['class'], [['class'], ['class'], ['class']], false]);
    expect(curriculum.lessons.find(l => l.lessonId === 'SA14')).toMatchObject({ capabilities: ['case-analysis', 'model-diagram'], activity: 'case-analysis', lessonStatus: 'complete', version: '1.0.0' });
    expect(notations('SA14')).toEqual([['activity'], [['activity']], true]);
    expect(notations('SA15')).toEqual([['component'], [['component'], ['component', 'component']], true]);
    // SA-6: the capstone draws four kinds of diagram, two of them beside one they must agree with.
    expect(curriculum.lessons.find(l => l.lessonId === 'SA20')).toMatchObject({ capabilities: ['model-diagram', 'case-analysis', 'visualization'], activity: 'challenge-stages', lessonStatus: 'complete', version: '1.0.0' });
    expect(notations('SA20')).toEqual([['class', 'sequence'], [['use-case'], ['sequence', 'class'], ['state'], ['component', 'component']], true]);
    // DSY-4: DSY11 pairs model-diagram with case-analysis as SA06 does, under process-model: BPMN only.
    expect(curriculum.lessons.find(l => l.lessonId === 'DSY11')).toMatchObject({ capabilities: ['model-diagram', 'case-analysis'], activity: 'process-model', lessonStatus: 'complete', version: '1.0.0' });
    const dsy11 = curriculum.contents.DSY11!;
    expect([[...new Set(dsy11.models!.diagrams.map(d => d.diagram.notation))], dsy11.models!.exercises.map(e => e.solution.notation), !!dsy11.cases]).toEqual([['bpmn'], ['bpmn'], true]);
    // UX-1: UX02's BPMN is beside its case exercises (the case-analysis activity), as MIS04's, in its 1.0.0: two examples and one exercise.
    expect(curriculum.lessons.find(l => l.lessonId === 'UX02')).toMatchObject({ capabilities: ['case-analysis', 'model-diagram'], activity: 'case-analysis', lessonStatus: 'complete', version: '1.0.0' });
    const ux02 = curriculum.contents.UX02!;
    expect([ux02.models!.diagrams.map(d => d.diagram.notation), ux02.models!.exercises.map(e => e.solution.notation), !!ux02.cases]).toEqual([['bpmn', 'bpmn'], ['bpmn'], true]);
    // UX-3: UX10 draws two site maps (MD7), UX12 two user flows in UX02's BPMN, both beside their cases.
    for (const id of ['UX10', 'UX12']) expect(curriculum.lessons.find(l => l.lessonId === id), id).toMatchObject({ capabilities: ['case-analysis', 'model-diagram'], activity: 'case-analysis', lessonStatus: 'complete', version: '1.0.0' });
    expect(notations('UX10')).toEqual([['sitemap'], [['sitemap'], ['sitemap']], true]);
    expect(notations('UX12')).toEqual([['bpmn'], [['bpmn'], ['bpmn']], true]);
    // UX-4: the capstone draws one of each, beside its cases.
    expect(curriculum.lessons.find(l => l.lessonId === 'UX15')).toMatchObject({ capabilities: ['case-analysis', 'model-diagram', 'visualization'], activity: 'challenge-stages', lessonStatus: 'complete', version: '1.0.0' });
    expect(notations('UX15')).toEqual([['bpmn', 'sitemap'], [['sitemap'], ['bpmn']], true]);
    // The blueprint plans process-model on the UX research island too, but UX02, UX09, UX10 and UX12 are published as
    // case-analysis; UX-3 published the last two, so no lesson there names it any more.
    expect(getActivity('process-model')).toMatchObject({ availability: 'implemented', version: '1.0.0', subjects: ['systems-analysis', 'design-systems'] });
    expect(getActivity('process-model')?.accessibility.textAlternative).toContain('BPMN 的池、泳道');
  });
});
