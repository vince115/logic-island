/*
 * Planet View P0: the arithmetic of a round world, as plain numbers (no renderer). A point on the unit sphere is a
 * direction from the planet's middle: +y is north, longitude 0 faces +z, and east is to the right when north is up.
 */
export type V3 = readonly [number, number, number];
export const RAD = Math.PI / 180;
export const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const scale = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const unit = (a: V3): V3 => scale(a, 1 / Math.hypot(...a));
/** The angle between two directions (radians), exact for small ones too. */
export const angle = (a: V3, b: V3) => 2 * Math.asin(Math.min(1, Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) / 2));

export interface LonLat { lon: number; lat: number }
export const direction = ({ lon, lat }: LonLat): V3 => [Math.sin(lon * RAD) * Math.cos(lat * RAD), Math.sin(lat * RAD), Math.cos(lon * RAD) * Math.cos(lat * RAD)];
export const lonLat = (d: V3): LonLat => ({ lon: Math.atan2(d[0], d[2]) / RAD, lat: Math.asin(Math.max(-1, Math.min(1, d[1]))) / RAD });
/** The turn from one longitude to another, the short way round (−180 … 180). */
export const turn = (from: number, to: number) => ((to - from + 540) % 360 + 360) % 360 - 180;
export const eastOf = (d: V3): V3 => unit([d[2], 0, -d[0]]);
export const northOf = (d: V3): V3 => cross(d, eastOf(d));

/** Along the great circle from `a` to `b`: 0 at a, 1 at b. */
export function slerp(a: V3, b: V3, t: number): V3 {
  const w = angle(a, b);
  if (w < 1e-6) return a;
  return unit(add(scale(a, Math.sin((1 - t) * w)), scale(b, Math.sin(t * w))));
}

/**
 * An island's place on the planet: a flat map laid on the sphere at one point. `origin` is the map point that lies at `up`;
 * `x` and `z` are where the map's own axes point there.
 */
export interface Tangent { origin: readonly [number, number]; up: V3; x: V3; z: V3 }
/**
 * A map point on the sphere: as far from the island's middle along the ground as it is on the map, in the same direction
 * (the exponential map). Coasts so meet the round sea all the way out, and walls stand upright where they are.
 */
export function wrap(t: Tangent, x: number, z: number): V3 { return wrapAt(t, x, z, RADIUS); }
function wrapAt(t: Tangent, x: number, z: number, radius: number): V3 {
  const dx = x - t.origin[0], dz = z - t.origin[1], far = Math.hypot(dx, dz);
  if (far < 1e-9) return t.up;
  const w = far / radius, s = Math.sin(w) / far;
  return add(scale(t.up, Math.cos(w)), add(scale(t.x, dx * s), scale(t.z, dz * s)));
}
/** The planet's radius at sea level, in map units (a hex is 1.25 from its middle to a corner). */
export const RADIUS = 23;

/** Whether the planet hides `point` from `eye` (both from the planet's middle): the line between them enters the sea. */
export function hidden(eye: V3, point: V3, radius = RADIUS): boolean {
  const way: V3 = [point[0] - eye[0], point[1] - eye[1], point[2] - eye[2]], long = dot(way, way);
  const t = Math.max(0, Math.min(1, -dot(eye, way) / long)), near = add(eye, scale(way, t));
  return dot(near, near) < (radius * .999) ** 2;
}
