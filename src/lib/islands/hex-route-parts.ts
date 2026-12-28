import { roadProfiles } from './hex-terrain';
import { LAND_TOP, findTile, portPoint, tileHeight, type HexWorld } from './hex-world';
import type { Vec3 } from './types';

/**
 * Static road and bridge pieces as plain data (D.2b scale refinement), so the scene can merge or
 * instance them instead of creating one mesh per road segment and per plank. Same layout as the
 * per-mesh HexRoads/HexBridges used by the A2 preview.
 */
export interface BoxPart { position: Vec3; yaw: number; pitch: number; size: Vec3; color: string }
export interface DiscPart { position: Vec3; radius: number }
export interface ArchPart { position: Vec3; yaw: number; radius: number; color: string }

export const ROAD = { width: 0.5, thickness: 0.03, lift: 0.018, color: '#e5dcc6' } as const;
const BRIDGE = {
  wood: { deck: '#b07a4a', plankDark: '#a16d40', rail: '#7c5434', posts: 5 },
  stone: { deck: '#eeeae1', rail: '#ffffff', posts: 7 },
} as const;

/** How far before a turn a rounded road leaves the straight line (map units). */
const TURN = .62;
/** The same road with every turn on level ground drawn as a short curve instead of a corner; its ends stay put. */
export function roundTurns(points: Vec3[]): Vec3[] {
  if (points.length < 3) return points;
  const out: Vec3[] = [points[0]];
  const toward = (a: Vec3, b: Vec3, d: number): Vec3 => { const run = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1; return [a[0] + (b[0] - a[0]) * d / run, a[1], a[2] + (b[2] - a[2]) * d / run]; };
  for (let i = 1; i < points.length - 1; i++) {
    const [a, p, b] = [points[i - 1], points[i], points[i + 1]], level = Math.abs(a[1] - p[1]) < 1e-6 && Math.abs(b[1] - p[1]) < 1e-6;
    const ra = Math.hypot(a[0] - p[0], a[2] - p[2]), rb = Math.hypot(b[0] - p[0], b[2] - p[2]);
    const straight = Math.abs((p[0] - a[0]) * (b[2] - p[2]) - (p[2] - a[2]) * (b[0] - p[0])) < 1e-6 * ra * rb;
    if (!level || straight || !ra || !rb) { out.push(p); continue; }
    const from = toward(p, a, Math.min(TURN, ra / 2)), to = toward(p, b, Math.min(TURN, rb / 2));
    for (let k = 0; k <= 6; k++) { const t = k / 6, m = 1 - t; out.push([m * m * from[0] + 2 * m * t * p[0] + t * t * to[0], p[1], m * m * from[2] + 2 * m * t * p[2] + t * t * to[2]]); }
  }
  return [...out, points.at(-1)!];
}

/** Road strips (sloped along ramps) and the round joints that close their turns; `widths` widens chosen routes, `rounded` curves the turns. */
export function roadParts(world: HexWorld, widths: Record<string, number> = {}, rounded = false): { boxes: BoxPart[]; joints: DiscPart[] } {
  const boxes: BoxPart[] = [], joints: DiscPart[] = [];
  for (const { routeId, points } of roadProfiles(world).map(r => rounded ? { ...r, points: roundTurns(r.points) } : r)) for (let i = 1; i < points.length; i++) {
    const width = widths[routeId] ?? ROAD.width;
    const a = points[i - 1], b = points[i];
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], run = Math.hypot(dx, dz);
    boxes.push({
      position: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + ROAD.lift, (a[2] + b[2]) / 2],
      yaw: -Math.atan2(dz, dx), pitch: Math.atan2(dy, run), size: [Math.hypot(run, dy), ROAD.thickness, width], color: ROAD.color,
    });
    joints.push({ position: [b[0], b[1] + ROAD.lift, b[2]], radius: width / 2 });
  }
  return { boxes, joints };
}

/**
 * Bridge decks, planks, rails and posts as boxes; stone bridges also get a half-ring arch. 2026-11-01: a bridge between
 * ports at different heights slopes from one to the other (deck, planks and rails tilt, posts stay upright) instead of
 * lying level at their average, which sank one end into the land and left the other floating. Level bridges are unchanged.
 */
export function bridgeParts(world: HexWorld): { boxes: BoxPart[]; arches: ArchPart[] } {
  const boxes: BoxPart[] = [], arches: ArchPart[] = [];
  for (const bridge of world.bridges) {
    const a = portPoint(world, bridge.from), b = portPoint(world, bridge.to);
    const ya = LAND_TOP + tileHeight(findTile(world, bridge.from.islandId, bridge.from.tile)!);
    const yb = LAND_TOP + tileHeight(findTile(world, bridge.to.islandId, bridge.to.tile)!);
    const dx = b[0] - a[0], dz = b[1] - a[1], length = Math.hypot(dx, dz), y = (ya + yb) / 2;
    const slope = (yb - ya) / length, pitch = Math.atan(slope), stretch = Math.hypot(1, slope);
    const yaw = -Math.atan2(dz, dx), cos = Math.cos(yaw), sin = Math.sin(yaw);
    const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
    // Bridge-local (along, up, across) to world, matching a group rotated by `yaw` about y.
    const at = (lx: number, ly: number, lz: number): Vec3 => [mx + lx * cos + lz * sin, y + slope * lx + ly, mz - lx * sin + lz * cos];
    // Parts along the bridge tilt with it and grow to cover the slope; upright parts (posts) only follow its height.
    const box = (lx: number, ly: number, lz: number, size: Vec3, color: string, upright = false) => boxes.push({
      position: at(lx, ly, lz), yaw, pitch: upright ? 0 : pitch, size: upright ? size : [size[0] * stretch, size[1], size[2]], color,
    });
    if (bridge.kind === 'wood') {
      const style = BRIDGE.wood, planks = Math.round(length / .2);
      for (let i = 0; i < planks; i++) box(-length / 2 + (i + .5) * (length / planks), .02, 0, [length / planks - .03, .06, .82], i % 3 ? style.deck : style.plankDark);
    } else {
      box(0, .02, 0, [length, .08, .86], BRIDGE.stone.deck);
      arches.push({ position: at(0, -length / 2, 0), yaw, radius: length / 2, color: BRIDGE.stone.deck });
    }
    const style = BRIDGE[bridge.kind];
    for (const side of [-1, 1]) {
      box(0, .24, side * .4, [length, .05, .05], style.rail);
      for (let i = 0; i < style.posts; i++) box(-length / 2 + i * (length / (style.posts - 1)), .13, side * .4, [.07, .24, .07], style.rail, true);
    }
  }
  return { boxes, arches };
}
