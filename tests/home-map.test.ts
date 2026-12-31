import { describe, expect, it } from 'vitest';
import { hexDistance, hexKey, hexToWorld, worldToHex } from '@/lib/islands/hex';
import { SUBJECT_ISLANDS, homeMap, homeRegionId, type HomeShape } from '@/lib/islands/home-map';
import { BOAT, boatAt, bridgeRun, deckHeight, drawnPiers, lanePath, routeCrossings } from '@/lib/islands/home-routes';
import { roadProfiles } from '@/lib/islands/hex-terrain';
import { roundTurns } from '@/lib/islands/hex-route-parts';
import { portPoint, validateHexWorld, type HexWorld } from '@/lib/islands/hex-world';
import { landmarkPieces } from '@/components/p9/landmarks';
import { foundationsPieces } from '@/components/islands/hex-world/foundations-landmarks';
import { UNITS } from '@/content/curriculum/units';
import { COAST_SWELL, buildNaturalTerrain, reservedEdges } from '@/lib/islands/hex-terrain-natural';
import { nearPieces } from '@/components/islands/hex-world/near-landmarks';
import { clearTiles } from '@/lib/p9/island-sites';
import { islandsInRegion, orderedRegions } from '@/content/world';
import { regionEntries } from '@/lib/world/region-overview';

const regions = orderedRegions.map(r => r.id);
const ISLANDS = ['foundations', 'structures', 'algorithms', 'labs', 'databases', ...regions.map(homeRegionId)];

/** 2026-12-28: the home page's own map (docs/planning/HOME_MAP_BRIDGES_AND_BOATS.md), in both of its arrangements. */
describe.each<HomeShape>(['wide', 'tall'])('home map, %s', shape => {
  const { layout: { world }, sites: landmarkSites } = homeMap(shape);
  it('is a valid world: five islands and the five regions, each reached by a bridge or a boat', () => {
    expect(validateHexWorld(world, ISLANDS)).toEqual([]);
  });

  it('starts every bridge and boat line at the mother island, one to each other island', () => {
    expect(world.bridges.map(b => b.to.islandId)).toEqual(['structures', 'algorithms']);
    const routes = [...world.bridges, ...world.lanes!];
    expect(new Set(routes.map(r => r.from.islandId))).toEqual(new Set(['foundations']));
    expect(routes.map(r => r.to.islandId).sort()).toEqual(ISLANDS.slice(1).sort());
    // Two boats never share a berth.
    const berths = world.lanes!.map(l => `${l.from.spurId}:${l.from.side}`);
    expect(new Set(berths).size).toBe(berths.length);
  });

  it('keeps at least two water hexes between islands', () => {
    for (const [i, a] of world.settlements.entries()) for (const b of world.settlements.slice(i + 1)) {
      expect(Math.min(...a.tiles.flatMap(t => b.tiles.map(u => hexDistance(t, u)))), `${a.islandId}–${b.islandId}`).toBeGreaterThanOrEqual(3);
    }
  });

  it('draws no two ways across each other, and no boat through a pier that is not its own', () => {
    expect(routeCrossings(world)).toEqual([]);
    for (const lane of world.lanes!) for (const p of drawnPiers(world).filter(p => ![lane.from.spurId, lane.to.spurId].includes(p.id))) {
      for (const [x, z] of lanePath(world, lane)) for (let k = 0; k <= 10; k++) {
        const d = p.reach * k / 10;
        expect(Math.hypot(p.shore[0] + p.out[0] * d - x, p.shore[1] + p.out[1] * d - z), `${lane.id} at ${p.id}`).toBeGreaterThan(.9);
      }
    }
  });

  it('keeps boats off the land and the bridges', () => {
    const land = new Set(world.settlements.flatMap(s => s.tiles.map(hexKey)));
    for (const lane of world.lanes!) {
      const path = lanePath(world, lane);
      for (const [x, z] of path) expect(land.has(hexKey(worldToHex(x, z, world.size))), `${lane.id} at ${x.toFixed(1)},${z.toFixed(1)}`).toBe(false);
      // In open water (away from the berths) a boat also keeps clear of the shores.
      for (const [x, z] of path.slice(25, -25)) for (const s of world.settlements) for (const t of s.tiles) {
        const [tx, tz] = hexToWorld(t, world.size);
        expect(Math.hypot(tx - x, tz - z), `${lane.id} passes ${s.islandId}`).toBeGreaterThan(1.7);
      }
      for (const b of world.bridges) {
        const [p, q] = [portPoint(world, b.from), portPoint(world, b.to)];
        for (let k = 0; k <= 20; k++) for (const [x, z] of path) expect(Math.hypot(p[0] + (q[0] - p[0]) * k / 20 - x, p[1] + (q[1] - p[1]) * k / 20 - z), `${lane.id} under ${b.id}`).toBeGreaterThan(.9);
      }
    }
  });

  it('bridges meet the road at both shores and rise between them', () => {
    for (const b of world.bridges) {
      const run = bridgeRun(world, b);
      expect([deckHeight(run, 0), deckHeight(run, 1)].map(y => +y.toFixed(6))).toEqual(run.ends);
      expect(deckHeight(run, .5)).toBeGreaterThan(Math.max(...run.ends) + .3);
    }
  });

  it('rounds road turns without moving where a road starts, ends or changes height', () => {
    for (const { points } of roadProfiles(world)) {
      const round = roundTurns(points);
      expect(round[0]).toEqual(points[0]);
      expect(round.at(-1)).toEqual(points.at(-1));
      expect(new Set(round.map(p => p[1]))).toEqual(new Set(points.map(p => p[1])));
    }
  });

  it('gives every island of a region its landmark: on the region’s land, one to a tile, or on the home map itself', () => {
    const onMap = ['foundations', 'structures', 'algorithms', 'databases', 'labs'];
    for (const region of regions) {
      const sites = landmarkSites.filter(s => s.on === homeRegionId(region));
      expect(sites.map(s => s.islandId).sort(), region).toEqual(islandsInRegion(region).map(i => i.id).filter(id => !onMap.includes(id)).sort());
    }
    const used = landmarkSites.flatMap(s => s.tiles.map(hexKey));
    expect(new Set(used).size).toBe(used.length);
    for (const site of landmarkSites) {
      const land = world.settlements.find(s => s.islandId === site.on)!;
      for (const t of site.tiles) expect(land.tiles.some(u => hexKey(u) === hexKey(t)), `${site.islandId} at ${hexKey(t)}`).toBe(true);
      expect(landmarkPieces(site.islandId, '#000000').length + foundationsPieces(site.islandId, '#000000').length, site.islandId).toBeGreaterThan(0);
    }
  });

  it('gives each subject of the mother island a landmark, clear of the roads', () => {
    const mother = world.settlements.find(s => s.islandId === 'foundations')!, sites = landmarkSites.filter(s => s.on === 'foundations');
    expect(sites.map(s => s.islandId)).toEqual(UNITS.foundations.map((_, i) => `foundations-${i + 1}`));
    // The harbour storehouse stands on the shore, which clearTiles leaves to docks; no road runs over it either way.
    const clear = clearTiles(world, { ...mother, tiles: mother.tiles.map(t => t.terrain === 'shore' ? { ...t, terrain: 'sand' as const } : t) }).map(hexKey);
    for (const s of sites) expect(clear, s.islandId).toContain(hexKey(s.tiles[0]));
  });

  it('gives every unit of the three near islands a landmark of its own, clear of the roads', () => {
    for (const id of ['structures', 'algorithms', 'databases'] as const) {
      const site = landmarkSites.find(s => s.on === id)!, own = landmarkPieces(id, '#000000').filter(p => p.tile < site.own!), near = nearPieces(id, '#000000', site.own!);
      expect([...new Set(site.units!.filter(u => u !== null))].sort(), id).toEqual(UNITS[id]!.map((_, i) => i));
      expect(site.units).toHaveLength(site.tiles.length);
      // Every tile has pieces, and no piece is left without a tile.
      expect([...new Set([...own, ...near].map(p => p.tile))].sort(), id).toEqual(site.tiles.map((_, i) => i));
      const settlement = world.settlements.find(s => s.islandId === id)!, clear = clearTiles(world, settlement).map(hexKey);
      for (const t of site.tiles) expect(clear, `${id} ${hexKey(t)}`).toContain(hexKey(t));
    }
  });

  it('closes the sand round every corner between two beaches: no strip ends beside open water', () => {
    const at = (p: readonly number[]) => p.map(v => Math.round(v * 1e3)).join();
    for (const settlement of world.settlements) {
      const { triangles, walls } = buildNaturalTerrain(world, settlement), sand = triangles.filter(t => t.part === 'beach');
      const used = new Map<string, number>(), key = (p: readonly number[], q: readonly number[]) => [at(p), at(q)].sort().join('|');
      const edges = sand.flatMap(t => [[t.a, t.b, t], [t.b, t.c, t], [t.c, t.a, t]] as const);
      for (const [p, q] of edges) used.set(key(p, q), (used.get(key(p, q)) ?? 0) + 1);
      const corners = new Map<string, { x: number; z: number; coasts: string[] }>();
      for (const w of walls.filter(w => w.kind === 'coast')) for (const [x, y, z] of [w.grid[0][0], w.grid[3][0]]) { const k = at([x, y * 0, z]), c = corners.get(k) ?? { x, z, coasts: [] }; c.coasts.push(w.coast!); corners.set(k, c); }
      const inside = (t: typeof sand[number], x: number, z: number) => { const s = [[t.a, t.b], [t.b, t.c], [t.c, t.a]].map(([p, q]) => (q[0] - p[0]) * (z - p[2]) - (q[2] - p[2]) * (x - p[0])); return s.every(v => v >= -1e-6) || s.every(v => v <= 1e-6); };
      for (const [p, q, own] of edges) {
        // The side of a strip: used once, and running down the sand.
        if (used.get(key(p, q)) !== 1 || Math.abs(p[1] - q[1]) < .02) continue;
        const x = (p[0] + q[0]) / 2, z = (p[2] + q[2]) / 2, near = [...corners.values()].reduce((a, b) => Math.hypot(a.x - x, a.z - z) < Math.hypot(b.x - x, b.z - z) ? a : b);
        if (near.coasts.some(c => c !== 'beach')) continue;
        expect(sand.some(t => t !== own && inside(t, x, z)), `${settlement.islandId} at ${x.toFixed(2)}, ${z.toFixed(2)}`).toBe(true);
      }
    }
  });

  it('draws every island’s natural coast without a gap: every edge of the land is shared, or ends under water', () => {
    for (const id of SUBJECT_ISLANDS) {
      const settlement = world.settlements.find(s => s.islandId === id)!, plain = buildNaturalTerrain(world, { ...settlement, coast: undefined }), swollen = buildNaturalTerrain(world, settlement);
      const at = (p: readonly number[]) => p.map(v => Math.round(v * 1e4)).join();
      // The rim of the top surfaces: an edge used by one top triangle only must be the top of a wall.
      const rim = (t: typeof plain) => { const seen = new Map<string, number>(); for (const { a, b, c, part } of t.triangles) if (part === 'top') for (const [p, q] of [[a, b], [b, c], [c, a]]) { const k = [at(p), at(q)].sort().join('|'); seen.set(k, (seen.get(k) ?? 0) + 1); } return [...seen].filter(([, n]) => n === 1).map(([k]) => k); };
      const walls = new Set(swollen.walls.flatMap(w => [0, 1, 2].map(c => [at(w.grid[c][0]), at(w.grid[c + 1][0])].sort().join('|'))));
      // A step's wall is drawn in thirds and the higher top in one piece, on the same straight line: only the coast is compared.
      const coast = swollen.walls.filter(w => w.kind === 'coast').flatMap(w => [0, 1, 2].map(c => [at(w.grid[c][0]), at(w.grid[c + 1][0])].sort().join('|'))), rims = new Set(rim(swollen));
      for (const k of coast) expect(rims.has(k), `${id}: ${k}`).toBe(true);
      // An island with steps has walls inland as well; a level one (the web archipelago, for one) has its coast only.
      if (swollen.walls.some(w => w.kind !== 'coast')) expect(walls.size).toBeGreaterThan(coast.length); else expect(walls.size).toBe(coast.length);
      // Nothing moves far, and the ends of bridges and piers not at all.
      const reserved = reservedEdges(world, id);
      let moved = 0;
      swollen.walls.forEach((w, i) => { if (w.kind !== 'coast') return; w.grid.forEach((column, c) => {
        const [x, , z] = column[0], [px, , pz] = plain.walls[i].grid[c][0], d = Math.hypot(x - px, z - pz);
        expect(d).toBeLessThanOrEqual(world.size * COAST_SWELL * 1.3);
        if (reserved.has(`${hexKey(w.tile)}:${w.edge}`)) expect(d, `${id} ${hexKey(w.tile)}:${w.edge}`).toBe(0);
        moved = Math.max(moved, d); }); });
      expect(moved).toBeGreaterThan(.1);
    }
  });
});

describe('home map', () => {
  it('holds the same places with the same landmarks in both arrangements, so a place is known by its id alone', () => {
    const [wide, tall] = (['wide', 'tall'] as const).map(homeMap);
    const places = (m: typeof wide) => m.layout.world.settlements.map(s => [s.islandId, s.tiles.length]);
    expect(places(tall)).toEqual(places(wide));
    expect(tall.sites.map(s => [s.islandId, s.on])).toEqual(wide.sites.map(s => [s.islandId, s.on]));
    expect(homeMap('tall')).toBe(tall);
  });

  it('is taller than wide on a phone held upright, as its screen is', () => {
    const across = (world: HexWorld) => { const [xs, zs] = [0, 1].map(i => world.settlements.flatMap(s => s.tiles.map(t => hexToWorld(t, world.size)[i])));
      // The camera looks from (16, 24) on the ground: how far the land reaches along the screen, and away from it.
      const span = (dx: number, dz: number) => { const v = xs.map((x, i) => (x * dx + zs[i] * dz) / Math.hypot(16, 24)); return Math.max(...v) - Math.min(...v); };
      return { wide: span(24, -16), deep: span(16, 24) }; };
    const [wide, tall] = (['wide', 'tall'] as const).map(s => across(homeMap(s).layout.world));
    expect(tall.wide).toBeLessThan(wide.wide * .68);
    expect(tall.deep).toBeGreaterThan(tall.wide * 1.8);
  });

  it('finds ways that cross', () => {
    const { world } = homeMap('wide').layout, lanes = world.lanes!, [labs, sys] = ['labs', 'region-sys'].map(id => lanes.find(l => l.to.islandId === id)!);
    // As the prototype had them: the two boats at the mother island's dock on each other's side.
    const swapped = lanes.map(l => l === labs ? { ...l, from: sys.from } : l === sys ? { ...l, from: labs.from } : l);
    expect(routeCrossings({ ...world, lanes: swapped })).toEqual([[labs.id, sys.id]]);
  });

  it('is five archipelagos, 29 subject islands and 520 lessons, each island in one archipelago', () => {
    const entries = regionEntries(), ids = regions.flatMap(r => islandsInRegion(r).map(i => i.id));
    expect(entries).toHaveLength(5);
    expect(new Set(ids).size).toBe(29);
    expect(ids).toHaveLength(29);
    expect(entries.reduce((n, r) => n + r.lessonCount, 0)).toBe(520);
    expect(homeMap('wide').layout.world.settlements).toHaveLength(10);
  });

  it('sails out, turns round at the pier, sails back and turns again, without a jump', () => {
    const length = 23, trip = 2 * (length / BOAT.speed + BOAT.rest), step = .04;
    expect(boatAt(0, length)).toMatchObject({ along: 0, heading: 0 });
    expect(boatAt(length / BOAT.speed, length).along).toBeCloseTo(1);
    expect(boatAt(trip / 2 + 1, length).heading).toBeCloseTo(Math.PI);
    for (let t = 0; t < trip * 1.5; t += step) {
      const [a, b] = [boatAt(t, length), boatAt(t + step, length)], turned = Math.abs(Math.atan2(Math.sin(b.heading - a.heading), Math.cos(b.heading - a.heading)));
      expect(Math.abs(b.along - a.along) * length).toBeLessThan(BOAT.speed * 1.6 * step);
      expect(turned).toBeLessThan(.12);
      if (turned > 1e-6) expect([0, 1].some(end => Math.abs(b.along - end) < 1e-6)).toBe(true);
    }
  });
});
