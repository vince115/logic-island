import { describe, expect, it } from 'vitest';
import { mulberry32 } from '@/lib/llm/prng';
import { learnExplorerProblems, learnQueryValue, type LearnQuery, type NormExplorer } from '@/lib/ml/learn';
import { afterBatch, afterBatches, atStart, byKept, NORM_EPS, normalized, normProblems, spreadOf } from '@/lib/ml/norm';
import { NORM } from './support/learn-examples';

// ENG-DL4, docs/curriculum/DL4A_TRAINING_LOOP_OPTIMIZERS.md §2.3. tests/python-deep.test.ts compares it with torch.nn.
const next = mulberry32(6), TABLE = Array.from({ length: 5 }, (_, i) => Array.from({ length: 3 }, (_, j) => (next() - 0.5) * 10 ** j + i)), none = () => { throw new Error('no dataset'); };
const value = (q: LearnQuery) => (learnQueryValue(q, none) as { value: number }).value;

describe('normalization', () => {
  it('gives every column, or every row, mean 0 and variance 1 but for ε', () => {
    for (const way of ['columns', 'rows'] as const) {
      const { out, spreads } = normalized(TABLE, way), lines = way === 'columns' ? TABLE[0].map((_, j) => out.map(r => r[j])) : out; expect(spreads).toHaveLength(lines.length);
      lines.forEach((l, k) => { const s = spreadOf(l); expect(Math.abs(s.mean)).toBeLessThan(1e-12); expect(s.variance).toBeCloseTo(spreads[k].variance / (spreads[k].variance + NORM_EPS), 12); });
    }
  });
  it('a row changed: every row of that column moves by columns, only itself by rows', () => {
    const other = TABLE.map((r, i) => i === 1 ? [r[0] + 3, ...r.slice(1)] : r), moved = (way: 'columns' | 'rows') => normalized(other, way).out.map((r, i) => r.map((v, j) => v !== normalized(TABLE, way).out[i][j]));
    expect(moved('columns').map(r => r.join())).toEqual(Array(5).fill('true,false,false')); expect(moved('rows').map(r => r.join())).toEqual(['false,false,false', 'true,true,true', ...Array(3).fill('false,false,false')]);
    // The wrong direction is another answer: what the comparison with PyTorch has to catch.
    expect(normalized(TABLE, 'columns').out).not.toEqual(normalized(TABLE, 'rows').out);
  });
  it('scales, then moves; and equal values give 0, not a division by 0', () => {
    const plain = normalized(TABLE, 'rows').out; normalized(TABLE, 'rows', 2, -1).out.forEach((r, i) => r.forEach((v, j) => expect(v).toBeCloseTo(plain[i][j] * 2 - 1, 12)));
    expect(normalized([[3, 1], [3, 5]], 'columns').out.map(r => r[0])).toEqual([0, 0]);
  });
  it('keeps a tenth of every batch, its variance divided by n − 1, and treats a row the same whatever is beside it', () => {
    const rows = [[0, 4], [2, 6]], kept = afterBatch(atStart(2), rows); expect(kept[0].mean).toBeCloseTo(0.1, 15); expect(kept[0].variance).toBeCloseTo(1.1, 15); expect(spreadOf([0, 2]).variance).toBe(1); expect(spreadOf([0, 2], 'n-1').variance).toBe(2);
    expect(afterBatches([rows], 0)).toEqual(atStart(2)); expect(afterBatches([rows, TABLE.slice(0, 2).map(r => r.slice(0, 2))], 3)).toHaveLength(2);
    const long = afterBatches([rows], 60); expect(long[0].mean).toBeGreaterThan(0.99); expect(long[0].variance).toBeCloseTo(2, 2); expect(byKept([1, 5], long)[0]).toBeCloseTo(0, 2);
  });
  it('refuses one row, one feature and uneven rows', () => { for (const [rows, what] of [[[[1, 2]], /no spread/], [[[1], [2]], /features/], [[[1, 2], [3]], /features/], [[[1, 2], [3, NaN]], /number/]] as const) expect(normProblems(rows).join()).toMatch(what); });
});
describe('the queries and the explorer', () => {
  it('answer from 1 on, as the page counts', () => {
    const rows = NORM.rows.map(r => r.values); expect(value({ of: 'normed', rows, way: 'columns', row: 3, column: 1 })).toBeCloseTo(1.2247, 4); expect(value({ of: 'normed', rows, way: 'rows', row: 1, column: 2, scale: 3 })).toBeCloseTo(3, 4);
    const { batches } = NORM.later!; expect(value({ of: 'kept', batches, times: 1, column: 1, what: 'mean' })).toBeCloseTo(0.1, 14); expect(value({ of: 'kept', batches, times: 1, column: 1, what: { row: [1, 1] } })).toBeCloseTo(0.9 / Math.sqrt(1.1), 4);
    expect(() => value({ of: 'normed', rows, way: 'rows', row: 4, column: 1 })).toThrow(/1…3/); expect(() => value({ of: 'kept', batches, times: 0, column: 1, what: 'mean' })).toThrow(/batches are seen/); expect(() => value({ of: 'kept', batches, times: 1, column: 1, what: { row: [1] } })).toThrow(/2 values/);
  });
  it.each<[string, Partial<NormExplorer>, RegExp]>([
    ['batches without their view', { views: ['by'] }, /exactly when/], ['the view without batches', { later: undefined }, /exactly when/], ['a value outside the range', { range: { min: 0, max: 5, step: 1 } }, /inside it/],
    ['a name too few', { features: ['高'] }, /a name for every feature/], ['two rows of one name', { rows: [NORM.rows[0], NORM.rows[0]] }, /distinct names/], ['a row of other features', { later: { ...NORM.later!, row: [1] } }, /the same features/],
  ])('reports %s', (_, over, message) => { expect(learnExplorerProblems(NORM, none)).toEqual([]); expect(learnExplorerProblems({ ...NORM, ...over }, none).join()).toMatch(message); });
});
