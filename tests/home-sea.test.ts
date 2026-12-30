import { describe, expect, it } from 'vitest';
import { contrastRatio, parseHex } from '@/lib/contrast';
import { ENVIRONMENTS } from '@/lib/islands/environments';
import { VIVID_SEA, VIVID_SEA_TINT } from '@/lib/world/vivid';

const rgb = (hex: string) => parseHex(hex)!;
const hue = ([r, g, b]: readonly number[]) => { const max = Math.max(r, g, b), d = max - Math.min(r, g, b); return ((max === r ? (g - b) / d : max === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60 + 360) % 360; };
const light = (hex: string) => contrastRatio(rgb(hex), [0, 0, 0]);

describe('the home map’s sea', () => {
  it('goes from cyan at the shore straight into blue, darker with every step', () => {
    const [shore, ...blues] = VIVID_SEA;
    expect(hue(rgb(shore))).toBeGreaterThanOrEqual(185);
    expect(hue(rgb(shore))).toBeLessThanOrEqual(200);
    for (const c of blues) { expect(hue(rgb(c)), c).toBeGreaterThanOrEqual(200); expect(hue(rgb(c)), c).toBeLessThanOrEqual(225); }
    for (let i = 1; i < VIVID_SEA.length; i++) expect(light(VIVID_SEA[i]), VIVID_SEA[i]).toBeLessThan(light(VIVID_SEA[i - 1]));
    // No pale ring round an island: the shore itself is a full colour.
    const [r, , b] = rgb(shore);
    expect(b - r).toBeGreaterThanOrEqual(80);
  });

  it('has a tint for every time of day, and noon and sunset keep the blue as it is', () => {
    expect(Object.keys(VIVID_SEA_TINT).sort()).toEqual(Object.keys(ENVIRONMENTS).sort());
    expect(VIVID_SEA_TINT.noon).toBe('#ffffff');
    // The environments' own sunset tint reddens the sea; here red gains almost nothing on green.
    const [r, g] = rgb(VIVID_SEA_TINT.sunset);
    expect(r - g).toBeLessThanOrEqual(10);
  });
});
