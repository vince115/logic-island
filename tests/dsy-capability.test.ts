import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { curriculum, lessons } from '@/content/curriculum';
import { CASE_STAGES_BUILT, DSY_SHAPES, dsyFromBlueprint, IXD_SHAPES, ixdFromBlueprint, UI_SHAPES, uiFromBlueprint, WEB_STAGES_BUILT } from '@/content/curriculum/lessons';
import { ISLAND_IDS, ISLAND_PREFIX, LESSON_ACTIVITIES, PREPARED_ISLAND_IDS, validateCurriculum } from '@/content/curriculum/schema';
import { UNITS } from '@/content/curriculum/units';
import { getIsland } from '@/content/world';
import planning from '@/content/world/planning-data.json';
import { DESIGN_MODES, isPanel } from '@/lib/webcode/controls';
import { validateTerminalLessonsFirst } from './support/terminal-replays';

/*
 * DSY-0 (2026-12-09, docs/curriculum/DSY0_DESIGN_SYSTEMS_CAPABILITY.md): the design-systems island (設計系統島) teaches
 * reusable foundations (tokens and their tiers, consistency across components and products, themes and brands, specs,
 * docs, versioning, governance) on UI's pairing: web-code pages set with the W18 panel, case exercises beside them, or
 * case-analysis first with fixed pages. W18d (#152) added the token reference control and tokens scoped to a selector;
 * like W18b and W18c it extends W18 and has no stage id of its own.
 *
 * DSY-1 (2026-12-09, batch 80): the island joins ISLAND_IDS right after interaction-design (the design region's order is
 * UI, UX, IXD, DSY; UX is not open) with DSY01–DSY03, and registers and publishes in one step (no prepared step, as OPS).
 * DSY_SHAPES has rows for DSY01–DSY10 only: DSY11 (process-model, MD2) waits for the MD2 integration and DSY12 publishes
 * after DSY11, since an island's lessons are its first n.
 *
 * DSY-2 (2026-12-09): + DSY04 (themes and brands: semantic tokens overridden per theme and brand, switched by the page's
 * own buttons), DSY05 (component anatomy: variants and forced states; its count of variants × sizes × states is a derived
 * column, CA7, not the CA3 the audit row named, which is finance) and DSY06 (component API specs, case-analysis first).
 * DSY04 closes the token unit; DSY05 and DSY06 open the component unit.
 */
const blueprint = (id: string) => planning.plannedLessons.find(l => l.lessonId === id)!;
// The whole-curriculum check below reuses each terminal lesson's replay (SRV-5's pattern, CI's 5 s per test).
validateTerminalLessonsFirst();
const DSY = (n: number) => `DSY${String(n).padStart(2, '0')}`;

describe('registration: the design-systems island (DSY-1)', () => {
  it('is a curriculum island right after interaction-design with the DSY prefix and its first unit; nothing is prepared; its world island is open', () => {
    expect(PREPARED_ISLAND_IDS).toEqual([]);
    expect(ISLAND_IDS.indexOf('design-systems')).toBe(ISLAND_IDS.indexOf('interaction-design') + 1);
    expect(ISLAND_PREFIX['design-systems']).toBe('DSY');
    expect(UNITS['design-systems'].map(u => [u.title, u.lessonIds])).toEqual([['設計系統與 token', ['DSY01', 'DSY02', 'DSY03', 'DSY04']], ['元件：結構、狀態與 API', ['DSY05', 'DSY06']]]);
    expect(curriculum.islands.map(i => i.id)).toEqual([...ISLAND_IDS]);
    expect(getIsland('design-systems')).toMatchObject({ regionId: 'design', order: 4, status: 'available', mapState: 'planned', lessonCount: 12, entryPoints: [
      { id: 'curriculum', target: '/curriculum#island-design-systems' }, { id: 'first-lesson', target: '/curriculum/what-is-a-design-system' }] });
  });
  it('adds no capability, activity or stage: W18d extends W18 without a stage id', () => {
    expect(WEB_STAGES_BUILT).toEqual(['W1', 'W2', 'W3', 'W4', 'W5', 'W7', 'W8', 'W9', 'W10', 'W11', 'W12', 'W13', 'W14', 'W15', 'W16', 'W17', 'W18']);
    expect(CASE_STAGES_BUILT).toEqual(['CA1', 'CA2', 'CA3', 'CA4', 'CA7', 'CA8', 'CA9', 'CA10']); // MIS-4a (#143) built CA10
    for (const a of ['design-token-board', 'case-study-board', 'a11y-checker', 'pipeline-diagram']) expect(LESSON_ACTIVITIES, a).not.toContain(a);
  });
  it('is recorded in island-capabilities.json as prepared, not ready: DSY01–DSY10 have rows, DSY11 waits for MD2 and DSY12 for DSY11', () => {
    const data = JSON.parse(readFileSync('docs/curriculum/data/island-capabilities.json', 'utf8')) as { islands: Record<string, { status: string; note?: string }> };
    expect(data.islands['design-systems'].status).toBe('prepared');
    expect(data.islands['design-systems'].note).toMatch(/DSY-1/);
    expect(data.islands['design-systems'].note).toMatch(/DSY11/);
    expect(data.islands['design-systems'].note).toMatch(/MD2/);
  });
});

describe('dsyFromBlueprint (DSY_SHAPES)', () => {
  it('maps DSY01–DSY10, each matching the blueprint activity; DSY11 and DSY12 have no row', () => {
    expect(Object.keys(DSY_SHAPES)).toEqual(Array.from({ length: 10 }, (_, i) => DSY(i + 1)));
    for (const [id, s] of Object.entries(DSY_SHAPES)) expect(s.blueprint, id).toBe(blueprint(id).activity);
    expect(planning.plannedLessons.filter(l => l.islandId === 'design-systems').map(l => l.lessonId)).toEqual(Array.from({ length: 12 }, (_, i) => DSY(i + 1)));
    expect(() => dsyFromBlueprint('DSY11', 's', 45)).toThrow('DSY11: no design-systems lesson shape for the blueprint activity');
    expect(() => dsyFromBlueprint('DSY12', 's', 45)).toThrow('DSY12: no design-systems lesson shape for the blueprint activity');
  });
  it('maps every row as planned (asserted one by one)', () => {
    const row = (id: string) => { const s = DSY_SHAPES[id]; return [s.blueprint, s.activity, s.capabilities, s.optional ?? [], s.visualization, s.stages.join(' '), s.modes]; };
    const page = ['web-code', 'case-analysis'], caseFirst = ['case-analysis', 'web-code'], panels = ['beginner', 'intermediate'];
    expect(row('DSY01')).toEqual(['case-study-board', 'case-analysis', caseFirst, [], 'none', 'CA1 CA2 W15 W16', []]);
    expect(row('DSY02')).toEqual(['design-token-board', 'dom-explorer', page, [], 'none', 'W15 W16 W18 CA1', ['beginner']]);
    expect(row('DSY03')).toEqual(['design-token-board', 'dom-explorer', page, [], 'none', 'W1 W15 W16 W18 CA1', panels]);
    expect(row('DSY04')).toEqual(['design-token-board', 'dom-explorer', page, [], 'none', 'W1 W15 W16 W18 CA1', panels]);
    expect(row('DSY05')).toEqual(['case-study-board', 'dom-explorer', page, [], 'none', 'W15 W16 W17 W18 CA1 CA7', panels]);
    expect(row('DSY06')).toEqual(['case-study-board', 'case-analysis', caseFirst, [], 'none', 'CA1 CA2 W5 W15', []]);
    expect(row('DSY07')).toEqual(['a11y-checker', 'dom-explorer', page, [], 'none', 'W1 W5 W15 W17 W18 CA1', [...panels, 'advanced']]);
    expect(row('DSY08')).toEqual(['case-study-board', 'case-analysis', caseFirst, [], 'none', 'CA1 W5', []]);
    expect(row('DSY09')).toEqual(['case-study-board', 'case-analysis', ['case-analysis'], [], 'none', 'CA1 CA2', []]);
    expect(row('DSY10')).toEqual(['pipeline-diagram', 'dom-explorer', page, [], 'none', 'W1 W18 CA1', ['advanced']]);
  });
  it('uses built stages only; panel modes by difficulty (advanced where the lesson edits markup); no challenge', () => {
    const built = [...WEB_STAGES_BUILT, ...CASE_STAGES_BUILT];
    for (const [id, s] of Object.entries(DSY_SHAPES)) {
      for (const stage of s.stages) expect(built, `${id} ${stage}`).toContain(stage);
      expect(s.optional, id).toBeUndefined();
      for (const m of s.modes) expect(DESIGN_MODES, id).toContain(m);
      expect(s.stages.includes('W18'), id).toBe(s.modes.length > 0);
      expect(s.modes, id).not.toContain('challenge');
      // web-code is declared exactly when the lesson has a page (a W stage).
      expect(s.capabilities.includes('web-code'), id).toBe(s.stages.some(x => x.startsWith('W')));
      if (s.activity === 'dom-explorer' && id !== 'DSY10') {
        const panels = blueprint(id).difficulty === 'Beginner' ? ['beginner'] : ['beginner', 'intermediate'];
        expect(s.modes.filter(m => m !== 'advanced'), id).toEqual(panels);
      }
    }
  });
  it('builds DSY01–DSY10 from the blueprint: titles, objectives, concepts and prerequisites come from planning-data; no optional part', () => {
    for (const id of Object.keys(DSY_SHAPES)) {
      const b = blueprint(id), o = dsyFromBlueprint(id, 's', 45);
      expect(o, id).toMatchObject({ slug: b.slug, title: b.title, summary: 's', minutes: 45, objectives: b.learningObjectives, concepts: b.concepts, difficulty: b.difficulty,
        prerequisites: b.prerequisites, recommended: b.recommended, apcs: ['none'], activity: DSY_SHAPES[id].activity, capabilities: DSY_SHAPES[id].capabilities,
        visualization: 'none', status: 'complete', version: '1.0.0', blueprintId: id });
    }
    expect(['DSY01', 'DSY02', 'DSY03', 'DSY04', 'DSY05', 'DSY06'].map(id => { const o = dsyFromBlueprint(id, 's', 45); return [id, o.title, o.difficulty, o.prerequisites, o.recommended]; })).toEqual([
      ['DSY01', '什麼是設計系統', 'Beginner', [], ['UI01']], ['DSY02', 'Design Tokens：色彩、字體、間距', 'Beginner', ['DSY01'], ['UI04', 'UI09']],
      ['DSY03', 'Token 分層：基礎、語意、元件', 'Intermediate', ['DSY02'], []], ['DSY04', '主題與多品牌', 'Intermediate', ['DSY03'], ['UI13']],
      ['DSY05', '元件解剖：結構、變體、狀態', 'Intermediate', ['DSY02'], ['UI12']], ['DSY06', '元件 API 規格：屬性與組合', 'Intermediate', ['DSY05'], []]]);
  });
  it('refuses lessons of other islands; other builders refuse DSY lessons; UI, IXD and DSY keep their own rows', () => {
    expect(() => dsyFromBlueprint('UI01', 's', 45)).toThrow('UI01 is not a design systems lesson of the blueprint');
    expect(() => dsyFromBlueprint('IXD01', 's', 45)).toThrow('IXD01 is not a design systems lesson of the blueprint');
    expect(() => uiFromBlueprint('DSY01', 's', 45)).toThrow('DSY01 is not a UI design lesson of the blueprint');
    expect(() => ixdFromBlueprint('DSY01', 's', 45)).toThrow('DSY01 is not an interaction design lesson of the blueprint');
    expect(Object.keys(UI_SHAPES).some(id => id.startsWith('DSY'))).toBe(false);
    expect(Object.keys(IXD_SHAPES).some(id => id.startsWith('DSY'))).toBe(false);
  });
});

describe('the design-systems island: published from DSY-1', () => {
  it('publishes DSY01–DSY06 in id order and in its units, as their DSY_SHAPES rows say; DSY07–DSY12 stay planned', () => {
    const dsy = lessons.filter(l => l.islandId === 'design-systems');
    expect(dsy.map(l => [l.lessonId, l.lessonStatus])).toEqual(Array.from({ length: 6 }, (_, i) => [DSY(i + 1), 'complete']));
    expect(dsy.map(l => l.lessonId)).toEqual(UNITS['design-systems'].flatMap(u => u.lessonIds));
    for (const l of dsy) {
      const s = DSY_SHAPES[l.lessonId];
      const c = curriculum.contents[l.lessonId]!;
      expect([l.activity, l.capabilities, l.visualizationType], l.lessonId).toEqual([s.activity, s.capabilities, s.visualization]);
      expect(!!c.cases, l.lessonId).toBe(s.capabilities.includes('case-analysis'));
      expect(!!c.webCode, l.lessonId).toBe(s.capabilities.includes('web-code'));
      // The declared modes are the row's, and each declared mode is used by a page exercise.
      expect([...(c.webCode?.modes ?? [])], l.lessonId).toEqual([...s.modes]);
      const used = new Set((c.webCode?.exercises ?? []).flatMap(x => x.design ? [x.design.mode] : []));
      for (const m of s.modes) expect(used.has(m), `${l.lessonId} uses ${m}`).toBe(true);
      expect(c.cases!.exercises.length, l.lessonId).toBeGreaterThanOrEqual(1);
    }
    expect(validateCurriculum(curriculum)).toEqual([]);
  });
  it('DSY03 teaches the alias with the token control (W18d), checked after the page changes a base token', () => {
    const x = curriculum.contents.DSY03!.webCode!.exercises;
    const tokenControls = x.flatMap(e => e.design && isPanel(e.design) ? e.design.controls.filter(c => c.input === 'token') : []);
    expect(tokenControls.length).toBeGreaterThanOrEqual(1);
    // Some exercise clicks a page button before a style check, so a hard-coded colour cannot pass.
    expect(x.some(e => e.steps.some((s, i) => 'do' in s && s.do === 'click' && e.steps.slice(i + 1).some(t => 'check' in t && t.check === 'style')))).toBe(true);
  });
  it('DSY04 overrides semantic tokens per theme and brand: token controls only, and each theme or brand is switched by a page button before its checks', () => {
    for (const e of curriculum.contents.DSY04!.webCode!.exercises) {
      const d = e.design && isPanel(e.design) ? e.design : undefined;
      expect(d?.controls.map(c => c.input).every(i => i === 'token'), e.id).toBe(true);
      const click = e.steps.findIndex(s => 'do' in s && s.do === 'click');
      expect(click, e.id).toBeGreaterThan(-1);
      // A check after the switch: the components follow the overridden tokens, and the theme's text keeps its contrast.
      expect(e.steps.slice(click + 1).some(s => 'check' in s && (s.check === 'style' || s.check === 'contrast')), e.id).toBe(true);
    }
  });
  it('DSY05 forces each state (W17) before telling the states apart or alike; DSY06 is case-analysis first with no page exercise', () => {
    for (const e of curriculum.contents.DSY05!.webCode!.exercises) {
      const firstCheck = e.steps.findIndex(s => 'check' in s);
      expect(e.steps.slice(0, firstCheck).filter(s => 'do' in s && s.do === 'state').length, e.id).toBeGreaterThanOrEqual(1);
      expect(e.steps.some(s => 'check' in s && (s.check === 'distinct' || s.check === 'same')), e.id).toBe(true);
    }
    expect(curriculum.contents.DSY06!.webCode!.exercises).toEqual([]);
    expect(curriculum.contents.DSY06!.cases!.exercises.map(e => e.kind)).toEqual(['classify', 'matrix', 'choice', 'decision-table']);
  });
});
