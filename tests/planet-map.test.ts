import { describe, expect, it } from 'vitest';
import { bridgeRun } from '@/lib/islands/home-routes';
import { islandAt, planetMap, toLand } from '@/lib/planet/planet-map';
import { RADIUS, angle, cross, direction, dot, hidden, lonLat, scale, slerp, turn, wrap, type V3 } from '@/lib/planet/sphere';

const { places, lanes, tiles, land, world } = planetMap();
const at = (id: string) => places.find(p => p.id === id)!;
const gap = (a: string, b: string) => { const other = tiles.filter(t => t.islandId === b); return Math.min(...tiles.filter(t => t.islandId === a).map(t => toLand(other, t.at, 90))); };

describe('球面計算', () => {
  it('經緯度與方向互換；經度差走近的一邊', () => {
    for (const p of [{ lon: 0, lat: 8 }, { lon: -106, lat: 4 }, { lon: 146, lat: 32 }]) { const back = lonLat(direction(p)); expect(back.lon).toBeCloseTo(p.lon); expect(back.lat).toBeCloseTo(p.lat); }
    expect(turn(170, -170)).toBeCloseTo(20); expect(turn(-170, 170)).toBeCloseTo(-20);
  });
  it('背面的點被星球遮住，正面的看得到', () => {
    const eye: V3 = [0, 0, 100];
    expect(hidden(eye, [0, 0, RADIUS])).toBe(false);
    expect(hidden(eye, [0, 0, -RADIUS])).toBe(true);
    expect(hidden(eye, scale(direction({ lon: 80, lat: 0 }), RADIUS))).toBe(true);
    expect(hidden(eye, scale(direction({ lon: 60, lat: 0 }), RADIUS))).toBe(false);
  });
});

describe('星球地圖', () => {
  it('海圖的十個地點都在，沒有多也沒有少', () => {
    expect(places.map(p => p.id).sort()).toEqual(world.settlements.map(s => s.islandId).sort());
    expect(places).toHaveLength(10);
  });
  it('陸地約一到兩成，其餘是海', () => { expect(land).toBeGreaterThan(.1); expect(land).toBeLessThan(.22); });
  it('分布在整顆星球：任何半球都不超過七個，背面至少三個；都在鏡頭到得了的緯度', () => {
    for (let lon = 0; lon < 360; lon += 15) expect(places.filter(p => dot(direction({ lon, lat: 0 }), p.tangent.up) > 0).length).toBeLessThanOrEqual(7);
    expect(places.filter(p => Math.abs(p.lon) > 90).length).toBeGreaterThanOrEqual(3);
    for (const p of places) expect(Math.abs(p.lat)).toBeLessThan(45);
  });
  it('島與島之間隔著海', () => {
    const near: string[] = [];
    places.forEach((a, i) => places.slice(i + 1).forEach(b => { const d = gap(a.id, b.id); if (d < 5) near.push(`${a.id}–${b.id} ${d.toFixed(1)}`); }));
    expect(near).toEqual([]);
  });
  it('兩座橋從兩端算都落在同一處', () => {
    for (const b of world.bridges) {
      const run = bridgeRun(world, b);
      for (const t of [0, .5, 1]) { const p = [run.from[0] + run.direction[0] * run.length * t, run.from[1] + run.direction[1] * run.length * t] as const;
        expect(angle(wrap(at(b.from.islandId).tangent, ...p), wrap(at(b.to.islandId).tangent, ...p)) * RADIUS).toBeLessThan(.02); }
    }
  });
  it('航線不互相交叉，也不穿過橋', () => {
    const ways = [...lanes.map(l => ({ id: l.id, path: l.path })), ...world.bridges.map(b => { const run = bridgeRun(world, b), t = at(b.from.islandId).tangent;
      return { id: `橋 ${b.id}`, path: [0, 1].map(k => wrap(t, run.from[0] + run.direction[0] * run.length * k, run.from[1] + run.direction[1] * run.length * k)) }; })];
    const cuts = (a: V3, b: V3, c: V3, d: V3) => { const n = cross(a, b), m = cross(c, d), x = cross(n, m); return dot(n, c) * dot(n, d) < 0 && dot(m, a) * dot(m, b) < 0 && Math.hypot(...x) > 0 && dot(a, c) > 0; };
    const found = ways.flatMap((a, i) => ways.slice(i + 1).filter(b => a.path.slice(1).some((p, k) => b.path.slice(1).some((q, m) => cuts(a.path[k], p, b.path[m], q)))).map(b => `${a.id} × ${b.id}`));
    expect(found).toEqual([]);
  });
  it('每條航線從母島到對方的碼頭，不碰到陸地，步距平均，也不急轉', () => {
    expect(lanes).toHaveLength(7);
    for (const { id, to, path } of lanes) {
      const steps = path.slice(1).map((p, i) => angle(path[i], p) * RADIUS);
      expect(Math.max(...steps) / Math.min(...steps), id).toBeLessThan(1.3);
      expect(islandAt(tiles, path[0]) ?? 'foundations', id).toBe('foundations');
      expect(toLand(tiles.filter(t => t.islandId === to), path.at(-1)!, 20), id).toBeLessThan(4);
      const open = path.slice(24, -24).map(p => toLand(tiles, p, 6));
      expect(Math.min(...open), `${id} 離岸`).toBeGreaterThan(1.7);
      expect(Math.min(...path.map(p => toLand(tiles, p, 6))), `${id} 靠岸`).toBeGreaterThan(1.05);
      const bends = path.slice(2).map((c, i) => { const a = path[i], b = path[i + 1], m = slerp(a, c, .5); return angle(b, m) / angle(a, c); });
      expect(Math.max(...bends), `${id} 轉彎`).toBeLessThan(.3);
    }
  });
});
