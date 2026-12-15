import { describe, expect, it } from 'vitest';
import { EDITING, GEN12, MASKS } from '@/content/curriculum/content/GEN12';
import { shownNumber } from '@/lib/ml/chart';
import { editSummary, madeOf, type EditExplorer } from '@/lib/ml/generate';
import { tableAt, textOf } from './support/lesson-facts';

/* GEN12's prose and tables, worked out again by the engine the page runs. */
const [strength] = GEN12.ml!.explorers as EditExplorer[], prose = textOf(GEN12), from = (picture: number, level: number, seed = 1) => editSummary(EDITING, picture, { level }, seed), made = (picture: number, m: keyof typeof MASKS, seed = 1) => editSummary(EDITING, picture, { made: madeOf(MASKS[m]) }, seed).counts;

describe('GEN12', () => {
  it('has the table of strengths', () => {
    expect(tableAt(GEN12, 'gen12-start', 0)).toEqual([...strength.strengths].sort((a, b) => a - b).map(level => { const e = from(0, level); return [`第 ${level} 級`, String(e.counts[0]), shownNumber(e.turned)]; }));
  });
  it('has the table of masks, and the 叉 that became a 5', () => {
    expect(tableAt(GEN12, 'gen12-mask', 0)).toEqual(EDITING.source.pictures.map((p, i) => [p.label, ...(['middle', 'bottom'] as const).map(m => String(made(i, m)[i]))]));
    expect(tableAt(GEN12, 'gen12-outpaint', 0)).toEqual(EDITING.source.pictures.map((p, i) => [p.label, ...(['rim1', 'rim2', 'rim3'] as const).map(m => String(made(i, m)[i]))]));
    expect(prose).toContain(`「叉」有 ${made(3, 'bottom')[2]} 次補成「5」`); expect(made(3, 'bottom').slice(0, 2)).toEqual([0, 0]);
    const outside = [0, 1, 2, 3].map(i => made(i, 'rim2')[i]); expect(prose).toContain(`2 格時只剩 ${Math.min(...outside)} 到 ${Math.max(...outside)} 次`);
  });
  it('says that the 16 lamps that are kept tell the four pictures apart', () => {
    const keep = madeOf(MASKS.rim2).map(m => !m); expect(keep.filter(Boolean)).toHaveLength(16);
    expect(new Set(EDITING.source.pictures.map(p => [...p.art.replaceAll('/', '')].filter((_, i) => keep[i]).join(''))).size).toBe(4);
  });
  it.each([1, 100, 200, 300, 400])('from seed %i: little changes up to 40, the ring is enough for the middle, and the outside is the least sure', seed => {
    for (let i = 0; i < 4; i++) {
      expect(from(i, 20, seed).counts[i]).toBe(60); expect(from(i, 40, seed).counts[i]).toBeGreaterThanOrEqual(50); expect(from(i, 80, seed).counts[i]).toBeLessThanOrEqual(30);
      const [middle, bottom, one, two, three] = (['middle', 'bottom', 'rim1', 'rim2', 'rim3'] as const).map(m => made(i, m, seed)[i]); expect([middle, one]).toEqual([60, 60]); expect(bottom).toBeGreaterThanOrEqual(50); expect(two).toBeLessThanOrEqual(45); expect(three).toBeLessThan(two);
    }
  });
});
