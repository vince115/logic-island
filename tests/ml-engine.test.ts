import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { mulberry32 } from '@/lib/llm/prng';
import { axisFor, place, shownNumber } from '@/lib/ml/chart';
import { datasetProblems, rowsOf, rowsWhere, shownCell, type MlDataset } from '@/lib/ml/data';
import { predict, prepare, prepProblems, score, splitRows } from '@/lib/ml/prep';
import { boxPlot, correlation, counts, duplicateRows, groupsOf, histogram, mean, mostCommon, quantile, sampleSd, sd, stat, valuesOf } from '@/lib/ml/stats';
import { exp, gaussian, log, roundTo } from '@/lib/ml/strict';
import { prep, shop, tiny } from './support/ml-fixture';

/*
 * ENG-ML1a (ME0): the machine-learning engine. Its arithmetic must give the same bits in every JavaScript engine, so the
 * folder is scanned for functions the standard leaves open; the statistics are checked by hand and against NumPy's
 * definitions; a split, a fill and a scale learn from the training rows only, unless a lesson shows the leak.
 */
const bits = (x: number) => { const b = new DataView(new ArrayBuffer(8)); b.setFloat64(0, x); return b.getBigUint64(0).toString(16); };

describe('strict arithmetic', () => {
  it('uses no function whose result the standard leaves to the engine', () => {
    const dir = join(process.cwd(), 'src/lib/ml'), files = readdirSync(dir).filter(f => f.endsWith('.ts'));
    expect(files).toEqual(expect.arrayContaining(['strict.ts', 'data.ts', 'stats.ts', 'prep.ts', 'lesson.ts', 'chart.ts', 'linalg.ts', 'regression.ts', 'classification.ts', 'bayes.ts', 'tree.ts']));
    for (const f of files) {
      const code = readFileSync(join(dir, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
      const used = [...code.matchAll(/Math\.(\w+)/g)].map(m => m[1]).filter(m => !['abs', 'ceil', 'floor', 'max', 'min', 'round', 'sqrt', 'imul'].includes(m));
      expect(used, `${f}: Math functions`).toEqual([]);
      expect(code.includes('**'), `${f}: **`).toBe(false);
      expect(/toLocale|Intl\.|Date\b/.test(code), `${f}: locale or clock`).toBe(false);
    }
  });
  it('gives pinned bits for e^x, ln x and the normal draws, and agrees with Math to 14 digits', () => {
    expect([exp(1), exp(-0.5), exp(20.25), log(2), log(10), log(1e-9), gaussian(mulberry32(1))].map(bits)).toEqual(
      ['4005bf0a8b145768', '3fe368b2fc6f960c', '41c290d76d1966aa', '3fe62e42fefa39ef', '40026bb1bbb55516', 'c034b927f32bffb8', '3ff1607666400000']);
    for (let x = -30; x <= 30; x += 0.37) expect(Math.abs(exp(x) / Math.exp(x) - 1), `exp(${x})`).toBeLessThan(1e-14);
    for (let x = 0.001; x < 500; x *= 1.31) expect(Math.abs(log(x) - Math.log(x)), `log(${x})`).toBeLessThan(1e-14);
    expect([exp(0), exp(800), exp(-800), log(0), log(1), log(Infinity)]).toEqual([1, Infinity, 0, -Infinity, 0, Infinity]);
    expect([exp(NaN), log(-1), log(NaN)].every(Number.isNaN)).toBe(true);
    expect([roundTo(1.005, 1), roundTo(2.5, 0), roundTo(-2.5, 0)]).toEqual([1, 3, -2]);
  });
  it('draws normal numbers with mean about 0 and standard deviation about 1', () => {
    const u = mulberry32(5), xs = Array.from({ length: 4000 }, () => gaussian(u));
    expect(Math.abs(mean(xs))).toBeLessThan(0.05);
    expect(Math.abs(sd(xs) - 1)).toBeLessThan(0.05);
  });
});

describe('datasets', () => {
  it('makes the same table from the same recipe, with the lesson\'s edits and copies in it', () => {
    const rows = rowsOf(shop());
    expect(rows).toEqual(rowsOf(shop()));
    expect(rows.slice(0, 3)).toEqual([['晴', 32.6, 62, 3112, '忙'], ['晴', 23.5, 58, 2866, '忙'], ['晴', 28.6, 57, 3027, '忙']]);
    expect([rows[4][2], rows[11][3], rows[19][0]]).toEqual([null, 99999, null]);
    expect(rows[30]).toEqual(rows[29]);
    const other = shop(); other.recipe!.seed = 1;
    expect(rowsOf(other)[0]).not.toEqual(rows[0]);
  });
  it('reports every kind of unsound dataset', () => {
    const bad = (change: (d: MlDataset) => void, base = shop) => { const d = base(); change(d); return datasetProblems(d).join('\n'); };
    expect(datasetProblems(shop())).toEqual([]);
    expect(datasetProblems(tiny())).toEqual([]);
    expect(bad(d => { d.note = ' '; })).toMatch(/title and a note/);
    expect(bad(d => { d.columns[1].id = 'weather'; })).toMatch(/distinct/);
    expect(bad(d => { d.rows = [[null]]; })).toMatch(/either rows or a recipe/);
    expect(bad(d => { d.recipe!.count = 201; })).toMatch(/1…200 rows/);
    expect(bad(d => { d.recipe!.seed = -1; })).toMatch(/seed -1/);
    expect(bad(d => { delete d.recipe!.columns.temp; })).toMatch(/does not fill temp/);
    expect(bad(d => { d.recipe!.columns.weather = { kind: 'uniform', min: 0, max: 1 }; })).toMatch(/category column, so it cannot be filled by uniform/);
    expect(bad(d => { d.recipe!.columns.visitors = { kind: 'linear', intercept: 0, terms: { sales: 1 } }; })).toMatch(/not an earlier column/);
    expect(bad(d => { d.recipe!.columns.visitors = { kind: 'linear', intercept: 0, terms: { weather: { 晴: 1 } } }; })).toMatch(/amount for every value/);
    expect(bad(d => { d.recipe!.edits = [{ row: 41, column: 'temp', value: 1 }]; })).toMatch(/outside the table/);
    expect(bad(d => { d.recipe!.copies = [{ row: 3, of: 3 }]; })).toMatch(/cannot copy/);
    expect(bad(d => { d.recipe!.edits = [{ row: 1, column: 'weather', value: '雪' }]; })).toMatch(/row 1: "雪" does not belong/);
    expect(bad(d => { d.rows![0] = ['茶', 1]; }, tiny)).toMatch(/row 1 has 2 cells for 3 columns/);
    expect(bad(d => { d.rows![0][1] = NaN; }, tiny)).toMatch(/does not belong in column price/);
  });
  it('chooses rows by conditions, which a missing value never meets', () => {
    expect(rowsWhere(tiny(), [{ column: 'kind', op: '=', value: '果汁' }])).toEqual([6, 7]);
    expect(rowsWhere(tiny(), [{ column: 'price', op: '≥', value: 60 }, { column: 'kind', op: '≠', value: '果汁' }])).toEqual([3, 5]);
    expect(rowsWhere(tiny(), [{ column: 'price', op: '≤', value: 1000 }])).not.toContain(6);
    expect(() => rowsWhere(tiny(), [{ column: 'kind', op: '<', value: '茶' }])).toThrow(/= or ≠/);
    expect(() => rowsWhere(tiny(), [{ column: 'price', op: '=', value: '茶' }])).toThrow(/number column/);
    expect(shownCell(tiny().columns[1], null)).toBe('（缺）');
  });
});

describe('statistics', () => {
  it('computes by hand-checked definitions (NumPy\'s quantiles and n, pandas\' n − 1)', () => {
    const all = (s: Parameters<typeof stat>[2]) => stat(tiny(), 'price', s);
    expect([all('count'), all('missing'), all('sum'), all('median'), all('min'), all('max'), all('q1'), all('q3'), all('iqr'), all('range')]).toEqual([7, 1, 570, 50, 20, 300, 35, 65, 30, 280]);
    expect(quantile([1, 2, 3, 4], 0.25)).toBe(1.75);
    expect(sd([2, 4, 4, 4, 5, 5, 7, 9])).toBe(2);
    expect(sampleSd([2, 4, 4, 4, 5, 5, 7, 9])).toBeCloseTo(2.13809, 5);
    expect([mean([]), quantile([], 0.5), sampleSd([1])].every(Number.isNaN)).toBe(true);
  });
  it('correlates only the rows that have both values, and says when a column never varies', () => {
    const line: MlDataset = { id: 'l', title: 't', note: 'n', columns: [{ id: 'a', label: 'a', type: 'number' }, { id: 'b', label: 'b', type: 'number' }, { id: 'c', label: 'c', type: 'number' }], rows: [[1, 2, 5], [2, 4, 5], [3, 6, 5], [null, 100, 5]] };
    expect(correlation(line, 'a', 'b')).toBeCloseTo(1, 12);
    expect(correlation(line, 'a', 'c')).toBeNaN();
  });
  it('bins by equal widths: the left edge is inside, the last bin has both edges', () => {
    expect(histogram([0, 1, 2, 3, 4], 4).map(b => b.count)).toEqual([1, 1, 1, 2]);
    expect(histogram([5, 5, 5], 4)).toEqual([{ from: 5, to: 5, count: 3 }]);
    expect(histogram([], 4)).toEqual([]);
    for (const bins of [1, 7, 30]) {
      const xs = valuesOf(shop(), 'temp').map(v => v.value), list = histogram(xs, bins);
      expect(list.reduce((t, b) => t + b.count, 0)).toBe(xs.length);
      list.forEach((b, i) => expect(xs.filter(x => x >= b.from && (i === bins - 1 ? x <= b.to : x < b.to))).toHaveLength(b.count));
    }
  });
  it('finds outliers, duplicates, groups and the most common value', () => {
    expect(boxPlot(valuesOf(tiny(), 'price'))).toMatchObject({ q1: 35, median: 50, q3: 65, lowFence: -10, highFence: 110, low: 20, high: 70, outliers: [{ row: 7, value: 300 }] });
    expect(boxPlot([])).toBeUndefined();
    expect(boxPlot(valuesOf(shop(), 'sales'))!.outliers).toEqual([{ row: 11, value: 99999 }]);
    expect(duplicateRows(shop())).toEqual([30]);
    expect(groupsOf(tiny(), 'kind').map(g => [g.value, g.rows])).toEqual([['茶', [0, 1, 4]], ['咖啡', [2, 3, 5]], ['果汁', [6, 7]]]);
    expect(counts(tiny(), 'kind').map(c => c.count)).toEqual([3, 3, 2]);
    expect(mostCommon(tiny(), 'kind')).toBe('茶');
    expect(() => valuesOf(tiny(), 'kind')).toThrow(/not a number column/);
  });
});

describe('preparation', () => {
  it('splits by seed into parts that share no row', () => {
    const rows = [...Array(10).keys()], s = splitRows(rows, { test: 0.3, validation: 0.2, seed: 7 });
    expect(s).toEqual({ test: [6, 5, 8], validation: [1, 2], train: [3, 4, 7, 9, 0] });
    expect([...s.train, ...s.validation, ...s.test].sort()).toEqual(rows);
    expect(splitRows(rows, { test: 0.3, seed: 8 }).test).not.toEqual(s.test);
  });
  it('drops repeated rows and rows with a missing feature, and says why', () => {
    const p = prepare(shop(), prep({ missing: 'drop' }));
    expect(p.dropped).toEqual([{ row: 4, why: 'missing-feature' }, { row: 19, why: 'missing-feature' }, { row: 30, why: 'duplicate' }]);
    expect(p.split.train.length + p.split.test.length).toBe(37);
  });
  it('learns fills and scales from the training rows alone; fitOn all is the leak', () => {
    const p = prepare(shop(), prep()), leak = prepare(shop(), prep({ fitOn: 'all' }));
    expect(leak.split).toEqual(p.split);
    const known = p.split.train.flatMap(r => { const v = rowsOf(shop())[r][2]; return typeof v === 'number' ? [v] : []; });
    expect(p.fitted[2]).toMatchObject({ column: 'visitors', fill: quantile(known, 0.5) });
    expect(p.fitted[2]).not.toEqual(leak.fitted[2]);
    // Standardized over the training rows: mean 0 and standard deviation 1 there.
    const column = p.split.train.map(r => p.x.get(r)![3]);
    expect(mean(column)).toBeCloseTo(0, 10);
    expect(sd(column)).toBeCloseTo(1, 10);
    expect(p.columns.map(c => c.id)).toEqual(['weather=晴', 'weather=雨', 'temp', 'visitors']);
  });
  it('scales by min-max and encodes ordinally when asked, and leaves numbers alone otherwise', () => {
    const p = prepare(shop(), prep({ scale: 'minmax', encode: 'ordinal' })), column = p.split.train.map(r => p.x.get(r)![2]);
    expect([Math.min(...column), Math.max(...column)]).toEqual([0, 1]);
    expect(p.columns.map(c => c.id)).toEqual(['weather', 'temp', 'visitors']);
    expect(prepare(shop(), prep({ scale: 'none' })).x.get(0)).toEqual([1, 0, 32.6, 62]);
  });
  it('scores the baseline and k nearest neighbours', () => {
    const d = shop(), base = score(d, prep({ model: { kind: 'baseline' } }), 'test');
    expect(base).toEqual({ metric: 'accuracy', value: 8 / 12, n: 12, correct: 8 });
    expect(score(d, prep(), 'test').value).toBeGreaterThan(base.value);
    // With k = 1 every training row finds itself: the training score says nothing.
    expect(score(d, prep({ model: { kind: 'knn', k: 1 } }), 'train').value).toBe(1);
    const spec = prep({ target: 'sales', features: ['temp'], model: { kind: 'baseline' } }), p = prepare(d, spec), said = p.split.train.map(r => p.y.get(r) as number);
    expect(predict(d, spec, p, p.split.test[0])).toBeCloseTo(mean(said), 8);
    expect(score(d, spec, 'test').metric).toBe('mae');
  });
  it('agrees with a hand-worked k-NN, ties included', () => {
    const d: MlDataset = { id: 'k', title: 't', note: 'n', columns: [{ id: 'x', label: 'x', type: 'number' }, { id: 'y', label: 'y', type: 'category', values: ['A', 'B'] }], rows: [[0, 'A'], [2, 'B'], [10, 'B'], [1, 'A']] };
    const spec = prep({ features: ['x'], target: 'y', scale: 'none', model: { kind: 'knn', k: 1 } });
    const p = { ...prepare(d, spec), split: { train: [0, 1, 2], validation: [], test: [3] } };
    // Row 3 (x = 1) is as far from row 0 as from row 1: the earlier row wins; with k = 3, B wins by two votes.
    expect(predict(d, spec, p, 3)).toBe('A');
    expect(predict(d, { ...spec, model: { kind: 'knn', k: 2 } }, p, 3)).toBe('A');
    expect(predict(d, { ...spec, model: { kind: 'knn', k: 3 } }, p, 3)).toBe('B');
  });
  it('gives a category the training rows never had no column', () => {
    const d: MlDataset = { id: 'u', title: 't', note: 'n', columns: [{ id: 'c', label: 'c', type: 'category', values: ['a', 'b'] }, { id: 'y', label: 'y', type: 'number' }], rows: [['a', 1], ['a', 2], ['a', 3], ['b', 4]] };
    const seed = Array.from({ length: 50 }, (_, i) => i).find(s => splitRows([0, 1, 2, 3], { test: 0.25, seed: s }).test[0] === 3)!;
    const spec = prep({ features: ['c'], target: 'y', split: { test: 0.25, seed }, dropDuplicates: false });
    expect(prepare(d, spec).x.get(3)).toEqual([0]);
    expect(prepare(d, { ...spec, encode: 'ordinal' }).x.get(3)).toEqual([-1]);
  });
  it('reports an unsound preparation', () => {
    const bad = (patch: Parameters<typeof prep>[0]) => prepProblems(shop(), prep(patch)).join('\n');
    expect(bad({})).toBe('');
    expect(bad({ features: ['nope'] })).toMatch(/no column nope/);
    expect(bad({ features: [] })).toMatch(/distinct features/);
    expect(bad({ features: ['busy'] })).toMatch(/cannot be a feature/);
    expect(bad({ split: { test: 0.6, validation: 0.4, seed: 1 } })).toMatch(/together below 1/);
    expect(bad({ split: { test: 0.001, seed: 1 } })).toMatch(/at least one row/);
    expect(bad({ model: { kind: 'knn', k: 28 } })).toMatch(/k must be 1…27/);
    expect(prepProblems(tiny(), prep({ features: ['kind'], target: 'price', split: { test: 0.3, seed: 1 } }))).toEqual([]);
  });
});

describe('chart axes', () => {
  it('covers the values with round ticks', () => {
    const labels = (a: number, b: number) => axisFor(a, b).ticks.map(t => t.label).join(' ');
    expect(labels(0, 7)).toBe('0 2 4 6 8');
    expect(labels(0.1, 0.45)).toBe('0.1 0.2 0.3 0.4 0.5');
    expect(labels(-0.02, 0.013)).toBe('-0.02 -0.01 0.00 0.01 0.02');
    expect(labels(5, 5)).toBe('2 4 6 8');
    expect(labels(0, 99999)).toBe('0 50000 100000');
    expect(place(axisFor(0, 100), 50, 10, 110)).toBe(60);
    expect([shownNumber(81.428571), shownNumber(50), shownNumber(-0.001), shownNumber(NaN), shownNumber(120), shownNumber(1.23456, 4)]).toEqual(['81.43', '50', '0', '—', '120', '1.2346']);
  });
});
