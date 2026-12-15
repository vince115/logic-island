'use client';

import dynamic from 'next/dynamic';
import type { ComponentType } from 'react';
import type { CaseExercise, CaseScenario } from '@/lib/case/types';
import type { ExplorerProps } from './case-explorer';
import { PartFailed } from './part-boundary';
import { usePressKept } from './press-kept';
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
/** What is pressed below it stays in its place when the board, up to 1,100 px higher, arrives (press-kept.ts). */
function CaseBoardLoading() { usePressKept(); return <p className={styles.muted} style={{ minHeight: 155 }}>練習正在載入…</p>; }
const CaseBoardFailed: ComponentType<Props> = () => <PartFailed>這個練習沒有載入成功（可能是網路中斷）。</PartFailed>;
export const CaseExerciseBox = dynamic<Props>(() => import('./case-board').then(m => m.CaseExerciseBox, () => CaseBoardFailed),
  { loading: CaseBoardLoading });

/*
 * MIS-4a CA10, CA6: a worked example's explorer (the week-by-week supply chain, the schedule whose days change) is
 * loaded only where one is shown (MIS10, SA17), in its own chunk, like the board (MIS0 §7). The page around it is
 * server-drawn and complete without it: the computed tables are already on the page, and no exercise depends on the
 * explorer (§5.4). So its loading and failure lines say that, in its own words (never the exercise board's). It is here
 * and not in a file of its own because every module of the shared lesson chunk costs every lesson a few bytes.
 */
export const ExplorerFailed: ComponentType<ExplorerProps> = () => <PartFailed>探索器沒有載入成功（可能是網路中斷）。上方的表格已列出這個範例的完整結果。</PartFailed>;
export function ExplorerLoading() { usePressKept(); return <p className={styles.muted}>探索器正在載入…上方的表格已列出這個範例的完整結果。</p>; }
export const CaseExplorer = dynamic<ExplorerProps>(() => import('./case-explorer').then(m => m.CaseExplorer, () => ExplorerFailed),
  { loading: ExplorerLoading });
