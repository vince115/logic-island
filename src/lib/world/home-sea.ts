import type { HexColor } from '../islands/environments';
import { seaGrid } from '../islands/hex-natural-scene';
import type { HexWorld } from '../islands/hex-world';
import { toLand, type PlanetMap } from '../planet/planet-map';
import { direction, type V3 } from '../planet/sphere';
import type { SeaColours } from './vivid';

/*
 * The home map's sea, on the chart and on the planet. How it deepens is Science Island's (apps/web/world/engine/scenery.ts and
 * scene/planet-bake.ts there, commit 438532d, same owner), the standard of the whole series since 2026-12-31: from the shore
 * out it only gets deeper, and the open sea is one even colour, for patches in the blue look like dirt. It is worked out once;
 * another time of day only paints it again. Plain numbers; home-ocean.tsx and planet-sea.ts make the pictures.
 */

/** How deep the sea looks at each place of a picture, 0–3: the place among the four colours it is painted in. */
export interface SeaField { width: number; height: number; depth: Float32Array }

/** The chart's: a picture over the box from (x0, z0), `w` by `d` map units. It ends at 2, the open sea, and so does its rim. */
export function chartSea(world: HexWorld): SeaField & { step: number; x0: number; z0: number; w: number; d: number } {
  const step = .8, { nx, nz, points, shade } = seaGrid(world, step), width = nx + 1, height = nz + 1;
  // Half a step beyond the outer points, so that the middle of each texel lies on its point.
  return { step, width, height, x0: points[0][0] - step / 2, z0: points[0][1] - step / 2, w: width * step, d: height * step, depth: Float32Array.from(shade, v => v * 2) };
}

const smooth = (t: number) => { const k = Math.max(0, Math.min(1, t)); return k * k * (3 - 2 * k); };
/** The planet's, as an equirectangular picture for three's sphere: the fourth colour is far from any land. Round each of `reefs` it is shallower. */
export function planetSea(map: PlanetMap, reefs: readonly V3[], width = 768): SeaField {
  const height = width / 2, depth = new Float32Array(width * height), shoals = reefs.map(at => ({ at, islandId: '' }));
  for (let j = 0; j < height; j++) for (let i = 0; i < width; i++) {
    // three's sphere starts u at −x and runs through +z; v runs from the south pole.
    const d = direction({ lon: (i + .5) / width * 360 - 90, lat: (j + .5) / height * 180 - 90 }), off = Math.max(0, toLand(map.tiles, d, 9) - 1.15);
    depth[j * width + i] = (smooth(off / 4.2) * 2 + smooth((off - 3) / 5) * .9) * (.25 + .75 * smooth(toLand(shoals, d, 3) / 2.6));
  }
  return { width, height, depth };
}

const linear = (hex: HexColor) => [1, 3, 5].map(i => { const v = parseInt(hex.slice(i, i + 2), 16) / 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });
const byte = (v: number) => Math.round(255 * (v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055));
/** A field in four colours, shore to deep sea, as sRGB bytes. */
export function paintSea({ depth }: SeaField, colours: SeaColours): Uint8Array {
  const stops = colours.map(linear), data = new Uint8Array(depth.length * 4);
  // 300 steps are more than can be told apart, and quicker than a mix for every point.
  const steps = Array.from({ length: 301 }, (_, n) => { const s = Math.min(2, Math.floor(n / 100)), t = n / 100 - s; return [...stops[s].map((v, i) => byte(v + (stops[s + 1][i] - v) * t)), 255]; });
  depth.forEach((v, k) => data.set(steps[Math.round(v * 100)], k * 4));
  return data;
}
