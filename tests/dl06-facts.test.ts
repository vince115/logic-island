import { describe, expect, it } from 'vitest';
import { DL06 } from '@/content/curriculum/content/DL06';
import { examplesOf, rightOf, shapeOfRows, type TrainingExplorer } from '@/lib/ml/learn';
import { datasetOf } from '@/lib/ml/lesson';
import { drawNet, train } from '@/lib/ml/train';

/* DL06's prose against the engine: the two explorers' tables. The programs' numbers are their own printed output. */
const ml = DL06.ml!, of = (id: string) => ml.explorers.find(e => e.id === id) as TrainingExplorer, four = (v: number) => Number(v.toFixed(4));
function run(id: string, hidden: number[], rate: number, batch: number, seed = 1) {
  const x = of(id), rows = examplesOf(datasetOf(ml, x.dataset), x), t = train(drawNet(shapeOfRows(['a', 'b'], hidden, 'tanh'), 'xavier', seed), rows, 'entropy', { rate, batch, epochs: x.choices.epochs, seed });
  return { loss: four(t.losses[t.losses.length - 1]), right: rightOf(t.net, rows), most: Math.max(...t.losses), losses: t.losses };
}

describe('DL06 says what the engine computes', () => {
  it('the explorers start where the text does', () => {
    expect([of('dl06-x-lamp').choices, of('dl06-x-trails').choices].map(c => [c.hidden, c.rates, c.batches, c.epochs, c.seed])).toEqual([[[[4], [2], []], [0.5, 0.1], [4], 1000, 1], [[[8], [2], []], [0.5, 0.1, 2], [20, 120, 1], 200, 1]]);
    expect(datasetOf(ml, 'dl06-trails').rows).toHaveLength(120);
  });
  it('the lamp: none, two and four hidden neurons', () => {
    expect([[], [2], [4]].map(h => { const r = run('dl06-x-lamp', h, 0.5, 4); return [r.loss, r.right]; })).toEqual([[0.6931, 3], [0.3498, 2], [0.0038, 4]]);
    // Without a hidden layer the count is luck: another seed, another count, the same loss.
    expect(run('dl06-x-lamp', [], 0.5, 4, 2)).toMatchObject({ loss: 0.6931, right: 1 });
  });
  it('the trails: four settings, their updates and the jumps', () => {
    const rows = [[0.5, 20], [0.5, 120], [0.1, 20], [2, 1]].map(([rate, batch]) => run('dl06-x-trails', [8], rate, batch));
    expect(rows.map(r => [r.loss, r.right])).toEqual([[0.0363, 120], [0.2012, 110], [0.2003, 110], [0.9303, 111]]);
    expect([20, 120, 1].map(batch => 200 * 120 / batch)).toEqual([1200, 200, 24000]);
    expect(Math.max(...rows[3].losses.slice(20)).toFixed(2)).toBe('7.63');
  });
});
