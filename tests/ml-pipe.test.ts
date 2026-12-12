import { describe, expect, it } from 'vitest';
import { classOf } from '@/lib/ml/classification';
import { columnIndex, rowsOf, type MlDataset } from '@/lib/ml/data';
import { fitPipe, fitTeam, keepDoubt, learn, pipeDoubt, pipeFinal, pipeFolds, pipeParts, pipeProblems, pipeScores, preparedRow, saidBy, teamAnswers, teamDoubt, teamScores, TEAM_WAYS, type PipeSpec } from '@/lib/ml/pipe';
import { mlContentProblems, mlQueryValue, PIPE_VIEWS, type MlQuery, type PipeExplorer } from '@/lib/ml/lesson';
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

describe('what a tree and a team refuse', () => {
  it('a leaf keeps its fewest rows', () => {
    for (const leaf of [8, 15]) {
      const pipe = fitPipe(d, signupPipe({ model: { kind: 'tree', depth: 4, leaf } }), folds[0].train), sizes = new Map<number, number>();
      for (const r of folds[0].train) { const { p } = pipe.answer(r); sizes.set(p, (sizes.get(p) ?? 0) + 1); }
      expect(Math.min(...sizes.values())).toBeGreaterThanOrEqual(leaf);
      expect(sizes.size).toBeGreaterThan(2);
    }
  });
  it('a team with a member whose answer rounding could decide', () => {
    const twice: MlDataset = { ...d, recipe: undefined, columns: [...d.columns, { id: 'late', label: '晚報名', type: 'number' }], rows: rowsOf(d).map(r => [...r, 30 - (r[0] as number)]) };
    const even = [s, s, signupPipe({ numbers: ['ahead', 'late'], categories: [], model: { kind: 'tree', depth: 1 } })], own = pipeFolds(twice, s, 5, 1);
    expect(teamDoubt(twice, even, own, teamAnswers(twice, even, own))).toMatch(/^member 3, fold \d: .*as pure as each other/);
    expect(teamDoubt(d, team, folds, teamAnswers(d, team, folds, inner), inner)).toBeUndefined();
  });
});

describe('the queries', () => {
  const c = chance(), cp = chancePipe(), pipeline = { pipe: s, k: 5, seed: 1 }, picks = { pipe: cp, k: 5, seed: 1 }, crew = { members: team, k: 5, seed: 1, inner: 5 };
  const ask = (q: object, t: MlDataset = d) => mlQueryValue({ dataset: t.id, ...q } as MlQuery, { datasets: [d, c] });
  const value = (q: object, t?: MlDataset) => { const v = ask(q, t); return v.type === 'number' ? v.value : v; };
  it('what a pipeline learned: from a fold, or from every learning row', () => {
    const l = learn(d, s, folds[3].train), all = learn(d, s, learning), km = l.fitted[1] as { fill: number; center: number; spread: number };
    expect((['fill', 'mean', 'sd'] as const).map(what => value({ of: 'pipe-learned', pipeline, fold: 4, column: 'km', what }))).toEqual([km.fill, km.center, km.spread]);
    expect(value({ of: 'pipe-learned', pipeline, fold: 0, column: 'km', what: 'fill' })).toBe((all.fitted[1] as { fill: number }).fill);
    expect([value({ of: 'pipe-columns', pipeline, fold: 4 }), value({ of: 'pipe-columns', pipeline, fold: 1 })]).toEqual([8, 9]);
    const cl = learn(c, cp, pipeFolds(c, cp, 5, 1)[1].train);
    expect(ask({ of: 'pipe-kept', pipeline: picks, fold: 2 }, c)).toEqual({ type: 'set', items: cl.kept.map(j => cl.columns[j].label) });
    expect(value({ of: 'pipe-learned', pipeline: picks, fold: 2, column: 'c3', what: 'strength' }, c)).toBe(cl.strengths![2]);
  });
  it('the scores, inside the folds and before them', () => {
    const own = pipeFolds(c, cp, 5, 1);
    for (const where of ['inside', 'outside'] as const) {
      const scores = pipeScores(c, cp, own, where);
      expect(value({ of: 'pipe-mean', pipeline: picks, where }, c)).toBe(scores.mean);
      expect(value({ of: 'pipe-fold', pipeline: picks, where, fold: 3 }, c)).toBe(scores.folds[2]);
    }
    expect(value({ of: 'pipe-test', pipeline: picks }, c)).toBe(pipeFinal(c, cp));
  });
  it('a team on one row, and over the folds', () => {
    const answers = teamAnswers(d, team, folds, inner), a = answers.find(x => x.hard !== x.soft.said)!, row = a.row + 1;
    expect(value({ of: 'team-votes', team: crew, row })).toBe(a.members.filter(m => m.p > 0.5).length);
    expect(value({ of: 'team-soft', team: crew, row })).toBeCloseTo(mean(a.members.map(m => m.p)), 12);
    expect((['hard', 'soft', 'stack'] as const).map(way => (ask({ of: 'team-says', team: crew, row, way }) as { value: string }).value)).toEqual([a.hard, a.soft.said, a.stack!.said].map(v => ['沒來', '有來'][v]));
    expect([1, 2, 3, 'hard', 'soft', 'stack'].map(who => value({ of: 'team-mean', team: crew, who }))).toEqual([0, 1, 2, 'hard', 'soft', 'stack'].map(w => teamScores(folds, answers, w as number).mean));
  });
  it('refuse a fold, a column, a row or a member that is not there', () => {
    expect(() => ask({ of: 'pipe-columns', pipeline, fold: 6 })).toThrow(/folds are 1…5/);
    expect(() => ask({ of: 'pipe-learned', pipeline, fold: 1, column: 'way', what: 'fill' })).toThrow(/not a number column/);
    expect(() => ask({ of: 'pipe-learned', pipeline, fold: 1, column: 'km', what: 'strength' })).toThrow(/no strength/);
    expect(() => ask({ of: 'team-votes', team: crew, row: held[0] + 1 })).toThrow(/not a learning row/);
    expect(() => ask({ of: 'team-mean', team: crew, who: 4 })).toThrow(/members are 1…3/);
  });
});

describe('the explorer says what is wrong with it', () => {
  const labels = ['甲', '乙', '丙'], x: PipeExplorer = { type: 'pipeline', id: 'x-pipe', title: '流程', description: '試試看。', dataset: d.id, views: [...PIPE_VIEWS], pipe: s, k: 5, seed: 1, team: { members: team.map((pipe, i) => ({ label: labels[i], pipe })), inner: 5 } };
  const added = (patch: Partial<PipeExplorer>) => mlContentProblems({ datasets: [d], explorers: [{ ...x, ...patch }], exercises: [] }).join('\n');
  it('fits, or not', () => {
    expect(added({})).toBe('');
    expect(added({ k: 7 })).toMatch(/k and inner are of/);
    expect(added({ seed: -1 })).toMatch(/seed must be/);
    expect(added({ team: undefined })).toMatch(/has a team exactly when/);
    expect(added({ views: ['steps'] })).toMatch(/has a team exactly when/);
    expect(added({ team: { ...x.team!, members: x.team!.members.slice(1) } })).toMatch(/a team is 3 pipelines/);
    expect(added({ team: { ...x.team!, members: x.team!.members.map(m => ({ ...m, pipe: { ...m.pipe, split: { test: 0.25, seed: 2 } } })) } })).toMatch(/shares the target and the split/);
    expect(added({ pipe: { ...s, keep: 5 } })).toMatch(/keep is of/);
  });
});
