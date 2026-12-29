import { RAD, RADIUS, add, direction, eastOf, northOf, scale, type LonLat, type V3 } from './sphere';

/*
 * Planet View P0: the one camera of the round world. A view is where it looks (longitude, latitude) and how close it is:
 * `zoom` 0 shows the whole planet from straight above that point; toward 1 it comes down to the ground there and leans
 * back, north ahead, so an island is seen as on the sea chart. One number, so zooming, focusing and the names follow it.
 */
export interface PlanetView extends LonLat { zoom: number }
/** The part of the stage nothing covers (px from the stage's edges). */
export interface FreeStage { width: number; height: number; left: number; right: number; top: number; bottom: number }
export interface PlanetPose { eye: V3; target: V3; up: V3; /** From the eye to the ground it looks at. */ reach: number }

export const FOV = 28;
/** How far the camera may go from the equator, and how far it leans back at the ground. */
export const LAT_LIMIT = 58;
const LEAN = 47 * RAD;
/** What the closest view holds from its middle to its edge (map units). */
const CLOSEST = 4.6;
const smooth = (t: number) => { const k = Math.max(0, Math.min(1, t)); return k * k * (3 - 2 * k); };
/** 0 above the planet, 1 at the ground: reached before the closest zoom, so the last of it only comes nearer. */
export const ground = (zoom: number) => smooth(zoom / .68);

/** The tangent of the angle from the middle of the free stage to an edge `px` away. */
const spread = (px: number, stage: FreeStage) => Math.tan(FOV / 2 * RAD) * px / (stage.height / 2);
const free = (s: FreeStage) => ({ width: Math.max(120, s.width - s.left - s.right), height: Math.max(120, s.height - s.top - s.bottom) });
function distances(stage: FreeStage) {
  const { width, height } = free(stage), k = spread(Math.min(width, height) / 2, stage);
  // The planet with its tallest landmarks at the edge, inside the free stage.
  return { far: RADIUS * 1.075 / Math.sin(Math.atan(k)), near: CLOSEST / k };
}
const distanceAt = (zoom: number, stage: FreeStage) => { const { far, near } = distances(stage); return far ** (1 - zoom) * near ** zoom; };

/** The zoom at which an island `reach` wide from its middle fills the free stage, its landmarks' names included. */
export function zoomFor(reach: number, stage: FreeStage): number {
  const { width, height } = free(stage), { far, near } = distances(stage);
  const want = Math.max(reach * 1.04 / spread(width / 2, stage), reach * .95 / spread(height / 2, stage));
  return Math.max(.6, Math.min(1, Math.log(far / want) / Math.log(far / near)));
}
export function poseAt(view: PlanetView, stage: FreeStage): PlanetPose {
  const n = direction(view), north = northOf(n), s = ground(view.zoom), lean = LEAN * s, d = distanceAt(view.zoom, stage);
  const back = add(scale(n, Math.cos(lean)), scale(north, -Math.sin(lean)));
  const target = scale(n, RADIUS * s), eye = add(target, scale(back, d));
  return { eye, target, up: add(scale(north, Math.cos(lean)), scale(n, Math.sin(lean))), reach: Math.hypot(...add(eye, scale(n, -RADIUS))) };
}
/** Degrees of longitude and latitude a drag of one pixel turns the planet: the ground stays under the finger. */
export function degreesPerPixel(view: PlanetView, stage: FreeStage): { lon: number; lat: number } {
  const { reach } = poseAt(view, stage), one = 2 * Math.tan(FOV / 2 * RAD) * reach / stage.height / RADIUS / RAD;
  return { lon: one / Math.max(.45, Math.cos(view.lat * RAD)), lat: one };
}
export const clampView = (v: PlanetView): PlanetView => ({ lon: ((v.lon + 540) % 360 + 360) % 360 - 180, lat: Math.max(-LAT_LIMIT, Math.min(LAT_LIMIT, v.lat)), zoom: Math.max(0, Math.min(1, v.zoom)) });

/** A move between two views: the short way round, rising a little on a long one, so the sea in between is seen. */
export function between(from: PlanetView, to: PlanetView, t: number): PlanetView {
  const k = smooth(t), turn = ((to.lon - from.lon + 540) % 360 + 360) % 360 - 180, far = Math.min(1, Math.hypot(turn, to.lat - from.lat) / 90);
  const rise = far * Math.min(from.zoom, to.zoom) * .55 * Math.sin(Math.PI * k);
  return { lon: from.lon + turn * k, lat: from.lat + (to.lat - from.lat) * k, zoom: from.zoom + (to.zoom - from.zoom) * k - rise };
}
/** How long such a move takes (ms). */
export const moveTime = (from: PlanetView, to: PlanetView) => {
  const turn = Math.abs(((to.lon - from.lon + 540) % 360 + 360) % 360 - 180);
  return 650 + Math.min(1, (turn + Math.abs(to.lat - from.lat)) / 180) * 900 + Math.abs(to.zoom - from.zoom) * 250;
};
/** The sun, given on the map's own axes (environments.ts), where it stands over the ground the camera looks at: its light comes from the same side as on the chart. */
export function sunOver(view: LonLat, sun: V3, turn: number): V3 {
  const n = direction(view), e = eastOf(n), north = northOf(n), c = Math.cos(turn), s = Math.sin(turn), long = Math.hypot(...sun);
  const [x, y, z] = scale(sun, 1 / long);
  return add(scale(n, y), add(scale(e, x * c - z * s), scale(north, -x * s - z * c)));
}
