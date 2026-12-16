import { describe, expect, it } from 'vitest';
import { deployQueryValue, isServing, outcome, servingProblems, type DeployQuery } from '@/lib/ml/deploy';
import { clearOf, examOf, heatmapProblems, isHeatmap, placesOf, teaching, without, type InspectQuery } from '@/lib/ml/inspect';
import { mlQueryValue, shapeOf, type MlQuery } from '@/lib/ml/lesson';
import { blockAround, drawPictureNet, drawPictures, learned, look, markBlock, rightOf } from '@/lib/ml/picture-net';
import { arrivals } from '@/lib/ml/serving';
import { CLASS, HEATMAP, SERVING } from './support/heatmap-serving-examples';

/* ENG-DL10: what DL23 and DL24 put in content.ml: the explorers' settings, the queries their exercises are checked by, and what is refused. */
const value = (q: unknown) => { const v = mlQueryValue(q as MlQuery, { datasets: [] }); if (v.type !== 'number') throw new Error(v.type); expect(shapeOf(q as MlQuery)).toBe('number'); return v.value; };
const net = learned(drawPictureNet(8, 6, 1), drawPictures({ ...CLASS.pictures, marking: 'plus' }), CLASS.learn), base = { ...CLASS, net: 'plus' as const, on: 'cross' as const };

describe('looking into a network', () => {
  it('shows the same pictures whatever the marking, each with its stamp clear of the corner', () => {
    const [none, cross] = (['none', 'cross'] as const).map(m => clearOf(CLASS, m, 8)), corner = markBlock(CLASS.pictures);
    expect(none).toHaveLength(8); expect(none.map(p => [p.row, p.column, p.plus])).toEqual(cross.map(p => [p.row, p.column, p.plus])); expect(cross.map(p => p.marked)).toEqual(cross.map(p => !p.plus)); expect(none.some(p => p.marked)).toBe(false);
    expect(new Set(none.map(p => p.plus)).size).toBe(2);
    for (const p of none) { const at = placesOf(CLASS, p); expect(at.stamp).toEqual(blockAround(8, p.row, p.column)); expect(at.stamp.filter(i => corner.includes(i))).toEqual([]); expect([...at.stamp, ...at.mark, ...at.rest].sort((a, b) => a - b)).toEqual(p.cells.map((_, i) => i)); }
    expect(examOf(CLASS, 'none').length).toBe(200); expect(examOf(CLASS, 'none').some(p => blockAround(8, p.row, p.column).some(i => corner.includes(i)))).toBe(true);
  });
  it('trains as picture-net.ts does, and answers queries with the same network', () => {
    const l = teaching(CLASS, 'plus'); while (!l.done) l.go(7); expect(l.net).toEqual(net);
    const p = clearOf(CLASS, 'cross', 8)[2], score = look(net, p.cells).score;
    expect(value({ ...base, of: 'picture-right' })).toBe(rightOf(net, examOf(CLASS, 'cross'))); expect(value({ ...base, of: 'picture-score', picture: 3 })).toBe(score);
    const heat = (place: string, kind = 'signed') => value({ ...base, of: 'picture-heat', picture: 3, heat: kind, place });
    expect(heat('stamp') + heat('mark') + heat('rest')).toBeCloseTo(score - net.offset, 10); expect(heat('mark', 'cam')).toBeGreaterThanOrEqual(heat('mark'));
    expect(value({ ...base, of: 'picture-without', picture: 3, what: 'mark' })).toBe(without(CLASS, net, p, 'mark')); expect(value({ ...base, of: 'picture-without', picture: 3, what: 'stamp' })).not.toBe(without(CLASS, net, p, 'mark'));
  });
  it('refuses queries and explorers that name something that is not there', () => {
    for (const q of [{ of: 'picture-score', picture: 0 }, { of: 'picture-score', picture: 9 }, { of: 'picture-heat', picture: 1, heat: 'warm', place: 'mark' }, { of: 'picture-heat', picture: 1, heat: 'cam', place: 'left' }, { of: 'picture-right', net: 'both' }, { of: 'picture-right', maps: 1 }, { of: 'picture-right', exam: { count: 200, seed: 100 } }]) expect(() => value({ ...base, ...q } as InspectQuery), JSON.stringify(q)).toThrow();
    expect(heatmapProblems(HEATMAP)).toEqual([]); expect([isHeatmap(HEATMAP), isHeatmap(SERVING)]).toEqual([true, false]);
    for (const [wrong, message] of [[{ title: ' ' }, 'title'], [{ views: [] }, 'views'], [{ nets: [] }, 'networks'], [{ nets: [HEATMAP.nets[0], { ...HEATMAP.nets[0], label: '另一個' }] }, 'networks'], [{ exams: [HEATMAP.exams[0], HEATMAP.exams[0]] }, 'exams'], [{ heats: undefined }, 'exactly with the maps view'], [{ views: ['check'] }, 'exactly with the maps view'], [{ heats: ['cam', 'cam'] }, 'distinct maps'], [{ shown: 9 }, '2…8 pictures'], [{ exam: { count: 4, seed: 200 } }, 'a clear corner'], [{ exam: { count: 200, seed: 100 } }, 'another seed'], [{ maps: 9 }, '2…8 maps'], [{ learn: { ...CLASS.learn, rate: 0 } }, 'learning rate']] as const) expect(heatmapProblems({ ...HEATMAP, ...wrong } as typeof HEATMAP).join('; '), message).toContain(message);
    expect(heatmapProblems({ ...HEATMAP, views: ['check'], heats: undefined, shown: undefined })).toEqual([]);
  });
});

describe('requests in batches', () => {
  const rules = { fixed: 8, each: 1, most: 2, wait: 0 }, times = [0, 1, 2, 3, 40];
  it('answers queries about a few that can be worked out by hand', () => {
    // 0 starts alone and ends at 9; 1 and 2 start then and end at 19; 3 starts then and ends at 28; 40 comes to a free worker.
    const of = (what: string) => times.map((_, i) => value({ of: 'served', times, rules, request: i + 1, what }));
    expect([of('batch'), of('start'), of('end'), of('late')]).toEqual([[1, 2, 2, 3, 4], [0, 9, 9, 19, 40], [9, 19, 19, 28, 49], [9, 18, 17, 25, 9]]);
    for (const request of [0, 6, 1.5]) expect(() => value({ of: 'served', times, rules, request, what: 'late' })).toThrow('1…5');
  });
  it('refuses the percentiles of a line that only grows, and still says how much is asked of the worker', () => {
    const many = (every: number, what: string, most = 1) => value({ of: 'serving', every, count: 400, seed: 1, rules: { ...rules, most }, what }), at = arrivals(12, 400, 1);
    expect(many(12, 'load')).toBeCloseTo(0.75, 12); expect(many(6, 'load')).toBeCloseTo(1.5, 12); expect(many(6, 'capacity')).toBeCloseTo(1000 / 9, 9);
    for (const what of ['p50', 'p95', 'second', 'size']) { expect(() => many(6, what)).toThrow('only grows'); expect(() => many(9, what)).toThrow('only grows'); expect(many(12, what)).toBe(outcome(at, 12, { ...rules, most: 1 }).measures[what as 'p50']); expect(many(6, what, 16)).toBeGreaterThan(0); }
    expect(() => value({ of: 'serving', every: 12, count: 400, seed: 1, rules: { ...rules, most: 0 }, what: 'p50' } as DeployQuery)).toThrow(); expect(() => deployQueryValue({ of: 'serving', every: 0, count: 400, seed: 1, rules, what: 'load' })).toThrow();
  });
  it('accepts the example and refuses broken settings', () => {
    expect(servingProblems(SERVING)).toEqual([]); expect(servingProblems({ ...SERVING, unit: '段' })).toEqual([]); expect([isServing(SERVING), isServing(HEATMAP)]).toEqual([true, false]);
    for (const [wrong, message] of [[{ description: '' }, 'title'], [{ views: ['queue', 'queue'] }, 'one view'], [{ costs: [] }, 'costs'], [{ costs: [{ label: '甲', fixed: 0, each: 0 }] }, 'takes some'], [{ everies: [0] }, 'between arrivals'], [{ mosts: [1, 1] }, 'sizes'], [{ mosts: [65] }, 'sizes'], [{ waits: [-1] }, 'to wait'], [{ count: 19 }, '20…'], [{ seed: -1 }, 'seed'], [{ unit: '' }, 'unit'], [{ unit: '張圖' }, 'unit']] as const) expect(servingProblems({ ...SERVING, ...wrong } as typeof SERVING).join('; '), message).toContain(message);
  });
});
