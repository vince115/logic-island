'use client';

import { useContext, useEffect, useMemo } from 'react';
import { Box3, type BufferGeometry } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { hexKey, hexToWorld } from '@/lib/islands/hex';
import { tileTop } from '@/lib/islands/hex-terrain';
import type { HexWorld } from '@/lib/islands/hex-world';
import { unitSubjectId, type LandmarkSite } from '@/lib/islands/home-map';
import { landmarkPieces } from '../../p9/landmarks';
import { REGION_STYLE, glowStrength } from '../../p9/landmarks/style';
import { place } from '../../p9/p9-landscapes';
import { foundationsPieces } from './foundations-landmarks';
import { nearPieces } from './near-landmarks';
import { useGlowLevel } from './hex-environment';
import { NameField } from './hex-names';
import { HomeSubjects, type HomeSubjectsProps } from './home-subjects';

/**
 * The home map's landmarks, from the islands' own pieces (src/components/p9/landmarks): an island's own on 資料結構島,
 * 演算法島, 資料庫應用島 (with near-landmarks.ts for the units they leave out) and 互動實驗島, and the main one of each
 * island on its archipelago. One merged mesh, and one for
 * what lights up after dark. A site gives the tiles its pieces stand on; pieces of tiles it leaves out are not drawn.
 * `subjects`: the places whose landmarks can be chosen one by one (home-subjects.tsx), each at its box as drawn here
 * (a subject with more than one landmark has a box for each, the one that carries its name first).
 */
export function HomeLandmarks({ world, sites, accents, subjects, onBoxes }: { world: HexWorld; sites: readonly LandmarkSite[]; accents: Record<string, string>; subjects?: HomeSubjectsProps;
  /** Planet view: where each landmark stands, for a scene that names them itself. */ onBoxes?: (boxes: ReadonlyMap<string, readonly Box3[]>) => void }) {
  const { solid, lit, boxes } = useMemo(() => {
    const boxes = new Map<string, Box3[]>();
    const solid: BufferGeometry[] = [], lit: BufferGeometry[] = [], ground = new Map(world.settlements.flatMap(s => s.tiles.map(t => [hexKey(t), t] as const)));
    for (const site of sites) {
      const style = REGION_STYLE[site.region], alone = site.tiles.length === 1, accent = accents[site.islandId] ?? '#4285f4', tileBoxes = new Map<number, Box3>();
      const own = landmarkPieces(site.islandId, accent), kept = own.filter(p => p.tile < (site.own ?? Infinity));
      for (const p of own) if (!kept.includes(p)) p.geometry.dispose();
      for (const piece of [...kept, ...foundationsPieces(site.islandId, accent), ...(site.own ? nearPieces(site.islandId, accent, site.own) : [])]) {
        const tile = site.tiles[piece.tile];
        if (tile) {
          const [x, z] = hexToWorld(tile, world.size);
          const part = place(piece, x, tileTop(ground.get(hexKey(tile))!), z, style.scale * (piece.tile === 0 ? style.main : 1), alone ? Math.max(1.15, style.tall) : 1.1);
          (piece.glow ? lit : solid).push(part);
          part.computeBoundingBox();
          tileBoxes.set(piece.tile, (tileBoxes.get(piece.tile) ?? new Box3()).union(part.boundingBox!));
        }
        piece.geometry.dispose();
      }
      for (const [tile, box] of tileBoxes) {
        const unit = site.units?.[tile], id = typeof unit === 'number' ? unitSubjectId(site.islandId, unit) : alone ? site.islandId : `${site.islandId}:${tile}`;
        boxes.set(id, [...(boxes.get(id) ?? []), box]);
      }
    }
    const merge = (list: BufferGeometry[]) => { const m = mergeGeometries(list)!; list.forEach(g => g.dispose()); return m; };
    return { solid: merge(solid), lit: merge(lit), boxes };
  }, [world, sites, accents]);
  const names = useContext(NameField);
  useEffect(() => { names?.see([...boxes.values()].flat()); }, [names, boxes]);
  useEffect(() => { onBoxes?.(boxes); }, [onBoxes, boxes]);
  useEffect(() => () => { solid.dispose(); lit.dispose(); }, [solid, lit]);
  const strength = glowStrength(useGlowLevel());
  return <>
    <mesh geometry={solid} castShadow receiveShadow raycast={() => undefined}><meshStandardMaterial vertexColors flatShading roughness={.85}/></mesh>
    <mesh geometry={lit} raycast={() => undefined}><meshStandardMaterial vertexColors flatShading roughness={.8} emissive="#ffd49a" emissiveIntensity={strength}/></mesh>
    {subjects && <HomeSubjects world={world} boxes={boxes} {...subjects}/>}
  </>;
}
