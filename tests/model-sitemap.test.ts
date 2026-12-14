import { describe, expect, it } from 'vitest';
import { MODEL_STAGES_BUILT } from '@/content/curriculum/lessons';
import { assertionMessage } from '@/lib/model/assert';
import { sitemap, type SitePage } from '@/lib/model/build';
import { checkModel } from '@/lib/model/check';
import { layoutFlow } from '@/lib/model/flow-layout';
import { PROFILES } from '@/lib/model/profiles';
import { alwaysRules, optionalRules, ruleDef, ruleFailures, ruleLabel, scopeLabel } from '@/lib/model/rules';
import { siteLevels } from '@/lib/model/sitemap';
import { pageAbove, pagesUnder, placeUnder, removePage } from '@/lib/model/sitemap-edit';
import { layoutSiteMap } from '@/lib/model/sitemap-layout';
import { describeModel } from '@/lib/model/text';
import { MODEL_NOTATIONS, type ModelAssertion, type ModelDiagram, type ModelExercise } from '@/lib/model/types';
import { modelContentProblems } from '@/lib/model/validate';

/*
 * MD7 (docs/curriculum/UX0_UX_RESEARCH_CAPABILITY.md §4 D3, SA0 "MD7 實作紀錄"): site maps, the pages of a site as a
 * tree. The notation and its rules (which are a tree's own and which are this site's), how deep a page is, the text
 * version level by level, the drawing (random trees, so no line may cross another whatever order the pages were added
 * in) and the validator. The editor is tests/model-sitemap-dom.test.tsx.
 */

const LIBRARY: SitePage[] = [['首頁', ['找書', '館藏查詢', '新書推薦'], ['活動', '講座'], '開放時間']];
const library = () => sitemap({ pages: LIBRARY });
const messages = (d: ModelDiagram, rule: string) => ruleFailures(d, [rule]).map(f => f.message);
const broken = (d: ModelDiagram) => [...new Set(ruleFailures(d, alwaysRules('sitemap')).map(f => f.rule))];
const id = (d: ModelDiagram, name: string) => d.nodes.find(n => n.name === name)!.id;
type Depth = Omit<Extract<ModelAssertion, { check: 'depth' }>, 'id' | 'label' | 'check'>;
const depth = (a: Depth, d: ModelDiagram = library()) => assertionMessage({ id: 'D', label: 'd', check: 'depth', ...a }, d);

describe('a site map written as an outline', () => {
  it('has a page for each label and a relationship from each page to the pages under it', () => {
    const d = library();
    expect(d.notation).toBe('sitemap');
    expect(d.nodes.map(n => [n.kind, n.name])).toEqual(['首頁', '找書', '館藏查詢', '新書推薦', '活動', '講座', '開放時間'].map(name => ['page', name]));
    const name = (x: string) => d.nodes.find(n => n.id === x)!.name;
    expect(d.edges.map(e => `${e.kind} ${name(e.from)}>${name(e.to)}`)).toEqual(['child 首頁>找書', 'child 找書>館藏查詢', 'child 找書>新書推薦', 'child 首頁>活動', 'child 活動>講座', 'child 首頁>開放時間']);
  });
  it('may have relationships that are not a tree\'s, for a lesson\'s mistakes', () => {
    const d = sitemap({ pages: ['甲', '乙'], links: [['甲', '乙'], ['乙', '甲']] }, 'x-');
    expect(d.edges.map(e => [e.id, e.from, e.to])).toEqual([['x-e1', 'x-n1', 'x-n2'], ['x-e2', 'x-n2', 'x-n1']]);
  });
});

describe('the notation', () => {
  it('is one of the built notations, with one kind of element and one kind of relationship', () => {
    expect(MODEL_NOTATIONS).toContain('sitemap');
    expect(MODEL_STAGES_BUILT).toContain('MD7');
    const p = PROFILES.sitemap;
    expect([p.name, Object.keys(p.nodes), Object.keys(p.groups), Object.keys(p.edges)]).toEqual(['網站地圖', ['page'], [], ['child']]);
  });
  it('says which rules are a tree\'s and which are this site\'s, and why for each of its own', () => {
    expect(alwaysRules('sitemap')).toEqual(['model.ends', 'ia.root', 'ia.cycle', 'ia.parent', 'ia.duplicate', 'model.duplicate-edge']);
    // No standard limits how deep a site is, so an exercise turns that rule on (UX10, UX15).
    expect(optionalRules('sitemap')).toEqual(['ia.depth']);
    expect(ruleLabel('sitemap', 'ia.root')).toBe('樹狀結構的規定：只有一頁在最上層');
    expect(ruleLabel('sitemap', 'ia.depth')).toBe('本課的規則：最上層的頁面算第 1 層，最多 3 層');
    for (const r of PROFILES.sitemap.rules) expect(!!ruleDef(r)!.note, r).toBe(ruleDef(r)!.scope === 'lesson');
  });
  it('names the other notations\' rules as before', () => {
    expect((['use-case', 'bpmn', 'dfd', 'class', 'sequence', 'activity', 'state', 'component'] as const).map(n => scopeLabel(n, 'standard')))
      .toEqual(['UML 的規定', 'BPMN 的規定', 'DFD 的規定', 'UML 的規定', 'UML 的規定', 'UML 的規定', 'UML 的規定', 'UML 與 C4 的規定']);
  });
});

describe('the rules', () => {
  it('finds nothing wrong with a tree of three levels, or with no page at all', () => {
    expect(broken(library())).toEqual([]);
    expect(broken(sitemap({ pages: [] }))).toEqual([]);
  });
  it('asks for exactly one page at the top', () => {
    const d = sitemap({ pages: [...LIBRARY, '聯絡我們'] });
    expect(messages(d, 'ia.root')).toEqual(['有 2 頁沒有上層頁面：「首頁」、「聯絡我們」。最上層只有一頁，通常是首頁。']);
    expect(ruleFailures(d, ['ia.root'])[0].elements).toEqual([id(d, '首頁'), id(d, '聯絡我們')]);
    expect(messages(sitemap({ pages: ['甲', '乙'], links: [['甲', '乙'], ['乙', '甲']] }), 'ia.root')).toEqual(['沒有一頁在最上層：每一頁都有上層頁面。']);
  });
  it('refuses pages that go round in a circle', () => {
    const d = sitemap({ pages: ['首頁', '甲', '乙'], links: [['首頁', '甲'], ['甲', '乙'], ['乙', '甲']] });
    expect(messages(d, 'ia.cycle')).toEqual(['上下層繞成了一圈：「甲」 → 「乙」 → 「甲」。']);
  });
  it('asks for at most one page above each page, as this site\'s own rule', () => {
    const d = sitemap({ pages: [['首頁', ['找書', '新書推薦'], '活動']], links: [['活動', '新書推薦']] });
    expect(messages(d, 'ia.parent')).toEqual(['「新書推薦」有 2 個上層頁面：「找書」、「活動」（本課的規則：每一頁最多一個上層頁面）。']);
    // The same page above twice is drawn twice, not two pages above.
    const twice = sitemap({ pages: [['首頁', '活動']], links: [['首頁', '活動']] });
    expect(broken(twice)).toEqual(['model.duplicate-edge']);
  });
  it('asks for a label of its own for each page', () => {
    const d = sitemap({ pages: [['首頁', ['讀者', '服務'], ['教師', '服務']]] });
    expect(messages(d, 'ia.duplicate')).toEqual(['「服務」畫了 2 次（本課的規則：每一頁的標籤都不同）。']);
    expect(broken(d)).toEqual(['ia.duplicate']);
  });
  it('asks for at most three levels only when an exercise says so, with the way to each page too deep', () => {
    const d = sitemap({ pages: [['首頁', ['找書', ['依主題', '文學', '科學']], '活動']] });
    expect(messages(d, 'ia.depth')).toEqual(['「文學」在第 4 層：「首頁」 → 「找書」 → 「依主題」 → 「文學」（本課的規則：最多 3 層）。', '「科學」在第 4 層：「首頁」 → 「找書」 → 「依主題」 → 「科學」（本課的規則：最多 3 層）。']);
    expect(broken(d)).toEqual([]);
  });
});

describe('how deep a page is', () => {
  it('counts levels from the page at the top, by the shortest way down', () => {
    const d = sitemap({ pages: [['首頁', ['找書', '新書推薦'], '活動']], links: [['首頁', '新書推薦']] });
    expect(Object.fromEntries(d.nodes.map(n => [n.name, siteLevels(d).get(n.id)]))).toEqual({ 首頁: 1, 找書: 2, 新書推薦: 2, 活動: 2 });
  });
  it('gives no level to pages no top page leads to', () => {
    const d = sitemap({ pages: ['首頁', '甲', '乙'], links: [['甲', '乙'], ['乙', '甲']] });
    expect([...siteLevels(d)]).toEqual([[id(d, '首頁'), 1]]);
  });
  it('is a requirement an exercise can make: on a level, or no deeper than one', () => {
    expect(depth({ name: '講座', is: 3 })).toBeUndefined();
    expect(depth({ name: '講座', is: 2 })).toBe('「講座」在第 3 層，要求在第 2 層。');
    expect(depth({ name: '講座', max: 3 })).toBeUndefined();
    expect(depth({ name: '講座', max: 2 })).toBe('「講座」在第 3 層，要求在第 2 層以內。');
    expect(depth({ name: '地圖', is: 2 })).toBe('要先畫出「地圖」，才能檢查它在第幾層。');
    expect(depth({ name: '甲', is: 1 }, sitemap({ pages: ['首頁', '甲', '乙'], links: [['甲', '乙'], ['乙', '甲']] }))).toBe('「甲」不在從最上層往下的任何一層。');
  });
});

describe('moving pages', () => {
  const name = (d: ModelDiagram, x?: string) => d.nodes.find(n => n.id === x)?.name;
  const under = (d: ModelDiagram, page: string) => pagesUnder(d, id(d, page)).map(x => name(d, x));
  it('knows the page above a page, and every page under it at any level', () => {
    const d = library();
    expect([name(d, pageAbove(d, id(d, '講座'))), pageAbove(d, id(d, '首頁'))]).toEqual(['活動', undefined]);
    expect(under(d, '首頁')).toEqual(['找書', '館藏查詢', '新書推薦', '活動', '講座', '開放時間']);
    expect([under(d, '找書'), under(d, '講座')]).toEqual([['館藏查詢', '新書推薦'], []]);
  });
  it('does not go round for ever in a circle (a lesson\'s mistake)', () => {
    const d = sitemap({ pages: ['甲', '乙'], links: [['甲', '乙'], ['乙', '甲']] });
    expect(under(d, '甲')).toEqual(['乙']);
  });
  it('moves a page with everything under it, last among the pages of its new place, and changes nothing else', () => {
    const d = library(), moved = placeUnder(d, id(d, '找書'), id(d, '活動'));
    expect(describeModel(moved)).toEqual([
      '這張網站地圖有 7 頁，共 4 層。', '第 1 層：「首頁」。', '第 2 層：「首頁」的下一層有「活動」、「開放時間」。', '第 3 層：「活動」的下一層有「講座」、「找書」。', '第 4 層：「找書」的下一層有「館藏查詢」、「新書推薦」。',
    ]);
    expect(moved.nodes).toEqual(d.nodes);
    expect(new Set(moved.edges.map(e => e.id)).size).toBe(d.edges.length);
    expect(d).toEqual(library());
  });
  it('takes a page out of the tree, and puts in one that was outside', () => {
    const d = library(), out = placeUnder(d, id(d, '活動'), undefined);
    expect(describeModel(out).slice(1)).toEqual(['第 1 層：「首頁」、「活動」。', '第 2 層：「首頁」的下一層有「找書」、「開放時間」；「活動」的下一層有「講座」。', '第 3 層：「找書」的下一層有「館藏查詢」、「新書推薦」。']);
    const back = placeUnder(out, id(d, '活動'), id(d, '首頁'));
    expect(broken(back)).toEqual([]);
    expect(new Set(back.edges.map(e => e.id)).size).toBe(6);
  });
  it('refuses to put a page under itself or under a page below it: the diagram stays as it is', () => {
    const d = library();
    for (const to of ['找書', '館藏查詢']) expect(placeUnder(d, id(d, '找書'), id(d, to))).toBe(d);
  });
  it('removes a page: the pages right under it stay, with no page above them', () => {
    const d = library(), left = removePage(d, id(d, '找書'));
    expect(describeModel(left)).toEqual(['這張網站地圖有 6 頁，共 3 層。', '第 1 層：「首頁」、「館藏查詢」、「新書推薦」。', '第 2 層：「首頁」的下一層有「活動」、「開放時間」。', '第 3 層：「活動」的下一層有「講座」。']);
  });
});

describe('the text version', () => {
  it('lists the pages level by level', () => {
    expect(describeModel(library())).toEqual([
      '這張網站地圖有 7 頁，共 3 層。',
      '第 1 層：「首頁」。',
      '第 2 層：「首頁」的下一層有「找書」、「活動」、「開放時間」。',
      '第 3 層：「找書」的下一層有「館藏查詢」、「新書推薦」；「活動」的下一層有「講座」。',
    ]);
  });
  it('marks the pages and relationships that break a rule, each where it is named', () => {
    const d = library(), e = d.edges.find(x => x.to === id(d, '活動'))!;
    const lines = describeModel(d, new Map([[id(d, '首頁'), ['甲規則']], [id(d, '講座'), ['乙規則', '丙規則']], [e.id, ['丁規則']]]));
    expect(lines[1]).toBe('第 1 層：「首頁」（違反：甲規則）。');
    expect(lines[2]).toContain('「活動」（違反：丁規則）、');
    expect(lines[3]).toContain('「講座」（違反：乙規則；丙規則）。');
  });
  it('leaves out no page and no relationship of a diagram that is not a tree', () => {
    const d = sitemap({ pages: [['首頁', ['找書', '新書推薦']], '甲', '乙', '孤頁'], links: [['首頁', '新書推薦'], ['甲', '乙'], ['乙', '甲']] });
    expect(describeModel(d)).toEqual([
      '這張網站地圖有 6 頁，共 2 層。',
      '第 1 層：「首頁」、「孤頁」。',
      '第 2 層：「首頁」的下一層有「找書」、「新書推薦」。',
      '不在任何一層：「甲」、「乙」。',
      '另外的上下層關係：「找書」的下一層有「新書推薦」；「甲」的下一層有「乙」；「乙」的下一層有「甲」。',
    ]);
  });
});

describe('the drawing', () => {
  const cross = (p: Pt, q: Pt, r: Pt, s: Pt) => { const o = (a: Pt, b: Pt, c: Pt) => Math.sign((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x)); return o(p, q, r) * o(p, q, s) < 0 && o(r, s, p) * o(r, s, q) < 0; };
  type Pt = { x: number; y: number };
  it('puts each level in a column, in model order, each page level with the middle of the pages under it', () => {
    const d = library(), l = layoutSiteMap(d), at = (name: string) => l.nodes.get(id(d, name))!, mid = (name: string) => at(name).y + at(name).height / 2;
    for (const [a, b] of [['找書', '活動'], ['活動', '開放時間'], ['館藏查詢', '新書推薦'], ['新書推薦', '講座']]) { expect(at(a).x).toBe(at(b).x); expect(at(a).y).toBeLessThan(at(b).y); }
    expect(at('首頁').x + at('首頁').width).toBeLessThan(at('找書').x);
    expect(mid('找書')).toBe((mid('館藏查詢') + mid('新書推薦')) / 2);
    expect(mid('首頁')).toBe((mid('找書') + mid('開放時間')) / 2);
    expect(mid('活動')).toBe(mid('講座'));
  });
  it('joins every page to the one above it, from the right side to the left side', () => {
    const d = library(), l = layoutSiteMap(d);
    expect(l.edges.map(e => e.edge.id)).toEqual(d.edges.map(e => e.id));
    for (const e of l.edges) {
      const a = l.nodes.get(e.edge.from)!, b = l.nodes.get(e.edge.to)!;
      expect(e.points[0]).toEqual({ x: a.x + a.width, y: a.y + a.height / 2 });
      expect(e.points.at(-1)).toEqual({ x: b.x, y: b.y + b.height / 2 });
      for (let i = 1; i < e.points.length; i++) expect([e.points[i].x - e.points[i - 1].x, e.points[i].y - e.points[i - 1].y].filter(v => v !== 0), 'straight stretches').toHaveLength(1);
    }
  });
  it('never crosses a line or covers a page, whatever order the pages were added in, with pages that have no page above them too', () => {
    let seed = 7;
    const random = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
    for (let k = 0; k < 120; k++) {
      const n = 5 + Math.floor(random() * 25), names = Array.from({ length: n }, (_, i) => `第${i}個頁面`), level = [1], links: [string, string][] = [];
      for (let i = 1; i < n; i++) { let up = 0; do up = Math.floor(random() * i); while (level[up] >= 3); level[i] = level[up] + 1; links.push([names[up], names[i]]); }
      // Every other map is half way: some of its pages have no page above them yet.
      if (k % 2) for (let loose = 1 + Math.floor(random() * 3); loose > 0 && links.length > 1; loose--) links.splice(Math.floor(random() * links.length), 1);
      const d = sitemap({ pages: names, links }), l = layoutSiteMap(d), boxes = [...l.nodes.values()];
      const lines = l.edges.flatMap(e => e.points.slice(1).map((q, i) => ({ from: e.edge.from, a: e.points[i], b: q })));
      for (const p of lines) for (const q of lines) if (p.from !== q.from) expect(cross(p.a, p.b, q.a, q.b), `tree ${k}`).toBe(false);
      for (const p of boxes) {
        expect([p.x >= 0, p.y >= 0, p.x + p.width <= l.width, p.y + p.height <= l.height]).toEqual([true, true, true, true]);
        for (const q of boxes) if (p.id < q.id) expect(p.x < q.x + q.width && q.x < p.x + p.width && p.y < q.y + q.height && q.y < p.y + p.height, `tree ${k}`).toBe(false);
      }
    }
  });
  it('draws what the editor cannot make (a circle, a page under two others: a lesson\'s mistake) by the layered layout', () => {
    for (const d of [sitemap({ pages: [['首頁', ['找書', '新書推薦']]], links: [['首頁', '新書推薦']] }), sitemap({ pages: ['甲', '乙'], links: [['甲', '乙'], ['乙', '甲']] }), sitemap({ pages: ['甲'], links: [['甲', '甲']] })])
      expect(layoutSiteMap(d)).toEqual(layoutFlow(d));
  });
});

describe('the validator', () => {
  const exercise = (more: Partial<ModelExercise> = {}): ModelExercise => ({
    id: 'sm-x', title: '網站地圖', statement: '畫出網站地圖。', hints: ['從首頁開始。'], explanation: '說明。', kind: 'build',
    terms: [...library().nodes.map(n => ({ name: n.name, kinds: ['page'] })), { name: '館長的辦公桌', kinds: ['page'] }],
    starter: sitemap({ pages: ['首頁'] }, 's-'), solution: library(), fromReference: true, rules: ['ia.depth'],
    checks: [{ id: 'near', label: '開放時間在第 2 層以內', check: 'depth', name: '開放時間', max: 2 }],
    mistakes: [
      { diagram: sitemap({ pages: [['首頁', ['找書', '館藏查詢', '新書推薦'], ['活動', ['講座', '開放時間']]]] }), rule: 'ia.depth', why: '藏得太深' },
      { diagram: sitemap({ pages: [['首頁', ['找書', '館藏查詢', '新書推薦'], ['活動', '講座', '開放時間']]] }), rule: 'near', why: '開放時間放在活動底下' },
      { diagram: sitemap({ pages: [...LIBRARY, '館長的辦公桌'] }), rule: 'distractor:館長的辦公桌', why: '不是頁面' },
    ], ...more });
  const problems = (e: ModelExercise) => modelContentProblems({ diagrams: [{ id: 'sm-e', title: '圖書館', description: '說明。', diagram: library() }], exercises: [e] });
  it('accepts a lesson\'s example and exercise', () => {
    expect(problems(exercise())).toEqual([]);
    expect(checkModel(exercise(), library()).ok).toBe(true);
  });
  it('accepts an example that breaks the rules it says it shows', () => {
    const deep = sitemap({ pages: [['首頁', ['找書', ['依主題', '文學']]]] }), twoAbove = sitemap({ pages: [['首頁', ['找書', '新書推薦'], '活動']], links: [['活動', '新書推薦']] });
    const shown = (diagram: ModelDiagram, shows?: string[]) => modelContentProblems({ diagrams: [{ id: 'sm-d', title: '示範', description: '說明。', diagram, ...shows ? { shows } : {} }], exercises: [] });
    expect(shown(twoAbove, ['ia.parent'])).toEqual([]);
    expect(shown(twoAbove)).toEqual(['diagram sm-d: breaks ia.parent, which it does not say it shows']);
    // How deep a map may be is a rule an example names when it is about that; a deep map is not wrong by itself.
    expect(shown(deep, ['ia.depth'])).toEqual([]);
    expect(shown(deep)).toEqual([]);
    expect(shown(library(), ['ia.depth'])).toEqual(['diagram sm-d: says it shows ia.depth, which it does not break']);
  });
  it('refuses a start or an answer the editor could not draw: a circle, or a page under two others', () => {
    const circle = sitemap({ pages: ['首頁', '找書', '活動'], links: [['找書', '活動'], ['活動', '找書']] }), two = sitemap({ pages: [['首頁', ['找書', '新書推薦'], '活動']], links: [['活動', '新書推薦']] });
    expect(problems(exercise({ starter: circle }))).toContain('exercise sm-x: the starting diagram has pages that go round in a circle, which the editor cannot draw');
    expect(problems(exercise({ starter: two }))).toContain('exercise sm-x: the starting diagram puts 新書推薦 under 2 pages, which the editor cannot draw');
    expect(problems(exercise({ solution: two }))).toContain('exercise sm-x: the reference puts 新書推薦 under 2 pages, which the editor cannot draw');
    expect(problems(exercise({ alternatives: [circle] }))).toContain('exercise sm-x: alternative 1 has pages that go round in a circle, which the editor cannot draw');
  });
  it('accepts a start with pages that have no page above them (a map to put in order), and mistakes the editor could not draw', () => {
    const loose = sitemap({ pages: [['首頁', '找書'], '活動', '講座'] });
    expect(problems(exercise({ starter: loose }))).toEqual([]);
    expect(problems(exercise({ mistakes: [{ diagram: sitemap({ pages: LIBRARY, links: [['活動', '新書推薦']] }), rule: 'ia.parent', why: '一頁放在兩個地方' },
      { diagram: sitemap({ pages: ['首頁', '找書', '活動'], links: [['找書', '活動'], ['活動', '找書']] }), rule: 'ia.cycle', why: '繞成一圈' }] }))).toEqual([]);
  });
  it('refuses a level that is not one, two levels at once, an unknown page, and levels in another notation', () => {
    const bad = (check: Depth) => problems(exercise({ checks: [{ id: 'near', label: 'l', check: 'depth', ...check }] })).filter(x => x.includes('check near'));
    expect(bad({ name: '開放時間', is: 0 })).toEqual(['exercise sm-x: check near needs one level, is or max: a whole number from 1']);
    expect(bad({ name: '開放時間' })).toEqual(['exercise sm-x: check near needs one level, is or max: a whole number from 1']);
    expect(bad({ name: '開放時間', is: 2, max: 2 })).toEqual(['exercise sm-x: check near needs one level, is or max: a whole number from 1']);
    expect(bad({ name: '地圖', is: 2 })).toEqual(['exercise sm-x: check near names 地圖, which is not a term']);
    const dfd: ModelDiagram = { notation: 'dfd', nodes: [{ id: 'a', kind: 'process', name: '借書' }], edges: [] };
    expect(problems(exercise({ starter: { ...dfd, nodes: [] }, solution: dfd, terms: [{ name: '借書', kinds: ['process'] }, { name: '還書', kinds: ['process'] }], checks: [{ id: 'near', label: 'l', check: 'depth', name: '借書', is: 1 }], mistakes: [] })))
      .toContain('exercise sm-x: check near: only a site map has levels');
  });
});

describe('what an answer is judged by', () => {
  // Asked by requirements alone (no fromReference), as UX10 and UX15 do: more than one arrangement may be right.
  const asked: ModelExercise = {
    id: 'sm-y', title: '網站地圖', statement: '畫出網站地圖。', hints: ['從首頁開始。'], explanation: '說明。', kind: 'build',
    terms: [...library().nodes.map(n => ({ name: n.name, kinds: ['page'] })), { name: '館長的辦公桌', kinds: ['page'] }],
    starter: sitemap({ pages: ['首頁'] }, 's-'), solution: library(), rules: ['ia.depth'],
    checks: [...['館藏查詢', '講座', '開放時間'].map(name => ({ id: `has-${name}`, label: `有${name}`, check: 'node' as const, name })), { id: 'near', label: '開放時間從首頁一步就到', check: 'depth', name: '開放時間', is: 2 }],
    alternatives: [sitemap({ pages: [['首頁', ['活動', '講座'], '館藏查詢', '新書推薦', '開放時間']] })],
    mistakes: [{ diagram: sitemap({ pages: [['首頁', ['找書', '館藏查詢'], ['活動', '講座', '開放時間']]] }), rule: 'near', why: '開放時間藏在活動底下' }],
  };
  /** The same map, its pages and relationships added in another order and with other ids. */
  function shuffled(d: ModelDiagram, seed: number): ModelDiagram {
    let x = seed;
    const random = () => (x = (x * 1103515245 + 12345) % 2147483648) / 2147483648;
    const mix = <T,>(list: readonly T[]) => list.map(v => [random(), v] as const).sort((a, b) => a[0] - b[0]).map(([, v]) => v);
    const as = new Map(mix(d.nodes).map((n, i) => [n.id, `p${i + 40}`]));
    return { ...d, nodes: mix(d.nodes).map(n => ({ ...n, id: as.get(n.id)! })), edges: mix(d.edges).map((e, i) => ({ ...e, id: `q${i + 70}`, from: as.get(e.from)!, to: as.get(e.to)! })) };
  }
  it('is the same whatever order the pages were added in and whatever their ids are', () => {
    expect(modelContentProblems({ diagrams: [{ id: 'sm-e', title: '圖書館', description: '說明。', diagram: library() }], exercises: [asked] })).toEqual([]);
    const summary = (d: ModelDiagram) => checkModel(asked, d).results.map(r => [r.id, r.ok]);
    for (const d of [asked.solution, asked.alternatives![0], asked.mistakes[0].diagram]) for (let seed = 1; seed <= 20; seed++) expect(summary(shuffled(d, seed))).toEqual(summary(d));
    expect([asked.solution, asked.alternatives![0], asked.mistakes[0].diagram].map(d => checkModel(asked, d).ok)).toEqual([true, true, false]);
  });
});
