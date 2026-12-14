import { mulberry32 } from '@/lib/llm/prng';
import { activate, forward, type NetSpec } from './net';
import { log, normal } from './strict';
import { drawNet, noGradient, pullBack, pullInto, scaled, updated, type Gradient } from './train';

/*
 * GE2 (ENG-GEN2, docs/curriculum/GEN2_GENERATIVE_ENGINES.md): two networks trained against each other on one number. The
 * generator turns a normal draw into a number; the discriminator gives the chance that a number is a real one. A round is
 * `looks` steps of the discriminator, then one of the generator, which learns to raise the discriminator's answer for its
 * own numbers (the usual, "non-saturating" loss). With kinds, both are also told which kind is asked for. strict.ts's rule.
 */
export interface Real { value: number; kind: number }
export interface GanSpec { hidden: [generator: number, discriminator: number]; rates: [generator: number, discriminator: number]; looks: number; batch: number; rounds: number; seed: number; /** How many kinds both are told of; 0 for none. */ kinds: number }
export interface Gan { generator: NetSpec; discriminator: NetSpec; kinds: number }
const told = (value: number, kind: number, kinds: number) => [value, ...Array.from({ length: kinds }, (_, k) => k === kind ? 1 : 0)];
export function drawGan({ hidden, seed, kinds }: GanSpec): Gan {
  const inputs = (first: string) => [first, ...Array.from({ length: kinds }, (_, k) => `kind${k + 1}`)];
  return { kinds, generator: drawNet({ inputs: inputs('z'), hidden: [hidden[0]], activation: 'tanh', outputs: 1, loss: 'squared' }, 'xavier', seed),
    discriminator: drawNet({ inputs: inputs('x'), hidden: [hidden[1]], activation: 'tanh', outputs: 1, loss: 'entropy' }, 'xavier', seed + 1) };
}
export const make = (g: Gan, z: number, kind = 0) => forward(g.generator, told(z, kind, g.kinds)).output[0];
/** The discriminator's chance that this is a real one. */
export const judge = (g: Gan, x: number, kind = 0) => forward(g.discriminator, told(x, kind, g.kinds)).output[0];
/** ln(1 + e^x) by way of the sigmoid, finite for any score. */
const soft = (x: number) => x > 0 ? x - log(activate('sigmoid', x)) : -log(1 - activate('sigmoid', x));

/** One example for the discriminator: its loss and slopes. */
export function judgeGradient(d: NetSpec, x: readonly number[], real: boolean): { loss: number; gradient: Gradient } { const gradient = noGradient(d); return { loss: addJudged(gradient, d, x, real), gradient }; }
/** One draw for the generator: the slope goes back through the discriminator, whose weights stay, and then through the generator. */
export function makeGradient(g: Gan, z: number, kind: number): { loss: number; gradient: Gradient } { const gradient = noGradient(g.generator); return { loss: addMade(gradient, g, z, kind), gradient }; }
// The same two, their slopes added into a sum in place; they give back the loss.
function addJudged(sum: Gradient, d: NetSpec, x: readonly number[], real: boolean): number {
  const run = forward(d, x), score = run.layers[run.layers.length - 1].sums[0];
  pullInto(sum, d, x, run, [run.output[0] - (real ? 1 : 0)]); return real ? soft(-score) : soft(score);
}
function addMade(sum: Gradient, g: Gan, z: number, kind: number): number {
  const seed = told(z, kind, g.kinds), run = forward(g.generator, seed), x = told(run.output[0], kind, g.kinds), seen = forward(g.discriminator, x), score = seen.layers[seen.layers.length - 1].sums[0];
  pullInto(sum, g.generator, seed, run, [pullBack(g.discriminator, x, seen, [seen.output[0] - 1]).input[0]]); return soft(-score);
}
export interface Duel { gan: Gan; /** Before each round's steps. */ losses: { generator: number; discriminator: number }[]; diverged: boolean; done: boolean; go: (rounds: number) => void }
export function duel(real: readonly Real[], spec: GanSpec): Duel {
  const next = mulberry32(spec.seed + 2), t: Duel = { gan: drawGan(spec), losses: [], diverged: false, done: false, go(rounds) {
    for (let r = 0; r < rounds && !t.done; r++) {
      const now = { generator: 0, discriminator: 0 };
      for (let look = 0; look < spec.looks; look++) {
        const sum = noGradient(t.gan.discriminator); let loss = 0;
        for (let i = 0; i < spec.batch; i++) {
          const a = real[Math.floor(next() * real.length)], kind = spec.kinds ? Math.floor(next() * spec.kinds) : 0;
          loss += addJudged(sum, t.gan.discriminator, told(a.value, a.kind, spec.kinds), true) / spec.batch; loss += addJudged(sum, t.gan.discriminator, told(make(t.gan, normal(next), kind), kind, spec.kinds), false) / spec.batch;
        }
        if (!look) now.discriminator = loss;
        t.gan = { ...t.gan, discriminator: updated(t.gan.discriminator, scaled(sum, 1 / spec.batch), spec.rates[1]) };
      }
      const sum = noGradient(t.gan.generator);
      for (let i = 0; i < spec.batch; i++) now.generator += addMade(sum, t.gan, normal(next), spec.kinds ? Math.floor(next() * spec.kinds) : 0) / spec.batch;
      t.gan = { ...t.gan, generator: updated(t.gan.generator, scaled(sum, 1 / spec.batch), spec.rates[0]) };
      t.losses.push(now); t.diverged = !Number.isFinite(now.generator + now.discriminator); t.done = t.diverged || t.losses.length >= spec.rounds;
    }
  } };
  return t;
}
