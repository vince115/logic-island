import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DL25 } from '@/content/curriculum/content/DL25';
import { outcome, type ServingExplorer } from '@/lib/ml/deploy';
import { shapeOfRows, type TrainingExplorer } from '@/lib/ml/learn';
import { forward, saysOf } from '@/lib/ml/net';
import type { WindowExplorer } from '@/lib/ml/sequential';
import { arrivals } from '@/lib/ml/serving';
import { drawNet, lowestAt, train, type Example } from '@/lib/ml/train';
import { mostRight, WAYS } from '@/lib/ml/transfer';
import { splitWindows, type SplitSpec } from '@/lib/ml/windows';
import { draw, ends, first, fresh, keepingWins, marks, marksOf, MISS, old, rowsFrom, run as runOn, SIX_TABLES, specRow, STARTS, table, tuneAloneBest, ways, type Marks } from './support/dl25-tables';

/* DL25's prose against the page's own engines (DL6D_CAPSTONE.md §5). The dl-python job runs the programs. */
const text = JSON.stringify(DL25), says = (part: string) => expect(text).toContain(part), row = (...cells: (string | number)[]) => says(JSON.stringify(cells.map(String)));
const x = <T,>(id: string) => DL25.ml!.explorers.find(e => e.id === id) as T;
const curves = x<TrainingExplorer>('dl25-x-curves'), queue = x<ServingExplorer>('dl25-x-queue'), cut = x<WindowExplorer>('dl25-x-cut');
const test: Example[] = draw(301, 160).map(([a, b, s]) => ({ x: [a, b] as number[], t: [+(s === '異常')] })), rows = rowsFrom();

/** The page's trainings, each worked out once. */
const once = <T,>(make: (...of: number[]) => T) => { const done = new Map<string, T>(); return (...of: number[]) => { const key = of.join(); if (!done.has(key)) done.set(key, make(...of)); return done.get(key)!; }; };
const run = once((seed, tuneRate = 0.1) => runOn(seed, tuneRate, rows));
const scratchOf = (decay: number, seed: number, held: readonly Example[]) => { const c = curves.choices; return train(drawNet(shapeOfRows([...curves.columns], c.hidden[0], c.activations[0]), c.inits[0], seed), rows.learned, 'entropy', { rate: c.rates[0], batch: c.batches[0], epochs: c.epochs, seed, ...decay ? { decay } : {} }, held); };
const scratch = once(decay => scratchOf(decay, 1, rows.held));

describe('DL25 says what the page computes', () => {
  it('the tables are the rule\'s, 20 to learn from, 160 to choose by and 160 to test', () => {
    expect(old).toEqual(first(101)); expect(fresh).toEqual(table(201)); expect([old.rows!.length, rows.learned.length, rows.held.length, test.length]).toEqual([200, 20, 160, 160]);
    row('舊馬達', 200, '十年的維修紀錄', '練骨幹'); says('這份資料是從 6 份裡挑出來的');
  });
  it('without a model', () => {
    const trouble = rows.held.filter(r => r.t[0]).length, tested = test.filter(r => r.t[0]).length; expect([trouble, mostRight(rows), tested]).toEqual([44, 116, 43]);
    row('每段都不通知', 116, 44, 0, '44 × 5 ＝ 220'); row('每段都通知', 44, 0, 116, 116); row('每段都通知', 43, 0, 117, 117); row('每段都不通知', 117, 43, 0, 43 * MISS); expect(MISS * trouble).toBe(220);
  });
  it('the hour cut into windows', () => {
    const of = (split: SplitSpec) => splitWindows(cut.series.values.length, { size: cut.sizes[0], ahead: cut.aheads[0], stride: cut.strides[0] }, split), { share, seed, gaps } = cut.split!;
    const [random, time, gap] = [of({ way: 'random', share, seed }), ...gaps.map(g => of({ way: 'time', share, gap: g }))]; expect(gaps).toEqual([0, 6]);
    expect([random.held, random.leaked, time.leaked, time.past, time.held, gap.past, gap.leaked, gap.unused, gap.held]).toEqual([14, 14, 0, 6, 15, 0, 0, 6, 9]);
    says('隨機抽的 14 筆驗證，答案全部在訓練時出現過'); says('還有 6 筆驗證的輸入'); says('代價是有 6 筆兩邊都不用'); says('驗證從 15 筆變成 9 筆');
  });
  it('the four ways, by what is right and by what it costs', () => {
    const own = run(1).on(rows.held); ['直接沿用', '從零開始', '凍結骨幹', '全部微調'].forEach((name, i) => row(name, own[i].right, own[i].miss, own[i].wrong, own[i].cost));
    expect(own.map(m => m.cost)).toEqual([40, 29, 50, 11]); expect(own.map(m => m.right)).toEqual([136, 135, 142, 149]); expect([ways.spec.seed, ...ways.tuneRates]).toEqual([1, 0.1, 0.5]);
  });
  it('weight decay from scratch', () => {
    const all = curves.choices.decays!.map(d => scratch(d)), low = lowestAt(all[0].held);
    all.forEach((e, i) => { const m = marks(e.net, rows.held); row(`λ ＝ ${curves.choices.decays![i]}`, e.losses[600].toFixed(3), e.held[600].toFixed(3), m.right, m.cost); });
    expect([low, all[0].held[low].toFixed(3)]).toEqual([11, '0.332']); says('第 11 輪就到了最低的 0.332，最後是 0.444'); expect(all.slice(1, 3).map(e => lowestAt(e.held))).toEqual([600, 600]); says('驗證損失練到最後還在下降');
    const c = curves.choices, early = train(drawNet(shapeOfRows([...curves.columns], c.hidden[0], c.activations[0]), c.inits[0], 1), rows.learned, 'entropy', { rate: 0.5, batch: 20, epochs: 11, seed: 1 }, rows.held); expect(marks(early.net, rows.held).right).toBe(138); says('當時答對 138 段；練到最後損失變大，答對的反而是 145 段');
  });
  it('the chosen setting, tested once, and where it is wrong', () => {
    const net = run(1, 0.5).at('tune').net, held = marks(net, rows.held), m = marks(net, test); expect(held).toEqual({ right: 152, miss: 0, wrong: 8, cost: 8 }); says('答對 152 段，漏報 0、誤報 8，總代價 8'); row('選到的模型', m.right, m.miss, m.wrong, m.cost); expect(m.cost).toBe(9);
    expect(marks(scratch(0.003).net, test).cost).toBe(9); says('總代價同樣是 9');
    const groups: [string, (a: number) => boolean][] = [['比平常小（低於 −0.67 級）', a => a < -2 / 3], ['和平常差不多', a => Math.abs(a) <= 2 / 3], ['比平常大（高於 0.67 級）', a => a > 2 / 3]];
    const each = groups.map(([name, is]) => { const g = test.filter(r => is(r.x[0])), calm = g.filter(r => !r.t[0]); row(name, calm.length, marks(net, g).wrong); return { share: marks(net, g).wrong / calm.length, trouble: (g.length - calm.length) / g.length }; });
    expect(Math.max(each[0].share, each[0].trouble)).toBeLessThan(Math.min(...each.slice(1).flatMap(g => [g.share, g.trouble])));
    const off = test.filter(r => saysOf(forward(net, r.x).output) !== r.t[0]).map(r => Math.abs(r.x[1] - ((r.x[0] - 0.4) ** 2 - 0.3))); expect([off.length, off.filter(d => d < 0.3).length]).toEqual([9, 8]); says('9 段裡有 8 段離真正的分界不到 0.3 級');
  });
  it('eight choices by 20 rows each', () => {
    const { at } = run(1), picks = Array.from({ length: 8 }, (_, k) => { const costs = WAYS.map(w => marks(at(w).net, rows.held.slice(20 * k, 20 * k + 20)).cost); return { costs, best: WAYS.filter((_, i) => costs[i] === Math.min(...costs)).join('+') }; }), count = (b: string) => picks.filter(p => p.best === b).length;
    expect(['tune', 'asis+tune', 'frozen', 'scratch'].map(count)).toEqual([4, 2, 1, 1]); expect(picks.find(p => p.best === 'frozen')!.costs[2]).toBe(0); says('只有 4 份單獨選到微調，2 份分不出微調和直接沿用，1 份選凍結，1 份選從零開始'); says('它的代價是 0；可是在全部 160 段上，它是最貴的');
  });
  it('answering within 100 ms', () => {
    const of = (most: number, wait: number, seed = queue.seed) => outcome(arrivals(queue.everies[0], queue.count, seed), queue.everies[0], { fixed: queue.costs[0].fixed, each: queue.costs[0].each, most, wait }).measures, ms = (v: number) => `${+v.toFixed(1)} ms`;
    const [one, four, wait] = [of(1, 0), of(4, 0), of(4, 50)]; row('一次 1 段', ms(one.p50), ms(one.p95), '不行'); row('最多 4 段，不等', ms(four.p50), ms(four.p95), '可以'); row('最多 4 段，最多等 50 ms', ms(wait.p50), ms(wait.p95), '可以，但白等了');
    expect(60_000 / 2400).toBe(queue.everies[0]); expect(Math.min(...STARTS.map(s => of(1, 0, s).p95))).toBeGreaterThan(100); expect(Math.max(...STARTS.map(s => of(4, 0, s).p95))).toBeLessThan(47);
  });
});

describe('whatever the start: what the text says of 16 of them', () => {
  // One test a start, so that each has its own time; what the text says of them comes last. Three tables need all 16: the
  // lesson's, its counter-example (碗形 3), and the other one on which tune is the cheapest every time (楔形 3).
  const tuned: number[] = [], plain: number[] = [], full = new Map<string, Marks[]>(['碗形 1', '碗形 3', '楔形 3'].map(name => [name, []])), spec = readFileSync('docs/curriculum/DL6D_CAPSTONE.md', 'utf8').split('\n');
  const own = once(seed => ends(seed, rows, 0.5)), decayed = once(seed => scratchOf(0.003, seed, []).net);
  it('the quick way ends as the page\'s networks do, to the last bit', () => {
    const quick = own(1); for (const w of WAYS) expect(quick.nets[w], w).toEqual(run(1).at(w).net); expect(quick.second).toEqual(run(1, 0.5).at('tune').net); expect(decayed(1)).toEqual(scratch(0.003).net);
  });
  it.each(STARTS)('the lesson\'s table, start %i, and both tuned', seed => {
    const e = own(seed); full.get('碗形 1')!.push(marksOf(e.nets, rows)); tuned.push(marks(e.second!, rows.held).cost); plain.push(marks(decayed(seed), rows.held).cost);
  });
  describe.each(['碗形 3', '楔形 3'])('%s', name => { const of = SIX_TABLES[name](); it.each(STARTS)('start %i', seed => { full.get(name)!.push(marksOf(ends(seed, of).nets, of)); }); });
  // Of the other three, one start against each of the two claims is enough, so the search stops there (TRY_FIRST only saves time: every other start is tried after it). The spec's whole tables are scripts/dl25-tables.ts's.
  const TRY_FIRST: Record<string, number[]> = { '碗形 2': [3], '楔形 1': [6, 13], '楔形 2': [1] };
  const others = Object.keys(SIX_TABLES).filter(name => !full.has(name)), against = new Map<string, number>();
  it.each(others)('%s is neither: some starts are against both', name => {
    const of = SIX_TABLES[name](), seen: Marks[] = []; for (const seed of new Set([...TRY_FIRST[name] ?? [], ...STARTS])) { seen.push(marksOf(ends(seed, of).nets, of)); if (!keepingWins(seen) && seen.some(m => !tuneAloneBest(m, 'cost'))) { against.set(name, seed); break; } }
    expect(against.has(name)).toBe(true);
  });
  it('are so', () => {
    expect(SIX_TABLES['碗形 1']()).toEqual(rows); expect([tuned.length, plain.length, ...[...full.values()].map(t => t.length)]).toEqual([16, 16, 16, 16, 16]); expect([...full.keys(), ...against.keys()].sort()).toEqual(Object.keys(SIX_TABLES).sort()); expect(full.size + against.size).toBe(6);
    expect([tuned, plain].map(l => [Math.min(...l), Math.max(...l)])).toEqual([[7, 14], [7, 18]]); says('微調的代價在 7 到 14 之間，調過的從零開始在 7 到 18 之間');
    const named = (is: (t: Marks[]) => boolean) => [...full].filter(([, t]) => is(t)).map(([name]) => name);
    expect(named(keepingWins)).toEqual(['碗形 1']); says('凍結和微調最差的一次，也比另外兩種最好的一次答對得多，6 份裡只有這一份是這樣');
    expect(named(t => t.every(m => tuneAloneBest(m, 'cost')))).toEqual(['碗形 1', '楔形 3']); says('微調在 16 個起點都最便宜的，6 份裡只有 2 份'); says('微調的代價每一次都最低');
    const other = full.get('碗形 3')!; expect([other.filter(m => m[0].right > m[3].right).length, other.filter(m => m[2].cost < m[3].cost).length]).toEqual([11, 12]); says('直接沿用有 11 次答對得比微調多，凍結骨幹有 12 次比微調便宜');
    for (const [name, t] of full) for (const by of ['right', 'cost'] as const) expect(spec.some(l => l.startsWith(`| ${name} |`) && l.endsWith(specRow(t, by))), `${name} ${by}`).toBe(true);
  });
});

it('the wrong answers are what the mistakes give, and the costs are the marks\'', () => {
  const [split, read, rate, choose] = DL25.ml!.exercises; if (split.kind !== 'table' || read.kind !== 'table' || rate.kind !== 'table' || choose.kind !== 'classify') throw new Error('three tables and a classification');
  const slow = run(1).at('tune'); expect(rate.mistakes[0].answer).toEqual({ most: '116', tune: `${slow.heldRight}`, old: `${slow.oldRight}` }); expect(rate.mistakes[1].answer.old).toBe(`${run(1).at('asis').oldRight}`);
  expect(read.mistakes[0].answer.best).toBe(`${curves.choices.epochs}`);
  const items = choose.items.map(i => { const [right, miss, wrong] = i.text.match(/\d+/g)!.map(Number); expect(right + miss + wrong, i.text).toBe(100); return { cost: MISS * miss + wrong, right, answer: i.answer }; }), least = Math.min(...items.map(i => i.cost));
  expect(items.map(i => i.cost)).toEqual([40, 48, 33, 72, 45]); for (const i of items) expect(i.answer).toBe(i.cost === least ? 0 : i.cost < 70 ? 1 : 2);
});
