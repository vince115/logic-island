'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useReducedMotion } from 'motion/react';
import {
  BoxGeometry, BufferGeometry, ConeGeometry, CylinderGeometry, ExtrudeGeometry, Float32BufferAttribute, Matrix4, Quaternion, Shape, SphereGeometry, Vector3, type Group, type Mesh,
} from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { SEA_FLOOR } from '@/lib/islands/hex-terrain';
import { BOAT, PIER, boatAt, bridgeRun, deckHeight, drawnPiers, lanePath, pathLength, type BridgeRun, type PierRun } from '@/lib/islands/home-routes';
import { WATER_LEVEL, type HexWorld } from '@/lib/islands/hex-world';
import { glowStrength } from '../../p9/landmarks/style';
import { useGlowLevel } from './hex-environment';
import { painted } from './hex-plaza';

/*
 * The home map's ways between islands (src/lib/islands/home-map.ts): arched bridges that stand in the water, piers, and
 * boats that sail their lines. Bridges and piers are one merged mesh, the dashes another; the boats alone move.
 */
const noRaycast = () => undefined;
const COLOR = {
  stone: '#d8d2c4', stoneDark: '#b5ad9d', parapet: '#ebe6da', plank: '#b98a5c', plankDark: '#a5784d', beam: '#85603f', post: '#76553a', rope: '#e9dcc0', iron: '#5d6b75', lamp: '#ffe2a3',
} as const;
const unitY = new Vector3(0, 1, 0);

/** Local x runs along `direction` on the ground, y up, z across, from the point `at`. */
function frameOf([x, z]: [number, number], [dx, dz]: [number, number]) {
  return new Matrix4().makeBasis(new Vector3(dx, 0, dz), unitY, new Vector3(-dz, 0, dx)).setPosition(x, 0, z);
}
/** A box between two points of a frame's x–y plane, `z` across: planks, beams and rails that follow a slope. */
function bar(from: [number, number], to: [number, number], z: number, height: number, width: number) {
  const dx = to[0] - from[0], dy = to[1] - from[1], g = new BoxGeometry(Math.hypot(dx, dy), height, width);
  return g.applyMatrix4(new Matrix4().compose(new Vector3((from[0] + to[0]) / 2, (from[1] + to[1]) / 2, z), new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), Math.atan2(dy, dx)), new Vector3(1, 1, 1)));
}
const post = (x: number, top: number, bottom: number, z: number, r = .05) => new CylinderGeometry(r, r * 1.15, top - bottom, 7).translate(x, (top + bottom) / 2, z);

type Add = (g: BufferGeometry, color: string) => void;

function bridge(run: BridgeRun, add: Add, lamp: Add) {
  const L = run.length, y = (x: number) => deckHeight(run, Math.max(0, Math.min(1, x / L))), half = .41;
  // Abutments: a stone block in each shore, wider than the deck, so the bridge grows out of the land.
  for (const [x, top] of [[0, run.ends[0]], [L, run.ends[1]]]) {
    add(new BoxGeometry(.62, top - SEA_FLOOR, 1.24).translate(x, (top + SEA_FLOOR) / 2 + .012, 0), COLOR.stoneDark);
    for (const z of [-.56, .56]) {
      add(new BoxGeometry(.3, .4, .22).translate(x, top + .2, z), COLOR.stone);
      add(new BoxGeometry(.36, .06, .28).translate(x, top + .42, z), COLOR.parapet);
      lamp(new SphereGeometry(.075, 8, 6).translate(x, top + .52, z), COLOR.lamp);
    }
  }
  const N = 26, xs = Array.from({ length: N + 1 }, (_, i) => i * L / N);
  if (run.kind === 'stone') {
    // The side view of the bridge, with three arches cut out of it, pushed out to the width of the deck.
    const outline = new Shape(), spans = 3, foot = .2;
    outline.moveTo(0, y(0) + .03);
    for (const x of xs.slice(1)) outline.lineTo(x, y(x) + .03);
    outline.lineTo(L, SEA_FLOOR);
    for (let i = spans - 1; i >= 0; i--) {
      const a = (i + 1) * L / spans - foot, b = i * L / spans + foot, spring = WATER_LEVEL + .02, crown = y((a + b) / 2) - .24;
      outline.lineTo(a, SEA_FLOOR); outline.lineTo(a, spring);
      for (let k = 1; k <= 12; k++) { const t = Math.PI * k / 12; outline.lineTo((a + b) / 2 + (a - b) / 2 * Math.cos(t), spring + (crown - spring) * Math.sin(t)); }
      outline.lineTo(b, SEA_FLOOR);
    }
    outline.lineTo(0, SEA_FLOOR);
    add(new ExtrudeGeometry(outline, { depth: half * 2, bevelEnabled: false, steps: 1 }).translate(0, 0, -half), COLOR.stone);
    // Pointed cutwaters on the two piers in the water.
    for (const i of [1, 2]) add(new CylinderGeometry(.24, .3, .75, 4).rotateY(Math.PI / 4).scale(1, 1, 2.1).translate(i * L / spans, WATER_LEVEL - .1, 0), COLOR.stoneDark);
    for (let i = 0; i < N; i++) {
      add(bar([xs[i], y(xs[i]) + .036], [xs[i + 1], y(xs[i + 1]) + .036], 0, .02, half * 1.55), '#e5dcc6');
      for (const z of [-half + .05, half - .05]) add(bar([xs[i], y(xs[i]) + .14], [xs[i + 1] + .01, y(xs[i + 1]) + .14], z, .22, .1), COLOR.parapet);
    }
  } else {
    const planks = Math.round(L / .17);
    for (let i = 0; i < planks; i++) { const a = i * L / planks, b = (i + 1) * L / planks - .022; add(bar([a, y(a) + .015], [b, y(b) + .015], 0, .05, half * 2), i % 3 ? COLOR.plank : COLOR.plankDark); }
    for (let i = 0; i < N; i++) for (const z of [-half + .08, half - .08]) {
      add(bar([xs[i], y(xs[i]) - .07], [xs[i + 1] + .01, y(xs[i + 1]) - .07], z, .13, .08), COLOR.beam);
      const out = Math.sign(z) * (half - .02);
      add(bar([xs[i], y(xs[i]) + .3], [xs[i + 1] + .01, y(xs[i + 1]) + .3], out, .045, .05), COLOR.beam);
      add(bar([xs[i], y(xs[i]) + .17], [xs[i + 1] + .01, y(xs[i + 1]) + .17], out, .025, .03), COLOR.rope);
    }
    // Pile bents down into the sea, braced under the deck, and the rail posts between them.
    const bents = 5;
    for (let i = 1; i < bents; i++) { const x = i * L / bents;
      for (const z of [-half + .04, half - .04]) add(post(x, y(x) + .36, SEA_FLOOR, z, .062), COLOR.post);
      add(new BoxGeometry(.09, .09, half * 2.2).translate(x, y(x) - .17, 0), COLOR.beam);
    }
    for (let i = 0; i < bents * 3; i++) if ((i + 1) % 3) { const x = (i + 1) * L / (bents * 3); for (const z of [-half + .02, half - .02]) add(post(x, y(x) + .31, y(x) - .05, z, .03), COLOR.post); }
  }
}

function pier(run: PierRun, add: Add, lamp: Add) {
  const w = PIER.width, deck = PIER.deck, end = run.reach, start = run.steps;
  // A landing in the shore, steps down where the shore is high, then a deck on piles with a wider head.
  add(new BoxGeometry(.34, run.ground - SEA_FLOOR, w + .34).translate(-.03, (run.ground + SEA_FLOOR) / 2 + .012, 0), COLOR.stoneDark);
  const steps = Math.max(0, Math.round((run.ground - deck) / .11));
  for (let i = 0; i < steps; i++) { const top = run.ground - (i + 1) * (run.ground - deck) / (steps + 1), x = .1 + (i + .5) * (start - .1) / steps; add(new BoxGeometry((start - .1) / steps + .03, top - SEA_FLOOR, w + .06).translate(x, (top + SEA_FLOOR) / 2, 0), i % 2 ? COLOR.stone : COLOR.parapet); }
  const from = Math.max(.1, start), planks = Math.round((end - from) / .15);
  for (let i = 0; i < planks; i++) { const x = from + (i + .5) * (end - from) / planks, head = x > end - .5; add(new BoxGeometry((end - from) / planks - .02, .055, head ? w + .16 : w).translate(x, deck, 0), i % 3 ? COLOR.plank : COLOR.plankDark); }
  for (const z of [-w / 2 + .05, w / 2 - .05]) add(new BoxGeometry(end - from, .08, .06).translate((from + end) / 2, deck - .06, z), COLOR.beam);
  for (const x of [from + .3, (from + end) / 2 + .15, end - .1]) for (const z of [-w / 2 - .02, w / 2 + .02]) add(post(x, deck + (x > end - .2 ? .2 : .04), SEA_FLOOR, z, .05), COLOR.post);
  // A lamp at the head, so a pier can be found at dusk.
  add(new CylinderGeometry(.02, .028, .62, 6).translate(end - .16, deck + .32, 0), COLOR.iron);
  lamp(new SphereGeometry(.07, 8, 6).translate(end - .16, deck + .66, 0), COLOR.lamp);
}

function dashes(paths: [number, number][][]) {
  const p: number[] = [], step = .82, long = .36, half = .035, y = WATER_LEVEL + .03;
  for (const path of paths) {
    const length = pathLength(path), at = (d: number) => { const f = Math.min(.99999, d / length) * (path.length - 1), i = Math.floor(f), t = f - i; return [path[i][0] + (path[i + 1][0] - path[i][0]) * t, path[i][1] + (path[i + 1][1] - path[i][1]) * t]; };
    for (let d = 1.4; d < length - 1.6; d += step) {
      const a = at(d), b = at(d + long), run = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / run * half, nz = (b[0] - a[0]) / run * half;
      p.push(a[0] - nx, y, a[1] - nz, a[0] + nx, y, a[1] + nz, b[0] + nx, y, b[1] + nz, a[0] - nx, y, a[1] - nz, b[0] + nx, y, b[1] + nz, b[0] - nx, y, b[1] - nz);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(p, 3));
  g.setAttribute('normal', new Float32BufferAttribute(p.map((_, i) => i % 3 === 1 ? 1 : 0), 3));
  return g;
}

/** A small boat, bow toward +x, standing on the water at y 0: a sailing boat for the near islands, a ferry for the archipelagos. */
export function boat(kind: 'sail' | 'ferry', accent: string) {
  const parts: BufferGeometry[] = [], add = (g: BufferGeometry, color: string) => parts.push(painted(g, color));
  const hull = (length: number, width: number, grow: number) => { const s = new Shape(), l = length / 2, w = width / 2 * grow;
    s.moveTo(-l * grow, -w * .72); s.lineTo(l * .25, -w); s.quadraticCurveTo(l * .8, -w * .75, l * grow, 0); s.quadraticCurveTo(l * .8, w * .75, l * .25, w); s.lineTo(-l * grow, w * .72); s.closePath(); return s; };
  const slab = (s: Shape, bottom: number, height: number) => new ExtrudeGeometry(s, { depth: height, bevelEnabled: false, curveSegments: 5 }).rotateX(-Math.PI / 2).translate(0, bottom, 0);
  const [l, w] = kind === 'ferry' ? [1.22, .5] : [1.02, .42];
  add(slab(hull(l, w, .9), -.1, .16), kind === 'ferry' ? accent : COLOR.beam);
  add(slab(hull(l, w, 1), .06, .1), kind === 'ferry' ? '#ffffff' : COLOR.plank);
  add(slab(hull(l, w, .84), .15, .03), COLOR.rope);
  if (kind === 'ferry') {
    add(new BoxGeometry(.56, .2, .32).translate(-.1, .28, 0), '#ffffff');
    add(new BoxGeometry(.58, .075, .335).translate(-.1, .3, 0), '#4f7186');
    add(new BoxGeometry(.62, .035, .38).translate(-.1, .395, 0), accent);
    add(new BoxGeometry(.2, .14, .24).translate(.06, .48, 0), '#ffffff');
    add(new CylinderGeometry(.055, .065, .24, 8).translate(-.26, .52, 0), accent);
  } else {
    add(new CylinderGeometry(.018, .024, 1.05, 6).translate(.06, .66, 0), COLOR.post);
    const sail = (points: [number, number][]) => { const s = new Shape(); s.moveTo(...points[0]); points.slice(1).forEach(p => s.lineTo(...p)); s.closePath(); return new ExtrudeGeometry(s, { depth: .022, bevelEnabled: false }).translate(0, 0, -.011); };
    add(sail([[.02, .3], [.02, 1.14], [-.44, .33]]), '#fdfaf2');
    add(sail([[.02, .3], [.02, .52], [-.32, .52], [-.44, .33]]).translate(0, 0, .002).scale(1, 1, 1.5), accent);
    add(sail([[.1, .32], [.1, .98], [.42, .34]]), accent);
    add(new ConeGeometry(.04, .13, 4).rotateZ(Math.PI / 2).translate(0, 1.2, 0), accent);
  }
  const merged = mergeGeometries(parts)!;
  parts.forEach(p => p.dispose());
  merged.computeVertexNormals();
  return merged;
}
/** Two thin lines opening behind the stern. */
export function wake() {
  const p = [-1, 1].flatMap(s => [-.45, 0, s * .1, -1.35, 0, s * .34, -1.3, 0, s * .25]), g = new BufferGeometry();
  // The same turn for both, so each faces up.
  const fixed = [...p.slice(0, 3), ...p.slice(3, 9), ...p.slice(9, 12), ...p.slice(15, 18), ...p.slice(12, 15)];
  g.setAttribute('position', new Float32BufferAttribute(fixed, 3));
  g.setAttribute('normal', new Float32BufferAttribute(fixed.map((_, i) => i % 3 === 1 ? 1 : 0), 3));
  return g;
}

/** Milliseconds between frames while boats sail: calm water, and a third of the frames of a full-rate scene. */
const FRAME_MS = 42;

function Boats({ world, accents }: { world: HexWorld; accents: Record<string, string> }) {
  const still = Boolean(useReducedMotion()), { gl, invalidate } = useThree();
  const fleet = useMemo(() => (world.lanes ?? []).map((lane, i) => {
    const path = lanePath(world, lane), length = pathLength(path);
    return { id: lane.id, path, length, start: (i * .37 % 1) * 2 * (length / BOAT.speed + BOAT.rest), hull: boat(lane.to.islandId.startsWith('region-') ? 'ferry' : 'sail', accents[lane.to.islandId] ?? '#4285f4') };
  }), [world, accents]);
  const foam = useMemo(() => wake(), []);
  useEffect(() => () => { fleet.forEach(b => b.hull.dispose()); }, [fleet]);
  useEffect(() => () => foam.dispose(), [foam]);
  const groups = useRef<(Group | null)[]>([]), wakes = useRef<(Mesh | null)[]>([]), clock = useRef(0);
  // The scene draws on demand. While the map is on screen and motion is welcome, the boats ask for a frame at a calm
  // rate; a hidden page, a map scrolled away and reduced motion ask for none, and the boats wait where they are.
  useEffect(() => {
    invalidate();
    if (still) return;
    let timer: ReturnType<typeof setInterval> | undefined, seen = true;
    const update = () => {
      const run = seen && document.visibilityState === 'visible';
      if (run && !timer) timer = setInterval(() => invalidate(), FRAME_MS);
      if (!run && timer) { clearInterval(timer); timer = undefined; }
    };
    const watch = new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; update(); });
    watch.observe(gl.domElement);
    document.addEventListener('visibilitychange', update);
    update();
    return () => { clearInterval(timer); watch.disconnect(); document.removeEventListener('visibilitychange', update); };
  }, [still, gl, invalidate]);
  useFrame((_, delta) => {
    // A frame after a pause moves the boats by one step, not by the whole pause.
    if (!still) clock.current += Math.min(delta, .1);
    fleet.forEach((b, i) => {
      const group = groups.current[i], trail = wakes.current[i];
      if (!group || !trail) return;
      const { along, heading, pace } = boatAt(clock.current + b.start, b.length), f = Math.min(.99999, along) * (b.path.length - 1), k = Math.floor(f), [p, q] = [b.path[k], b.path[k + 1]];
      const bob = still ? 0 : Math.sin(clock.current * 1.7 + i * 2);
      group.position.set(p[0] + (q[0] - p[0]) * (f - k), WATER_LEVEL + .05 + bob * .018, p[1] + (q[1] - p[1]) * (f - k));
      group.rotation.set(bob * .035, -Math.atan2(q[1] - p[1], q[0] - p[0]) + heading, 0, 'YXZ');
      trail.scale.setScalar(Math.max(.001, .35 + pace * .65)); trail.visible = pace > .12;
    });
  });
  // No shadows: the shadow map is drawn once for a still scene (hex-environment.tsx StaticShadows).
  return <group name="home-boats">{fleet.map((b, i) => <group key={b.id} ref={g => { groups.current[i] = g; }}>
    <mesh geometry={b.hull} raycast={noRaycast}><meshStandardMaterial vertexColors flatShading roughness={.75}/></mesh>
    <mesh ref={m => { wakes.current[i] = m; }} geometry={foam} raycast={noRaycast}><meshBasicMaterial color="#f4fbfd" transparent opacity={.75} depthWrite={false}/></mesh>
  </group>)}</group>;
}

/** The bridges and piers and their lamps, in map coordinates. */
export function HomeWays({ world }: { world: HexWorld }) {
  const { solid, lamps } = useMemo(() => {
    const solid: BufferGeometry[] = [], lamps: BufferGeometry[] = [];
    const into = (list: BufferGeometry[], frame: Matrix4): Add => (g, color) => { list.push(painted(g, color, frame)); };
    for (const b of world.bridges) { const run = bridgeRun(world, b), frame = frameOf(run.from, run.direction); bridge(run, into(solid, frame), into(lamps, frame)); }
    for (const p of drawnPiers(world)) { const frame = frameOf(p.shore, p.out); pier(p, into(solid, frame), into(lamps, frame)); }
    const merge = (list: BufferGeometry[]) => { const m = mergeGeometries(list)!; list.forEach(g => g.dispose()); m.computeVertexNormals(); return m; };
    return { solid: merge(solid), lamps: merge(lamps) };
  }, [world]);
  useEffect(() => () => { solid.dispose(); lamps.dispose(); }, [solid, lamps]);
  const glow = glowStrength(useGlowLevel());
  return <>
    <mesh geometry={solid} castShadow receiveShadow raycast={noRaycast}><meshStandardMaterial vertexColors flatShading roughness={.88}/></mesh>
    <mesh geometry={lamps} raycast={noRaycast}><meshStandardMaterial vertexColors flatShading roughness={.6} emissive="#ffc978" emissiveIntensity={.2 + glow}/></mesh>
  </>;
}

/** Bridges, piers, lamps, boat lines and boats, in map coordinates (the scene's `extras`). */
export function HomeRoutes({ world, accents }: { world: HexWorld; accents: Record<string, string> }) {
  const line = useMemo(() => dashes((world.lanes ?? []).map(l => lanePath(world, l))), [world]);
  useEffect(() => () => line.dispose(), [line]);
  return <group>
    <HomeWays world={world}/>
    <mesh geometry={line} raycast={noRaycast}><meshBasicMaterial color="#ffffff" transparent opacity={.62} depthWrite={false}/></mesh>
    <Boats world={world} accents={accents}/>
  </group>;
}
