import { describe, expect, it } from 'vitest';
import { GEN09 } from '@/content/curriculum/content/GEN09';
import { attend, callsOf, numbersOf, workOf, type AttentionExplorer, type StagesExplorer } from '@/lib/ml/assemble';
import { shownNumber } from '@/lib/ml/chart';
import { tableAt, textOf } from './support/lesson-facts';

/* GEN09's prose and tables, worked out again by the engine the page runs. */
const [stages, attention, colours] = GEN09.ml!.explorers as [StagesExplorer, AttentionExplorer, AttentionExplorer], prose = textOf(GEN09), whole = (v: number) => v.toLocaleString('en-US'), percent = (v: number) => `${shownNumber(v * 100)}%`;
const row = (label: string, without = '') => attend(attention.patches.find(p => p.label === label)!.query, attention.words.filter(w => w.label !== without).map(w => w.key));

describe('GEN09', () => {
  it('has the sizes of three pictures', () => {
    const at = (width: number, height: number) => { const s = { width, height, steps: 20 }, net = stages.stages[1]; return [`${whole(width)} × ${whole(height)}`, `${width / 8} × ${height / 8} × 4`, whole(numbersOf(net.out, s)), whole(workOf(net, s))]; };
    expect(tableAt(GEN09, 'gen09-latent', 0)).toEqual([at(512, 512), at(768, 512), at(1024, 1024)]);
  });
  it('says what working on the pixels would take, and which station repeats', () => {
    const s = { width: 512, height: 512, steps: 20 }, image = numbersOf(stages.versus!.out, s), latent = numbersOf(stages.stages[1].out, s);
    expect(prose).toContain(`有 ${whole(image)} 個數字，潛在表示只有 ${whole(latent)} 個，相差 ${image / latent} 倍`);
    expect(stages.stages.map(x => callsOf(x, s))).toEqual([1, 20, 1]);
    // Exercise 1: thirty steps together are fewer numbers than one picture.
    const tall = { width: 512, height: 768, steps: 30 }; expect(workOf(stages.stages[1], tall)).toBeLessThan(numbersOf(stages.stages[2].out, tall));
  });
  it('has the shares of three parts, and what is left of one without 帽子', () => {
    expect(tableAt(GEN09, 'gen09-attention', 0)).toEqual(['帽子', '貓的頭', '草地'].map(l => [l, ...row(l).map(percent)]));
    const before = row('帽子'), after = row('帽子', '帽子'); expect(prose).toContain(`有 ${percent(after[0])} 在聽「紅色」`);
    expect([after[0] / before[0], after[1] / before[2]].map(v => v.toFixed(2))).toEqual(['2.66', '2.66']);
  });
  it('gives the hat more of its own colour, and some of the other one', () => {
    const [red, , blue] = attend(colours.patches[0].query, colours.words.map(w => w.key)); expect(prose).toContain(`分給「紅色」${percent(red)}，卻也分給「藍色」${percent(blue)}`); expect(red).toBeGreaterThan(2 * blue);
  });
  it('tells four times the places from sixteen times the pairs', () => { const places = (side: number) => (side / 8) ** 2; expect([places(1024) / places(512), (places(1024) / places(512)) ** 2]).toEqual([4, 16]); });
  it('names the whole board, and the row and column exercise 2 sends the reader to', () => {
    expect(attention.patches).toHaveLength(16); expect(attention.patches[1].label).toBe('帽子');
  });
});
