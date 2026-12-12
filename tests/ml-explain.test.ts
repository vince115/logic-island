import { describe, expect, it } from 'vitest';
import { columnIndex, rowsOf, type Cell, type MlDataset } from '@/lib/ml/data';
import { dependenceOf, explainRows, featuresOfPipe, groupsOf, permutationImportances, shapleyOf, treeImportances, valuesFor, weightsOf } from '@/lib/ml/explain';
import { EXPLAIN_VIEWS, mlContentProblems, mlQueryValue, type ExplainExplorer, type MlQuery } from '@/lib/ml/lesson';
import { fitPipe, pipeDoubt, pipeParts, type PipeSpec } from '@/lib/ml/pipe';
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
    permutationImportances(d, spy, test, { repeats: 1, seed: 3, metric: 'auc' });
    // The rows as they are, then once for each feature in turn; the days are the second.
    const moved = seen.slice(2 * test.length, 3 * test.length), j = columnIndex(d, 'days'), sorted = (list: readonly (readonly Cell[])[]) => list.map(c => c[j] as number).sort((a, b) => a - b);
    expect(seen).toHaveLength(6 * test.length);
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
    // Whole numbers stay whole: each of them where there is room, and never one twice.
    expect(valuesFor(d, 'past', test, 14)).toEqual([0, 1, 2, 3, 4, 5]);
    expect(days.every(Number.isInteger)).toBe(true);
    const half: MlDataset = { ...d, columns: d.columns.map(c => c.id === 'past' ? { ...c, type: 'number' as const, decimals: 1 } : c) };
    const tenths = valuesFor(half, 'past', test, 3) as number[], past = test.map(r => rowsOf(half)[r][0] as number);
    expect([tenths[0], tenths[2]]).toEqual([Math.min(...past), Math.max(...past)]);
    expect(tenths[1]).toBeCloseTo((tenths[0] + tenths[2]) / 2, 10); expect(Number.isInteger(tenths[1])).toBe(false);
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

describe('the queries', () => {
  const pipe = loanPipe(), small = loanPipe({ numbers: ['past', 'days'], model: { kind: 'tree', depth: 4, leaf: 4 } }), short = trained(small);
  const ask = (q: object) => { const v = mlQueryValue({ dataset: d.id, ...q } as MlQuery, { datasets: [d] }); return v.type === 'number' ? v.value : v; };
  it('give the engine’s numbers', () => {
    expect(ask({ of: 'explain-weight', pipe, column: 'area=山區' })).toBe(weightsOf(line).columns[5].weight);
    expect(ask({ of: 'explain-tree', pipe: small, feature: 'area' })).toBe(treeImportances(short)[2]);
    for (const [part, rows] of [['train', train], ['test', test]] as const) for (const metric of ['accuracy', 'auc'] as const)
      expect(ask({ of: 'explain-loss', pipe, feature: 'days', part, seed: 4, metric })).toBe(permutationImportances(d, line, rows, { repeats: 10, seed: 4, metric }).list[1].mean);
    const s = shapleyOf(d, line, table[test[2]], train), row = test[2] + 1;
    expect([ask({ of: 'explain-part', pipe, row, what: 'base' }), ask({ of: 'explain-part', pipe, row, what: 'answer' }), ask({ of: 'explain-part', pipe, row, what: { feature: 'price' } })]).toEqual([s.base, s.answer, s.values[2]]);
    expect([ask({ of: 'explain-mean', pipe, feature: 'past', value: 2 }), ask({ of: 'explain-mean', pipe, feature: 'area', value: '港區' })]).toEqual([dependenceOf(d, line, 'past', [2], test).mean[0], dependenceOf(d, line, 'area', ['港區'], test).mean[0]]);
    const old = groupsOf(d, line, 'elder', test)[1];
    expect((['said', 'found', 'wronged'] as const).map(what => ask({ of: 'explain-group', pipe, column: 'elder', group: '65 以上', what }))).toEqual([old.said, old.found, old.wronged]);
  });
  it('refuse what the model has not', () => {
    for (const [q, why] of [
      [{ of: 'explain-weight', pipe, column: 'elder' }, /does not get elder/], [{ of: 'explain-weight', pipe: small, column: 'past' }, /logistic/], [{ of: 'explain-tree', pipe, feature: 'past' }, /tree/],
      [{ of: 'explain-loss', pipe, feature: 'elder', part: 'test', seed: 1, metric: 'accuracy' }, /not a feature/], [{ of: 'explain-part', pipe, row: train[0] + 1, what: 'base' }, /not a test row/],
      [{ of: 'explain-mean', pipe, feature: 'area', value: '海上' }, /not a value/], [{ of: 'explain-mean', pipe, feature: 'past', value: '2' }, /not a value/], [{ of: 'explain-group', pipe, column: 'elder', group: '兒童', what: 'said' }, /no test row/],
    ] as [object, RegExp][]) expect(() => ask(q), JSON.stringify(q)).toThrow(why);
  });
  it('a category of two values is no doubt, though its two columns ask the same; two equal features are', () => {
    const { learning, held } = pipeParts(d, small), on = [{ train: learning, test: held }], asks = (t: typeof short.tree): number[] => t?.question ? [t.question.feature, ...asks(t.question.left), ...asks(t.question.right)] : [];
    expect(asks(short.tree).some(j => j >= 2)).toBe(true);
    expect(pipeDoubt(d, small, on, 'inside')).toBeUndefined();
    const twin: MlDataset = { ...d, recipe: undefined, columns: [...d.columns, { id: 'again', label: '又一次', type: 'number' }], rows: table.map(r => [...r, (r[0] as number) * 2]) };
    expect(pipeDoubt(twin, { ...small, numbers: ['past', 'again'] }, on, 'inside')).toMatch(/as pure as each other/);
  });
});

describe('the explorer says what is wrong with it', () => {
  const x: ExplainExplorer = { type: 'explain', id: 'x-why', title: '為什麼', description: '試試看。', dataset: d.id, views: [...EXPLAIN_VIEWS], seed: 1, groups: 'elder', models: [{ label: '甲', pipe: loanPipe() }, { label: '乙', pipe: loanPipe({ model: { kind: 'tree', depth: 3 } }) }] };
  const added = (patch: Partial<ExplainExplorer>) => mlContentProblems({ datasets: [d], explorers: [{ ...x, ...patch }], exercises: [] }).join('\n');
  it('fits, or not', () => {
    expect(added({})).toBe('');
    expect(added({ seed: -1 })).toMatch(/seed must be/);
    expect(added({ views: ['global', 'global'] })).toMatch(/distinct views/);
    expect(added({ models: [] })).toMatch(/one to three models/);
    expect(added({ models: [x.models[0], x.models[0]] })).toMatch(/names of their own/);
    expect(added({ models: [x.models[0], { label: '丙', pipe: loanPipe({ split: { test: 0.3, seed: 2 } }) }] })).toMatch(/share the target and the split/);
    expect(added({ groups: undefined })).toMatch(/exactly when it has the groups view/);
    expect(added({ views: ['global'] })).toMatch(/exactly when it has the groups view/);
    expect(added({ groups: 'late' })).toMatch(/other than the target/);
    expect(added({ groups: 'days' })).toMatch(/category column/);
    expect(added({ models: [{ label: '甲', pipe: loanPipe({ numbers: ['past', 'none'] }) }] })).toMatch(/甲: /);
  });
});
