import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { curriculum, lessons } from '@/content/curriculum';
import { CASE_STAGES_BUILT, DSY_SHAPES, dsyFromBlueprint, IXD_SHAPES, ixdFromBlueprint, MODEL_STAGES_BUILT, UI_SHAPES, uiFromBlueprint, WEB_STAGES_BUILT } from '@/content/curriculum/lessons';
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
 *
 * DSY-3 (2026-12-11): + DSY07 (accessibility in the component: panels, forced focus and an HTML fragment), DSY08
 * (documentation, case-analysis first), DSY09 (versions and deprecation, case-analysis alone) and DSY10 (the token
 * pipeline: the source is JSON in the page's markup, edited as an HTML fragment, and the fixed script builds the outputs).
 * DSY11's process-model (MD2) and DSY12 come with DSY-4.
 *
 * DSY-4 (2026-12-11): + DSY11 (governance and contribution: BPMN on model-diagram, MD1 and MD2, beside its case exercises)
 * and DSY12 (the capstone, challenge-stages: a token panel in two themes, a markup fragment, a challenge, a matrix, a
 * decision table and a classification). The island is complete, 12 of 12. No capability, activity or stage is new: the
 * builder takes DSY's stage families, UI's plus model-diagram's.
 */
const blueprint = (id: string) => planning.plannedLessons.find(l => l.lessonId === id)!;
// The whole-curriculum check below reuses each terminal lesson's replay (SRV-5's pattern, CI's 5 s per test).
validateTerminalLessonsFirst();
const DSY = (n: number) => `DSY${String(n).padStart(2, '0')}`;

describe('registration: the design-systems island (DSY-1)', () => {
  it('is a curriculum island right after interaction-design with the DSY prefix and its units; nothing is prepared; its world island is complete (DSY-4)', () => {
    expect(PREPARED_ISLAND_IDS).toEqual([]);
    expect(ISLAND_IDS.indexOf('design-systems')).toBe(ISLAND_IDS.indexOf('interaction-design') + 1);
    expect(ISLAND_PREFIX['design-systems']).toBe('DSY');
    expect(UNITS['design-systems'].map(u => [u.title, u.lessonIds])).toEqual([['設計系統與 token', ['DSY01', 'DSY02', 'DSY03', 'DSY04']], ['元件：結構、API 與無障礙', ['DSY05', 'DSY06', 'DSY07']], ['文件、版本與輸出管線', ['DSY08', 'DSY09', 'DSY10']], ['治理與綜合專題', ['DSY11', 'DSY12']]]);
    expect(curriculum.islands.map(i => i.id)).toEqual([...ISLAND_IDS]);
    expect(getIsland('design-systems')).toMatchObject({ regionId: 'design', order: 4, status: 'complete', mapState: 'planned', lessonCount: 12, entryPoints: [
      { id: 'curriculum', target: '/curriculum#island-design-systems' }, { id: 'first-lesson', target: '/curriculum/what-is-a-design-system' }] });
  });
  it('adds no capability, activity or stage: W18d extends W18 without a stage id', () => {
    expect(WEB_STAGES_BUILT).toEqual(['W1', 'W2', 'W3', 'W4', 'W5', 'W7', 'W8', 'W9', 'W10', 'W11', 'W12', 'W13', 'W14', 'W15', 'W16', 'W17', 'W18']);
    expect(CASE_STAGES_BUILT).toEqual(['CA1', 'CA2', 'CA3', 'CA4', 'CA6', 'CA7', 'CA8', 'CA9', 'CA10', 'CA11']); // MIS-4a (#143) built CA10, MIS-4b (batch 104) CA11
    for (const a of ['design-token-board', 'case-study-board', 'a11y-checker']) expect(LESSON_ACTIVITIES, a).not.toContain(a);
    // pipeline-diagram is the devops-explorer's since OPS09 (D7), for machine-learning pipelines: no lesson of this island uses it.
    expect(lessons.filter(l => l.islandId === 'design-systems' && l.activity === 'pipeline-diagram')).toEqual([]);
  });
  it('is recorded in island-capabilities.json as ready (DSY-4: complete, 12 of 12, as IXD after IXD-4)', () => {
    const data = JSON.parse(readFileSync('docs/curriculum/data/island-capabilities.json', 'utf8')) as { islands: Record<string, { status: string; note?: string }> };
    expect(data.islands['design-systems'].status).toBe('ready');
    expect(data.islands['design-systems'].note).toMatch(/DSY-1/);
    expect(data.islands['design-systems'].note).toMatch(/DSY-4/);
    expect(data.islands['design-systems'].note).toMatch(/DSY11/);
    expect(data.islands['design-systems'].note).toMatch(/MD2/);
  });
});

describe('dsyFromBlueprint (DSY_SHAPES)', () => {
  it('maps DSY01–DSY12, every lesson of the plan, each matching the blueprint activity', () => {
    expect(Object.keys(DSY_SHAPES)).toEqual(Array.from({ length: 12 }, (_, i) => DSY(i + 1)));
    for (const [id, s] of Object.entries(DSY_SHAPES)) expect(s.blueprint, id).toBe(blueprint(id).activity);
    expect(planning.plannedLessons.filter(l => l.islandId === 'design-systems').map(l => l.lessonId)).toEqual(Array.from({ length: 12 }, (_, i) => DSY(i + 1)));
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
    // DSY-4: the one BPMN lesson (process-model, as SA07, with case-analysis as SA06) and the capstone (as IXD14).
    expect(row('DSY11')).toEqual(['process-model', 'process-model', ['model-diagram', 'case-analysis'], [], 'none', 'MD1 MD2 CA1 CA2 CA7 CA8', []]);
    expect(row('DSY12')).toEqual(['challenge-stages', 'challenge-stages', ['web-code', 'case-analysis', 'visualization'], [], 'challenge-stages', 'W1 W5 W15 W16 W17 W18 CA1 CA2', ['intermediate', 'advanced', 'challenge']]);
  });
  it('uses built stages only; panel modes by difficulty (advanced where the lesson edits markup); only the capstone has a challenge, only DSY11 draws a model', () => {
    const built = [...WEB_STAGES_BUILT, ...CASE_STAGES_BUILT, ...MODEL_STAGES_BUILT];
    for (const [id, s] of Object.entries(DSY_SHAPES)) {
      for (const stage of s.stages) expect(built, `${id} ${stage}`).toContain(stage);
      expect(s.optional, id).toBeUndefined();
      for (const m of s.modes) expect(DESIGN_MODES, id).toContain(m);
      expect(s.stages.includes('W18'), id).toBe(s.modes.length > 0);
      expect(s.modes.includes('challenge'), id).toBe(id === 'DSY12');
      expect(s.capabilities.includes('model-diagram'), id).toBe(s.stages.some(x => x.startsWith('MD')));
      expect(s.capabilities.includes('model-diagram'), id).toBe(id === 'DSY11');
      // web-code is declared exactly when the lesson has a page (a W stage).
      expect(s.capabilities.includes('web-code'), id).toBe(s.stages.some(x => x.startsWith('W')));
      if (s.activity === 'dom-explorer' && id !== 'DSY10') {
        const panels = blueprint(id).difficulty === 'Beginner' ? ['beginner'] : ['beginner', 'intermediate'];
        expect(s.modes.filter(m => m !== 'advanced'), id).toEqual(panels);
      }
    }
  });
  it('stops at a model-diagram stage that is not built (DSY-4: the builder knows MD1 and MD2 for this island only)', () => {
    const rows = DSY_SHAPES as Record<string, (typeof DSY_SHAPES)[string]>, dsy11 = rows.DSY11;
    try {
      // MD9 is no planned stage (SA0 plans MD1–MD6, UX0 MD7), so a new engine stage never breaks this test (MD3, the example before, was built in ENG-MD3).
      rows.DSY11 = { ...dsy11, stages: ['MD1', 'MD9'] };
      expect(() => dsyFromBlueprint('DSY11', 's', 45)).toThrow('DSY11: the model-diagram stage MD9 is not built yet (the lesson needs MD1, MD9)');
    } finally { rows.DSY11 = dsy11; }
    expect(dsyFromBlueprint('DSY11', 's', 45).capabilities).toEqual(['model-diagram', 'case-analysis']);
    // UI's and IXD's builders keep their own families: a model-diagram stage in one of their rows is not known to them.
    const ui = UI_SHAPES as Record<string, (typeof UI_SHAPES)[string]>, ui01 = ui.UI01;
    try {
      ui.UI01 = { ...ui01, stages: ['MD1'] };
      expect(() => uiFromBlueprint('UI01', 's', 45)).toThrow();
    } finally { ui.UI01 = ui01; }
  });
  it('builds DSY01–DSY12 from the blueprint: titles, objectives, concepts and prerequisites come from planning-data; no optional part', () => {
    for (const id of Object.keys(DSY_SHAPES)) {
      const b = blueprint(id), o = dsyFromBlueprint(id, 's', 45);
      expect(o, id).toMatchObject({ slug: b.slug, title: b.title, summary: 's', minutes: 45, objectives: b.learningObjectives, concepts: b.concepts, difficulty: b.difficulty,
        prerequisites: b.prerequisites, recommended: b.recommended, apcs: ['none'], activity: DSY_SHAPES[id].activity, capabilities: DSY_SHAPES[id].capabilities,
        visualization: DSY_SHAPES[id].visualization, status: 'complete', version: '1.0.0', blueprintId: id });
    }
    expect(Object.keys(DSY_SHAPES).map(id => { const o = dsyFromBlueprint(id, 's', 45); return [id, o.title, o.difficulty, o.prerequisites, o.recommended]; })).toEqual([
      ['DSY01', '什麼是設計系統', 'Beginner', [], ['UI01']], ['DSY02', 'Design Tokens：色彩、字體、間距', 'Beginner', ['DSY01'], ['UI04', 'UI09']],
      ['DSY03', 'Token 分層：基礎、語意、元件', 'Intermediate', ['DSY02'], []], ['DSY04', '主題與多品牌', 'Intermediate', ['DSY03'], ['UI13']],
      ['DSY05', '元件解剖：結構、變體、狀態', 'Intermediate', ['DSY02'], ['UI12']], ['DSY06', '元件 API 規格：屬性與組合', 'Intermediate', ['DSY05'], []],
      ['DSY07', '把無障礙內建到元件', 'Intermediate', ['DSY05'], ['IXD08']], ['DSY08', '設計系統文件', 'Intermediate', ['DSY05'], []],
      ['DSY09', '版本、變更紀錄與廢棄', 'Advanced', ['DSY08'], []], ['DSY10', '設計到程式：Token 輸出管線', 'Advanced', ['DSY03'], []],
      ['DSY11', '治理與貢獻流程', 'Advanced', ['DSY09'], []], ['DSY12', '設計系統島綜合專題：一個迷你設計系統', 'Advanced', ['DSY04', 'DSY07', 'DSY10'], ['DSY11']]]);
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
  it('publishes DSY01–DSY12 in id order and in its units, as their DSY_SHAPES rows say: the island is complete (DSY-4)', () => {
    const dsy = lessons.filter(l => l.islandId === 'design-systems');
    expect(dsy.map(l => [l.lessonId, l.lessonStatus])).toEqual(Array.from({ length: 12 }, (_, i) => [DSY(i + 1), 'complete']));
    expect(dsy.map(l => l.lessonId)).toEqual(UNITS['design-systems'].flatMap(u => u.lessonIds));
    for (const l of dsy) {
      const s = DSY_SHAPES[l.lessonId];
      const c = curriculum.contents[l.lessonId]!;
      expect([l.activity, l.capabilities, l.visualizationType], l.lessonId).toEqual([s.activity, s.capabilities, s.visualization]);
      expect(!!c.cases, l.lessonId).toBe(s.capabilities.includes('case-analysis'));
      expect(!!c.webCode, l.lessonId).toBe(s.capabilities.includes('web-code'));
      expect(!!c.models, l.lessonId).toBe(s.capabilities.includes('model-diagram'));
      expect(c.visualization?.kind ?? 'none', l.lessonId).toBe(s.visualization);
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
  it('DSY07 sets the Chip on every surface: a beginner panel, an intermediate one whose ring reads a token the dark surface overrides (W18d) with focus forced (W17), and the markup (W18c)', () => {
    const [chip, surface, markup] = curriculum.contents.DSY07!.webCode!.exercises;
    expect([chip, surface, markup].map(e => [e.id, e.design?.mode])).toEqual([['dsy07-x-chip', 'beginner'], ['dsy07-x-surface', 'intermediate'], ['dsy07-x-markup', 'advanced']]);
    // Every chip of the three pages is measured, so a colour that passes on white alone does not pass.
    expect(chip.steps.every(s => 'check' in s && 'every' in s && s.every === true)).toBe(true);
    const controls = surface.design && isPanel(surface.design) ? surface.design.controls : [];
    expect(controls.some(c => c.input === 'token' && 'selector' in c.target && c.target.selector === '[data-surface="dark"]')).toBe(true);
    const firstCheck = surface.steps.findIndex(s => 'check' in s);
    expect(surface.steps.slice(0, firstCheck).map(s => 'do' in s && s.do === 'state' && s.state)).toEqual(['focus-visible', 'focus-visible', 'focus-visible', 'focus-visible']);
    expect([markup.design, Object.keys(markup.starter), Object.keys(markup.fixed ?? {})]).toEqual([{ mode: 'advanced', edit: 'html' }, ['html'], ['css', 'js']]);
    expect(curriculum.contents.DSY07!.cases!.exercises.map(e => e.kind)).toEqual(['classify', 'classify', 'matrix']);
  });
  it('DSY08 is case-analysis first with two fixed pages; DSY09 is case-analysis alone, its version answers looked up in the SemVer table', () => {
    const dsy08 = curriculum.contents.DSY08!, dsy09 = curriculum.contents.DSY09!;
    expect(dsy08.webCode!.examples.map(e => e.id)).toEqual(['dsy08-doc-page', 'dsy08-wall']);
    expect(dsy08.webCode!.exercises).toEqual([]);
    expect(dsy08.cases!.exercises.map(e => e.kind)).toEqual(['classify', 'classify', 'classify', 'order', 'choice']);
    expect(dsy09.webCode).toBeUndefined();
    expect(dsy09.cases!.exercises.map(e => e.kind)).toEqual(['classify', 'choice', 'choice', 'classify', 'order', 'decision-table']);
    expect(dsy09.cases!.exercises.flatMap(e => e.kind === 'choice' && e.query && 'table' in e.query ? [e.query.table] : [])).toEqual(['semver', 'semver']);
  });
  it('DSY10 teaches the one source: the learner edits only the page markup (W18c, the JSON in its <pre>), and the page changes the source before the last checks', () => {
    const x = curriculum.contents.DSY10!.webCode!.exercises;
    expect(x.map(e => e.id)).toEqual(['dsy10-x-source', 'dsy10-x-unit']);
    for (const e of x) {
      expect(e.design, e.id).toEqual({ mode: 'advanced', edit: 'html' });
      expect([Object.keys(e.starter), Object.keys(e.fixed ?? {})], e.id).toEqual([['html'], ['css', 'js']]);
      for (const html of [e.starter.html!, e.solution.html!]) expect(html, e.id).toContain('<pre id="source">');
      // The fixed script is the pipeline, and it catches what it cannot read: the solution's source is valid JSON.
      expect(() => JSON.parse(/<pre id="source">([^<]*)<\/pre>/.exec(e.solution.html!)![1]), e.id).not.toThrow();
      const click = e.steps.findIndex(s => 'do' in s && s.do === 'click');
      expect(click, e.id).toBeGreaterThan(-1);
      const after = e.steps.slice(click + 1);
      // Both platforms are checked after the source changes: the web page's style and the App file's text.
      expect(after.some(s => 'check' in s && s.check === 'style' && s.selector.startsWith('.web')), e.id).toBe(true);
      expect(after.some(s => 'check' in s && s.check === 'text' && s.selector === '#app-out'), e.id).toBe(true);
    }
    expect(curriculum.contents.DSY10!.cases!.exercises.map(e => e.kind)).toEqual(['classify', 'classify', 'order']);
  });
  it('DSY11 draws the contribution process in BPMN: two examples and one exercise checked by requirements, its lanes given and no element of the answer drawn beyond them; its case exercises classify, triage and compute', () => {
    const c = curriculum.contents.DSY11!, [flow] = c.models!.exercises;
    expect(c.webCode).toBeUndefined();
    expect(c.models!.diagrams.map(d => [d.id, d.diagram.notation])).toEqual([['dsy11-d-bug', 'bpmn'], ['dsy11-d-loop', 'bpmn']]);
    expect(c.models!.exercises.map(e => [e.id, e.kind, e.solution.notation])).toEqual([['dsy11-x-flow', 'build', 'bpmn']]);
    // Checked against 14 requirements, not against one drawing: a gateway may be in any lane.
    expect(flow.fromReference).toBeUndefined();
    expect(flow.checks!.map(x => x.id)).toEqual(Array.from({ length: 14 }, (_, i) => `R${i + 1}`));
    expect([flow.starter.groups!.length, flow.starter.nodes.length, flow.solution.nodes.length]).toEqual([4, 4, 15]);
    expect(c.cases!.exercises.map(e => [e.id, e.kind])).toEqual([['dsy11-x-models', 'classify'], ['dsy11-x-triage', 'classify'], ['dsy11-x-rate', 'table'], ['dsy11-x-target', 'classify']]);
    // The adoption rate is computed from the count by queries (CA7), and the same table is drawn (CA8).
    const rate = c.cases!.exercises[2];
    if (rate.kind !== 'table') throw new Error('dsy11-x-rate is not a table exercise');
    expect(rate.blanks.map(b => b.query.query)).toEqual(['ratio', 'ratio', 'ratio', 'rank']);
    const usage = c.cases!.scenarios.find(x => x.id === 'dsy11-usage')!;
    expect([usage.tables!.map(t => t.id), usage.charts!.map(x => [x.table, x.kind])]).toEqual([['usage'], [['usage', 'bar']]]);
  });
  it('DSY12 is the capstone: five stages, its token panel and its challenge checked in both themes through the page\'s own switch', () => {
    const c = curriculum.contents.DSY12!, [tokens, markup, notice] = c.webCode!.exercises;
    expect([tokens, markup, notice].map(e => [e.id, e.design?.mode])).toEqual([['dsy12-x-tokens', 'intermediate'], ['dsy12-x-markup', 'advanced'], ['dsy12-x-notice', 'challenge']]);
    expect(c.webCode!.exercises).toHaveLength(3);
    for (const e of [tokens, notice]) {
      const theme = e.steps.findIndex(s => 'do' in s && s.do === 'click' && s.selector === '#theme');
      const contrast = (steps: typeof e.steps) => steps.some(s => 'check' in s && s.check === 'contrast');
      expect([theme > 0, contrast(e.steps.slice(0, theme)), contrast(e.steps.slice(theme + 1))], e.id).toEqual([true, true, true]);
    }
    // Every control is a token reference; the dark theme's is written in the theme's own rule (W18d).
    const controls = tokens.design && isPanel(tokens.design) ? tokens.design.controls : [];
    expect([controls.length, controls.every(x => x.input === 'token'), controls.some(x => 'selector' in x.target && x.target.selector === '[data-theme="dark"]')]).toEqual([4, true, true]);
    expect([markup.design, Object.keys(markup.starter), Object.keys(markup.fixed ?? {})]).toEqual([{ mode: 'advanced', edit: 'html' }, ['html'], ['css', 'js']]);
    // The challenge: the learner's HTML and CSS beside a fixed script.
    expect([Object.keys(notice.starter), Object.keys(notice.fixed ?? {})]).toEqual([['html', 'css'], ['js']]);
    expect(c.cases!.exercises.map(e => e.kind)).toEqual(['matrix', 'decision-table', 'classify']);
    const viz = c.visualization!;
    if (viz.kind !== 'challenge-stages') throw new Error(`DSY12's visualization is ${viz.kind}`);
    expect(viz.stages.map(s => s.title)).toEqual(['token 架構', '元件規格', '標記契約', '自己做元件', '文件與版本計畫']);
  });
});
