import type { HexColor } from '../islands/environments';
import { hexToWorld } from '../islands/hex';
import { WATER_LEVEL, type HexSettlement, type HexTile, type HexWorld } from '../islands/hex-world';
import type { PlanetMap } from '../planet/planet-map';
import { RAD, RADIUS, direction, dot, lonLat, scale, type V3 } from '../planet/sphere';

/*
 * The home map's sea, on the chart and on the planet. Its colours, their distances from the coast and the slow waves that
 * vary them are Design Island's (src/lib/world/water.ts and sea.ts there, commit 50486dd, same owner), as the owner asked on
 * 2026-12-31. Design Island works them out for every pixel; here they are painted once into a small picture, so a frame costs
 * what it did. Plain numbers; hex-ocean.tsx and planet-sea.ts make the pictures.
 */

/** Beyond this many map units from the coast all is open sea. */
const REACH = 8;
/** How softly the distances to neighbouring tiles run into each other, so that the lines of equal depth are round. */
const SOFT = 1.7;
const smooth = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const swell = (x: number, y: number, z: number) => Math.sin(x + 1.3 * Math.sin(z * .7 + y * .5)) * Math.sin(z * 1.1 + 1.7 * Math.sin(x * .6 + y * .9) + y);

/** What the sea's colour depends on at each place of a picture; the time of day only changes the colours it is painted in. */
export interface SeaField {
  width: number; height: number;
  /** Distance from the coast (map units), with the waves in it. */
  depth: Float32Array;
  /** How much of the coastal blue the banks and currents bring to the open sea (0–1), and how light the waves make it (about 1). */
  bank: Float32Array; light: Float32Array;
}
/** A coast is a beach (it shelves slowly) or a cliff (it drops off). */
const sandy = (s: HexSettlement, t: HexTile) => t.terrain === 'shore' || t.terrain === 'sand' || (s.cliffBeaches ?? []).some(b => b.q === t.q && b.r === t.r);

/** `near` sums exp(−SOFT · distance) over the tiles, `beach` the same over the beaches; `calm` (0–1) takes the waves away. */
function field(width: number, height: number, near: Float32Array, beach: Float32Array, at: (i: number, j: number) => V3, calm: (i: number, j: number) => number, shoal?: (at: V3) => number): SeaField {
  const depth = new Float32Array(width * height), bank = new Float32Array(width * height), light = new Float32Array(width * height);
  for (let j = 0; j < height; j++) for (let i = 0; i < width; i++) {
    const k = j * width + i, p = at(i, j), [x, y, z] = p, waves = 1 - calm(i, j), slow = swell(x * .42, y * .42, z * .42) * waves, mid = swell(x * 1.25 + 4, y * 1.25 + 4, z * 1.25 + 4) * waves;
    const far = near[k] > 0 ? Math.max(0, Math.min(REACH, .3 - Math.log(near[k]) / SOFT)) : REACH, off = shoal ? Math.min(far, shoal(p)) : far;
    const d = (off + (slow * .75 + mid * .3) * smooth(.25, 2, off)) / (.92 + .58 * (near[k] > 1e-9 ? beach[k] / near[k] : 0));
    depth[k] = d;
    bank[k] = .3 * smooth(.35, .95, swell(x * .13 + 1, y * .13 + 1, z * .13 + 1)) * smooth(2.5, 6, d) * waves;
    light[k] = 1 + .05 * slow + .03 * mid;
  }
  return { width, height, depth, bank, light };
}

/** The chart's: a picture over the box from (x0, z0), `w` by `d` map units. At its rim it is the plain open sea around it. */
export function chartSea(world: HexWorld, step = .45, margin = 24): SeaField & { x0: number; z0: number; w: number; d: number } {
  const tiles = world.settlements.flatMap(s => s.tiles.map(t => [...hexToWorld(t, world.size), sandy(s, t)] as const)), xs = tiles.map(t => t[0]), zs = tiles.map(t => t[1]);
  const x0 = Math.min(...xs) - margin, z0 = Math.min(...zs) - margin, width = Math.ceil((Math.max(...xs) + margin - x0) / step), height = Math.ceil((Math.max(...zs) + margin - z0) / step);
  const near = new Float32Array(width * height), beach = new Float32Array(width * height), inner = world.size * Math.sqrt(3) / 2, cells = Math.ceil((REACH + inner) / step);
  for (const [x, z, sand] of tiles) {
    const ci = Math.round((x - x0) / step), cj = Math.round((z - z0) / step);
    for (let j = Math.max(0, cj - cells); j < Math.min(height, cj + cells); j++) for (let i = Math.max(0, ci - cells); i < Math.min(width, ci + cells); i++) {
      const n = Math.exp(-SOFT * Math.max(0, Math.hypot(x0 + (i + .5) * step - x, z0 + (j + .5) * step - z) - inner));
      near[j * width + i] += n; if (sand) beach[j * width + i] += n;
    }
  }
  const rim = 8 / step;
  return { x0, z0, w: width * step, d: height * step, ...field(width, height, near, beach, (i, j) => [x0 + (i + .5) * step, WATER_LEVEL, z0 + (j + .5) * step], (i, j) => 1 - smooth(1, rim, Math.min(i, j, width - 1 - i, height - 1 - j))) };
}

/** The planet's, as an equirectangular picture for three's sphere. Round each of `reefs` the water is a lagoon. */
export function planetSea(map: PlanetMap, reefs: readonly V3[], width = 768): SeaField {
  const height = width / 2, near = new Float32Array(width * height), beach = new Float32Array(width * height), inner = map.world.size * Math.sqrt(3) / 2;
  // three's sphere starts u at −x and runs through +z; v runs from the south pole.
  const at = (i: number, j: number) => direction({ lon: (i + .5) / width * 360 - 90, lat: (j + .5) / height * 180 - 90 });
  const wide = (REACH + inner) / RADIUS / RAD, sands = map.world.settlements.flatMap(s => s.tiles.map(t => sandy(s, t)));
  const places = Array.from({ length: width * height }, (_, k) => at(k % width, Math.floor(k / width)));
  map.tiles.forEach(({ at: tile }, n) => {
    const { lon, lat } = lonLat(tile), high = Math.min(height - 1, Math.floor((lat + wide + 90) / 180 * height));
    for (let j = Math.max(0, Math.floor((lat - wide + 90) / 180 * height)); j <= high; j++) {
      const reach = Math.min(180, wide / Math.max(.05, Math.cos(((j + .5) / height * 180 - 90) * RAD))), half = Math.min(width / 2, Math.ceil(reach / 360 * width)), mid = Math.floor((lon + 90) / 360 * width);
      for (let c = mid - half; c < mid + half; c++) {
        const k = j * width + (c % width + width) % width, e = Math.exp(-SOFT * Math.max(0, Math.acos(Math.min(1, dot(tile, places[k]))) * RADIUS - inner));
        near[k] += e; if (sands[n]) beach[k] += e;
      }
    }
  });
  const shoal = (p: V3) => { let best = -1; for (const r of reefs) best = Math.max(best, dot(r, p)); return .9 + 2.6 * Math.max(0, Math.acos(Math.min(1, best / RADIUS)) * RADIUS - .6); };
  return field(width, height, near, beach, (i, j) => scale(places[j * width + i], RADIUS), () => 0, reefs.length ? shoal : undefined);
}

type Rgb = readonly [number, number, number];
const linear = (hex: HexColor): Rgb => [1, 3, 5].map(i => { const v = parseInt(hex.slice(i, i + 2), 16) / 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }) as unknown as Rgb;
const byte = (v: number) => Math.round(255 * Math.min(1, v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055));
/** A field in four colours, shallows to open sea, as sRGB bytes. */
export function paintSea({ depth, bank, light }: SeaField, colours: readonly HexColor[]): Uint8Array {
  const [shallow, lagoon, coast, deep] = colours.map(linear), data = new Uint8Array(depth.length * 4);
  for (let k = 0; k < depth.length; k++) {
    const d = depth[k], a = smooth(.1, .8, d), b = smooth(.6, 2.3, d), c = smooth(1.5, 5.2, d);
    for (let i = 0; i < 3; i++) {
      let v = shallow[i] + (lagoon[i] - shallow[i]) * a;
      v += (coast[i] - v) * b; v += (deep[i] - v) * c; v += (coast[i] - v) * bank[k];
      data[k * 4 + i] = byte(v * light[k]);
    }
    data[k * 4 + 3] = 255;
  }
  return data;
}
