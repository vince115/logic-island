import { describe, expect, it } from 'vitest';
import { GEN15, MELODIES, SPECTROGRAMS, TUNES } from '@/content/curriculum/content/GEN15';
import { chancesOf, counted, sequenceSummary, type MelodyExplorer } from '@/lib/ml/sequence';
import { tableAt, textOf } from './support/lesson-facts';

/* GEN15's prose and tables, worked out again by the engine the page runs. */
const prose = textOf(GEN15), [melody, condition] = GEN15.ml!.explorers as MelodyExplorer[];
const two = (x: number) => String(Math.round(x * 100) / 100);
const after = (token: string, temperature = 1, tag?: string) => chancesOf(counted(TUNES, 1, tag)(['Sol']), temperature).find(c => c.token === token);
const summary = (order: number, seed = 1) => sequenceSummary(MELODIES, { order, temperature: 1 }, seed);
const SEEDS = [1, 100, 200, 300, 400];

describe('GEN15', () => {
  it('has the explorers the prose speaks of', () => {
    expect(melody.orders).toEqual([1, 2, 3, 4]); expect(condition).toMatchObject({ orders: [1], temperatures: [1, 0.5, 2], tagged: true, openings: [0, 3], opening: 2 });
    expect(TUNES.every(t => t.notes.length === 8)).toBe(true); expect([...new Set(TUNES.map(t => t.tag))]).toEqual(['輕快', '安靜']);
    expect(SPECTROGRAMS.map(s => s.label)).toEqual(['往上的音階', '往下的音階', '和弦', '鼓點']);
  });
  it('has the table of what comes after Sol', () => {
    const rows = chancesOf(counted(TUNES, 1)(['Sol']), 1).sort((a, b) => b.count - a.count);
    expect(tableAt(GEN15, 'gen15-tokens', 0)).toEqual(rows.map(c => [c.token === '$' ? '結束' : c.token, String(c.count), two(c.chance)]));
  });
  it('has the table of contexts, and what it says of length and copying', () => {
    expect(tableAt(GEN15, 'gen15-context', 0)).toEqual([1, 2, 3, 4].map(order => { const s = summary(order); return [`看前 ${order} 個音`, String(s.copies), String(s.fresh), String(s.unfinished), String(s.fits)]; }));
    const fits = [1, 2].map(order => summary(order).fits); expect(prose).toContain(`只有 ${Math.min(...fits)} 到 ${Math.max(...fits)} 段剛好 8 個音`);
    expect(prose).toContain(`60 段裡有 ${summary(4).copies} 段和某段範例一模一樣`);
  });
  it.each(SEEDS)('from seed %i: short contexts make new melodies of the wrong length, long ones fit only by copying', seed => {
    for (const order of [1, 2]) { const s = summary(order, seed); expect(s.fresh).toBeGreaterThanOrEqual(45); expect(s.fits).toBeLessThanOrEqual(6); expect(s.copies).toBeLessThanOrEqual(3); }
    for (const order of [3, 4]) { const s = summary(order, seed); expect(s.fits).toBe(s.copies); }
    expect(summary(3, seed).copies).toBeGreaterThanOrEqual(12); expect(summary(4, seed).copies).toBeGreaterThan(summary(3, seed).copies);
  });
  it('has the table of conditions, and the temperatures', () => {
    expect(tableAt(GEN15, 'gen15-condition', 0)).toEqual([['不指定條件', two(after('Mi')!.chance)], ['條件「輕快」', two(after('Mi', 1, '輕快')!.chance)], ['條件「安靜」', '0（只會接 Fa）']]);
    expect(after('Mi', 1, '安靜')).toBeUndefined(); expect(after('Fa', 1, '安靜')!.chance).toBe(1);
    expect(prose).toContain(`從 ${two(after('Mi')!.chance)} 升到 ${two(after('Mi', 0.5)!.chance)}；溫度 2 時降到 ${two(after('Mi', 2)!.chance)}`);
  });
  it('the 輕快 counts after Sol are the exercise\'s explanation', () => {
    expect(counted(TUNES, 1, '輕快')(['Sol'])).toEqual([{ token: 'Mi', count: 4 }, { token: 'Sol', count: 1 }, { token: 'La', count: 3 }, { token: '$', count: 1 }]);
  });
});
