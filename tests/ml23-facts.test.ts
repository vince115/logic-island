import { describe, expect, it } from 'vitest';
import { ML23 } from '@/content/curriculum/content/ML23';
import { columnIndex, rowsOf, type MlDataset } from '@/lib/ml/data';
import { datasetOf, type PipeExplorer } from '@/lib/ml/lesson';
import { fitPipe, learn, pipeFinal, pipeFolds, pipeParts, pipeProblems, pipeScores, teamAnswers, teamScores, type PipeSpec } from '@/lib/ml/pipe';

/* ML23's prose against the engine: the numbers its tables and sentences quote. The exercises' answers are recomputed by mlContentProblems. */
const ml = ML23.ml!, explorer = (id: string) => ml.explorers.find(e => e.id === id) as PipeExplorer;
const talk = datasetOf(ml, 'ml23-talk'), draw = datasetOf(ml, 'ml23-draw'), coming = explorer('ml23-x-steps').pipe, lucky = explorer('ml23-x-leak').pipe, { members, inner } = explorer('ml23-x-team').team!;
const text = (v: number | undefined) => v!.toFixed(3), folds = (d: MlDataset, p: PipeSpec) => pipeFolds(d, p, 5, 1);
const way = (r: number) => rowsOf(talk)[r][columnIndex(talk, 'way')];

describe('ML23 says what the engine computes', () => {
  it('the steps: the fills, the widths and the party no training row of fold 4 has', () => {
    const { learning, held } = pipeParts(talk, coming), f = folds(talk, coming), l = f.map(x => learn(talk, coming, x.train)), km = (i: number) => l[i].fitted[1] as { fill: number; center: number };
    expect([learning.length, held.length, f[0].train.length]).toEqual([90, 30, 72]);
    expect([km(0).fill, km(3).fill].map(v => v.toFixed(1))).toEqual(['7.1', '6.8']);
    expect(l.map(x => x.columns.length)).toEqual([9, 9, 9, 8, 9]);
    expect(learning.filter(r => way(r) === '團體')).toHaveLength(2);
    expect(learning.filter(r => way(r) === '團體').every(r => f[3].test.includes(r))).toBe(true);
    const row = fitPipe(talk, coming, f[3].train).answer(2);
    expect([way(2), text(row.p), row.said, rowsOf(talk)[2][5]]).toEqual(['團體', '0.184', 0, '沒來']);
  });
  it('the sign-ups: learning the fill and the scale before the folds changes no fold', () => {
    const f = folds(talk, coming), inside = pipeScores(talk, coming, f, 'inside'), outside = pipeScores(talk, coming, f, 'outside');
    expect([text(inside.mean), text(outside.mean)]).toEqual(['0.822', '0.822']);
    expect(inside.folds).toEqual(outside.folds);
  });
  it('the draw: the choice outside, inside, on the test part, and the columns moving', () => {
    const f = folds(draw, lucky), inside = pipeScores(draw, lucky, f, 'inside'), outside = pipeScores(draw, lucky, f, 'outside');
    expect([draw.columns.length - 1, rowsOf(draw).length, pipeParts(draw, lucky).learning.length, lucky.keep]).toEqual([11, 40, 30, 2]);
    expect([inside.mean, outside.mean, pipeFinal(draw, lucky)].map(text)).toEqual(['0.533', '0.700', '0.500']);
    expect(new Set(inside.learned.map(l => l.kept.join())).size).toBe(3);
  });
  it('two hundred draws on average', () => {
    const sums = [0, 0, 0]; let n = 0;
    for (let seed = 1; n < 200; seed++) {
      const d: MlDataset = { ...draw, recipe: { ...draw.recipe!, seed } };
      if (pipeProblems(d, lucky, { kind: 'stratified', k: 5, seed: 1 }).length) continue;
      const f = folds(d, lucky); n++;
      [pipeScores(d, lucky, f, 'outside').mean!, pipeScores(d, lucky, f, 'inside').mean!, pipeFinal(d, lucky)!].forEach((v, i) => { sums[i] += v / 200; });
    }
    expect(sums.map(text)).toEqual(['0.641', '0.511', '0.504']);
  });
  it('the team: who says what on rows 44 and 92, and no gain over the best model', () => {
    const f = folds(talk, coming), answers = teamAnswers(talk, members.map(m => m.pipe), f, { kind: 'stratified', k: inner, seed: 1 }), at = (row: number) => answers.find(a => a.row === row - 1)!;
    expect(answers.filter(a => new Set(a.members.map(m => m.said)).size === 1)).toHaveLength(65);
    expect(answers.filter(a => a.members.every(m => m.said !== a.y))).toHaveLength(8);
    expect([0, 1, 2, 'hard', 'soft', 'stack'].map(w => text(teamScores(f, answers, w as 0 | 'hard').mean))).toEqual(['0.822', '0.722', '0.811', '0.811', '0.822', '0.822']);
    const a = at(44), b = at(92);
    expect([a.members.map(m => m.said), a.members[2].p.toFixed(2), a.hard, a.soft.p.toFixed(2), a.soft.said, a.y]).toEqual([[0, 0, 1], '0.91', 0, '0.52', 1, 1]);
    expect([b.members.map(m => m.said), b.members[2].p.toFixed(2), b.hard, b.soft.p.toFixed(2), b.soft.said, b.y]).toEqual([[1, 1, 0], '0.29', 1, '0.46', 0, 1]);
  });
});
