import { describe, expect, it } from 'vitest';
import { GEN11 } from '@/content/curriculum/content/GEN11';
import { callsOf, controlledEnds, tally, type ControlExplorer, type StagesExplorer } from '@/lib/ml/assemble';
import { tableAt, textOf } from './support/lesson-facts';

/* GEN11's prose and tables, worked out again by the engine the page runs. */
const [stages, both, conflict] = GEN11.ml!.explorers as [StagesExplorer, ControlExplorer, ControlExplorer], prose = textOf(GEN11);
const count = (x: ControlExplorer, weights: number[], seed = 1) => tally(x.traits, controlledEnds(x, weights, seed));

describe('GEN11', () => {
  it('counts the runs of the control branch and of the network', () => {
    const runs = (maps: number) => [2, 3].map(i => callsOf(stages.stages[i], { width: 512, height: 512, steps: 20, maps }));
    expect([runs(1), runs(3)]).toEqual([[20, 20], [60, 20]]); expect(prose).toContain('控制分支執行 20 次；三張就是 60 次，去雜訊網路還是 20 次'); expect(stages.stages[stages.heavy].label).toBe('控制分支');
  });
  it('has the table of weights, and names what each condition asks for', () => {
    expect(tableAt(GEN11, 'gen11-weights', 0)).toEqual([0, 0.25, 0.5, 0.75, 1].map(w => { const [pose, style] = count(both, [w, 1]); return [String(w), ...pose.map(String), String(style[0])]; }));
    expect(both.conditions.map(c => both.traits[c.trait].values[c.value])).toEqual(['跑', '水彩']);
  });
  it('has the table of two conditions that disagree', () => {
    expect(tableAt(GEN11, 'gen11-conflict', 0)).toEqual([[1, 0], [0, 1], [1, 1], [1, 0.5]].map(w => [...w.map(String), ...count(conflict, w)[0].map(String)]));
  });
  it.each([1, 100, 200, 300, 400])('from seed %i: the pose\'s weight leaves the style alone, and a conflict ends where nobody asked', seed => {
    const runs = [0, 0.25, 0.5, 0.75, 1].map(w => count(both, [w, 1], seed)), run = runs.map(r => r[0][2]);
    for (const r of runs) expect(r[1]).toEqual(runs[0][1]);
    for (let i = 1; i < run.length; i++) expect(run[i]).toBeGreaterThan(run[i - 1]);
    expect(count(conflict, [1, 1], seed)[0]).toEqual([0, 60, 0]);
  });
});
