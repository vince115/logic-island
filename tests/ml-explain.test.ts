import { describe, expect, it } from 'vitest';
import { columnIndex, rowsOf, type Cell, type MlDataset } from '@/lib/ml/data';
import { dependenceOf, explainRows, featuresOfPipe, groupsOf, permutationImportances, shapleyOf, treeImportances, valuesFor, weightsOf } from '@/lib/ml/explain';
import { fitPipe, pipeParts, type PipeSpec } from '@/lib/ml/pipe';
import { mean, sd } from '@/lib/ml/stats';
import { loanPipe, loans } from './support/ml-fixture';

/* ENG-ML9b (docs/curriculum/ML9B_EXPLAIN.md). scikit-learn's side is in python-science.test.ts. */
const d = loans(), table = rowsOf(d), trained = (s: PipeSpec) => fitPipe(d, s, pipeParts(d, s).learning);
const line = trained(loanPipe()), deep = trained(loanPipe({ model: { kind: 'tree', depth: 6 } })), near = trained(loanPipe({ model: { kind: 'knn', k: 7, metric: 'euclidean' } }));
const train = explainRows(d, line, 'train'), test = explainRows(d, line, 'test'), background = train.slice(0, 20), sum = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);
const features = ['past', 'days', 'price', 'ticket', 'area'];

describe('answers for cells of one’s own', () => {
  it('are the table row’s when the cells are, for every model', () => {
    for (const p of [line, deep, near]) for (const r of test) expect(p.ask(table[r])).toEqual(p.answer(r));
    expect(featuresOfPipe(line)).toEqual(features);
  });
});

describe('importances of the whole model', () => {
  it('coefficients: a weight for each column it gets; with the bias they give the answer', () => {
    const { columns, bias } = weightsOf(line);
    expect(columns.map(c => c.feature)).toEqual(['past', 'days', 'price', 'ticket', 'area', 'area']);
    const { fitted } = line.learned, r = test[0], x = fitted.flatMap(f => { const v = table[r][columnIndex(d, f.column)]; return f.type === 'number' ? [((v as number) - f.center) / f.spread] : f.categories.map(k => k === v ? 1 : 0); });
    const z = bias + sum(columns.map((c, j) => c.weight * x[j])), p = line.answer(r).p;
    expect(z).toBeCloseTo(Math.log(p / (1 - p)), 10);
    expect(() => weightsOf(deep)).toThrow(/logistic/);
  });
  it('a tree: shares of 1, and the meaningless ticket number gets one', () => {
    const list = treeImportances(deep);
    expect(sum(list)).toBeCloseTo(1, 12);
    expect(list.every(v => v >= 0)).toBe(true);
    expect(list[features.indexOf('ticket')]).toBeGreaterThan(0.1);
    // By hand: one question, so the whole of it belongs to one feature.
    const stump = trained(loanPipe({ model: { kind: 'tree', depth: 1 } })), asked = stump.tree!.question!.feature;
    expect(treeImportances(stump)).toEqual(features.map((_, j) => j === asked ? 1 : 0));
    expect(() => treeImportances(line)).toThrow(/tree/);
  });
  it('permutation: the score lost, from these rows; nothing for a feature the model never uses', () => {
    const how = { repeats: 10, seed: 1, metric: 'accuracy' as const }, own = permutationImportances(d, deep, test, how);
    expect(own.base).toBe(test.filter(r => deep.answer(r).said === (table[r][6] === '逾期' ? 1 : 0)).length / test.length);
    for (const x of own.list) { expect(x.drops).toHaveLength(10); expect(x.mean).toBeCloseTo(mean(x.drops), 12); expect(x.sd).toBeCloseTo(sd(x.drops), 12); }
    expect(permutationImportances(d, deep, test, how)).toEqual(own);
    expect(permutationImportances(d, deep, test, { ...how, seed: 2 })).not.toEqual(own);
    // On rows it has seen the deep tree seems to need the ticket number; on new ones it does not.
    const ticket = (rows: readonly number[]) => permutationImportances(d, deep, rows, how).list[3].mean;
    expect(ticket(train)).toBeGreaterThan(0.05); expect(ticket(test)).toBeLessThan(0.02);
    const stump = trained(loanPipe({ model: { kind: 'tree', depth: 1 } }));
    permutationImportances(d, stump, test, how).list.forEach((x, j) => { if (j !== stump.tree!.question!.feature) expect(x.drops.every(v => v === 0)).toBe(true); });
  });
  it('permutation moves a feature’s own values between the rows, and no others', () => {
    const seen: (readonly Cell[])[] = [], spy = { ...line, ask: (cells: readonly Cell[]) => { seen.push(cells); return line.ask(cells); } };
    permutationImportances(d, spy, test, { repeats: 1, seed: 3, metric: 'auc' }, [['days']]);
    const moved = seen.slice(test.length), j = columnIndex(d, 'days'), sorted = (list: readonly (readonly Cell[])[]) => list.map(c => c[j] as number).sort((a, b) => a - b);
    expect(moved).toHaveLength(test.length);
    expect(sorted(moved)).toEqual(sorted(test.map(r => table[r])));
    moved.forEach((cells, i) => cells.forEach((c, k) => { if (k !== j) expect(c).toBe(table[test[i]][k]); }));
    expect(moved.some((cells, i) => cells[j] !== table[test[i]][j])).toBe(true);
  });
});

describe('Shapley values', () => {
  it('add up, with the base, to the answer; the base is the background’s mean', () => {
    for (const p of [line, deep, near]) for (const r of test.slice(0, 5)) {
      const s = shapleyOf(d, p, table[r], background);
      expect(s.base).toBeCloseTo(mean(background.map(b => p.answer(b).p)), 12);
      expect(s.answer).toBeCloseTo(p.answer(r).p, 12);
      expect(s.base + sum(s.values)).toBeCloseTo(s.answer, 12);
    }
  });
  it('are the mean over every order of joining', () => {
    const r = test[1], orders = (xs: number[]): number[][] => xs.length ? xs.flatMap((x, i) => orders([...xs.slice(0, i), ...xs.slice(i + 1)]).map(o => [x, ...o])) : [[]], at = features.map(f => columnIndex(d, f));
    const worth = (set: number[]) => mean(background.map(b => deep.ask(table[b].map((c, k) => set.some(j => at[j] === k) ? table[r][k] : c)).p)), got = features.map(() => 0), all = orders([0, 1, 2, 3, 4]);
    for (const o of all) o.forEach((j, i) => { got[j] += (worth(o.slice(0, i + 1)) - worth(o.slice(0, i))) / all.length; });
    shapleyOf(d, deep, table[r], background).values.forEach((v, j) => expect(v).toBeCloseTo(got[j], 10));
  });
  it('0 for a feature the model never uses, and at most eight features', () => {
    const stump = trained(loanPipe({ model: { kind: 'tree', depth: 1 } })), used = stump.tree!.question!.feature;
    shapleyOf(d, stump, table[test[0]], background).values.forEach((v, j) => { if (j !== used) expect(v).toBe(0); });
    const wide: MlDataset = { ...d, recipe: undefined, columns: [...d.columns, ...['a', 'b', 'c', 'e'].map(id => ({ id, label: id, type: 'number' as const }))], rows: table.map((r, i) => [...r, i, i % 7, i % 5, i % 3]) };
    const many = loanPipe({ numbers: ['past', 'days', 'price', 'ticket', 'a', 'b', 'c', 'e'] });
    expect(() => shapleyOf(wide, fitPipe(wide, many, pipeParts(wide, many).learning), rowsOf(wide)[0], background)).toThrow(/at most 8/);
    expect(() => shapleyOf(d, line, table[0], [])).toThrow(/background/);
  });
});

describe('partial dependence and groups', () => {
  it('each row’s own line, and their mean; a row’s own value gives its own answer', () => {
    const values = [0, 1, 2, 3, 4, 5], dep = dependenceOf(d, line, 'past', values, test);
    dep.lines.forEach(l => expect(l.p[table[l.row][0] as number]).toBe(line.answer(l.row).p));
    values.forEach((_, i) => expect(dep.mean[i]).toBeCloseTo(mean(dep.lines.map(l => l.p[i])), 12));
    expect([...dep.mean].sort((a, b) => a - b)).toEqual(dep.mean);
    expect(valuesFor(d, 'area', test, 9)).toEqual(['港區', '山區']);
    const days = valuesFor(d, 'days', test, 5) as number[], own = test.map(r => table[r][1] as number);
    expect([days[0], days[4], days.length]).toEqual([Math.min(...own), Math.max(...own), 5]);
  });
  it('compares groups by a column that is not a feature', () => {
    const list = groupsOf(d, line, 'elder', test);
    expect(list.map(g => g.group)).toEqual(['未滿 65', '65 以上']);
    expect(sum(list.map(g => g.n))).toBe(test.length);
    for (const g of list) {
      const own = test.filter(r => table[r][5] === g.group), yes = own.filter(r => table[r][6] === '逾期'), said = (rows: number[]) => rows.filter(r => line.answer(r).said === 1).length / rows.length;
      expect([g.yes, g.said, g.found, g.wronged]).toEqual([yes.length, said(own), said(yes), said(own.filter(r => !yes.includes(r)))]);
    }
    expect(() => groupsOf(d, line, 'days', test)).toThrow(/category column/);
  });
});
