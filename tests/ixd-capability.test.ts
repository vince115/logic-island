import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { curriculum, getLessonBySlug, lessons } from '@/content/curriculum';
import { CASE_STAGES_BUILT, IXD_SHAPES, ixdFromBlueprint, misFromBlueprint, saFromBlueprint, UI_SHAPES, uiFromBlueprint, WEB_STAGES_BUILT, webFromBlueprint } from '@/content/curriculum/lessons';
import { CASE_ACTIVITIES, ISLAND_IDS, ISLAND_PREFIX, LESSON_ACTIVITIES, LESSON_CAPABILITIES, PREPARED_ISLAND_IDS, WEB_CODE_ACTIVITIES, validateContent, validateCurriculum, type LessonContent, type LessonMeta } from '@/content/curriculum/schema';
import { UNITS } from '@/content/curriculum/units';
import { getIsland } from '@/content/world';
import { lessonsOfIsland } from '@/content/world/catalog';
import planning from '@/content/world/planning-data.json';
import { publishProblems } from '@/lib/curriculum/publish-gate';
import { DESIGN_MODES, isHtmlFragment, isPanel } from '@/lib/webcode/controls';
import type { WebExample } from '@/lib/webcode/lesson';
import { campus, defects, exercises as caseExercises, methods } from './support/case-fixture';
import { hierarchyExample, hierarchyExercise } from './support/webcode-design-fixture';
import { validateTerminalLessonsFirst } from './support/terminal-replays';

/*
 * IXD-0 (2026-12-07, docs/curriculum/IXD0_INTERACTION_DESIGN_CAPABILITY.md; the audit is IXD0_READINESS_AUDIT.md): the
 * interaction-design island (互動設計島) prepared for authoring on what UI-0c built for it: web-code pages repaired with
 * the W18 panel and checked by W5's accessibility checks and the W15/W16 design checks, paired with case-analysis (CA1,
 * CA2). No capability, activity, pairing rule, engine stage, component or page is added; no lesson is published. The
 * per-lesson mapping IXD_SHAPES covers IXD01–IXD05 (batch IXD-1) on built stages only; IXD06–IXD14 have no row. The
 * builder is UI's (designFromBlueprint; tests/ui-capability.test.ts keeps uiFromBlueprint's answers word for word).
 * The rows assume the audit's recommended default for D1 (controls only, the HTML observed), an open product owner's
 * decision: they are provisional, and the registration is reversible.
 *
 * IXD-1a (2026-12-07, batch 73): the island moves to ISLAND_IDS right after ui-design (the design region's order is UI,
 * UX, IXD, DSY; UX is not open) with IXD01–IXD03, which need no HTML-level change and hold under either option of D1
 * (docs/curriculum/IXD1_LESSON_MATRIX.md §3): IXD01 and IXD02 on the beginner panel with case exercises beside them,
 * IXD03 case-analysis first with fixed pages. IXD02's row gains W1, W5 and W15, which its writer used. Nothing is
 * prepared. The pages are e2e/webcode-lessons.spec.ts and e2e/case-analysis.spec.ts.
 *
 * IXD-1b setup (2026-12-08; docs/curriculum/IXD2_CURRICULUM_AUDIT.md): the product owner approved D1 (IXD learners may
 * edit HTML, progressively: beginner and intermediate panels, an advanced HTML fragment, a challenge in the capstone)
 * and D2 (IXD11 follows the system's reduced-motion preference and offers a labelled page-level simulation). Every IXD
 * lesson now has its IXD_SHAPES row on built stages (W18c, the advanced HTML fragment, extends W18 and has no stage id),
 * and the island is recorded as ready.
 *
 * IXD-1b (2026-12-08): IXD04 and IXD05, the island's first Intermediate lessons, are published on their rows (unchanged)
 * in a second unit: each has a beginner and an intermediate panel exercise and an advanced exercise on the page's HTML
 * fragment (W18c), with case exercises (CA1, CA2) beside them. The pages are e2e/webcode-lessons.spec.ts and
 * e2e/case-analysis.spec.ts.
 *
 * IXD-2 (2026-12-08): IXD06–IXD10, Intermediate as well, are published on their rows (unchanged) in two more units,
 * 載入、空狀態與導覽 (IXD06–IXD07) and 無障礙、鍵盤與觸控 (IXD08–IXD10). IXD06, IXD07 and IXD09 are like IXD04 and IXD05
 * (a beginner and an intermediate panel exercise, an advanced exercise on the page's HTML fragment); IXD08 is
 * case-analysis first (as IXD03) with a beginner panel exercise and an advanced HTML fragment beside its case exercises;
 * IXD10 has a beginner and an intermediate panel exercise only (its row has no advanced mode). The pages are
 * e2e/webcode-lessons.spec.ts and e2e/case-analysis.spec.ts.
 *
 * IXD-3 (2026-12-08): IXD11–IXD13 are published on their rows (unchanged) in a fifth unit, 動效、原型測試與介面文案.
 * IXD11 (Intermediate) has a beginner and an intermediate panel exercise beside a fixed page; every page of it that moves
 * follows D2's model (asserted below from the data; the real preference under Playwright's reducedMotion is
 * e2e/webcode-lessons.spec.ts). IXD12 (Advanced) is case-analysis first with two fixed prototype pages and no modes, as
 * IXD03. IXD13 (Intermediate) is case-analysis first with a fixed page and an advanced exercise on the page's HTML
 * fragment (W18c), its row's one mode. The case pages are e2e/case-analysis.spec.ts.
 *
 * IXD-4 (2026-12-08): IXD14, the capstone (Advanced, challenge-stages as UI15), is published on its row (unchanged) in a
 * sixth unit, 綜合專題, and the island is complete (14 of 14). 「預約取書」 in five stages: a CA1 matrix (the interaction
 * spec), an intermediate panel (the form's errors), an advanced HTML fragment (W18c: keyboard and focus), a classify read
 * with a CA2 decision table (the first test round) and the island's first challenge exercise (D1: the learner's HTML
 * fragment and CSS against written interaction requirements, the page's script fixed). Asserted below from the data; the
 * pages are e2e/webcode-lessons.spec.ts (the stages, the challenge, the island's completion) and e2e/case-analysis.spec.ts.
 */
const blueprint = (id: string) => planning.plannedLessons.find(l => l.lessonId === id)!;
/** An IXD lesson as a writer would declare it, from ixdFromBlueprint. */
const ixdMeta = (id: string): LessonMeta => {
  const o = ixdFromBlueprint(id, '以島嶼書店的介面說明互動設計的判準（測試用大綱）。', 45);
  return { lessonId: id as LessonMeta['lessonId'], islandId: 'interaction-design', slug: o.slug, title: o.title, summary: o.summary, learningObjectives: o.objectives,
    difficulty: o.difficulty, estimatedMinutes: o.minutes, prerequisites: o.prerequisites, concepts: o.concepts, apcsRelevance: o.apcs, supportedLanguages: [],
    visualizationType: o.visualization, lessonStatus: 'complete', version: '1.0.0', capabilities: o.capabilities, activity: o.activity,
    ...(o.recommended?.length ? { recommended: o.recommended } : {}) };
};
const show = (id: string) => ({ type: 'example' as const, id });
const quiz = (topic: string) => [1, 2, 3, 4].map(n => ({ id: `q${n}`, prompt: `第 ${n} 題：${topic}`, options: ['甲', '乙', '丙'], answer: 0,
  explanation: '這一題只用來測試驗證器：選項與解釋都是示意，不是課程內容，真正的課由撰寫者依藍圖寫出。' }));
/**
 * A synthetic IXD01 (affordances, signifiers and feedback), web-code first with case-analysis as a main capability: a
 * beginner panel page and exercise (W18, W15/W16 checks; tests/support/webcode-design-fixture.ts) and two case scenarios
 * with a classify and a value exercise (tests/support/case-fixture.ts). Never registered: it tests the rules on their own.
 */
const ixd01 = (): LessonContent => ({
  lessonId: 'IXD01' as LessonContent['lessonId'], motivation: '使用者看得出一個東西能不能按、按了有沒有反應，靠的是可供性、訊號與回饋：互動設計從這三件事開始。',
  sections: [
    { id: 'signifiers', title: '可供性與訊號', blocks: [
      { type: 'p', text: '可供性是一個東西讓人能做什麼，訊號則告訴使用者可以在哪裡做：按鈕的外框、連結的底線都是訊號。下面的卡片用控制項調整，看看哪些訊號讓按鈕更像按鈕。' },
      show('card-sizes') ] },
    { id: 'feedback', title: '回饋', blocks: [
      { type: 'p', text: '回饋是系統對動作的回應：按下之後要立刻看得到狀態改變。下面是一個校園專案的工作清單，練習時把每個項目歸到對應的階段，想想每一步有沒有回饋。' },
      show('campus') ] },
    { id: 'evidence', title: '用資料說話', blocks: [
      { type: 'p', text: '問題越晚被發現，修正越貴：以下是示意的資料，只用來練習查表與加總，不代表任何研究的數字，提醒我們在設計階段就把訊號與回饋做對。' },
      show('defects') ] },
  ],
  examples: [], exercises: [], quiz: quiz('哪一個是訊號？'),
  webCode: { modes: ['beginner'], examples: [hierarchyExample()], exercises: [hierarchyExercise()] },
  cases: { scenarios: [campus(), defects()], exercises: caseExercises().filter(x => x.id === 'x-phases' || x.id === 'x-total-cost') },
});
/** A clickable prototype as a fixed page (W1: a click and what it shows), no panel. */
const prototypePage = (): WebExample => ({
  id: 'ixd03-prototype', title: '可點擊原型', description: '按下「看書單」，原型切到下一個畫面：熱點只對應一個目標畫面。',
  files: {
    html: '<!DOCTYPE html>\n<html lang="zh-Hant">\n<head>\n  <title>島嶼書店原型</title>\n</head>\n<body>\n  <section id="home">\n    <h1>首頁</h1>\n    <button id="go" type="button">看書單</button>\n  </section>\n  <section id="list" hidden>\n    <h1>書單</h1>\n  </section>\n</body>\n</html>',
    js: "document.querySelector('#go').addEventListener('click', () => {\n  document.querySelector('#home').hidden = true;\n  document.querySelector('#list').hidden = false;\n});",
  },
  observe: [
    { check: 'attr', selector: '#list', name: 'hidden', label: '一開始書單畫面是隱藏的' },
    { do: 'click', selector: '#go' },
    { check: 'attr', selector: '#list', name: 'hidden', match: 'absent', label: '按下熱點之後顯示書單畫面' },
  ],
});
/**
 * A synthetic IXD03 (prototyping fidelity), case-analysis first: case exercises (an order, CA1, and a decision table, CA2)
 * and its one page a fixed example with no panel, so it declares no webCode.modes (its IXD_SHAPES row's modes are empty).
 */
const ixd03 = (): LessonContent => ({
  lessonId: 'IXD03' as LessonContent['lessonId'], motivation: '原型是為了回答問題而做的：先想清楚原型目的，再決定要紙上原型還是可點擊原型，擬真度跟著問題走。',
  sections: [
    { id: 'purpose', title: '原型目的', blocks: [
      { type: 'p', text: '每個原型都要回答一個問題：流程走不走得通、文字看不看得懂、使用者找不找得到按鈕。原型目的決定擬真度：問題越早期，紙上原型越便宜、越快。' },
      show('campus') ] },
    { id: 'fidelity', title: '擬真度', blocks: [
      { type: 'p', text: '低擬真適合驗證流程，高擬真適合驗證視覺與文字。下面的決策表把要驗證的問題對應到方法；可點擊原型則讓人真的按下熱點、走到下一個畫面。' },
      show('methods') ] },
    { id: 'clickable', title: '可點擊原型', blocks: [
      { type: 'p', text: '可點擊原型只做熱點與畫面的對應：按下一個熱點，就切到它的目標畫面。每個熱點都要有目標畫面，流程才不會走到死路；畫面本身可以很簡單。' },
      show('ixd03-prototype') ] },
  ],
  examples: [], exercises: [], quiz: quiz('哪一種原型適合驗證流程？'),
  webCode: { examples: [prototypePage()], exercises: [] },
  cases: { scenarios: [campus(), methods()], exercises: caseExercises().filter(x => x.id === 'x-sdlc' || x.id === 'x-complete') },
});

// This file validates the whole curriculum: replay each terminal lesson once first (see the helper).
validateTerminalLessonsFirst();

describe('registration: the interaction-design island on the UI pairing (prepared in IXD-0, open since IXD-1a)', () => {
  it('is a curriculum island right after ui-design with the IXD prefix and its units; nothing is prepared; its world island is complete (IXD-4), its map planned', () => {
    // IXD-0 prepared it (PREPARED_ISLAND_IDS was ['interaction-design'], no unit, nothing published, the world island
    // planned); IXD-1a moved it to ISLAND_IDS right after ui-design: the design region's order is UI, UX, IXD, DSY, and UX is not open.
    expect(PREPARED_ISLAND_IDS).toEqual([]);
    expect(ISLAND_IDS.slice(ISLAND_IDS.indexOf('ui-design'), ISLAND_IDS.indexOf('interaction-design') + 1)).toEqual(['ui-design', 'ux-research', 'interaction-design']); // UX-1 opened the island between them
    expect(ISLAND_PREFIX['interaction-design']).toBe('IXD');
    // IXD-1b: + 錯誤預防與表單 (IXD04–IXD05). IXD-2: + 載入、空狀態與導覽 (IXD06–IXD07) and 無障礙、鍵盤與觸控 (IXD08–IXD10).
    // IXD-3: + 動效、原型測試與介面文案 (IXD11–IXD13). IXD-4: + 綜合專題 (IXD14, a unit of its own, as LNX15's, SRV14's, DKR15's,
    // CICD15's, KUB15's, RWD12's and MOB13's); the units cover IXD01–IXD14 in order.
    expect(UNITS['interaction-design'].map(u => [u.title, u.lessonIds])).toEqual([['可供性、心智模型與原型', ['IXD01', 'IXD02', 'IXD03']], ['錯誤預防與表單', ['IXD04', 'IXD05']],
      ['載入、空狀態與導覽', ['IXD06', 'IXD07']], ['無障礙、鍵盤與觸控', ['IXD08', 'IXD09', 'IXD10']], ['動效、原型測試與介面文案', ['IXD11', 'IXD12', 'IXD13']], ['綜合專題', ['IXD14']]]);
    expect(UNITS['interaction-design'].flatMap(u => u.lessonIds)).toEqual(Array.from({ length: 14 }, (_, i) => `IXD${String(i + 1).padStart(2, '0')}`));
    expect(curriculum.islands.map(i => i.id)).toEqual([...ISLAND_IDS]);
    // The world showed it as open (available) from IXD-1a; IXD-4 published its last lesson, so it is complete (as UI 設計島 since
    // UI-5), with the same entry points (a catalog anchor and its first lesson); its place on the map stays planned.
    expect(getIsland('interaction-design')).toMatchObject({ regionId: 'design', order: 3, status: 'complete', mapState: 'planned', entryPoints: [
      { id: 'curriculum', target: '/curriculum#island-interaction-design' }, { id: 'first-lesson', target: '/curriculum/affordances-signifiers-and-feedback' }] });
  });
  it('adds no capability, activity or stage: web-code and case-analysis with the activities and stages that exist', () => {
    for (const c of ['web-code', 'case-analysis'] as const) expect(LESSON_CAPABILITIES).toContain(c);
    expect(WEB_CODE_ACTIVITIES).toEqual(['dom-explorer', 'visual-hierarchy']);
    expect(CASE_ACTIVITIES).toEqual(['case-analysis', 'requirements-board', 'kpi-dashboard']);
    // The blueprint's names of the IXD lessons stay unregistered (case-study-board is dom-explorer or case-analysis).
    for (const a of ['case-study-board', 'mobile-nav-sim', 'a11y-checker', 'calculator']) expect(LESSON_ACTIVITIES, a).not.toContain(a);
    expect(WEB_STAGES_BUILT).toEqual(['W1', 'W2', 'W3', 'W4', 'W5', 'W7', 'W8', 'W9', 'W10', 'W11', 'W12', 'W13', 'W14', 'W15', 'W16', 'W17', 'W18']);
    expect(CASE_STAGES_BUILT).toEqual(['CA1', 'CA2', 'CA3', 'CA4', 'CA6', 'CA7', 'CA8', 'CA9', 'CA10', 'CA11']); // MIS-4b (batch 104) built CA11
  });
  it('is recorded as ready in island-capabilities.json once D1 and D2 are approved and every lesson has its row (missing from IXD-0 to IXD-1a)', () => {
    const data = JSON.parse(readFileSync('docs/curriculum/data/island-capabilities.json', 'utf8')) as { islands: Record<string, { status: string; note?: string }> };
    expect(data.islands['interaction-design'].status).toBe('ready');
    expect(data.islands['interaction-design'].note).toMatch(/approved D1 and D2/);
    expect(data.islands['interaction-design'].note).not.toMatch(/wait for D1|waits for D2|still wait/);
    expect(data.islands['interaction-design'].note).toMatch(/IXD-0/);
    expect(data.islands['interaction-design'].note).toMatch(/IXD-1a/);
    expect(data.islands['ui-design'].status).not.toBe('prepared');
  });
});

describe('ixdFromBlueprint (IXD_SHAPES)', () => {
  it('maps every IXD lesson of the blueprint (IXD01–IXD14), each matching the blueprint activity', () => {
    expect(Object.keys(IXD_SHAPES)).toEqual(planning.plannedLessons.filter(l => l.islandId === 'interaction-design').map(l => l.lessonId));
    expect(Object.keys(IXD_SHAPES)).toHaveLength(14);
    for (const [id, s] of Object.entries(IXD_SHAPES)) expect(s.blueprint, id).toBe(blueprint(id).activity);
  });
  it('maps every row as planned (asserted one by one)', () => {
    const row = (id: string) => { const s = IXD_SHAPES[id]; return [s.blueprint, s.activity, s.capabilities, s.optional ?? [], s.visualization, s.stages.join(' '), (s.optionalStages ?? []).join(' '), s.modes]; };
    expect(row('IXD01')).toEqual(['case-study-board', 'dom-explorer', ['web-code', 'case-analysis'], [], 'none', 'W1 W5 W15 W16 W17 W18 CA1', '', ['beginner']]);
    // IXD-1a: IXD02's writer added W1 (the page's script after a click), W5 (link and button roles) and W15 (contrast).
    expect(row('IXD02')).toEqual(['case-study-board', 'dom-explorer', ['web-code', 'case-analysis'], [], 'none', 'W1 W5 W15 W16 W18 CA1', '', ['beginner']]);
    // Case-analysis first; its page is a fixed example without a panel (no W18), so no modes.
    expect(row('IXD03')).toEqual(['case-study-board', 'case-analysis', ['case-analysis', 'web-code'], [], 'none', 'CA1 CA2 W1', '', []]);
    // IXD-1b setup (D1): an advanced exercise on the page's markup where the lesson edits HTML.
    const page = ['web-code', 'case-analysis'], caseFirst = ['case-analysis', 'web-code'], panels = ['beginner', 'intermediate'], html = [...panels, 'advanced'];
    expect(row('IXD04')).toEqual(['case-study-board', 'dom-explorer', page, [], 'none', 'W1 W5 W15 W16 W17 W18 CA1 CA2', '', html]);
    expect(row('IXD05')).toEqual(['case-study-board', 'dom-explorer', page, [], 'none', 'W1 W5 W7 W9 W15 W16 W18 CA1 CA2', '', html]);
    expect(row('IXD06')).toEqual(['case-study-board', 'dom-explorer', page, [], 'none', 'W1 W2 W3 W5 W9 W15 W16 W18 CA1 CA2', '', html]);
    expect(row('IXD07')).toEqual(['mobile-nav-sim', 'dom-explorer', page, [], 'none', 'W1 W5 W7 W9 W15 W16 W18 CA1 CA2', '', html]);
    expect(row('IXD08')).toEqual(['a11y-checker', 'case-analysis', caseFirst, [], 'none', 'CA1 CA2 W1 W5 W15 W16 W18', '', ['beginner', 'advanced']]);
    expect(row('IXD09')).toEqual(['a11y-checker', 'dom-explorer', page, [], 'none', 'W1 W5 W15 W16 W17 W18 CA1', '', html]);
    expect(row('IXD10')).toEqual(['case-study-board', 'dom-explorer', page, [], 'none', 'W1 W5 W7 W9 W16 W18 CA1 CA7', '', panels]);
    // D2: the page follows the system's preference and simulates the reduced version with a page-level control.
    expect(row('IXD11')).toEqual(['case-study-board', 'dom-explorer', page, [], 'none', 'W1 W16 W17 W18 CA1 CA2', '', panels]);
    expect(row('IXD12')).toEqual(['case-study-board', 'case-analysis', caseFirst, [], 'none', 'CA1 CA7 CA8 W1', '', []]);
    expect(row('IXD13')).toEqual(['case-study-board', 'case-analysis', caseFirst, [], 'none', 'CA1 CA2 W5 W18', '', ['advanced']]);
    expect(row('IXD14')).toEqual(['challenge-stages', 'challenge-stages', ['web-code', 'case-analysis', 'visualization'], [], 'challenge-stages', 'W1 W2 W3 W5 W9 W15 W16 W17 W18 CA1 CA2', '', ['intermediate', 'advanced', 'challenge']]);
  });
  it('uses built stages only; panel modes by difficulty, advanced where the lesson edits markup (D1), a challenge in the capstone only', () => {
    const built = [...WEB_STAGES_BUILT, ...CASE_STAGES_BUILT];
    for (const [id, s] of Object.entries(IXD_SHAPES)) {
      for (const stage of s.stages) expect(built, `${id} ${stage}`).toContain(stage);
      expect(s.optional, id).toBeUndefined();
      for (const m of s.modes) expect(DESIGN_MODES, id).toContain(m);
      // Any mode needs the W18 design modes (W18c's advanced HTML fragment extends W18); a lesson without modes has fixed pages only.
      expect(s.stages.includes('W18'), id).toBe(s.modes.length > 0);
      if (s.activity === 'dom-explorer') {
        // A page to repair starts on the panel modes of its difficulty, then may add the advanced HTML fragment.
        const panels = blueprint(id).difficulty === 'Beginner' ? ['beginner'] : ['beginner', 'intermediate'];
        expect(s.modes.filter(m => m !== 'advanced'), id).toEqual(panels);
      }
      expect(s.modes.includes('challenge'), id).toBe(id === 'IXD14');
    }
    // Lessons whose fixed pages need no panel: IXD03 and IXD12 (case-analysis first).
    expect(Object.entries(IXD_SHAPES).filter(([, s]) => !s.modes.length).map(([id]) => id)).toEqual(['IXD03', 'IXD12']);
  });
  it('builds IXD01–IXD14 from the blueprint: titles, objectives, concepts and prerequisites come from planning-data; no row has an optional part', () => {
    expect(Object.keys(IXD_SHAPES).map(id => { const o = ixdFromBlueprint(id, 's', 45); return [id, o.title, o.difficulty, o.prerequisites, o.recommended]; })).toEqual([
      ['IXD01', '可供性、訊號與回饋', 'Beginner', [], ['UX01']], ['IXD02', '心智模型與一致性', 'Beginner', ['IXD01'], []],
      ['IXD03', '原型：低擬真與高擬真', 'Beginner', ['IXD01'], ['UX13']], ['IXD04', '錯誤預防與錯誤訊息', 'Intermediate', ['IXD02'], ['UI12']],
      ['IXD05', '表單設計', 'Intermediate', ['IXD04'], []], ['IXD06', '載入、空狀態與進度', 'Intermediate', ['IXD01'], []],
      ['IXD07', '導覽模式', 'Intermediate', ['IXD02'], ['UX10']], ['IXD08', '無障礙原則：POUR 與 WCAG', 'Intermediate', ['IXD01'], ['UI10']],
      ['IXD09', '鍵盤與螢幕閱讀器的使用情境', 'Intermediate', ['IXD08'], []], ['IXD10', '目標尺寸、Fitts 定律與手勢設計', 'Intermediate', ['IXD01'], []],
      ['IXD11', '動效：時間、緩動與減少動態', 'Intermediate', ['IXD06'], []], ['IXD12', '原型測試與迭代', 'Advanced', ['IXD03'], ['UX14']],
      ['IXD13', '介面文案與微文案', 'Intermediate', ['IXD04'], []], ['IXD14', '互動設計島綜合專題：可存取的互動原型', 'Advanced', ['IXD05', 'IXD09', 'IXD12'], []]]);
    for (const id of Object.keys(IXD_SHAPES)) {
      const b = blueprint(id), o = ixdFromBlueprint(id, 's', 45);
      expect(o, id).toMatchObject({ slug: b.slug, title: b.title, summary: 's', minutes: 45, objectives: b.learningObjectives, concepts: b.concepts, difficulty: b.difficulty,
        prerequisites: b.prerequisites, recommended: b.recommended, apcs: ['none'], activity: IXD_SHAPES[id].activity, capabilities: IXD_SHAPES[id].capabilities,
        visualization: IXD_SHAPES[id].visualization, status: 'complete', version: '1.0.0', blueprintId: id });
      expect(() => ixdFromBlueprint(id, 's', 45, true), id).toThrow(`${id} has no optional capability`);
    }
    expect(ixdFromBlueprint('IXD03', 's', 45)).toMatchObject({ activity: 'case-analysis', capabilities: ['case-analysis', 'web-code'] });
  });
  it('throws for a lesson without a row, and for a row whose blueprint activity is not the lesson\'s', () => {
    const rows = IXD_SHAPES as Record<string, (typeof IXD_SHAPES)[string]>, ixd07 = rows.IXD07;
    try {
      delete rows.IXD07;
      expect(() => ixdFromBlueprint('IXD07', 's', 45)).toThrow('IXD07: no interaction-design lesson shape for the blueprint activity mobile-nav-sim');
      rows.IXD07 = { ...ixd07, blueprint: 'case-study-board' };
      expect(() => ixdFromBlueprint('IXD07', 's', 45)).toThrow('IXD07: no interaction-design lesson shape for the blueprint activity mobile-nav-sim');
    } finally { rows.IXD07 = ixd07; }
    expect(Object.keys(IXD_SHAPES)).toContain('IXD07');
  });
  it('throws for a stage that is not built (W6, CA5), an unknown stage and an activity that is not registered; every row is restored', () => {
    const rows = IXD_SHAPES as Record<string, (typeof IXD_SHAPES)[string]>, before = Object.entries(IXD_SHAPES), ixd02 = rows.IXD02, ixd06 = rows.IXD06;
    try {
      rows.IXD06 = { blueprint: blueprint('IXD06').activity, activity: 'dom-explorer', capabilities: ['web-code', 'case-analysis'], visualization: 'none', stages: ['W2', 'W6', 'W18'], modes: ['beginner'] };
      expect(() => ixdFromBlueprint('IXD06', 's', 45)).toThrow('IXD06: the web-code stage W6 is not built yet (the lesson needs W2, W6, W18)');
      rows.IXD06 = { ...rows.IXD06, stages: ['W18', 'CA1', 'CA5'] };
      expect(() => ixdFromBlueprint('IXD06', 's', 45)).toThrow('IXD06: the case-analysis stage CA5 is not built yet (the lesson needs W18, CA1, CA5)');
      rows.IXD06 = { ...rows.IXD06, activity: 'case-study-board', stages: ['W18'] };
      expect(() => ixdFromBlueprint('IXD06', 's', 45)).toThrow('IXD06: the case-study-board activity is not registered yet');
      rows.IXD02 = { ...ixd02, stages: ['W16', 'XY1'] };
      expect(() => ixdFromBlueprint('IXD02', 's', 45)).toThrow('IXD02: unknown engine stage XY1');
    } finally { rows.IXD06 = ixd06; rows.IXD02 = ixd02; }
    expect(Object.entries(IXD_SHAPES)).toEqual(before);
  });
  it('refuses lessons of other islands; other builders refuse IXD lessons; UI and IXD keep their own rows', () => {
    expect(() => ixdFromBlueprint('UI01', 's', 45)).toThrow('UI01 is not an interaction design lesson of the blueprint');
    expect(() => ixdFromBlueprint('UX01', 's', 45)).toThrow('UX01 is not an interaction design lesson of the blueprint');
    expect(() => ixdFromBlueprint('IXD99', 's', 45)).toThrow(/not an interaction design lesson/);
    expect(() => uiFromBlueprint('IXD01', 's', 45)).toThrow('IXD01 is not a UI design lesson of the blueprint');
    expect(() => webFromBlueprint('IXD01', 's', 45)).toThrow(/not a web foundations lesson/);
    expect(() => saFromBlueprint('IXD01', 's', 45)).toThrow(/not a systems analysis and design lesson/);
    expect(() => misFromBlueprint('IXD02', 's', 45)).toThrow(/not a management information systems lesson/);
    expect(Object.keys(UI_SHAPES).some(id => id.startsWith('IXD'))).toBe(false);
  });
});

describe('IXD lessons as a writer would write them (synthetic, never registered)', () => {
  it('a web-code-first IXD01 with case exercises passes validateContent and the publish gate; the curriculum accepts it on the open island', () => {
    const meta = ixdMeta('IXD01'), content = ixd01();
    expect(meta).toMatchObject({ capabilities: ['web-code', 'case-analysis'], activity: 'dom-explorer', visualizationType: 'none', supportedLanguages: [], recommended: ['UX01'] });
    expect(validateContent(meta, content, curriculum.visualizations)).toEqual([]);
    expect(publishProblems(meta, content)).toEqual([]);
    const f01 = curriculum.lessons.find(l => l.lessonId === 'F01')!;
    // IXD-0 refused it only for being on a prepared island ("interaction-design is prepared for authoring, not a curriculum
    // island yet"); since IXD-1a the island is a curriculum island and nothing is refused.
    expect(validateCurriculum({ ...curriculum, lessons: [f01, meta], contents: { F01: curriculum.contents.F01, IXD01: content } }).filter(p => p.startsWith('IXD01'))).toEqual([]);
    // Both capabilities are the lesson's own: each needs its content.
    expect(validateContent(meta, { ...content, cases: undefined }, curriculum.visualizations)).toContain('IXD01: the case-analysis capability needs its content');
    expect(validateContent(meta, { ...content, webCode: undefined }, curriculum.visualizations)).toEqual(expect.arrayContaining([expect.stringMatching(/^IXD01: .*web-code/)]));
  });
  it('a case-analysis-first IXD03 whose page is a fixed example only (no exercise, no panel) is valid without webCode.modes; declared modes no page uses are refused', () => {
    const meta = ixdMeta('IXD03'), content = ixd03();
    expect(meta).toMatchObject({ capabilities: ['case-analysis', 'web-code'], activity: 'case-analysis' });
    expect(validateContent(meta, content, curriculum.visualizations)).toEqual([]);
    expect(publishProblems(meta, content)).toEqual([]);
    const declared = { ...content, webCode: { ...content.webCode!, modes: ['beginner' as const] } };
    expect(validateContent(meta, declared, curriculum.visualizations)).toContain('IXD03: webCode.modes lists beginner, which no example or exercise uses');
  });
});

describe('the interaction-design island: prepared in IXD-0, published from IXD-1a', () => {
  it('publishes IXD01–IXD14 in id order and in its units, as their IXD_SHAPES rows say: the island is complete, no planned outline is left', () => {
    const written = lessons.filter(l => l.islandId === 'interaction-design');
    // IXD-1a: the minutes are the writers'; no row has an optional part (both capabilities are each lesson's own).
    expect(written.map(l => [l.lessonId, l.estimatedMinutes, l.capabilities, l.activity])).toEqual([
      ['IXD01', 50, ['web-code', 'case-analysis'], 'dom-explorer'], ['IXD02', 50, ['web-code', 'case-analysis'], 'dom-explorer'],
      ['IXD03', 50, ['case-analysis', 'web-code'], 'case-analysis'],
      // IXD-1b: + IXD04 and IXD05, web-code first.
      ['IXD04', 60, ['web-code', 'case-analysis'], 'dom-explorer'], ['IXD05', 55, ['web-code', 'case-analysis'], 'dom-explorer'],
      // IXD-2: + IXD06–IXD10; IXD08 is case-analysis first.
      ['IXD06', 50, ['web-code', 'case-analysis'], 'dom-explorer'], ['IXD07', 50, ['web-code', 'case-analysis'], 'dom-explorer'],
      ['IXD08', 55, ['case-analysis', 'web-code'], 'case-analysis'], ['IXD09', 60, ['web-code', 'case-analysis'], 'dom-explorer'],
      ['IXD10', 50, ['web-code', 'case-analysis'], 'dom-explorer'],
      // IXD-3: + IXD11 (web-code first), IXD12 and IXD13 (case-analysis first).
      ['IXD11', 55, ['web-code', 'case-analysis'], 'dom-explorer'], ['IXD12', 60, ['case-analysis', 'web-code'], 'case-analysis'],
      ['IXD13', 50, ['case-analysis', 'web-code'], 'case-analysis'],
      // IXD-4: + IXD14, the capstone (challenge-stages, its three capabilities each its own).
      ['IXD14', 90, ['web-code', 'case-analysis', 'visualization'], 'challenge-stages']]);
    expect(Object.keys(curriculum.contents).filter(id => id.startsWith('IXD'))).toEqual(['IXD01', 'IXD02', 'IXD03', 'IXD04', 'IXD05', 'IXD06', 'IXD07', 'IXD08', 'IXD09', 'IXD10', 'IXD11', 'IXD12', 'IXD13', 'IXD14']);
    for (const l of written) {
      const s = IXD_SHAPES[l.lessonId], b = blueprint(l.lessonId);
      expect(l, l.lessonId).toMatchObject({ slug: b.slug, title: b.title, learningObjectives: b.learningObjectives, difficulty: b.difficulty, prerequisites: b.prerequisites,
        supportedLanguages: [], visualizationType: s.visualization, lessonStatus: 'complete', version: ['IXD09', 'IXD12', 'IXD14'].includes(l.lessonId) ? '1.0.1' : '1.0.0', activity: s.activity, capabilities: s.capabilities });
      expect(l.summary.length, l.lessonId).toBeGreaterThan(40);
      expect(getLessonBySlug(l.slug)?.lessonId, l.slug).toBe(l.lessonId);
    }
    const outline = lessonsOfIsland('interaction-design');
    expect(outline.map(l => l.lessonId)).toEqual(Array.from({ length: 14 }, (_, i) => `IXD${String(i + 1).padStart(2, '0')}`));
    for (const l of outline) {
      const published = written.some(w => w.lessonId === l.lessonId);
      expect([l.lessonStatus, l.href], l.lessonId).toEqual(published ? ['complete', `/curriculum/${l.slug}`] : ['planned', undefined]);
      if (!published) expect(getLessonBySlug(l.slug), l.slug).toBeUndefined();
    }
    // IXD-4: every lesson of the island is written; no outline of it is planned.
    expect(written.map(l => l.lessonId)).toEqual(outline.map(l => l.lessonId));
    expect(outline.filter(l => l.lessonStatus !== 'complete').map(l => l.lessonId)).toEqual([]);
  });
  it('teaches with controls only: IXD01 and IXD02 are beginner panels with case exercises beside them; IXD03 is case-analysis first, its pages fixed examples without a panel or modes', () => {
    for (const id of ['IXD01', 'IXD02'] as const) {
      const c = curriculum.contents[id]!, web = c.webCode!;
      expect(web.modes, id).toEqual(IXD_SHAPES[id].modes);
      expect(web.modes, id).toEqual(['beginner']);
      expect(web.exercises.length, id).toBeGreaterThanOrEqual(2);
      for (const x of web.exercises) {
        expect(isPanel(x.design) && x.design.mode, `${id} ${x.id}`).toBe('beginner');
        // The learner's one file is the panel's style.css (made from the state): no HTML or CSS written by hand (D1, either option).
        expect(Object.keys(x.starter), `${id} ${x.id}`).toEqual(['css']);
        for (const step of x.steps) if ('check' in step && ['contrast', 'color', 'scale', 'rank', 'grouping', 'align', 'same', 'distinct'].includes(step.check))
          expect(['A', 'B', 'C'], `${id} ${x.id} ${step.label}`).toContain((step as { category?: string }).category);
      }
      for (const e of web.examples) if (e.design) expect(e.design.mode, `${id} ${e.id}`).toBe('beginner');
      expect(c.cases!.exercises.length, id).toBeGreaterThanOrEqual(1);
    }
    const ixd03 = curriculum.contents.IXD03!;
    expect(ixd03.webCode!.modes).toBeUndefined();
    expect(ixd03.webCode!.exercises).toEqual([]);
    expect(ixd03.webCode!.examples.map(e => [e.id, !!e.design])).toEqual([['ixd03-two-fidelities', false], ['ixd03-prototype', false]]);
    expect(ixd03.cases!.exercises.length).toBeGreaterThanOrEqual(3);
  });
  it('IXD-1b: IXD04 and IXD05 edit HTML progressively (D1): a beginner panel, an intermediate panel and an advanced exercise on the page\'s HTML fragment (W18c), with case exercises beside them', () => {
    for (const id of ['IXD04', 'IXD05'] as const) {
      const c = curriculum.contents[id]!, web = c.webCode!;
      expect(web.modes, id).toEqual(IXD_SHAPES[id].modes);
      expect(web.modes, id).toEqual(['beginner', 'intermediate', 'advanced']);
      // The panels' learner file is style.css only; the advanced exercise edits index.html only, its styles and script fixed.
      expect(web.exercises.map(x => [x.design?.mode, isPanel(x.design), isHtmlFragment(x.design), Object.keys(x.starter), Object.keys(x.fixed ?? {})]), id).toEqual([
        ['beginner', true, false, ['css'], ['html']], ['intermediate', true, false, ['css'], ['html']], ['advanced', false, true, ['html'], ['css', 'js']]]);
      for (const x of web.exercises) for (const step of x.steps) if ('check' in step && ['contrast', 'color', 'scale', 'rank', 'grouping', 'align', 'same', 'distinct'].includes(step.check))
        expect(['A', 'B', 'C'], `${id} ${x.id} ${step.label}`).toContain((step as { category?: string }).category);
      for (const e of web.examples) expect(e.design, `${id} ${e.id}`).toBeUndefined();
    }
    expect(curriculum.contents.IXD04!.webCode!.exercises.map(x => x.id)).toEqual(['ixd04-x-error-state', 'ixd04-x-undo', 'ixd04-x-message-markup']);
    expect(curriculum.contents.IXD05!.webCode!.exercises.map(x => x.id)).toEqual(['ixd05-x-layout', 'ixd05-x-feedback', 'ixd05-x-markup']);
    expect(curriculum.contents.IXD04!.cases!.exercises.map(x => [x.id, x.kind])).toEqual([['ixd04-x-safeguard', 'choice'], ['ixd04-x-messages', 'classify']]);
    expect(curriculum.contents.IXD05!.cases!.exercises.map(x => [x.id, x.kind])).toEqual([['ixd05-x-fields', 'classify'], ['ixd05-x-timing', 'choice']]);
  });
  it('IXD-2: IXD06–IXD10 follow their rows\' modes: IXD06, IXD07 and IXD09 a beginner and an intermediate panel and an advanced HTML fragment (W18c); IXD08 (case-analysis first) a beginner panel and an HTML fragment; IXD10 two panels and no HTML to edit', () => {
    const panel = (mode: string) => [mode, true, false, ['css'], ['html']], fragment = ['advanced', false, true, ['html'], ['css', 'js']];
    const expected = {
      IXD06: [panel('beginner'), panel('intermediate'), fragment], IXD07: [panel('beginner'), panel('intermediate'), fragment],
      IXD08: [panel('beginner'), fragment], IXD09: [panel('beginner'), panel('intermediate'), fragment], IXD10: [panel('beginner'), panel('intermediate')],
    } as const;
    for (const id of ['IXD06', 'IXD07', 'IXD08', 'IXD09', 'IXD10'] as const) {
      const c = curriculum.contents[id]!, web = c.webCode!;
      expect(web.modes, id).toEqual(IXD_SHAPES[id].modes);
      // The panels' learner file is style.css only; an advanced exercise edits index.html only, its styles and script fixed.
      expect(web.exercises.map(x => [x.design?.mode, isPanel(x.design), isHtmlFragment(x.design), Object.keys(x.starter), Object.keys(x.fixed ?? {})]), id).toEqual(expected[id]);
      for (const x of web.exercises) for (const step of x.steps) if ('check' in step && ['contrast', 'color', 'scale', 'rank', 'grouping', 'align', 'same', 'distinct'].includes(step.check))
        expect(['A', 'B', 'C'], `${id} ${x.id} ${step.label}`).toContain((step as { category?: string }).category);
      // IXD10's first page (the stepper) is a beginner panel example; the other pages are fixed.
      for (const e of web.examples) expect(e.design?.mode, `${id} ${e.id}`).toBe(e.id === 'ixd10-stepper' ? 'beginner' : undefined);
    }
    expect(['IXD06', 'IXD07', 'IXD08', 'IXD09', 'IXD10'].map(id => [id, curriculum.contents[id as 'IXD06']!.webCode!.exercises.map(x => x.id)])).toEqual([
      ['IXD06', ['ixd06-x-loading', 'ixd06-x-next-step', 'ixd06-x-export']], ['IXD07', ['ixd07-x-current', 'ixd07-x-breadcrumb', 'ixd07-x-menu-markup']],
      ['IXD08', ['ixd08-x-status', 'ixd08-x-markup']], ['IXD09', ['ixd09-x-focus', 'ixd09-x-skip', 'ixd09-x-cart']], ['IXD10', ['ixd10-x-stars', 'ixd10-x-delete']]]);
    expect(['IXD06', 'IXD07', 'IXD08', 'IXD09', 'IXD10'].map(id => [id, curriculum.contents[id as 'IXD06']!.cases!.exercises.map(x => [x.id, x.kind])])).toEqual([
      ['IXD06', [['ixd06-x-search-wait', 'choice'], ['ixd06-x-empties', 'classify']]], ['IXD07', [['ixd07-x-cues', 'classify'], ['ixd07-x-pattern', 'choice']]],
      ['IXD08', [['ixd08-x-pour', 'classify'], ['ixd08-x-levels', 'decision-table'], ['ixd08-x-priority', 'order']]],
      ['IXD09', [['ixd09-x-order', 'order'], ['ixd09-x-log', 'classify']]], ['IXD10', [['ixd10-x-difficulty', 'table'], ['ixd10-x-gestures', 'classify']]]]);
  });
  it('IXD-3: IXD11–IXD13 follow their rows\' modes: IXD11 a beginner and an intermediate panel beside a fixed page; IXD12 (case-analysis first) fixed pages only, no modes and no page exercise; IXD13 (case-analysis first) an advanced HTML fragment (W18c) beside a fixed page', () => {
    const panel = (mode: string) => [mode, true, false, ['css'], ['html']], fragment = ['advanced', false, true, ['html'], ['css', 'js']];
    const expected = { IXD11: [panel('beginner'), panel('intermediate')], IXD12: [], IXD13: [fragment] } as const;
    for (const id of ['IXD11', 'IXD12', 'IXD13'] as const) {
      const web = curriculum.contents[id]!.webCode!;
      // IXD12's row has no modes, so the lesson declares none (as IXD03); the others declare their row's.
      if (id === 'IXD12') expect(web.modes, id).toBeUndefined();
      else expect(web.modes, id).toEqual(IXD_SHAPES[id].modes);
      // The panels' learner file is style.css only; the advanced exercise edits index.html only, its styles and script fixed.
      expect(web.exercises.map(x => [x.design?.mode, isPanel(x.design), isHtmlFragment(x.design), Object.keys(x.starter), Object.keys(x.fixed ?? {})]), id).toEqual(expected[id]);
      // Every design check, on a page or in an exercise, states its category (IXD11's page has a distinct, B).
      for (const step of [...web.examples.flatMap(e => e.observe), ...web.exercises.flatMap(x => x.steps)])
        if ('check' in step && ['contrast', 'color', 'scale', 'rank', 'grouping', 'align', 'same', 'distinct'].includes(step.check))
          expect(['A', 'B', 'C'], `${id} ${step.label}`).toContain((step as { category?: string }).category);
      // Their pages are fixed: no panel example.
      for (const e of web.examples) expect(e.design, `${id} ${e.id}`).toBeUndefined();
    }
    expect(['IXD11', 'IXD12', 'IXD13'].map(id => [id, curriculum.contents[id as 'IXD11']!.webCode!.examples.map(e => e.id), curriculum.contents[id as 'IXD11']!.webCode!.exercises.map(x => x.id)])).toEqual([
      ['IXD11', ['ixd11-shelf'], ['ixd11-x-drawer', 'ixd11-x-added']], ['IXD12', ['ixd12-proto-r1', 'ixd12-proto-r2'], []], ['IXD13', ['ixd13-delete-dialog'], ['ixd13-x-cancel-order']]]);
    // Case-analysis first: at least three case exercises (IXD12 five, IXD13 four); IXD11, web-code first, has three as well.
    expect(['IXD11', 'IXD12', 'IXD13'].map(id => [id, curriculum.contents[id as 'IXD11']!.cases!.exercises.map(x => [x.id, x.kind])])).toEqual([
      ['IXD11', [['ixd11-x-purpose', 'classify'], ['ixd11-x-fly', 'choice'], ['ixd11-x-policy', 'decision-table']]],
      ['IXD12', [['ixd12-x-findings', 'classify'], ['ixd12-x-record', 'order'], ['ixd12-x-metrics', 'table'], ['ixd12-x-charts', 'table'], ['ixd12-x-claims', 'classify']]],
      ['IXD13', [['ixd13-x-buttons', 'classify'], ['ixd13-x-terms', 'matrix'], ['ixd13-x-points', 'choice'], ['ixd13-x-tone', 'decision-table']]]]);
    // IXD12's charts (CA8) are a scenario's: the two bar charts its table exercise reads.
    expect(curriculum.contents.IXD12!.cases!.scenarios.flatMap(s => (s.charts ?? []).map(c => [s.id, c.id, c.kind]))).toEqual([['ixd12-results', 'by-task', 'bar'], ['ixd12-results', 'report', 'bar']]);
  });
  it('IXD-3 (D2): every IXD11 page that moves has the approved reduced-motion model: the labelled native select 動態 (跟隨系統（預設）, then 模擬減少動態), the reset to the system, the note that the simulation changes no system setting, and the same reduced rules under the real preference and under the simulation only', () => {
    const web = curriculum.contents.IXD11!.webCode!;
    // The page's own HTML: the example's file, each panel exercise's fixed page (its style.css only sets the tokens).
    const pages = [...web.examples.map(e => [e.id, e.files.html ?? ''] as const), ...web.exercises.map(x => [x.id, x.fixed?.html ?? ''] as const)];
    expect(pages.map(([id]) => id)).toEqual(['ixd11-shelf', 'ixd11-x-drawer', 'ixd11-x-added']);
    /** A block's rules, `selector { declarations }`, each as [selector, its declarations trimmed and joined]. */
    const rules = (css: string) => [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(m => [m[1].trim(), m[2].split(';').map(d => d.trim()).filter(Boolean).join('; ')]);
    for (const [id, html] of pages) {
      // The control: a native select named by its visible label 動態, the system first and selected (nothing preselected),
      // the simulation second; a reset button; the visible note.
      expect(html, id).toContain('<label for="motion">動態</label>');
      const select = html.match(/<select id="motion">([\s\S]*?)<\/select>/)?.[1] ?? '';
      expect([...select.matchAll(/<option value="([^"]*)">([^<]*)<\/option>/g)].map(m => [m[1], m[2]]), id).toEqual([['system', '跟隨系統（預設）'], ['reduce', '模擬減少動態']]);
      expect(select, id).not.toMatch(/selected/);
      expect(html, id).toContain('<button type="button" id="motion-reset">重設為跟隨系統</button>');
      expect(html, id).toContain('<p class="motion-note">模擬只影響這個預覽，不會改變作業系統的設定。</p>');
      // The fixed script marks <html data-motion="reduce"> for the simulation only, and removes the mark on 跟隨系統 and on the reset.
      expect(html, id).toContain("if (motion.value === 'reduce') document.documentElement.dataset.motion = 'reduce';");
      expect(html.match(/delete document\.documentElement\.dataset\.motion;/g), id).toHaveLength(2);
      expect(html, id).toContain("motion.value = 'system';");
      // The reduced rules: under the real preference, and the same rules again under the simulation's mark, nothing else
      // marked (the simulation only adds the reduced version; no rule asks for motion, no no-preference query).
      const style = html.match(/<style>([\s\S]*?)<\/style>/)?.[1] ?? '';
      const at = style.indexOf('@media (prefers-reduced-motion: reduce) {');
      expect(at, id).toBeGreaterThan(0);
      let depth = 0, end = style.indexOf('{', at);
      for (let i = end; i < style.length; i++) { if (style[i] === '{') depth++; else if (style[i] === '}' && --depth === 0) { end = i; break; } }
      const media = rules(style.slice(style.indexOf('{', at) + 1, end));
      const simulated = [...style.matchAll(/:root\[data-motion="reduce"\]\s+([^{]+)\{([^}]*)\}/g)].map(m => [m[1].trim(), m[2].split(';').map(d => d.trim()).filter(Boolean).join('; ')]);
      expect(media.length, id).toBeGreaterThan(0);
      expect(simulated, id).toEqual(media);
      expect(style.match(/data-motion/g), id).toHaveLength(simulated.length);
      expect(style, id).not.toMatch(/no-preference/);
    }
    // The essential feedback of 加入購物車 is a status message with the result in words, not only the number's pulse.
    expect(web.exercises.find(x => x.id === 'ixd11-x-added')!.fixed!.html).toContain('<p id="cart-message" class="message" role="status"></p>');
  });
  it('IXD-4: IXD14 follows its row\'s modes: an intermediate panel, an advanced HTML fragment (W18c) and a challenge, each used by an exercise; every page exercise has a design, every design check its category; its two pages are fixed', () => {
    const web = curriculum.contents.IXD14!.webCode!;
    expect(web.modes).toEqual(IXD_SHAPES.IXD14.modes);
    expect(web.modes).toEqual(['intermediate', 'advanced', 'challenge']);
    for (const m of web.modes!) expect(web.exercises.some(x => x.design?.mode === m), m).toBe(true);
    for (const x of web.exercises) expect(x.design, x.id).toBeDefined();
    // The panel's learner file is style.css only; the fragment edits index.html only (styles and script fixed); the
    // challenge edits the page's HTML fragment and style.css, its script fixed.
    expect(web.exercises.map(x => [x.id, x.design?.mode, isPanel(x.design), isHtmlFragment(x.design), Object.keys(x.starter), Object.keys(x.fixed ?? {})])).toEqual([
      ['ixd14-x-form', 'intermediate', true, false, ['css'], ['html']], ['ixd14-x-keyboard', 'advanced', false, true, ['html'], ['css', 'js']],
      ['ixd14-x-confirm', 'challenge', false, false, ['html', 'css'], ['js']]]);
    // Every design check, on a page or in an exercise, states its category: A names a measured criterion, B this lesson's rule.
    const designChecks = ['contrast', 'color', 'scale', 'rank', 'grouping', 'align', 'same', 'distinct'];
    for (const step of [...web.examples.flatMap(e => e.observe), ...web.exercises.flatMap(x => x.steps)])
      if ('check' in step && designChecks.includes(step.check)) expect(['A', 'B', 'C'], step.label).toContain((step as { category?: string }).category);
    expect(web.exercises.map(x => [x.id, x.steps.flatMap(st => 'check' in st && designChecks.includes(st.check) ? [`${st.check} ${(st as { category?: string }).category}`] : [])])).toEqual([
      ['ixd14-x-form', ['distinct A', 'contrast A', 'distinct A']], ['ixd14-x-keyboard', ['scale B', 'contrast A']], ['ixd14-x-confirm', ['scale B', 'contrast A']]]);
    // Its pages are fixed (no panel): the slot step built from the spec (W2, W3) and 我的預約's reschedule (W1–W3).
    expect(web.examples.map(e => [e.id, e.design])).toEqual([['ixd14-slots', undefined], ['ixd14-reschedule', undefined]]);
    // W18c's fragment (D1): a small fragment, not a document, in the same sandbox as every page (no script, style, link,
    // inline style or handler in the learner's markup); it acts on the page (tab, key) before checking what the markup does.
    const fragment = web.exercises.find(x => isHtmlFragment(x.design))!;
    const document = /<!doctype|<html\b|<head\b|<body\b/i, unsafe = /<script\b|<style\b|<link\b|\sstyle=|\son[a-z]+=/i;
    for (const html of [fragment.starter.html!, fragment.solution.html!, ...fragment.mistakes.map(m => m.files?.html ?? '')]) {
      expect(html, fragment.id).not.toMatch(document);
      expect(html, fragment.id).not.toMatch(unsafe);
    }
    expect(fragment.starter.html!.split('\n').length).toBeLessThanOrEqual(40);
    expect(fragment.fixed!.css).not.toBe('');
    expect(fragment.fixed!.js).not.toBe('');
    expect(fragment.steps.map(st => 'do' in st ? `do ${st.do}` : st.check)).toEqual(['do tab', 'do tab', 'focus', 'name', 'do state', 'scale', 'contrast', 'do state', 'do check', 'do key', 'focus']);
  });
  it('IXD-4 (D1): the challenge is an independent implementation against interaction requirements: no learner script, the page\'s script fixed, the starter a fragment, a categorized design check and two checks after an action; the capstone is challenge-stages', () => {
    const c = curriculum.contents.IXD14!, web = c.webCode!;
    const challenges = web.exercises.filter(x => x.design?.mode === 'challenge');
    expect(challenges.map(x => x.id)).toEqual(['ixd14-x-confirm']);
    const document = /<!doctype|<html\b|<head\b|<body\b/i, unsafe = /<script\b|<style\b|<link\b|\sstyle=|\son[a-z]+=/i;
    for (const x of challenges) {
      // The learner writes no script: the page's behaviour comes from the fixed script, which finds the learner's elements by id.
      expect(x.starter.js ?? '', x.id).toBe('');
      expect(x.solution.js ?? '', x.id).toBe('');
      expect(x.fixed?.js ?? '', x.id).not.toBe('');
      expect(x.statement, x.id).toContain('頁面的指令稿是固定的');
      // A fragment, never a whole document, in the same sandbox (no script, style, link, inline style or handler).
      for (const html of [x.starter.html!, x.solution.html!, ...x.mistakes.map(m => m.files?.html ?? '')]) {
        expect(html, x.id).not.toMatch(document);
        expect(html, x.id).not.toMatch(unsafe);
      }
      // At least one categorized design check (A/B/C) besides the W5, request and focus checks.
      expect(x.steps.filter(st => 'check' in st && 'category' in st).map(st => (st as { category: string }).category), x.id).toEqual(['B', 'A']);
      // At least two checks after the first action (click, key, tab or submit).
      const acted = x.steps.findIndex(st => 'do' in st && ['click', 'key', 'tab', 'submit'].includes(st.do));
      expect(acted, x.id).toBeGreaterThanOrEqual(0);
      expect(x.steps.slice(acted).filter(st => 'check' in st).map(st => (st as { check: string }).check), x.id).toEqual(['request', 'focus']);
      expect(x.mistakes.length, x.id).toBeGreaterThanOrEqual(2);
    }
    expect(c.visualization?.kind).toBe('challenge-stages');
  });
  it('IXD-4: the challenge stages: five, one per exercise in order, each citing only published IXD lessons before the capstone, no backtick in a title, goal or detail (ChallengeStages prints them as plain text)', () => {
    const c = curriculum.contents.IXD14!, viz = c.visualization!;
    if (viz.kind !== 'challenge-stages') throw new Error(`IXD14's visualization is ${viz.kind}`);
    expect(viz.stages.map(st => [st.title, st.concepts])).toEqual([
      ['互動規格', ['IXD01', 'IXD03', 'IXD06']], ['表單與錯誤', ['IXD04', 'IXD05']], ['鍵盤與焦點', ['IXD08', 'IXD09']], ['測試與迭代', ['IXD12']],
      ['依互動需求完成確認步驟', ['IXD01', 'IXD06', 'IXD09', 'IXD10']]]);
    const before = lessons.filter(l => l.islandId === 'interaction-design' && l.lessonId !== 'IXD14').map(l => l.lessonId);
    expect(before).toHaveLength(13);
    for (const st of viz.stages) {
      for (const id of st.concepts) expect(before, `${st.title}: ${id}`).toContain(id);
      for (const text of [st.title, st.goal, st.detail]) expect(text, `${st.title}: no backtick`).not.toContain('`');
    }
    expect(viz.title).not.toContain('`');
    // Each stage is one exercise, in order: 第一關 to 第五關 across the case and page exercises.
    const exercises = [...c.cases!.exercises, ...c.webCode!.exercises].map(x => x.title).sort((a, b) => '一二三四五'.indexOf(a[1]) - '一二三四五'.indexOf(b[1]));
    expect(exercises.map(t => t.slice(0, 3))).toEqual(['第一關', '第二關', '第三關', '第四關', '第五關']);
    expect(exercises.map(t => t.slice(4).split('：')[0])).toEqual(['互動規格', '聯絡資料', '門市與時段', '第一輪的發現', '依互動需求完成確認步驟']);
  });
  it('IXD-4: IXD14\'s case part: the interaction spec as a CA1 matrix (five parts × four states) and the first round\'s nine findings classified with this lesson\'s CA2 decision table', () => {
    const cases = curriculum.contents.IXD14!.cases!;
    expect(cases.scenarios.map(sc => sc.id)).toEqual(['ixd14-spec', 'ixd14-round1']);
    expect(cases.exercises.map(x => [x.id, x.kind, x.scenario])).toEqual([['ixd14-x-spec', 'matrix', 'ixd14-spec'], ['ixd14-x-triage', 'classify', 'ixd14-round1']]);
    const [spec, triage] = cases.exercises;
    if (spec.kind !== 'matrix' || triage.kind !== 'classify') throw new Error('IXD14: unexpected case kinds');
    expect([spec.rows.length, spec.columns.length, spec.values.length]).toEqual([5, 4, 1]);
    expect([triage.items.length, triage.categories.length]).toEqual([9, 3]);
    expect(cases.scenarios.flatMap(sc => (sc.decisionTables ?? []).map(t => [sc.id, t.id, t.rules.length]))).toEqual([['ixd14-round1', 'triage', 4]]);
  });
  it('changes no other lesson: the published case and web-code lessons are the same plus IXD01–IXD14, and the curriculum is valid', () => {
    // IXD-0: UI01–UI03, UI10, UI11, UI14, UI15; the web-code islands ui-design and the web region's; the case-analysis islands SA, MIS, UI.
    // IXD-1b: + IXD04 and IXD05. IXD-2: + IXD06–IXD10. IXD-3: + IXD11–IXD13. IXD-4: + IXD14. DSY-1: + DSY01–DSY03 (the design systems island, the same pairing). DSY-2: + DSY04–DSY06. DSY-3: + DSY07, DSY08 and DSY10 (DSY09 is case-analysis alone). DSY-4: + DSY12 (DSY11 is model-diagram with case-analysis). UX-4: + UX13.
    expect(curriculum.lessons.filter(l => l.capabilities.includes('web-code') && l.capabilities.includes('case-analysis')).map(l => l.lessonId))
      .toEqual(['UI01', 'UI02', 'UI03', 'UI10', 'UI11', 'UI14', 'UI15', 'UX13', 'IXD01', 'IXD02', 'IXD03', 'IXD04', 'IXD05', 'IXD06', 'IXD07', 'IXD08', 'IXD09', 'IXD10', 'IXD11', 'IXD12', 'IXD13', 'IXD14', 'DSY01', 'DSY02', 'DSY03', 'DSY04', 'DSY05', 'DSY06', 'DSY07', 'DSY08', 'DSY10', 'DSY12']);
    // The challenge-stages lessons with web-code: the web region's capstones, UI15, (IXD-4) IXD14 and (DSY-4) DSY12.
    expect(curriculum.lessons.filter(l => l.capabilities.includes('web-code') && l.activity === 'challenge-stages').map(l => l.lessonId)).toEqual(['UI15', 'IXD14', 'DSY12', 'WEB15', 'FE15', 'RWD12', 'MOB13']);
    expect([...new Set(curriculum.lessons.filter(l => l.capabilities.includes('web-code')).map(l => l.islandId))])
      .toEqual(['ui-design', 'ux-research', 'interaction-design', 'design-systems', 'web-foundations', 'frontend', 'responsive-design', 'mobile-apps']);
    expect([...new Set(curriculum.lessons.filter(l => l.capabilities.includes('case-analysis')).map(l => l.islandId))])
      .toEqual(['systems-analysis', 'information-systems', 'ui-design', 'ux-research', 'interaction-design', 'design-systems', 'cloud-infrastructure']); // CLD-1
    expect(validateCurriculum(curriculum)).toEqual([]);
  });
});
