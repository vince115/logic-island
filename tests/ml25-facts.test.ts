import { describe, expect, it } from 'vitest';
import { ML25 } from '@/content/curriculum/content/ML25';
import { confusionAt } from '@/lib/ml/classification';
import { classAtOf, crossValidate, cvParts, foldsOf, outOfFold, type CvModel } from '@/lib/ml/cv';
import { columnIndex, rowsOf, rowsWhere } from '@/lib/ml/data';
import { shapleyOf } from '@/lib/ml/explain';
import { datasetOf, type BalanceExplorer, type CvExplorer, type ExplainExplorer, type TuneExplorer } from '@/lib/ml/lesson';
import { cheapest, costOf, rateOf, THRESHOLDS } from '@/lib/ml/metrics';
import { fitPipe, pipeFolds, pipeParts, pipeScores } from '@/lib/ml/pipe';
import { mean } from '@/lib/ml/stats';
import { bestOf, gridOf, search } from '@/lib/ml/tune';

/* Every number ML25's prose, tables and stages state, computed again by the engine. */
const ml = ML25.ml!, bikes = datasetOf(ml, 'ml25-bikes'), past = datasetOf(ml, 'ml25-past'), table = rowsOf(bikes);
const explorer = <T,>(id: string) => ml.explorers.find(x => x.id === id)! as T;
const four = explorer<CvExplorer>('ml25-x-compare').models.map(m => m.model), [days, line, near] = four, final = explorer<BalanceExplorer>('ml25-x-threshold').models[0].classification;
const flow = explorer<ExplainExplorer>('ml25-x-why').models[0].pipe;
const { learning, held } = cvParts(bikes, line), broke = classAtOf(bikes, line)!, folds = foldsOf(learning, { kind: 'stratified', k: 5, seed: 1 }, broke);
const text = JSON.stringify(ML25), says = (...parts: string[]) => { for (const p of parts) expect(text, p).toContain(p); };
const three = (v: number | undefined) => v!.toFixed(3), weights = { fp: 1, fn: 5 };
const scored = outOfFold(bikes, final, folds), opened = outOfFold(bikes, final, [{ train: learning, test: held }]);
/** Checked when `check` says so: needless, missed, and what they cost. */
const tally = (rows: readonly number[], check: (r: number) => boolean) => { const fp = rows.filter(r => check(r) && !broke(r)).length, fn = rows.filter(r => !check(r) && broke(r)).length; return [fp, fn, fp + 5 * fn]; };
const old = (r: number) => (table[r][columnIndex(bikes, 'days')] as number) > 40;

describe('ML25, stage by stage', () => {
  it('1: the ways without a model', () => {
    expect([table.length, learning.length, held.length, learning.filter(broke).length, held.filter(broke).length]).toEqual([200, 150, 50, 41, 13]);
    expect([tally(learning, () => false), tally(learning, () => true), tally(learning, old)]).toEqual([[0, 41, 205], [109, 0, 109], [46, 5, 71]]);
    expect([109 / 150, 41 / 150, 99 / 150].map(three)).toEqual(['0.727', '0.273', '0.660']);
    says("['每輛都不檢查','0.727','0','41','205']".replaceAll("'", '"'), "['超過 40 天沒保養就檢查','0.660','46','5','71']".replaceAll("'", '"'));
  });
  it('2: the look at the data is at the learning rows alone', () => {
    expect(rowsOf(past)).toEqual(learning.map(r => table[r]));
    const of = (id: string, value: string) => mean(rowsWhere(past, [{ column: 'broke', op: '=', value }]).map(r => rowsOf(past)[r][columnIndex(past, id)] as number)).toFixed(1);
    expect(['days', 'sea', 'trips', 'age', 'psi', 'fix'].map(id => [of(id, '正常'), of(id, '故障')])).toEqual([['38.4', '61.8'], ['4.5', '3.0'], ['13.7', '18.0'], ['27.8', '34.9'], ['50.5', '47.0'], ['0.2', '32.8']]);
    const count = (...where: Parameters<typeof rowsWhere>[1] & object) => [rowsWhere(past, where).length, rowsWhere(past, [...where, { column: 'broke', op: '=', value: '故障' }]).length];
    expect([count({ column: 'days', op: '≤', value: 30 }), count({ column: 'days', op: '>', value: 60 }), count({ column: 'color', op: '=', value: '白' }), count({ column: 'color', op: '=', value: '藍' })]).toEqual([[51, 3], [44, 23], [71, 24], [49, 9]]);
    const own = pipeFolds(bikes, flow, 5, 1);
    expect([[], ['color']].map(categories => three(pipeScores(bikes, { ...flow, categories }, own, 'inside').mean))).toEqual(['0.833', '0.833']);
  });
  it('3: the models on the same folds', () => {
    const f1 = four.map(m => crossValidate(bikes, m, folds, 'f1'));
    expect(f1.map(s => `${three(s.mean)} ± ${three(s.sd)}`)).toEqual(['0.438 ± 0.148', '0.661 ± 0.075', '0.629 ± 0.036', '1.000 ± 0.000']);
    says(...f1.map(s => `${three(s.mean)} ± ${three(s.sd)}`));
    const recall = (m: CvModel) => crossValidate(bikes, m, folds, 'recall').mean!;
    expect(recall(line)).toBeGreaterThan(recall(near)); expect(recall(near)).toBeGreaterThan(recall(days));
  });
  it('4: the settings, and the threshold from the costs', () => {
    const x = explorer<TuneExplorer>('ml25-x-tune'), grid = gridOf(x.space), trials = search(bikes, x.space, grid, folds, 'f1'), order = trials.map((t, i) => ({ at: grid[i], mean: t.scores.mean! })).sort((a, b) => b.mean - a.mean);
    expect(grid[bestOf(trials, 'f1')!]).toEqual([9, 'euclidean']);
    expect([order[0], order[1]].map(o => [o.at, three(o.mean)])).toEqual([[[9, 'euclidean'], '0.629'], [[15, 'euclidean'], '0.600']]);
    expect([0.1, 1, 10, 100].map(c => three(crossValidate(bikes, { type: 'classification', spec: { ...final, model: { kind: 'logistic', c } } }, folds, 'f1').mean))).toEqual(['0.561', '0.661', '0.661', '0.661']);
    const at = (t: number, list = scored) => { const c = confusionAt(list, t); return [c.fp, c.fn, costOf(c, weights)]; };
    expect([0.1, 0.15, 0.2, 0.25, 0.3, 0.5].map(t => at(t))).toEqual([[52, 2, 62], [39, 2, 49], [33, 4, 53], [25, 6, 55], [16, 7, 51], [9, 16, 89]]);
    expect(cheapest(scored, THRESHOLDS, weights)).toEqual({ thresholds: [0.15], cost: 49 });
    const heavy = outOfFold(bikes, { ...final, balance: { kind: 'weight' } }, folds);
    expect(confusionAt(heavy, 0.3)).toEqual(confusionAt(scored, 0.15));
    expect(at(0.25, heavy).slice(0, 2)).toEqual([48, 2]);
    // The exercise's other price: a miss at 3.
    expect([0.25, 0.3, 0.15].map(t => costOf(confusionAt(scored, t), { fp: 1, fn: 3 }))).toEqual([43, 37, 45]);
    expect(three(rateOf(confusionAt(scored, 0.15), 'recall'))).toBe('0.951');
  });
  it('5: the test part, and the two bikes missed', () => {
    const at = (t: number) => { const c = confusionAt(opened, t); return [c.fp, c.fn, costOf(c, weights)]; };
    expect([at(0.15), tally(held, () => true), tally(held, old), at(0.5), at(0.1)]).toEqual([[17, 2, 27], [37, 0, 37], [23, 3, 38], [2, 9, 47], [20, 0, 20]]);
    expect([three(11 / 13), three(1 / 13), (49 / 150).toFixed(2), (27 / 50).toFixed(2)]).toEqual(['0.846', '0.077', '0.33', '0.54']);
    const pipe = fitPipe(bikes, flow, pipeParts(bikes, flow).learning);
    expect(held.filter(r => broke(r) && pipe.answer(r).p < 0.15).map(r => r + 1)).toEqual([54, 176]);
    // The pipeline the explanations use is the model that was chosen.
    for (const s of opened) expect(pipe.answer(s.row).p).toBeCloseTo(s.p, 10);
    const s = shapleyOf(bikes, pipe, table[53], learning);
    expect([three(s.answer), ...s.values.map(three)]).toEqual(['0.117', '0.047', '-0.171', '-0.174', '0.174', '-0.032']);
    expect(table[53]).toEqual([21, 26, 6, 0.3, 51, '藍', '故障', 47]);
  });
  it('6: the report’s numbers are the stages’', () => {
    says('200 次夜間紀錄，54 次故障', '花費 27，每輛都檢查是 37；13 輛故障車找到 11 輛；檢查 28 輛，其中 17 輛沒事', '花費就從 27 變成 32');
    expect(learning.filter(broke).length + held.filter(broke).length).toBe(54);
  });
});
