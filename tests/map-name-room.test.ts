import { describe, expect, it } from 'vitest';
import { nameShift } from '../src/lib/islands/hex-framing';

// P1-53: a name on the map is 117 px wide whatever the zoom, so beside an island near the edge it was cut by the stage.
const ends = (x: number, side: 'left' | 'right' | 'above' | 'below', width: number) => side === 'left' ? [x - width, x] : side === 'right' ? [x, x + width] : [x - width / 2, x + width / 2];
const shown = (x: number, side: 'left' | 'right' | 'above' | 'below', width: number, stage: number) => ends(x, side, width).map(e => e + nameShift(x, side, width, stage));

describe('the names of the islands near the edge of the map', () => {
  it('a name with enough room stays where it is', () => {
    expect(nameShift(200, 'left', 117, 744)).toBe(0);
    expect(nameShift(500, 'right', 117, 744)).toBe(0);
    expect(nameShift(300, 'above', 129, 744)).toBe(0);
  });
  it('a name that would be cut is moved just inside, 6 px from the edge, on either side', () => {
    expect(shown(100, 'left', 117, 744)).toEqual([6, 123]);
    expect(shown(641, 'right', 117, 744)).toEqual([621, 738]);
    expect(shown(30, 'below', 105, 744)[0]).toBe(6);
  });
  it('an island that has left the view takes its name with it, without a jump', () => {
    for (const side of ['left', 'right', 'above', 'below'] as const) {
      expect(shown(-400, side, 117, 744)[1]).toBeLessThan(0);
      expect(shown(1200, side, 117, 744)[0]).toBeGreaterThan(744);
      let last = shown(-400, side, 117, 744)[0];
      for (let x = -399; x <= 1200; x++) { const now = shown(x, side, 117, 744)[0]; expect(now - last, `${side} ${x}`).toBeGreaterThanOrEqual(0); expect(now - last, `${side} ${x}`).toBeLessThanOrEqual(2); last = now; }
    }
  });
  it('before the name has been measured nothing moves', () => expect(nameShift(3, 'left', 0, 744)).toBe(0));
});
