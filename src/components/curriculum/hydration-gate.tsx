'use client';

import { createContext, useContext, useId, useSyncExternalStore, type ReactNode } from 'react';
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

/*
 * CLICK-LOST-A (2026-12-15): the notes of the exercises, the explorers and the quiz take no room either. They stood in
 * the page and went away once it was ready, and whatever was below them moved up (111 px for an exercise): someone who
 * was pressing a button just then let go of something else, and the press did nothing. Each note keeps its words and its
 * place for screen readers, and what one sees is a bar at the bottom of the window, the same for all of them. Without
 * JavaScript nothing ever goes away, so there the notes do stand in the page and there is no bar (curriculum.module.css).
 */
/** What one sees while any of the page's parts is loading: one line on a phone of 375 px, so it covers little of the page. */
export const LOADING_BAR = '互動區載入中，完成後才能操作。等太久請重新整理。';

/*
 * FIX-LOAD-GATES (2026-12-12): the same for what is not an exercise, the examples and explorers with a field, a menu, a
 * slider or a box (LoadingGate), and 「我已讀完本課內容」. A page has up to a dozen of them, so they have no note of their
 * own: the page has one (PageLoadingNote), for screen readers only, and it takes no room. Nothing moves when they come on.
 *
 * Import this file right before './curriculum.module.css', which it loads: above another component's import it can change
 * the order of the site's stylesheets, and some rules of equal weight count on it (KNOWN_ISSUES 「樣式表的先後」).
 */
export const PAGE_LOADING = '這一頁的互動區還在載入：欄位與按鈕要等載入完成才能操作，文字、圖表與預覽現在就能看。如果一直停在這裡，請重新整理頁面。';

const noSubscription = () => () => {};
/** False while the server renders and during hydration, true in the browser afterwards. */
export const useHydrated = () => useSyncExternalStore(noSubscription, () => true, () => false);

/** Why a part is off until it is hydrated: `id` is what its controls are described by. */
export const LoadingNote = ({ id, children }: { id: string; children: ReactNode }) => <>
  <p id={id} className={`${styles.muted} ${styles.loadingNote}`}>{children}</p>
  <div className={styles.loadingBar} aria-hidden data-loading-bar="">{LOADING_BAR}</div>
</>;

/** Whether a gate is already around this part: an exercise shows some of the same parts as an example. */
const Gated = createContext(false);

/** Every control of `children` disabled until hydrated, with the note after them. */
export function HydrationGate({ note = EXERCISE_LOADING, children }: { note?: string; children: ReactNode }) {
  const hydrated = useHydrated(), id = `${useId()}-loading`;
  return <>
    <fieldset className={styles.hydrationGate} disabled={!hydrated} aria-describedby={hydrated ? undefined : id} data-hydration-gate="">
      <Gated value>{children}</Gated>
    </fieldset>
    {!hydrated && <LoadingNote id={id}>{note}</LoadingNote>}
  </>;
}

/** Every control of `children` disabled until hydrated, and nothing else: no box in the layout, no group for a screen reader. */
export function LoadingGate({ children }: { children: ReactNode }) {
  const hydrated = useHydrated(), gated = useContext(Gated);
  return gated ? children : <fieldset className={styles.loadingGate} role="none" disabled={!hydrated} data-hydration-gate="">{children}</fieldset>;
}

/** Why the page's LoadingGates are off, said once. */
export const PageLoadingNote = () => useHydrated() ? null : <p className={styles.srOnly}>{PAGE_LOADING}</p>;
