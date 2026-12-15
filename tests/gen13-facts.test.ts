import { describe, expect, it } from 'vitest';
import { CLIPS, GEN13, MOVES, STILL, VIDEO_PIPELINE, WAYS } from '@/content/curriculum/content/GEN13';
import { firstSettings, numbersOf, workOf } from '@/lib/ml/assemble';
import { shownNumber } from '@/lib/ml/chart';
import { clipSummary, framesOf, type VideoExplorer } from '@/lib/ml/video';
import { tableAt, textOf } from './support/lesson-facts';

/* GEN13's prose and tables, worked out again by the engine the page runs. */
const prose = textOf(GEN13), [still, moves] = GEN13.ml!.explorers as VideoExplorer[];
const of = (clips: typeof MOVES, look: number, seed = 1, first?: string) => clipSummary({ ...CLIPS, clips }, look, seed, first);
const row = (s: { whole: number; jumps: number }) => [String(s.whole), shownNumber(s.jumps)];
const START = MOVES[0].frames[0], heavy = VIDEO_PIPELINE.stages[2], tokensStage = VIDEO_PIPELINE.stages[1], base = firstSettings(VIDEO_PIPELINE.settings);

describe('GEN13', () => {
  it('has the explorers the prose speaks of: the still clips with two ways, the moving lamp with four and two first frames', () => {
    expect(still.ways).toEqual(WAYS.slice(0, 2)); expect(moves.ways).toEqual(WAYS);
    expect(moves.firsts.map(i => framesOf(MOVES)[i])).toEqual([MOVES[0].frames[0], MOVES[1].frames[0]]);
  });
  it('has the table of the still clips', () => {
    expect(tableAt(GEN13, 'gen13-frames', 0)).toEqual(WAYS.slice(0, 2).map(w => [w.label, ...row(of(STILL, w.look))]));
    expect(prose).toContain(`60 段裡只有 ${of(STILL, 0).whole} 段四格都是同一張圖`);
  });
  it('has the tables of the moving lamp, without and with a first frame', () => {
    expect(tableAt(GEN13, 'gen13-together', 0)).toEqual(WAYS.map(w => [w.label, ...row(of(MOVES, w.look))]));
    expect(tableAt(GEN13, 'gen13-modes', 1)).toEqual(WAYS.map(w => [w.label, ...row(of(MOVES, w.look, 1, START))]));
    expect(prose).toContain(`3 次移動平均有 ${shownNumber(of(MOVES, 0).jumps)} 次是跳格`);
    expect(prose).toContain(`「看前一格」只有 ${of(MOVES, 1).whole} 段是完整的範例`);
    expect(prose).toContain(`還是只有 ${of(MOVES, 1, 1, START).whole} 段完整`);
  });
  it('says where the lamps cross: the second column\'s second lamp is in 往右 and in 往下', () => {
    const cross = MOVES[0].frames[1]; expect(MOVES[1].frames[1]).toBe(cross); expect(cross.split('/')[1][1]).toBe('9');
  });
  it('has the table of costs, multiplied out', () => {
    const tokens = (s: typeof base) => numbersOf(tokensStage.out, s), ratio = (s: typeof base) => workOf(heavy, s) / workOf(heavy, base);
    const changes: [string, typeof base][] = [['不改', base], ['長度 10 秒', { ...base, seconds: 10 }], ['長度 2 秒', { ...base, seconds: 2 }], ['每秒 24 格', { ...base, fps: 24 }], ['寬 1280', { ...base, width: 1280 }]];
    expect(tableAt(GEN13, 'gen13-cost', 0)).toEqual(changes.map(([label, s]) => [label, tokens(s).toLocaleString('en-US'), shownNumber(ratio(s))]));
    expect(base).toEqual({ seconds: 5, fps: 16, width: 832, height: 480 });
    // The attention's work is the square of the tokens times the steps.
    expect(workOf(heavy, base)).toBe(50 * tokens(base) ** 2);
    // Only the tokens of the same time: one twentieth of them, for the 20 places in time of 5 seconds.
    const versus = (GEN13.ml!.explorers[2] as { versus: { out: Parameters<typeof numbersOf>[0] } }).versus.out, times = base.seconds * base.fps / 4;
    expect(numbersOf(heavy.out, base)).toBe(times * numbersOf(versus, base)); expect(prose).toContain(`5 秒的影片有 ${times} 個時間位置，每個 token 要看的只剩 1/${times}`);
  });
  it.each([1, 100, 200, 300, 400])('from seed %i: apart jumps, one frame back never jumps but turns, two frames back and at once are always whole', seed => {
    const [apart, one, two, all] = WAYS.map(w => of(MOVES, w.look, seed));
    expect(apart.whole).toBe(0); expect(apart.jumps).toBeGreaterThan(2);
    expect(one.jumps).toBe(0); expect(one.whole).toBeGreaterThanOrEqual(16); expect(one.whole).toBeLessThanOrEqual(26);
    expect([two, all]).toEqual([{ whole: 60, jumps: 0 }, { whole: 60, jumps: 0 }]);
    // A first frame given still turns at the crossings one frame back, and still jumps apart.
    const given = [0, 1].map(look => of(MOVES, look, seed, START)); expect(given[0].whole).toBe(0); expect(given[1].jumps).toBe(0); expect(given[1].whole).toBeGreaterThan(10); expect(given[1].whole).toBeLessThan(50);
    const [s0, s1] = [0, 1].map(look => of(STILL, look, seed)); expect(s0.whole).toBeLessThanOrEqual(3); expect(s0.jumps).toBeGreaterThan(1.5); expect(s1).toEqual({ whole: 60, jumps: 0 });
  });
  it('says the five seeds\' range of whole clips one frame back', () => {
    const wholes = [1, 100, 200, 300, 400].map(seed => of(MOVES, 1, seed).whole);
    expect(prose).toContain(`只有 ${Math.min(...wholes)} 到 ${Math.max(...wholes)} 段完整`);
  });
});
