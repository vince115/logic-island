import { describe, expect, it } from 'vitest';
import { contrastRatio, parseHex } from '@/lib/contrast';
import { regionOverviewIslands } from '@/lib/world/region-overview';
import { NAME_GAP, namesSubjects, placeNames, tagColour, type NameBox } from '@/lib/islands/name-places';

const stage = { left: 0, top: 0, right: 400, bottom: 300 };
const name = (id: string, left: number, top: number, more: Partial<NameBox> = {}): NameBox => ({ id, left, top, width: 100, height: 24, side: 'below', rank: 1, ...more });
const boxes = (names: NameBox[], steps: ReturnType<typeof placeNames>) => names.map(n => { const s = steps.get(n.id)!; return [n.left + s.dx, n.top + s.dy, n.left + s.dx + n.width, n.top + s.dy + n.height]; });
const apart = ([a, b, c, d]: number[], [e, f, g, h]: number[]) => c <= e || g <= a || d <= f || h <= b;

/** Where the names on the home map go (World Redesign P1). */
describe('names on the map', () => {
  it('leaves names that are clear of each other where they are', () => {
    const names = [name('a', 20, 20), name('b', 200, 20)];
    expect([...placeNames(names, stage).values()].map(s => [s.dx, s.dy])).toEqual([[0, 0], [0, 0]]);
  });

  it('moves names that would overlap apart, but not the chosen one, and never leaves one out', () => {
    const names = Array.from({ length: 7 }, (_, i) => name(`n${i}`, 150 + i * 12, 200 + (i % 3) * 6, { side: 'above', rank: i, width: 80 }));
    const steps = placeNames(names, stage), placed = boxes(names, steps);
    expect(steps.size).toBe(7);
    expect([steps.get('n0')!.dx, steps.get('n0')!.dy]).toEqual([0, 0]);
    placed.forEach((a, i) => placed.slice(i + 1).forEach(b => expect(apart(a, b)).toBe(true)));
    // A name over a building stays above it, with its point under it.
    for (const s of steps.values()) { expect(s.dy).toBeLessThanOrEqual(0); expect(Math.abs(s.dx)).toBeLessThanOrEqual(40); }
  });

  it('keeps a name on the stage, and off a label that does not move', () => {
    const [edge] = boxes([name('a', -30, 20)], placeNames([name('a', -30, 20)], stage));
    expect(edge[0]).toBeGreaterThanOrEqual(0);
    const fixed = [100, 100, 180, 120] as const, [box] = boxes([name('a', 110, 98)], placeNames([name('a', 110, 98)], stage, undefined, [fixed]));
    expect(apart(box, [...fixed])).toBe(true);
  });

  it('draws a name on its building only where there is no room above', () => {
    const low = Array.from({ length: 2 }, (_, i) => name(`n${i}`, 150, 4 + i, { side: 'above', rank: i + 1 })), placed = boxes(low, placeNames(low, stage));
    placed.forEach((a, i) => { expect(a[1]).toBeGreaterThanOrEqual(0); placed.slice(i + 1).forEach(b => expect(apart(a, b)).toBe(true)); });
  });

  it('steps past a building, but not far', () => {
    const steps = placeNames([name('a', 100, 100)], stage, undefined, [], [[130, 105, 160, 160]]);
    expect(steps.get('a')!.dx !== 0 || steps.get('a')!.dy !== 0).toBe(true);
    expect(placeNames([name('a', 100, 100)], stage, undefined, [], [[-500, -500, 900, 900]]).get('a')).toMatchObject({ dx: 0, dy: 0 });
  });

  it('does not jump between two places that are as good', () => {
    const near = (x: number) => [name('a', 100, 100, { rank: 0 }), name('b', x, 100, { rank: 1 })];
    let last = placeNames(near(130), stage);
    const first = last.get('b')!.step;
    for (const x of [129, 131, 128, 132]) { last = placeNames(near(x), stage, last); expect(last.get('b')!.step).toBe(first); }
    expect(NAME_GAP).toBeGreaterThan(0);
  });

  it('names subjects close up: sooner on the chosen island, and without flicker at the limit', () => {
    expect(namesSubjects(200, 1100, { chosen: false, shown: false })).toBe(false);
    expect(namesSubjects(300, 1100, { chosen: true, shown: false })).toBe(true);
    expect(namesSubjects(300, 1100, { chosen: false, shown: false })).toBe(false);
    expect(namesSubjects(700, 1100, { chosen: false, shown: false })).toBe(true);
    expect(namesSubjects(560, 1100, { chosen: false, shown: true })).toBe(true);
    expect(namesSubjects(560, 1100, { chosen: false, shown: false })).toBe(false);
  });

  it('puts white names on every island’s own colour, readable and still that hue', () => {
    const accents = (['cs', 'ai', 'design', 'web', 'sys'] as const).flatMap(r => regionOverviewIslands(r).map(i => i.accent));
    expect(accents).toHaveLength(29);
    for (const accent of [...accents, '#ffeb3b', '#ffffff']) {
      const tag = parseHex(tagColour(accent))!, own = parseHex(accent)!;
      expect(contrastRatio(tag, [255, 255, 255]), accent).toBeGreaterThanOrEqual(4.5);
      expect(tag.indexOf(Math.max(...tag)), accent).toBe(own.indexOf(Math.max(...own)));
    }
    expect(tagColour('#1a237e')).toBe('#1a237e');
  });
});
