'use client';

import { useContext, useEffect, useMemo } from 'react';
import { Box3, type BufferGeometry } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { hexKey, hexToWorld } from '@/lib/islands/hex';
import { tileTop } from '@/lib/islands/hex-terrain';
import type { HexWorld } from '@/lib/islands/hex-world';
import { SAMPLE_ISLANDS, type LandmarkSite } from '@/lib/islands/home-map';
import { landmarkPieces } from '../../p9/landmarks';
import { REGION_STYLE, glowStrength } from '../../p9/landmarks/style';
import { place } from '../../p9/p9-landscapes';
import { foundationsPieces } from './foundations-landmarks';
import { useGlowLevel } from './hex-environment';
import { NameField } from './hex-names';
import { HomeSubjects, type HomeSubjectsProps } from './home-subjects';

/**
 * The home map's landmarks, from the islands' own pieces (src/components/p9/landmarks): all of an island's on 資料結構島,
 * 演算法島, 資料庫應用島 and 互動實驗島, and the main one of each island on its archipelago. One merged mesh, and one for
 * what lights up after dark. A site gives the tiles its pieces stand on; pieces of tiles it leaves out are not drawn.
 * `subjects`: the places whose landmarks can be chosen one by one (home-subjects.tsx), each at its box as drawn here.
 */
export function HomeLandmarks({ world, sites, accents, subjects }: { world: HexWorld; sites: readonly LandmarkSite[]; accents: Record<string, string>; subjects?: HomeSubjectsProps }) {
  const { solid, lit, boxes } = useMemo(() => {
    const boxes = new Map<string, Box3>();
    const solid: BufferGeometry[] = [], lit: BufferGeometry[] = [], ground = new Map(world.settlements.flatMap(s => s.tiles.map(t => [hexKey(t), t] as const)));
    for (const site of sites) {
      const style = REGION_STYLE[site.region], alone = site.tiles.length === 1, sample = SAMPLE_ISLANDS.includes(site.on);
      for (const piece of [...landmarkPieces(site.islandId, accents[site.islandId] ?? '#4285f4'), ...foundationsPieces(site.islandId, accents[site.islandId] ?? '#4285f4')]) {
        const tile = site.tiles[piece.tile];
        // An archipelago is seen from further away, so its small props are left out, as on the world overview; a sample island's subjects are looked at close up.
        if (tile && !(alone && piece.fine && !sample)) {
          const [x, z] = hexToWorld(tile, world.size);
          const part = place(piece, x, tileTop(ground.get(hexKey(tile))!), z, style.scale * (piece.tile === 0 ? style.main : 1), alone ? Math.max(1.15, style.tall) : 1.1);
          (piece.glow ? lit : solid).push(part);
          part.computeBoundingBox();
          { const key = alone ? site.islandId : `${site.islandId}:${piece.tile}`; boxes.set(key, (boxes.get(key) ?? new Box3()).union(part.boundingBox!)); }
        }
        piece.geometry.dispose();
      }
    }
    const merge = (list: BufferGeometry[]) => { const m = mergeGeometries(list)!; list.forEach(g => g.dispose()); return m; };
    return { solid: merge(solid), lit: merge(lit), boxes };
  }, [world, sites, accents]);
  const names = useContext(NameField);
  useEffect(() => { names?.see([...boxes.values()]); }, [names, boxes]);
  useEffect(() => () => { solid.dispose(); lit.dispose(); }, [solid, lit]);
  const strength = glowStrength(useGlowLevel());
  return <>
    <mesh geometry={solid} castShadow receiveShadow raycast={() => undefined}><meshStandardMaterial vertexColors flatShading roughness={.85}/></mesh>
    <mesh geometry={lit} raycast={() => undefined}><meshStandardMaterial vertexColors flatShading roughness={.8} emissive="#ffd49a" emissiveIntensity={strength}/></mesh>
    {subjects && <HomeSubjects world={world} boxes={boxes} {...subjects}/>}
  </>;
}
