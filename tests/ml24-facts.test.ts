import { describe, expect, it } from 'vitest';
import { ML24 } from '@/content/curriculum/content/ML24';
import { columnIndex, rowsOf } from '@/lib/ml/data';
import { dependenceOf, explainRows, groupsOf, permutationImportances, shapleyOf, treeImportances, weightsOf } from '@/lib/ml/explain';
import { datasetOf, SHUFFLES, type ExplainExplorer } from '@/lib/ml/lesson';
import { fitPipe, pipeFinal, pipeParts } from '@/lib/ml/pipe';

/* ML24's prose against the engine: the numbers its tables and sentences quote. The exercises' answers are recomputed by mlContentProblems. */
const ml = ML24.ml!, d = datasetOf(ml, 'ml24-loan'), table = rowsOf(d), models = (id: string) => (ml.explorers.find(e => e.id === id) as ExplainExplorer).models.map(m => m.pipe);
const [line, tree] = models('ml24-x-whole'), [leak] = models('ml24-x-leak'), blind = models('ml24-x-fair')[1];
const [L, T, K, B] = [line, tree, leak, blind].map(s => fitPipe(d, s, pipeParts(d, s).learning)), train = explainRows(d, L, 'train'), test = explainRows(d, L, 'test');
const text = (v: number | undefined) => v!.toFixed(3), of = (column: string, r: number) => table[r][columnIndex(d, column)], rows = table.map((_, r) => r);
const losses = (p: typeof L, on: readonly number[], seed = 1) => permutationImportances(d, p, on, { repeats: SHUFFLES, seed, metric: 'accuracy' }), means = (p: typeof L, on: readonly number[]) => losses(p, on).list.map(x => text(x.mean));
/** The lesson's own words, to find a number in. */
const prose = JSON.stringify(ML24.sections);

describe('ML24 says what the engine computes', () => {
  it('the loans, and the models’ accuracy', () => {
    const late = (list: number[]) => list.filter(r => of('late', r) === '逾期').length;
    expect([rows.length, late(rows), train.length, test.length, late(test)]).toEqual([200, 77, 120, 80, 30]);
    expect([pipeFinal(d, line)! * 80, pipeFinal(d, tree)! * 80, pipeFinal(d, leak)! * 80, pipeFinal(d, blind)! * 80]).toEqual([63, 54, 74, 59]);
    expect(text(losses(T, train).base)).toBe('0.858');
  });
  it('the coefficients', () => {
    expect(weightsOf(L).columns.map(c => [c.label, text(c.weight)])).toEqual([['過去逾期', '1.572'], ['借用天數', '0.885'], ['工具價格', '0.101'], ['借用單號', '-0.367'], ['住處＝港區', '-1.356'], ['住處＝山區', '1.356']]);
  });
  it('the tree’s own importances, and the shuffles of the training and of the test rows', () => {
    expect(treeImportances(T).map(text)).toEqual(['0.327', '0.131', '0.000', '0.235', '0.306']);
    expect(means(T, train)).toEqual(['0.145', '0.060', '0.000', '0.109', '0.180']);
    expect(means(T, test)).toEqual(['0.033', '0.006', '0.000', '-0.030', '0.108']);
  });
  it('the line’s two first features change places with the seed, and stay within their spread', () => {
    const [past, , price, ticket, area] = losses(L, test).list;
    expect([past, area].map(x => text(x.mean))).toEqual(['0.136', '0.139']);
    for (const x of [past, area]) { expect(x.sd).toBeGreaterThan(0.02); expect(x.sd).toBeLessThan(0.035); }
    expect(Math.max(price.mean, ticket.mean)).toBeLessThan(0);
    const again = losses(L, test, 2).list; expect(again[0].mean).toBeGreaterThan(again[4].mean);
  });
  it('row 101 from the mean to its answer, and row 23 beside it', () => {
    const s = shapleyOf(d, L, table[100], train), order = [4, 1, 0, 3, 2];
    expect([text(s.base), text(s.answer), of('late', 100), ...['past', 'days', 'price', 'ticket', 'area'].map(c => of(c, 100))]).toEqual(['0.392', '0.811', '準時', 2, 11, 2194, 3634, '山區']);
    expect(order.map(j => text(s.values[j]))).toEqual(['0.304', '0.130', '-0.063', '0.040', '0.008']);
    expect(order.map((_, i) => text(order.slice(0, i + 1).reduce((a, j) => a + s.values[j], s.base)))).toEqual(['0.696', '0.826', '0.763', '0.803', '0.811']);
    expect([of('past', 22), of('days', 22), of('area', 22), text(L.answer(22).p)]).toEqual([2, 11, '港區', '0.208']);
  });
  it('the partial dependences', () => {
    const dep = (p: typeof L, f: string, at: number[]) => dependenceOf(d, p, f, at, test), six = [0, 1, 2, 3, 4, 5];
    expect(dep(L, 'past', six).mean.map(text)).toEqual(['0.073', '0.157', '0.289', '0.466', '0.655', '0.815']);
    expect(dep(T, 'past', six).mean.map(text)).toEqual(['0.142', '0.142', '0.282', '0.579', '0.722', '0.722']);
    // The tree never tells 4 from 5; both models go down along the ticket number.
    for (const l of dep(T, 'past', [4, 5]).lines) expect(l.p[0]).toBe(l.p[1]);
    for (const p of [L, T]) { const [lo, hi] = dep(p, 'ticket', [1072, 9959]).mean; expect(lo - hi).toBeGreaterThan(0.1); }
  });
  it('the leak: what it carries, when it is filled in, and what it hides', () => {
    const own = losses(K, test).list.map(x => x.mean);
    expect([own[5], Math.max(...own.slice(0, 5)), own[4]].map(text)).toEqual(['0.323', '0.034', '0.015']);
    const called = (late: string) => [rows.filter(r => of('late', r) === late && of('call', r) === '打過').length, rows.filter(r => of('late', r) === late).length];
    expect([called('逾期'), called('準時')]).toEqual([[74, 77], [9, 123]]);
  });
  it('the two ages: who is wronged, and who lives where', () => {
    const told = (p: typeof L) => groupsOf(d, p, 'elder', test).map(g => [g.group, g.n, g.yes, text(g.found), Math.round(g.wronged! * (g.n - g.yes)), g.n - g.yes, text(g.wronged)]);
    expect(told(L)).toEqual([['未滿 65', 47, 14, '0.714', 4, 33, '0.121'], ['65 以上', 33, 16, '0.813', 6, 17, '0.353']]);
    expect(told(B)).toEqual([['未滿 65', 47, 14, '0.643', 6, 33, '0.182'], ['65 以上', 33, 16, '0.625', 4, 17, '0.235']]);
    const old = (area: string) => [rows.filter(r => of('area', r) === area && of('elder', r) === '65 以上').length, rows.filter(r => of('area', r) === area).length];
    expect([old('山區'), old('港區')]).toEqual([[52, 76], [29, 124]]);
  });
  it('quotes them', () => {
    for (const n of ['0.858', '0.675', '0.787', '0.925', '0.738', '0.323', '0.034', '0.208', '0.811', '74 次打過', '52 次是 65 歲以上']) expect(prose, n).toContain(n);
  });
});
