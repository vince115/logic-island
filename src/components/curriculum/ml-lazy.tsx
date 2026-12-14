'use client';

import dynamic from 'next/dynamic';
import { alone } from './part-boundary';

/*
 * ENG-ML1a: like case-lazy.tsx, the explorers and the exercise box (with the engine under src/lib/ml) are loaded only by
 * the lessons that show them, so the shared lesson route, the home page, the 3D world and /curriculum never carry them.
 *
 * ENG-ML4a: every lesson of the site carries this file's dynamic() calls (about 260 bytes each), so there is one, whatever
 * the number of explorers. Which one to load is decided behind it, in ml-entry.tsx: a new explorer goes there.
 * tests/ml-lazy.test.ts keeps it so.
 */
export const MlPart = alone(dynamic(() => import('./ml-entry').then(m => m.MlPart)));
