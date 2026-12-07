import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { curriculum, lessons } from '@/content/curriculum';
import { CASE_STAGES_BUILT, IXD_SHAPES, ixdFromBlueprint, misFromBlueprint, saFromBlueprint, UI_SHAPES, uiFromBlueprint, WEB_STAGES_BUILT, webFromBlueprint } from '@/content/curriculum/lessons';
import { CASE_ACTIVITIES, ISLAND_IDS, ISLAND_PREFIX, LESSON_ACTIVITIES, LESSON_CAPABILITIES, PREPARED_ISLAND_IDS, WEB_CODE_ACTIVITIES, validateContent, validateCurriculum, type LessonContent, type LessonMeta } from '@/content/curriculum/schema';
import { UNITS } from '@/content/curriculum/units';
import { getIsland } from '@/content/world';
import { lessonsOfIsland } from '@/content/world/catalog';
import planning from '@/content/world/planning-data.json';
import { publishProblems } from '@/lib/curriculum/publish-gate';
import { DESIGN_MODES } from '@/lib/webcode/controls';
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

describe('registration: the interaction-design island, prepared on the UI pairing', () => {
  it('is prepared, not a curriculum island: the IXD prefix, no units yet, nothing published, its world island planned', () => {
    expect(PREPARED_ISLAND_IDS).toEqual(['interaction-design']);
    expect(ISLAND_IDS).not.toContain('interaction-design');
    expect(ISLAND_PREFIX['interaction-design']).toBe('IXD');
    expect(UNITS['interaction-design']).toEqual([]);
    expect(curriculum.islands.map(i => i.id)).not.toContain('interaction-design');
    expect(lessons.filter(l => l.islandId === 'interaction-design')).toEqual([]);
    expect(Object.keys(curriculum.contents).filter(id => id.startsWith('IXD'))).toEqual([]);
    // The world still shows it as planned: no entry point, every lesson a planned outline without a page.
    expect(getIsland('interaction-design')).toMatchObject({ regionId: 'design', status: 'planned', mapState: 'planned', entryPoints: [] });
    const outline = lessonsOfIsland('interaction-design');
    expect(outline.map(l => l.lessonId)).toEqual(Array.from({ length: 14 }, (_, i) => `IXD${String(i + 1).padStart(2, '0')}`));
    for (const l of outline) expect([l.lessonStatus, l.href], l.lessonId).toEqual(['planned', undefined]);
  });
  it('adds no capability, activity or stage: web-code and case-analysis with the activities and stages that exist', () => {
    for (const c of ['web-code', 'case-analysis'] as const) expect(LESSON_CAPABILITIES).toContain(c);
    expect(WEB_CODE_ACTIVITIES).toEqual(['dom-explorer', 'visual-hierarchy']);
    expect(CASE_ACTIVITIES).toEqual(['case-analysis', 'requirements-board', 'kpi-dashboard']);
    // The blueprint's names of the IXD lessons stay unregistered (case-study-board is dom-explorer or case-analysis).
    for (const a of ['case-study-board', 'mobile-nav-sim', 'a11y-checker', 'calculator']) expect(LESSON_ACTIVITIES, a).not.toContain(a);
    expect(WEB_STAGES_BUILT).toEqual(['W1', 'W2', 'W3', 'W4', 'W5', 'W7', 'W8', 'W9', 'W10', 'W11', 'W12', 'W13', 'W14', 'W15', 'W16', 'W17', 'W18']);
    expect(CASE_STAGES_BUILT).toEqual(['CA1', 'CA2', 'CA3', 'CA4', 'CA7', 'CA8', 'CA9']);
  });
  it('is recorded as prepared in island-capabilities.json', () => {
    const data = JSON.parse(readFileSync('docs/curriculum/data/island-capabilities.json', 'utf8')) as { islands: Record<string, { status: string; note?: string }> };
    expect(data.islands['interaction-design'].status).toBe('prepared');
    expect(data.islands['interaction-design'].note).toMatch(/IXD-0/);
    expect(data.islands['ui-design'].status).not.toBe('prepared');
  });
});

describe('ixdFromBlueprint (IXD_SHAPES)', () => {
  it('maps IXD01–IXD05 only, each matching the blueprint activity', () => {
    expect(Object.keys(IXD_SHAPES)).toEqual(['IXD01', 'IXD02', 'IXD03', 'IXD04', 'IXD05']);
    for (const [id, s] of Object.entries(IXD_SHAPES)) expect(s.blueprint, id).toBe(blueprint(id).activity);
  });
  it('maps every row as planned (asserted one by one)', () => {
    const row = (id: string) => { const s = IXD_SHAPES[id]; return [s.blueprint, s.activity, s.capabilities, s.optional ?? [], s.visualization, s.stages.join(' '), (s.optionalStages ?? []).join(' '), s.modes]; };
    expect(row('IXD01')).toEqual(['case-study-board', 'dom-explorer', ['web-code', 'case-analysis'], [], 'none', 'W1 W5 W15 W16 W17 W18 CA1', '', ['beginner']]);
    expect(row('IXD02')).toEqual(['case-study-board', 'dom-explorer', ['web-code', 'case-analysis'], [], 'none', 'W16 W18 CA1', '', ['beginner']]);
    // Case-analysis first; its page is a fixed example without a panel (no W18), so no modes.
    expect(row('IXD03')).toEqual(['case-study-board', 'case-analysis', ['case-analysis', 'web-code'], [], 'none', 'CA1 CA2 W1', '', []]);
    expect(row('IXD04')).toEqual(['case-study-board', 'dom-explorer', ['web-code', 'case-analysis'], [], 'none', 'W1 W5 W15 W16 W17 W18 CA1 CA2', '', ['beginner', 'intermediate']]);
    expect(row('IXD05')).toEqual(['case-study-board', 'dom-explorer', ['web-code', 'case-analysis'], [], 'none', 'W5 W7 W9 W15 W16 W18 CA1 CA2', '', ['beginner', 'intermediate']]);
  });
  it('uses built stages only, and panel modes by difficulty (the recommended D1 default, pending: controls only, no advanced or challenge)', () => {
    const built = [...WEB_STAGES_BUILT, ...CASE_STAGES_BUILT];
    for (const [id, s] of Object.entries(IXD_SHAPES)) {
      for (const stage of s.stages) expect(built, `${id} ${stage}`).toContain(stage);
      expect(s.optional, id).toBeUndefined();
      for (const m of s.modes) expect(DESIGN_MODES, id).toContain(m);
      expect(s.modes.filter(m => m === 'advanced' || m === 'challenge'), id).toEqual([]);
      // A page to repair is a W18 panel; the case-analysis-first row has fixed pages only.
      if (s.activity === 'dom-explorer') {
        expect(s.stages, id).toContain('W18');
        expect(s.modes, id).toEqual(blueprint(id).difficulty === 'Beginner' ? ['beginner'] : ['beginner', 'intermediate']);
      } else expect([id, s.stages.includes('W18'), s.modes]).toEqual(['IXD03', false, []]);
    }
  });
  it('builds IXD01–IXD05 from the blueprint: titles, objectives, concepts and prerequisites come from planning-data; no row has an optional part', () => {
    expect(Object.keys(IXD_SHAPES).map(id => { const o = ixdFromBlueprint(id, 's', 45); return [id, o.title, o.difficulty, o.prerequisites, o.recommended]; })).toEqual([
      ['IXD01', '可供性、訊號與回饋', 'Beginner', [], ['UX01']], ['IXD02', '心智模型與一致性', 'Beginner', ['IXD01'], []],
      ['IXD03', '原型：低擬真與高擬真', 'Beginner', ['IXD01'], ['UX13']], ['IXD04', '錯誤預防與錯誤訊息', 'Intermediate', ['IXD02'], ['UI12']],
      ['IXD05', '表單設計', 'Intermediate', ['IXD04'], []]]);
    for (const id of Object.keys(IXD_SHAPES)) {
      const b = blueprint(id), o = ixdFromBlueprint(id, 's', 45);
      expect(o, id).toMatchObject({ slug: b.slug, title: b.title, summary: 's', minutes: 45, objectives: b.learningObjectives, concepts: b.concepts, difficulty: b.difficulty,
        prerequisites: b.prerequisites, recommended: b.recommended, apcs: ['none'], activity: IXD_SHAPES[id].activity, capabilities: IXD_SHAPES[id].capabilities,
        visualization: 'none', status: 'complete', version: '1.0.0', blueprintId: id });
      expect(() => ixdFromBlueprint(id, 's', 45, true), id).toThrow(`${id} has no optional capability`);
    }
    expect(ixdFromBlueprint('IXD03', 's', 45)).toMatchObject({ activity: 'case-analysis', capabilities: ['case-analysis', 'web-code'] });
  });
  it('throws for IXD06–IXD14, which have no row yet', () => {
    const missing = planning.plannedLessons.filter(l => l.islandId === 'interaction-design' && !(l.lessonId in IXD_SHAPES));
    expect(missing.map(l => l.lessonId)).toEqual(['IXD06', 'IXD07', 'IXD08', 'IXD09', 'IXD10', 'IXD11', 'IXD12', 'IXD13', 'IXD14']);
    for (const l of missing) expect(() => ixdFromBlueprint(l.lessonId, 's', 45), l.lessonId).toThrow(`${l.lessonId}: no interaction-design lesson shape for the blueprint activity ${l.activity}`);
  });
  it('throws for a stage that is not built (W6, CA5), an unknown stage and an activity that is not registered; every row is restored', () => {
    const rows = IXD_SHAPES as Record<string, (typeof IXD_SHAPES)[string]>, before = Object.entries(IXD_SHAPES), ixd02 = rows.IXD02;
    expect('IXD06' in rows).toBe(false);
    try {
      rows.IXD06 = { blueprint: blueprint('IXD06').activity, activity: 'dom-explorer', capabilities: ['web-code', 'case-analysis'], visualization: 'none', stages: ['W2', 'W6', 'W18'], modes: ['beginner'] };
      expect(() => ixdFromBlueprint('IXD06', 's', 45)).toThrow('IXD06: the web-code stage W6 is not built yet (the lesson needs W2, W6, W18)');
      rows.IXD06 = { ...rows.IXD06, stages: ['W18', 'CA1', 'CA5'] };
      expect(() => ixdFromBlueprint('IXD06', 's', 45)).toThrow('IXD06: the case-analysis stage CA5 is not built yet (the lesson needs W18, CA1, CA5)');
      rows.IXD06 = { ...rows.IXD06, activity: 'case-study-board', stages: ['W18'] };
      expect(() => ixdFromBlueprint('IXD06', 's', 45)).toThrow('IXD06: the case-study-board activity is not registered yet');
      rows.IXD02 = { ...ixd02, stages: ['W16', 'XY1'] };
      expect(() => ixdFromBlueprint('IXD02', 's', 45)).toThrow('IXD02: unknown engine stage XY1');
    } finally { delete rows.IXD06; rows.IXD02 = ixd02; }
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
  it('a web-code-first IXD01 with case exercises passes validateContent and the publish gate; the curriculum refuses it only for its prepared island', () => {
    const meta = ixdMeta('IXD01'), content = ixd01();
    expect(meta).toMatchObject({ capabilities: ['web-code', 'case-analysis'], activity: 'dom-explorer', visualizationType: 'none', supportedLanguages: [], recommended: ['UX01'] });
    expect(validateContent(meta, content, curriculum.visualizations)).toEqual([]);
    expect(publishProblems(meta, content)).toEqual([]);
    const f01 = curriculum.lessons.find(l => l.lessonId === 'F01')!;
    expect(validateCurriculum({ ...curriculum, lessons: [f01, meta], contents: { F01: curriculum.contents.F01, IXD01: content } }).filter(p => p.startsWith('IXD01')))
      .toEqual(['IXD01: interaction-design is prepared for authoring, not a curriculum island yet: move it to ISLAND_IDS with its first written lesson']);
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

describe('nothing else changes', () => {
  it('no lesson uses IXD, the published case and web-code lessons are the same, and the curriculum is valid', () => {
    expect(curriculum.lessons.filter(l => l.capabilities.includes('web-code') && l.capabilities.includes('case-analysis')).map(l => l.lessonId)).toEqual(['UI01', 'UI02', 'UI03', 'UI10', 'UI11', 'UI14', 'UI15']);
    expect([...new Set(curriculum.lessons.filter(l => l.capabilities.includes('web-code')).map(l => l.islandId))]).toEqual(['ui-design', 'web-foundations', 'frontend', 'responsive-design', 'mobile-apps']);
    expect([...new Set(curriculum.lessons.filter(l => l.capabilities.includes('case-analysis')).map(l => l.islandId))]).toEqual(['systems-analysis', 'information-systems', 'ui-design']);
    expect(validateCurriculum(curriculum)).toEqual([]);
  });
});
