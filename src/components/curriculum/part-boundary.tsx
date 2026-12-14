'use client';

import { Activity, Component, type ComponentType, type ReactNode } from 'react';
import styles from './curriculum.module.css';

/*
 * PART-FAILURE (2026-12-15): an explorer, an editor or a checker of a lesson comes in a file of its own (dynamic()). When
 * that file did not arrive, React had nobody to tell and Next's error page took the place of the whole lesson. Every such
 * part is now wrapped with alone(): it fails alone, and says so where it would have been, with a way to try again.
 *
 * It adds no element to the page. The server's HTML of the part stays until its file is known to be missing. <Activity> is
 * there for the moment of the failure: without a boundary of its own for hydration, a part that fails makes React draw the
 * whole page again, and someone who was reading found the hints closed, the focus gone and the text thousands of pixels
 * away. A Suspense boundary (as the case boards have, case-lazy.tsx) does the same, but the server sends what is in one
 * apart from the page, and without JavaScript the part would not be seen at all; what is in <Activity> stays in its place.
 *
 * dynamic() stays where it is, with its import(): Next reads the two together to know which files a page needs.
 * tests/part-boundary.test.tsx keeps every dynamic() of a lesson inside alone(), or with an answer of its own to a
 * failure: import(…).then(m => m.Part, () => PartFailed).
 */
export const PART_FAILED = '這個部分沒有載入成功（可能是網路中斷），課文與這一課的其他部分照常可以使用。';

/**
 * 「重新整理頁面」, when pressed and only then. The page preloads the files of its parts, and WebKit (Safari) keeps a
 * preloaded script that failed: however often the page is loaded again it does not ask for the file, whatever the headers
 * of the answer said. Asked for once by fetch(), it lets go; a file that is there comes from the browser's cache.
 */
export async function again(reload = () => window.location.reload()) {
  await Promise.all([...document.querySelectorAll<HTMLLinkElement>('link[rel=preload][as=script]')].map(async l => { try { await fetch(l.href, { signal: AbortSignal.timeout(5000) }); } catch {} }));
  reload();
}

/** What stands in the place of a part that did not arrive; the case boards say it in words of their own (case-lazy.tsx). */
export const PartFailed = ({ children = PART_FAILED }: { children?: string }) => <div role="alert" className={styles.vizControls}><p>{children}</p>
  <button type="button" className={styles.secondaryButton} onClick={() => void again()}>重新整理頁面</button></div>;

class Boundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? <PartFailed/> : this.props.children; }
}

/** The same part, which takes nothing else with it when it fails. */
export const alone = <P extends object>(Part: ComponentType<P>): ComponentType<P> => function Alone(props: P) { return <Boundary><Activity><Part {...props}/></Activity></Boundary>; };
