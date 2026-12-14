import { describe, expect, it } from 'vitest';
import { GEN03 } from '@/content/curriculum/content/GEN03';
import { shownNumber } from '@/lib/ml/chart';
import { coderSpec, meanNearest, nearest, picturesOf, walk, type LatentExplorer } from '@/lib/ml/generate';
import { coding, divergence, encode, type Coding } from '@/lib/ml/latent';
import { log } from '@/lib/ml/strict';
import { tableAt, textOf } from './support/lesson-facts';

/* GEN03's prose and tables, worked out again by the engine the page runs. */
const explorers = GEN03.ml!.explorers as LatentExplorer[], x = explorers[0], pictures = picturesOf(x.pictures), three = (v: number) => shownNumber(v, 1), two = (v: number) => shownNumber(v, 0);
const trained = new Map<string, Coding>();
const after = (beta: number | null, seed = 3) => { const key = `${beta} ${seed}`; let t = trained.get(key); if (!t) { t = coding(pictures, coderSpec(x.choices, beta, seed)); t.go(x.choices.epochs); trained.set(key, t); } return t; };
const last = (l: number[]) => l[l.length - 1], means = (t: Coding) => pictures.map(p => encode(t.coder, p.pixels).mean), prose = textOf(GEN03);

describe('GEN03', () => {
  it('has 18 different pictures, half of them lying down', () => {
    expect(pictures).toHaveLength(18); expect(pictures.filter(p => p.label === '橫條')).toHaveLength(9);
    expect(x.pictures[explorers[3].walk[0]].art).toBe('55555/55555/00000/00000/00000'); expect(x.pictures[explorers[3].walk[1]].art).toBe('00055/00055/00055/00055/00055');
  });
  // One training a test: the tests below share the trained models.
  it.each([...[null, 0.02, 0.1, 0.3, 1].map(beta => [beta, 3] as const), ...[1, 2, 4, 5].flatMap(seed => [[null, seed] as const, [0.1, seed] as const]), [0.02, 2] as const, [1, 2] as const])('trains with a beta of %s from seed %i to the end', (beta, seed) => {
    const t = after(beta, seed); expect([t.done, t.diverged, t.redraws.length]).toEqual([true, false, 1501]);
  });
  it('redraws them well without a KL term, and scatters them', () => {
    const t = after(null);
    expect(prose).toContain(`從 ${three(t.redraws[0])} 降到 ${three(last(t.redraws))}`);
    expect(prose).toContain(`只有 ${means(t).filter(m => m.every(v => Math.abs(v) < 2)).length} 張住在那一塊`);
    expect(prose).toContain(`平均相差 ${three(meanNearest(t.coder, pictures, 3))}；重建誤差明明只有 ${three(last(t.redraws))}`);
  });
  it('has the table of the tug of war', () => {
    const rows = [null, 0.02, 0.1, 0.3, 1].map(beta => { const t = after(beta), far = Math.max(...means(t).flat().map(Math.abs)); return [beta === null ? '一般自編碼器' : `VAE，β ＝ ${beta}`, three(last(t.redraws)), beta === null ? '不計算' : three(last(t.divergences)), two(far), three(meanNearest(t.coder, pictures, 3))]; });
    expect(tableAt(GEN03, 'gen03-tug', 1)).toEqual(rows);
  });
  it('has the KL values', () => {
    expect(tableAt(GEN03, 'gen03-tug', 0).map(r => r[2])).toEqual([[0, 1], [2, 1], [0, 0.5], [0, 0.1]].map(([m, s]) => shownNumber(divergence([m], [2 * log(s)]), 2)));
  });
  it('walks through pictures of the same kind, which mixing the brightness does not', () => {
    const t = after(0.1), [a, b] = explorers[3].walk.map(i => pictures[i]), path = walk(t.coder, a, b, 7).map(p => nearest(p.pixels, pictures)), mixed = nearest(a.pixels.map((v, i) => (v + b.pixels[i]) / 2), pictures);
    expect(prose).toContain(`相差 ${two(mixed)}`); expect(prose).toContain('前三步都低於 0.25'); expect(path.slice(0, 3).every(v => v < 0.25)).toBe(true);
    expect(prose).toContain(`第 5 步相差 ${two(path[4])}，比混合還糟`); expect(path[4]).toBeGreaterThan(mixed);
  });
  const average = (l: number[]) => l.reduce((a, b) => a + b, 0) / l.length, pairs = pictures.flatMap((a, i) => pictures.slice(i + 1).map(b => [a, b])), inner = [1, 2, 3, 4, 5];
  const walked = (way: (a: typeof pictures[0], b: typeof pictures[0]) => number[]) => [true, false].map(same => average(pairs.filter(([a, b]) => (a.label === b.label) === same).flatMap(([a, b]) => way(a, b))));
  const mix = walked((a, b) => inner.map(k => nearest(a.pixels.map((v, i) => v + k / 6 * (b.pixels[i] - v)), pictures))), through = (t: Coding) => walked((a, b) => walk(t.coder, a, b, 7).slice(1, 6).map(p => nearest(p.pixels, pictures)));
  it('has the averages over every pair of pictures', () => {
    expect(pairs).toHaveLength(153);
    expect(tableAt(GEN03, 'gen03-walk', 0).map(r => r.slice(1))).toEqual([mix, through(after(null)), through(after(0.1))].map(r => r.map(two)));
    expect(through(after(null, 4))[1]).toBeLessThan(0.65 * mix[1]);
  });
  it('claims of the VAE only what every one of five seeds shows', () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const plain = after(null, seed), vae = after(0.1, seed), far = (t: Coding) => Math.max(...means(t).flat().map(Math.abs));
      expect(far(plain), String(seed)).toBeGreaterThan(2 * far(vae)); expect(meanNearest(vae.coder, pictures, seed), String(seed)).toBeLessThan(meanNearest(plain.coder, pictures, seed));
      through(vae).forEach((v, k) => expect(v, `${seed} ${k}`).toBeLessThan(mix[k]));
    }
  });
  it('draws much the same at a beta of 1, and differs by seed', () => {
    const t = after(1), spread = (c: Coding) => { const m = means(c); return Math.max(...m.map(v => v[0])) - Math.min(...m.map(v => v[0])); };
    expect(spread(t)).toBeLessThan(spread(after(0.1)) / 3); expect(last(after(1, 2).redraws)).toBeGreaterThan(10 * last(after(0.02, 2).redraws));
  });
});
