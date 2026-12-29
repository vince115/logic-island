import type { RegionId } from '@/content/world/types';
import { hexKey, hexToWorld, type Axial, type HexEdge } from './hex';
import { A, assembleLayout, inList, shape, shapedIsland, shift, tiles, type IslandSpec, type WorldLayout } from './hex-layout';
import { clusteredForest, naturalRocks, naturalTerrains, type KeepOut } from './hex-natural-scene';
import type { HexLane, HexSettlement, HexWorld } from './hex-world';
import { pickSites } from '../p9/island-sites';
import { FOUNDATIONS_ISLAND, STRUCTURES_ISLAND, ALGORITHMS_ISLAND, DATABASES_SPEC, LABS_ISLAND } from './islands-world';

/*
 * The home page's map (2026-12-28, docs/planning/HOME_MAP_BRIDGES_AND_BOATS.md): the mother island (基礎程式島) in the
 * middle, and every way out starts from it. Two bridges, to 資料結構島 and 演算法島; boats to 資料庫應用島, 互動實驗島
 * and the five archipelagos (regions), each drawn as a main island with islets and one landmark for each of its islands.
 *
 * Only the home page reads this. `islandsHomeWorld` stays as it was for the maps built on it (the region maps, the world
 * overview, the covers). No planning data is imported here: this file is part of the page's client code.
 */

/**
 * How the ten places are spread over the sea. `wide` is for screens wider than tall; `tall` is a phone held upright: two
 * columns and five rows, so each island is drawn much larger than the wide map would be on the same screen. Both hold the
 * same places with the same ids, and the mother island is at the origin of both. Where a place is (its center, which way
 * its pier faces, the boats' ways) is all that differs, so another way of showing the world needs only another of these.
 */
export type HomeShape = 'wide' | 'tall';
type Near = 'structures' | 'algorithms' | 'databases' | 'labs';
type MotherPier = 'foundations-dock' | 'foundations-west-pier' | 'foundations-north-pier' | 'foundations-east-pier';
interface Boat { from: MotherPier; side: 1 | -1; /** Which side of the pier it arrives at; 1 if left out. */ berth?: 1 | -1; /** Points it steers through, in (fractional) hex coordinates. */ via?: [number, number][] }
interface Arrangement {
  centers: Record<Near, Axial>;
  regions: Record<RegionId, { center: Axial; pier: HexEdge }>;
  /** The piers of the two near islands reached by boat: a coast tile (from the island's center) and its outward edge. */
  piers: Record<'databases' | 'labs', [tile: Axial, edge: HexEdge]>;
  /** Where the two bridges land. */
  landings: Record<'structures' | 'algorithms', Axial>;
  boats: Record<'databases' | 'labs' | RegionId, Boat>;
}
const ARRANGEMENTS: Record<HomeShape, Arrangement> = {
  wide: {
    centers: { structures: A(9, -9), algorithms: A(9, 0), databases: A(-8, 9), labs: A(1, 9) },
    regions: { cs: { center: A(-15, 5), pier: 1 }, ai: { center: A(-8, -5), pier: 1 }, design: { center: A(2, -13), pier: 5 }, web: { center: A(18, -7), pier: 3 }, sys: { center: A(-4, 18), pier: 2 } },
    piers: { databases: [A(1, -1), 1], labs: [A(-1, 1), 4] },
    landings: { structures: A(7, -7), algorithms: A(7, 0) },
    boats: {
      databases: { from: 'foundations-west-pier', side: 1, via: [[-5.9, 1.4]] },
      labs: { from: 'foundations-dock', side: 1, berth: -1 },
      cs: { from: 'foundations-west-pier', side: -1 },
      ai: { from: 'foundations-north-pier', side: 1, via: [[-1.2, -7.4]] },
      design: { from: 'foundations-north-pier', side: -1 },
      web: { from: 'foundations-east-pier', side: 1, via: [[8.6, -4.4], [12, -5.4]] },
      sys: { from: 'foundations-dock', side: -1 },
    },
  },
  tall: {
    centers: { structures: A(9, -9), algorithms: A(9, 0), databases: A(3, -14), labs: A(2, 8) },
    regions: { cs: { center: A(-7, -4), pier: 5 }, ai: { center: A(-11, -10), pier: 0 }, design: { center: A(-4, -18), pier: 5 }, web: { center: A(20, -1), pier: 3 }, sys: { center: A(11, 8), pier: 2 } },
    piers: { databases: [A(-1, 1), 4], labs: [A(0, -2), 3] },
    landings: { structures: A(7, -7), algorithms: A(7, 0) },
    boats: {
      databases: { from: 'foundations-north-pier', side: -1 },
      labs: { from: 'foundations-dock', side: -1 },
      cs: { from: 'foundations-west-pier', side: 1 },
      ai: { from: 'foundations-west-pier', side: -1, via: [[-3.1, -8.3]] },
      design: { from: 'foundations-north-pier', side: 1 },
      web: { from: 'foundations-east-pier', side: 1, berth: -1, via: [[11.1, -5.3]] },
      sys: { from: 'foundations-dock', side: 1, via: [[5.6, 4.5]] },
    },
  },
};
/**
 * World Redesign P1: the places with subjects of their own, which are named at their landmarks close up. On
 * 互動實驗島 they are its kinds of labs. (Two samples first; the rest followed at the Product Owner's request, 2026-12-29.)
 */
export const SUBJECT_ISLANDS: readonly string[] = ['foundations', 'structures', 'algorithms', 'databases', 'labs', 'region-cs', 'region-ai', 'region-design', 'region-web', 'region-sys'];
/** A subject of one island, by the order of the island's units: `foundations-1` … `foundations-5`. */
export const unitSubjectId = (islandId: string, index: number) => `${islandId}-${index + 1}`;
const FOUNDATIONS_SITES = [A(-1, 0), A(-2, -1), A(0, 2), A(2, -3), A(-2, 2)];
/** The island id of a region on the home map (also its `?island=` value). */
export const homeRegionId = (region: RegionId) => `region-${region}`;

/** An island of another layout, moved to its place here with its own piers. */
const moved = (spec: IslandSpec, center: Axial, spurs?: IslandSpec['spurs']): IslandSpec => {
  const by = A(center.q - spec.center.q, center.r - spec.center.r);
  return { ...spec, center, tiles: spec.tiles.map(t => ({ ...t, q: t.q + by.q, r: t.r + by.r })),
    ...(spec.forest ? { forest: { ...spec.forest, tiles: shift(spec.forest.tiles, by) } } : {}),
    plaza: { mainRoutes: [] }, ...(spurs ? { spurs } : {}) };
};
const pier = (id: string, center: Axial, rel: Axial, edge: HexEdge) => ({ id, tile: A(center.q + rel.q, center.r + rel.r), edge });

/*
 * An archipelago, described with its pier on the south-west coast (edge 5 of tile (0, 1)) and then turned so the pier
 * faces its boat line. `main` joins the seven tiles around the plaza; `islets` lie across water; `sites` puts one
 * landmark (an island's main building, src/components/p9/landmarks) on a tile.
 */
interface Archipelago { main: Axial[]; islets: Axial[]; forest: Axial[]; stone?: Axial[]; /** Raised ground (0 if left out). */ rise?: Record<string, number>; /** Main-island tiles a road leads to from the plaza. */ roads?: Axial[]; sites: [islandId: string, tile: Axial][] }
const ARCHIPELAGOS: Record<RegionId, Archipelago> = {
  cs: { main: [A(2, -1), A(1, -2), A(2, -2)], islets: [A(-3, 1), A(-3, 2), A(-1, -2), A(0, -3)], forest: [A(2, -2), A(-3, 1), A(0, -3)],
    sites: [['programming-languages', A(1, -2)], ['networks', A(-1, -2)], ['systems-analysis', A(2, -1)], ['information-systems', A(-1, 0)]] },
  ai: { main: [A(0, -2), A(1, -2), A(-1, -1), A(-2, 0)], islets: [A(3, -1), A(3, -2), A(-3, 2), A(-3, 3), A(-2, 3)], forest: [A(3, -2), A(-3, 2), A(-1, -1)], stone: [A(0, -2)],
    rise: { '0,-2': .9, '0,-1': .45, '1,-2': .45, '-1,-1': .45, '3,-1': .3, '3,-2': .6, '-3,2': .3 }, roads: [A(1, -1), A(-1, 0), A(0, -1)],
    sites: [['large-language-models', A(0, -2)], ['deep-learning', A(-2, 0)], ['machine-learning', A(1, -1)], ['ai-agents', A(3, -1)], ['ai-foundations', A(-1, 0)], ['ai-engineering', A(1, -2)], ['generative-ai', A(-2, 3)]] },
  design: { main: [A(2, -1), A(2, -2), A(1, -2)], islets: [A(-2, -1), A(-3, 0), A(-1, 3), A(-2, 3)], forest: [A(-3, 0), A(2, -2), A(-2, 3)],
    sites: [['ux-research', A(1, -2)], ['ui-design', A(2, -1)], ['interaction-design', A(-1, 0)], ['design-systems', A(-2, -1)]] },
  web: { main: [A(-1, -1), A(0, -2), A(-2, 0), A(-2, 1)], islets: [A(3, -2), A(3, -3), A(2, 1)], forest: [A(-1, -1), A(3, -3), A(2, 1)],
    sites: [['frontend', A(0, -2)], ['web-foundations', A(-2, 0)], ['mobile-apps', A(3, -2)], ['responsive-design', A(1, -1)]] },
  sys: { main: [A(1, -2), A(0, -2), A(2, -2), A(2, -1), A(-1, -1)], islets: [A(-3, 1), A(-3, 2), A(2, 1)], forest: [A(-1, -1), A(-3, 1)], stone: [A(0, -2), A(2, -2)],
    sites: [['linux-systems', A(0, -2)], ['cloud-infrastructure', A(2, -2)], ['docker-containers', A(-3, 2)], ['devops-cicd', A(1, -1)], ['kubernetes-reliability', A(-1, 0)], ['network-servers', A(2, 1)]] },
};
/** One sixth of a turn moves edge 5 to edge 4. */
const turnedBy = (steps: number) => (t: Axial): Axial => { let { q, r } = t; for (let i = 0; i < steps; i++) [q, r] = [-r, q + r]; return A(q + 0, r + 0); };

export interface LandmarkSite { /** Whose pieces (landmarks/index.ts). */ islandId: string; /** Where: map tiles, in the order of the pieces' own tiles. */ tiles: Axial[]; /** The settlement they stand on. */ on: string; region: RegionId | 'hub';
  /** For an island whose units are its subjects: the unit (from 0) each tile's landmark is, or null for scenery. */ units?: readonly (number | null)[];
  /** From this tile on, the pieces are the home map's (hex-world/near-landmarks.ts), not the island's own. */ own?: number }
const REGIONS = Object.keys(ARCHIPELAGOS) as RegionId[];
const F = 'foundations';
const foundations: IslandSpec = { ...FOUNDATIONS_ISLAND, spurs: [...FOUNDATIONS_ISLAND.spurs!,
  { id: 'foundations-west-pier', tile: A(-1, -2), edge: 3 }, { id: 'foundations-north-pier', tile: A(1, -4), edge: 2 }, { id: 'foundations-east-pier', tile: A(3, -2), edge: 0 }] };

/** The five archipelagos of an arrangement, each turned so its pier faces its boat line, and where their landmarks stand. */
function regionsOf(at: Arrangement['regions']): { specs: IslandSpec[]; sites: LandmarkSite[] } {
  const sites: LandmarkSite[] = [];
  const specs = REGIONS.map((region): IslandSpec => {
    const a = ARCHIPELAGOS[region], { center, pier: edge } = at[region], turn = turnedBy(5 - edge), on = homeRegionId(region);
    const rel = (list: Axial[]) => list.map(turn), stone = inList(rel(a.stone ?? [])), forest = rel(a.forest), wood = inList(forest);
    const land = rel([...shape(1, [], []), ...a.main, ...a.islets]), landing = turn(A(0, 1)), rise = new Map(Object.entries(a.rise ?? {}).map(([k, h]) => { const [q, r] = k.split(',').map(Number); return [hexKey(turn(A(q, r))), h]; }));
    for (const [islandId, tile] of a.sites) sites.push({ islandId, on, region, tiles: shift([turn(tile)], center) });
    return {
      islandId: on, center,
      tiles: tiles(center, land, t => hexKey(t) === '0,0' ? { terrain: 'plaza' } : stone(t) ? { terrain: 'stone', height: rise.get(hexKey(t)) ?? .45 } : wood(t) ? { terrain: 'forest', height: rise.get(hexKey(t)) }
        : hexKey(t) === hexKey(landing) ? { terrain: 'sand' } : { terrain: 'grass', height: rise.get(hexKey(t)) }),
      forest: { tiles: shift(forest, center), density: 4 }, spurs: [pier(`${on}-pier`, center, landing, edge), ...rel(a.roads ?? []).map((t, i) => ({ id: `${on}-road-${i + 1}`, tile: shift([t], center)[0] }))], plaza: { mainRoutes: [] },
    };
  });
  return { specs, sites };
}

/** Every boat line starts at the mother island; no more than two share a pier, one on each side. */
const lanesOf = (boats: Arrangement['boats']): HexLane[] => (['databases', 'labs', ...REGIONS] as const).map(key => {
  const boat = boats[key], to = key === 'databases' || key === 'labs' ? key : homeRegionId(key);
  return { id: `${F}-${to}`, from: { islandId: F, spurId: boat.from, side: boat.side }, to: { islandId: to, spurId: `${to}-pier`, side: boat.berth ?? 1 },
    ...(boat.via ? { via: boat.via.map(([q, r]) => hexToWorld(A(q, r), 1.25)) } : {}) };
});

/** Each island's own ground: warm harbour, green ridge, mint terraces, pale sandbank, and one tint a region. */
const PALETTES: Record<string, Record<string, string>> = {
  // No rim between one hex and the next (hardly a shade): the ground reads as one surface.
  foundations: { grass: '#c3d9a6', grassRim: '#bfd6a2', grassEdge: '#9dba84', forestFloor: '#a5c492', forestRim: '#a5c492', sandRim: '#ead9b2' },
  structures: { grass: '#dccfa6', grassEdge: '#c0ad80', grassRim: '#d9cca3', forestFloor: '#bfc596', forestRim: '#bcc293' },
  algorithms: { grass: '#a5c792', grassEdge: '#86ab78', grassRim: '#a2c48f', cliffTop: '#c9c3b8', rockMid: '#aca598', cliff: '#a39b8f', rockPale: '#d3cdc2', cliffDeep: '#837b70' },
  databases: { grass: '#a3d0bb', grassEdge: '#82b39d', grassRim: '#a0cdb8', forestFloor: '#93c0a2', forestRim: '#90bd9f' },
  labs: { grass: '#d8cfe8', grassEdge: '#b9abd0', grassRim: '#d5cce6', forestFloor: '#bcc9b8', forestRim: '#b9c6b5', sand: '#f3ebd6', sandRim: '#f1e9d3' },
  [homeRegionId('cs')]: { grass: '#bfd59a', grassEdge: '#9fb87c', grassRim: '#bcd297', forestFloor: '#a9c48b', forestRim: '#a6c289' },
  [homeRegionId('ai')]: { grass: '#a6d9cd', grassRim: '#a2d6ca', grassEdge: '#82b3b1', forestFloor: '#93c6ad', forestRim: '#93c6ad', sand: '#eee3c8', sandRim: '#eee3c8', cliffTop: '#d5dee3', rockMid: '#a3b4c0', cliff: '#8b9dac', rockPale: '#cdd8de' },
  [homeRegionId('design')]: { grass: '#ebc9d3', grassEdge: '#cfa3b0', grassRim: '#e9c6d0', forestFloor: '#d3c0b4', forestRim: '#d0bdb1' },
  [homeRegionId('web')]: { grass: '#efd3a0', grassEdge: '#d2b078', grassRim: '#ecd09c', forestFloor: '#cfc78f', forestRim: '#ccc48c' },
  [homeRegionId('sys')]: { grass: '#c0ccd0', grassEdge: '#9fafb5', grassRim: '#bdc9cd', forestFloor: '#a6baae', forestRim: '#a3b7ab' },
};

/**
 * Where the three near islands' landmarks stand (from the island's center), clear of roads, bridges and piers in both
 * arrangements, and the unit each is. An island's own buildings first, in their pieces' order, then from `own` on those
 * made for the units left over. 堆疊與佇列 has two: the stack tower, which carries its name, and the queue's arcade.
 */
export const NEAR_SITES: Record<'structures' | 'algorithms' | 'databases', { tiles: Axial[]; units: (number | null)[]; own: number }> = {
  structures: { tiles: [A(0, -2), A(-1, -1), A(1, -1), A(-1, 2), A(0, 2), A(-1, 3), A(2, 1), A(1, 0)], units: [1, 3, 4, 1, 1, null, 0, 2], own: 6 },
  algorithms: { tiles: [A(0, 1), A(3, -3), A(0, -2), A(2, -1), A(-3, 1), A(-2, 3)], units: [0, 1, 4, 2, 3, 5], own: 3 },
  databases: { tiles: [A(0, 1), A(-2, 1), A(1, -2), A(0, 2), A(2, 0), A(-1, -1)], units: [0, 3, 1, 2, 4, 5], own: 3 },
};
/** 互動實驗島's landmarks (src/components/p9/landmarks/labs.ts) and the kind of lab each is, in the order of its panel; the dome is the island's own. */
const LAB_UNITS: (number | null)[] = [null, 2, 1, 0];
/** The rises under 資料結構島's landmarks. */
const STRUCTURES_RISE: Record<string, number> = { '0,-2': .9, '0,-1': .45, '-1,-1': .45, '1,-1': .3 };

export interface HomeMap { layout: WorldLayout; sites: readonly LandmarkSite[] }
function build({ centers: C, regions, piers, landings, boats }: Arrangement): HomeMap {
  const { specs: regionSpecs, sites: regionSites } = regionsOf(regions), databases = shapedIsland('databases', 'terraced', { ...DATABASES_SPEC, center: C.databases });
  const base = assembleLayout({
    islands: [foundations, moved(STRUCTURES_ISLAND, C.structures), moved(ALGORITHMS_ISLAND, C.algorithms),
      moved(LABS_ISLAND, C.labs, [pier('labs-pier', C.labs, ...piers.labs)]),
      { ...databases, spurs: [pier('databases-pier', C.databases, ...piers.databases)], plaza: { mainRoutes: [] } }, ...regionSpecs],
    bridges: [
      { id: 'foundations-structures', kind: 'wood', from: { islandId: F, tile: A(3, -3), edge: 1 }, to: { islandId: 'structures', tile: landings.structures, edge: 4 } },
      { id: 'foundations-algorithms', kind: 'stone', from: { islandId: F, tile: A(3, 0), edge: 0 }, to: { islandId: 'algorithms', tile: landings.algorithms, edge: 3 } },
    ],
    natural: true,
  });
  const rough: HexWorld = { ...base.world, lanes: lanesOf(boats) };
  const of = (id: string) => rough.settlements.find(s => s.islandId === id)!;
  const sites: LandmarkSite[] = [
    ...FOUNDATIONS_SITES.map((tile, i): LandmarkSite => ({ islandId: unitSubjectId(F, i), on: F, region: 'hub', tiles: [tile] })),
    ...(['structures', 'algorithms', 'databases'] as const).map((id): LandmarkSite => ({ ...NEAR_SITES[id], islandId: id, on: id, region: 'cs', tiles: shift(NEAR_SITES[id].tiles, C[id]) })),
    { islandId: 'labs', on: 'labs', region: 'cs', tiles: pickSites(rough, of('labs'), 4), units: LAB_UNITS },
    ...regionSites,
  ];
  // The ground under the landmarks: 資料結構島's rises, and each other island's main site a step up.
  const raised = (s: HexSettlement): HexSettlement['tiles'] => s.tiles.map(t => {
    const rise = s.islandId === 'structures' ? STRUCTURES_RISE[`${t.q - s.center.q},${t.r - s.center.r}`] : undefined;
    if (rise !== undefined) return { ...t, height: rise, terrain: rise >= .9 ? 'stone' as const : 'grass' as const };
    const main = ['algorithms', 'databases', 'labs'].includes(s.islandId) ? sites.find(x => x.on === s.islandId)?.tiles[0] : undefined;
    return main && hexKey(main) === hexKey(t) ? { ...t, terrain: 'grass' as const, height: Math.max(t.height ?? 0, .3) } : t;
  });
  const world: HexWorld = { ...rough, settlements: rough.settlements.map((s): HexSettlement => s.islandId === F ? { ...s, coast: 'natural', palette: PALETTES[F] } : {
    ...s, coast: 'natural', landmarkTiles: sites.filter(x => x.on === s.islandId).flatMap(x => x.tiles), tiles: raised(s), ownLandmarks: true, palette: PALETTES[s.islandId], ...(s.islandId.startsWith('region-') ? { islets: true as const } : {}) }) };
  // Trees and rocks keep off the landmarks as they keep off the buildings.
  const nature = base.natural!, keepOut: KeepOut[] = [...nature.keepOut, ...sites.flatMap(s => s.tiles.map((t): KeepOut => [...hexToWorld(t, world.size), world.size * .8]))];
  return { sites, layout: { ...base, world, natural: { ...nature, keepOut,
    trees: clusteredForest(world, base.forests, keepOut), rocks: naturalRocks(world, naturalTerrains(world), keepOut) } } };
}
const built = new Map<HomeShape, HomeMap>();
/** The home map in one arrangement, worked out the first time it is asked for: a device shows one of them. */
export function homeMap(shape: HomeShape): HomeMap {
  let map = built.get(shape);
  if (!map) built.set(shape, map = build(ARRANGEMENTS[shape]));
  return map;
}
