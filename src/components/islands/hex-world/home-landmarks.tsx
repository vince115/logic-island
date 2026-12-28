'use client';

import { useEffect, useMemo } from 'react';
import type { BufferGeometry } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { hexKey, hexToWorld } from '@/lib/islands/hex';
import { tileTop } from '@/lib/islands/hex-terrain';
import type { HexWorld } from '@/lib/islands/hex-world';
import type { LandmarkSite } from '@/lib/islands/home-map';
import { landmarkPieces } from '../../p9/landmarks';
import { REGION_STYLE, glowStrength } from '../../p9/landmarks/style';
import { place } from '../../p9/p9-landscapes';
import { useGlowLevel } from './hex-environment';

/**
 * The home map's landmarks, from the islands' own pieces (src/components/p9/landmarks): all of an island's on 資料結構島,
 * 演算法島, 資料庫應用島 and 互動實驗島, and the main one of each island on its archipelago. One merged mesh, and one for
 * what lights up after dark. A site gives the tiles its pieces stand on; pieces of tiles it leaves out are not drawn.
 */
export function HomeLandmarks({ world, sites, accents }: { world: HexWorld; sites: readonly LandmarkSite[]; accents: Record<string, string> }) {
  const { solid, lit } = useMemo(() => {
    const solid: BufferGeometry[] = [], lit: BufferGeometry[] = [], ground = new Map(world.settlements.flatMap(s => s.tiles.map(t => [hexKey(t), t] as const)));
    for (const site of sites) {
      const style = REGION_STYLE[site.region], alone = site.tiles.length === 1;
      for (const piece of landmarkPieces(site.islandId, accents[site.islandId] ?? '#4285f4')) {
        const tile = site.tiles[piece.tile];
        // An archipelago is seen from further away, so its small props are left out, as on the world overview.
        if (tile && !(alone && piece.fine)) {
          const [x, z] = hexToWorld(tile, world.size);
          (piece.glow ? lit : solid).push(place(piece, x, tileTop(ground.get(hexKey(tile))!), z, style.scale * (piece.tile === 0 ? style.main : 1), alone ? Math.max(1.15, style.tall) : 1.1));
        }
        piece.geometry.dispose();
      }
    }
    const merge = (list: BufferGeometry[]) => { const m = mergeGeometries(list)!; list.forEach(g => g.dispose()); return m; };
    return { solid: merge(solid), lit: merge(lit) };
  }, [world, sites, accents]);
  useEffect(() => () => { solid.dispose(); lit.dispose(); }, [solid, lit]);
  const strength = glowStrength(useGlowLevel());
  return <>
    <mesh geometry={solid} castShadow receiveShadow raycast={() => undefined}><meshStandardMaterial vertexColors flatShading roughness={.85}/></mesh>
    <mesh geometry={lit} raycast={() => undefined}><meshStandardMaterial vertexColors flatShading roughness={.8} emissive="#ffd49a" emissiveIntensity={strength}/></mesh>
  </>;
}
