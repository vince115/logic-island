'use client';

import dynamic from 'next/dynamic';
import type { ComponentType } from 'react';
import type { CaseExercise, CaseScenario } from '@/lib/case/types';
import styles from './curriculum.module.css';

/*
 * SA-0a: like db-lazy.tsx, the case-analysis exercise box is loaded only by the lessons that show one, so the shared
 * lesson route, the home page, the 3D world and /curriculum never carry it.
 * When its chunk does not load (the network dropped), the board's place says so and offers a reload instead of leaving
 * controls that never work. This ships in the shared lesson chunk, so it stays this small (curriculum.module.css is
 * already there).
 * `loading` gives every board its own Suspense boundary: the rest of the page hydrates without waiting for the chunk,
 * and a board that fails (its HTML is not the alert's) is rendered again on its own, not the whole page. The fallback
 * is seen when a board is rendered on the client before its chunk is there (a client-side navigation); the server HTML
 * also carries it while React streams the board's HTML in after it, swapped before the first paint in the loads we
 * measured. It keeps the height of the smallest board (155 px), so it is never taller than the board that replaces it.
 */
type Props = { exercise: CaseExercise; scenario: CaseScenario };
const CaseBoardFailed: ComponentType<Props> = () => <div role="alert" className={styles.vizControls}><p>這個練習沒有載入成功（可能是網路中斷）。</p>
  <button type="button" className={styles.secondaryButton} onClick={() => window.location.reload()}>重新整理頁面</button></div>;
export const CaseExerciseBox = dynamic<Props>(() => import('./case-board').then(m => m.CaseExerciseBox, () => CaseBoardFailed),
  { loading: () => <p className={styles.muted} style={{ minHeight: 155 }}>練習正在載入…</p> });
