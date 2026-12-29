import { hexToWorld } from '../islands/hex';
import { homeMap, homeRegionId, type LandmarkSite } from '../islands/home-map';
import { berth } from '../islands/home-routes';
import type { HexLane, HexLaneEnd, HexWorld } from '../islands/hex-world';
import { MAP_VIEW } from '../islands/map-view';
import { RADIUS, add, angle, cross, direction, dot, eastOf, lonLat, northOf, scale, slerp, unit, wrap, type LonLat, type Tangent, type V3 } from './sphere';

/*
 * Planet View P0 (docs/planning/PLANET_VIEW_P0.md): where the home map's ten places are on a round sea. The places
 * themselves (land, landmarks, piers, bridges) are the home map's own (src/lib/islands/home-map.ts); this file only says
 * where on the planet each lies, so nothing about islands or courses is written twice.
 */

/** The map's camera looks along this ground direction (map-view.ts), which is north here: islands are seen from the side they were made for. */
export const TURN = Math.atan2(MAP_VIEW[0], MAP_VIEW[2]);
const mother: LonLat = { lon: 0, lat: 8 };
/** Around the mother island as on the sea chart (AI north-west, 程式與資訊 west, 網頁 east, 系統 south, 設計 north), and on round to the far side. */
const PLACES: Readonly<Record<string, LonLat>> = {
  foundations: mother,
  [homeRegionId('ai')]: { lon: -51, lat: 27 }, labs: { lon: -36, lat: -38 }, databases: { lon: -78, lat: -26 },
  [homeRegionId('cs')]: { lon: -111, lat: 14 }, [homeRegionId('web')]: { lon: 97, lat: 10 },
  [homeRegionId('design')]: { lon: 158, lat: 30 }, [homeRegionId('sys')]: { lon: 130, lat: -32 },
};

/** Which of the mother island's piers each boat leaves from: the one on the side it sails for (the dock looks west here, the west pier north). */
const LANES: readonly { to: string; from: HexLaneEnd['spurId']; side: 1 | -1; berth?: 1 | -1; via?: readonly LonLat[] }[] = [
  { to: homeRegionId('cs'), from: 'foundations-west-pier', side: 1, via: [{ lon: -58, lat: -3 }] },
  { to: homeRegionId('ai'), from: 'foundations-west-pier', side: -1 },
  { to: homeRegionId('design'), from: 'foundations-north-pier', side: 1 },
  { to: homeRegionId('web'), from: 'foundations-north-pier', side: -1 },
  { to: homeRegionId('sys'), from: 'foundations-east-pier', side: 1, via: [{ lon: 36, lat: -18 }, { lon: 74, lat: -20 }, { lon: 112, lat: -8 }] },
  { to: 'labs', from: 'foundations-dock', side: 1 },
  { to: 'databases', from: 'foundations-dock', side: -1 },
];

export interface PlanetPlace extends LonLat { id: string; tangent: Tangent; /** From its middle to its furthest shore (map units). */ reach: number }
export interface PlanetLane { id: string; to: string; /** Evenly spaced directions from the mother island's pier to the other one. */ path: V3[]; /** Its length in map units. */ length: number }
export interface PlanetMap {
  world: HexWorld; sites: readonly LandmarkSite[]; layout: ReturnType<typeof homeMap>['layout'];
  places: PlanetPlace[]; lanes: PlanetLane[];
  /** The middle of every land tile, and whose it is. */
  tiles: { at: V3; islandId: string }[];
  /** How much of the planet is land (0–1). */
  land: number;
}

/** The map laid down with its north at `up`. */
function laid(up: V3, origin: readonly [number, number]): Tangent {
  const e = eastOf(up), n = northOf(up), c = Math.cos(TURN), s = Math.sin(TURN);
  return { origin, up, x: add(scale(e, c), scale(n, -s)), z: add(scale(e, -s), scale(n, -c)) };
}
/**
 * An island joined to another by a bridge: as far away and in the same direction as on the map, and turned so that the
 * straight line between their middles, where the bridge stands, is the same line laid out from either end.
 */
function joined(from: Tangent, origin: readonly [number, number]): Tangent {
  const up = wrap(from, ...origin), axis = unit(cross(from.up, up)), w = angle(from.up, up);
  const turned = (v: V3): V3 => add(add(scale(v, Math.cos(w)), scale(cross(axis, v), Math.sin(w))), scale(axis, dot(axis, v) * (1 - Math.cos(w))));
  return { origin, up, x: turned(from.x), z: turned(from.z) };
}

/** Clear water a boat keeps to the middle of the nearest land tile (map units; a tile's corner is 1.25 from it). */
const KEEP = 3;
/**
 * A boat's way over the round sea: the great circle between the two piers, pushed off the land in between and evened out.
 * The first and last points (alongside the pier and straight out from it) stay as they are.
 */
function sail(start: V3[], end: V3[], via: readonly V3[], tiles: readonly { at: V3 }[]): V3[] {
  const knots = [start.at(-1)!, ...via, end[0]], free: V3[] = [];
  knots.slice(1).forEach((b, i) => { const a = knots[i], n = Math.max(6, Math.round(angle(a, b) * RADIUS / 1.2)); for (let k = i ? 0 : 1; k < n; k++) free.push(slerp(a, b, k / n)); });
  let path = [start.at(-1)!, ...free, end[0]];
  for (let round = 0; round < 420; round++) {
    const next = [...path];
    for (let i = 1; i < path.length - 1; i++) {
      let p = unit(add(scale(path[i], 2), add(path[i - 1], path[i + 1])));
      for (const { at } of tiles) {
        if (dot(at, p) < .985) continue;
        const near = angle(at, p) * RADIUS;
        if (near < KEEP) p = unit(add(p, scale(unit(add(p, scale(at, -dot(at, p)))), (KEEP - near) / RADIUS)));
      }
      next[i] = p;
    }
    path = next;
  }
  return spaced([...start.slice(0, -1), ...path, ...end.slice(1)], 240);
}
/** The same way in equal steps, its corners rounded. */
function spaced(points: V3[], count: number): V3[] {
  let way = points;
  for (let i = 0; i < 3; i++) way = [way[0], ...way.slice(1).flatMap((b, k) => [slerp(way[k], b, .25), slerp(way[k], b, .75)]), way.at(-1)!];
  const run = [0];
  way.slice(1).forEach((b, i) => run.push(run[i] + angle(way[i], b)));
  let k = 0;
  return Array.from({ length: count + 1 }, (_, i) => {
    const want = run.at(-1)! * i / count;
    while (k < way.length - 2 && run[k + 1] < want) k++;
    return slerp(way[k], way[k + 1], Math.min(1, (want - run[k]) / Math.max(1e-9, run[k + 1] - run[k])));
  });
}

function build(): PlanetMap {
  const { layout, sites } = homeMap('wide'), { world } = layout;
  const center = (id: string) => hexToWorld(world.settlements.find(s => s.islandId === id)!.center, world.size);
  const middle = laid(direction(mother), center('foundations'));
  const bridged = new Set(world.bridges.flatMap(b => [b.from.islandId, b.to.islandId]));
  const places = world.settlements.map(({ islandId: id, tiles }): PlanetPlace => {
    const tangent = id === 'foundations' ? middle : bridged.has(id) ? joined(middle, center(id)) : laid(direction(PLACES[id]), center(id));
    const spots = tiles.map(t => hexToWorld(t, world.size));
    return { id, ...lonLat(tangent.up), tangent, reach: Math.max(...spots.map(([x, z]) => Math.hypot(x - tangent.origin[0], z - tangent.origin[1]))) + world.size };
  });
  const on = (id: string) => places.find(p => p.id === id)!.tangent;
  const tiles = world.settlements.flatMap(s => s.tiles.map(t => ({ at: wrap(on(s.islandId), ...hexToWorld(t, world.size)), islandId: s.islandId })));
  const lanes = LANES.map(({ to, from, side, berth: other = 1, via = [] }): PlanetLane => {
    const at = (end: HexLane['from']) => { const b = berth(world, end), t = on(end.islandId); return [b.at, b.clear, b.turn].map(p => wrap(t, ...p)); };
    const path = sail(at({ islandId: 'foundations', spurId: from, side }), at({ islandId: to, spurId: `${to}-pier`, side: other }).reverse(), via.map(direction), tiles);
    return { id: `foundations-${to}`, to, path, length: path.slice(1).reduce((sum, p, i) => sum + angle(path[i], p), 0) * RADIUS };
  });
  const hex = 1.5 * Math.sqrt(3) * world.size ** 2;
  return { world, sites, layout, places, lanes, tiles, land: tiles.length * hex / (4 * Math.PI * RADIUS ** 2) };
}
let map: PlanetMap | undefined;
/** The planet, worked out the first time it is asked for. */
export const planetMap = () => map ??= build();

/** How far (map units) a direction is from the middle of the nearest land tile, up to `most`. */
export function toLand(tiles: PlanetMap['tiles'], d: V3, most: number): number {
  let best = Math.cos(most / RADIUS);
  for (const { at } of tiles) { const c = dot(at, d); if (c > best) best = c; }
  return Math.acos(Math.min(1, best)) * RADIUS;
}
/** The island at a direction, if it is on land or just off its shore. */
export function islandAt(tiles: PlanetMap['tiles'], d: V3): string | null {
  let best = Math.cos(1.6 / RADIUS), found: string | null = null;
  for (const { at, islandId } of tiles) { const c = dot(at, d); if (c > best) { best = c; found = islandId; } }
  return found;
}
