'use client';

import { createContext, useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Vector3, type Box3 } from 'three';
import { nameShift, type CaptionSide, type StageRoom } from '@/lib/islands/hex-framing';
import { placeNames, type Box, type NameStep } from '@/lib/islands/name-places';

/*
 * Home map: every name on the map (places from afar, subjects close up) in one field, so that none covers another however
 * the map is turned, zoomed or framed (src/lib/islands/name-places.ts). drei still puts each name at its point; what the
 * field adds is a step aside, as two CSS variables on the name itself. It works only in frames the map draws anyway.
 */
export interface NameEntry {
  /** Its point, in map coordinates. */
  at: readonly [number, number, number];
  side: 'above' | 'below';
  /** The coast it hangs off (scene-html.tsx NameHtml slides such a name along the edge of the map). */
  caption?: CaptionSide;
  rank: number;
  /** A label that stays where it is (a GLB building's own), which the others keep off. */
  fixed?: true;
}
type Known = NameEntry & { element: HTMLElement; width: number; height: number };
/** The names on the map, and the landmarks they should not hide (map coordinates). */
export class NameFieldMap extends Map<string, Known> {
  /** Lights a place's name (the scene's hover), for what else on the map belongs to it. */
  constructor(readonly light?: (islandId: string | null) => void) { super(); }
  sights: readonly Box3[] = [];
  private redraw: (() => void) | null = null;
  see(landmarks: readonly Box3[]) { this.sights = landmarks; this.changed(); }
  /** A name came, or changed its size: the map draws only when asked to, and the names are placed as it draws. */
  changed() { this.redraw?.(); }
  onChange(redraw: () => void) { this.redraw = redraw; redraw(); return () => { this.redraw = null; }; }
}
export const NameField = createContext<NameFieldMap | null>(null);
/** How far above its point a name that stands on a building is drawn (px); `.subjectLabel` in islands.module.css says the same. */
export const STEM = 10;

/** The ref that enters a name into the field while it is on the page. */
export function nameRef(field: NameFieldMap | null, id: string, entry: NameEntry) {
  if (!field) return undefined;
  return (element: HTMLElement | null) => {
    if (!element) return;
    const known: Known = { ...entry, element, width: element.offsetWidth, height: element.offsetHeight };
    field.set(id, known);
    const watch = new ResizeObserver(() => { known.width = element.offsetWidth; known.height = element.offsetHeight; field.changed(); });
    watch.observe(element);
    return () => { watch.disconnect(); if (field.get(id) === known) field.delete(id); };
  };
}

export function NameArranger({ field, ox, oz, insetRight, room }: { field: NameFieldMap; ox: number; oz: number; insetRight: number; room?: StageRoom }) {
  const last = useRef<ReadonlyMap<string, NameStep>>(new Map()), point = useMemo(() => new Vector3(), []);
  const invalidate = useThree(s => s.invalidate);
  useEffect(() => field.onChange(() => invalidate()), [field, invalidate]);
  useFrame(({ camera, size }) => {
    if (!field.size) return;
    camera.updateMatrixWorld();
    const right = size.width - insetRight;
    const onStage = (px: number, py: number, pz: number) => { point.set(px - ox, py, pz - oz).project(camera); return [(point.x + 1) * size.width / 2, (1 - point.y) * size.height / 2] as const; };
    const fixed: Box[] = [], names = [...field].flatMap(([id, n]) => {
      const [x, y] = onStage(...n.at);
      if (n.fixed) { const top = y + n.height * .2; fixed.push([x - n.width / 2, top, x + n.width / 2, top + n.height]); return []; }
      return [{ id, side: n.side, rank: n.rank, width: n.width, height: n.height,
        left: x - n.width / 2 + (n.caption ? nameShift(x, n.caption, n.width, right) : 0),
        top: n.side === 'above' ? y - n.height - STEM : y + n.height * .1 }];
    });
    // A landmark as the eye takes it: from its foot to its top, about as wide as its walls.
    const sights = field.sights.map((b): Box => {
      const [x, foot] = onStage((b.min.x + b.max.x) / 2, b.min.y, (b.min.z + b.max.z) / 2), [, top] = onStage((b.min.x + b.max.x) / 2, b.max.y, (b.min.z + b.max.z) / 2);
      const half = (b.max.x - b.min.x + b.max.z - b.min.z) / 4 * camera.zoom * .8;
      return [x - half, top, x + half, foot];
    });
    const steps = placeNames(names, { left: (room?.left ?? 0) + 6, right: right - 6, top: 6, bottom: size.height - Math.max(6, room?.bottom ?? 0) }, last.current, fixed, sights);
    for (const [id, step] of steps) {
      const before = last.current.get(id), style = field.get(id)!.element.style;
      if (before && before.dx === step.dx && before.dy === step.dy && style.getPropertyValue('--name-dx')) continue;
      style.setProperty('--name-dx', `${step.dx}px`);
      style.setProperty('--name-dy', `${step.dy}px`);
    }
    last.current = steps;
  });
  return null;
}
