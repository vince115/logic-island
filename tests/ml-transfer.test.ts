import { describe, expect, it } from 'vitest';
import { mulberry32 } from '@/lib/llm/prng';
import { forward, parameterCount } from '@/lib/ml/net';
import { train, type Example } from '@/lib/ml/train';
import { mostRight, resultOf, transfer, WAYS, type TransferRows, type TransferSpec } from '@/lib/ml/transfer';

/* ENG-DL7 (docs/curriculum/DL6A_TRANSFER_WINDOWS_ENGINE.md §2.1): four ways to use what a network has learned. */
type Rule = (x: number, y: number) => boolean;
const disc = (a: number, b: number): Rule => (x, y) => (x - a) * (x - a) + (y - b) * (y - b) < 1.2;
const rows = (n: number, rule: Rule, next: () => number): Example[] => Array.from({ length: n }, () => { const x = [next() * 4 - 2, next() * 4 - 2]; return { x, t: [+rule(x[0], x[1])] }; });
const data = (seed: number): TransferRows => { const next = mulberry32(seed); return { source: rows(200, disc(0, 0), next), learned: rows(20, disc(0.5, -0.5), next), held: rows(160, disc(0.5, -0.5), next) }; };
const spec = (seed: number, more: Partial<TransferSpec> = {}): TransferSpec => ({ hidden: [8, 8], activation: 'tanh', before: { rate: 0.3, batch: 20, epochs: 150 }, rate: 0.1, tuneRate: 0.1, epochs: 300, seed, ...more });
const ended = (s: TransferSpec, d: TransferRows) => { const t = transfer(['a', 'b'], s, d); t.go(Infinity); return t; };

describe('transfer', () => {
  const d = data(1), t = ended(spec(1), d), of = (way: typeof WAYS[number]) => resultOf(t, way, d)!;
  it('learns the old task first, as train does, then the three ways from the same new weights', () => {
    const go = transfer(['a', 'b'], spec(1), d); go.go(149); expect([go.ways, go.done, resultOf(go, 'tune', d)]).toEqual([undefined, false, undefined]); expect(resultOf(go, 'asis', d)).toBeDefined(); go.go(1); expect(go.ways).toBeDefined();
    go.go(899); expect(go.done).toBe(false); go.go(1); expect(go.done).toBe(true); for (const way of ['scratch', 'frozen', 'tune'] as const) { expect(go.ways![way].net).toEqual(t.ways![way].net); expect(go.ways![way].losses).toHaveLength(301); }
    expect(t.backbone.net).toEqual(train(transfer(['a', 'b'], spec(1), d).backbone.net, d.source, 'entropy', { rate: 0.3, batch: 20, epochs: 150, seed: 1 }).net);
    // Frozen and tuned start at the same loss; the last layer is the one a network from scratch starts with.
    expect(t.ways!.frozen.losses[0]).toBe(t.ways!.tune.losses[0]); expect(transferStart('frozen').layers[2]).toEqual(transferStart('scratch').layers[2]); expect(transferStart('frozen').layers.slice(0, 2)).toEqual(t.backbone.net.layers.slice(0, 2));
  });
  const transferStart = (way: 'scratch' | 'frozen') => { const s = transfer(['a', 'b'], spec(1), d); s.go(150); return s.ways![way].net; };
  it('counts what learns, and how far the old layers moved: not at all as it is or frozen', () => {
    const all = parameterCount(t.backbone.net); expect([of('asis').learns, of('scratch').learns, of('frozen').learns, of('tune').learns]).toEqual([0, all, 9, all]); expect(all).toBe(3 * 8 + 9 * 8 + 9);
    expect([of('asis').moved, of('frozen').moved, of('scratch').moved]).toEqual([0, 0, undefined]); expect(of('tune').moved).toBeGreaterThan(0.1); expect(of('frozen').net.layers.slice(0, 2)).toEqual(t.backbone.net.layers.slice(0, 2));
  });
  it('counts the rows right, and those of always saying what most learned rows are', () => {
    const right = (list: Example[], way: typeof WAYS[number]) => list.filter(r => +(forward(of(way).net, r.x).output[0] > 0.5) === r.t[0]).length;
    for (const way of WAYS) expect([of(way).heldRight, of(way).oldRight]).toEqual([right(d.held, way), right(d.source, way)]);
    const ones = (list: Example[]) => list.filter(r => r.t[0]).length, most = ones(d.learned) > 10 ? ones(d.held) : 160 - ones(d.held); expect(mostRight(d)).toBe(most); expect(mostRight({ learned: [{ x: [0, 0], t: [0] }, { x: [0, 0], t: [1] }], held: d.held })).toBe(160 - ones(d.held));
  });
  it('needs a layer to keep', () => { expect(() => transfer(['a', 'b'], spec(1, { hidden: [] }), d)).toThrow('a hidden layer'); });
});
