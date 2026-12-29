'use client';

import { useContext, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { MeshBasicMaterial, Vector3, type Box3, type Group } from 'three';
import { hexToWorld } from '@/lib/islands/hex';
import { WATER_LEVEL, type HexWorld } from '@/lib/islands/hex-world';
import { namesSubjects, tagColour } from '@/lib/islands/name-places';
import { mapToneProps } from '@/lib/world/tones';
import { NameField, nameRef } from './hex-names';
import { SceneHtml } from './scene-html';
import styles from '../islands.module.css';
import status from '../island-status.module.css';

export interface MapSubject { id: string; name: string; short: string; accent: string; /** A kind of lab, not of lessons. */ labs?: readonly unknown[] }
/** A place whose subjects can be chosen on the map, each at its landmark. */
export interface SubjectPlace { islandId: string; subjects: readonly MapSubject[] }
export interface HomeSubjectsProps {
  places: readonly SubjectPlace[];
  /** The place in focus, and the subject chosen there. */
  selectedId: string | null; subjectId: string | null;
  onSubject: (islandId: string, subjectId: string) => void;
  /** A landmark pressed from afar leads to its island. */
  onPlace: (islandId: string) => void;
  /** Pixels on the right covered by the island list. */
  insetRight?: number;
}

function handCursor(canvas: HTMLElement, on: boolean) { canvas.style.cursor = on ? 'pointer' : ''; }

/**
 * World Redesign P1, semantic zoom within the one scene: from afar a place shows only its own name; close up, whether it
 * was chosen or simply zoomed in on, each of its subjects is named at its landmark, and the landmark and its name both
 * open that subject. `boxes` are the landmarks as drawn (home-landmarks.tsx), by subject id, in map coordinates.
 */
export function HomeSubjects({ world, boxes, places, selectedId, subjectId, onSubject, onPlace, insetRight = 0 }: HomeSubjectsProps & { world: HexWorld; boxes: ReadonlyMap<string, readonly Box3[]> }) {
  const field = useContext(NameField), get = useThree(s => s.get);
  const [shown, setShown] = useState<string | null>(null);
  const extents = useMemo(() => places.map(({ islandId }) => {
    const spots = world.settlements.find(s => s.islandId === islandId)!.tiles.map(t => hexToWorld(t, world.size));
    const middle = [0, 1].map(i => (Math.min(...spots.map(p => p[i])) + Math.max(...spots.map(p => p[i]))) / 2);
    return { islandId, at: new Vector3(middle[0], WATER_LEVEL, middle[1]), radius: Math.max(...spots.map(p => Math.hypot(p[0] - middle[0], p[1] - middle[1]))) + world.size };
  }), [places, world]);
  const holder = useRef<Group>(null), point = useMemo(() => new Vector3(), []);
  // Runs in frames the map draws anyway; it sets state only when another place comes near enough, or none is.
  useFrame(({ camera, size }) => {
    if (!holder.current) return;
    const free = size.width - insetRight;
    let next: string | null = null;
    for (const { islandId, at, radius } of extents) {
      const chosen = selectedId === islandId;
      if (selectedId && !chosen) continue;
      point.copy(at).applyMatrix4(holder.current.matrixWorld).project(camera);
      const x = (point.x + 1) * size.width / 2 / free, y = (1 - point.y) / 2;
      if (!chosen && (x < .2 || x > .8 || y < .15 || y > .85)) continue;
      if (namesSubjects(2 * radius * camera.zoom, free, { chosen, shown: shown === islandId })) next = islandId;
    }
    if (next !== shown) setShown(next);
  });
  // Never drawn, still hit by the pointer (as the GLB buildings' proxies).
  const proxy = useMemo(() => new MeshBasicMaterial({ visible: false }), []);
  useEffect(() => () => proxy.dispose(), [proxy]);
  const hand = (on: boolean) => handCursor(get().gl.domElement, on);
  useEffect(() => { const canvas = get().gl.domElement; return () => handCursor(canvas, false); }, [get]);
  // Where the pointer went down on a name, and how far away it was lifted: further than a click's 6 px, it turned the map.
  const press = useRef<{ from: [number, number]; moved: number } | null>(null);
  return <group ref={holder}>{places.flatMap(place => place.subjects.map(subject => {
    // An archipelago's island with a place of its own on the map has its landmarks there, not here.
    const all = boxes.get(subject.id), box = all?.[0];
    if (!all || !box) return null;
    const close = shown === place.islandId, chosen = close && subjectId === subject.id && selectedId === place.islandId;
    const [x, z] = [(box.min.x + box.max.x) / 2, (box.min.z + box.max.z) / 2], top: [number, number, number] = [x, box.max.y, z];
    const click = (event: ThreeEvent<MouseEvent>) => {
      if (event.delta >= 6) return;
      event.stopPropagation();
      if (close) onSubject(place.islandId, subject.id); else onPlace(place.islandId);
    };
    const own = mapToneProps(subject.id, subject.accent);
    return <group key={subject.id}>
      {all.map((b, i) => <mesh key={i} position={[(b.min.x + b.max.x) / 2, (b.min.y + b.max.y) / 2, (b.min.z + b.max.z) / 2]} material={proxy} onClick={click}
        onPointerOver={event => { event.stopPropagation(); if (event.pointerType === 'mouse') { hand(true); field?.light?.(place.islandId); } }} onPointerOut={() => { hand(false); field?.light?.(null); }}>
        <boxGeometry args={[b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z]}/>
      </mesh>)}
      {chosen && <mesh rotation-x={-Math.PI / 2} position={[x, box.min.y + .05, z]} raycast={() => undefined}>
        <ringGeometry args={[.98, 1.12, 40]}/><meshBasicMaterial color={subject.accent} transparent opacity={.9} depthWrite={false}/>
      </mesh>}
      {close && <SceneHtml position={top} center zIndexRange={chosen ? [18, 17] : [16, 0]} style={{ pointerEvents: 'none' }}>
        <button type="button" ref={nameRef(field, subject.id, { at: top, side: 'above', rank: chosen ? 0 : 20 - Math.min(18, subject.short.length) })}
          className={`${styles.islandLabel} ${styles.subjectLabel} ${status.largeTarget}`} {...own} style={{ ...own.style, '--tag': tagColour(subject.accent) } as CSSProperties}
          aria-pressed={chosen} aria-label={`${subject.name}：查看${subject.labs ? '互動實驗' : '單元與課程'}`} data-map-subject={subject.id}
          onPointerDown={event => { press.current = { from: [event.clientX, event.clientY], moved: 0 }; }}
          onPointerUp={event => { const p = press.current; if (p) p.moved = Math.hypot(event.clientX - p.from[0], event.clientY - p.from[1]); }}
          onClick={event => { event.stopPropagation(); if (event.detail > 0 && (press.current?.moved ?? 0) >= 6) return; onSubject(place.islandId, subject.id); }}>
          <span/><strong>{subject.short}</strong>
        </button>
      </SceneHtml>}
    </group>;
  }))}</group>;
}
