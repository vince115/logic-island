import { describe, expect, it } from 'vitest';
import { LAT_LIMIT, between, clampView, degreesPerPixel, moveTime, poseAt, zoomFor, type FreeStage } from '@/lib/planet/planet-view';
import { planetMap } from '@/lib/planet/planet-map';
import { VIVID_GLSL, vivid } from '@/lib/world/vivid';
import { RADIUS, angle, direction, dot, hidden, scale, unit } from '@/lib/planet/sphere';

const desktop: FreeStage = { width: 1100, height: 836, left: 390, right: 0, top: 60, bottom: 60 }, phone: FreeStage = { width: 390, height: 616, left: 0, right: 0, top: 60, bottom: 300 };
const long = (v: readonly number[]) => Math.hypot(...v);

describe('the planet’s camera', () => {
  it('sees the whole planet from afar, and an island from the south close up', () => {
    for (const stage of [desktop, phone]) {
      const far = poseAt({ lon: 30, lat: 0, zoom: 0 }, stage);
      expect(long(far.target)).toBeLessThan(1e-9);
      expect(angle(unit(far.eye), direction({ lon: 30, lat: 0 }))).toBeLessThan(1e-6);
      const near = poseAt({ lon: 30, lat: 0, zoom: 1 }, stage);
      expect(long(near.target)).toBeCloseTo(RADIUS, 6);
      expect(near.eye[1]).toBeLessThan(0);
      expect(dot(near.up, unit([near.eye[0] - near.target[0], near.eye[1] - near.target[1], near.eye[2] - near.target[2]]))).toBeCloseTo(0, 6);
    }
  });
  it('stays outside the planet at every zoom, and always comes nearer', () => {
    for (const stage of [desktop, phone]) {
      let before = Infinity;
      for (let z = 0; z <= 1.0001; z += .05) { const { eye, reach } = poseAt({ lon: 0, lat: 40, zoom: z }, stage); expect(long(eye)).toBeGreaterThan(RADIUS + 5); expect(reach).toBeLessThan(before); before = reach; }
    }
  });
  it('fills the free stage with any of the ten places, and never leaves its range', () => {
    for (const { reach } of planetMap().places) for (const stage of [desktop, phone]) { const z = zoomFor(reach, stage); expect(z).toBeGreaterThanOrEqual(.6); expect(z).toBeLessThanOrEqual(1); }
    expect(clampView({ lon: 541, lat: 80, zoom: 3 })).toEqual({ lon: -179, lat: LAT_LIMIT, zoom: 1 });
  });
  it('keeps the ground under the finger, close up a smaller turn for the same drag', () => {
    const far = degreesPerPixel({ lon: 0, lat: 0, zoom: 0 }, desktop), near = degreesPerPixel({ lon: 0, lat: 0, zoom: 1 }, desktop);
    expect(near.lon).toBeLessThan(far.lon);
    expect(far.lon).toBeGreaterThan(.05);
    expect(far.lon).toBeLessThan(.4);
  });
  it('goes the short way round, and ends where it was sent', () => {
    const from = { lon: 170, lat: 10, zoom: .9 }, to = { lon: -160, lat: -20, zoom: .9 }, half = between(from, to, .5);
    expect(half.lon).toBeCloseTo(185, 6);
    expect(half.zoom).toBeLessThan(.9);
    const end = clampView(between(from, to, 1));
    expect(end.lon).toBeCloseTo(-160, 6); expect(end.lat).toBeCloseTo(-20, 6); expect(end.zoom).toBeCloseTo(.9, 6);
    expect(moveTime(from, to)).toBeLessThan(2000);
  });
  it('knows which places are behind the planet', () => {
    const map = planetMap(), mother = map.places.find(p => p.id === 'foundations')!, { eye } = poseAt({ lon: mother.lon, lat: mother.lat, zoom: 0 }, desktop);
    const behind = map.places.filter(p => hidden(eye, scale(p.tangent.up, RADIUS + .5))).map(p => p.id);
    expect(behind).not.toContain('foundations');
    expect(behind.length).toBeGreaterThanOrEqual(3);
  });
});

describe('the planet’s bright colours', () => {
  const light = ([r, g, b]: number[]) => .2126 * r + .7152 * g + .0722 * b;
  it('makes deep colours much lighter, and keeps lighter lighter than darker', () => {
    // Linear: a violet dome, a black tower, a deep blue roof.
    for (const [r, g, b] of [[.144, .011, .323], [.02, .025, .04], [.04, .14, .54]]) expect(light(vivid(r, g, b))).toBeGreaterThan(light([r, g, b]) * 1.8);
    expect(light(vivid(.3, .3, .3))).toBeGreaterThan(light(vivid(.05, .05, .05)));
    expect(vivid(1, 1, 1).every(v => v > .98)).toBe(true);
    expect(vivid(0, 0, 0).every(Number.isFinite)).toBe(true);
  });
  it('is the same recipe in the chart’s shader, number for number', () => {
    const numbers = (text: string) => new Set([...text.matchAll(/\d*\.\d+/g)].map(m => Number(m[0])).filter(n => n !== 0 && n !== 1));
    const shader = numbers(VIVID_GLSL), source = numbers(vivid.toString());
    expect([...shader].filter(n => !source.has(n))).toEqual([]);
    expect([...source].filter(n => !shader.has(n))).toEqual([]);
  });
});
