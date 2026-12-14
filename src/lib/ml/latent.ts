import { mulberry32 } from '@/lib/llm/prng';
import { forward, type NetSpec } from './net';
import { exp, normal } from './strict';
import { drawNet, noGradient, pullInto, scaled, updated, type Gradient } from './train';

/*
 * GE1 (ENG-GEN2, docs/curriculum/GEN2_GENERATIVE_ENGINES.md): small pictures squeezed into two numbers and drawn again.
 * A plain autoencoder sends a picture to one point. A variational one sends it to a small cloud, a mean and a spread for
 * each number; training takes a point of the cloud (mean + spread × a normal draw, so the slope reaches both) and adds
 * `beta` times the KL divergence between the cloud and a standard normal one. strict.ts's rule.
 */
/** Brightness 0…1, row by row. */
export interface Picture { label: string; pixels: number[] }
export interface CoderSpec { /** The encoder's hidden layer; the decoder's is the same. */ hidden: number; /** Null for a plain autoencoder. */ beta: number | null; rate: number; batch: number; epochs: number; seed: number }
export interface Coder { encoder: NetSpec; decoder: NetSpec; cloudy: boolean }
export interface Code { mean: number[]; /** Null for a plain autoencoder: a point has no spread. */ spread: number[] | null }
export const LATENT = 2;
const OUT_OF_CONTROL = 1000;

export function drawCoder(pixels: number, { hidden, beta, seed }: CoderSpec): Coder {
  const names = (n: number, name: string) => Array.from({ length: n }, (_, i) => `${name}${i + 1}`), cloudy = beta !== null;
  const net = (inputs: string[], outputs: number, at: number): NetSpec => drawNet({ inputs, hidden: [hidden], activation: 'tanh', outputs, loss: 'squared' }, 'xavier', at);
  const decoder = net(names(LATENT, 'z'), pixels, seed + 1);
  return { cloudy, encoder: net(names(pixels, 'p'), cloudy ? 2 * LATENT : LATENT, seed),
    decoder: { ...decoder, layers: decoder.layers.map((l, i) => i ? { ...l, activation: 'sigmoid' as const } : l) } };
}
export function encode({ encoder, cloudy }: Coder, pixels: readonly number[]): Code {
  const out = forward(encoder, pixels).output;
  return { mean: out.slice(0, LATENT), spread: cloudy ? out.slice(LATENT).map(v => exp(v / 2)) : null };
}
export const decode = ({ decoder }: Coder, z: readonly number[]) => forward(decoder, z).output;
export const squares = (a: readonly number[], b: readonly number[]) => a.reduce((sum, v, i) => sum + (v - b[i]) * (v - b[i]), 0);
/** Of N(mean, spread²) from the standard normal, the numbers added up; `logs` are ln spread². */
export const divergence = (mean: readonly number[], logs: readonly number[]) => mean.reduce((sum, m, i) => sum + (m * m + exp(logs[i]) - 1 - logs[i]) / 2, 0);
/** Over every picture, each drawn again from the middle of its code. */
export function costs(c: Coder, pictures: readonly Picture[]): { redraw: number; divergence: number } {
  let redraw = 0, kl = 0;
  for (const p of pictures) {
    const out = forward(c.encoder, p.pixels).output, mean = out.slice(0, LATENT);
    redraw += squares(decode(c, mean), p.pixels); if (c.cloudy) kl += divergence(mean, out.slice(LATENT));
  }
  return { redraw: redraw / pictures.length, divergence: kl / pictures.length };
}
/** The slopes of one picture's cost by the weights of both halves. `draw` is the normal draw for each number of the code. */
export function pictureGradient(c: Coder, pixels: readonly number[], beta: number, draw: readonly number[]): { encoder: Gradient; decoder: Gradient; cost: number } {
  const encoder = noGradient(c.encoder), decoder = noGradient(c.decoder); return { encoder, decoder, cost: addPicture(encoder, decoder, c, pixels, beta, draw) };
}
/** The same slopes added into the two sums, in place; gives back the cost. */
function addPicture(encoder: Gradient, decoder: Gradient, c: Coder, pixels: readonly number[], beta: number, draw: readonly number[]): number {
  const up = forward(c.encoder, pixels), mean = up.output.slice(0, LATENT), logs = up.output.slice(LATENT), spread = logs.map(v => exp(v / 2));
  const z = mean.map((m, i) => c.cloudy ? m + spread[i] * draw[i] : m), down = forward(c.decoder, z), out = down.output;
  const back = pullInto(decoder, c.decoder, z, down, out.map((a, i) => 2 * (a - pixels[i]) * a * (1 - a))).input;
  pullInto(encoder, c.encoder, pixels, up, c.cloudy ? [...back.map((s, i) => s + beta * mean[i]), ...back.map((s, i) => s * spread[i] * draw[i] / 2 + beta * (exp(logs[i]) - 1) / 2)] : back);
  return squares(out, pixels) + (c.cloudy ? beta * divergence(mean, logs) : 0);
}
export interface Coding { coder: Coder; redraws: number[]; divergences: number[]; /** The numbers ran away: the last cost is no number, or far above the first. */ diverged: boolean; done: boolean; go: (passes: number) => void }
export function coding(pictures: readonly Picture[], spec: CoderSpec): Coding {
  const next = mulberry32(spec.seed + 2), order = pictures.map((_, i) => i), start = drawCoder(pictures[0].pixels.length, spec), first = costs(start, pictures);
  const t: Coding = { coder: start, redraws: [first.redraw], divergences: [first.divergence], diverged: false, done: false, go(passes) {
    for (let p = 0; p < passes && !t.done; p++) {
      // The steps shrink evenly towards the end, or the draws would keep the costs jumping and the last pass would be a matter of luck.
      const rate = spec.rate * (1 - (t.redraws.length - 1) / spec.epochs);
      for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
      for (let from = 0; from < order.length; from += spec.batch) {
        const rows = order.slice(from, from + spec.batch), up = noGradient(t.coder.encoder), down = noGradient(t.coder.decoder);
        for (const i of rows) addPicture(up, down, t.coder, pictures[i].pixels, spec.beta ?? 0, Array.from({ length: LATENT }, () => t.coder.cloudy ? normal(next) : 0));
        t.coder = { ...t.coder, encoder: updated(t.coder.encoder, scaled(up, 1 / rows.length), rate), decoder: updated(t.coder.decoder, scaled(down, 1 / rows.length), rate) };
      }
      const now = costs(t.coder, pictures); t.redraws.push(now.redraw); t.divergences.push(now.divergence); t.diverged = !(now.redraw + now.divergence <= OUT_OF_CONTROL * (1 + first.redraw + first.divergence)); t.done = t.diverged || t.redraws.length > spec.epochs;
    }
  } };
  return t;
}
