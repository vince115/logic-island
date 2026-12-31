import { CatmullRomCurve3, Vector3 } from 'three';
import { hexEdgeMidpoint, hexToWorld } from './hex';
import { LAND_TOP, WATER_LEVEL, findTile, portPoint, tileHeight, type HexBridge, type HexLane, type HexLaneEnd, type HexWorld } from './hex-world';

/*
 * Where the home map's bridges, piers and boat lines run, as plain numbers (drawn by hex-world/home-routes.tsx).
 * Ground directions are [x, z] unit vectors; heights are world y.
 */

export interface BridgeRun { id: string; kind: HexBridge['kind']; from: [number, number]; direction: [number, number]; length: number; ends: [number, number]; rise: number }
export function bridgeRun(world: HexWorld, bridge: HexBridge): BridgeRun {
  const a = portPoint(world, bridge.from), b = portPoint(world, bridge.to), length = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const top = (end: HexBridge['from']) => LAND_TOP + tileHeight(findTile(world, end.islandId, end.tile)!);
  return { id: bridge.id, kind: bridge.kind, from: a, direction: [(b[0] - a[0]) / length, (b[1] - a[1]) / length], length, ends: [top(bridge.from), top(bridge.to)], rise: bridge.kind === 'stone' ? .62 : .48 };
}
/** Height of the deck `t` (0–1) along the bridge: a gentle arch that leaves each shore at the road's height. */
export const deckHeight = (run: BridgeRun, t: number) => run.ends[0] + (run.ends[1] - run.ends[0]) * t + run.rise * Math.sin(Math.PI * t) ** 1.3;

/** Pier deck height, and how far a pier reaches from the shore. */
export const PIER = { deck: WATER_LEVEL + .3, length: 1.7, width: .56 } as const;
/** The mother island's GLB dock is the model's own; boats lie off its end. */
const GLB_DOCK = { id: 'foundations-dock', reach: 1.5 };
export interface PierRun { id: string; islandId: string; shore: [number, number]; out: [number, number]; ground: number; /** Length of the steps down from the ground to the deck. */ steps: number; /** Where the deck ends, from the shore. */ reach: number; model: boolean }
export function pierRun(world: HexWorld, islandId: string, spurId: string): PierRun {
  const settlement = world.settlements.find(s => s.islandId === islandId)!, spur = settlement.spurs!.find(s => s.id === spurId)!;
  const [cx, cz] = hexToWorld(spur.tile, world.size), shore = hexEdgeMidpoint(spur.tile, spur.edge!, world.size), a = Math.hypot(shore[0] - cx, shore[1] - cz);
  const ground = LAND_TOP + tileHeight(findTile(world, islandId, spur.tile)!), steps = Math.max(0, ground - PIER.deck) * 1.15, model = spurId === GLB_DOCK.id;
  return { id: spurId, islandId, shore, out: [(shore[0] - cx) / a, (shore[1] - cz) / a], ground, steps, reach: model ? GLB_DOCK.reach : steps + PIER.length, model };
}
/** The piers to draw: every one a boat line uses, once, except the mother island's modelled dock. */
export function drawnPiers(world: HexWorld): PierRun[] {
  const ends = (world.lanes ?? []).flatMap(l => [l.from, l.to]);
  return [...new Map(ends.map(e => [e.spurId, pierRun(world, e.islandId, e.spurId)])).values()].filter(p => !p.model);
}

/** Where a boat lies at a pier (beside its outer end), and the way it leaves. */
export function berth(world: HexWorld, end: HexLaneEnd) {
  const p = pierRun(world, end.islandId, end.spurId), [nx, nz] = p.out, off = p.model ? .95 : .8;
  const at = (d: number): [number, number] => [p.shore[0] + nx * d + nz * off * end.side, p.shore[1] + nz * d - nx * off * end.side];
  return { at: at(p.reach - .55), clear: at(p.reach + .8), turn: at(p.reach + 1.9) };
}
/** A boat line as evenly spaced points on the water, from the mother island's pier to the other one. */
export function lanePath(world: HexWorld, lane: HexLane, count = 200): [number, number][] {
  const a = berth(world, lane.from), b = berth(world, lane.to);
  const points = [a.at, a.clear, a.turn, ...lane.via ?? [], b.turn, b.clear, b.at].map(([x, z]) => new Vector3(x, 0, z));
  const curve = new CatmullRomCurve3(points, false, 'centripetal');
  curve.arcLengthDivisions = 400;
  return curve.getSpacedPoints(count).map(p => [p.x, p.z]);
}
export const pathLength = (path: [number, number][]) => path.slice(1).reduce((sum, p, i) => sum + Math.hypot(p[0] - path[i][0], p[1] - path[i][1]), 0);

/** How a boat sails: map units a second on average, how long it rests at a pier, and how long it takes to turn round there. */
export const BOAT = { speed: 1.15, rest: 4.5, turning: 2.4 } as const;
/**
 * A boat `time` seconds into its round trip: how far along its line it is (0 the mother island, 1 the other pier),
 * which way it heads (0 outward, π home, in between while it turns at a pier) and how fast it is going (0–1, its wake).
 */
export function boatAt(time: number, length: number): { along: number; heading: number; pace: number } {
  const cross = length / BOAT.speed, half = cross + BOAT.rest, t = ((time % (2 * half)) + 2 * half) % (2 * half), home = t >= half, u = home ? t - half : t;
  const sail = Math.min(1, u / cross), eased = sail * sail * (3 - 2 * sail), rested = (u - cross - (BOAT.rest - BOAT.turning) / 2) / BOAT.turning, k = Math.max(0, Math.min(1, rested));
  return { along: home ? 1 - eased : eased, heading: (home ? Math.PI : 0) + Math.PI * k * k * (3 - 2 * k), pace: 4 * sail * (1 - sail) };
}

const apart = (a: [number, number], b: [number, number], p: [number, number]) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
/** Whether two stretches on the ground cut through each other. */
const cross = (a: [number, number], b: [number, number], c: [number, number], d: [number, number]) =>
  apart(a, b, c) * apart(a, b, d) < 0 && apart(c, d, a) * apart(c, d, b) < 0;
/** Every pair of ways of the map (bridges and boat lines) that cross, by id. A map people can follow has none (tests/home-map.test.ts). */
export function routeCrossings(world: HexWorld): [string, string][] {
  const ways = [...world.bridges.map(b => ({ id: b.id, path: [portPoint(world, b.from), portPoint(world, b.to)] })),
    ...(world.lanes ?? []).map(l => ({ id: l.id, path: lanePath(world, l) }))];
  return ways.flatMap((a, i) => ways.slice(i + 1).filter(b => a.path.slice(1).some((p, k) => b.path.slice(1).some((q, m) => cross(a.path[k], p, b.path[m], q))))
    .map((b): [string, string] => [a.id, b.id]));
}
