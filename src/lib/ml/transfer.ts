import { forward, parameterCount, saysOf, type Activation, type NetSpec } from './net';
import { drawNet, training, type Example, type Training } from './train';

/*
 * ENG-DL7 (docs/curriculum/DL6A_TRANSFER_WINDOWS_ENGINE.md §2.1): a network learns from many rows, and what it has
 * learned is used on a few rows of another task, in four ways. Every training is train.ts's; nothing is stored.
 */
/** asis: the old network, nothing learned; scratch: new weights everywhere; frozen: the old layers kept, a new last layer learns; tune: the same start, and every layer learns. */
export const WAYS = ['asis', 'scratch', 'frozen', 'tune'] as const;
export type Way = typeof WAYS[number];
export type LearningWay = Exclude<Way, 'asis'>;
export interface TransferSpec {
  /** At least one hidden layer: these are the backbone. */
  hidden: number[]; activation: Activation;
  /** How the old task is learned. */
  before: { rate: number; batch: number; epochs: number };
  /** How the new one is, all its rows at once; `tuneRate` is for tune alone. */
  rate: number; tuneRate: number; epochs: number; seed: number;
}
export interface TransferRows { /** Of the old task. */ source: Example[]; /** Of the new one. */ learned: Example[]; held: Example[] }
export interface Transfer { backbone: Training; /** None before the backbone is done. */ ways?: Record<LearningWay, Training>; done: boolean; go: (passes: number) => void }

/** What starts anew, for every way the same: from scratch all of it, after the old layers only its last one. */
const fresh = (inputs: string[], s: TransferSpec) => drawNet({ inputs, hidden: s.hidden, activation: s.activation, outputs: 1, loss: 'entropy' }, 'xavier', (s.seed ^ 0x2545f491) >>> 0);
const onto = (old: NetSpec, head: NetSpec): NetSpec => ({ ...old, layers: [...old.layers.slice(0, -1), head.layers[head.layers.length - 1]] });
export function transfer(inputs: string[], s: TransferSpec, { source, learned, held }: TransferRows): Transfer {
  if (!s.hidden.length) throw new Error('a backbone has a hidden layer');
  const { before } = s, one = (start: NetSpec, rate: number, frozen: number) => training(start, learned, 'entropy', { rate, batch: learned.length, epochs: s.epochs, seed: s.seed, frozen }, held);
  const t: Transfer = { backbone: training(drawNet({ inputs, hidden: s.hidden, activation: s.activation, outputs: 1, loss: 'entropy' }, 'xavier', s.seed), source, 'entropy', { ...before, seed: s.seed }), done: false, go(passes) {
    for (let p = 0; p < passes && !t.done; p++) {
      if (!t.ways) {
        t.backbone.go(1);
        if (t.backbone.done) { const start = fresh(inputs, s), joined = onto(t.backbone.net, start); t.ways = { scratch: one(start, s.rate, 0), frozen: one(joined, s.rate, s.hidden.length), tune: one(joined, s.tuneRate, 0) }; }
      } else { const next = Object.values(t.ways).find(w => !w.done); next?.go(1); t.done = Object.values(t.ways).every(w => w.done); }
    }
  } };
  return t;
}
/** Of one way, as far as it has come. */
export interface WayResult { net: NetSpec; /** Parameters that learn. */ learns: number; /** How far the old layers' weights and biases have come from where the old task left them; none from scratch, which has no old layers. */ moved?: number; heldRight: number; oldRight: number }
export function resultOf(t: Transfer, way: Way, rows: TransferRows): WayResult | undefined {
  const old = t.backbone.net, net = way === 'asis' ? old : t.ways?.[way].net; if (!net) return undefined;
  const right = (list: readonly Example[]) => list.filter(r => saysOf(forward(net, r.x).output) === r.t[0]).length, last = net.layers[net.layers.length - 1], all = parameterCount(net);
  return { net, learns: way === 'asis' ? 0 : way === 'frozen' ? last.weights.length * (last.weights[0].length + 1) : all, ...way === 'scratch' ? {} : { moved: distance(old, net) }, heldRight: right(rows.held), oldRight: right(rows.source) };
}
const distance = (a: NetSpec, b: NetSpec) => Math.sqrt(a.layers.slice(0, -1).reduce((sum, l, k) => sum + l.weights.reduce((s, r, i) => s + r.reduce((q, w, j) => q + (w - b.layers[k].weights[i][j]) * (w - b.layers[k].weights[i][j]), 0), 0) + l.bias.reduce((s, v, i) => s + (v - b.layers[k].bias[i]) * (v - b.layers[k].bias[i]), 0), 0));
/** Always saying what most of the learned rows are (as many of each: 0), how many validation rows are right. */
export function mostRight({ learned, held }: Pick<TransferRows, 'learned' | 'held'>): number { const says = +(learned.filter(r => r.t[0]).length * 2 > learned.length); return held.filter(r => r.t[0] === says).length; }
