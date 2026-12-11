'use client';

import dynamic from 'next/dynamic';

/*
 * ENG-ML1a: like case-lazy.tsx, the data explorer and its exercise box (with the engine under src/lib/ml) are loaded only
 * by the lessons that show them, so the shared lesson route, the home page, the 3D world and /curriculum never carry them.
 */
export const DataExplorerView = dynamic(() => import('./data-explorer').then(m => m.DataExplorerView));
/** ENG-ML2a (ME1): in a chunk of its own, for the lessons on regression. */
export const RegressionExplorerView = dynamic(() => import('./regression-explorer').then(m => m.RegressionExplorerView));
/** ENG-ML3a (ME2): classification and naive Bayes, likewise. */
export const ClassificationExplorerView = dynamic(() => import('./classification-explorer').then(m => m.ClassificationExplorerView));
export const BayesExplorerView = dynamic(() => import('./bayes-explorer').then(m => m.BayesExplorerView));
/** ENG-ML4a (ME3): decision trees, and the forests and boosting made of them. */
export const TreeExplorerView = dynamic(() => import('./tree-explorer').then(m => m.TreeExplorerView));
export const EnsembleExplorerView = dynamic(() => import('./ensemble-explorer').then(m => m.EnsembleExplorerView));
export const MlExerciseBox = dynamic(() => import('./ml-exercise').then(m => m.MlExerciseBox));
