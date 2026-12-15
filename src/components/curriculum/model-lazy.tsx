'use client';

import dynamic from 'next/dynamic';
import { alone } from './part-boundary';

/*
 * MD1: like case-lazy.tsx, the structured diagram editor is loaded only by the lessons that show a model exercise, so the
 * shared lesson route, the home page, the 3D world and /curriculum never carry it (or its rules).
 */
export const ModelEditorBox = alone(dynamic(() => import('./model-editor').then(m => m.ModelEditor)));
