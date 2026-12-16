import { describe, expect, it } from 'vitest';
import { exactNearest, graphOf, nearestProblems, nearestRun, walk, type NearestExplorer, type Point } from '@/lib/llm/graph-search';

// A fixed sequence, the same on every machine (a small linear congruential generator on whole numbers).
const points = (n: number, seed: number): Point[] => { let s = seed; const next = () => (s = (s * 1103515245 + 12345) % 2147483648) % 101; const out: Point[] = []; while (out.length < n) { const p = { id: `p${out.length + 1}`, x: next(), y: next() }; if (!out.some(o => o.x === p.x && o.y === p.y)) out.push(p); } return out; };
const line: Point[] = [0, 10, 20, 30, 41].map((x, i) => ({ id: `l${i}`, x, y: 0 }));

describe('the nearest points, by looking at all and by walking (ENG-LLM-H, LLM15)', () => {
  it('links each point with its nearest, both ways', () => {
    const g = graphOf(line, 1); expect(g.get('l0')).toEqual(['l1']); expect(g.get('l3')).toEqual(['l2', 'l4']); expect(g.get('l4')).toEqual(['l3']);
  });
  it('walks a line by hand: one neighbour after another, and stops when the next is farther than the worst it keeps', () => {
    const steps = walk(line, graphOf(line, 1), 'l0', { x: 22, y: 0 }, 1); expect(steps.map(s => s.at)).toEqual(['l0', 'l1', 'l2']); expect(steps.at(-1)!.best).toEqual([{ id: 'l2', d2: 4 }]); expect(steps.at(-1)!.count).toBe(4);
  });
  it('never works out a distance twice, and never more than there are points', () => {
    for (const seed of [1, 2, 3]) { const p = points(40, seed), g = graphOf(p, 4); for (const w of [1, 3, 10, 40]) { const s = walk(p, g, 'p1', { x: 50, y: 50 }, w), seen = s.flatMap(x => x.looked); expect(new Set(seen).size).toBe(seen.length); expect(s.at(-1)!.count).toBe(seen.length + 1); expect(seen.length).toBeLessThan(40); } }
  });
  it('finds what looking at all finds once it keeps enough, wherever the walk can get to', () => {
    for (const seed of [1, 2, 3, 4, 5]) { const p = points(50, seed), g = graphOf(p, 5), reach = new Set(['p1']); for (const id of reach) for (const n of g.get(id)!) reach.add(n); const can = p.filter(o => reach.has(o.id));
      for (const q of [{ x: 10, y: 80 }, { x: 60, y: 40 }]) expect(walk(p, g, 'p1', q, 50).at(-1)!.best.slice(0, 3)).toEqual(exactNearest(can, q, 3)); }
  });
  it('gives recall as the share of the true nearest that was found', () => {
    // Two groups far apart, with one way between them: a narrow walk stays in the first.
    const p: Point[] = [{ id: 'a', x: 0, y: 0 }, { id: 'b', x: 5, y: 0 }, { id: 'c', x: 11, y: 0 }, { id: 'd', x: 11, y: 30 }, { id: 'e', x: 40, y: 1 }, { id: 'f', x: 45, y: 0 }];
    const x: NearestExplorer = { view: 'nearest', id: 'x', title: 't', description: 'd', points: p, links: 2, entry: 'a', queries: [{ id: 'q', label: 'q', x: 43, y: 0 }], query: 'q', k: 2, widths: [2, 6], width: 2 };
    const r = nearestRun(x, 'q', 6); expect(r.exact.map(e => e.id)).toEqual(['f', 'e']); expect(r.recall).toBe(1); expect(r.bruteCount).toBe(6);
    const short = nearestRun({ ...x, points: p.map(o => o.id === 'c' ? { ...o, x: 6 } : o), links: 1 }, 'q', 2); expect(short.recall).toBeLessThan(1);
  });
  it('refuses what a lesson may not have', () => {
    const x: NearestExplorer = { view: 'nearest', id: 'x', title: 't', description: 'd', points: line, links: 2, entry: 'l0', queries: [{ id: 'q', label: 'q', x: 22, y: 0 }], query: 'q', k: 2, widths: [2, 4], width: 2 }, bad = (c: Partial<NearestExplorer>) => nearestProblems({ ...x, ...c }).join('\n');
    expect(nearestProblems(x)).toEqual([]); expect(bad({ queries: [{ id: 'q', label: 'q', x: 25, y: 0 }] })).toMatch(/as near as each other/); expect(bad({ entry: 'no' })).toMatch(/to begin at/); expect(bad({ widths: [1, 4], width: 4 })).toMatch(/go up from the number wanted/);
    expect(bad({ points: [...line, { id: 'far', x: 100, y: 100 }, { id: 'far2', x: 100, y: 99 }, { id: 'far3', x: 99, y: 99 }] })).toMatch(/can never get to far/); expect(bad({ points: [...line, { id: 'same', x: 0, y: 0 }] })).toMatch(/same place/); expect(bad({ points: line.map(p => ({ ...p, y: 0.5 })) })).toMatch(/whole number/);
  });
});
