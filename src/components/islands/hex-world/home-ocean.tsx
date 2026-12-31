'use client';

import { useLayoutEffect, useMemo } from 'react';
import { BufferGeometry, DataTexture, DoubleSide, Float32BufferAttribute, LinearFilter, SRGBColorSpace } from 'three';
import { naturalTerrains } from '@/lib/islands/hex-natural-scene';
import { WATER_LEVEL, type HexWorld } from '@/lib/islands/hex-world';
import type { EnvironmentId } from '@/lib/islands/environments';
import { chartSea, paintSea } from '@/lib/world/home-sea';
import { HOME_SEA } from '@/lib/world/vivid';
import { OCEAN, frame, quads, sheet } from './hex-ocean';

const noRaycast = () => undefined;
/** The map's bright colours (vivid-colours.tsx) leave the sea alone. */
const OWN = { ownColour: true };

/**
 * Home map: the sea chart's sea, in Science Island's colours (src/lib/world/home-sea.ts). Built as HexNaturalOcean is, one
 * picture on one quad with a plain frame around it. Where the water is deep is worked out once; another time of day only
 * paints the picture again.
 */
export function HomeOcean({ world, time }: { world: HexWorld; time: EnvironmentId }) {
  const made = useMemo(() => {
    const field = chartSea(world), { step, x0, z0, w, d } = field, [x1, z1] = [x0 + w, z0 + d], sea = new BufferGeometry();
    sea.setAttribute('position', new Float32BufferAttribute([x0, WATER_LEVEL, z0, x1, WATER_LEVEL, z0, x1, WATER_LEVEL, z1, x0, WATER_LEVEL, z1], 3));
    sea.setAttribute('uv', new Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
    sea.setAttribute('normal', new Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
    sea.setIndex([0, 3, 1, 1, 3, 2]);
    return { field, sea, open: frame([-200, -200, 200, 200], [x0 + step, z0 + step, x1 - step, z1 - step], WATER_LEVEL - .004), foam: sheet(quads(naturalTerrains(world).flatMap(t => t.foam))) };
  }, [world]);
  useLayoutEffect(() => () => { made.sea.dispose(); made.open.dispose(); made.foam.dispose(); }, [made]);
  const colours = HOME_SEA.chart[time];
  const picture = useMemo(() => {
    const map = new DataTexture(paintSea(made.field, colours), made.field.width, made.field.height);
    map.colorSpace = SRGBColorSpace;
    map.magFilter = map.minFilter = LinearFilter;
    map.needsUpdate = true;
    return map;
  }, [made, colours]);
  useLayoutEffect(() => () => picture.dispose(), [picture]);
  // Land first, then the sea, then the frame, so that hidden water fails the depth test early.
  return <group>
    <mesh geometry={made.open} receiveShadow raycast={noRaycast} renderOrder={2}><meshStandardMaterial color={colours[2]} roughness={.6} userData={OWN}/></mesh>
    <mesh geometry={made.sea} receiveShadow raycast={noRaycast} renderOrder={1}><meshStandardMaterial map={picture} roughness={.6} userData={OWN}/></mesh>
    <mesh geometry={made.foam} raycast={noRaycast} renderOrder={1}><meshStandardMaterial color={OCEAN.foam} roughness={.45} side={DoubleSide} userData={OWN}/></mesh>
  </group>;
}
