import { describe, expect, it } from 'vitest';
import { DL21 } from '@/content/curriculum/content/DL21';
import { accumulated, comparedWith, rateAt, resumed, type Kept, type Share } from '@/lib/ml/checkpoint';
import { keptRows, shapeOfRows, type CheckpointExplorer, type TrainingExplorer } from '@/lib/ml/learn';
import { forward, saysOf } from '@/lib/ml/net';
import { drawNet, meanGradient, train } from '@/lib/ml/train';

/* DL21's prose against the page's own training. The dl-python job runs the programs. The page shows four digits, the text two. */
const two = (v: number) => v.toFixed(2);
const text = JSON.stringify(DL21), ml = DL21.ml!, says = (part: string) => expect(text).toContain(part), STARTS = Array.from({ length: 16 }, (_, i) => i + 1);
const stop = ml.explorers.find(e => e.id === 'dl21-x-stop') as CheckpointExplorer, parts = ml.explorers.find(e => e.id === 'dl21-x-share') as CheckpointExplorer, again = ml.explorers.find(e => e.id === 'dl21-x-seed') as TrainingExplorer;
const rows = keptRows(stop, ml.datasets[0], stop.held), net = (seed: number) => drawNet(shapeOfRows(['a', 'b'], stop.hidden, stop.activation), 'xavier', seed);
const ALL: Kept = { optim: true, sched: true, rng: true }, NONE: Kept = { optim: false, sched: false, rng: false }, run = (cut: number, kept: Kept, seed = 1) => resumed(net(seed), rows, { ...stop.spec, seed }, cut, kept);

it('another seed: the losses between 0.26 and 0.30, 22 of 24 right each time', () => {
  const { rates, batches, epochs, seed } = again.choices, ends = STARTS.map(seed => { const t = train(net(seed), rows.learned, 'entropy', { rate: rates[0], batch: batches[0], epochs, seed }, rows.held); t.go(Infinity); return { loss: t.held[epochs], right: rows.held.filter(r => saysOf(forward(t.net, r.x).output) === r.t[0]).length }; });
  expect([seed, again.choices.hidden, again.choices.activations, again.choices.inits]).toEqual([1, [stop.hidden], [stop.activation], ['xavier']]); expect(two(ends[0].loss)).toBe('0.27'); says('種子 1 的驗證損失是 0.27');
  expect([Math.min(...ends.map(e => e.loss)), Math.max(...ends.map(e => e.loss))].map(two)).toEqual(['0.26', '0.30']); says('最低 0.26，最高 0.30'); expect(new Set(ends.map(e => e.right))).toEqual(new Set([22])); expect(rows.held).toHaveLength(24); says('24 個驗證的清晨卻每次都對 22 個');
});
describe('a training that stopped', () => {
  it('with the weights alone: other from pass 16, by up to 0.45, and by luck a little better', () => {
    expect([stop.cuts[0], stop.spec.rate, stop.spec.half, stop.spec.epochs]).toEqual([15, 0.2, 10, 30]); const r = run(15, NONE);
    expect([r.first, two(r.gap), two(r.again[30]), two(r.whole[30])]).toEqual([16, '0.45', '0.25', '0.27']); says('從第 16 輪起，兩邊就不同了，練完 30 輪，權重最多差 0.45'); says('最後的驗證損失是 0.25，比沒中斷的 0.27 還低');
  });
  it('with everything: the very same, from 16 seeds and at every stop', () => { for (const seed of STARTS) for (const cut of stop.cuts) { const r = run(cut, ALL, seed); expect([r.first, r.gap]).toEqual([0, 0]); expect(r.again).toEqual(r.whole); } });
  it('any one thing left out shows, from every seed', () => { for (const seed of STARTS) for (const part of ['optim', 'sched', 'rng'] as const) expect(run(15, { ...ALL, [part]: false }, seed).first, `${seed} ${part}`).toBe(16); });
  it('the weights alone: better from some seeds, worse from others (no count in the text, and room for rounding here)', () => {
    const better = STARTS.filter(seed => { const r = run(15, NONE, seed); return r.again[30] < r.whole[30]; }).length; expect(better).toBeGreaterThanOrEqual(4); expect(better).toBeLessThanOrEqual(12); says('換 16 個種子來看，有的變好，有的變差');
  });
  it('stopped after pass 5 without the schedule, nothing shows before pass 11, whatever the seed', () => {
    for (const seed of STARTS) expect(run(5, { ...ALL, sched: false }, seed).first).toBe(11); expect([0, 9, 10].map(p => rateAt(stop.spec, p))).toEqual([0.2, 0.2, 0.1]); says('第 6 到第 10 輪全都相同，到第 11 輪才分開');
  });
});
it('the parts of a batch: three times too long, a tenth off, and right by rows', () => {
  const of = (batch: number, size: number, share: Share, seed = 1) => { const list = rows.learned.slice(0, batch); return comparedWith(meanGradient(net(seed), list, 'entropy'), accumulated(net(seed), list, size, share)); };
  expect(of(12, 4, 'none').times).toBeCloseTo(3, 9); says('梯度是 3 倍'); expect(two(of(10, 4, 'parts').off)).toBe('0.10'); says('除以份數就不對了，差了 10%'); expect([parts.parts!.batches, parts.parts!.sizes]).toEqual([[12, 10], [4, 5]]);
  for (const seed of STARTS) for (const batch of [12, 10]) for (const size of [4, 5]) { expect(of(batch, size, 'rows', seed).off).toBeLessThan(1e-9); if (batch % size === 0) expect(of(batch, size, 'parts', seed).off).toBeLessThan(1e-9); else expect(of(batch, size, 'parts', seed).off).toBeGreaterThan(0.01); }
});
it('names the six things to take up again, and what the explorer\'s random state stands for', () => {
  for (const part of ['模型的權重', '最佳化器的狀態', '排程的狀態', '訓練進度', '亂數的狀態', '讀資料的順序']) says(`["${part}",`); says('「亂數的狀態」影響的就只有讀資料的順序');
  // Here it can be nothing else: the first weights are drawn already, and without the state the next passes read other rows.
  for (const seed of STARTS) expect(run(15, { ...ALL, rng: false }, seed).first).toBe(16);
});
it('the wrong answers are what the mistakes give', () => {
  const [first, times] = ml.exercises; if (first.kind !== 'table' || times.kind !== 'table') throw new Error('tables');
  // The second counts from the pass that ended with the checkpoint, one too early; the first takes a lost order for a lost schedule.
  expect(first.mistakes[0].answer.late).toBe(String(run(5, { ...ALL, rng: false }).first)); expect([first.mistakes[1].answer.none, first.mistakes[1].answer.order]).toEqual([run(15, NONE).first - 1, run(5, { ...ALL, rng: false }).first - 1].map(String));
  expect(times.mistakes[0].answer.sum).toBe('4'); expect(Math.ceil(12 / 4)).toBe(3); expect(Math.ceil(10 / 4)).toBe(3);
});
