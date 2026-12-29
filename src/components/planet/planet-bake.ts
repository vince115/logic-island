import { BufferGeometry, Color, DoubleSide, Float32BufferAttribute, InstancedMesh, Matrix4, Uint16BufferAttribute, Vector3, type BufferAttribute, type Mesh, type MeshStandardMaterial, type Object3D } from 'three';
import { hexKey, hexToWorld, worldToHex } from '@/lib/islands/hex';
import { WATER_LEVEL } from '@/lib/islands/hex-world';
import type { PlanetMap } from '@/lib/planet/planet-map';
import { RADIUS, wrap } from '@/lib/planet/sphere';

/*
 * Planet View P0: the home map's islands, laid on the planet. The scene mounts the map's own components once, unseen
 * (planet-source.tsx); this reads what they made, sorts every triangle by the island it stands on and wraps it round the
 * sphere, into one mesh for each island and one for what glows on it. The components are then let go. So the planet
 * holds no model, tree or landmark of its own, and an island costs two draws however much stands on it.
 */
export interface BakedIsland { id: string; solid: BufferGeometry; glow: BufferGeometry | null; triangles: number }

/**
 * Bright toy-box colours, for the planet (2026-12-29): the landmarks' own colours are deep, and on a small round world
 * they read as dark spots. In Oklch, which keeps the hue: a strong colour becomes light and vivid, a dark one (a roof, a
 * machine) is lifted and shows its hue, and grass, trees, sand and stone are lifted as well. Lighter against darker stays
 * so throughout.
 */
export function vivid(r: number, g: number, b: number): [number, number, number] {
  const l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b), m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b), s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b);
  const L = .2104542553 * l + .793617785 * m - .0040720468 * s, A = 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, B = .0259040371 * l + .7827717662 * m - .808675766 * s, C = Math.hypot(A, B);
  const strong = Math.max(0, Math.min(1, (C - .07) / .06)), dark = Math.max(0, Math.min(1, (.62 - L) / .2)) * (1 - strong);
  const rise = L + (1 - L) * .4 * Math.min(1, L / .5), light = rise + (Math.max(L, .65 + L * .12) - rise) * strong + Math.max(0, .56 + L * .3 - rise) * dark;
  // Grey stays grey; what has a hue shows it.
  const rich = C * (C < .012 ? 1 : 1.8 + .3 * dark), chroma = rich + (Math.max(C, .185) - rich) * strong;
  // As vivid as the screen can show at that lightness, never past it: past it the hue would turn.
  for (let k = C > 0 ? chroma / C : 1; ; k *= .94) {
    const a = A * k, c = B * k, p = (light + .3963377774 * a + .2158037573 * c) ** 3, q = (light - .1055613458 * a - .0638541728 * c) ** 3, u = (light - .0894841775 * a - 1.291485548 * c) ** 3;
    const out: [number, number, number] = [4.0767416621 * p - 3.3077115913 * q + .2309699292 * u, -1.2684380046 * p + 2.6097574011 * q - .3413193965 * u, -.0041960863 * p - .7034186147 * q + 1.707614701 * u];
    if (k < .05 || out.every(v => v > -.004 && v < 1.004)) return out.map(v => Math.max(0, Math.min(1, v))) as [number, number, number];
  }
}
/** Repaints a geometry with colours in its corners (a boat's). */
export function vividPaint(geometry: BufferGeometry): BufferGeometry {
  const c = geometry.getAttribute('color') as BufferAttribute;
  for (let i = 0; i < c.count; i++) c.setXYZ(i, ...vivid(c.getX(i), c.getY(i), c.getZ(i)));
  return geometry;
}

type Sink = { position: number[]; color: number[] };
const BELOW = WATER_LEVEL - .12;

export function bake(source: Object3D, map: PlanetMap): BakedIsland[] {
  const { world, places } = map, owner = new Map(world.settlements.flatMap(s => s.tiles.map(t => [hexKey(t), s.islandId] as const)));
  const spots = world.settlements.flatMap(s => s.tiles.map(t => ({ id: s.islandId, at: hexToWorld(t, world.size) })));
  const tangents = new Map(places.map(p => [p.id, p.tangent]));
  /** Whose ground a map point is; between islands (a bridge, a pier's head), the nearest one's. */
  const ownerAt = (x: number, z: number) => {
    const key = hexKey(worldToHex(x, z, world.size));
    let id = owner.get(key);
    if (!id) { let best = Infinity; for (const s of spots) { const d = (s.at[0] - x) ** 2 + (s.at[1] - z) ** 2; if (d < best) { best = d; id = s.id; } } owner.set(key, id!); }
    return id!;
  };
  const sinks = new Map(places.map(p => [p.id, { solid: { position: [], color: [] } as Sink, glow: { position: [], color: [] } as Sink }]));
  const corner = [new Vector3(), new Vector3(), new Vector3()], tint = new Color(), matrix = new Matrix4(), one = new Matrix4();
  source.updateMatrixWorld(true);
  source.traverse(o => {
    const mesh = o as Mesh;
    if (!mesh.isMesh) return;
    const material = mesh.material as MeshStandardMaterial;
    if (Array.isArray(mesh.material) || material.visible === false || material.transparent) return;
    const position = mesh.geometry.getAttribute('position') as BufferAttribute, painted = material.vertexColors ? mesh.geometry.getAttribute('color') as BufferAttribute | undefined : undefined, index = mesh.geometry.getIndex();
    const glows = Boolean(material.emissive) && material.emissiveIntensity > 0 && material.emissive.getHex() !== 0, count = (index ?? position).count;
    const instanced = (mesh as InstancedMesh).isInstancedMesh ? mesh as InstancedMesh : null;
    for (let n = 0; n < (instanced?.count ?? 1); n++) {
      matrix.copy(mesh.matrixWorld);
      tint.copy(material.color);
      if (instanced) {
        instanced.getMatrixAt(n, one); matrix.multiply(one);
        if (instanced.instanceColor) { const c = instanced.instanceColor; tint.r *= c.getX(n); tint.g *= c.getY(n); tint.b *= c.getZ(n); }
      }
      // A turned-over matrix (a mirrored part) would show its inside.
      const order = matrix.determinant() < 0 ? [0, 2, 1] : [0, 1, 2];
      for (let i = 0; i < count; i += 3) {
        const at = order.map(k => index ? index.getX(i + k) : i + k);
        at.forEach((v, k) => corner[k].fromBufferAttribute(position, v).applyMatrix4(matrix));
        // The sea floor's side of a cliff is under the sea here too.
        if (corner[0].y < BELOW && corner[1].y < BELOW && corner[2].y < BELOW) continue;
        const id = ownerAt((corner[0].x + corner[1].x + corner[2].x) / 3, (corner[0].z + corner[1].z + corner[2].z) / 3);
        const sink = sinks.get(id)![glows ? 'glow' : 'solid'], tangent = tangents.get(id)!;
        for (const k of material.side === DoubleSide ? [0, 1, 2, 0, 2, 1] : [0, 1, 2]) {
          const p = corner[k], [x, y, z] = wrap(tangent, p.x, p.z), high = RADIUS + p.y - WATER_LEVEL, v = at[k];
          sink.position.push(x * high, y * high, z * high);
          sink.color.push(...vivid(tint.r * (painted?.getX(v) ?? 1), tint.g * (painted?.getY(v) ?? 1), tint.b * (painted?.getZ(v) ?? 1)));
        }
      }
    }
  });
  const geometry = ({ position, color }: Sink) => {
    if (!position.length) return null;
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(position, 3));
    g.setAttribute('color', new Uint16BufferAttribute(color.map(c => Math.round(Math.max(0, Math.min(1, c)) * 65535)), 3, true));
    g.computeVertexNormals();
    g.computeBoundingSphere();
    return g;
  };
  return places.map(({ id }) => {
    const s = sinks.get(id)!, solid = geometry(s.solid)!, glow = geometry(s.glow);
    return { id, solid, glow, triangles: (s.solid.position.length + s.glow.position.length) / 9 };
  });
}
