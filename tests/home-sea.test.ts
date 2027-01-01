import { describe, expect, it } from 'vitest';
import { contrastRatio, parseHex } from '@/lib/contrast';
import { ENVIRONMENTS, type EnvironmentId } from '@/lib/islands/environments';
import { homeMap } from '@/lib/islands/home-map';
import { hexToWorld } from '@/lib/islands/hex';
import { planetMap } from '@/lib/planet/planet-map';
import { direction } from '@/lib/planet/sphere';
import { chartSea, paintSea, planetSea } from '@/lib/world/home-sea';
import { HOME_SEA } from '@/lib/world/vivid';

/*
 * 2026-12-31: the owner made Science Island's sea the standard of the whole series. What counts is what is seen, so this file
 * has Science Island's colours and light (its apps/web/world/engine/environment.ts, commit 438532d) and works out both screens
 * as three.js does; both are drawn with its NeutralToneMapping.
 */
type Rgb = number[];
type Light = { ambient: [string, number]; sky: [string, number]; sun: [string, number, readonly number[]] };
const SCIENCE: Record<EnvironmentId, Light & { sea: string[]; /** The open sea as it was measured there. */ open: string }> = {
  morning: { sea: ['#6fdcf0', '#4aaeea', '#3a88e6', '#3886e4'], open: '#1d74c6', ambient: ['#e6ebff', .8], sky: ['#e2ebff', 1.15], sun: ['#ffd79a', 3.1, [21, 13.5, 8]] },
  noon: { sea: ['#62dcf4', '#36a8f2', '#2474d8', '#2272d6'], open: '#1075db', ambient: ['#ffffff', .62], sky: ['#f3fbff', .95], sun: ['#fffaf0', 2.8, [-12, 20, 11]] },
  sunset: { sea: ['#86c8f6', '#6a9cee', '#5a84e6', '#5780e2'], open: '#414d9f', ambient: ['#ffdccd', .8], sky: ['#cbbfee', 1.15], sun: ['#ff9a55', 3.6, [-20, 9.5, 14]] },
  dusk: { sea: ['#52b8e0', '#3a86d8', '#2f6cc8', '#2d69c4'], open: '#033f97', ambient: ['#a3add0', .5], sky: ['#8f9cc8', .72], sun: ['#d3defc', 1.5, [-9, 18, 14]] },
};
const TIMES = Object.keys(SCIENCE) as EnvironmentId[];
const rgb = (hex: string) => parseHex(hex)!, linear = (hex: string): Rgb => rgb(hex).map(v => v / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
const shown = (c: Rgb) => c.map(v => Math.round(255 * Math.max(0, Math.min(1, v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055))));
/** A level sea under a light: what it sends back, before any tone mapping (highlights, a level or two, left out). */
const lit = (hex: string, { ambient, sky, sun }: Light): Rgb => {
  const [a, s, d] = [ambient, sky, sun].map(l => linear(l[0])), high = sun[2][1] / Math.hypot(...sun[2]);
  return linear(hex).map((v, i) => v * (a[i] * ambient[1] + s[i] * sky[1] + d[i] * sun[1] * high) / Math.PI);
};
/** three.js's NeutralToneMapping. */
const neutral = (c: Rgb): Rgb => {
  const x = Math.min(...c), low = c.map(v => v - (x < .08 ? x - 6.25 * x * x : .04)), peak = Math.max(...low), d = 1 - .76;
  if (peak < .76) return low;
  const to = 1 - d * d / (peak + d - .76), g = 1 - 1 / (.15 * (peak - to) + 1);
  return low.map(v => v * to / peak * (1 - g) + to * g);
};
const here = (time: EnvironmentId): Light => { const e = ENVIRONMENTS[time]; return { ambient: [e.ambient.color, e.ambient.intensity], sky: [e.hemisphere.sky, e.hemisphere.intensity], sun: [e.sun.color, e.sun.intensity, e.sun.position] }; };
const apart = (a: Rgb, b: Rgb) => Math.max(...a.map((v, i) => Math.abs(v - b[i])));
const light = (c: Rgb) => contrastRatio(c as unknown as readonly [number, number, number], [0, 0, 0]);

describe('the home map’s sea is seen as Science Island’s', () => {
  it.each(TIMES)('%s: the colours of the chart are the same on both screens, and the open sea is the one measured there', time => {
    HOME_SEA.chart[time].forEach((written, i) => {
      const seen = shown(neutral(lit(written, here(time)))), wanted = shown(neutral(lit(SCIENCE[time].sea[i], SCIENCE[time])));
      expect(apart(seen, wanted), `${written}: ${seen}, Science Island ${wanted}`).toBeLessThanOrEqual(8);
      if (i === 2) expect(apart(seen, [...rgb(SCIENCE[time].open)]), `${written}: ${seen}`).toBeLessThanOrEqual(8);
    });
  });

  it.each(TIMES)('%s: from the coast out every step is darker, on the chart and on the planet, and the open sea is blue', time => {
    for (const sea of [HOME_SEA.chart[time], HOME_SEA.planet[time]]) {
      const seen = sea.map(c => shown(neutral(lit(c, here(time)))));
      for (let i = 1; i < 4; i++) expect(light(seen[i])).toBeLessThan(light(seen[i - 1]));
      const [r, g, b] = seen[2];
      expect(g).toBeGreaterThan(r);
      expect(b - g).toBeGreaterThanOrEqual(60);
    }
  });

  it.each(TIMES)('%s: the chart’s white caption is readable on the open sea by itself, with no plate or shadow', time => {
// What was measured there, and by how much this side differs from it: `lit` leaves out highlights, a few levels at noon.
    const { sea, open } = SCIENCE[time], ours = shown(neutral(lit(HOME_SEA.chart[time][2], here(time)))), theirs = shown(neutral(lit(sea[2], SCIENCE[time])));
    const seen = [...rgb(open)].map((v, i) => v + ours[i] - theirs[i]) as unknown as readonly [number, number, number];
    expect(contrastRatio([255, 255, 255], seen), `${seen}`).toBeGreaterThanOrEqual(4.5);
  });

  it('has colours of its own for every time of day, not one set under a tint', () => {
    for (const view of [HOME_SEA.chart, HOME_SEA.planet]) {
      expect(Object.keys(view).sort()).toEqual(Object.keys(ENVIRONMENTS).sort());
      for (let i = 0; i < 4; i++) expect(new Set(TIMES.map(t => view[t][i])).size).toBe(4);
    }
  });
});

describe('where the water is deep', () => {
  const { world } = homeMap('wide').layout, sea = chartSea(world), colours = HOME_SEA.chart.noon, painted = paintSea(sea, colours), pixel = (data: Uint8Array, k: number) => [...data.slice(k * 4, k * 4 + 3)];
  const at = (x: number, z: number) => Math.floor((z - sea.z0) / sea.d * sea.height) * sea.width + Math.floor((x - sea.x0) / sea.w * sea.width);
  const tiles = world.settlements.flatMap(s => s.tiles.map(t => hexToWorld(t, world.size))), coast = (k: number) => { const x = sea.x0 + (k % sea.width + .5) * sea.step, z = sea.z0 + (Math.floor(k / sea.width) + .5) * sea.step; return Math.min(...tiles.map(t => Math.hypot(t[0] - x, t[1] - z))) - world.size * Math.sqrt(3) / 2; };

  it('every tile lies at the shore’s colour, and the rim of the picture is the open sea of the frame around it', () => {
    for (const t of tiles) expect(sea.depth[at(...t)]).toBeLessThanOrEqual(.1);
    for (let i = 0; i < sea.width; i++) for (const k of [i, (sea.height - 1) * sea.width + i]) expect(pixel(painted, k)).toEqual([...rgb(colours[2])]);
    for (let j = 0; j < sea.height; j++) for (const k of [j * sea.width, (j + 1) * sea.width - 1]) expect(pixel(painted, k)).toEqual([...rgb(colours[2])]);
  });

  it('is one even colour in the open, on the chart: no patches from four units off the coast on', () => {
    const open = [...sea.depth.keys()].filter(k => coast(k) > 4);
    expect(open.length).toBeGreaterThan(1000);
    expect(new Set(open.map(k => sea.depth[k]))).toEqual(new Set([2]));
  });

  it('paints the four colours at 0, 1, 2 and 3', () => {
    const data = paintSea({ width: 4, height: 1, depth: Float32Array.of(0, 1, 2, 3) }, colours);
    expect([0, 1, 2, 3].map(k => pixel(data, k))).toEqual(colours.map(c => [...rgb(c)]));
  });

  it('is the same round the planet: the shore’s colour at every tile, deepest far from land, shallower round a reef', () => {
    const map = planetMap(), reef = direction({ lon: -140, lat: -50 }), wide = 384, round = planetSea(map, [reef], wide), of = (lon: number, lat: number) => round.depth[Math.floor((lat + 90) / 180 * round.height) * wide + Math.floor(((lon + 90 + 360) % 360) / 360 * wide)];
    for (const { at: [x, y, z] } of map.tiles) expect(of(Math.atan2(x, z) * 180 / Math.PI, Math.asin(y) * 180 / Math.PI)).toBeLessThanOrEqual(.1);
    expect(of(-140, -50)).toBeLessThan(1);
    expect(of(-140, -20)).toBeCloseTo(2.9, 2);
    expect(Math.max(...round.depth)).toBeLessThanOrEqual(2.9001);
  });
});
