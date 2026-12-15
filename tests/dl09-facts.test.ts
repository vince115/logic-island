import { describe, expect, it } from 'vitest';
import { DL09 } from '@/content/curriculum/content/DL09';
import { examplesOf, partsOf, rightOf, shapeOfRows, type TrainingExplorer } from '@/lib/ml/learn';
import { drawNet, lowestAt, train } from '@/lib/ml/train';

/* DL09's prose against the page's own training and the programs' printed output. The dl-python job runs the programs. */
const ml = DL09.ml!, [kiln] = ml.datasets, text = JSON.stringify(DL09.sections), output = (id: string) => DL09.examples.find(e => e.id === id)!.output!;
/** An explorer as it opens, trained to the end. */
const trained = (id: string) => {
  const x = ml.explorers.find(e => e.id === id) as TrainingExplorer, c = x.choices, all = examplesOf(kiln, x), parts = partsOf(all.length, x.held);
  const rows = parts.learned.map(i => all[i]), held = parts.held.map(i => all[i]);
  const t = train(drawNet(shapeOfRows(['a', 'b'], c.hidden[0], c.activations[0]), c.inits[0], c.seed), rows, 'entropy', { rate: c.rates[0], batch: c.batches[0], epochs: c.epochs, seed: c.seed }, held);
  return { t, right: rightOf(t.net, rows), heldRight: rightOf(t.net, held), best: lowestAt(t.held), sizes: [rows.length, held.length] };
};

describe('DL09 says what the page computes', () => {
  it('120 pieces: 108 right with 8 hidden neurons, and a straight line does not do', () => {
    const { right, sizes } = trained('dl09-x-first'); expect([right, ...sizes]).toEqual([108, 120, 0]); expect(text).toContain('120 件裡對了 108 件'); expect(text).toContain('剛好也是 108'); expect(output('dl09-e-loop')).toMatch(/epoch 300: .* 108 of 120 right$/);
    const x = ml.explorers.find(e => e.id === 'dl09-x-first') as TrainingExplorer, rows = examplesOf(kiln, x), c = x.choices;
    const line = train(drawNet(shapeOfRows(['a', 'b'], [], 'tanh'), 'xavier', c.seed), rows, 'entropy', { rate: 0.3, batch: 20, epochs: c.epochs, seed: c.seed });
    expect(rightOf(line.net, rows)).toBeLessThan(75);
  });
  it('40 rows kept back: the lowest validation loss at pass 90, and the training loss still falling', () => {
    const { t, best, sizes } = trained('dl09-x-held');
    expect([best, ...sizes]).toEqual([90, 80, 40]); expect([t.losses[300], t.held[90], t.held[300]].map(v => v.toFixed(3))).toEqual(['0.134', '0.275', '0.319']); expect(t.losses[300]).toBeLessThan(t.losses[250]);
    for (const said of ['訓練損失是 0.134', '第 90 輪的 0.275', '升回 0.319']) expect(text).toContain(said);
  });
  it('30 rows to learn from: all right, and the validation loss twice its lowest', () => {
    const { t, best, right, heldRight, sizes } = trained('dl09-x-few');
    expect([best, right, heldRight, ...sizes]).toEqual([102, 30, 68, 30, 90]); expect([t.losses[600], t.held[102], t.held[600]].map(v => v.toFixed(3))).toEqual(['0.011', '0.438', '0.883']); expect(t.held[600] / t.held[102]).toBeCloseTo(2, 1);
    for (const said of ['損失只剩 0.011', '只對了 68 件', '第 102 輪的 0.438', '升到 0.883']) expect(text).toContain(said);
  });
  it('the programs: what the prose quotes is what they print', () => {
    expect(output('dl09-e-module')).toContain('parameters: 33'); expect(output('dl09-e-forget')).toMatch(/no backward +loss (\S+) -> \1\nno step +loss \1 -> \1\n/);
    const full = output('dl09-e-full'); for (const line of ['epoch 600: train 0.122, valid 0.524, 78 of 90 right', 'best epoch 142: valid 0.275, 81 of 90 right']) expect(full.split('\n')).toContain(line);
    for (const said of ['降到 0.122', '第 142 輪', '對了 78 件', '對 81 件', '從 0.524 回到 0.275', `多練的 ${600 - 142} 輪`]) expect(text).toContain(said);
    const loss = (name: string) => Number(new RegExp(`^${name} +loss \\S+ -> (\\S+)$`, 'm').exec(output('dl09-e-forget'))![1]); expect(loss('no zero_grad')).toBeLessThan(loss('all five lines'));
  });
});
