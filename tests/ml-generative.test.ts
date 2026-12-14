import { describe, expect, it } from 'vitest';
import { mulberry32 } from '@/lib/llm/prng';
import { density, guess, levelsOf, noised, sample, SCHEDULES, steered, stepDown, visits, type Source } from '@/lib/ml/diffusion';
import { drawGan, duel, judge, judgeGradient, make, makeGradient, type GanSpec, type Real } from '@/lib/ml/gan';
import { coding, costs, decode, divergence, drawCoder, encode, pictureGradient, squares, type Coder, type CoderSpec, type Picture } from '@/lib/ml/latent';
import type { NetSpec } from '@/lib/ml/net';
import { exp, log, normal } from '@/lib/ml/strict';
import type { Gradient } from '@/lib/ml/train';

/* ENG-GEN2 (docs/curriculum/GEN2_GENERATIVE_ENGINES.md): the latent space, the two networks against each other, and diffusion. */
const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length;
/** A network with one weight moved. */
const moved = (net: NetSpec, l: number, i: number, j: number, by: number): NetSpec => ({ ...net, layers: net.layers.map((layer, a) => a !== l ? layer : { ...layer,
  weights: layer.weights.map((r, b) => r.map((w, c) => b === i && c === j ? w + by : w)), bias: layer.bias.map((v, b) => b === i && j < 0 ? v + by : v) }) });
/** Every slope of a network against two runs a little to each side. */
function expectSlopes(net: NetSpec, g: Gradient, cost: (net: NetSpec) => number) {
  const h = 1e-5;
  net.layers.forEach((layer, l) => layer.weights.forEach((row, i) => [-1, ...row.keys()].forEach(j =>
    expect(j < 0 ? g.bias[l][i] : g.weights[l][i][j]).toBeCloseTo((cost(moved(net, l, i, j, h)) - cost(moved(net, l, i, j, -h))) / (2 * h), 6))));
}

describe('a standard normal draw', () => {
  it('has the moments of a normal distribution, also the fourth', () => {
    const next = mulberry32(11), v = Array.from({ length: 40000 }, () => normal(next)), m = (k: number) => mean(v.map(x => x ** k));
    expect(Math.abs(m(1))).toBeLessThan(0.02); expect(Math.abs(m(2) - 1)).toBeLessThan(0.03); expect(Math.abs(m(3))).toBeLessThan(0.06); expect(Math.abs(m(4) - 3)).toBeLessThan(0.15);
  });
});

describe('the latent space', () => {
  const pictures: Picture[] = [[1, 0, 0, 1], [0, 1, 1, 0], [1, 1, 0, 0], [0.2, 0, 1, 0.7]].map((pixels, i) => ({ label: `${i}`, pixels }));
  const spec: CoderSpec = { hidden: 3, beta: 0.3, rate: 0.3, batch: 2, epochs: 200, seed: 4 };
  it('gives the divergence a sum over a fine grid gives', () => {
    const m = 0.7, v = 0.4; let sum = 0;
    for (let x = -9; x < 9; x += 0.001) { const p = Math.exp(-((x - m) ** 2) / (2 * v)) / Math.sqrt(2 * Math.PI * v), q = Math.exp(-x * x / 2) / Math.sqrt(2 * Math.PI); if (p > 0) sum += p * Math.log(p / q) * 0.001; }
    expect(divergence([m], [log(v)])).toBeCloseTo(sum, 6); expect(divergence([0, 0], [0, 0])).toBe(0);
  });
  it.each([null, 0.3])('has the slopes that differences give, through the draw and into both halves (beta %s)', beta => {
    const c = drawCoder(4, { ...spec, beta }), draw = [0.8, -1.3], { pixels } = pictures[3];
    const cost = (k: Coder) => { const { mean: m, spread } = encode(k, pixels); return squares(decode(k, m.map((v, i) => v + (spread ? spread[i] * draw[i] : 0))), pixels) + (spread ? beta! * divergence(m, spread.map(s => 2 * log(s))) : 0); };
    const g = pictureGradient(c, pixels, beta ?? 0, draw);
    expect(g.cost).toBeCloseTo(cost(c), 12);
    expectSlopes(c.encoder, g.encoder, encoder => cost({ ...c, encoder })); expectSlopes(c.decoder, g.decoder, decoder => cost({ ...c, decoder }));
  });
  it('learns to draw the pictures again, and the same whether it stops on the way or not', () => {
    const whole = coding(pictures, spec), parts = coding(pictures, spec); whole.go(200); for (let i = 0; i < 70; i++) parts.go(3);
    expect(parts.redraws).toEqual(whole.redraws); expect(parts.coder).toEqual(whole.coder); expect(whole.redraws).toHaveLength(201); expect(whole.done).toBe(true);
    expect(whole.redraws[200]).toBeLessThan(whole.redraws[0] / 2); expect(costs(whole.coder, pictures).redraw).toBe(whole.redraws[200]);
  });
  it('trades redrawing for a neat space: a larger beta, a smaller divergence and a worse picture', () => {
    const [a, b, c] = [0, 0.1, 1].map(beta => { const t = coding(pictures, { ...spec, beta, rate: 0.1, epochs: 600 }); t.go(600); expect(t.diverged).toBe(false); return costs(t.coder, pictures); });
    expect(a.divergence).toBeGreaterThan(b.divergence); expect(b.divergence).toBeGreaterThan(c.divergence); expect(a.redraw).toBeLessThan(c.redraw); expect(b.redraw).toBeLessThan(c.redraw);
  });
  it('settles: the steps shrink to nothing, so the last passes agree although every pass draws again', () => {
    const t = coding(pictures, { ...spec, rate: 0.1, epochs: 600 }); t.go(600); const spread = (l: number[]) => Math.max(...l) - Math.min(...l), costly = t.redraws.map((r, i) => r + t.divergences[i]);
    expect(spread(costly.slice(-6))).toBeLessThan(spread(costly.slice(290, 310)) / 5);
  });
  it('stops when the numbers run away', () => { const t = coding(pictures, { ...spec, beta: 5 }); t.go(200); expect([t.diverged, t.done]).toEqual([true, true]); expect(t.redraws.length).toBeLessThan(201); });
});

describe('two networks against each other', () => {
  const spec: GanSpec = { hidden: [8, 8], rates: [0.5, 0.1], looks: 1, batch: 16, rounds: 1500, seed: 1, kinds: 0 }, u = mulberry32(5);
  const real: Real[] = Array.from({ length: 60 }, (_, i) => ({ value: [-2, 2][i % 2] + 0.35 * normal(u), kind: i % 2 }));
  const zs = Array.from({ length: 200 }, () => normal(u));
  it.each([0, 2])('has the slopes that differences give, also back through the discriminator (%s kinds)', kinds => {
    const gan = drawGan({ ...spec, hidden: [3, 4], kinds }), told = (x: number, k: number) => kinds ? [x, k === 0 ? 1 : 0, k === 1 ? 1 : 0] : [x];
    for (const isReal of [true, false]) {
      const g = judgeGradient(gan.discriminator, told(0.4, 1), isReal), cost = (discriminator: NetSpec) => { const p = judge({ ...gan, discriminator }, 0.4, 1); return -Math.log(isReal ? p : 1 - p); };
      expect(g.loss).toBeCloseTo(cost(gan.discriminator), 12); expectSlopes(gan.discriminator, g.gradient, cost);
    }
    const g = makeGradient(gan, -0.6, 1), cost = (generator: NetSpec) => -Math.log(judge(gan, make({ ...gan, generator }, -0.6, 1), 1));
    expect(g.loss).toBeCloseTo(cost(gan.generator), 12); expectSlopes(gan.generator, g.gradient, cost);
  });
  it('ends near even odds when it goes well: ln 2 for one, twice that for the other, and both humps made', () => {
    const t = duel(real, spec); for (let i = 0; i < 15; i++) t.go(100);
    const last = t.losses.slice(-300); expect(t.losses).toHaveLength(1500);
    expect(Math.abs(mean(last.map(l => l.generator)) - Math.LN2)).toBeLessThan(0.1); expect(Math.abs(mean(last.map(l => l.discriminator)) - 2 * Math.LN2)).toBeLessThan(0.1);
    const made = zs.map(z => make(t.gan, z)); for (const c of [-2, 2]) expect(made.filter(x => Math.abs(x - c) < 1).length / 200).toBeGreaterThan(0.25);
  });
  it('can lose a hump, or be thrown out altogether, by the learning rates alone', () => {
    const end = (rates: [number, number], seed: number) => { const t = duel(real, { ...spec, rates, seed }); t.go(1500); return { made: zs.map(z => make(t.gan, z)), loss: mean(t.losses.slice(-300).map(l => l.generator)) }; };
    const lost = end([0.1, 1], 3); expect(lost.made.every(x => x > 0)).toBe(true);
    const thrown = end([1, 0.5], 3); expect(thrown.loss).toBeGreaterThan(5); expect(thrown.made.filter(x => Math.abs(Math.abs(x) - 2) < 1).length).toBeLessThan(5);
  });
  it('makes the kind it is asked for when both are told', () => {
    const t = duel(real, { ...spec, kinds: 2 }); t.go(1500);
    expect(zs.filter(z => make(t.gan, z, 0) < 0 && make(t.gan, z, 1) > 0).length).toBeGreaterThan(190);
  });
});

describe('diffusion', () => {
  const u = mulberry32(3), points: Source = { spread: 0.15, examples: Array.from({ length: 18 }, (_, i) => ({ kind: i % 3, values: [[1, 0.2], [-0.8, 0.9], [0.1, -1.2]][i % 3].map(v => v + 0.1 * normal(u)) })) };
  it.each(SCHEDULES)('%s: from clean to all but noise, always falling, and with the right sum', name => {
    const l = levelsOf({ name, levels: 100 }); expect(l).toHaveLength(101); expect(l[0]).toEqual({ signal: 1, noise: 0 }); expect(l[100].signal).toBeLessThan(0.02);
    l.slice(1).forEach((x, i) => { expect(x.signal).toBeLessThan(l[i].signal); expect(x.noise).toBeGreaterThan(l[i].noise); expect(name === 'straight' ? x.signal + x.noise : x.signal ** 2 + x.noise ** 2).toBeCloseTo(1, 12); });
  });
  it('cosine is the squared cosine, and linear is DDPM\'s own at 1000 levels', () => {
    const c = levelsOf({ name: 'cosine', levels: 50 }), f = (i: number) => Math.cos((i / 50 + 0.008) / 1.008 * Math.PI / 2) ** 2; expect(c[20].signal ** 2).toBeCloseTo(f(20) / f(0), 12);
    let kept = 1; for (let i = 0; i < 1000; i++) kept *= 1 - (1e-4 + (0.02 - 1e-4) * i / 999); expect(levelsOf({ name: 'linear', levels: 1000 })[1000].signal).toBeCloseTo(Math.sqrt(kept), 12);
  });
  it('guesses the noise that the slope of the density gives (Tweedie), at every level', () => {
    for (const name of SCHEDULES) for (const i of [5, 40, 80]) { const L = levelsOf({ name, levels: 100 })[i], x = [0.3, -0.4], h = 1e-5, g = guess(points, x, L);
      [0, 1].forEach(k => expect(g.noise[k]).toBeCloseTo(-L.noise * (density(points, x.map((v, j) => j === k ? v + h : v), L) - density(points, x.map((v, j) => j === k ? v - h : v), L)) / (2 * h), 6));
      x.forEach((v, k) => expect(L.signal * g.clean[k] + L.noise * g.noise[k]).toBeCloseTo(v, 12)); expect(g.shares.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12); }
  });
  it('the guess is the best there is: its mean square miss is below that of the truth\'s neighbours', () => {
    const L = levelsOf({ name: 'linear', levels: 100 })[30], next = mulberry32(8); let own = 0, off = 0;
    for (let i = 0; i < 4000; i++) { const clean = points.examples[Math.floor(next() * 18)].values.map(v => v + 0.15 * normal(next)), g = guess(points, noised(clean, L, [normal(next), normal(next)]), L).clean; own += squares(g, clean); off += squares(g.map(v => v * 1.1), clean); }
    expect(own).toBeLessThan(off);
  });
  it('leaves out an example too unlikely to change a sum, and only such a one', () => {
    const at = { signal: 1, noise: 0.1 }, two = (far: number) => guess({ examples: [{ values: [0] }, { values: [far] }], spread: 0 }, [0], at);
    // The far one's part is e^(−far² / 0.02): e^−50 stays, e^−72 goes, and neither moves the guess of the near one's share.
    expect(two(1).shares[1]).toBeGreaterThan(0); expect(two(1).shares[0]).toBe(1);
    expect(two(1.2).shares).toEqual([1, 0]); expect(two(1.2).clean[0]).toBe(0);
  });
  it('a step: DDIM keeps the guess and its noise; DDPM has the mean and the variance of the posterior', () => {
    const l = levelsOf({ name: 'linear', levels: 100 }), [from, to] = [l[60], l[50]], x = [0.9, -0.2], g = guess(points, x, from);
    stepDown(g, from, to, 0, []).forEach((v, k) => expect(v).toBeCloseTo(to.signal * g.clean[k] + to.noise * g.noise[k], 12));
    const keep = (from.signal / to.signal) ** 2, beta = 1 - keep, variance = beta * to.noise ** 2 / from.noise ** 2;
    const middle = (k: number) => (to.signal * beta * g.clean[k] + Math.sqrt(keep) * to.noise ** 2 * x[k]) / from.noise ** 2;
    stepDown(g, from, to, 1, [0, 0]).forEach((v, k) => expect(v).toBeCloseTo(middle(k), 12));
    expect(stepDown(g, from, to, 1, [1, 0])[0] - middle(0)).toBeCloseTo(Math.sqrt(variance), 12);
  });
  it('on the straight schedule a step is an Euler step along the velocity', () => {
    const l = levelsOf({ name: 'straight', levels: 10 }), x = [0.9, -0.2], g = guess(points, x, l[7]);
    stepDown(g, l[7], l[5], 0, []).forEach((v, k) => expect(v).toBeCloseTo(x[k] - 0.2 * (g.noise[k] - g.clean[k]), 12));
  });
  it('comes out where the examples are, nearer with more steps; one step gives only their mean', () => {
    const miss = (steps: number, stir: number) => mean(Array.from({ length: 200 }, (_, seed) => { const s = sample(points, { schedule: { name: 'linear', levels: 100 }, steps, stir, seed }), end = s[s.length - 1].values; return Math.min(...points.examples.map(e => Math.sqrt(squares(e.values, end)))); }));
    for (const stir of [0, 1]) { const [one, five, fifty] = [1, 5, 50].map(n => miss(n, stir)); expect(one).toBeGreaterThan(five); expect(five).toBeGreaterThan(fifty); expect(fifty).toBeLessThan(0.2); }
    const [once] = [sample(points, { schedule: { name: 'linear', levels: 100 }, steps: 1, stir: 0, seed: 1 })], middle = [0, 1].map(k => mean(points.examples.map(e => e.values[k]))); once[1].values.forEach((v, k) => expect(Math.abs(v - middle[k])).toBeLessThan(0.05));
  });
  it('visits the levels evenly, and the same seed gives the same example', () => {
    expect(visits(4, 100)).toEqual([100, 75, 50, 25, 0]); expect(visits(5, 60)).toEqual([60, 48, 36, 24, 12, 0]);
    const spec = { schedule: { name: 'cosine' as const, levels: 100 }, steps: 20, stir: 1, seed: 7 }; expect(sample(points, spec)).toEqual(sample(points, spec)); expect(sample(points, { ...spec, seed: 8 })).not.toEqual(sample(points, spec));
  });
  it('can be steered to a kind, and further than the kind itself', () => {
    const at = { signal: 0.6, noise: 0.8 }, x = [0.2, 0.1], own = guess(points, x, at, 1), none = guess(points, x, at), far = steered(points, x, at, { kind: 1, scale: 3 });
    expect(steered(points, x, at, { kind: 1, scale: 1 })).toEqual(own); far.noise.forEach((v, k) => expect(v).toBeCloseTo(none.noise[k] + 3 * (own.noise[k] - none.noise[k]), 12));
    x.forEach((v, k) => expect(at.signal * far.clean[k] + at.noise * far.noise[k]).toBeCloseTo(v, 12)); own.shares.forEach((s, i) => { if (points.examples[i].kind !== 1) expect(s).toBe(0); });
    for (let seed = 0; seed < 20; seed++) { const s = sample(points, { schedule: { name: 'linear', levels: 100 }, steps: 25, stir: 0, seed, steer: { kind: 1, scale: 1 } }), end = s[s.length - 1].values; expect(end[0]).toBeLessThan(0); expect(end[1]).toBeGreaterThan(0.4); }
  });
  it('can start from an example part of the way up, and keep what is given', () => {
    const start = { values: points.examples[0].values, level: 20 }, schedule = { name: 'linear' as const, levels: 100 };
    const s = sample(points, { schedule, steps: 10, stir: 0, seed: 2, start }); expect(s[0].level).toBe(20); expect(s[10].values[0]).toBeGreaterThan(0.5);
    const g = sample(points, { schedule, steps: 50, stir: 1, seed: 2, given: { values: [-0.8, 0], mask: [true, false] } }); expect(g[50].values[0]).toBe(-0.8); expect(g[50].values[1]).toBeGreaterThan(0.4);
  });
  it('says no to a guess with neither noise nor spread', () => { expect(() => guess({ ...points, spread: 0 }, [0, 0], { signal: 1, noise: 0 })).toThrow(); expect(exp(0)).toBe(1); });
});
