import { BufferGeometry, Color, ConeGeometry, DataTexture, DodecahedronGeometry, Float32BufferAttribute, IcosahedronGeometry, LinearFilter, Matrix4, Quaternion, RepeatWrapping, SRGBColorSpace, Vector3 } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { hash } from '@/lib/islands/hex-nature-data';
import { toLand, type PlanetMap } from '@/lib/planet/planet-map';
import { RADIUS, add, angle, cross, direction, eastOf, scale, unit, type V3 } from '@/lib/planet/sphere';
import { VIVID_SEA } from '@/lib/world/vivid';
import { painted } from '../islands/hex-world/hex-plaza';

/** Everything of the planet's sea that is worked out once: its colours by depth, reefs, clouds and the boats' lines. */

const TEXTURE = [768, 384] as const;
/** Shallow to deep: clearer than the chart's blues, since here the sea is most of the picture and is seen in full sun. */
const DEPTHS = VIVID_SEA;
/**
 * The sea's colour by depth, as an equirectangular picture for three's sphere: shallow at the shores, deeper further out
 * then slow banks and basins far from land, so the open sea is not one flat blue.
 */
export function seaTexture(map: PlanetMap): DataTexture {
  const [w, h] = TEXTURE, shoals = reefSpots(map).map(r => ({ at: r.d, islandId: '' })), data = new Uint8Array(w * h * 4), out = { r: 0, g: 0, b: 0 };
  const stops = DEPTHS.map(c => new Color(c)), mixed = new Color();
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    // three's sphere starts u at −x and runs through +z; v runs from the south pole.
    const d = direction({ lon: (i + .5) / w * 360 - 90, lat: (j + .5) / h * 180 - 90 });
    const bank = Math.sin(d[0] * 5.1 + d[1] * 3.3 + 1) * Math.sin(d[2] * 4.7 - d[1] * 2.9) + .5 * Math.sin(d[0] * 9.7 - d[2] * 8.3) * Math.sin(d[1] * 11 + 2);
    const off = Math.max(0, toLand(map.tiles, d, 9) - 1.15), near = Math.min(1, off / 5.2), t = near * near * (3 - 2 * near) * 2 + Math.max(0, Math.min(1, (off - 3) / 5)) * Math.max(0, .45 + bank * .5);
    const shoal = Math.min(1, toLand(shoals, d, 3) / 2.6), k = Math.min(2.999, t * (.25 + .75 * shoal * shoal * (3 - 2 * shoal))), s = Math.floor(k);
    mixed.copy(stops[s]).lerp(stops[s + 1], k - s).getRGB(out, SRGBColorSpace);
    data.set([out.r * 255, out.g * 255, out.b * 255, 255].map(Math.round), (j * w + i) * 4);
  }
  const texture = new DataTexture(data, w, h);
  texture.colorSpace = SRGBColorSpace;
  texture.magFilter = texture.minFilter = LinearFilter;
  texture.wrapS = RepeatWrapping;
  texture.needsUpdate = true;
  return texture;
}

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
