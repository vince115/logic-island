import { DL25 } from '@/content/curriculum/content/DL25';
import { mulberry32 } from '@/lib/llm/prng';
import type { MlDataset } from '@/lib/ml/data';
import { partsOf, transferRows, type TransferExplorer } from '@/lib/ml/learn';
import { forward, saysOf, type NetSpec } from '@/lib/ml/net';
import { train, type Example } from '@/lib/ml/train';
import { resultOf, transfer, WAYS, type TransferRows, type Way } from '@/lib/ml/transfer';

/*
 * The six tables DL25's was picked out of (DL6D_CAPSTONE.md §2.1), and the four ways on each of them. tests/dl25-facts.test.ts
 * holds what the lesson says of them; scripts/dl25-tables.ts works out the whole of the spec's two tables, by hand.
 */
export const STARTS = Array.from({ length: 16 }, (_, i) => i + 1), MISS = 5;
export const [old, fresh] = DL25.ml!.datasets, ways = DL25.ml!.explorers.find(e => e.id === 'dl25-x-ways') as TransferExplorer;

type Rule = (a: number, b: number) => boolean;
/** A table by the lesson's rule for the new motor: 20 to learn from first, then those that mark. The test set is drawn the same way. */
const bowl: Rule = (a, b) => b > (a - 0.4) * (a - 0.4) - 0.3;
export const draw = (seed: number, count: number, trouble = bowl) => { const u = mulberry32(seed); return Array.from({ length: count }, () => { const [a, b] = [u(), u()].map(v => Math.round((4 * v - 2) * 100) / 100); return [a, b, trouble(a, b) ? '異常' : '正常']; }); };
export const table = (seed: number, trouble = bowl): MlDataset => { const all = draw(seed, 180, trouble), { learned, held } = partsOf(180, ways.held), rows: typeof all = []; [...learned, ...held].forEach((place, k) => { rows[place] = all[k]; }); return { ...fresh, rows }; };
export const first = (seed: number, trouble: Rule = (a, b) => b > a * a - 0.8): MlDataset => ({ ...old, rows: draw(seed, 200, trouble) });
export const rowsFrom = (from = old, data = fresh) => transferRows(ways, from, data, ways.held, 20);
/** Two rules, three draws each; the lesson's is the first, its counter-example 碗形 3. */
export const SIX_TABLES: Record<string, () => TransferRows> = Object.fromEntries([1, 2, 3].flatMap((d): [string, () => TransferRows][] => [
  [`碗形 ${d}`, () => rowsFrom(first(100 + d), table(200 + d))],
  [`楔形 ${d}`, () => rowsFrom(first(100 + d, (a, b) => a + Math.abs(b) > 1.1), table(200 + d, (a, b) => a - 0.5 + Math.abs(b + 0.3) > 1.1))],
]));

export const marks = (net: NetSpec, rows: readonly Example[]) => {
  const said = rows.map(r => [saysOf(forward(net, r.x).output), r.t[0]]), miss = said.filter(([s, t]) => !s && t).length, wrong = said.filter(([s, t]) => s && !t).length;
  return { right: rows.length - miss - wrong, miss, wrong, cost: MISS * miss + wrong };
};
/** The page's own training, validation losses and all. */
export const run = (seed: number, tuneRate: number, of: TransferRows) => { const t = transfer(['a', 'b'], { ...ways.spec, seed, tuneRate }, of); t.go(Infinity); const at = (w: Way) => resultOf(t, w, of)!; return { at, on: (list: readonly Example[]) => WAYS.map(w => marks(at(w).net, list)) }; };
/**
 * The same networks without the validation loss after every pass, which no step depends on and which is most of the work:
 * what each way ends as, and tune again at a second rate, from the same backbone and the same start.
 */
export function ends(seed: number, of: TransferRows, again?: number): { nets: Record<Way, NetSpec>; second?: NetSpec } {
  const t = transfer(['a', 'b'], { ...ways.spec, seed, tuneRate: 0.1 }, { ...of, held: [] }); t.go(ways.spec.before.epochs); const start = t.ways!.tune.net; t.go(Infinity);
  return { nets: { asis: t.backbone.net, scratch: t.ways!.scratch.net, frozen: t.ways!.frozen.net, tune: t.ways!.tune.net }, ...again === undefined ? {} : { second: train(start, of.learned, 'entropy', { rate: again, batch: of.learned.length, epochs: ways.spec.epochs, seed, frozen: 0 }).net } };
}
/** The four ways' marks on the validation rows, in WAYS' order. */
export type Marks = { right: number; cost: number }[];
export const marksOf = (nets: Record<Way, NetSpec>, of: TransferRows): Marks => WAYS.map(w => marks(nets[w], of.held));

/** Why the lesson's table was picked: the worst of the two ways that keep the backbone is better than the best of the other two. */
export const keepingWins = (t: readonly Marks[]) => Math.min(...t.flatMap(m => [m[2].right, m[3].right])) > Math.max(...t.flatMap(m => [m[0].right, m[1].right]));
export const tuneAloneBest = (m: Marks, by: 'right' | 'cost') => m.slice(0, 3).every(w => by === 'cost' ? m[3].cost < w.cost : m[3].right > w.right);
/** A row of the spec's tables, from how the two starts with the fewest and the most come out. */
const span = (l: number[]) => `${Math.min(...l)}～${Math.max(...l)}`;
export const specRow = (t: readonly Marks[], by: 'right' | 'cost') => `| ${[0, 1, 2, 3].map(w => span(t.map(m => m[w][by]))).join(' | ')} | ${t.filter(m => tuneAloneBest(m, by)).length}／${t.length} |`;
