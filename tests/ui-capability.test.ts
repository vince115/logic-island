import { describe, expect, it } from 'vitest';
import { curriculum, getLessonBySlug, lessons } from '@/content/curriculum';
import { CASE_STAGES_BUILT, cicdFromBlueprint, kubeFromBlueprint, misFromBlueprint, saFromBlueprint, UI_SHAPES, uiFromBlueprint, WEB_STAGES_BUILT, webFromBlueprint } from '@/content/curriculum/lessons';
import { CASE_ACTIVITIES, ISLAND_IDS, ISLAND_PREFIX, LESSON_ACTIVITIES, LESSON_CAPABILITIES, PREPARED_ISLAND_IDS, WEB_CODE_ACTIVITIES, validateContent, validateCurriculum, type LessonContent, type LessonMeta } from '@/content/curriculum/schema';
import { UNITS } from '@/content/curriculum/units';
import { getIsland } from '@/content/world';
import { getActivity } from '@/content/world/activities';
import { lessonsOfIsland } from '@/content/world/catalog';
import planning from '@/content/world/planning-data.json';
import { publishProblems } from '@/lib/curriculum/publish-gate';
import { REGION_IDS } from '@/content/world/types';
import { DESIGN_MODES, isPanel } from '@/lib/webcode/controls';
import { campus, defects, exercises as caseExercises } from './support/case-fixture';
import { hierarchyExample, hierarchyExercise } from './support/webcode-design-fixture';
import { onIslands, validateOwnLessons } from './support/validate-lessons';

/*
 * UI-0c (docs/curriculum/UI0_DESIGN_LAB_CAPABILITY.md §2, §6.2a, "UI-0c 實作紀錄"): the ui-design island (UI 設計島)
 * prepared for authoring on the web-code capability (W15, W16 design checks and the W18 control panel, built in UI-0),
 * the visual-hierarchy activity bound to web-code, web-code paired with case-analysis (the product owner's decision 1,
 * §6.2a: shared support for UI's † exercises and IXD's later), and the per-lesson mapping UI_SHAPES (UI01–UI07; UI08 on
 * wait for CA4 and W17; CA4 is built since UI-3). No lesson, page or check engine is added. The checks themselves are tests/webcode-design.test.ts,
 * the panel tests/webcode-controls*.test.ts(x); the lesson page of a paired lesson is tests/paired-lesson-dom.test.tsx.
 *
 * UI-1 (2026-12-06): the island moves to ISLAND_IDS after generative-ai (the design region's first island, and its first
 * open one) with UI01–UI04 on the beginner panel, UI01–UI03 with their † case-analysis exercises (CA1); visual-hierarchy
 * becomes implemented with UI02 and UI03. The pages are e2e/webcode-lessons.spec.ts and e2e/case-analysis.spec.ts.
 *
 * UI-2a (2026-12-06): + UI05 (layout grids: beginner and intermediate panels, three preview widths) and UI06 (typography:
 * beginner; its UI_SHAPES row now lists W7, for the measure page's viewport, preview widths and `resize`), in a third
 * unit 格線與字體排印; neither has a † part. UI07 waits on W18b's keyword control (UI-2b).
 *
 * UI-2b (2026-12-07): + UI07 (Chinese and multilingual typesetting: W18b's keyword controls, beginner and intermediate;
 * it joins 格線與字體排印), UI08 (colour in HSL, beginner) and UI09 (colour systems and semantic colours, beginner and
 * intermediate) in a fourth unit 色彩與對比; none has a † part (UI08's needs CA4, not built). UI02 and UI05 now list W9
 * (each has an exercise with a `box` check with `op: 'max'`), as UI07 does. UI10 waits on CA4, UI12 on W17.
 *
 * UI-3 (2026-12-06, UI0 "CA4 對比查詢"): CA4, the contrast query, is built (tests/case-contrast*.test.ts*). UI10's row
 * needs only CA1 and CA4 now, but UI_SHAPES gets it from UI10's writer, so UI10 still has no row here. UI08's † part now
 * builds too, but it is not written: UI08 stays published without it.
 *
 * UI-3 (2026-12-07): + UI10 (contrast and readability: case-analysis first, CA4's contrast queries on three scenarios, with its †
 * web-code page on the W18 panel, beginner and intermediate) in 色彩與對比, and UI11 (icons and imagery:
 * beginner and intermediate panels, with its † case exercises) in a fifth unit 圖示、狀態與主題. UI_SHAPES maps UI01–UI14
 * now: UI10's row came with its file, UI11–UI14's with their lessons (UI12–UI14 are published in UI-4); UI15 has no row
 * yet. The rows of UI12–UI14 are the first to declare `advanced` (UI0 §3.5: learners who know CSS edit it from UI12 on),
 * so the modes rule below says so; no published lesson declares it yet.
 *
 * UI-4 (2026-12-07): + UI12 (component states, the first published lesson on W17's forced states) and UI13 (dark mode and
 * theming: a page button switches the theme, its checks click it) in 圖示、狀態與主題 (UI11–UI13), and UI14 (data-dense
 * interfaces at preview widths, with its † case exercise) in a sixth unit 資料密集介面與綜合專題. They are the first
 * published lessons on `intermediate` and `advanced` (the generated CSS may be edited by hand); none starts on beginner.
 * UI15 (UI-5) still has no row.
 *
 * UI-5 (2026-12-07): + UI15, the island's capstone (the book page of 《海風與燈塔》 evaluated and redesigned in five stages:
 * challenge-stages, web-code with visualization, five panel exercises on W4, W7 and W15–W18, stages 1–3 intermediate and
 * 4–5 advanced, with its † case exercises on CA1: a classify and a matrix) in 資料密集介面與綜合專題 (UI14–UI15). Its row
 * came with the lesson. Every lesson of the blueprint has a row and is published: the island is complete (its map stays
 * planned), so the tests below that needed a lesson without a row borrow UI15's and put it back.
 */
const blueprint = (id: string) => planning.plannedLessons.find(l => l.lessonId === id)!;
/** A UI lesson as a writer would declare it, from uiFromBlueprint (withOptional: with its † case-analysis). */
const uiMeta = (id: string, withOptional = false): LessonMeta => {
  const o = uiFromBlueprint(id, '以示意的介面說明設計判準（測試用大綱）。', 45, withOptional);
  return { lessonId: id as LessonMeta['lessonId'], islandId: 'ui-design', slug: o.slug, title: o.title, summary: o.summary, learningObjectives: o.objectives,
    difficulty: o.difficulty, estimatedMinutes: o.minutes, prerequisites: o.prerequisites, concepts: o.concepts, apcsRelevance: o.apcs, supportedLanguages: [],
    visualizationType: o.visualization, lessonStatus: 'complete', version: '1.0.0', capabilities: o.capabilities, activity: o.activity,
    ...(o.recommended?.length ? { recommended: o.recommended } : {}) };
};
/**
 * A synthetic UI01 (介面設計是什麼) with its † part: a beginner panel page and exercise (W18) checked by W15 and W16
 * checks (tests/support/webcode-design-fixture.ts), and two case scenarios with a classify and a value exercise
 * (tests/support/case-fixture.ts). Never registered (UI-1 published the real UI01): it tests the rules on their own.
 */
const pairedLesson = (): LessonContent => {
  const show = (id: string) => ({ type: 'example' as const, id });
  const question = (n: number) => ({ id: `q${n}`, prompt: `第 ${n} 題：同一個動作的三個按鈕長得不一樣，違反了哪一個設計判準？`,
    options: ['一致性', '效率', '美感'], answer: 0, explanation: '同一個動作用同一種外觀，使用者才不必重新判斷：這是一致性；效率與美感是另外兩個判準。' });
  return {
    lessonId: 'UI01', motivation: '好介面不是「好看」而已：介面的目的是讓人完成工作，所以要用清楚、一致、效率這些設計判準說出畫面的問題。',
    sections: [
      { id: 'purpose', title: '介面的目的', blocks: [
        { type: 'p', text: '介面的目的是讓使用者完成工作。可用性與美感都重要，但評估一個畫面時，先問它是否清楚、一致、有效率：這三個設計判準讓問題說得出來，也能拿來比較兩個版本。' },
        show('card-sizes') ] },
      { id: 'consistency', title: '一致性', blocks: [
        { type: 'p', text: '同一個動作在每個畫面都用同一種外觀與文字，使用者學一次就會；不同的動作則要看得出不同。下面是一個校園專案的工作清單，練習時把每個問題歸到對應的判準與階段。' },
        show('campus') ] },
      { id: 'evidence', title: '用資料說話', blocks: [
        { type: 'p', text: '設計判準也能用數字支持：問題在哪個階段被發現、修正要花多少，是說服團隊先修哪一個問題的依據。以下是示意的資料，只用來練習查表與加總，不代表任何研究的數字。' },
        show('defects') ] },
    ],
    examples: [], exercises: [],
    quiz: [1, 2, 3, 4].map(question),
    webCode: { modes: ['beginner'], examples: [hierarchyExample()], exercises: [hierarchyExercise()] },
    cases: { scenarios: [campus(), defects()], exercises: caseExercises().filter(x => x.id === 'x-phases' || x.id === 'x-total-cost') },
  };
};

// This file validates the whole curriculum: replay each terminal lesson once first (see the helper).
validateOwnLessons(onIslands('ui-design'));

/** One lesson of the curriculum, patched, validated on its own with its own content: only its problems. */
const one = (id: string, patch: Partial<LessonMeta>) => validateCurriculum({ ...curriculum, lessons: curriculum.lessons.filter(l => l.lessonId === id).map(l => ({ ...l, ...patch })),
  contents: { [id]: curriculum.contents[id as LessonMeta['lessonId']] } }).filter(p => p.startsWith(`${id}:`));
/** The pairing and activity rules' problems only (not the content's). */
const PAIRING = /stands alone|combined with|as its activity|^[A-Z]+\d+: activity [\w-]+ needs the [\w-]+ capability$/;
const pairing = (id: string, patch: Partial<LessonMeta>) => one(id, patch).filter(p => PAIRING.test(p));

describe('registration: the ui-design island on web-code, with case-analysis beside it', () => {
  it('is a curriculum island after the ai region (generative-ai, then ai-engineering since OPS-1) with the UI prefix (prepared in UI-0c, moved to ISLAND_IDS in UI-1); nothing is prepared (IXD-1a published interaction-design)', () => {
    // UI-1: the world's regions are cs, ai, design, web, sys; UI is the design region's first island, so it sits between
    // the ai region's last curriculum island (generative-ai) and the web region's first (web-foundations). IXD-0 prepared
    // interaction-design on the same panel and pairing (tests/ixd-capability.test.ts); IXD-1a moved it to ISLAND_IDS right
    // after ui-design (the design region's order is UI, UX, IXD, DSY; UX is not open). OPS-1 opened ai-engineering, now the
    // ai region's last curriculum island, so UI follows it. DSY-1 opened design-systems right after interaction-design.
    expect(PREPARED_ISLAND_IDS).toEqual([]);
    expect(REGION_IDS).toEqual(['cs', 'ai', 'design', 'web', 'sys']);
    expect(ISLAND_IDS.slice(ISLAND_IDS.indexOf('generative-ai'), ISLAND_IDS.indexOf('generative-ai') + 8)).toEqual(['generative-ai', 'ai-agents', 'ai-engineering', 'ui-design', 'ux-research', 'interaction-design', 'design-systems', 'web-foundations']);
    expect(getIsland('ui-design')).toMatchObject({ regionId: 'design', order: 1 });
    expect(ISLAND_PREFIX['ui-design']).toBe('UI');
    expect(curriculum.islands.map(i => i.id)).toEqual([...ISLAND_IDS]);
    // UI-2a: + 格線與字體排印 (UI05–UI06; UI07 joins it in UI-2b). UI-2b: + UI07, and 色彩與對比 (UI08–UI09; UI10 joins it in UI-3).
    // UI-3: + UI10, and 圖示、狀態與主題 (UI11; UI12 and UI13 join it in UI-4).
    // UI-4: + UI12 and UI13, and 資料密集介面與綜合專題 (UI14; UI15 joins it in UI-5). UI-5: + UI15; the units are complete.
    expect(UNITS['ui-design'].map(u => [u.title, u.lessonIds])).toEqual([['介面的判準與視覺層級', ['UI01', 'UI02']], ['分組與間距', ['UI03', 'UI04']],
      ['格線與字體排印', ['UI05', 'UI06', 'UI07']], ['色彩與對比', ['UI08', 'UI09', 'UI10']], ['圖示、狀態與主題', ['UI11', 'UI12', 'UI13']],
      ['資料密集介面與綜合專題', ['UI14', 'UI15']]]);
  });
  it('adds no capability: web-code and case-analysis are reused; W15, W16, W17 and W18 are built, W6 is not; CA1–CA4 are, CA5 is not', () => {
    for (const c of ['web-code', 'case-analysis'] as const) expect(LESSON_CAPABILITIES).toContain(c);
    expect(LESSON_CAPABILITIES).not.toContain('design-lab');
    expect(WEB_STAGES_BUILT).toEqual(['W1', 'W2', 'W3', 'W4', 'W5', 'W7', 'W8', 'W9', 'W10', 'W11', 'W12', 'W13', 'W14', 'W15', 'W16', 'W17', 'W18']);
    expect(WEB_STAGES_BUILT).not.toContain('W6');
    // MIS-3a built CA7, CA8 and CA9 (MIS0 §14) and UI-3 built CA4 (UI10's contrast query); UI's rows use CA1, and CA4
    // on UI10 (and on UI08's † part, which is not written). MIS-4a built CA10 (MIS10's supply-chain run) and MIS-4b CA11 (portfolios).
    expect(CASE_STAGES_BUILT).toEqual(['CA1', 'CA2', 'CA3', 'CA4', 'CA6', 'CA7', 'CA8', 'CA9', 'CA10', 'CA11']);
    expect(CASE_STAGES_BUILT).not.toContain('CA5');
  });
  it('registers visual-hierarchy bound to web-code; case-study-board, grid-playground, color-contrast and design-token-board stay unregistered', () => {
    expect(LESSON_ACTIVITIES).toContain('visual-hierarchy');
    expect(WEB_CODE_ACTIVITIES).toEqual(['dom-explorer', 'visual-hierarchy']);
    for (const a of WEB_CODE_ACTIVITIES) expect(LESSON_ACTIVITIES).toContain(a);
    for (const a of ['case-study-board', 'grid-playground', 'color-contrast', 'design-token-board']) expect(LESSON_ACTIVITIES, a).not.toContain(a);
    expect(one('DB16', { activity: 'visual-hierarchy' })).toContain('DB16: activity visual-hierarchy needs the web-code capability');
    expect(one('LNX03', { activity: 'visual-hierarchy' })).toContain('LNX03: activity visual-hierarchy needs the web-code capability');
    // A web-code lesson may name it (UI02 and UI03 do since UI-1).
    expect(pairing('WEB05', { activity: 'visual-hierarchy' })).toEqual([]);
  });
  it('implements visual-hierarchy now that published lessons use it (UI02, UI03; planned until UI-1), with its text equivalent', () => {
    expect(curriculum.lessons.filter(l => l.activity === 'visual-hierarchy').map(l => l.lessonId)).toEqual(['UI02', 'UI03']);
    const a = getActivity('visual-hierarchy')!;
    expect(a).toMatchObject({ type: 'activity', subjects: ['ui-design'], tier: 'T1', inputs: ['parameters'], availability: 'implemented', version: '1.0.0', accessibility: { keyboard: true } });
    expect(a.accessibility.textAlternative).not.toBe('必要：實作時提供與畫面等效的文字說明');
    for (const words of ['有標籤的原生表單欄位', '產生的 CSS 以唯讀文字顯示', 'A 標準、B 本課規範、C 設計指引', 'aria-live']) expect(a.accessibility.textAlternative).toContain(words);
  });
});

describe('the pairing: web-code with case-analysis (owner decision 1, UI0 §6.2a)', () => {
  it('accepts web-code with case-analysis, naming a web-code activity, a case-analysis activity or (with visualization) challenge-stages', () => {
    for (const activity of [...WEB_CODE_ACTIVITIES, ...CASE_ACTIVITIES])
      expect(pairing('DB01', { capabilities: ['web-code', 'case-analysis'], queryLanguage: undefined, activity }), activity).toEqual([]);
    expect(pairing('DB01', { capabilities: ['case-analysis', 'web-code'], queryLanguage: undefined, activity: 'dom-explorer' })).toEqual([]);
    expect(pairing('DB01', { capabilities: ['web-code', 'case-analysis', 'visualization'], queryLanguage: undefined, activity: 'challenge-stages' })).toEqual([]);
  });
  it('still keeps a case-analysis lesson without web-code to its own activities, and a paired lesson to the activities of its two capabilities', () => {
    for (const activity of WEB_CODE_ACTIVITIES) expect(pairing('DB01', { capabilities: ['case-analysis'], queryLanguage: undefined, activity }), activity).toEqual([
      'DB01: a case-analysis lesson names case-analysis, requirements-board, kpi-dashboard or challenge-stages as its activity',
      `DB01: activity ${activity} needs the web-code capability`,
    ]);
    const paired = 'DB01: a case-analysis lesson with web-code names case-analysis, requirements-board, kpi-dashboard, dom-explorer, visual-hierarchy or challenge-stages as its activity';
    expect(pairing('DB01', { capabilities: ['web-code', 'case-analysis'], queryLanguage: undefined, activity: 'sql-playground' })).toEqual([paired, 'DB01: activity sql-playground needs the sql capability']);
    expect(pairing('DB01', { capabilities: ['web-code', 'case-analysis'], queryLanguage: undefined, activity: 'token-explorer' })).toEqual([paired, 'DB01: activity token-explorer needs the llm-explorer capability']);
    expect(pairing('DB01', { capabilities: ['web-code', 'case-analysis'], queryLanguage: undefined, activity: undefined })).toEqual([paired]);
    // challenge-stages is the visualization capability's activity: a capstone declares it too.
    expect(pairing('DB01', { capabilities: ['web-code', 'case-analysis'], queryLanguage: undefined, activity: 'challenge-stages' })).toEqual(['DB01: activity challenge-stages needs the visualization capability']);
  });
  it('keeps every other pair rejected: sql, python-code, terminal, llm-explorer, devops-explorer and the others with case-analysis; program-code with anything but case-analysis and model-diagram (MD3)', () => {
    // SA-2a added model-diagram to the companions (SA06), MD3 program-code (SA0 §14.1a, 1); the message lists every companion.
    const combined = 'case-analysis is combined with model-diagram and visualization and web-code and program-code only', alone = 'program-code stands alone (model-diagram and case-analysis are its only companions)';
    expect(pairing('DB01', { capabilities: ['sql', 'case-analysis'], activity: 'case-analysis' })).toEqual([`DB01: ${combined}`]);
    expect(pairing('DB01', { capabilities: ['sql', 'web-code', 'case-analysis'], activity: 'case-analysis' })).toEqual([`DB01: ${combined}`]);
    for (const other of ['er-diagram', 'normalization', 'query-plan', 'transaction-timeline', 'driver-code', 'protocol-sequence', 'architecture-diagram', 'network-protocol', 'terminal'] as const)
      expect(pairing('DB01', { capabilities: [other, 'case-analysis'], queryLanguage: undefined, activity: 'case-analysis' }), other).toEqual([`DB01: ${combined}`]);
    expect(pairing('DB01', { capabilities: ['llm-explorer', 'case-analysis'], queryLanguage: undefined, activity: 'case-analysis' }))
      .toEqual(['DB01: an llm-explorer lesson names one of token-explorer, sampling-explorer, embedding-space, prompt-lab, tool-call-trace, rag-explorer, guardrail-sim, preference-lab, eval-dashboard, adapter-lab, inference-lab, quantization-lab as its activity', `DB01: ${combined}`]);
    expect(pairing('DB01', { capabilities: ['devops-explorer', 'case-analysis'], queryLanguage: undefined, activity: 'case-analysis' })).toEqual([
      'DB01: devops-explorer is combined with terminal and visualization and python-code only', 'DB01: a devops-explorer lesson without the terminal names deployment-simulator or monitoring-dashboard or pipeline-diagram as its activity', `DB01: ${combined}`]);
    expect(pairing('F01', { capabilities: ['program-code', 'case-analysis'] })).toEqual([]);
    expect(pairing('F01', { capabilities: ['program-code', 'sql'], queryLanguage: 'SQL' })).toContain(`F01: ${alone}`);
    expect(pairing('F01', { capabilities: ['program-code', 'web-code'] })).toContain(`F01: ${alone}`);
    // A program lesson with both a page and cases is still no pair: web-code is not program-code's companion.
    expect(pairing('F01', { capabilities: ['program-code', 'case-analysis', 'web-code'] })).toContain(`F01: ${alone}`);
    expect(pairing('A14', { capabilities: ['python-code', 'case-analysis'], supportedLanguages: ['Python'] }))
      .toEqual(expect.arrayContaining(['A14: python-code stands alone (llm-explorer or ml-explorer or devops-explorer or agent-explorer is its only companion)', `A14: ${combined}`]));
  });
  it('validates a paired lesson built with uiFromBlueprint (a W18 panel with W15 and W16 checks, and case exercises); it passes the publish gate and the curriculum accepts it on the open island', () => {
    const meta = uiMeta('UI01', true), content = pairedLesson();
    expect(meta).toMatchObject({ capabilities: ['web-code', 'case-analysis'], activity: 'dom-explorer', visualizationType: 'none', supportedLanguages: [] });
    expect(validateContent(meta, content, curriculum.visualizations)).toEqual([]);
    expect(publishProblems(meta, content)).toEqual([]);
    const f01 = curriculum.lessons.find(l => l.lessonId === 'F01')!;
    // UI-0c refused it only for being on a prepared island ("ui-design is prepared for authoring, not a curriculum island
    // yet"); since UI-1 the island is a curriculum island and nothing is refused.
    expect(validateCurriculum({ ...curriculum, lessons: [f01, meta], contents: { F01: curriculum.contents.F01, UI01: content } }).filter(p => p.startsWith('UI01'))).toEqual([]);
    // Capability and content stay bound both ways: the cases need the † capability, and the capability needs its cases.
    expect(validateContent(uiMeta('UI01'), content, curriculum.visualizations)).toContain('UI01: has case-analysis content without the case-analysis capability');
    expect(validateContent(meta, { ...content, cases: undefined }, curriculum.visualizations)).toContain('UI01: the case-analysis capability needs its content');
    // Pages and scenarios both count as examples: without the † scenarios, its one page is not enough.
    const pages = { ...content, cases: undefined, sections: content.sections.map(s => ({ ...s, blocks: s.blocks.filter(b => b.type !== 'example' || b.id === 'card-sizes') })) };
    expect(validateContent(uiMeta('UI01'), pages, curriculum.visualizations)).toEqual(['UI01: needs at least 3 examples']);
  });
});

describe('uiFromBlueprint (UI_SHAPES)', () => {
  it('maps UI01–UI15, every lesson of the blueprint (UI-5: UI15 is the last), each matching the blueprint activity', () => {
    // UI-2b: + UI08, UI09. UI-3: + UI10 (its writer's row) and UI11–UI14 (written with their lessons; UI12–UI14 are
    // published in UI-4). UI-5: + UI15 (written with its lesson).
    expect(Object.keys(UI_SHAPES)).toEqual(['UI01', 'UI02', 'UI03', 'UI04', 'UI05', 'UI06', 'UI07', 'UI08', 'UI09', 'UI10', 'UI11', 'UI12', 'UI13', 'UI14', 'UI15']);
    expect(planning.plannedLessons.filter(l => l.islandId === 'ui-design').map(l => l.lessonId)).toEqual(Object.keys(UI_SHAPES));
    for (const [id, s] of Object.entries(UI_SHAPES)) expect(s.blueprint, id).toBe(blueprint(id).activity);
  });
  it('maps every row as planned in §2.1 (asserted one by one)', () => {
    const row = (id: string) => { const s = UI_SHAPES[id]; return [s.blueprint, s.activity, s.capabilities, s.optional ?? [], s.visualization, s.stages.join(' '), (s.optionalStages ?? []).join(' '), s.modes]; };
    expect(row('UI01')).toEqual(['case-study-board', 'dom-explorer', ['web-code'], ['case-analysis'], 'none', 'W16 W18', 'CA1', ['beginner']]);
    // UI-2b: UI02 and UI05 + W9 (each has an exercise with a `box` check with `op: 'max'`).
    expect(row('UI02')).toEqual(['visual-hierarchy', 'visual-hierarchy', ['web-code'], ['case-analysis'], 'none', 'W7 W9 W15 W16 W18', 'CA1', ['beginner']]);
    expect(row('UI03')).toEqual(['visual-hierarchy', 'visual-hierarchy', ['web-code'], ['case-analysis'], 'none', 'W16 W18', 'CA1', ['beginner']]);
    expect(row('UI04')).toEqual(['case-study-board', 'dom-explorer', ['web-code'], [], 'none', 'W16 W18', '', ['beginner']]);
    expect(row('UI05')).toEqual(['grid-playground', 'dom-explorer', ['web-code'], [], 'none', 'W7 W9 W16 W18', '', ['beginner', 'intermediate']]);
    // UI-2a: + W7 (UI06's measure example and exercise use a viewport, preview widths and `resize`).
    expect(row('UI06')).toEqual(['case-study-board', 'dom-explorer', ['web-code'], [], 'none', 'W7 W16 W18', '', ['beginner']]);
    // UI-2b: UI07 + W9 (its `box` checks with `op`); its keyword controls are W18 (W18b). UI08's † part needs CA4.
    expect(row('UI07')).toEqual(['case-study-board', 'dom-explorer', ['web-code'], [], 'none', 'W9 W15 W18', '', ['beginner', 'intermediate']]);
    expect(row('UI08')).toEqual(['color-contrast', 'dom-explorer', ['web-code'], ['case-analysis'], 'none', 'W15 W16 W18', 'CA1 CA4', ['beginner']]);
    expect(row('UI09')).toEqual(['color-contrast', 'dom-explorer', ['web-code'], [], 'none', 'W15 W16 W18', '', ['beginner', 'intermediate']]);
    // UI-3: UI10 is case-analysis first (§2.1: CA1 and CA4, the contrast query); its † is a web-code page on W15 and the
    // W18 panel (the writer added W18 to §2.1's W15), and its modes are that page's.
    expect(row('UI10')).toEqual(['color-contrast', 'case-analysis', ['case-analysis'], ['web-code'], 'none', 'CA1 CA4', 'W15 W18', ['beginner', 'intermediate']]);
    // UI11: W5 for its `name` checks (icon-only buttons), W15 `contrast` and `style`, W16 `scale` and `same`; † CA1.
    expect(row('UI11')).toEqual(['case-study-board', 'dom-explorer', ['web-code'], ['case-analysis'], 'none', 'W5 W15 W16 W18', 'CA1', ['beginner', 'intermediate']]);
    // UI12–UI14 (published in UI-4) are the first rows with `advanced`; UI12 is the first lesson on W17's forced states,
    // UI13 uses W4's storage (the remembered theme), UI14 W7's widths.
    expect(row('UI12')).toEqual(['case-study-board', 'dom-explorer', ['web-code'], [], 'none', 'W5 W15 W16 W17 W18', '', ['intermediate', 'advanced']]);
    expect(row('UI13')).toEqual(['color-contrast', 'dom-explorer', ['web-code'], [], 'none', 'W4 W15 W16 W18', '', ['intermediate', 'advanced']]);
    expect(row('UI14')).toEqual(['case-study-board', 'dom-explorer', ['web-code'], ['case-analysis'], 'none', 'W5 W7 W15 W16 W18', 'CA1', ['intermediate', 'advanced']]);
    // UI-5: the capstone is challenge-stages (its activity and visualization, as RWD12's), web-code with visualization; its
    // five panel stages use W4 (a click that switches the theme), W7 (widths and resize), W15, W16 and W17 (forced states).
    expect(row('UI15')).toEqual(['challenge-stages', 'challenge-stages', ['web-code', 'visualization'], ['case-analysis'], 'challenge-stages', 'W4 W7 W15 W16 W17 W18', 'CA1', ['intermediate', 'advanced']]);
  });
  it('uses built stages and panel modes only: introductory lessons are beginner (controls, CSS shown and collapsible); no CSS is edited before UI12', () => {
    const built = [...WEB_STAGES_BUILT, ...CASE_STAGES_BUILT];
    // UI-2b allowed one unbuilt optional (†) stage, UI08's CA4; UI-3 built CA4, so none is left. UI08 still publishes
    // without its † part, which is not written.
    expect(Object.entries(UI_SHAPES).flatMap(([id, s]) => (s.optionalStages ?? []).filter(stage => !built.includes(stage)).map(stage => [id, stage]))).toEqual([]);
    expect(curriculum.lessons.find(l => l.lessonId === 'UI08')!.capabilities).toEqual(['web-code']);
    // UI-3: each row's modes, one by one (UI12–UI14's are their lessons', published in UI-4; UI-5: + UI15's).
    expect(Object.entries(UI_SHAPES).map(([id, s]) => [id, s.modes])).toEqual([
      ['UI01', ['beginner']], ['UI02', ['beginner']], ['UI03', ['beginner']], ['UI04', ['beginner']], ['UI05', ['beginner', 'intermediate']],
      ['UI06', ['beginner']], ['UI07', ['beginner', 'intermediate']], ['UI08', ['beginner']], ['UI09', ['beginner', 'intermediate']],
      ['UI10', ['beginner', 'intermediate']], ['UI11', ['beginner', 'intermediate']],
      ['UI12', ['intermediate', 'advanced']], ['UI13', ['intermediate', 'advanced']], ['UI14', ['intermediate', 'advanced']],
      ['UI15', ['intermediate', 'advanced']]]);
    for (const [id, s] of Object.entries(UI_SHAPES)) {
      for (const stage of s.stages) expect(built, `${id} ${stage}`).toContain(stage);
      for (const stage of s.optionalStages ?? []) if (id !== 'UI08') expect(built, `${id} ${stage}`).toContain(stage);
      // Every page is a W18 panel: a web-code-first row needs W18 in its stages; UI10, case-analysis first, needs it for its
      // † page, in its optional stages (UI-3).
      if (s.capabilities[0] === 'web-code') expect(s.stages, id).toContain('W18');
      else expect([id, s.capabilities, s.optional, s.optionalStages]).toEqual(['UI10', ['case-analysis'], ['web-code'], ['W15', 'W18']]);
      for (const m of s.modes) expect(DESIGN_MODES, id).toContain(m);
      expect(s.modes, id).not.toContain('challenge');
      // No CSS is edited before UI12: nothing before it declares advanced (or challenge).
      if (id < 'UI12') expect(s.modes.filter(m => m === 'advanced' || m === 'challenge'), id).toEqual([]);
      // The rule, as it is since UI-3. Before UI12, a Beginner lesson of the blueprint is beginner only (the controls, the
      // generated CSS read-only) and an Intermediate one also reads the annotated CSS. From UI12 on, UI0 §3.5 and the
      // UI-0c record (UI_SHAPES' `modes`: "UI12 之前不用 advanced、challenge"; learners who know CSS rewrite it from UI12
      // on) let a lesson make the generated CSS editable: UI12–UI14 declare intermediate and advanced (the annotated CSS
      // first, then the editable one; a hand edit locks the controls, W18 record §3), whatever their blueprint difficulty
      // (UI12 is Intermediate, UI13 and UI14 Advanced). None of them starts on beginner: their learners have done UI01–UI11.
      expect(s.modes, id).toEqual(id >= 'UI12' ? ['intermediate', 'advanced'] : blueprint(id).difficulty === 'Beginner' ? ['beginner'] : ['beginner', 'intermediate']);
    }
  });
  it('builds UI01–UI15 from the blueprint: titles, objectives and prerequisites come from planning-data; the † adds case-analysis (UI10\'s adds web-code)', () => {
    // UI-3: + UI10–UI14. UI-5: + UI15.
    expect(Object.keys(UI_SHAPES).map(id => [id, uiFromBlueprint(id, 's', 45).title, uiFromBlueprint(id, 's', 45).prerequisites])).toEqual([
      ['UI01', '介面設計是什麼：好介面的判準', []], ['UI02', '視覺層級：大小、對比、位置', ['UI01']], ['UI03', '格式塔原則與分組', ['UI02']],
      ['UI04', '間距與節奏：4／8 pt 系統', ['UI03']], ['UI05', '版面格線與對齊', ['UI04']], ['UI06', '字體排印：字級、行高、行長', ['UI02']],
      ['UI07', '中文與多語排版', ['UI06']], ['UI08', '色彩基礎：色相、明度、彩度', ['UI01']], ['UI09', '色彩系統與語意色', ['UI08']],
      ['UI10', '對比與可讀性：WCAG 對比', ['UI08']], ['UI11', '圖示與圖像', ['UI03']], ['UI12', '元件狀態：懸停、焦點、停用、錯誤', ['UI09']],
      ['UI13', '深色模式與主題', ['UI09', 'UI10']], ['UI14', '資料密集介面：表格與儀表板', ['UI05', 'UI12']],
      ['UI15', 'UI 設計島綜合專題：重新設計一個畫面', ['UI05', 'UI07', 'UI12']]]);
    for (const id of Object.keys(UI_SHAPES)) {
      const b = blueprint(id), o = uiFromBlueprint(id, 's', 45);
      expect(o.objectives.length, id).toBeGreaterThanOrEqual(3);
      // UI-3: UI10 is case-analysis first; every other row is web-code first. UI-5: UI15, the capstone, is web-code with
      // visualization (challenge-stages).
      expect(o, id).toMatchObject({ slug: b.slug, title: b.title, summary: 's', minutes: 45, objectives: b.learningObjectives, concepts: b.concepts, difficulty: b.difficulty,
        prerequisites: b.prerequisites, recommended: b.recommended, apcs: ['none'], activity: UI_SHAPES[id].activity,
        capabilities: id === 'UI10' ? ['case-analysis'] : id === 'UI15' ? ['web-code', 'visualization'] : ['web-code'], visualization: id === 'UI15' ? 'challenge-stages' : 'none', status: 'complete', version: '1.0.0', blueprintId: id });
    }
    expect(uiFromBlueprint('UI01', 's', 45).recommended).toEqual(['SA14']);
    // UI-3: + UI11 and UI14 (withCase); UI10's † is the other way round, a web-code page beside its case exercises.
    for (const id of ['UI01', 'UI02', 'UI03', 'UI11', 'UI14']) expect(uiFromBlueprint(id, 's', 45, true).capabilities, id).toEqual(['web-code', 'case-analysis']);
    // UI-5: UI15's † adds case-analysis after web-code and visualization.
    expect(uiFromBlueprint('UI15', 's', 45, true)).toMatchObject({ activity: 'challenge-stages', visualization: 'challenge-stages', capabilities: ['web-code', 'visualization', 'case-analysis'] });
    expect(uiFromBlueprint('UI10', 's', 45, true)).toMatchObject({ activity: 'case-analysis', capabilities: ['case-analysis', 'web-code'] });
    for (const id of ['UI04', 'UI05', 'UI06', 'UI07', 'UI09', 'UI12', 'UI13']) expect(() => uiFromBlueprint(id, 's', 45, true), id).toThrow(`${id} has no optional capability`);
    // UI-2b: UI08 has a † part (case-analysis) that needs CA4; UI-3 built CA4, so the builder accepts it (the part is not written).
    expect(uiFromBlueprint('UI08', 's', 45, true).capabilities).toEqual(['web-code', 'case-analysis']);
  });
  it('throws for a lesson that has no row: none is left (UI-5), so UI15\'s row is taken away for the test and put back', () => {
    // UI-2b: UI08 and UI09 have rows now. UI-3: UI10–UI14 too. UI-5: UI15 too, the last.
    expect(planning.plannedLessons.filter(l => l.islandId === 'ui-design' && !(l.lessonId in UI_SHAPES)).map(l => l.lessonId)).toEqual([]);
    const rows = UI_SHAPES as Record<string, (typeof UI_SHAPES)[string]>, before = Object.entries(UI_SHAPES), ui15 = rows.UI15;
    try {
      delete rows.UI15;
      expect(() => uiFromBlueprint('UI15', 's', 45)).toThrow('UI15: no ui-design lesson shape for the blueprint activity challenge-stages');
    } finally { rows.UI15 = ui15; }
    expect(Object.entries(UI_SHAPES)).toEqual(before);
  });
  it('throws for a stage that is not built (CA5, the never-built W6), the optional part\'s only when it is added, and for an activity that is not registered; W17 and CA4 (built) do not stop UI12, UI10 and UI08\'s †', () => {
    // UI-3: the real rows of UI12 (W17) and UI10 (CA4, case-analysis first) build, UI10's with and without its † page.
    expect(UI_SHAPES.UI12.stages).toContain('W17');
    expect(uiFromBlueprint('UI12', 's', 45)).toMatchObject({ capabilities: ['web-code'], activity: 'dom-explorer' });
    expect(UI_SHAPES.UI10.stages).toContain('CA4');
    expect(uiFromBlueprint('UI10', 's', 45)).toMatchObject({ activity: 'case-analysis', capabilities: ['case-analysis'], blueprintId: 'UI10' });
    expect(uiFromBlueprint('UI10', 's', 45, true).capabilities).toEqual(['case-analysis', 'web-code']);
    // Rows the test needs, added for it only. UI-3: UI10–UI14 have real rows now, so the synthetic ones go on UI15, the one
    // lesson without a row (its blueprint activity is challenge-stages); the real rows a case touches (UI02, UI08) are
    // restored, and afterwards every row is exactly as it was. UI-5: UI15 has its real row too; the synthetic ones replace
    // it for the test, and it is put back like UI02's and UI08's.
    const rows = UI_SHAPES as Record<string, (typeof UI_SHAPES)[string]>, before = Object.entries(UI_SHAPES), ui02 = rows.UI02, ui08 = rows.UI08, ui15 = rows.UI15;
    expect(ui15.blueprint).toBe('challenge-stages');
    try {
      // A case-analysis row needing CA5 (not built) does not build.
      rows.UI15 = { blueprint: 'challenge-stages', activity: 'case-analysis', capabilities: ['case-analysis'], visualization: 'none', stages: ['CA1', 'CA4', 'CA5'], modes: [] };
      expect(() => uiFromBlueprint('UI15', 's', 45)).toThrow('UI15: the case-analysis stage CA5 is not built yet (the lesson needs CA1, CA4, CA5)');
      // UI08's real row (UI-2b): its † part builds now; one needing CA5 would not, and only when it is added.
      rows.UI08 = { ...ui08, optionalStages: ['CA1', 'CA4', 'CA5'] };
      expect(uiFromBlueprint('UI08', 's', 45).capabilities).toEqual(['web-code']);
      expect(() => uiFromBlueprint('UI08', 's', 45, true)).toThrow('UI08: the case-analysis stage CA5 is not built yet (the lesson needs W15, W16, W18, CA1, CA4, CA5)');
      // The never-built W6.
      rows.UI15 = { blueprint: 'challenge-stages', activity: 'dom-explorer', capabilities: ['web-code'], visualization: 'none', stages: ['W6'], modes: ['beginner'] };
      expect(() => uiFromBlueprint('UI15', 's', 45)).toThrow('UI15: the web-code stage W6 is not built yet (the lesson needs W6)');
      rows.UI15 = { blueprint: 'challenge-stages', activity: 'case-study-board', capabilities: ['web-code'], visualization: 'none', stages: ['W15'], modes: ['beginner'] };
      expect(() => uiFromBlueprint('UI15', 's', 45)).toThrow('UI15: the case-study-board activity is not registered yet');
      rows.UI02 = { ...ui02, stages: ['W15', 'XY1'] };
      expect(() => uiFromBlueprint('UI02', 's', 45)).toThrow('UI02: unknown engine stage XY1');
    } finally { rows.UI15 = ui15; rows.UI02 = ui02; rows.UI08 = ui08; }
    expect(Object.entries(UI_SHAPES)).toEqual(before);
    expect(Object.keys(UI_SHAPES)).toEqual(['UI01', 'UI02', 'UI03', 'UI04', 'UI05', 'UI06', 'UI07', 'UI08', 'UI09', 'UI10', 'UI11', 'UI12', 'UI13', 'UI14', 'UI15']);
  });
  it('refuses lessons of other islands; other builders refuse UI lessons', () => {
    expect(() => uiFromBlueprint('UX01', 's', 45)).toThrow('UX01 is not a UI design lesson of the blueprint');
    expect(() => uiFromBlueprint('WEB05', 's', 45)).toThrow(/not a UI design lesson/);
    expect(() => uiFromBlueprint('UI99', 's', 45)).toThrow(/not a UI design lesson/);
    expect(() => webFromBlueprint('UI01', 's', 45)).toThrow(/not a web foundations lesson/);
    expect(() => saFromBlueprint('UI01', 's', 45)).toThrow(/not a systems analysis and design lesson/);
    expect(() => misFromBlueprint('UI02', 's', 45)).toThrow(/not a management information systems lesson/);
    expect(() => cicdFromBlueprint('UI03', 's', 45)).toThrow(/not a DevOps and CI\/CD lesson/);
    expect(() => kubeFromBlueprint('UI04', 's', 45)).toThrow(/not a Kubernetes and reliability lesson/);
  });
});

describe('the ui-design island: prepared in UI-0c, published from UI-1', () => {
  it('publishes UI01–UI15 in id order and in its units, as their UI_SHAPES rows say (UI01–UI03, UI10, UI11, UI14 and UI15 with the †); every outline has its page: the island is complete, its map planned', () => {
    const written = lessons.filter(l => l.islandId === 'ui-design');
    // UI-1: UI01–UI04; the minutes and the † (withOptional) are the integration's. UI-2a: + UI05–UI06 (no †). UI-2b: +
    // UI07–UI09 (no †: UI08's needed CA4, built in UI-3, and is not written). UI-3: + UI10 (case-analysis first, its †
    // a web-code page) and UI11 (with its † case exercises). UI-4: + UI12 and UI13 (no †) and UI14 (with its † case exercise).
    // UI-5: + UI15 (the capstone, 110 minutes, on challenge-stages, with its † case exercises).
    expect(written.map(l => [l.lessonId, l.estimatedMinutes, l.capabilities, l.activity])).toEqual([
      ['UI01', 45, ['web-code', 'case-analysis'], 'dom-explorer'], ['UI02', 50, ['web-code', 'case-analysis'], 'visual-hierarchy'],
      ['UI03', 50, ['web-code', 'case-analysis'], 'visual-hierarchy'], ['UI04', 50, ['web-code'], 'dom-explorer'],
      ['UI05', 55, ['web-code'], 'dom-explorer'], ['UI06', 50, ['web-code'], 'dom-explorer'],
      ['UI07', 55, ['web-code'], 'dom-explorer'], ['UI08', 50, ['web-code'], 'dom-explorer'], ['UI09', 55, ['web-code'], 'dom-explorer'],
      ['UI10', 55, ['case-analysis', 'web-code'], 'case-analysis'], ['UI11', 50, ['web-code', 'case-analysis'], 'dom-explorer'],
      ['UI12', 55, ['web-code'], 'dom-explorer'], ['UI13', 55, ['web-code'], 'dom-explorer'], ['UI14', 55, ['web-code', 'case-analysis'], 'dom-explorer'],
      ['UI15', 110, ['web-code', 'visualization', 'case-analysis'], 'challenge-stages']]);
    expect(Object.keys(curriculum.contents).filter(id => id.startsWith('UI'))).toEqual(['UI01', 'UI02', 'UI03', 'UI04', 'UI05', 'UI06', 'UI07', 'UI08', 'UI09', 'UI10', 'UI11', 'UI12', 'UI13', 'UI14', 'UI15']);
    // Every unit lists only published lessons, in id order, and together they are the published lessons.
    expect(UNITS['ui-design'].flatMap(u => u.lessonIds)).toEqual(written.map(l => l.lessonId));
    for (const l of written) {
      const s = UI_SHAPES[l.lessonId], b = blueprint(l.lessonId);
      expect(l, l.lessonId).toMatchObject({ slug: b.slug, title: b.title, learningObjectives: b.learningObjectives, difficulty: b.difficulty, prerequisites: b.prerequisites,
        supportedLanguages: [], visualizationType: s.visualization, lessonStatus: 'complete', version: l.lessonId === 'UI15' ? '1.0.1' : '1.0.0', activity: s.activity });
      expect(l.summary.length, l.lessonId).toBeGreaterThan(40);
      expect(getLessonBySlug(l.slug)?.lessonId, l.slug).toBe(l.lessonId);
    }
    const outline = lessonsOfIsland('ui-design');
    expect(outline.map(l => l.lessonId)).toEqual(Array.from({ length: 15 }, (_, i) => `UI${String(i + 1).padStart(2, '0')}`));
    // UI-5: every outline is published.
    expect(outline.map(l => l.lessonId)).toEqual(written.map(l => l.lessonId));
    for (const l of outline) {
      const published = written.some(w => w.lessonId === l.lessonId);
      expect([l.lessonStatus, l.href], l.lessonId).toEqual(published ? ['complete', `/curriculum/${l.slug}`] : ['planned', undefined]);
      if (!published) expect(getLessonBySlug(l.slug), l.slug).toBeUndefined();
    }
    // UI-5: the island is complete (its status follows its lessons); its map stays planned.
    expect(getIsland('ui-design')).toMatchObject({ status: 'complete', mapState: 'planned', entryPoints: [
      { id: 'curriculum', target: '/curriculum#island-ui-design' }, { id: 'first-lesson', target: `/curriculum/${written[0].slug}` }] });
  });
  it('teaches every lesson on the panel modes of its UI_SHAPES row: every exercise is a panel in one of them (before UI12 controls only, no CSS written by hand; from UI12 intermediate and advanced), every check names its category', () => {
    // UI-2a: + UI05 (beginner and intermediate) and UI06 (beginner); no lesson declares advanced or challenge.
    // UI-2b: + UI07 (beginner and intermediate), UI08 (beginner) and UI09 (beginner and intermediate).
    // UI-3: + UI10 (its † page; beginner and intermediate) and UI11 (beginner and intermediate). Still no published lesson
    // declares advanced or challenge (UI12–UI14's rows do; they are published in UI-4).
    // UI-4: + UI12, UI13 and UI14, intermediate and advanced each (the first published advanced panels; none is beginner).
    // UI-5: + UI15, intermediate and advanced (its stages 1–3 and every page intermediate, stages 4–5 advanced).
    const ids = ['UI01', 'UI02', 'UI03', 'UI04', 'UI05', 'UI06', 'UI07', 'UI08', 'UI09', 'UI10', 'UI11', 'UI12', 'UI13', 'UI14', 'UI15'] as const;
    expect(ids.map(id => [id, curriculum.contents[id]!.webCode!.modes])).toEqual([
      ['UI01', ['beginner']], ['UI02', ['beginner']], ['UI03', ['beginner']], ['UI04', ['beginner']], ['UI05', ['beginner', 'intermediate']], ['UI06', ['beginner']],
      ['UI07', ['beginner', 'intermediate']], ['UI08', ['beginner']], ['UI09', ['beginner', 'intermediate']], ['UI10', ['beginner', 'intermediate']],
      ['UI11', ['beginner', 'intermediate']], ['UI12', ['intermediate', 'advanced']], ['UI13', ['intermediate', 'advanced']], ['UI14', ['intermediate', 'advanced']],
      ['UI15', ['intermediate', 'advanced']]]);
    // Every published lesson has web-code pages (UI10's are its † part).
    expect(lessons.filter(l => l.islandId === 'ui-design').map(l => l.lessonId)).toEqual([...ids]);
    // The intermediate panels (controls only; the generated CSS names each declaration's control): UI05's three widths;
    // UI-2b: UI07's four line-breaking properties and its review column, UI09's scale exercise. UI-3: UI10's two text
    // sizes across the large-text line, UI11's icon set (its example and its exercise).
    const intermediate = ids.flatMap(id => { const web = curriculum.contents[id]!.webCode!; return [...web.examples, ...web.exercises].filter(v => v.design?.mode === 'intermediate').map(v => v.id); });
    // UI-4: UI12's button states, field behaviour, error message, press colours and four fields; UI13's theme switch,
    // elevation, pure black, dark text and surfaces; UI14's sales table, today on a phone and stock table. UI-5: UI15's
    // five pages and its stages 1–3 (evaluate and fix, the grid, the type).
    expect(intermediate).toEqual(['ui05-three-widths', 'ui05-x-tiles', 'ui07-breaks', 'ui07-x-column', 'ui09-x-scale', 'ui10-sizes', 'ui11-icon-set', 'ui11-x-icon-set',
      'ui12-button-states', 'ui12-field-behaviour', 'ui12-error-message', 'ui12-x-press', 'ui12-x-fields',
      'ui13-one-switch', 'ui13-elevation', 'ui13-pure-black', 'ui13-x-dark-text', 'ui13-x-surfaces', 'ui14-sales', 'ui14-today', 'ui14-x-stock',
      'ui15-card-audit', 'ui15-events-grid', 'ui15-review-type', 'ui15-member-theme', 'ui15-cart-states', 'ui15-x-audit', 'ui15-x-grid', 'ui15-x-type']);
    // UI-4: the advanced panels (the generated CSS may be edited by hand, which locks the controls): none before UI12.
    // UI-5: + UI15's stages 4 and 5 (colour and the dark theme, states).
    const advanced = ids.flatMap(id => { const web = curriculum.contents[id]!.webCode!; return [...web.examples, ...web.exercises].filter(v => v.design?.mode === 'advanced').map(v => v.id); });
    expect(advanced).toEqual(['ui12-focus-compare', 'ui12-x-focus', 'ui13-brand', 'ui13-x-brand', 'ui13-x-hierarchy', 'ui14-density-pair', 'ui14-branches', 'ui14-x-orders', 'ui14-x-month',
      'ui15-x-color', 'ui15-x-states']);
    for (const id of ids) {
      const web = curriculum.contents[id]!.webCode!;
      expect(web.modes, id).toEqual(UI_SHAPES[id].modes);
      for (const x of web.exercises) {
        expect(isPanel(x.design) && web.modes!.includes(x.design.mode), `${id} ${x.id}`).toBe(true);
        // No CSS is edited before UI12: until then an exercise is beginner or intermediate (controls only); from UI12 on it
        // is intermediate or advanced, never beginner, and never challenge.
        expect(id < 'UI12' ? ['beginner', 'intermediate'] : ['intermediate', 'advanced'], `${id} ${x.id}`).toContain(x.design!.mode);
        // The learner's one file is the panel's style.css (made from the state), never an editor of their own.
        expect(Object.keys(x.starter), `${id} ${x.id}`).toEqual(['css']);
        for (const step of x.steps) if ('check' in step && ['contrast', 'color', 'scale', 'rank', 'grouping', 'align', 'same', 'distinct'].includes(step.check))
          expect(['A', 'B', 'C'], `${id} ${x.id} ${step.label}`).toContain((step as { category?: string }).category);
      }
      // The pages too are panels in the lesson's modes, or fixed pages shown as they are (UI01's before-and-after forms).
      for (const e of web.examples) if (e.design) expect(web.modes, `${id} ${e.id}`).toContain(e.design.mode);
      // The † part: case exercises exactly on the lessons that declare case-analysis.
      expect(!!curriculum.contents[id]!.cases?.exercises.length, id).toBe(curriculum.lessons.find(l => l.lessonId === id)!.capabilities.includes('case-analysis'));
    }
  });
  it('changes no other lesson: web-code pairs with case-analysis on UI01–UI03, UI10, UI11, UI14 and UI15 (and, since IXD-1a, IXD-1b, IXD-2, IXD-3 and IXD-4, IXD01–IXD14) only, visual-hierarchy is UI02 and UI03, the other case-analysis and web-code lessons are the same', () => {
    // UI-3: + UI10 (case-analysis with its † web-code page) and UI11 (web-code with its † case exercises). UI-4: + UI14 (its † case exercise).
    // UI-5: + UI15 (the capstone's † case exercises). IXD-1a: + IXD01–IXD03 on the interaction-design island, the same
    // pairing with both capabilities each lesson's own (tests/ixd-capability.test.ts). IXD-1b: + IXD04–IXD05. IXD-2: + IXD06–IXD10. IXD-3: + IXD11–IXD13. IXD-4: + IXD14. DSY-1: + DSY01–DSY03. DSY-2: + DSY04–DSY06. DSY-3: + DSY07, DSY08 and DSY10 (DSY09 has no page). DSY-4: + DSY12 (DSY11 has no page). UX-4: + UX13 (case-analysis first, as IXD08).
    expect(curriculum.lessons.filter(l => l.capabilities.includes('web-code') && l.capabilities.includes('case-analysis')).map(l => l.lessonId)).toEqual(['UI01', 'UI02', 'UI03', 'UI10', 'UI11', 'UI14', 'UI15', 'UX13', 'IXD01', 'IXD02', 'IXD03', 'IXD04', 'IXD05', 'IXD06', 'IXD07', 'IXD08', 'IXD09', 'IXD10', 'IXD11', 'IXD12', 'IXD13', 'IXD14', 'DSY01', 'DSY02', 'DSY03', 'DSY04', 'DSY05', 'DSY06', 'DSY07', 'DSY08', 'DSY10', 'DSY12']);
    expect(curriculum.lessons.filter(l => l.activity === 'visual-hierarchy').map(l => l.lessonId)).toEqual(['UI02', 'UI03']);
    // MIS-2 published MIS04–MIS05 on case-analysis as well (the UI-0c list, written before it merged, stopped at MIS03);
    // SA-2a published SA06 (model-diagram with case-analysis). DSY-1: + DSY01–DSY03. DSY-2: + DSY04–DSY06. DSY-3: + DSY07–DSY10. DSY-4: + DSY11–DSY12. SA-4: + SA12, SA14–SA16. SA-5: + SA17–SA19. SA-6: + SA20.
    expect(curriculum.lessons.filter(l => l.capabilities.includes('case-analysis')).map(l => l.lessonId))
      .toEqual(['SA01', 'SA02', 'SA03', 'SA04', 'SA05', 'SA06', 'SA12', 'SA14', 'SA15', 'SA16', 'SA17', 'SA18', 'SA19', 'SA20', 'MIS01', 'MIS02', 'MIS03', 'MIS04', 'MIS05', 'MIS06', 'MIS07', 'MIS08', 'MIS09', 'MIS10', 'MIS12', 'MIS13', 'MIS14', 'MIS15', 'MIS16', 'MIS17', 'MIS18', 'MIS19', 'MIS20', 'GEN19', 'UI01', 'UI02', 'UI03', 'UI10', 'UI11', 'UI14', 'UI15', 'UX01', 'UX02', 'UX03', 'UX04', 'UX05', 'UX06', 'UX07', 'UX08', 'UX09', 'UX10', 'UX11', 'UX12', 'UX13', 'UX14', 'UX15', 'IXD01', 'IXD02', 'IXD03', 'IXD04', 'IXD05', 'IXD06', 'IXD07', 'IXD08', 'IXD09', 'IXD10', 'IXD11', 'IXD12', 'IXD13', 'IXD14', 'DSY01', 'DSY02', 'DSY03', 'DSY04', 'DSY05', 'DSY06', 'DSY07', 'DSY08', 'DSY09', 'DSY10', 'DSY11', 'DSY12', 'CLD01', 'CLD02', 'CLD05', 'CLD06', 'CLD08', 'CLD12', 'CLD13']); // CLD-1: CLD01–CLD02; CLD-2: CLD05; CLD-3a: CLD06; CLD-3b: CLD08; CLD-5: CLD12–CLD13 (cloud-capability.test.ts)
    expect([...new Set(curriculum.lessons.filter(l => l.capabilities.includes('web-code')).map(l => l.islandId))]).toEqual(['ui-design', 'ux-research', 'interaction-design', 'design-systems', 'web-foundations', 'frontend', 'responsive-design', 'mobile-apps']);
    // W18's modes and designs are UI's only (IXD-1a: and IXD's, tests/ixd-capability.test.ts; DSY-1: and DSY's, tests/dsy-capability.test.ts; UX-4: and UX13's, tests/ux-capability.test.ts): every other web-code lesson is as it was.
    for (const l of curriculum.lessons.filter(l => l.capabilities.includes('web-code') && l.islandId !== 'ui-design' && l.islandId !== 'interaction-design' && l.islandId !== 'design-systems' && l.lessonId !== 'UX13')) {
      const web = curriculum.contents[l.lessonId]!.webCode!;
      expect([web.modes, web.exercises.some(x => x.design), web.examples.some(e => e.design)], l.lessonId).toEqual([undefined, false, false]);
    }
  });
});
