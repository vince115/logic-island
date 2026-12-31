'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Mesh, MeshStandardMaterial } from 'three';
import { VIVID_GLSL } from '@/lib/world/vivid';

/**
 * Home map (2026-12-29): draws the islands, and all that stands on them, in bright toy-box colours (src/lib/world/vivid.ts),
 * the planet's own. The colour is changed in the shader, before the light falls on it: the models, shared with other
 * pages, keep theirs, and every material is as it was once the map is left. A material marked `userData.ownColour` (the
 * sea) is left alone, and so is what is see-through.
 */
export function VividColours() {
  const kept = useMemo(() => new Map<MeshStandardMaterial, Pick<MeshStandardMaterial, 'onBeforeCompile' | 'customProgramCacheKey'>>(), []), seen = useRef(new WeakSet<object>());
  // Before a frame is drawn, so a model that has just come is compiled once, already with it.
  useFrame(({ scene }) => scene.traverse(o => {
    const material = (o as Mesh).material as MeshStandardMaterial | undefined;
    if (!material || seen.current.has(material) || Array.isArray(material)) return;
    seen.current.add(material);
    if (!material.isMeshStandardMaterial || material.transparent || material.userData.ownColour) return;
    kept.set(material, { onBeforeCompile: material.onBeforeCompile, customProgramCacheKey: material.customProgramCacheKey });
    material.onBeforeCompile = shader => {
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>\n${VIVID_GLSL}`).replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = vivid( diffuseColor.rgb );');
    };
    material.customProgramCacheKey = () => 'vivid';
    material.needsUpdate = true;
  }), -3);
  useEffect(() => { const again = seen; return () => { for (const [material, own] of kept) { Object.assign(material, own); material.needsUpdate = true; } kept.clear(); again.current = new WeakSet(); }; }, [kept]);
  return null;
}
