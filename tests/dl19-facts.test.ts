import { describe, expect, it } from 'vitest';
import { DL19 } from '@/content/curriculum/content/DL19';
import { mulberry32 } from '@/lib/llm/prng';
import type { MlDataset } from '@/lib/ml/data';
import { rightOf, transferRows, type TransferExplorer } from '@/lib/ml/learn';
import type { NetSpec } from '@/lib/ml/net';
import { train } from '@/lib/ml/train';
import { mostRight, resultOf, transfer, WAYS, type TransferRows, type Way } from '@/lib/ml/transfer';

/* DL19's prose against the page's own training. The dl-python job runs the programs. */
const text = JSON.stringify(DL19), x = (id: string) => DL19.ml!.explorers.find(e => e.id === id) as TransferExplorer, says = (part: string) => expect(text).toContain(part);
const [old, , dew] = DL19.ml!.datasets, four = x('dl19-x-four'), far = x('dl19-x-far'), fresh = four.tasks[0].data;
/** What each way has right, with the lesson's settings but for what is given. */
const run = (data: MlDataset, { seed = four.spec.seed, size = 20, tuneRate = 0.1 } = {}) => {
  const rows = transferRows(four, old, data, four.held, size), t = transfer(['a', 'b'], { ...four.spec, seed, tuneRate }, rows); t.go(Infinity);
  const of = (w: Way) => resultOf(t, w, rows)!; return { most: mostRight(rows), right: WAYS.map(w => of(w).heldRight), of };
};
/**
 * The same networks from one start, for several tables, in much less time: the backbone learns the old task once (it is the
 * same whatever the new one is), and no validation loss is worked out after every pass, which no step depends on.
 */
type Nets = Record<Way, NetSpec>;
const rowsOf = (data: MlDataset) => transferRows(four, old, data, four.held, 20);
const quickly = (seed: number) => {
  const { spec } = four, first = rowsOf(fresh), t = transfer(['a', 'b'], { ...spec, seed, tuneRate: 0.1 }, { ...first, held: [] }); t.go(spec.before.epochs);
  const backbone = t.backbone.net, { scratch, frozen } = t.ways!, starts = { scratch: scratch.net, joined: frozen.net };
  const learn = (start: NetSpec, { learned }: TransferRows, rate: number, kept = 0) => train(start, learned, 'entropy', { rate, batch: learned.length, epochs: spec.epochs, seed, frozen: kept }).net;
  const tune = (rows: TransferRows, rate = 0.1) => learn(starts.joined, rows, rate);
  return { tune, all: (rows: TransferRows): Nets => ({ asis: backbone, scratch: learn(starts.scratch, rows, spec.rate), frozen: learn(starts.joined, rows, spec.rate, spec.hidden.length), tune: tune(rows) }) };
};
const rightOn = (nets: Nets, { held }: TransferRows) => WAYS.map(w => rightOf(nets[w], held));
const STARTS = Array.from({ length: 16 }, (_, i) => i + 1);

describe('DL19 says what the page computes', () => {
  it('the four ways on the new variety, beside always saying the same', () => {
    const { most, right, of } = run(fresh); expect([most, ...right]).toEqual([129, 141, 127, 143, 150]); expect([of('asis').oldRight, of('tune').oldRight]).toEqual([194, 174]);
    says('160 天裡有 129 天屬於「要處理」'); says('從零開始只對 127 天'); says('就對了 141 天'); says('只重練分類頭是 143 天，全部微調是 150 天'); says('原本的網路對 194 天，微調之後的網路只對 174 天');
    expect([four.spec.seed, four.sizes[0], four.tuneRates[0]]).toEqual([2, 20, 0.1]);
  });
  it('a rate that is too large takes the old layers far away; a small one and a larger one do alike', () => {
    const [own, small, large, huge] = x('dl19-x-rate').tuneRates.map(tuneRate => run(fresh, { tuneRate }).of('tune')); expect(x('dl19-x-rate').tuneRates).toEqual([0.1, 0.02, 2, 10]);
    expect([own, small, large, huge].map(r => r.heldRight)).toEqual([150, 147, 147, 120]); expect([own.moved!, huge.moved!].map(v => v.toFixed(2))).toEqual(['1.60', '26.12']); says('骨幹移動了 1.6，對 150 天。換成 10，骨幹移動了 26.12，只對 120 天'); says('0.02 和 2 都對 147 天');
  });
  it('the task that is unlike: from scratch is better, with 40 days too', () => {
    const { most, right } = run(dew); expect([most, ...right]).toEqual([83, 93, 149, 135, 140]); says('這次從零開始對了 149 天，凍結骨幹 135 天，全部微調 140 天。直接沿用只有 93 天，但及格線是 83');
    const [, scratch, frozen, tune] = run(dew, { size: 40 }).right; expect(scratch).toBeGreaterThan(Math.max(frozen, tune)); expect(far.tasks[0].data).toBe(dew); expect(far.sizes).toEqual([20, 40]);
  });
  it('the old layers are those of the figures: 24, 72 and 9 parameters', () => { const { of } = run(fresh); expect(WAYS.map(w => of(w).learns)).toEqual([0, 105, 9, 105]); expect(2 * 8 + 8 + 8 * 8 + 8 + 8 + 1).toBe(105); });
});

describe('whatever the start: what the text says of 16 of them', () => {
  // One test a start, so that each has its own time; the counts come last.
  const near: number[][] = [], unlike: number[][] = [], rough: number[] = [], again: number[][] = [], dews: number[][][] = [[], []];
  /** Another table by the same rule as one of the lesson's, which the rule gives back from its own seed. */
  const table = (data: MlDataset, seed: number, well: (a: number, b: number) => boolean): MlDataset => { const u = mulberry32(seed); return { ...data, rows: Array.from({ length: 200 }, () => { const [a, b] = [u(), u()].map(v => Math.round((v * 4 - 2) * 100) / 100); return [a, b, well(a, b) ? '正常' : '要處理']; }) }; };
  const round = (a: number, b: number) => (a - 0.5) ** 2 + (b + 0.5) ** 2 < 1.2, slope = (a: number, b: number) => a > b, other = table(fresh, 193, round), others = [193, 191].map(seed => table(dew, seed, slope));
  it('the rules are the lesson\'s', () => { expect(table(fresh, 192, round)).toEqual(fresh); expect(table(dew, 192, slope)).toEqual(dew); });
  const [theNew, theDew, anotherNew, ...otherDews] = [fresh, dew, other, ...others].map(rowsOf);
  it('the quick way ends as the page\'s networks do, to the last bit', () => {
    const own = quickly(1); for (const [data, rows] of [[fresh, theNew], [dew, theDew]] as const) { const page = run(data, { seed: 1 }), nets = own.all(rows); for (const w of WAYS) expect(nets[w], w).toEqual(page.of(w).net); expect(rightOn(nets, rows)).toEqual(page.right); }
  });
  it('and at the larger rate', () => {
    expect(quickly(1).tune(theNew, 10)).toEqual(run(fresh, { seed: 1, tuneRate: 10 }).of('tune').net);
  });
  it.each(STARTS)('start %i, the new variety at two rates, the dew, and other tables of both', seed => {
    const own = quickly(seed), at = (rows: TransferRows) => rightOn(own.all(rows), rows);
    near.push(at(theNew)); rough.push(rightOf(own.tune(theNew, 10), theNew.held)); unlike.push(at(theDew)); again.push(at(anotherNew)); otherDews.forEach((rows, i) => dews[i].push(at(rows)));
  });
  it('are so', () => {
    const wins = (list: number[][], a: number, b: number) => list.filter(r => r[a] > r[b]).length; expect([near, unlike, rough, again, ...dews].map(l => l.length)).toEqual([16, 16, 16, 16, 16, 16]);
    expect([0, 1, 2].map(b => wins(near, 3, b))).toEqual([16, 16, 16]); says('換 16 個不同的起點再比，微調每一次都勝過另外三種'); expect([wins(unlike, 3, 1), wins(unlike, 2, 1)]).toEqual([1, 0]); says('微調只贏了從零開始 1 次，凍結一次都沒贏');
    expect(rough.filter((v, i) => v > near[i][1]).length).toBe(2); says('這樣的微調只有 2 次勝過從零開始'); expect([wins(again, 2, 1), wins(again, 3, 1)]).toEqual([2, 15]); says('凍結骨幹 16 次裡只有 2 次勝過從零開始，微調則是 15 次'); expect(dews.map(d => wins(d, 3, 1))).toEqual([1, 13]); says('一批裡微調也只贏 1 次，另一批卻贏了 13 次');
  });
});
it('the wrong answers are what the mistakes give', () => {
  const [count, read] = DL19.ml!.exercises, { most, right, of } = run(fresh); if (count.kind !== 'table' || read.kind !== 'table') throw new Error('tables');
  expect(count.mistakes[0].answer).toEqual({ scratch: `${2 * 8 + 8 * 8 + 8}`, frozen: '8', tune: `${2 * 8 + 8 * 8 + 8}` });
  expect(read.mistakes.map(m => m.answer)).toEqual([{ most: `${most}`, asis: `${right[0]}`, tune: `${right[3]}`, old: `${of('asis').oldRight}` }, { most: `${160 - most}`, asis: `${right[0]}`, tune: `${right[3]}`, old: `${of('tune').oldRight}` }]);
});
