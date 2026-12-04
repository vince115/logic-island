'use client';

import dynamic from 'next/dynamic';

/*
 * SA-0a: like db-lazy.tsx, the case-analysis exercise box is loaded only by the lessons that show one, so the shared
 * lesson route, the home page, the 3D world and /curriculum never carry it.
 */
export const CaseExerciseBox = dynamic(() => import('./case-board').then(m => m.CaseExerciseBox));
