import { describe, expect, it } from 'vitest';
import { classOf } from '@/lib/ml/classification';
import { columnIndex, rowsOf, type MlDataset } from '@/lib/ml/data';
import { fitPipe, fitTeam, keepDoubt, learn, pipeDoubt, pipeFinal, pipeFolds, pipeParts, pipeProblems, pipeScores, preparedRow, saidBy, teamAnswers, teamDoubt, teamScores, TEAM_WAYS, type PipeSpec } from '@/lib/ml/pipe';
import { mean, median, sd } from '@/lib/ml/stats';
import { chance, chancePipe, signupPipe, signups } from './support/ml-fixture';

/* ENG-ML9a (docs/curriculum/ML9A_PIPELINE.md). scikit-learn's side is in python-science.test.ts. */
const d = signups(), s = signupPipe(), folds = pipeFolds(d, s, 5, 1), { learning, held } = pipeParts(d, s), inner = { kind: 'stratified' as const, k: 5, seed: 1 };
const cell = (t: MlDataset, row: number, id: string) => rowsOf(t)[row][columnIndex(t, id)];
const team: PipeSpec[] = [s, signupPipe({ model: { kind: 'knn', k: 7, metric: 'euclidean' } }), signupPipe({ model: { kind: 'tree', depth: 2, leaf: 8 } })];

describe('what the steps learn', () => {
  it('a fill from the known values, then the scale of the filled ones; a column for each value seen', () => {
    const l = learn(d, s, learning), known = learning.map(r => cell(d, r, 'km')).filter(v => v !== null) as number[], filled = learning.map(r => (cell(d, r, 'km') ?? median(known)) as number);
    expect(known.length).toBeLessThan(learning.length);
    expect(l.fitted[1]).toEqual({ column: 'km', type: 'number', fill: median(known), center: mean(filled), spread: sd(filled) });
    expect(l.columns.map(c => c.id)).toEqual(['ahead', 'km', 'age', 'way=網站', 'way=電話', 'way=團體', 'sky=晴', 'sky=陰', 'sky=雨']);
    expect(l.kept).toHaveLength(9);
    expect(learn(d, signupPipe({ fill: 'mean' }), learning).fitted[1]).toMatchObject({ fill: mean(known) });
    expect(learn(d, signupPipe({ scale: 'none' }), learning).fitted[1]).toMatchObject({ center: 0, spread: 1 });
  });
  it('from the rows given and no other, in any order', () => {
    const [f] = folds, l = learn(d, s, f.train);
    expect(learn(d, s, [...f.train].reverse())).toEqual(l);
    const other: MlDataset = { ...d, recipe: undefined, rows: rowsOf(d).map((row, r) => f.train.includes(r) ? [...row] : [999, 999, 999, '團體', '雨', row[5]]) };
    expect(learn(other, s, f.train)).toEqual(l);
    expect(learn(d, s, learning)).not.toEqual(l);
  });
  it('a value the rows never had gets zeros, not a column', () => {
    const unseen = folds.filter(f => !f.train.some(r => cell(d, r, 'way') === '團體'));
    expect(unseen).toHaveLength(1);
    const [f] = unseen, l = learn(d, s, f.train), row = f.test.find(r => cell(d, r, 'way') === '團體')!;
    expect(l.columns.map(c => c.id)).not.toContain('way=團體');
    expect(preparedRow(d, l, row).slice(3, 5)).toEqual([0, 0]);
    expect(fitPipe(d, s, f.train).answer(row).p).toBeGreaterThan(0);
  });
  it('keeps the columns that go with the target most, in the table’s order', () => {
    const l = learn(d, signupPipe({ keep: 3 }), learning), order = l.strengths!.map((v, i) => ({ v, i })).sort((a, b) => b.v - a.v);
    expect(l.kept).toEqual(order.slice(0, 3).map(x => x.i).sort((a, b) => a - b));
    expect(preparedRow(d, l, 0)).toHaveLength(3);
    // By hand, from the filled values: the size counts, not the sign.
    const y = learning.map(r => classOf(d, s, r)), x = learning.map(r => cell(d, r, 'ahead') as number), mx = mean(x), my = mean(y);
    const r = x.reduce((t, v, i) => t + (v - mx) * (y[i] - my), 0) / (sd(x) * sd(y) * x.length);
    expect(r).toBeLessThan(0);
    expect(l.strengths![0]).toBeCloseTo(-r, 10);
    const tied = { ...l, strengths: l.strengths!.map(() => 0.5) };
    expect([keepDoubt(l), keepDoubt(tied) === undefined]).toEqual([undefined, false]);
  });
});

describe('the steps inside the folds, and before them', () => {
  it('inside is each fold’s own pipeline; outside is one preparation of every row', () => {
    const inside = pipeScores(d, s, folds, 'inside'), outside = pipeScores(d, s, folds, 'outside');
    folds.forEach((f, i) => { const p = fitPipe(d, s, f.train); expect(inside.folds[i]).toBe(f.test.filter(r => p.answer(r).said === classOf(d, s, r)).length / f.test.length); });
    expect(inside.learned.map(l => l.rows)).toEqual(folds.map(f => f.train.length));
    for (const l of outside.learned) expect(l).toEqual(learn(d, s, learning));
  });
  it('choosing columns before the folds makes chance look learned; inside, it stays chance', () => {
    const means = { inside: [] as number[], outside: [] as number[], test: [] as number[] };
    for (let seed = 1; seed <= 40; seed++) {
      const c = chance(seed), p = chancePipe(); if (pipeProblems(c, p, inner).length) continue;
      const own = pipeFolds(c, p, 5, 1);
      means.inside.push(pipeScores(c, p, own, 'inside').mean!); means.outside.push(pipeScores(c, p, own, 'outside').mean!); means.test.push(pipeFinal(c, p));
    }
    expect(means.inside.length).toBeGreaterThan(35);
    expect(mean(means.outside)).toBeGreaterThan(0.58);
    for (const list of [means.inside, means.test]) expect(Math.abs(mean(list) - 0.5)).toBeLessThan(0.04);
  });
  it('the test part is kept out, and a gap in a feature leaves no row out', () => {
    expect([learning.length, held.length]).toEqual([90, 30]);
    expect(learning.filter(r => held.includes(r))).toEqual([]);
    const p = fitPipe(d, s, learning);
    expect(pipeFinal(d, s)).toBe(held.filter(r => p.answer(r).said === classOf(d, s, r)).length / 30);
  });
});

describe('a team', () => {
  const answers = teamAnswers(d, team, folds, inner);
  it('answers each learning row once, from models that did not train on it', () => {
    expect(answers.map(a => a.row)).toEqual(learning);
    const f = folds[2], own = team.map(m => fitPipe(d, m, f.train));
    for (const a of answers.filter(x => f.test.includes(x.row))) expect(a.members).toEqual(own.map(p => p.answer(a.row)));
  });
  it('votes, and the mean of the probabilities, which may disagree', () => {
    for (const a of answers) {
      expect(a.hard).toBe(a.members.filter(v => v.said === 1).length >= 2 ? 1 : 0);
      expect(a.soft.p).toBeCloseTo(mean(a.members.map(v => v.p)), 12);
      expect(a.soft.said).toBe(a.soft.p > 0.5 ? 1 : 0);
    }
    expect(answers.some(a => a.hard !== a.soft.said)).toBe(true);
  });
  it('the stack learns from probabilities for rows the members had not seen', () => {
    const f = folds[0], t = fitTeam(d, team, f.train, inner);
    expect(t.meta!.weights).toHaveLength(3);
    // A tree that has seen a row is surer of it: a stack taught on those would trust the tree far more.
    const deep = [s, team[1], signupPipe({ model: { kind: 'tree', depth: 6 } })], meta = fitTeam(d, deep, f.train, inner).meta!;
    expect(meta.weights[2]).toBeLessThan(meta.weights[0]);
    expect(fitTeam(d, team, f.train).meta).toBeUndefined();
    expect(() => saidBy(teamAnswers(d, team, folds)[0], 'stack')).toThrow(/no stack/);
  });
  it('scores members and ways of answering on the same folds', () => {
    team.forEach((m, i) => expect(teamScores(folds, answers, i).folds).toEqual(pipeScores(d, m, folds, 'inside').folds));
    for (const way of TEAM_WAYS) expect(teamScores(folds, answers, way).mean).toBeGreaterThan(0.7);
    expect(() => fitTeam(d, team.slice(0, 2), learning)).toThrow(/odd number/);
  });
});

describe('what a lesson may ask', () => {
  const bad = (over: Partial<PipeSpec>) => pipeProblems(d, signupPipe(over), inner).join();
  it('refuses a pipeline that cannot be made', () => {
    expect(pipeProblems(d, s, inner)).toEqual([]);
    expect(bad({ numbers: ['ahead', 'nope'] })).toMatch(/no column nope/);
    expect(bad({ numbers: ['way'], categories: [] })).toMatch(/number features must be number columns/);
    expect(bad({ numbers: ['ahead', 'ahead'] })).toMatch(/distinct/);
    expect(bad({ categories: ['came'] })).toMatch(/other than the target/);
    expect(bad({ target: 'sky', categories: ['way'] })).toMatch(/two values/);
    expect(bad({ model: { kind: 'knn', k: 4, metric: 'euclidean' } })).toMatch(/odd/);
    expect(bad({ model: { kind: 'knn', k: 75, metric: 'euclidean' } })).toMatch(/fewer than k rows/);
    expect(bad({ model: { kind: 'tree', depth: 7 } })).toMatch(/depth is 1…6/);
    expect(bad({ model: { kind: 'tree', depth: 2, leaf: 0 } })).toMatch(/at least one row/);
    expect(bad({ model: { kind: 'logistic', c: 0 } })).toMatch(/above 0/);
    expect(bad({ keep: 0 })).toMatch(/whole number from 1/);
    expect(bad({ keep: 9 })).toMatch(/fold \d: only 8 columns to keep 9 of/);
    expect(bad({ split: { test: 0, seed: 1 } })).toMatch(/between 0 and 1/);
    expect(pipeProblems(d, s, { kind: 'stratified', k: 60, seed: 1 })).not.toEqual([]);
    const empty: MlDataset = { ...d, recipe: undefined, rows: rowsOf(d).map(r => [r[0], null, ...r.slice(2)]) };
    expect(pipeProblems(empty, s, inner).join()).toMatch(/km has no value to learn from/);
  });
  it('says when rounding could decide an answer', () => {
    expect(pipeDoubt(d, s, folds, 'inside')).toBeUndefined();
    expect(teamDoubt(d, team, folds, teamAnswers(d, team, folds, inner), inner)).toBeUndefined();
    // Two copies of a column go with the target as much: which is kept is the order's doing.
    const twice: MlDataset = { ...d, recipe: undefined, columns: [...d.columns, { id: 'again', label: '同一欄', type: 'number', unit: '天' }], rows: rowsOf(d).map(r => [...r, r[0]]) };
    expect(pipeDoubt(twice, signupPipe({ numbers: ['ahead', 'again'], categories: [], keep: 1 }), folds, 'inside')).toMatch(/go with the target as much/);
    // A deep tree ends in small nodes, where several questions part the rows as well.
    expect(pipeDoubt(d, signupPipe({ model: { kind: 'tree', depth: 5 } }), folds, 'inside')).toMatch(/two questions as pure as each other/);
    // Categories alone: many rows are equally near.
    expect(pipeDoubt(d, signupPipe({ numbers: [], model: { kind: 'knn', k: 7, metric: 'euclidean' } }), folds, 'inside')).toMatch(/as far at the k-th place/);
  });
});
