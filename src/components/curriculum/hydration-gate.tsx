'use client';

import { useId, useSyncExternalStore, type ReactNode } from 'react';
import styles from './curriculum.module.css';

/*
 * FIX-HYDRATION (2026-12-12): an exercise or a quiz is rendered on the server, so its controls are on the page before
 * React has attached to them. A press or an answer given then is lost: a press does nothing, a quiz (a real form) would
 * be submitted by the browser, and text typed into an editor is put back to the starter when React attaches (React
 * restores a controlled value). Until then every control is in one disabled fieldset described by a note that says
 * why, as the case-analysis board does since MIS-3a (case-board.tsx). A box mounted without hydration (after a
 * client-side navigation) is enabled from its first render.
 */
export const EXERCISE_LOADING = '練習正在載入：載入完成前不能作答，也還不能檢查。如果一直停在這裡，請重新整理頁面。';
export const QUIZ_LOADING = '觀念測驗正在載入：載入完成前不能作答，也還不能提交答案。如果一直停在這裡，請重新整理頁面。';

const noSubscription = () => () => {};
/** False while the server renders and during hydration, true in the browser afterwards. */
export const useHydrated = () => useSyncExternalStore(noSubscription, () => true, () => false);

/** Every control of `children` disabled until hydrated, with the note after them. */
export function HydrationGate({ note = EXERCISE_LOADING, children }: { note?: string; children: ReactNode }) {
  const hydrated = useHydrated(), id = `${useId()}-loading`;
  return <>
    <fieldset className={styles.hydrationGate} disabled={!hydrated} aria-describedby={hydrated ? undefined : id} data-hydration-gate="">
      {children}
    </fieldset>
    {!hydrated && <p id={id} className={styles.muted}>{note}</p>}
  </>;
}
