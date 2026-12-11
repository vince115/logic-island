import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { CaseChartView } from '@/components/curriculum/case-chart';
import { chartCaption, chartGeometry, chartName, grouped, niceStep } from '@/lib/case/chart';
import { resolveScenario } from '@/lib/case/derive';
import { caseQueryValue, tableById } from '@/lib/case/query';
import { rat, toDecimal } from '@/lib/case/rational';
import type { CaseChart, CaseExercise, CaseQuery, CaseScenario } from '@/lib/case/types';
import { caseContentProblems } from '@/lib/case/validate';
import { funnel, months, rfm } from './support/case-mis-fixture';

/*
 * MIS-2 CA8: chart geometry (a pure function: axis start, readable ticks, bar and line coordinates, labels), the chart
 * query (how many times a bar looks and is another's), the server-drawn SVG (the same markup every time) and what the
 * validator checks in charts and grid decision tables. Coordinates are worked out by hand from chart.ts's CHART_BOX:
 * the plot is 200 px high from y = 28 to y = 228 and starts at x = 64; a category slot is at least 48 px wide.
 */
const geometry = (s: CaseScenario, id: string) => {
  const r = resolveScenario(s), c = r.charts!.find(x => x.id === id)!;
  return { c, t: tableById(r, c.table), g: chartGeometry(c, tableById(r, c.table)) };
};
const value = (q: CaseQuery, s: CaseScenario) => { const v = caseQueryValue(q, resolveScenario(s)); return v.type === 'number' ? `${v.value.toFixed(v.decimals)}${v.unit}` : v.shown; };

describe('CA8: readable ticks', () => {
  it('steps of 1, 2 or 5 × 10ⁿ, at most five intervals', () => {
    const step = (n: number, d = 1) => toDecimal(niceStep(rat(n, d)), 4).replace(/\.?0+$/, '');
    expect([5, 9, 10, 11, 60, 160, 20000].map(n => step(n)).concat(step(3, 10))).toEqual(['1', '2', '2', '5', '20', '50', '5000', '0.1']);
    expect(step(0)).toBe('1');
    expect([grouped('-1234567'), grouped('20000'), grouped('1600.5')]).toEqual(['−1,234,567', '20,000', '1,600.5']);
  });
});

describe('CA8: bar and line geometry', () => {
  it('a bar chart from 0: ticks, slots wide enough for the labels, bars from the axis, value labels with one series', () => {
    const { g } = geometry(funnel(), 'funnel-bar');
    expect([g.from, g.step, g.ticks.map(k => k.label)]).toEqual(['0', '5000', ['0', '5,000', '10,000', '15,000', '20,000']]);
    expect(g.ticks.map(k => k.y)).toEqual([228, 178, 128, 78, 28]);
    // 「加入購物車」 is five 12 px characters: 70 px with its margin, so every slot is 70 px.
    expect(g.categories.map(c => [c.label, c.slotX, c.slotWidth, c.highlight])).toEqual([['造訪', 64, 70, false], ['瀏覽商品', 134, 70, false],
      ['加入購物車', 204, 70, true], ['結帳', 274, 70, false], ['付款完成', 344, 70, false]]);
    expect([g.width, g.height, g.note]).toEqual([430, 268, undefined]);
    expect(g.bars.map(b => [b.x, b.y, b.width, b.height, b.label])).toEqual([[89, 28, 20, 200, '20,000'], [159, 148, 20, 80, '8,000'],
      [229, 212, 20, 16, '1,600'], [299, 220, 20, 8, '800'], [369, 222, 20, 6, '600']]);
  });
  it('a truncated axis: bars start at axisFrom, so 6月 looks three times 1月; the chart says where the axis starts', () => {
    const { g } = geometry(months(), 'cut');
    expect([g.from, g.step, g.ticks.map(k => [k.y, k.label])]).toEqual(['100', '20', [[228, '100'], [161.3, '120'], [94.7, '140'], [28, '160']]]);
    const [jan, , , , , jun] = g.bars;
    expect([jan.x, jan.y, jan.height, jun.x, jun.y, jun.height]).toEqual([78, 161.3, 66.7, 318, 28, 200]);
    expect(g.bars.map(b => b.label)).toEqual(['120', '132', '126', '150', '144', '160']);
    expect(g.note).toEqual({ x: 64, y: 280, text: '數值軸從 100 開始，不是從 0 開始' });
    expect([g.width, g.height]).toEqual([368, 286]);
    expect(g.categories.filter(c => c.highlight).map(c => c.label)).toEqual(['1月', '6月']);
  });
  it('a truncated axis with few categories: the picture is wide enough for the note, which is wider than the plot', () => {
    // IXD12 and UX05 draw two bars each; the SVG ended at the plot's right edge and cut the note off (UX-2, 2026-12-11).
    const t = { id: 't', title: '兩輪', head: ['輪次', '人數'], rows: [['第一輪', '2'], ['第二輪', '4']] };
    const draw = (axisFrom?: string) => chartGeometry({ id: 'c', title: '兩輪的人數', table: 't', kind: 'bar', x: '輪次', series: ['人數'], axisFrom }, t);
    // The plot is two 48 px slots from x = 64. The note's twelve 12 px characters and six narrow ones (7 px) are 186 px.
    const cut = draw('1');
    expect([cut.right, cut.note, cut.width]).toEqual([160, { x: 64, y: 280, text: '數值軸從 1 開始，不是從 0 開始' }, 64 + 186 + 16]);
    expect([draw().right, draw().note, draw().width]).toEqual([160, undefined, 176]);
  });
  it('a line chart of three series: one path each through the slot centres, no value labels', () => {
    const { g } = geometry(months(), 'trend');
    expect([g.step, g.ticks.at(-1)!.label]).toEqual(['50', '200']);
    expect(g.lines.map(l => l.d)).toEqual(['M88,108 L136,96 L184,102 L232,78 L280,84 L328,68', 'M88,148 L136,143 L184,138 L232,132 L280,133 L328,128',
      'M88,188 L136,181 L184,192 L232,174 L280,179 L328,168']);
    expect(g.lines.flatMap(l => l.points).some(p => p.label)).toBe(false);
    expect(g.bars).toEqual([]);
  });
  it('says the chart in words: kind, axes, axis start, series styles, highlights, and where the numbers are', () => {
    const cut = geometry(months(), 'cut'), trend = geometry(months(), 'trend');
    expect(chartCaption(cut.c, cut.t, cut.g)).toBe('長條圖。橫軸是「月份」，共 6 個；數值軸是「營收（萬元）」（實心），從 100 開始（截斷的軸會放大差距），每格 20。標出（斜線底色與 ★）的項目：「1月」、「6月」。數字見「中山店月報」表格。');
    expect(chartCaption(trend.c, trend.t, trend.g)).toBe('折線圖。橫軸是「月份」，共 6 個；數值軸是「營收（萬元）」（實線、圓點）、「成本（萬元）」（虛線、方塊）、「毛利（萬元）」（點線、三角形），從 0 開始，每格 50。數字見「中山店月報」表格。');
    expect(chartName(cut.c, cut.t)).toBe('營收（截斷的數值軸）：長條圖，數字見「中山店月報」表格');
  });
  it('draws the same SVG every time, named, with patterns for series and highlights (not colour alone)', () => {
    const r = resolveScenario(months()), draw = (c: CaseChart) => renderToStaticMarkup(<CaseChartView chart={c} scenario={r}/>);
    for (const c of r.charts!) expect(draw(c), c.id).toBe(draw(c));
    const cut = draw(r.charts!.find(c => c.id === 'cut')!);
    expect(cut).toContain('role="img" aria-label="營收（截斷的數值軸）：長條圖，數字見「中山店月報」表格"');
    expect(cut).toContain('數值軸從 100 開始，不是從 0 開始');
    expect(cut).toContain('★1月');
    expect(cut).toContain('fill="url(#case-months-cut-band)"');
    const trend = draw(r.charts!.find(c => c.id === 'trend')!);
    expect(trend.match(/stroke-dasharray="/g)?.length).toBe(2);
    expect(trend).toContain('<polygon');
  });
});

describe('CA8: the chart query', () => {
  const q = (extra: Partial<CaseQuery & { query: 'chart' }>): CaseQuery => ({ query: 'chart', chart: 'cut', metric: 'visual-ratio', a: '6月', b: '1月', decimals: 2, ...extra });
  it('how many times a bar looks (from the axis start) and is (from 0) another', () => {
    expect(value(q({}), months())).toBe('3.00倍');
    expect(value(q({ metric: 'actual-ratio' }), months())).toBe('1.33倍');
    // From 0 the two are the same: 20,000 ÷ 1,600 = 12.5.
    expect(value({ query: 'chart', chart: 'funnel-bar', metric: 'visual-ratio', a: '造訪', b: '加入購物車', decimals: 1 }, funnel())).toBe('12.5倍');
  });
  it('needs the series when the chart has several; throws on an unknown chart or category, or a bar at the axis start', () => {
    expect(() => value(q({ chart: 'trend' }), months())).toThrow('names one of its series');
    expect(value(q({ chart: 'trend', series: '成本（萬元）', metric: 'actual-ratio' }), months())).toBe('1.25倍');
    expect(() => value(q({ chart: 'nope' }), months())).toThrow('no chart nope');
    expect(() => value(q({ a: '13月' }), months())).toThrow('chart cut has no category 13月');
    const m = months(), at120 = { ...m, charts: m.charts!.map(c => c.id === 'cut' ? { ...c, axisFrom: '120' } : c) };
    expect(() => value(q({}), at120)).toThrow('divides by zero: 1月 is at the axis start');
  });
});

describe('CA8: what the validator checks in charts and grids', () => {
  const m = months();
  const chart = (c: Partial<CaseChart>, s: CaseScenario = m) => caseContentProblems({ scenarios: [{ ...s, charts: [{ ...s.charts!.find(x => x.id === 'cut')!, ...c }] }], exercises: [] });
  it('accepts the fixture charts', () => {
    expect(caseContentProblems({ scenarios: [m, funnel(), rfm()], exercises: [] })).toEqual([]);
  });
  it('categories are a text column with distinct names, at most 24; series are 1–4 numeric columns the page shows', () => {
    expect(chart({ x: '營收（萬元）' })).toContain('scenario months: chart cut: its categories (x) are a text column of monthly, not 營收（萬元）');
    expect(chart({ series: ['月份'] })).toContain('scenario months: chart cut: its series 月份 is not a numeric column of monthly');
    expect(chart({ series: ['毛利率（%）'] })).toEqual(['scenario months: chart cut: draws 毛利率（%）, a derived column the page does not show (an exercise may ask for it)']);
    expect(chart({ series: [] })).toContain('scenario months: chart cut: needs 1–4 distinct series');
    expect(chart({ series: ['營收（萬元）', '成本（萬元）', '毛利（萬元）', '累計營收（萬元）', '營收（萬元）'] })).toContain('scenario months: chart cut: needs 1–4 distinct series');
    const t = m.tables![0], long = { ...m, tables: [{ ...t, derive: [], rows: Array.from({ length: 25 }, (_, i) => [`${i + 1}週`, '120', '80']) }] };
    expect(chart({ axisFrom: undefined, highlight: undefined }, long)).toEqual(['scenario months: chart cut: has 25 categories; at most 24']);
  });
  it('the axis starts at or below every value; highlights are categories; ids are distinct; the table exists', () => {
    expect(chart({ axisFrom: '130' })).toEqual(['scenario months: chart cut: its axis starts at 130, above a value of 營收（萬元）']);
    expect(chart({ axisFrom: 'x' })).toContain('scenario months: chart cut: its axis start x is not a number');
    expect(chart({ highlight: ['13月'] })).toEqual(['scenario months: chart cut: highlights only its own categories, each once']);
    expect(chart({ table: 'nope' })).toEqual(['scenario months: chart cut: needs a title and a table of the scenario (not nope)']);
    const twice = { ...m, charts: [m.charts![0], { ...m.charts![1], id: m.charts![0].id }] };
    expect(caseContentProblems({ scenarios: [twice], exercises: [] })).toEqual(['scenario months: needs charts with distinct ids']);
    const shownChange = { ...m, tables: [{ ...m.tables![0], derive: m.tables![0].derive!.map(d => d.op === 'change' && d.mode === 'diff' ? { ...d, show: true } : d) }] };
    expect(chart({ series: ['營收差（萬元）'], axisFrom: undefined }, shownChange)).toEqual(['scenario months: chart cut: its series 營收差（萬元） has a blank value']);
  });
  it('a grid needs two conditions, is never an exercise\'s table, and its answers are not asked', () => {
    const r = rfm(), segments = r.decisionTables![0];
    const three = { ...r, decisionTables: [{ ...segments, conditions: [...segments.conditions, { id: 'm', label: 'M分', values: ['1', '2'] }] }] };
    expect(caseContentProblems({ scenarios: [three], exercises: [] })).toContain('scenario rfm: decision table segments is drawn as a grid, which needs exactly two conditions');
    const base = { id: 'g', title: 't', statement: 's', hints: ['h'], explanation: 'x', scenario: 'rfm' };
    const blanks: CaseExercise = { ...base, kind: 'decision-table', table: 'segments', blanks: [{ rule: 'G1', fields: ['loyal'] }], mistakes: [{ answer: { 'G1.loyal': 'no' }, rule: 'decision.differs', why: 'w' }] };
    expect(caseContentProblems({ scenarios: [r], exercises: [blanks] })).toContain('exercise g: the table segments is drawn as a grid, which shows the blanks; an exercise\'s table is not');
    const asks: CaseExercise = { ...base, kind: 'field', blank: { id: 'value', label: '族群', query: { query: 'rule', table: 'segments', when: { r: '3', f: '3' } } }, mistakes: [{ answer: { value: '潛力' }, rule: 'value.wrong', why: 'w' }] };
    expect(caseContentProblems({ scenarios: [r], exercises: [asks] })).toEqual(['exercise g: asks about decision table segments, whose grid shows the answer']);
    // A rule column the page shows would give a blanked decision table's actions away row by row.
    const plain = { ...r, decisionTables: [{ ...segments, grid: false }], tables: [{ ...r.tables![0], derive: r.tables![0].derive!.map(d => d.op === 'rule' ? { ...d, show: true } : d) }] };
    expect(caseContentProblems({ scenarios: [plain], exercises: [blanks] })).toContain('scenario rfm: table members shows 族群, looked up in decision table segments, which an exercise blanks');
  });
});
