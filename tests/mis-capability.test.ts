import { describe, expect, it } from 'vitest';
import { curriculum, getLessonBySlug, lessons } from '@/content/curriculum';
import { CASE_STAGES_BUILT, cicdFromBlueprint, kubeFromBlueprint, llmFromBlueprint, MIS_SHAPES, misFromBlueprint, saFromBlueprint } from '@/content/curriculum/lessons';
import { CASE_ACTIVITIES, ISLAND_IDS, ISLAND_PREFIX, LESSON_ACTIVITIES, LESSON_CAPABILITIES, PREPARED_ISLAND_IDS, validateContent, validateCurriculum, type LessonContent, type LessonMeta } from '@/content/curriculum/schema';
import { UNITS } from '@/content/curriculum/units';
import { getIsland } from '@/content/world';
import { getActivity } from '@/content/world/activities';
import { lessonsOfIsland } from '@/content/world/catalog';
import planning from '@/content/world/planning-data.json';
import { publishProblems } from '@/lib/curriculum/publish-gate';
import { caseLesson } from './support/case-fixture';
import { validateTerminalLessonsFirst } from './support/terminal-replays';

/*
 * MIS-0 (docs/curriculum/MIS0_CASE_ANALYSIS_CAPABILITY.md §3, §4.4): the information-systems island (管理資訊系統島)
 * prepared for authoring on the existing case-analysis capability, with no new capability, activity or engine stage,
 * and the per-lesson mapping MIS_SHAPES (MIS01–MIS03: built stages only, no product owner's decision). MIS04 and MIS05
 * wait for the decision on teaching MIS04's process models without drawings (§9.1, item 1), MIS06 on for CA7–CA11 too.
 * The case-analysis engine is tests/case-analysis.test.ts; SA's use of it is tests/sa-capability.test.ts.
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

validateTerminalLessonsFirst();

describe('registration: the information-systems island on the case-analysis capability', () => {
  it('prepares information-systems with the MIS prefix and no units; it is not a curriculum island yet', () => {
    expect(PREPARED_ISLAND_IDS).toEqual(['information-systems']);
    expect(ISLAND_IDS).not.toContain('information-systems');
    expect(ISLAND_PREFIX['information-systems']).toBe('MIS');
    expect(UNITS['information-systems']).toEqual([]);
    expect(curriculum.islands.map(i => i.id)).not.toContain('information-systems');
  });
  it('adds no capability, activity or engine stage: kpi-dashboard comes with CA8, model-diagram is not built', () => {
    expect(LESSON_CAPABILITIES).toContain('case-analysis');
    expect(LESSON_CAPABILITIES).not.toContain('model-diagram');
    expect(CASE_ACTIVITIES).toEqual(['case-analysis', 'requirements-board']);
    // The blueprint names of the MIS lessons stay unregistered (§4.3); kpi-dashboard is registered with CA8 (MIS-2).
    for (const a of ['kpi-dashboard', 'case-study-board', 'decision-simulation', 'process-model', 'cost-calculator', 'data-explorer']) expect(LESSON_ACTIVITIES, a).not.toContain(a);
    expect(CASE_STAGES_BUILT).toEqual(['CA1', 'CA2', 'CA3']);
  });
  it('lets an MIS lesson be written and validated, and keeps it out of the curriculum until the island moves to ISLAND_IDS', () => {
    const meta = misMeta('MIS01'), content: LessonContent = { ...caseLesson(), lessonId: 'MIS01' };
    expect(validateContent(meta, content, curriculum.visualizations)).toEqual([]);
    expect(publishProblems(meta, content)).toEqual([]);
    // The prefix belongs to the island now (no "does not belong to information-systems"); the only problem left is that
    // the island is prepared, not a curriculum island.
    const f01 = curriculum.lessons.find(l => l.lessonId === 'F01')!;
    const problems = validateCurriculum({ ...curriculum, lessons: [f01, meta], contents: { F01: curriculum.contents.F01, MIS01: content } });
    expect(problems.filter(p => p.startsWith('MIS01'))).toEqual(['MIS01: information-systems is prepared for authoring, not a curriculum island yet: move it to ISLAND_IDS with its first written lesson']);
  });
});

describe('misFromBlueprint (MIS_SHAPES)', () => {
  it('maps MIS01–MIS03 only, each matching the blueprint activity', () => {
    expect(Object.keys(MIS_SHAPES)).toEqual(['MIS01', 'MIS02', 'MIS03']);
    for (const [id, s] of Object.entries(MIS_SHAPES)) expect(s.blueprint, id).toBe(blueprint(id).activity);
  });
  it('maps every row as planned (asserted one by one)', () => {
    const row = (id: string) => { const s = MIS_SHAPES[id]; return [s.blueprint, s.activity, s.capabilities, s.optional ?? [], s.visualization, s.stages.join(' ')]; };
    expect(row('MIS01')).toEqual(['case-study-board', 'case-analysis', ['case-analysis'], [], 'none', 'CA1']);
    expect(row('MIS02')).toEqual(['case-study-board', 'case-analysis', ['case-analysis'], [], 'none', 'CA1']);
    expect(row('MIS03')).toEqual(['decision-simulation', 'case-analysis', ['case-analysis'], [], 'none', 'CA1 CA2']);
  });
  it('builds MIS01–MIS03 from the blueprint: titles, objectives and prerequisites come from planning-data', () => {
    expect(['MIS01', 'MIS02', 'MIS03'].map(id => [id, misFromBlueprint(id, 's', 45).title, misFromBlueprint(id, 's', 45).prerequisites])).toEqual([
      ['MIS01', '資訊系統與組織', ['F01']], ['MIS02', '資訊系統的類型', ['MIS01']], ['MIS03', '資訊系統策略與競爭優勢', ['MIS01']]]);
    for (const id of Object.keys(MIS_SHAPES)) {
      const b = blueprint(id), o = misFromBlueprint(id, 's', 45);
      expect(o.objectives.length, id).toBeGreaterThanOrEqual(3);
      expect(o, id).toMatchObject({ slug: b.slug, title: b.title, summary: 's', minutes: 45, objectives: b.learningObjectives, concepts: b.concepts, difficulty: b.difficulty,
        prerequisites: b.prerequisites, recommended: b.recommended, apcs: ['none'], activity: 'case-analysis', capabilities: ['case-analysis'], visualization: 'none',
        status: 'complete', version: '1.0.0', blueprintId: id });
    }
    expect(() => misFromBlueprint('MIS01', 's', 45, true)).toThrow('MIS01 has no optional capability');
  });
  it('throws for a lesson that has no row yet: MIS04 waits for the owner decision, MIS06 for CA7 and CA9 too', () => {
    expect(() => misFromBlueprint('MIS04', 's', 45)).toThrow('MIS04: no information-systems lesson shape for the blueprint activity process-model');
    expect(() => misFromBlueprint('MIS05', 's', 45)).toThrow('MIS05: no information-systems lesson shape for the blueprint activity cost-calculator');
    expect(() => misFromBlueprint('MIS06', 's', 45)).toThrow('MIS06: no information-systems lesson shape for the blueprint activity data-explorer');
    expect(() => misFromBlueprint('MIS20', 's', 45)).toThrow('MIS20: no information-systems lesson shape for the blueprint activity challenge-stages');
  });
  it('throws for a stage that is not built, a two-digit one included, and for an activity that is not registered', () => {
    // Rows the design plans (§3.1), added for this test only.
    const rows = MIS_SHAPES as Record<string, (typeof MIS_SHAPES)[string]>, mis02 = rows.MIS02;
    try {
      rows.MIS06 = { blueprint: 'data-explorer', activity: 'case-analysis', capabilities: ['case-analysis'], visualization: 'none', stages: ['CA1', 'CA7', 'CA9'] };
      expect(() => misFromBlueprint('MIS06', 's', 45)).toThrow('MIS06: the case-analysis stage CA7 is not built yet (the lesson needs CA1, CA7, CA9)');
      rows.MIS10 = { blueprint: 'decision-simulation', activity: 'case-analysis', capabilities: ['case-analysis'], visualization: 'none', stages: ['CA1', 'CA10'] };
      expect(() => misFromBlueprint('MIS10', 's', 45)).toThrow('MIS10: the case-analysis stage CA10 is not built yet (the lesson needs CA1, CA10)');
      rows.MIS08 = { blueprint: 'process-model', activity: 'case-analysis', capabilities: ['case-analysis'], visualization: 'none', stages: ['CA1', 'MD2'] };
      expect(() => misFromBlueprint('MIS08', 's', 45)).toThrow('MIS08: the model-diagram stage MD2 is not built yet (the lesson needs CA1, MD2)');
      rows.MIS07 = { blueprint: 'kpi-dashboard', activity: 'kpi-dashboard', capabilities: ['case-analysis'], visualization: 'none', stages: ['CA1'] };
      expect(() => misFromBlueprint('MIS07', 's', 45)).toThrow('MIS07: the kpi-dashboard activity is not registered yet');
      rows.MIS02 = { ...rows.MIS02, stages: ['CA1', 'XY1'] };
      expect(() => misFromBlueprint('MIS02', 's', 45)).toThrow('MIS02: unknown engine stage XY1');
    } finally { delete rows.MIS06; delete rows.MIS10; delete rows.MIS08; delete rows.MIS07; rows.MIS02 = mis02; }
    expect(Object.keys(MIS_SHAPES)).toEqual(['MIS01', 'MIS02', 'MIS03']);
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

describe('the information-systems island: prepared in MIS-0, nothing published', () => {
  it('has no written lesson and no page; its 20 lessons stay planned outlines and the island stays planned in the world', () => {
    expect(lessons.filter(l => l.islandId === 'information-systems')).toEqual([]);
    const outline = lessonsOfIsland('information-systems');
    expect(outline.map(l => l.lessonId)).toEqual(Array.from({ length: 20 }, (_, i) => `MIS${String(i + 1).padStart(2, '0')}`));
    for (const l of outline) {
      expect([l.lessonStatus, l.href], l.lessonId).toEqual(['planned', undefined]);
      expect(getLessonBySlug(l.slug), l.slug).toBeUndefined();
    }
    expect(getIsland('information-systems')).toMatchObject({ status: 'planned', mapState: 'planned' });
    // The case-analysis activity is still SA's only.
    expect(getActivity('case-analysis')).toMatchObject({ availability: 'implemented', subjects: ['systems-analysis'] });
  });
  it('changes no published lesson: case-analysis stays with SA01–SA05, every lesson is on a curriculum island, and the curriculum is valid', () => {
    expect(curriculum.lessons.filter(l => l.capabilities.includes('case-analysis')).map(l => l.lessonId)).toEqual(['SA01', 'SA02', 'SA03', 'SA04', 'SA05']);
    for (const l of curriculum.lessons) expect((ISLAND_IDS as readonly string[]).includes(l.islandId), l.lessonId).toBe(true);
    expect(Object.keys(curriculum.contents).filter(id => id.startsWith('MIS'))).toEqual([]);
    expect(validateCurriculum(curriculum)).toEqual([]);
  });
});
