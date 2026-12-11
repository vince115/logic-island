import { describe, expect, it } from 'vitest';
import { rowsOf, type MlDataset } from '@/lib/ml/data';
import { bestStep, binEdges, binOf, dayNumber, derive, encodingOf, featureProblems, filterRanking, forwardPath, readDay, weekdayOf, WEEKDAYS, type FeatureSet } from '@/lib/ml/features';
import { datasetOf, mlContentProblems, mlQueryValue, type FeatureExplorer, type MlLessonContent } from '@/lib/ml/lesson';
import { splitRows } from '@/lib/ml/prep';
import { quantile } from '@/lib/ml/stats';
import { civil, lunchShop as shop, shopFeatures as set, shopSplit as split } from './support/ml-fixture';

/* ENG-ML6a (docs/curriculum/ML6A_FEATURE_EXPLORER.md): the feature steps, the derived tables, and choosing features. */

describe('dates, by integer arithmetic', () => {
  it('counts days from 1970-01-01 and names the weekday as pandas day_of_week does (Monday 0)', () => {
    expect(dayNumber(1970, 1, 1)).toBe(0);
    expect(dayNumber(2000, 3, 1)).toBe(11017);
    expect(weekdayOf(1970, 1, 1)).toBe(3);
    expect(weekdayOf(2024, 2, 29)).toBe(3);
    expect(weekdayOf(2026, 12, 12)).toBe(5);
    expect(weekdayOf(1969, 12, 31)).toBe(2);
    for (let z = -800; z < 800; z += 37) { const [y, m, d] = civil(z).split('-').map(Number); expect(dayNumber(y, m, d)).toBe(z); }
  });
  it('reads only real dates written YYYY-MM-DD', () => {
    expect(readDay('2024-02-29')).toEqual({ year: 2024, month: 2, day: 29 });
    for (const bad of ['2026-02-29', '1900-02-29', '2026-13-01', '2026-04-31', '2026-1-01', '2026/01/01', '']) expect(readDay(bad), bad).toBeUndefined();
    expect(readDay('2000-02-29')).toBeDefined();
  });
});

describe('what a step learns', () => {
  it('cuts by width or by quantiles (NumPy\'s linear interpolation), a value on an edge going up', () => {
    const xs = [1, 2, 3, 4, 5, 6, 7];
    expect(binEdges(xs, 'width', 3)).toEqual([1, 3, 5, 7]);
    expect(binEdges(xs, 'quantile', 3)).toEqual([1, 3, 5, 7]);
    expect(binEdges([3, 1, 10, 2], 'quantile', 2)).toEqual([1, 2.5, 10]);
    expect([3, 5, 7, 0, 9, 1, 2.9].map(x => binOf([1, 3, 5, 7], x))).toEqual([1, 2, 2, 0, 2, 0, 0]);
    expect(binEdges([1, 1, 1, 1, 2], 'quantile', 4)).toBeUndefined();
    expect(binEdges([4, 4, 4], 'width', 2)).toBeUndefined();
  });
  it('encodes a category by its smoothed target mean; an unseen one gets the overall mean', () => {
    const e = encodingOf(['a', 'a', 'b'], ['a', 'b', 'c'], [1, 3, 10], 1);
    expect(e.overall).toBeCloseTo(14 / 3, 12);
    expect(e.table.map(t => t.n)).toEqual([2, 1, 0]);
    expect(e.table[0].encoded).toBeCloseTo(26 / 9, 12);
    expect(e.table[1].encoded).toBeCloseTo(22 / 3, 12);
    expect(e.table[2].encoded).toBeCloseTo(14 / 3, 12);
    expect(encodingOf(['a'], ['a', 'b'], [2], 0).table.map(t => t.encoded)).toEqual([2, 2]);
  });
});

describe('a derived table', () => {
  const d = shop(), made = derive(d, set()), at = (id: string) => made.dataset.columns.findIndex(c => c.id === id), rows = rowsOf(made.dataset);
  it('keeps the rows and adds each step\'s column after the source\'s', () => {
    expect(made.dataset.columns.map(c => c.id)).toEqual(['date', 'memo', 'temp', 'kind', 'code', 'sold', 'weekday', 'weekend', 'month', 'words', 'event', 'band', 'warm', 'store']);
    expect(rows).toHaveLength(60);
    expect(rows[0].slice(0, 6)).toEqual(rowsOf(d)[0]);
    expect(rows.slice(0, 7).map(r => r[at('weekday')])).toEqual(WEEKDAYS);
    expect(rows.slice(0, 7).map(r => r[at('weekend')])).toEqual(['平日', '平日', '平日', '平日', '平日', '週末', '週末']);
    expect(rows[0][at('month')]).toBe(3);
    expect(rows[59][at('month')]).toBe(4);
    expect(rows.every(r => r[at('words')] === 3 || r[at('words')] === 2)).toBe(true);
    expect(rows.every(r => (r[at('event')] === '有') === (r[1] as string).includes('活動'))).toBe(true);
    expect(rows.every(r => r[at('warm')] === (r[3] === '甲' ? r[2] : 0))).toBe(true);
  });
  it('learns edges and means from the training rows only, unless told to use every row', () => {
    const { train } = splitRows(rowsOf(d).map((_, i) => i), split), bins = made.learned.find(l => l.step === 'band');
    expect(made.split.train).toEqual(train);
    expect(bins?.kind === 'bins' && bins.edges).toEqual([0, 1, 2, 3, 4].map(k => quantile(train.map(r => rowsOf(d)[r][2] as number), k / 4)));
    const all = derive(d, set({ fitOn: 'all' })), mean = (rs: number[], code: string) => { const xs = rs.filter(r => rowsOf(d)[r][4] === code).map(r => rowsOf(d)[r][5] as number); return xs.reduce((a, b) => a + b, 0) / xs.length; };
    const enc = (m: typeof made) => { const l = m.learned.find(x => x.step === 'store'); return l?.kind === 'target' ? l.encoding : undefined; };
    expect(enc(made)!.table.find(t => t.value === 'S1')!.mean).toBeCloseTo(mean(train, 'S1'), 12);
    expect(enc(all)!.table.find(t => t.value === 'S1')!.mean).toBeCloseTo(mean(rowsOf(d).map((_, i) => i), 'S1'), 12);
    expect(enc(all)!.table.reduce((s, t) => s + t.n, 0)).toBe(60);
    expect(enc(made)!.table.reduce((s, t) => s + t.n, 0)).toBe(train.length);
  });
  it('is the same table every time', () => expect(JSON.stringify(derive(d, set()).dataset.rows)).toBe(JSON.stringify(made.dataset.rows)));
});

describe('what a feature set refuses', () => {
  const d = shop(), steps = set().steps;
  const refuses = (s: FeatureSet, table: MlDataset = d) => expect(featureProblems(table, s).join(' | '));
  it('accepts the fixture', () => expect(featureProblems(d, set())).toEqual([]));
  it('refuses a source with missing values, a target that is not a number, and a bad split', () => {
    refuses(set(), { ...d, rows: rowsOf(d).map((r, i) => i === 4 ? [...r.slice(0, 2), null, ...r.slice(3)] : [...r]) }).toMatch(/missing values/);
    refuses(set({ target: 'kind' })).toMatch(/must be a number column/);
    refuses(set({ split: { test: 0.5, validation: 0.5, seed: 1 } })).toMatch(/together below 1/);
  });
  it('refuses steps made from the target, from a column of the wrong type, or with a clashing id', () => {
    refuses(set({ steps: [{ id: 'x', label: 'x', kind: 'bins', from: 'sold', method: 'width', bins: 3 }] })).toMatch(/cannot be made from the target/);
    refuses(set({ steps: [{ id: 'x', label: 'x', kind: 'date', from: 'temp', part: 'month' }] })).toMatch(/temp is a number column, not text/);
    refuses(set({ steps: [{ id: 'temp', label: 'x', kind: 'words', from: 'memo' }] })).toMatch(/must differ/);
    refuses(set({ steps: [{ id: 'x', label: 'x', kind: 'product', of: ['temp', 'kind=丙'] }] })).toMatch(/丙 is not a value of kind/);
    refuses(set({ steps: [{ id: 'x', label: 'x', kind: 'bins', from: 'temp', method: 'width', bins: 1 }] })).toMatch(/groups are 2/);
    refuses(set({ steps: [{ id: 'x', label: 'x', kind: 'target', from: 'code', smoothing: -1 }] })).toMatch(/smoothing/);
    refuses(set({ steps: [{ id: 'x', label: 'x', kind: 'contains', from: 'memo', word: '有 活動' }] })).toMatch(/one word/);
  });
  it('lets a later step use an earlier step\'s column, with the type derive gives it', () => {
    const later = set({ steps: [...steps, { id: 'x', label: '週末的甲', kind: 'product', of: ['kind=甲', 'weekend=週末'] }, { id: 'y', label: '組乘氣溫', kind: 'product', of: ['band=第2組', 'words'] }] });
    expect(featureProblems(d, later)).toEqual([]);
    const m = derive(d, later), col = (id: string) => m.dataset.columns.findIndex(c => c.id === id);
    for (const r of rowsOf(m.dataset)) expect(r[col('x')]).toBe(r[col('kind')] === '甲' && r[col('weekend')] === '週末' ? 1 : 0);
    refuses(set({ steps: [...steps, { id: 'x', label: 'x', kind: 'product', of: ['weekend', 'temp'] }] })).toMatch(/weekend is a category column, not number/);
    refuses(set({ steps: [...steps, { id: 'x', label: 'x', kind: 'product', of: ['band=第5組', 'temp'] }] })).toMatch(/第5組 is not a value of band/);
  });
  it('refuses a text that is not a date, edges that coincide, and too many columns', () => {
    refuses(set({ steps: [{ id: 'x', label: 'x', kind: 'date', from: 'memo', part: 'month' }] })).toMatch(/is not a date/);
    const flat = { ...d, rows: rowsOf(d).map((r, i) => [...r.slice(0, 2), i < 50 ? 20 : 21, ...r.slice(3)]) };
    refuses(set({ steps: [{ id: 'x', label: 'x', kind: 'bins', from: 'temp', method: 'quantile', bins: 4 }] }), flat).toMatch(/two edges coincide/);
    refuses(set({ steps: [...steps, ...Array.from({ length: 3 }, (_, i) => ({ id: `w${i}`, label: `w${i}`, kind: 'words' as const, from: 'memo' }))] })).toMatch(/at most 16 columns/);
  });
});

describe('choosing features', () => {
  const made = derive(shop(), set()), d = made.dataset;
  const spec = { features: ['temp', 'weekend', 'event', 'words', 'month'], target: 'sold', split, scale: 'standard' as const, model: { kind: 'ols' as const } };
  it('ranks number candidates by the size of their training correlation', () => {
    const ranked = filterRanking(d, ['temp', 'weekend', 'event', 'words', 'month', 'warm'], 'sold', made.split);
    expect(ranked.map(x => x.column).sort()).toEqual(['month', 'temp', 'warm', 'words']);
    for (let i = 1; i < ranked.length; i++) expect(Math.abs(ranked[i - 1].r)).toBeGreaterThanOrEqual(Math.abs(ranked[i].r));
  });
  it('adds at each step the candidate with the least validation error, starting from the mean', () => {
    const path = forwardPath(d, spec);
    // words is event over again (a memo with 活動 has three words): once one of them is in, the other cannot be fitted.
    expect(path).toHaveLength(5);
    expect(path[0].chosen).toEqual([]);
    expect(path[1].added).toBe('weekend');
    expect(path[4].chosen.filter(c => c === 'words' || c === 'event')).toHaveLength(1);
    expect(path[1].error).toBeLessThan(path[0].error);
    expect(path[1].lead).toBeGreaterThan(0);
    expect(path[bestStep(path)].error).toBe(Math.min(...path.map(s => s.error)));
  });
});

describe('derived tables in a lesson', () => {
  const source = shop(), features = set();
  const explorer: FeatureExplorer = { type: 'feature', id: 'x-shop', title: '做特徵', description: '試試看。', dataset: 'shop', views: ['table', 'compare', 'bins', 'encoding', 'selection'], features,
    candidates: ['temp', 'kind', 'weekend', 'event', 'band', 'warm', 'store'], start: ['temp', 'kind'], bins: { column: 'temp', method: 'quantile', bins: 4 }, encode: { column: 'code', smoothing: 5 }, selection: { alpha: 1 } };
  const content = (patch: Partial<MlLessonContent> = {}): MlLessonContent => ({ datasets: [source], explorers: [explorer], exercises: [], derived: [{ id: 'shop-plus', title: '小店（加上特徵）', note: '每一列是一天。', from: 'shop', features }], ...patch });
  const blank = (query: object, answer: string | number, tolerance?: number) => content({ exercises: [{ id: 'e', title: 't', statement: 's', hints: ['h'], explanation: 'x', mistakes: [{ answer: { value: '-12345' }, why: 'w' }], kind: 'value', blank: { id: 'b', label: 'b', query: query as never, answer, tolerance } }] });
  it('finds a derived table by its id, made once', () => {
    const c = content(), a = datasetOf(c, 'shop-plus');
    expect(a.columns).toHaveLength(14);
    expect(datasetOf(c, 'shop-plus')).toBe(a);
    expect(() => datasetOf(c, 'nope')).toThrow(/no dataset/);
  });
  it('accepts the lesson, and refuses an explorer or a derived table that does not fit', () => {
    expect(mlContentProblems(content())).toEqual([]);
    expect(mlContentProblems(content({ explorers: [{ ...explorer, start: ['date'] }] })).join()).toMatch(/starts with distinct candidates/);
    expect(mlContentProblems(content({ explorers: [{ ...explorer, candidates: ['temp', 'sold'] }] })).join()).toMatch(/candidate sold/);
    expect(mlContentProblems(content({ explorers: [{ ...explorer, selection: undefined }] })).join()).toMatch(/lasso α exactly when/);
    expect(mlContentProblems(content({ explorers: [{ ...explorer, encode: { column: 'code', smoothing: 2 } }] })).join()).toMatch(/smoothing is one of/);
    expect(mlContentProblems(content({ explorers: [{ ...explorer, dataset: 'shop-plus' }] })).join()).toMatch(/own datasets, not a derived one|no explorer shows/);
    expect(mlContentProblems(content({ derived: [{ id: 'shop-plus', title: 't', note: 'n', from: 'nope', features }] })).join()).toMatch(/there is no dataset nope/);
  });
  it('answers the new queries and refuses what they cannot settle', () => {
    const c = content(), v = (q: object) => mlQueryValue(q as never, c);
    expect(v({ dataset: 'shop-plus', of: 'label-at', row: 6, column: 'weekend' })).toEqual({ type: 'text', value: '週末' });
    expect(v({ dataset: 'shop-plus', of: 'value-at', row: 1, column: 'month' })).toEqual({ type: 'number', value: 3 });
    expect(() => v({ dataset: 'shop-plus', of: 'value-at', row: 1, column: 'weekend' })).toThrow(/not a number column/);
    expect(() => v({ dataset: 'shop-plus', of: 'label-at', row: 61, column: 'weekend' })).toThrow(/no row 61/);
    const edges = derive(source, features).learned.find(l => l.step === 'band');
    expect(v({ dataset: 'shop', of: 'bin-edge', features, step: 'band', edge: 2 })).toEqual({ type: 'number', value: edges?.kind === 'bins' ? edges.edges[2] : NaN });
    expect(() => v({ dataset: 'shop', of: 'bin-edge', features, step: 'store', edge: 1 })).toThrow(/no bins step/);
    expect(() => v({ dataset: 'shop', of: 'bin-edge', features, step: 'band', edge: 5 })).toThrow(/edges are 0…4/);
    expect(v({ dataset: 'shop-plus', of: 'filter-rank', candidates: ['temp', 'month', 'words', 'warm'], target: 'sold', split, rank: 1 }).type).toBe('text');
    const forward = { features: ['temp', 'weekend', 'event'], target: 'sold', split, scale: 'standard', model: { kind: 'ols' } };
    expect(v({ dataset: 'shop-plus', of: 'forward-feature', regression: forward, step: 1 })).toEqual({ type: 'text', value: '週末' });
    expect(v({ dataset: 'shop-plus', of: 'forward-error', regression: forward, step: 0 }).type).toBe('number');
    expect(() => v({ dataset: 'shop-plus', of: 'forward-feature', regression: forward, step: 0 })).toThrow(/steps are 1…3/);
    expect(() => v({ dataset: 'shop-plus', of: 'forward-error', regression: { ...forward, split: { test: 0.25, seed: 3 } }, step: 1 })).toThrow(/needs validation rows/);
  });
  it('refuses a model on a table that learned from its training rows, split another way', () => {
    const q = { dataset: 'shop-plus', of: 'regression-score', regression: { features: ['store'], target: 'sold', split: { ...split, seed: 4 }, scale: 'standard', model: { kind: 'ols' } }, part: 'test', metric: 'rmse' };
    expect(mlContentProblems(blank(q, 1, 0.01)).join()).toMatch(/learned from its own training rows/);
  });
});
