'use client';

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { AdditiveBlending, BackSide, Color, NeutralToneMapping, PCFShadowMap, Vector3, type Box3, type DirectionalLight, type Group, type HemisphereLight, type Mesh, type MeshStandardMaterial, type PerspectiveCamera } from 'three';
import { ENVIRONMENTS } from '@/lib/islands/environments';
import { boatAt, BOAT } from '@/lib/islands/home-routes';
import { TURN, planetMap, type PlanetMap } from '@/lib/planet/planet-map';
import { FOV, clampView, ground, sunOver, zoomFor, type PlanetView } from '@/lib/planet/planet-view';
import { RADIUS, add, angle, cross, hidden, scale, slerp, unit, type V3 } from '@/lib/planet/sphere';
import { mapTagProps } from '@/lib/world/tones';
import { glowStrength } from '../p9/landmarks/style';
import type { AlternativeSceneProps } from '../islands/hex-world/hex-world-explorer';
import type { SubjectPlace } from '../islands/hex-world/home-subjects';
import { boat, wake } from '../islands/hex-world/home-routes';
import { PlanetDriver, marksOf, type Mark } from './planet-driver';
import { clouds, facing, laneDashes, reefs, seaField, seaTexture } from './planet-sea';
import { PlanetSource } from './planet-source';
import { vividPaint, type BakedIsland } from './planet-bake';
import { HOME_SEA } from '@/lib/world/vivid';
import styles from '../islands/islands.module.css';
import status from '../islands/island-status.module.css';
import planetStyles from './planet.module.css';

/*
 * Planet View P0 (docs/planning/PLANET_VIEW_P0.md): the home map's places on a round sea one can turn. A scene of its own,
 * in a canvas of its own, that takes the chart's place in the explorer: only one of the two is ever mounted. It draws on
 * demand; the names are plain buttons over the canvas, placed in the frames it draws.
 */
export interface PlanetSceneProps extends AlternativeSceneProps { subjectId: string | null; places: readonly SubjectPlace[]; accents: Record<string, string>; onSubject: (islandId: string, subjectId: string) => void }

const noRaycast = () => undefined;
/** Milliseconds between frames while only boats move (as on the chart). */
const FRAME_MS = 42;
/** The whole planet is seen from a little south of what it faces, so buildings show their fronts and not only their roofs. */
const FROM_SOUTH = -14;
/** The light against the chart's: by day a little more, for the bright colours; at dusk less, since here the light stands over what the camera looks at. */
const lightAt = (time: string) => time === 'dusk' ? .85 : 1.05;
/** How high a landmark may stand over the sea (map units), so an island behind the edge is drawn as long as a roof of it shows. */
const TALLEST = 4.5;

function Boats({ map, accents, still }: { map: PlanetMap; accents: Record<string, string>; still: boolean }) {
  const { gl, invalidate } = useThree(), clock = useRef(0), groups = useRef<(Group | null)[]>([]), wakes = useRef<(Mesh | null)[]>([]);
  const fleet = useMemo(() => map.lanes.map((lane, i) => ({ ...lane, start: (i * .37 % 1) * 2 * (lane.length / BOAT.speed + BOAT.rest), hull: vividPaint(boat(lane.to.startsWith('region-') ? 'ferry' : 'sail', accents[lane.to] ?? '#4285f4')) })), [map, accents]);
  const foam = useMemo(() => wake(), []);
  useEffect(() => () => fleet.forEach(b => b.hull.dispose()), [fleet]);
  useEffect(() => () => foam.dispose(), [foam]);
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
  const x = useMemo(() => new Vector3(), []), y = useMemo(() => new Vector3(), []), z = useMemo(() => new Vector3(), []);
  useFrame(({ camera }, delta) => {
    if (!still) clock.current += Math.min(delta, .1);
    const eye: V3 = [camera.position.x, camera.position.y, camera.position.z];
    fleet.forEach((b, i) => {
      const group = groups.current[i], trail = wakes.current[i];
      if (!group || !trail) return;
      const { along, heading, pace } = boatAt(clock.current + b.start, b.length), f = Math.min(.99999, along) * (b.path.length - 1), k = Math.floor(f);
      const up = slerp(b.path[k], b.path[k + 1], f - k), ahead = unit(cross(cross(b.path[k], b.path[k + 1]), up)), bob = still ? 0 : Math.sin(clock.current * 1.7 + i * 2);
      const at = scale(up, RADIUS + .05 + bob * .018);
      group.visible = !hidden(eye, scale(up, RADIUS + .9));
      group.position.set(...at);
      // The deck lies on the round water (up is out from the middle); the bow follows the great circle.
      group.matrix.makeBasis(x.set(...ahead), y.set(...up), z.set(...cross(ahead, up)));
      group.quaternion.setFromRotationMatrix(group.matrix);
      group.rotateY(heading);
      group.rotateX(bob * .035);
      trail.scale.setScalar(Math.max(.001, .35 + pace * .65)); trail.visible = pace > .12;
    });
  });
  return <group name="planet-boats">{fleet.map((b, i) => <group key={b.id} ref={g => { groups.current[i] = g; }}>
    <mesh geometry={b.hull} raycast={noRaycast}><meshStandardMaterial vertexColors flatShading roughness={.75}/></mesh>
    <mesh ref={m => { wakes.current[i] = m; }} geometry={foam} raycast={noRaycast}><meshBasicMaterial color="#f4fbfd" transparent opacity={.75} depthWrite={false}/></mesh>
  </group>)}</group>;
}

/** Air: a soft light rim just outside the planet's edge, and a haze over the sea just inside it (`HAZE`). */
const AIR = {
  vertexShader: 'varying vec3 n; varying vec3 v; void main(){ vec4 p = modelViewMatrix * vec4(position,1.); n = normalize(normalMatrix * normal); v = normalize(-p.xyz); gl_Position = projectionMatrix * p; }',
  fragmentShader: 'uniform vec3 tint; uniform float strength; varying vec3 n; varying vec3 v; void main(){ float k = clamp(-dot(n, v), 0., 1.); gl_FragColor = vec4(tint, pow(k, 2.6) * 3.2 * strength); }',
};

const HAZE = { vertexShader: AIR.vertexShader, fragmentShader: 'uniform vec3 tint; uniform float strength; varying vec3 n; varying vec3 v; void main(){ gl_FragColor = vec4(tint, pow(1. - clamp(dot(n, v), 0., 1.), 2.4) * .75 * strength); }' };
/** The colour of the air at each time of day, and how much of it there is. */
const SKY: Record<string, [string, number]> = { morning: ['#fff6e6', .9], noon: ['#e2f5ff', 1], sunset: ['#ffd9c2', .9], dusk: ['#7f9ce0', .5] };
/** The haze is part of how the sea looks, so it is Science Island's too. */
const OVER_SEA: typeof SKY = { ...SKY, morning: ['#fff3dc', .85], sunset: ['#ffd0c0', .8] };
const airOf = ([tint, strength]: [string, number]) => ({ tint: { value: new Color(tint) }, strength: { value: strength } });

function World({ map, baked, marks, driver, props, still }: { map: PlanetMap; baked: BakedIsland[]; marks: Mark[]; driver: PlanetDriver; props: PlanetSceneProps; still: boolean }) {
  const invalidate = useThree(s => s.invalidate);
  const env = ENVIRONMENTS[props.environmentId], glow = glowStrength(env.glow), light = lightAt(env.id);
  const made = useMemo(() => ({ water: seaField(map), reefs: reefs(map), clouds: clouds(map), lines: laneDashes(map) }), [map]);
  useEffect(() => () => { [made.reefs, made.clouds, made.lines].forEach(m => m.dispose()); }, [made]);
  const colours = HOME_SEA.planet[env.id], sea = useMemo(() => seaTexture(made.water, colours), [made, colours]);
  useEffect(() => () => sea.dispose(), [sea]);
  const air = useMemo(() => airOf(SKY[env.id] ?? SKY.noon), [env.id]), haze = useMemo(() => airOf(OVER_SEA[env.id] ?? OVER_SEA.noon), [env.id]);
  const islands = useRef(new Map<string, Group>()), sun = useRef<DirectionalLight>(null), sky = useRef<HemisphereLight>(null), cloud = useRef<Mesh>(null);
  const drawn = useRef('');
  const { selectedId, subjectId, orbit, onSelect, onViewChange } = props;
  const chosen = marks.find(m => m.id === subjectId && m.islandId === selectedId);
  useEffect(() => { driver.setRedraw(invalidate); });
  useEffect(() => { drawn.current = ''; }, [env, baked]);

  // Before the frame: where the camera is, what of the planet it sees, and the light over it.
  useFrame(({ size, camera: seen, gl }, delta) => {
    const camera = seen as PerspectiveCamera, now = performance.now(), { pose, more, arrived } = driver.step(now, delta, orbit), { stage, view } = driver;
    if (more) invalidate();
    if (arrived) onViewChange(driver.changed);
    const dx = (stage.right - stage.left) / 2, dy = (stage.bottom - stage.top) / 2;
    const key = [...pose.eye, ...pose.up, size.width, size.height, dx, dy].map(v => v.toFixed(4)).join();
    if (key === drawn.current) return;
    drawn.current = key;
    camera.position.set(...pose.eye);
    camera.up.set(...pose.up);
    camera.lookAt(...pose.target as [number, number, number]);
    camera.near = Math.max(.5, pose.reach * .2); camera.far = Math.hypot(...pose.eye) + RADIUS + 10;
    // The middle of the picture sits in the middle of what no panel covers.
    camera.setViewOffset(size.width, size.height, dx, dy, size.width, size.height);
    camera.updateMatrixWorld();
    const eye = Math.hypot(...pose.eye), toward = unit(pose.eye), edge = Math.acos(RADIUS / eye) + Math.acos(RADIUS / (RADIUS + TALLEST));
    for (const p of map.places) { const g = islands.current.get(p.id); if (g) g.visible = angle(p.tangent.up, toward) < edge + p.reach / RADIUS; }
    const g = ground(view.zoom);
    if (sky.current) sky.current.position.set(...unit(pose.eye));
    if (sun.current) {
      const lamp = sun.current, from = sunOver(view, env.sun.position, TURN), at = scale(pose.target, 1), extent = (RADIUS + 5) * (1 - g) + 15 * g;
      lamp.target.position.set(...at); lamp.target.updateMatrixWorld();
      lamp.position.set(...add(at, scale(from, 58)));
      const box = lamp.shadow.camera; box.left = box.bottom = -extent; box.right = box.top = extent; box.near = 8; box.far = 96; box.updateProjectionMatrix();
      gl.shadowMap.needsUpdate = true;
    }
    if (cloud.current) { const m = cloud.current.material as MeshStandardMaterial; m.opacity = .94 * Math.max(0, 1 - view.zoom / .42); cloud.current.visible = m.opacity > .02; }
  }, -2);

  // Then the names over it.
  useFrame(({ camera }) => { driver.placeNames(camera as PerspectiveCamera, marks, selectedId); }, -1);

  return <>
    <ambientLight color={env.ambient.color} intensity={env.ambient.intensity * light}/>
    <hemisphereLight ref={sky} args={[env.hemisphere.sky, env.hemisphere.ground, env.hemisphere.intensity * light]}/>
    <directionalLight ref={sun} color={env.sun.color} intensity={env.sun.intensity * light} castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-.0006} shadow-normalBias={.05}/>
    <mesh receiveShadow raycast={noRaycast} name="planet-sea"><sphereGeometry args={[RADIUS, 96, 48]}/><meshStandardMaterial map={sea} roughness={1}/></mesh>
    <mesh scale={1.09} raycast={noRaycast}><sphereGeometry args={[RADIUS, 48, 32]}/><shaderMaterial key={env.id} {...AIR} uniforms={air} side={BackSide} transparent depthWrite={false} blending={AdditiveBlending}/></mesh>
    <mesh scale={1.0015} raycast={noRaycast}><sphereGeometry args={[RADIUS, 96, 48]}/><shaderMaterial key={env.id} {...HAZE} uniforms={haze} transparent depthWrite={false}/></mesh>
    {baked.map(b => <group key={b.id} name={`planet-island:${b.id}`} ref={g => { if (g) islands.current.set(b.id, g); else islands.current.delete(b.id); }}>
      <mesh geometry={b.solid} castShadow receiveShadow raycast={noRaycast}><meshStandardMaterial vertexColors flatShading roughness={.88}/></mesh>
      {b.glow && <mesh geometry={b.glow} raycast={noRaycast}><meshStandardMaterial vertexColors flatShading roughness={.8} emissive="#ffd49a" emissiveIntensity={glow}/></mesh>}
    </group>)}
    <mesh geometry={made.reefs} receiveShadow raycast={noRaycast}><meshStandardMaterial vertexColors flatShading roughness={.9}/></mesh>
    <mesh geometry={made.lines} raycast={noRaycast}><meshBasicMaterial color="#ffffff" transparent opacity={.62} depthWrite={false}/></mesh>
    <mesh ref={cloud} geometry={made.clouds} raycast={noRaycast}><meshStandardMaterial vertexColors flatShading roughness={1} emissive="#ffffff" emissiveIntensity={env.id === 'dusk' ? 0 : .22} transparent/></mesh>
    <Boats map={map} accents={props.accents} still={still}/>
    {chosen && <mesh position={scale(chosen.foot, 1 + .06 / RADIUS) as [number, number, number]} quaternion={facing(chosen.up)} raycast={noRaycast}>
      <ringGeometry args={[.98, 1.12, 40]}/><meshBasicMaterial color={props.accents[chosen.id] ?? '#4285f4'} transparent opacity={.9} depthWrite={false}/>
    </mesh>}
    <Pick marks={marks} driver={driver} onSelect={onSelect} onSubject={props.onSubject}/>
  </>;
}
/** Presses on the planet itself, and the pointer's hand over what they act on. */
function Pick({ marks, driver, onSelect, onSubject }: { marks: Mark[]; driver: PlanetDriver; onSelect: (id: string) => void; onSubject: (islandId: string, subjectId: string) => void }) {
  const { camera, gl } = useThree();
  useEffect(() => {
    const canvas = gl.domElement;
    const find = (e: MouseEvent) => { const box = canvas.getBoundingClientRect(); return driver.find(e.clientX - box.left, e.clientY - box.top, camera as PerspectiveCamera, marks); };
    let from: [number, number] | null = null;
    const down = (e: PointerEvent) => { from = e.isPrimary ? [e.clientX, e.clientY] : null; };
    const click = (e: MouseEvent) => {
      if (!from || Math.hypot(e.clientX - from[0], e.clientY - from[1]) >= 6) return;
      const found = find(e);
      if (found) { if (found.subject) onSubject(found.islandId, found.subject); else onSelect(found.islandId); }
    };
    const move = (e: PointerEvent) => { if (e.pointerType !== 'mouse' || e.buttons) return; const found = find(e); canvas.style.cursor = found ? 'pointer' : ''; driver.light(found?.islandId ?? null); };
    canvas.addEventListener('pointerdown', down); canvas.addEventListener('click', click); canvas.addEventListener('pointermove', move);
    return () => { canvas.removeEventListener('pointerdown', down); canvas.removeEventListener('click', click); canvas.removeEventListener('pointermove', move); };
  }, [camera, gl, marks, driver, onSelect, onSubject]);
  return null;
}

function Lifecycle({ label, onUnavailable }: { label: string; onUnavailable: () => void }) {
  const { gl } = useThree();
  useEffect(() => {
    const canvas = gl.domElement, lost = (event: Event) => { event.preventDefault(); onUnavailable(); };
    canvas.addEventListener('webglcontextlost', lost);
    canvas.setAttribute('aria-label', label); canvas.setAttribute('role', 'img');
    return () => canvas.removeEventListener('webglcontextlost', lost);
  }, [gl, label, onUnavailable]);
  return null;
}

export default function PlanetScene(props: PlanetSceneProps) {
  const { islands, selectedId, subjectId, onSelect, onReady, onUnavailable, reducedMotion: still, orbit, onOrbitStop, environmentId, insetRight, room, resetKey, onViewChange, places, accents, onSubject } = props;
  const map = planetMap(), wrapper = useRef<HTMLDivElement>(null);
  const [made, setMade] = useState<{ islands: BakedIsland[]; marks: Mark[] } | null>(null);
  const baked = useCallback((list: BakedIsland[], boxes: ReadonlyMap<string, readonly Box3[]>) => setMade({ islands: list, marks: marksOf(map, boxes, places) }), [map, places]);
  useEffect(() => () => { made?.islands.forEach(b => { b.solid.dispose(); b.glow?.dispose(); }); }, [made]);
  const [driver] = useState(() => { const p = map.places.find(x => x.id === (selectedId ?? 'foundations'))!; return new PlanetDriver(map, { lon: p.lon, lat: p.lat + FROM_SOUTH, zoom: 0 }); });

  const go = useCallback((to: PlanetView) => { driver.go(to, still); if (still) onViewChange(driver.changed); }, [driver, still, onViewChange]);
  // The free part of the stage, and the island in focus framed in it; both again when a panel opens, closes or grows.
  const { left = 0, top = 0, bottom = 0 } = room ?? {};
  const ready = made !== null, was = useRef<{ selectedId: string | null; resetKey: number }>({ selectedId: null, resetKey });
  useEffect(() => {
    const frame = () => {
      const box = wrapper.current!.getBoundingClientRect(), size = { width: box.width, height: box.height, right: insetRight };
      // The whole planet keeps clear of the site header over the map (wide screens) and of the buttons under it.
      driver.setStage(selectedId ? { ...size, left, top, bottom } : { ...size, left: 0, top: insetRight ? 76 : 8, bottom: insetRight ? 60 : 8 });
      const place = map.places.find(p => p.id === selectedId);
      if (place) go({ lon: place.lon, lat: place.lat, zoom: zoomFor(place.reach, driver.stage) });
      else driver.redraw();
    };
    if (!ready) return;
    frame();
    const before = was.current;
    was.current = { selectedId, resetKey };
    if (!selectedId && (before.selectedId || before.resetKey !== resetKey)) go({ ...driver.view, lat: Math.max(-20, Math.min(20, driver.view.lat + FROM_SOUTH)), zoom: 0 });
    let width = wrapper.current!.offsetWidth;
    const watch = new ResizeObserver(() => { const w = wrapper.current?.offsetWidth ?? width; if (w !== width) { width = w; frame(); } });
    watch.observe(wrapper.current!);
    return () => watch.disconnect();
  }, [ready, selectedId, resetKey, left, top, bottom, insetRight, map, driver, go]);
  useEffect(() => { if (ready) onReady(); }, [ready, onReady]);
  useEffect(() => { if (orbit) driver.take(); driver.redraw(); }, [orbit, driver]);

  // Turning and zooming by hand, on the canvas and on the names over it.
  useLayoutEffect(() => {
    const el = wrapper.current!, fingers = new Map<number, [number, number]>();
    let turned = false, speed = { lon: 0, lat: 0 }, at = 0;
    const take = () => { driver.take(); onOrbitStop(); };
    const zoom = (amount: number, x: number, y: number) => { const box = el.getBoundingClientRect(); driver.zoomBy(amount, x - box.left, y - box.top); onViewChange(driver.changed); };
    const middle = () => { const p = [...fingers.values()]; return { x: p.reduce((a, b) => a + b[0], 0) / p.length, y: p.reduce((a, b) => a + b[1], 0) / p.length, wide: p.length > 1 ? Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]) : 0 }; };
    const down = (e: PointerEvent) => { if (e.pointerType === 'mouse' && e.button) return; fingers.set(e.pointerId, [e.clientX, e.clientY]); turned = false; speed = { lon: 0, lat: 0 }; };
    const move = (e: PointerEvent) => {
      const from = fingers.get(e.pointerId);
      if (!from) return;
      if (!turned && fingers.size === 1 && Math.hypot(e.clientX - from[0], e.clientY - from[1]) < 6) return;
      if (!turned) { turned = true; take(); if (e.pointerType === 'mouse') el.setPointerCapture(e.pointerId); }
      const before = middle();
      fingers.set(e.pointerId, [e.clientX, e.clientY]);
      const now = middle(), dt = Math.max(1, e.timeStamp - at), dx = now.x - before.x, dy = now.y - before.y, turn = driver.turnBy(dx, dy);
      at = e.timeStamp;
      speed = { lon: speed.lon * .6 + turn.lon / dt * 400, lat: speed.lat * .6 + turn.lat / dt * 400 };
      if (before.wide && now.wide) zoom(Math.log(now.wide / before.wide) * .55, now.x, now.y);
    };
    const up = (e: PointerEvent) => {
      if (!fingers.delete(e.pointerId) || fingers.size) { speed = { lon: 0, lat: 0 }; return; }
      if (turned && !still && e.type === 'pointerup' && e.timeStamp - at < 60) driver.letGo(speed);
    };
    const wheel = (e: WheelEvent) => { e.preventDefault(); take(); zoom(Math.max(-.12, Math.min(.12, -e.deltaY * (e.deltaMode ? .02 : e.ctrlKey ? .006 : .0011))), e.clientX, e.clientY); };
    const key = (e: KeyboardEvent) => {
      const view = driver.view, step = 14 * (1 - view.zoom * .75), to: Partial<PlanetView> | undefined = { ArrowLeft: { lon: view.lon - step }, ArrowRight: { lon: view.lon + step }, ArrowUp: { lat: view.lat + step }, ArrowDown: { lat: view.lat - step }, '+': { zoom: view.zoom + .12 }, '=': { zoom: view.zoom + .12 }, '-': { zoom: view.zoom - .12 } }[e.key];
      if (!to || e.altKey || e.ctrlKey || e.metaKey) return;
      e.preventDefault();
      take();
      go(clampView({ ...view, ...to }));
    };
    el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    el.addEventListener('wheel', wheel, { passive: false }); el.addEventListener('keydown', key);
    return () => { el.removeEventListener('pointerdown', down); el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); el.removeEventListener('wheel', wheel); el.removeEventListener('keydown', key); };
  }, [still, driver, go, onOrbitStop, onViewChange]);

  // Where the pointer went down on a name: further than a click's 6 px, it turned the planet.
  const press = useRef<{ from: [number, number]; moved: number }>({ from: [0, 0], moved: 0 });
  const pressed = { onPointerDown: (e: React.PointerEvent) => { press.current = { from: [e.clientX, e.clientY], moved: 0 }; }, onPointerUp: (e: React.PointerEvent) => { press.current.moved = Math.hypot(e.clientX - press.current.from[0], e.clientY - press.current.from[1]); } };
  const acts = (e: React.MouseEvent) => e.detail === 0 || press.current.moved < 6;
  return <div ref={wrapper} className={styles.canvasWrap} style={{ outlineOffset: -3 }} data-camera="free" data-planet={ready ? 'ready' : 'loading'} tabIndex={0} role="group" aria-label="海洋星球：方向鍵旋轉，加減鍵縮放">
    <div className={planetStyles.sky} data-time={environmentId}/>
    <Canvas frameloop="demand" dpr={[1, 1.5]} shadows={{ enabled: true, type: PCFShadowMap, autoUpdate: false }} camera={{ fov: FOV, position: [0, 0, 120], near: 1, far: 300 }}
      gl={{ antialias: true, alpha: true, powerPreference: 'low-power', toneMapping: NeutralToneMapping }} fallback={<p className={styles.canvasFallback}>此裝置無法顯示 3D，請使用清單導航。</p>}>
      <Lifecycle label="Logic Islands 海洋星球：十個地點分布在不同海域，拖曳可旋轉到背面，亦可使用場景外的清單導航" onUnavailable={onUnavailable}/>
      {made ? <World map={map} baked={made.islands} marks={made.marks} driver={driver} props={props} still={still}/> : <PlanetSource map={map} islands={islands} accents={accents} onBaked={baked}/>}
    </Canvas>
    {!ready && <div className={styles.loading} role="status"><span className={styles.loadingMark}>⬡</span>正在準備海洋星球…<small>也可以先用清單選擇教材。</small></div>}
    <div ref={el => { driver.setLayer(el); }} className={planetStyles.names}>
      {made && islands.map((island, i) => <div key={island.id} className={planetStyles.at} data-at data-rank={20 + i} data-shown="false">
        <button type="button" data-map-place={island.id} className={`${styles.islandLabel} ${styles.hexLabel} ${styles.hexLabelCompact} ${styles.hexLabelNamed} ${styles.placeTone} ${status.largeTarget}`} {...mapTagProps(island.id, island.accent)} data-side="below"
          aria-label={`聚焦${island.name}`} {...pressed} onClick={e => { if (acts(e)) onSelect(island.id); }}><span/><strong className={styles.hexLabelText}>{island.name}</strong>{island.mapTag && <em className={styles.mapTag}>{island.mapTag}</em>}</button>
      </div>)}
      {made && places.flatMap(place => place.subjects.filter(s => made.marks.some(m => m.id === s.id && m.islandId === place.islandId)).map(s => {
        const chosen = subjectId === s.id && selectedId === place.islandId;
        return <div key={`${place.islandId}/${s.id}`} className={planetStyles.at} data-at data-rank={chosen ? 0 : 20 - Math.min(18, s.short.length)} data-shown="false">
          <button type="button" data-map-subject={s.id} className={`${styles.islandLabel} ${styles.subjectLabel} ${status.largeTarget}`} {...mapTagProps(s.id, s.accent)}
            aria-pressed={chosen} aria-label={`${s.name}：查看${s.labs ? '互動實驗' : '單元與課程'}`} {...pressed} onClick={e => { if (acts(e)) onSubject(place.islandId, s.id); }}><span/><strong>{s.short}</strong></button>
        </div>;
      }))}
    </div>
  </div>;
}
