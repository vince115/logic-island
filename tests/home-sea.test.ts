import { describe, expect, it } from 'vitest';
import { contrastRatio, parseHex } from '@/lib/contrast';
import { ENVIRONMENTS, type EnvironmentId } from '@/lib/islands/environments';
import { homeMap } from '@/lib/islands/home-map';
import { hexToWorld } from '@/lib/islands/hex';
import { planetMap } from '@/lib/planet/planet-map';
import { direction } from '@/lib/planet/sphere';
import { chartSea, paintSea, planetSea } from '@/lib/world/home-sea';
import { FOAM, HOME_SEA, PLANET_SEA_LIGHT } from '@/lib/world/vivid';

/*
 * 2026-12-31: the owner chose Design Island's sea for the home map. What counts is what is seen, so this file has Design
 * Island's colours and light (its src/lib/world/times.ts, commit 50486dd) and works out both screens as three.js does.
 */
type Rgb = number[];
type Light = { ambient: [string, number]; sky: [string, number]; sun: [string, number, readonly number[]] };
const DESIGN: Record<EnvironmentId, Light & { sea: string[] }> = {
  morning: { sea: ['#bdf5e2', '#5fdccf', '#2fbdf0', '#1f8fec'], ambient: ['#eaf3ff', .55], sky: ['#e3f1ff', .8], sun: ['#ffe9c4', 3, [21, 15.5, 6.7]] },
  noon: { sea: ['#a4f2dc', '#3dd6c9', '#1b9bd8', '#1470c6'], ambient: ['#ffffff', .52], sky: ['#f0faff', .78], sun: ['#fffaf0', 2.5, [-12, 22, 10]] },
  sunset: { sea: ['#ffe2c4', '#74dfe0', '#43a4ee', '#2c70e2'], ambient: ['#ffe2d2', .62], sky: ['#d3c6f5', .9], sun: ['#ffb478', 3.3, [-19.2, 12.3, 14.4]] },
  dusk: { sea: ['#9be3dc', '#4cb8c4', '#3580bd', '#28519c'], ambient: ['#a3b0dc', .62], sky: ['#98a6dc', .8], sun: ['#cfdcff', 1.6, [4.1, 17.4, 20.3]] },
};
const TIMES = Object.keys(DESIGN) as EnvironmentId[];
const rgb = (hex: string) => parseHex(hex)!, linear = (hex: string): Rgb => rgb(hex).map(v => v / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
const shown = (c: Rgb) => c.map(v => Math.round(255 * Math.max(0, Math.min(1, v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055))));
/** A level sea under a light: what it sends back, before any tone mapping (highlights, a level or two, left out). */
const lit = (hex: string, { ambient, sky, sun }: Light, more = 1): Rgb => {
  const [a, s, d] = [ambient, sky, sun].map(l => linear(l[0])), high = sun[2][1] / Math.hypot(...sun[2]);
  return linear(hex).map((v, i) => v * more * (a[i] * ambient[1] + s[i] * sky[1] + d[i] * sun[1] * high) / Math.PI);
};
/** three.js's NeutralToneMapping, which this map is drawn with; Design Island's has none. */
const neutral = (c: Rgb): Rgb => {
  const x = Math.min(...c), low = c.map(v => v - (x < .08 ? x - 6.25 * x * x : .04)), peak = Math.max(...low), d = 1 - .76;
  if (peak < .76) return low;
  const to = 1 - d * d / (peak + d - .76), g = 1 - 1 / (.15 * (peak - to) + 1);
  return low.map(v => v * to / peak * (1 - g) + to * g);
};
const here = (time: EnvironmentId): Light => { const e = ENVIRONMENTS[time]; return { ambient: [e.ambient.color, e.ambient.intensity], sky: [e.hemisphere.sky, e.hemisphere.intensity], sun: [e.sun.color, e.sun.intensity, e.sun.position] }; };
const apart = (a: Rgb, b: Rgb) => Math.max(...a.map((v, i) => Math.abs(v - b[i])));
const light = (c: Rgb) => contrastRatio(c as unknown as readonly [number, number, number], [0, 0, 0]);

describe('the home map’s sea is seen as Design Island’s', () => {
  it.each(TIMES)('%s: the four colours of the chart are the same on both screens', time => {
    HOME_SEA.chart[time].forEach((written, i) => {
      const seen = shown(neutral(lit(written, here(time)))), wanted = shown(lit(DESIGN[time].sea[i], DESIGN[time]));
      expect(apart(seen, wanted), `${written}: ${seen}, Design Island ${wanted}`).toBeLessThanOrEqual(8);
    });
  });

  it.each(TIMES)('%s: from the coast out every step is darker, on the chart and on the planet, and the open sea is blue', time => {
    for (const sea of [HOME_SEA.chart[time].map(c => lit(c, here(time))), HOME_SEA.planet[time].map(c => lit(c, here(time), PLANET_SEA_LIGHT))]) {
      const seen = sea.map(c => shown(neutral(c)));
      for (let i = 1; i < 4; i++) expect(light(seen[i])).toBeLessThan(light(seen[i - 1]));
      // Not violet, at sunset above all: green stays over red, and blue well over both.
      const [r, g, b] = seen[3];
      expect(g - r).toBeGreaterThanOrEqual(25);
      expect(b - g).toBeGreaterThanOrEqual(60);
    }
  });

  it('has colours of its own for every time of day, not one set under a tint', () => {
    for (const view of [HOME_SEA.chart, HOME_SEA.planet]) {
      expect(Object.keys(view).sort()).toEqual(Object.keys(ENVIRONMENTS).sort());
      for (let i = 0; i < 4; i++) expect(new Set(TIMES.map(t => view[t][i])).size).toBe(4);
    }
    expect(FOAM).toEqual({ morning: '#ffffff', noon: '#ffffff', sunset: '#fff4ea', dusk: '#b4bcce' });
  });
});

describe('where the water is deep', () => {
  const { world } = homeMap('wide').layout, sea = chartSea(world), at = (x: number, z: number) => Math.floor((z - sea.z0) / sea.d * sea.height) * sea.width + Math.floor((x - sea.x0) / sea.w * sea.width);
  const colours = HOME_SEA.chart.noon, painted = paintSea(sea, colours), pixel = (data: Uint8Array, k: number) => [...data.slice(k * 4, k * 4 + 3)];

  it('every tile lies in the shallows, and the rim of the picture is the plain open sea of the frame around it', () => {
    for (const s of world.settlements) for (const t of s.tiles) expect(sea.depth[at(...hexToWorld(t, world.size))], `${s.islandId} ${t.q},${t.r}`).toBeLessThanOrEqual(.33);
    for (let i = 0; i < sea.width; i++) for (const k of [i, (sea.height - 1) * sea.width + i]) expect(apart(pixel(painted, k), [...rgb(colours[3])])).toBeLessThanOrEqual(1);
    for (let j = 0; j < sea.height; j++) for (const k of [j * sea.width, (j + 1) * sea.width - 1]) expect(apart(pixel(painted, k), [...rgb(colours[3])])).toBeLessThanOrEqual(1);
  });

  it('follows Design Island’s steps: lagoon within a unit of the coast, the open sea from five units on', () => {
    const one = (depth: number) => pixel(paintSea({ width: 1, height: 1, depth: Float32Array.of(depth), bank: Float32Array.of(0), light: Float32Array.of(1) }, colours), 0);
    expect(one(0)).toEqual([...rgb(colours[0])]);
    expect(apart(one(.7), [...rgb(colours[1])])).toBeLessThanOrEqual(16);
    expect(apart(one(2), [...rgb(colours[2])])).toBeLessThanOrEqual(16);
    expect(one(5.2)).toEqual([...rgb(colours[3])]);
  });

  it('is the same round the planet: every tile in shallows, a lagoon round a reef in the open sea', () => {
    const map = planetMap(), reef = direction({ lon: -140, lat: -50 }), round = planetSea(map, [reef], 384), of = (lon: number, lat: number) => round.depth[Math.floor((lat + 90) / 180 * round.height) * round.width + Math.floor(((lon + 90 + 360) % 360) / 360 * round.width)];
    for (const { at: [x, y, z] } of map.tiles) expect(of(Math.atan2(x, z) * 180 / Math.PI, Math.asin(y) * 180 / Math.PI)).toBeLessThanOrEqual(.33);
    expect(of(-140, -50)).toBeLessThan(2);
    expect(of(-140, -20)).toBeGreaterThan(5);
  });
});
