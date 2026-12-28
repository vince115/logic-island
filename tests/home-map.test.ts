import { describe, expect, it } from 'vitest';
import { hexDistance, hexKey, hexToWorld, worldToHex } from '@/lib/islands/hex';
import { HOME_LANDMARK_SITES, homeMap, homeRegionId } from '@/lib/islands/home-map';
import { BOAT, boatAt, bridgeRun, deckHeight, lanePath } from '@/lib/islands/home-routes';
import { roadProfiles } from '@/lib/islands/hex-terrain';
import { roundTurns } from '@/lib/islands/hex-route-parts';
import { portPoint, validateHexWorld } from '@/lib/islands/hex-world';
import { landmarkPieces } from '@/components/p9/landmarks';
import { islandsInRegion, orderedRegions } from '@/content/world';

const { world } = homeMap, regions = orderedRegions.map(r => r.id);
const ISLANDS = ['foundations', 'structures', 'algorithms', 'labs', 'databases', ...regions.map(homeRegionId)];

/** 2026-12-28: the home page's own map (docs/planning/HOME_MAP_BRIDGES_AND_BOATS.md). */
describe('home map', () => {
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
      const sites = HOME_LANDMARK_SITES.filter(s => s.on === homeRegionId(region));
      expect(sites.map(s => s.islandId).sort(), region).toEqual(islandsInRegion(region).map(i => i.id).filter(id => !onMap.includes(id)).sort());
    }
    const used = HOME_LANDMARK_SITES.flatMap(s => s.tiles.map(hexKey));
    expect(new Set(used).size).toBe(used.length);
    for (const site of HOME_LANDMARK_SITES) {
      const land = world.settlements.find(s => s.islandId === site.on)!;
      for (const t of site.tiles) expect(land.tiles.some(u => hexKey(u) === hexKey(t)), `${site.islandId} at ${hexKey(t)}`).toBe(true);
      expect(landmarkPieces(site.islandId, '#000000').length, site.islandId).toBeGreaterThan(0);
    }
  });
});
