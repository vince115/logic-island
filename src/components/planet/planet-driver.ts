import { Vector3, type Box3, type PerspectiveCamera } from 'three';
import { WATER_LEVEL } from '@/lib/islands/hex-world';
import { namesSubjects, placeNames, type Box, type NameStep } from '@/lib/islands/name-places';
import { islandAt, type PlanetMap } from '@/lib/planet/planet-map';
import { between, clampView, degreesPerPixel, moveTime, poseAt, type FreeStage, type PlanetPose, type PlanetView } from '@/lib/planet/planet-view';
import { RADIUS, add, angle, cross, direction, dot, hidden, northOf, scale, unit, wrap, type V3 } from '@/lib/planet/sphere';
import type { SubjectPlace } from '../islands/hex-world/home-subjects';
import { STEM } from '../islands/hex-world/hex-names';

/*
 * Planet View P0: what moves the planet: the view and where it is going, the names over it, and what a press acts on.
 * One plain object shared by the scene (which asks it once a frame) and the page's own pointer and keys.
 */
export interface Mark { id: string; islandId: string; top: V3; foot: V3; up: V3; corners: V3[] }
/** The landmarks' boxes on the chart, stood up on the planet. */
export function marksOf(map: PlanetMap, boxes: ReadonlyMap<string, readonly Box3[]>, places: readonly SubjectPlace[]): Mark[] {
  return places.flatMap(({ islandId, subjects }) => subjects.flatMap(s => (boxes.get(s.id) ?? []).map((b): Mark => {
    const t = map.places.find(p => p.id === islandId)!.tangent, on = (x: number, y: number, z: number) => scale(wrap(t, x, z), RADIUS + y - WATER_LEVEL);
    const x = (b.min.x + b.max.x) / 2, z = (b.min.z + b.max.z) / 2;
    return { id: s.id, islandId, top: on(x, b.max.y, z), foot: on(x, b.min.y, z), up: wrap(t, x, z), corners: [b.min.x, b.max.x].flatMap(cx => [b.min.z, b.max.z].flatMap(cz => [on(cx, b.min.y, cz), on(cx, b.max.y, cz)])) };
  })));
}

/** Degrees a second the planet turns by itself. */
const SPIN = 5;
type Turn = { lon: number; lat: number };

export class PlanetDriver {
  view: PlanetView;
  stage: FreeStage = { width: 800, height: 600, left: 0, right: 0, top: 0, bottom: 0 };
  /** The island whose subjects are named. */
  close: string | null = null;
  /** The element the names are in. */
  layer: HTMLElement | null = null;
  redraw: () => void = () => undefined;
  private move: { from: PlanetView; to: PlanetView; start: number; time: number } | null = null;
  /** Degrees a second it goes on turning after a drag is let go. */
  private drift: Turn | null = null;
  private last: ReadonlyMap<string, NameStep> = new Map();
  private readonly shores: Map<string, V3>;
  private readonly point = new Vector3();

  constructor(private readonly map: PlanetMap, start: PlanetView) {
    this.view = start;
    // Where a place's name hangs: off its southern shore, the side toward the reader.
    this.shores = new Map(map.places.map(({ id, tangent: t }) => {
      const south = scale(northOf(t.up), -1), reach = Math.max(...map.tiles.filter(x => x.islandId === id).map(x => Math.asin(dot(x.at, south)))) + .05;
      return [id, scale(unit(add(scale(t.up, Math.cos(reach)), scale(south, Math.sin(reach)))), RADIUS)];
    }));
  }
  /** Zoomed in at all: 返回全景 then has somewhere to go. */
  get changed() { return this.view.zoom > .02; }
  setLayer = (layer: HTMLElement | null) => { this.layer = layer; };
  setRedraw(redraw: () => void) { this.redraw = redraw; redraw(); }
  setStage(stage: FreeStage) { this.stage = stage; }

  /** Turns to `to`: at once where motion is not wanted. */
  go(to: PlanetView, still: boolean) {
    this.drift = null;
    if (still) { this.view = to; this.move = null; } else this.move = { from: this.view, to, start: performance.now(), time: moveTime(this.view, to) };
    this.redraw();
  }
  /** A hand on the planet stops whatever it was doing. */
  take() { this.move = null; this.drift = null; }
  letGo(turn: Turn) { const most = (v: number) => Math.max(-140, Math.min(140, v)); this.drift = { lon: most(turn.lon), lat: most(turn.lat) }; this.redraw(); }
  /** Turns it by a drag of so many pixels: the ground stays under the finger. Returns how far that was. */
  turnBy(dx: number, dy: number): Turn {
    const k = degreesPerPixel(this.view, this.stage), turn = { lon: -dx * k.lon, lat: dy * k.lat };
    this.view = clampView({ ...this.view, lon: this.view.lon + turn.lon, lat: this.view.lat + turn.lat });
    this.redraw();
    return turn;
  }
  /** Zooms toward a point of the stage (px): the ground under it stays about where it was. */
  zoomBy(amount: number, x: number, y: number) {
    const s = this.stage, view = clampView({ ...this.view, zoom: this.view.zoom + amount }), share = Math.max(0, view.zoom - this.view.zoom) * 2.6;
    const dx = x - (s.width + s.left - s.right) / 2, dy = y - (s.height + s.top - s.bottom) / 2, k = degreesPerPixel(this.view, s);
    this.view = clampView({ lon: view.lon + dx * k.lon * share, lat: view.lat - dy * k.lat * share, zoom: view.zoom });
    this.redraw();
  }
  /** One frame further. `arrived` is true in the frame a move ends. */
  step(now: number, delta: number, orbit: boolean): { pose: PlanetPose; more: boolean; arrived: boolean } {
    let more = false, arrived = false;
    if (this.move) {
      const { from, to, start, time } = this.move, t = Math.min(1, (now - start) / time);
      if (t >= 1) { this.view = to; this.move = null; arrived = true; } else { this.view = clampView(between(from, to, t)); more = true; }
    } else if (this.drift) {
      const s = Math.min(delta, .05), keep = Math.exp(-s * 4.2), { lon, lat } = this.drift;
      this.view = clampView({ ...this.view, lon: this.view.lon + lon * s, lat: this.view.lat + lat * s });
      this.drift = Math.hypot(lon, lat) > .8 ? { lon: lon * keep, lat: lat * keep } : null;
      more = this.drift !== null;
    } else if (orbit) { this.view = clampView({ ...this.view, lon: this.view.lon + SPIN * Math.min(delta, .1) }); more = true; }
    return { pose: poseAt(this.view, this.stage), more, arrived };
  }

  private onStage(p: V3, camera: PerspectiveCamera, width: number, height: number) { this.point.set(...p).project(camera); return [(this.point.x + 1) * width / 2, (1 - this.point.y) * height / 2] as const; }
  /** Which names are on this side of the planet, and a place for each where it covers neither another nor a landmark. */
  placeNames(camera: PerspectiveCamera, marks: readonly Mark[], selectedId: string | null) {
    const root = this.layer;
    if (!root) return;
    const eye: V3 = camera.position.toArray(), horizon = Math.acos(RADIUS / Math.hypot(...eye));
    const { width, height } = this.stage, onStage = (p: V3) => this.onStage(p, camera, width, height);
    const free = width - this.stage.left - this.stage.right;
    // Semantic zoom, as on the chart: the island chosen, or the one zoomed in on, names its subjects.
    let close: string | null = null;
    const looking = direction(this.view), looked = this.view.zoom > .5 ? this.map.places.reduce((a, b) => angle(b.tangent.up, looking) < angle(a.tangent.up, looking) ? b : a) : null, near = selectedId ? this.map.places.find(p => p.id === selectedId)! : looked;
    if (near && marks.some(m => m.islandId === near.id)) {
      const e = unit(cross([0, 1, 0], near.tangent.up)), a = onStage(scale(unit(add(near.tangent.up, scale(e, near.reach / RADIUS))), RADIUS)), b = onStage(scale(unit(add(near.tangent.up, scale(e, -near.reach / RADIUS))), RADIUS));
      if (angle(near.tangent.up, unit(eye)) < 1.2 && namesSubjects(Math.hypot(a[0] - b[0], a[1] - b[1]), free, { chosen: near.id === selectedId, shown: this.close === near.id })) close = near.id;
    }
    this.close = close;
    root.dataset.close = close ?? '';
    const names: { id: string; element: HTMLElement; x: number; y: number; side: 'above' | 'below'; rank: number }[] = [];
    for (const element of root.querySelectorAll<HTMLElement>('[data-at]')) {
      const { mapPlace: place, mapSubject: subject } = (element.firstElementChild as HTMLElement).dataset, mark = subject ? marks.find(m => m.id === subject) : undefined;
      const at = subject ? mark?.top : place ? this.shores.get(place) : undefined;
      let shown = Boolean(at);
      if (at && subject) shown = mark!.islandId === close && !hidden(eye, at);
      // From afar a place on the edge is all but unseen, so its name waits until its island has turned this way.
      if (at && place) { const up = this.map.places.find(p => p.id === place)!.tangent.up; shown = !selectedId && angle(up, unit(eye)) < Math.min(1.12, horizon - .06) && !hidden(eye, scale(unit(at), RADIUS + .4)); }
      const [x, y] = at ? onStage(at) : [0, 0];
      if (shown && (x < this.stage.left - 20 || x > width - this.stage.right + 20 || y < 0 || y > height)) shown = false;
      if (!shown) {
        // Focus never stays on a name that has gone behind the planet.
        if (element.contains(document.activeElement)) root.parentElement?.focus({ preventScroll: true });
        if (element.dataset.shown !== 'false') element.dataset.shown = 'false';
        continue;
      }
      if (element.dataset.shown !== 'true') element.dataset.shown = 'true';
      names.push({ id: subject ?? place!, element, x, y, side: subject ? 'above' : 'below', rank: Number(element.dataset.rank) });
    }
    const sights = close || selectedId ? marks.filter(m => m.islandId === close).map((m): Box => { const [x, foot] = onStage(m.foot), [, top] = onStage(m.top), c = m.corners.map(onStage).map(p => p[0]), half = (Math.max(...c) - Math.min(...c)) / 2 * .8; return [x - half, top, x + half, foot]; }) : [];
    const boxes = names.map(n => { const b = n.element.firstElementChild as HTMLElement, w = b.offsetWidth, h = b.offsetHeight; return { id: n.id, side: n.side, rank: n.rank, width: w, height: h, left: n.x - w / 2, top: n.side === 'above' ? n.y - h - STEM : n.y + h * .1 }; });
    const steps = placeNames(boxes, { left: this.stage.left + 6, right: width - this.stage.right - 6, top: 6, bottom: height - Math.max(6, this.stage.bottom) }, this.last, [], sights);
    for (const n of names) {
      const step = steps.get(n.id)!;
      n.element.style.transform = `translate(${n.x.toFixed(1)}px, ${n.y.toFixed(1)}px) translate(-50%, -50%)`;
      n.element.style.setProperty('--name-dx', `${step.dx}px`);
      n.element.style.setProperty('--name-dy', `${step.dy}px`);
    }
    this.last = steps;
  }

  /** What is under a point of the stage (px), worked out from the round sea itself, so no triangle is ever searched: a landmark (its subject, close up) or an island. */
  find(x: number, y: number, camera: PerspectiveCamera, marks: readonly Mark[]): { islandId: string; subject?: string } | null {
    const eye: V3 = camera.position.toArray(), { width, height } = this.stage, away = (m: Mark) => Math.hypot(m.foot[0] - eye[0], m.foot[1] - eye[1], m.foot[2] - eye[2]);
    const hit = marks.filter(m => {
      if (hidden(eye, m.top)) return false;
      const c = m.corners.map(p => this.onStage(p, camera, width, height)), xs = c.map(p => p[0]), ys = c.map(p => p[1]);
      return x > Math.min(...xs) && x < Math.max(...xs) && y > Math.min(...ys) && y < Math.max(...ys);
    }).sort((a, b) => away(a) - away(b))[0];
    if (hit) return { islandId: hit.islandId, subject: this.close === hit.islandId ? hit.id : undefined };
    this.point.set(x / width * 2 - 1, 1 - y / height * 2, .5).unproject(camera);
    // Where the look meets the ground, a little above the sea.
    const way = unit([this.point.x - eye[0], this.point.y - eye[1], this.point.z - eye[2]]), b = dot(eye, way), d = b * b - dot(eye, eye) + (RADIUS + .85) ** 2;
    const islandId = d < 0 ? null : islandAt(this.map.tiles, unit(add(eye, scale(way, -b - Math.sqrt(d)))));
    return islandId ? { islandId } : null;
  }
  light(islandId: string | null) { for (const n of this.layer?.querySelectorAll<HTMLElement>('[data-map-place]') ?? []) n.dataset.hovered = String(n.dataset.mapPlace === islandId); }
}
