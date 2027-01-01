import { BufferGeometry, ConeGeometry, DataTexture, DodecahedronGeometry, Float32BufferAttribute, IcosahedronGeometry, LinearFilter, Matrix4, Quaternion, RepeatWrapping, SRGBColorSpace, Vector3 } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { hash } from '@/lib/islands/hex-nature-data';
import { toLand, type PlanetMap } from '@/lib/planet/planet-map';
import { RADIUS, add, angle, cross, direction, eastOf, scale, unit, type V3 } from '@/lib/planet/sphere';
import { paintSea, planetSea, type SeaField } from '@/lib/world/home-sea';
import type { SeaColours } from '@/lib/world/vivid';
import { painted } from '../islands/hex-world/hex-plaza';

/** Everything of the planet's sea that is worked out once: its colours by depth, reefs, clouds and the boats' lines. */

/**
 * The sea's colour by depth, as an equirectangular picture for three's sphere (src/lib/world/home-sea.ts). `field` is worked
 * out once for a map; another time of day only paints it in other colours.
 */
export function seaTexture(field: SeaField, colours: SeaColours): DataTexture {
  const texture = new DataTexture(paintSea(field, colours), field.width, field.height);
  texture.colorSpace = SRGBColorSpace;
  texture.magFilter = texture.minFilter = LinearFilter;
  texture.wrapS = RepeatWrapping;
  texture.needsUpdate = true;
  return texture;
}
export const seaField = (map: PlanetMap) => planetSea(map, reefSpots(map).map(r => r.d));

/** Stands something made upright at the origin on the planet at `d`, `high` above the sea, turned by `yaw`. */
export function standing(d: V3, high: number, yaw = 0, size = 1): Matrix4 {
  const e = eastOf(d), n = cross(e, d), x = add(scale(e, Math.cos(yaw)), scale(n, Math.sin(yaw))), z = cross(x, d);
  return new Matrix4().makeBasis(new Vector3(...x), new Vector3(...d), new Vector3(...z)).scale(new Vector3(size, size, size)).setPosition(...scale(d, RADIUS + high));
}
/** The reefs' places: out at sea, clear of the shores and of the boats. */
function reefSpots(map: PlanetMap) {
  return scattered(64, 3).flatMap((d, i) => toLand(map.tiles, d, 8) < 5 || map.lanes.some(l => l.path.some(p => angle(p, d) * RADIUS < 2.4)) ? [] : [{ d, i }]);
}
/** Spread evenly over the sphere (a golden-angle spiral), nudged so no pattern shows. */
const scattered = (count: number, seed: number): V3[] => Array.from({ length: count }, (_, i) => {
  const lat = Math.asin(1 - 2 * (i + .5) / count) * 180 / Math.PI + (hash(i, seed, 1) - .5) * 9, lon = i * 137.508 + (hash(i, seed, 2) - .5) * 16;
  return direction({ lon, lat: Math.max(-88, Math.min(88, lat)) });
});
const merged = (parts: BufferGeometry[]) => { const g = mergeGeometries(parts)!; parts.forEach(p => p.dispose()); g.computeVertexNormals(); return g; };

/** Reefs and skerries out at sea. */
export function reefs(map: PlanetMap): BufferGeometry {
  const parts: BufferGeometry[] = [];
  reefSpots(map).forEach(({ d, i }) => {
    const rocks = 2 + Math.floor(hash(i, 5, 1) * 3);
    for (let k = 0; k < rocks; k++) {
      const a = k * 2.3 + i, off = k ? .62 : 0, size = .22 + hash(i, k, 2) * .3, e = eastOf(d), n = cross(e, d);
      const at = unit(add(d, scale(add(scale(e, Math.cos(a)), scale(n, Math.sin(a))), off / RADIUS)));
      parts.push(painted(new DodecahedronGeometry(size, 0).scale(1, 1.15, 1), ['#c9c3b8', '#aeb9bf', '#94a3ad'][k % 3], standing(at, size * .25, a)));
    }
    // One in three is a sandbank with a palm-high tuft of green.
    if (i % 3 === 0) { parts.push(painted(new DodecahedronGeometry(.8, 1).scale(1, .16, .72), '#f1e4c3', standing(d, .08, i * 1.7))); parts.push(painted(new ConeGeometry(.24, .62, 6).translate(0, .5, 0), '#7fbd9a', standing(d, .05))); }
  });
  return merged(parts);
}
/** A few small clouds over the open sea, never over an island. Each stands on its own, so the scene can leave out those behind. */
export function clouds(map: PlanetMap): BufferGeometry {
  const parts: BufferGeometry[] = [];
  scattered(46, 11).forEach((d, i) => {
    if (toLand(map.tiles, d, 9) < 6.4) return;
    const high = 3.4 + hash(i, 7, 1) * 1.2, size = .8 + hash(i, 7, 2) * .5, yaw = (hash(i, 7, 3) - .5) * .8;
    for (const [x, y, z, r] of [[0, 0, 0, 1], [1.05, -.12, .1, .74], [-1, -.16, -.05, .68], [.35, .3, -.2, .7], [1.75, -.28, 0, .42], [-1.62, -.3, .1, .4]])
      parts.push(painted(new IcosahedronGeometry(r, 1).scale(1, .72, .85).translate(x, y, z), '#ffffff', standing(d, high, yaw, size)));
  });
  return merged(parts);
}
/** The boats' lines, dashed, a little above the water. */
export function laneDashes(map: PlanetMap): BufferGeometry {
  const p: number[] = [], half = .04 / RADIUS, high = RADIUS + .05;
  for (const { path, length } of map.lanes) {
    const each = length / (path.length - 1), step = Math.max(2, Math.round(.86 / each)), long = Math.max(1, Math.round(.4 / each));
    for (let i = Math.ceil(1.4 / each); i + long < path.length - 1.4 / each; i += step) {
      const a = path[i], b = path[i + long], side = scale(unit(cross(a, b)), half), q = (v: V3, s: number) => scale(add(v, scale(side, s)), high);
      p.push(...q(a, 1), ...q(a, -1), ...q(b, -1), ...q(a, 1), ...q(b, -1), ...q(b, 1));
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(p, 3));
  return g;
}
/** A flat ring round a landmark's foot. */
export const facing = (d: V3) => new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), new Vector3(...d));
