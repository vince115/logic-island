'use client';

import { Component, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useGLTF } from '@react-three/drei';
import { BufferGeometry, DoubleSide, Float32BufferAttribute, InstancedMesh, Object3D, type Box3, type Group, type Mesh } from 'three';
import { VEGETATION_ASSET, glbAssets } from '@/lib/islands/asset-registry';
import { TREE_NODES, type TreeInstance } from '@/lib/islands/hex-nature-data';
import { simplifyTree } from '@/lib/islands/tree-lod';
import { naturalTerrains } from '@/lib/islands/hex-natural-scene';
import type { IslandDefinition } from '@/lib/islands/types';
import type { PlanetMap } from '@/lib/planet/planet-map';
import { HexGlbBuildings } from '../islands/hex-world/hex-glb-buildings';
import { HexLandmarks } from '../islands/hex-world/hex-landmarks';
import { HexRocks } from '../islands/hex-world/hex-nature';
import { OCEAN } from '../islands/hex-world/hex-ocean';
import { HexPlaza } from '../islands/hex-world/hex-plaza';
import { MergedRoutes } from '../islands/hex-world/hex-routes-merged';
import { HexTerrainMesh } from '../islands/hex-world/hex-terrain-mesh';
import { HomeLandmarks } from '../islands/hex-world/home-landmarks';
import { HomeWays } from '../islands/hex-world/home-routes';
import { bake, type BakedIsland } from './planet-bake';

const nothing = () => undefined;
/** The foam at the foot of the coasts (hex-ocean.tsx draws the same quads on the chart). */
function Foam({ map }: { map: PlanetMap }) {
  const geometry = useMemo(() => {
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(naturalTerrains(map.world).flatMap(t => t.foam).flatMap(([a, b, c, d]) => [...a, ...b, ...c, ...a, ...c, ...d]), 3));
    return g;
  }, [map]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return <mesh geometry={geometry}><meshStandardMaterial color={OCEAN.foam} side={DoubleSide}/></mesh>;
}
/** The map's trees in their low-detail shapes (tree-lod.ts), as the chart draws them from afar. */
function Trees({ trees, onReady }: { trees: readonly TreeInstance[]; onReady: () => void }) {
  const { scene } = useGLTF(glbAssets[VEGETATION_ASSET].url, false, false);
  const meshes = useMemo(() => TREE_NODES.flatMap((name, kind) => {
    const mesh = scene.getObjectByName(name) as Mesh | undefined, items = trees.filter(t => t.kind === kind);
    if (!mesh || !items.length) return [];
    const many = new InstancedMesh(simplifyTree(mesh.geometry), mesh.material, items.length), at = new Object3D();
    items.forEach((t, i) => { at.position.set(...t.position); at.rotation.set(0, t.rotation, 0); at.scale.setScalar(t.scale); at.updateMatrix(); many.setMatrixAt(i, at.matrix); });
    return [many];
  }), [scene, trees]);
  useEffect(() => { onReady(); return () => meshes.forEach(m => { m.geometry.dispose(); m.dispose(); }); }, [meshes, onReady]);
  return <>{meshes.map((m, i) => <primitive key={i} object={m}/>)}</>;
}
/** Without its trees file the planet is still there. */
class TreesBoundary extends Component<{ onFail: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onFail(); }
  render() { return this.state.failed ? null : this.props.children; }
}

/** Mounts the home map's islands unseen until their models are there, bakes them (planet-bake.ts) and reports. The scene then unmounts this. */
export function PlanetSource({ map, islands, accents, onBaked }: { map: PlanetMap; islands: readonly IslandDefinition[]; accents: Record<string, string>;
  onBaked: (islands: BakedIsland[], boxes: ReadonlyMap<string, readonly Box3[]>) => void }) {
  const { world, sites, layout } = map, group = useRef<Group>(null), boxes = useRef<ReadonlyMap<string, readonly Box3[]>>(new Map());
  const [arrived, setArrived] = useState<ReadonlySet<string>>(new Set());
  const arrive = useCallback((id: string) => setArrived(now => now.has(id) ? now : new Set([...now, id])), []);
  const trees = useCallback(() => arrive('trees'), [arrive]);
  const seen = useCallback((b: ReadonlyMap<string, readonly Box3[]>) => { boxes.current = b; }, []);
  const settled = useMemo(() => Object.fromEntries(layout.glb.map(l => [l.islandId, () => arrive(l.islandId)])), [layout, arrive]);
  const complete = arrived.size === layout.glb.length + 1, done = useRef(false);
  useLayoutEffect(() => { if (complete && group.current && !done.current) { done.current = true; onBaked(bake(group.current, map), boxes.current); } }, [complete, map, onBaked]);
  return <group ref={group} visible={false}>
    {world.settlements.map(s => <HexTerrainMesh key={s.islandId} world={world} settlement={s} onSelect={nothing} style="natural"/>)}
    <Foam map={map}/>
    <HexRocks world={world} rocks={layout.natural?.rocks}/>
    <MergedRoutes world={world} widths={layout.natural?.roadWidths} rounded/>
    {layout.natural?.plazas.map(p => <HexPlaza key={p.islandId} layout={p} accent={accents[p.islandId] ?? '#4285f4'}/>)}
    <HomeLandmarks world={world} sites={sites} accents={accents} onBoxes={seen}/>
    <HomeWays world={world}/>
    {layout.glb.map(l => <HexGlbBuildings key={l.islandId} world={world} layout={l} selected={false} onNavigate={nothing} onSourceChange={settled[l.islandId]}
      fallback={<HexLandmarks world={world} settlement={world.settlements.find(s => s.islandId === l.islandId)!} markerAccent={islands.find(i => i.id === l.islandId)?.accent}/>}/>)}
    <TreesBoundary onFail={trees}><Suspense fallback={null}><Trees trees={layout.natural?.trees ?? []} onReady={trees}/></Suspense></TreesBoundary>
  </group>;
}
