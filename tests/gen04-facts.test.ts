import { describe, expect, it } from 'vitest';
import { GEN04 } from '@/content/curriculum/content/GEN04';
import { shownNumber } from '@/lib/ml/chart';
import { duel, type Duel } from '@/lib/ml/gan';
import { ganSpec, generateQueryValue, lastLosses, madeBy, reached, realsOf, SHOWN, type DuelExplorer, type DuelSetting } from '@/lib/ml/generate';
import { tableAt, textOf } from './support/lesson-facts';

/* GEN04's prose and tables, worked out again by the engine the page runs. */
const [first, trouble, told] = GEN04.ml!.explorers as DuelExplorer[], data = GEN04.ml!.datasets[0], real = realsOf(data, first), prose = textOf(GEN04), two = (v: number) => shownNumber(v, 0);
const known = new Map<string, Duel>();
const after = (s: DuelSetting, seed = s.seed) => { const key = JSON.stringify([s, seed]); let t = known.get(key); if (!t) { t = duel(real, ganSpec(first, { ...s, seed }, 2)); t.go(first.rounds); known.set(key, t); } return t; };
const shares = (s: DuelSetting, seed?: number) => reached(madeBy(after(s, seed).gan), real, 2);
const [even, strong, hasty] = trouble.settings;

describe('GEN04', () => {
  it('has 30 oranges of each size, around −2 and 2', () => {
    expect(real).toHaveLength(60); expect(real.filter(r => r.kind === 0 && r.value < -1)).toHaveLength(30); expect(real.filter(r => r.kind === 1 && r.value > 1)).toHaveLength(30);
  });
  it('makes both sizes when the two are even', () => {
    const [a, b] = shares(first.settings[0]), l = lastLosses(after(first.settings[0]));
    expect(prose).toContain(`有 ${shownNumber(100 * a)}% 落在小顆的範圍，${shownNumber(100 * b)}% 落在大顆的範圍，其餘的 ${shownNumber(100 * (1 - a - b))}% 掉在外面`);
    expect(prose).toContain(`判別器 ${two(l.discriminator)}、生成器 ${two(l.generator)}`);
  });
  it('has the table of the three settings', () => {
    expect(tableAt(GEN04, 'gen04-trouble', 0)).toEqual([even, strong, hasty].map(s => { const l = lastLosses(after(s)); return [`${s.label}（種子 ${s.seed}）`, s.rates.join('、'), two(l.generator), two(l.discriminator), ...shares(s).map(v => `${shownNumber(100 * v)}%`)]; }));
    expect(shares(strong)[1] * SHOWN).toBe(199);
  });
  // One training a test, so that no single test comes near the time limit.
  it.each([1, 2])('the strong judge from seed %s: both sizes still get their share', seed => { expect(Math.min(...shares(strong, seed))).toBeGreaterThan(0.4); });
  it('the strong judge from seed 4: every orange is small', () => { expect(shares(strong, 4)).toEqual([1, 0]); });
  it('the strong judge from seed 5: almost none is of either size', () => { expect(Math.max(...shares(strong, 5))).toBeLessThan(0.05); });
  it('the even pair from seed 5: far more large ones', () => { const [small, large] = shares(even, 5); expect(large).toBeGreaterThan(3 * small); });
  it('does what it is asked once both are told the size', () => {
    const t = after(told.settings[0]);
    expect(told.settings[0].told).toBe(true); expect([0, 1].map(k => reached(madeBy(t.gan, k), real, 2))).toEqual([[1, 0], [0, 1]]);
  });
  it('has the losses of three answers', () => {
    const loss = (r: number, m: number) => [generateQueryValue({ of: 'judge-loss', real: [r], made: [m] }, () => data), generateQueryValue({ of: 'make-loss', made: [m] }, () => data)].map(v => v.type === 'number' ? shownNumber(v.value, 2) : v.type);
    expect(tableAt(GEN04, 'gen04-minimax', 0).map(r => r.slice(1, 3))).toEqual([loss(0.9, 0.1), loss(0.5, 0.5), loss(0.2, 0.9)]);
  });
});
