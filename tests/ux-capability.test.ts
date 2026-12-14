import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { curriculum, lessons } from '@/content/curriculum';
import { CASE_STAGES_BUILT, dsyFromBlueprint, MODEL_STAGES_BUILT, UX_SHAPES, uxFromBlueprint, WEB_STAGES_BUILT } from '@/content/curriculum/lessons';
import { ISLAND_IDS, ISLAND_PREFIX, PREPARED_ISLAND_IDS, validateCurriculum } from '@/content/curriculum/schema';
import { UNITS } from '@/content/curriculum/units';
import { getIsland } from '@/content/world';
import planning from '@/content/world/planning-data.json';
import { checkCaseAnswer } from '@/lib/case/check';
import { resolveScenario } from '@/lib/case/derive';
import { checkModel } from '@/lib/model/check';
import { pageAbove } from '@/lib/model/sitemap-edit';
import type { ModelDiagram } from '@/lib/model/types';
import { validateTerminalLessonsFirst } from './support/terminal-replays';

/*
 * UX-1 (2026-12-11, batch 92, docs/curriculum/UX0_UX_RESEARCH_CAPABILITY.md and UX_RESEARCH_ISLAND.md): the ux-research
 * island (UX 研究島) joins ISLAND_IDS between ui-design and interaction-design with UX01–UX04, on case-analysis alone;
 * UX02 adds model-diagram's BPMN (MD2) beside its cases, as MIS04 does. No capability, activity or engine stage is added.
 * UX-2 (2026-12-11, batch 97): + UX05–UX09, case-analysis alone (UX05 and UX09 with CA7 and CA8: tables and charts).
 * UX-3 (2026-12-14, batch 113): + UX10–UX12. UX10 draws site maps (MD7), UX12 user flows in UX02's BPMN subset (MD2).
 * UX-4 (2026-12-14): + UX13 (fixed grey pages and one beginner panel beside its cases, as IXD08), UX14 (cases alone) and
 * UX15 (the capstone, challenge-stages with cases and diagrams, as SA20). The island is complete.
 */
// The whole-curriculum check below reuses each terminal lesson's replay (SRV-5's pattern, CI's 5 s per test).
validateTerminalLessonsFirst();
const blueprint = (id: string) => planning.plannedLessons.find(l => l.lessonId === id)!;
/** The name of the page above the page called `name` on a site map. */
const nameAbove = (map: ModelDiagram, name: string) => {
  const id = pageAbove(map, map.nodes.find(n => n.name === name)!.id);
  return id && map.nodes.find(n => n.id === id)!.name;
};
const IDS = ['UX01', 'UX02', 'UX03', 'UX04', 'UX05', 'UX06', 'UX07', 'UX08', 'UX09', 'UX10', 'UX11', 'UX12', 'UX13', 'UX14', 'UX15'] as const;

describe('registration: the ux-research island (UX-1)', () => {
  it('is a curriculum island between ui-design and interaction-design with the UX prefix and its units; nothing is prepared; its world island is complete', () => {
    expect(PREPARED_ISLAND_IDS).toEqual([]);
    expect(ISLAND_IDS.slice(ISLAND_IDS.indexOf('ui-design'), ISLAND_IDS.indexOf('web-foundations'))).toEqual(['ui-design', 'ux-research', 'interaction-design', 'design-systems']);
    expect(ISLAND_PREFIX['ux-research']).toBe('UX');
    expect(UNITS['ux-research'].map(u => [u.title, u.lessonIds])).toEqual([['體驗、流程與研究計畫', ['UX01', 'UX02', 'UX03']], ['質性與量化研究', ['UX04', 'UX05', 'UX06']],
      ['研究整理與呈現', ['UX07', 'UX08', 'UX09']], ['資訊架構與流程', ['UX10', 'UX11', 'UX12']], ['線框與可用性測試', ['UX13', 'UX14']], ['綜合專題', ['UX15']]]);
    expect(curriculum.islands.map(i => i.id)).toEqual([...ISLAND_IDS]);
    expect(getIsland('ux-research')).toMatchObject({ regionId: 'design', order: 2, status: 'complete', mapState: 'planned', lessonCount: 15, entryPoints: [
      { id: 'curriculum', target: '/curriculum#island-ux-research' }, { id: 'first-lesson', target: '/curriculum/ux-and-usability' }] });
  });
  it('is recorded in island-capabilities.json as ready: MD7, the one stage it waited for, is built and UX10 uses it', () => {
    const data = JSON.parse(readFileSync('docs/curriculum/data/island-capabilities.json', 'utf8')) as { islands: Record<string, { status: string; note?: string }> };
    expect(data.islands['ux-research'].status).toBe('ready');
    for (const word of [/UX-1/, /UX-2/, /UX-3/, /UX10–UX12/, /MD7/, /UX-4/, /UX13–UX15/, /15\/15/]) expect(data.islands['ux-research'].note).toMatch(word);
  });
});

describe('uxFromBlueprint (UX_SHAPES)', () => {
  it('maps UX01–UX15, every lesson of the blueprint, each matching its activity, on built stages; only UX13 has a panel, only UX15 is challenge-stages', () => {
    expect(Object.keys(UX_SHAPES)).toEqual([...IDS]);
    expect(Object.entries(UX_SHAPES).map(([id, s]) => [id, s.blueprint, s.capabilities, s.stages.join(' ')])).toEqual([
      ['UX01', 'case-study-board', ['case-analysis'], 'CA1 CA2'], ['UX02', 'process-model', ['case-analysis', 'model-diagram'], 'CA1 CA2 MD1 MD2'],
      ['UX03', 'requirements-board', ['case-analysis'], 'CA1 CA2'], ['UX04', 'case-study-board', ['case-analysis'], 'CA1 CA2'],
      ['UX05', 'data-explorer', ['case-analysis'], 'CA1 CA2 CA7 CA8'], ['UX06', 'case-study-board', ['case-analysis'], 'CA1 CA2'],
      ['UX07', 'case-study-board', ['case-analysis'], 'CA1 CA2'], ['UX08', 'requirements-board', ['case-analysis'], 'CA1 CA2'],
      ['UX09', 'process-model', ['case-analysis'], 'CA1 CA2 CA7 CA8'], ['UX10', 'process-model', ['case-analysis', 'model-diagram'], 'CA1 CA2 MD1 MD7'],
      ['UX11', 'data-explorer', ['case-analysis'], 'CA1 CA2 CA7 CA8'], ['UX12', 'process-model', ['case-analysis', 'model-diagram'], 'CA1 CA2 MD1 MD2'],
      ['UX13', 'case-study-board', ['case-analysis', 'web-code'], 'CA1 W1 W16 W18'], ['UX14', 'case-study-board', ['case-analysis'], 'CA1 CA2 CA7'],
      ['UX15', 'challenge-stages', ['case-analysis', 'model-diagram', 'visualization'], 'CA1 CA7 MD1 MD2 MD7']]);
    for (const [id, s] of Object.entries(UX_SHAPES)) {
      expect(s.blueprint, id).toBe(blueprint(id).activity);
      expect([s.activity, s.visualization, s.modes], id).toEqual(id === 'UX15' ? ['challenge-stages', 'challenge-stages', []]
        : ['case-analysis', 'none', id === 'UX13' ? ['beginner'] : []]);
      for (const stage of s.stages) expect([...CASE_STAGES_BUILT, ...MODEL_STAGES_BUILT, ...WEB_STAGES_BUILT], `${id} ${stage}`).toContain(stage);
    }
  });
  it('builds each lesson from the blueprint: titles, objectives, concepts and prerequisites come from planning-data', () => {
    for (const id of IDS) {
      const b = blueprint(id);
      expect(uxFromBlueprint(id, 's', 45), id).toMatchObject({ slug: b.slug, title: b.title, summary: 's', minutes: 45, objectives: b.learningObjectives, concepts: b.concepts,
        difficulty: b.difficulty, prerequisites: b.prerequisites, recommended: b.recommended, apcs: ['none'], activity: id === 'UX15' ? 'challenge-stages' : 'case-analysis', status: 'complete', version: '1.0.0', blueprintId: id });
    }
  });
  it('refuses lessons of other islands, a lesson with no row yet and a stage that is not built', () => {
    expect(() => uxFromBlueprint('UI01', 's', 45)).toThrow('UI01 is not a UX research lesson of the blueprint');
    expect(() => dsyFromBlueprint('UX01', 's', 45)).toThrow('UX01 is not a design systems lesson of the blueprint');
    const rows = UX_SHAPES as Record<string, (typeof UX_SHAPES)[string]>, ux02 = rows.UX02, ux15 = rows.UX15;
    // UX-4: every lesson has its row, so one is taken away for the moment.
    try { delete rows.UX15; expect(() => uxFromBlueprint('UX15', 's', 45)).toThrow('UX15: no ux-research lesson shape'); } finally { rows.UX15 = ux15; }
    try {
      // MD9 is no planned stage, so a new engine stage never breaks this test.
      rows.UX02 = { ...ux02, stages: ['MD2', 'MD9'] };
      expect(() => uxFromBlueprint('UX02', 's', 45)).toThrow('UX02: the model-diagram stage MD9 is not built yet (the lesson needs MD2, MD9)');
    } finally { rows.UX02 = ux02; }
  });
});

describe('the ux-research island: published from UX-1', () => {
  it('publishes UX01–UX15, the whole island, in id order and in its units, as their UX_SHAPES rows say; the curriculum is valid', () => {
    const ux = lessons.filter(l => l.islandId === 'ux-research');
    expect(ux.map(l => [l.lessonId, l.lessonStatus])).toEqual(IDS.map(id => [id, 'complete']));
    expect(ux.map(l => l.lessonId)).toEqual(UNITS['ux-research'].flatMap(u => u.lessonIds));
    for (const l of ux) {
      const s = UX_SHAPES[l.lessonId], c = curriculum.contents[l.lessonId]!;
      expect([l.activity, l.capabilities, l.visualizationType, l.supportedLanguages], l.lessonId).toEqual([s.activity, s.capabilities, s.visualization, []]);
      expect([!!c.cases, !!c.models, !!c.webCode], l.lessonId).toEqual([true, s.capabilities.includes('model-diagram'), l.lessonId === 'UX13']);
      expect(c.quiz.length, l.lessonId).toBe(l.lessonId === 'UX15' ? 10 : 9);
    }
    expect(IDS.map(id => curriculum.contents[id]!.cases!.exercises.map(e => e.kind))).toEqual([
      ['classify', 'decision-table', 'classify', 'classify', 'matrix'], ['classify', 'order', 'table', 'decision-table'],
      ['classify', 'decision-table', 'choice', 'order', 'classify'], ['classify', 'order', 'decision-table', 'classify', 'classify'],
      ['classify', 'decision-table', 'table', 'table', 'classify'], ['order', 'decision-table', 'classify', 'classify', 'classify'],
      ['classify', 'classify', 'table', 'decision-table', 'classify'], ['classify', 'classify', 'decision-table', 'matrix', 'classify'],
      ['classify', 'classify', 'table', 'classify', 'decision-table'], ['classify', 'classify', 'decision-table'],
      ['classify', 'decision-table', 'table', 'table', 'classify'], ['classify', 'decision-table', 'classify'],
      ['order', 'classify', 'matrix', 'classify'], ['classify', 'classify', 'decision-table', 'table', 'order'],
      ['classify', 'classify', 'table', 'classify', 'matrix']]);
    expect(validateCurriculum(curriculum)).toEqual([]);
  });
  it('UX01\'s matrix names its columns by what they assume, and a check never names the cell an answer belongs in', () => {
    const { cases } = curriculum.contents.UX01!, x = cases!.exercises[4];
    if (x.kind !== 'matrix') throw new Error('UX01 ends with a matrix');
    for (const c of x.columns) expect(c.label, c.id).toMatch(new RegExp(`^${c.id} .{4,}`));
    const s = resolveScenario(cases!.scenarios.find(y => y.id === x.scenario)!);
    const tries = [{}, ...x.mistakes!.map(m => m.answer as Record<string, string>)];
    for (const answer of tries) {
      const { ok, failures } = checkCaseAnswer(x, s, answer);
      expect(ok).toBe(false);
      for (const f of failures) expect(f.rule, f.message).toBe('matrix.count');
      for (const f of failures.filter(f => x.rows.some(r => r.id === f.key))) for (const c of x.columns) expect(f.message, f.key).not.toContain(c.label);
    }
    expect(checkCaseAnswer(x, s, x.reference)).toEqual({ ok: true, failures: [] });
  });
  it('UX02 draws the design process in BPMN: the two lanes are given, the answer is not, and every lane the statement names is checked', () => {
    const [x] = curriculum.contents.UX02!.models!.exercises;
    expect([x.kind, x.solution.notation, x.checks.length]).toEqual(['build', 'bpmn', 11]);
    const text = JSON.stringify(x.starter);
    for (const lane of ['研究員', '設計師']) expect(text).toContain(lane);
    for (const task of ['訪談與觀察使用者', '定義要解決的問題', '製作或修改原型', '進行可用性測試', '交付設計規格']) expect(text, task).not.toContain(task);
    // UX-1's review added R11: the statement puts this task in the researcher's lane, and nothing checked it.
    expect(x.checks.filter(c => c.check === 'node' && c.kind === 'task').map(c => c.check === 'node' ? [c.name, c.in] : [])).toEqual([
      ['訪談與觀察使用者', '研究員'], ['製作或修改原型', '設計師'], ['進行可用性測試', '研究員'], ['交付設計規格', '設計師'], ['定義要解決的問題', '研究員']]);
    const d = x.solution, designer = d.groups!.find(g => g.name === '設計師')!.id;
    const moved = { ...d, nodes: d.nodes.map(n => n.name === '定義要解決的問題' ? { ...n, in: designer } : n) };
    expect(checkModel(x, d).ok).toBe(true);
    expect(checkModel(x, moved).failures.map(f => f.rule)).toEqual(['R11']);
  });
  it('UX03 teaches data protection as principles: not legal advice, with its scope, its source and the date it was read (UX0 §6 R2)', () => {
    const notes = curriculum.contents.UX03!.sections.flatMap(s => s.blocks).flatMap(b => b.type === 'callout' && b.title === '本節的範圍' ? [b.text] : []);
    expect(notes).toHaveLength(1);
    for (const word of ['不是法律意見', '以臺灣為背景的教學示例', '全國法規資料庫', '內容檢視日期：2026-12-11']) expect(notes[0], word).toContain(word);
  });
  it('UX-2 teaches descriptive statistics only, and says what the data cannot (UX0 §6 R3)', () => {
    for (const id of ['UX05', 'UX07', 'UX09'] as const) expect(JSON.stringify(curriculum.contents[id]), id).not.toMatch(/信賴區間|顯著水準|顯著性|p 值|假設檢定/);
    const text = (id: (typeof IDS)[number]) => JSON.stringify(curriculum.contents[id]!.sections);
    for (const word of ['抽樣誤差', '回收率', '不等於因果']) expect(text('UX05'), word).toContain(word);
    expect(text('UX07')).toContain('不是用來推算比例');
    expect(text('UX09')).toContain('它不是用儀器測出來的情緒');
  });
  it('UX-2 marks its made-up data, and its lessons do not state the numbers their exercises compute', () => {
    for (const id of ['UX05', 'UX06', 'UX07', 'UX08', 'UX09'] as const) expect(JSON.stringify(curriculum.contents[id]), id).toContain('示意');
    const told = (id: (typeof IDS)[number]) => JSON.stringify([curriculum.contents[id]!.motivation, curriculum.contents[id]!.sections, curriculum.contents[id]!.cases!.exercises.map(e => [e.statement, e.hints])]);
    for (const value of ['37.5', '26.7', '13.3', '76.0']) expect(told('UX05'), value).not.toContain(value);
    for (const value of ['2.9 分', '3.0 分']) expect(told('UX09'), value).not.toContain(value);
  });
  it('UX09\'s journey map is a table and a line chart, not a drawing (UX0 §4 D2); the average at 報名 hides two opposite experiences', () => {
    const { cases, models } = curriculum.contents.UX09!;
    expect(models).toBeUndefined();
    const s = resolveScenario(cases!.scenarios.find(x => x.id === 'ux09-scores')!);
    expect(s.charts!.map(c => [c.kind, c.series])).toEqual([['line', ['正取平均', '候補平均']]]);
    const e = cases!.exercises.find(x => x.id === 'ux09-x-curve')!;
    expect(checkCaseAnswer(e, s, { avg: '2.9', low1: '等待', low2: '繳費', gap: '報名' })).toEqual({ ok: true, failures: [] });
    // The waitlisted parents' lowest stage is not the lowest of all ten.
    expect(checkCaseAnswer(e, s, { avg: '2.9', low1: '報名', low2: '等待', gap: '報名' }).ok).toBe(false);
  });
  it('UX-3 marks its made-up data, computes ratios only, and does not state the numbers its exercises compute', () => {
    for (const id of ['UX10', 'UX11', 'UX12'] as const) expect(JSON.stringify(curriculum.contents[id]), id).toContain('示意');
    expect(JSON.stringify(curriculum.contents.UX11)).not.toMatch(/信賴區間|顯著水準|顯著性|p 值|假設檢定|群集分析/);
    const told = JSON.stringify([curriculum.contents.UX11!.motivation, curriculum.contents.UX11!.sections, curriculum.contents.UX11!.cases!.exercises.map(e => [e.statement, e.hints])]);
    for (const value of ['45.8', '83.3', '46%', '52%', '48 個百分點']) expect(told, value).not.toContain(value);
  });
  it('UX10 draws its maps three levels deep at most, and 最新消息 may go under either of two pages; a unit\'s name is no label', () => {
    const { models } = curriculum.contents.UX10!, [build, mend] = models!.exercises;
    for (const x of [build, mend]) expect([x.kind, x.solution.notation, x.rules, x.alternatives!.length], x.id).toEqual(['build', 'sitemap', ['ia.depth'], 1]);
    expect(models!.diagrams.map(d => [d.diagram.notation, d.shows ?? []])).toEqual([['sitemap', []], ['sitemap', ['ia.parent', 'ia.depth']]]);
    // A map is at most twelve pages, so it can be drawn with menus in a few minutes (UX0 §8.2).
    for (const x of [build, mend]) for (const d of [x.solution, ...x.alternatives!]) {
      expect(d.nodes.length, x.id).toBeLessThanOrEqual(12);
      expect(checkModel(x, d).failures, x.id).toEqual([]);
    }
    // The other right place is a different map, not the same one drawn again.
    expect(nameAbove(build.solution, '最新消息')).toBe('首頁');
    expect(nameAbove(build.alternatives![0], '最新消息')).toBe('開放時間與交通');
    // Nothing on the page says where a page goes before the exercise: no section or example names the map's two entries.
    const told = JSON.stringify([curriculum.contents.UX10!.motivation, curriculum.contents.UX10!.sections, models!.diagrams, build.statement, build.hints]);
    for (const entry of ['租場地', '團體課程']) expect(told, entry).not.toContain(entry);
  });
  it('UX11 tests the map UX10 draws: every right place is a page there, and a wrong first click is one of its top categories', () => {
    const map = curriculum.contents.UX10!.models!.exercises[0].solution, scenario = (id: string) => curriculum.contents.UX11!.cases!.scenarios.find(s => s.id === id)!;
    const top = map.nodes.map(n => n.name).filter(n => nameAbove(map, n) === '首頁');
    expect(top).toHaveLength(6);
    const tasks = scenario('ux11-results').tables!.find(t => t.id === 'tasks')!.rows, first = scenario('ux11-findings').tables![0].rows, counts = scenario('ux11-results').tables!.find(t => t.id === 'counts')!.rows;
    expect(tasks).toHaveLength(6);
    for (const [i, [code, , place]] of tasks.entries()) {
      const path = place.split(' › ');
      expect(top, code).toContain(path[0]);
      if (path[1]) expect(nameAbove(map, path[1]), code).toBe(path[0]);
      const [, right, rightClicks, wrong, wrongClicks] = first[i], [, asked, success, direct] = counts[i].map(Number);
      expect([first[i][0], counts[i][0], right], code).toEqual([code, code, path[0]]);
      expect(top, code).toContain(wrong);
      expect(wrong, code).not.toBe(right);
      // A direct success starts in the right category; nobody is counted twice.
      expect(direct, code).toBeLessThanOrEqual(Math.min(success, Number(rightClicks)));
      expect(Number(rightClicks) + Number(wrongClicks), code).toBeLessThanOrEqual(asked);
      expect(success, code).toBeLessThanOrEqual(asked);
      // The last exercise's cards repeat the counts of the table before it.
      expect(scenario('ux11-findings').cards![i].text, code).toContain(`成功 ${success} 人，直接成功 ${direct} 人`);
    }
  });
  it('UX12 sends a wrong code and an expired one back to different steps, and mends the dead end without sending anyone home', () => {
    const { models } = curriculum.contents.UX12!, [code, known] = models!.exercises;
    for (const x of [code, known]) expect([x.kind, x.solution.notation, x.solution.groups ?? []], x.id).toEqual(['build', 'bpmn', []]);
    expect(models!.diagrams.map(d => [d.diagram.notation, d.shows ?? []])).toEqual([['bpmn', []], ['bpmn', []], ['bpmn', []], ['bpmn', ['flow.dead-end']]]);
    const to = (label: string) => { const e = code.solution.edges.find(x => x.label === label)!; return code.solution.nodes.find(n => n.id === e.to)!.name; };
    expect([to('錯誤'), to('過期'), to('正確')]).toEqual(['準備輸入', '準備寄驗證碼', '建立會員帳號']);
    for (const x of [code, known]) expect(x.solution.nodes.map(n => n.name), x.id).toContain('回到原本的預約頁');
    for (const d of [known.solution, ...known.alternatives!]) expect(checkModel(known, d).failures).toEqual([]);
    // Sending the person to the home page closes the drawing, and still fails: they never signed in.
    expect(checkModel(known, known.mistakes![0].diagram).failures.map(f => f.rule)).toContain('R5');
    // The pages the exercises stop at are told only by the exercise: the sections use a library for every drawing.
    expect(JSON.stringify(models!.diagrams)).not.toMatch(/驗證碼|註冊/);
  });
  it('UX-4 marks its made-up data; UX13 draws its wireframes in grey only, and its panel starts with the button unseen', () => {
    for (const id of ['UX13', 'UX14', 'UX15'] as const) expect(JSON.stringify(curriculum.contents[id]), id).toContain('示意');
    const web = curriculum.contents.UX13!.webCode!;
    expect(web.modes).toEqual(['beginner']);
    const grey = (hex: string) => hex.slice(1, 3) === hex.slice(3, 5) && hex.slice(3, 5) === hex.slice(5, 7);
    for (const e of web.examples) for (const [hex] of JSON.stringify(e.files).matchAll(/#[0-9a-fA-F]{6}\b/g)) expect(grey(hex), `${e.id} ${hex}`).toBe(true);
    const [x] = web.exercises;
    expect([web.exercises.length, x.id, x.design?.mode]).toEqual([1, 'ux13-x-main', 'beginner']);
    if (x.design?.mode !== 'beginner') throw new Error('UX13 has one beginner panel');
    for (const value of Object.values(x.design.initial)) if (typeof value === 'string' && value.startsWith('#')) expect(grey(value), value).toBe(true);
  });
  it('UX13\'s four screens are UX12\'s sign-up flow: its screens\' names are the flow\'s steps, and its frame shows the first', () => {
    const { cases, webCode } = curriculum.contents.UX13!, x = cases!.exercises.find(e => e.kind === 'matrix')!, flow = curriculum.contents.UX12!.models!.exercises[0].solution;
    if (x.kind !== 'matrix') throw new Error('UX13 sets the flow against its screens');
    const screens = cases!.scenarios.find(s => s.id === 'ux13-steps')!.tables!.find(t => t.id === 'screens')!.rows.map(r => r[0].split(' ').slice(1).join(' '));
    expect(screens).toEqual(['填寫註冊資料', '輸入驗證碼', '這個 Email 已經註冊過', '註冊完成']);
    expect(x.columns.map(c => c.id)).toEqual(['A', 'B', 'C', 'D', 'none']);
    for (const name of screens.slice(0, 2)) expect(flow.nodes.map(n => n.name)).toContain(name);
    expect(JSON.stringify(webCode!.exercises[0].fixed)).toContain(screens[0]);
  });
  // The severity rule is UX14's decision table; the order of UX14's fixes and UX15's answers follow from it, not from a list.
  const severity = (effect: string, self: string, met: number) => {
    const { rules } = curriculum.contents.UX14!.cases!.scenarios.find(s => s.id === 'ux14-severity')!.decisionTables![0], people = met >= 3 ? '3 位以上' : '1–2 位';
    const found = rules.filter(r => Object.entries(r.when).every(([key, value]) => ({ effect, self, people })[key as 'effect'] === value));
    expect(found, `${effect} ${self} ${met}`).toHaveLength(1);
    return found[0].then[0];
  };
  it('UX14\'s order of fixing is its severity rule applied to its two tables: the level first, then how many people met the problem', () => {
    const { cases } = curriculum.contents.UX14!, s = resolveScenario(cases!.scenarios.find(x => x.id === 'ux14-results')!), x = cases!.exercises.find(e => e.kind === 'order')!;
    const met = s.tables!.find(t => t.id === 'met')!, judged: Record<string, [string, string]> = { F1: ['拖慢', '能'], F2: ['擋住', '不能'], F3: ['擋住', '不能'],
      F4: ['拖慢', '能'], F5: ['擋住', '能'], F6: ['拖慢', '能'], F7: ['擋住', '不能'] };
    const people = (f: string) => met.rows.filter(row => Number(row[met.head.indexOf(f)]) >= 1).length;
    expect(Object.keys(judged).map(people)).toEqual([5, 1, 2, 2, 2, 3, 4]);
    const rank = (f: string) => ['high', 'mid', 'low'].indexOf(severity(...judged[f], people(f)));
    const order = Object.keys(judged).sort((a, b) => rank(a) - rank(b) || people(b) - people(a));
    expect(order).toEqual(['F7', 'F3', 'F2', 'F1', 'F6', 'F5', 'F4']);
    expect(checkCaseAnswer(x, s, { order: order.join(',') })).toEqual({ ok: true, failures: [] });
    // Counting times instead of people, the trap of the table exercise, moves F4 up a level.
    expect(severity('拖慢', '能', 4)).toBe('mid');
  });
  it('UX15 rates its eight problems by UX14\'s rule, and prints the same five rules', () => {
    const { cases, sections } = curriculum.contents.UX15!, s = cases!.scenarios.find(x => x.id === 'ux15-tests')!, x = cases!.exercises.find(e => e.id === 'ux15-x-severity')!;
    if (x.kind !== 'classify') throw new Error('UX15 rates the problems by sorting them');
    const judged: Record<string, [string, string]> = { 'x-rank': ['拖慢', '能'], 'x-word': ['拖慢', '能'], 'x-paid': ['擋住', '不能'], 'x-card': ['擋住', '能'],
      'x-login': ['擋住', '能'], 'x-switch': ['拖慢', '能'], 'x-deadline': ['擋住', '不能'], 'x-refund': ['拖慢', '能'] };
    const level = { high: 'severe', mid: 'medium', low: 'minor' } as Record<string, string>;
    for (const card of s.cards!) expect(x.answer[card.id], card.id).toBe(level[severity(...judged[card.id], new Set(card.text.match(/T\d+/g)).size)]);
    const table = sections.flatMap(b => b.blocks).flatMap(b => b.type === 'table' && b.head.at(-1) === '嚴重度' ? [b.rows] : []);
    const name = { high: '嚴重', mid: '中等', low: '輕微' } as Record<string, string>;
    expect(table).toHaveLength(1);
    for (const [effect, self, people, shown] of table[0]) for (const a of self.startsWith('能或') ? ['能', '不能'] : [self]) for (const n of people === '幾位都一樣' ? [1, 5] : [people.startsWith('3') ? 3 : 2])
      expect(name[severity(effect, a, n)], `${effect} ${a} ${n}`).toBe(shown);
  });
  it('UX15 puts its three pages on UX10\'s map, where every given page keeps its place', () => {
    const ux10 = curriculum.contents.UX10!.models!.exercises[0].solution, x = curriculum.contents.UX15!.models!.exercises.find(e => e.id === 'ux15-x-map')!;
    expect(x.starter!.nodes).toHaveLength(9);
    for (const n of x.starter!.nodes) expect(nameAbove(x.starter!, n.name), n.name).toBe(nameAbove(ux10, n.name));
    const added = x.solution.nodes.map(n => n.name).filter(n => !x.starter!.nodes.some(y => y.name === n));
    expect(added.map(n => [n, nameAbove(x.solution, n)])).toEqual([['我的候補', '我的預約'], ['我的退費', '我的預約'], ['退費規則', '票價與優惠']]);
    for (const d of [x.solution, ...x.alternatives!]) expect(checkModel(x, d).failures).toEqual([]);
  });
  it('UX15\'s waiting list goes round to the same question, and nobody gets the place without paying', () => {
    const x = curriculum.contents.UX15!.models!.exercises.find(e => e.id === 'ux15-x-flow')!, d = x.solution, name = (id: string) => d.nodes.find(n => n.id === id)!.name;
    const to = (label: string) => d.edges.filter(e => e.label === label).map(e => name(e.to));
    expect([to('沒有回覆'), to('不要'), to('沒有人了')]).toEqual([['準備找下一位'], ['準備找下一位'], ['重新開放報名']]);
    expect(d.edges.filter(e => name(e.to) === '名額是你的').map(e => name(e.from))).toEqual(['線上繳費']);
  });
  it('UX15 does not state what its exercises compute, and finding 5 is named only as the learner\'s own result', () => {
    const { motivation, sections, cases, models } = curriculum.contents.UX15!, told = JSON.stringify([motivation, sections, cases!.scenarios, cases!.exercises.map(e => [e.statement, e.hints]), models!.exercises.map(e => [e.statement, e.hints])]);
    for (const value of ['1.3', '2.0', '2.2 ', '1.8', '3.3']) expect(told, value).not.toContain(value);
    const findings = cases!.scenarios.find(s => s.id === 'ux15-evidence')!.tables![0].rows;
    expect(findings.map(r => r[0])).toEqual(['1', '2', '3', '4', '5', '6', '7', '8']);
    expect(findings[4][1]).not.toContain('確定落空');
    // One recommendation rests on nothing, and the matrix takes it only as an empty row.
    const x = cases!.exercises.find(e => e.kind === 'matrix')!;
    if (x.kind !== 'matrix') throw new Error('UX15 ends with a matrix');
    expect(x.rows.filter(r => !Object.keys(x.reference).some(key => key.startsWith(`${r.id}|`))).map(r => r.id)).toEqual(['r3']);
  });
});
