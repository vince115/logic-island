import { describe, expect, it } from 'vitest';
import { DL12 } from '@/content/curriculum/content/DL12';
import { examplesOf, partsOf, rightOf, shapeOfRows, type NormExplorer, type TrainingExplorer } from '@/lib/ml/learn';
import { normalized } from '@/lib/ml/norm';
import { drawNet, lowestAt, train, type TrainSpec } from '@/lib/ml/train';

/* DL12's prose against the page's own training and the programs' printed output. The dl-python job runs the programs. */
const ml = DL12.ml!, text = JSON.stringify(DL12.sections), output = (id: string) => DL12.examples.find(e => e.id === id)!.output!;
const x = (id: string) => ml.explorers.find(e => e.id === id) as TrainingExplorer;
const rowsOf = (section: string) => DL12.sections.find(s => s.id === section)!.blocks.flatMap(b => b.type === 'table' ? b.rows : []);
const own = x('dl12-x-decay'), all = examplesOf(ml.datasets[0], own), parts = partsOf(all.length, own.held), rows = parts.learned.map(i => all[i]), held = parts.held.map(i => all[i]);
/** The explorers' training with one thing changed. With a patience the network of the best pass is the one used. */
const trained = (more: Partial<TrainSpec> = {}, weights = own.choices.seed) => {
  const c = own.choices, t = train(drawNet(shapeOfRows(['a', 'b'], c.hidden[0], c.activations[0]), c.inits[0], weights), rows, 'entropy', { rate: c.rates[0], batch: c.batches[0], epochs: c.epochs, seed: weights, ...more }, held);
  const last = t.held.length - 1, pass = more.patience ? t.best.pass : last, net = more.patience ? t.best.net : t.net;
  return { last, pass, best: lowestAt(t.held), lowest: Math.min(...t.held), loss: t.losses[pass], heldLoss: t.held[pass], right: rightOf(net, rows), heldRight: rightOf(net, held) };
};
const three = (v: number) => v.toFixed(3);

describe('DL12 says what the page computes', () => {
  it('the three explorers train the same network on the same 30 nights, and differ in one choice', () => {
    expect([rows.length, held.length]).toEqual([30, 90]);
    const bare = ({ choices: { decays, dropouts, patiences, ...c }, held: h, columns }: TrainingExplorer) => { expect([decays, dropouts, patiences].filter(Boolean)).toHaveLength(1); return { c, h, columns }; };
    for (const id of ['dl12-x-dropout', 'dl12-x-stop']) expect(bare(x(id))).toEqual(bare(own));
  });
  it('nothing added: the validation loss is lowest at pass 117 and rises from there', () => {
    const t = trained(); expect([t.best, t.right, t.heldRight]).toEqual([117, 29, 74]); expect([t.loss, t.lowest, t.heldLoss].map(three)).toEqual(['0.076', '0.357', '0.478']);
    for (const said of ['降到 0.076', '對了 29 個', '第 117 輪降到最低的 0.357', '第 600 輪是 0.478，90 個晚上對 74 個']) expect(text).toContain(said);
  });
  it('the table of weight decays', () => { expect(rowsOf('dl12-decay').map(r => r.slice(1))).toEqual(x('dl12-x-decay').choices.decays!.map(decay => { const t = trained({ decay }); return [three(t.loss), three(t.heldLoss), String(t.heldRight)]; })); });
  it('the table of dropouts, the lowest validation loss of the lesson among them', () => {
    const found = x('dl12-x-dropout').choices.dropouts!.map(dropout => trained({ dropout })); expect(rowsOf('dl12-dropout').map(r => r.slice(1))).toEqual(found.map(t => [three(t.loss), three(t.heldLoss), String(t.heldRight)]));
    expect(found[1].heldLoss).toBeLessThan(Math.min(...[0.003, 0.03, 0.3].map(decay => trained({ decay }).heldLoss), trained({ patience: 50 }).heldLoss));
  });
  it('a patience of 20 passes stops too early, one of 50 does not', () => {
    const [long, short] = [50, 20].map(patience => trained({ patience })); expect([long.last, long.pass, short.last, short.pass, long.heldRight]).toEqual([167, 117, 26, 6, 71]); expect([long.heldLoss, short.heldLoss].map(three)).toEqual(['0.357', '0.420']);
    for (const said of ['第 167 輪停下，用的是第 117 輪的權重，驗證損失 0.357', '第 26 輪就停了', '留下的是第 6 輪，驗證損失 0.420', '對了 71 個']) expect(text).toContain(said);
  });
  it.each([['什麼都不加 ', {}, '0.460'], ['權重衰減 0.003 是 ', { decay: 0.003 }, '0.340'], ['耐心 50 輪是 ', { patience: 50 }, '0.334'], ['dropout 0.2 是 ', { dropout: 0.2 }, '0.322']])('over six draws of the first weights: %s', (said, more, mean) => {
    expect(three([1, 2, 3, 4, 5, 6].reduce((sum, seed) => sum + trained(more, seed).heldLoss, 0) / 6)).toBe(mean); expect(text).toContain(said + mean);
  });
  it('one changed night moves the first by its column and not by its row', () => {
    const own4 = (ml.explorers.find(e => e.id === 'dl12-x-norm') as NormExplorer).rows.map(r => r.values), changed = own4.map((r, i) => i === 3 ? [-4, ...r.slice(1)] : r);
    expect([normalized(own4, 'columns').out[0][0], normalized(changed, 'columns').out[0][0]].map(v => Number(v.toFixed(3)))).toEqual([-1, 0]); expect(normalized(changed, 'rows').out[0]).toEqual(normalized(own4, 'rows').out[0]); expect(text).toContain('從 8 改成 −4');
  });
  it('the programs: what the prose quotes is what they print', () => {
    expect(output('dl12-e-decay').split('\n').map(l => l.slice(l.indexOf('[')))).toEqual(['[2.0, -4.0, 0.5]', '[1.9, -3.8, 0.45]', '[1.9, -3.8, 0.5]']); expect(text).toContain('0.5 變成 0.45'); expect(text).toContain('一步縮小 5%');
    expect(output('dl12-e-drop')).toContain('[0.0, 1.25]'); expect(text).toContain('1.25 倍');
    const [full, kept] = output('dl12-e-stop').split('\n').map(l => l.match(/[\d.]+/g)!.map(Number)); expect(kept[0]).toBeLessThan(full[0]); expect(kept[1]).toBeGreaterThan(full[1]); expect(kept[2]).toBeLessThan(full[2]);
    expect(output('dl12-e-augment')).toMatch(/原本的照片 \| 訓練照片全對: True \| .*: False\n隨機移一格 \| 訓練照片全對: False \| .*: True$/);
  });
});
