'use client';

import { Activity, Component, Suspense, useState, useSyncExternalStore, type ComponentType, type ReactNode } from 'react';
import { usePressKept } from './press-kept';

/*
 * TERMINAL-LAZY: how a part that has a file of its own fails alone and arrives late, without saying how that looks. A
 * lesson's parts take it from part-boundary.tsx, with the lesson's notice. A tool lab's page takes it from here: the
 * lesson's stylesheet on that page made the bundler group the site's stylesheets anew, and every page got more of them,
 * the home page too (tests/terminal-lazy.test.ts). So nothing here imports a stylesheet, or a file that does.
 */

const noSubscription = () => () => {};
/** False while the server renders and during hydration, true in the browser afterwards. */
export const useHydrated = () => useSyncExternalStore(noSubscription, () => true, () => false);

/**
 * 「重新整理頁面」, when pressed and only then. The page preloads the files of its parts, and WebKit (Safari) keeps a
 * preloaded script that failed: however often the page is loaded again it does not ask for the file, whatever the headers
 * of the answer said. Asked for once by fetch(), it lets go; a file that is there comes from the browser's cache.
 */
export async function again(reload = () => window.location.reload()) {
  await Promise.all([...document.querySelectorAll<HTMLLinkElement>('link[rel=preload][as=script]')].map(async l => { try { await fetch(l.href, { signal: AbortSignal.timeout(5000) }); } catch {} }));
  reload();
}

class Boundary extends Component<{ Failed: ComponentType; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { const { Failed, children } = this.props; return this.state.failed ? <Failed/> : children; }
}

/**
 * What stands in the place of a large part while its file is on its way, when the page was opened by a link: without it
 * the page before stays, with no sign of anything, until the file is there. A page opened directly has the part itself
 * in its HTML (and says that it is loading), so there it adds nothing, in the HTML or after.
 * `height` (px) is no more than the part's own, so that what is below moves little.
 */
export interface OnItsWay { words: string; height: number }
/** The words, and what is pressed below them stays in its place when the part arrives. */
function Waiting({ OnTheWay, ...note }: OnItsWay & { OnTheWay: ComponentType<OnItsWay> }) { usePressKept(); return <OnTheWay {...note}/>; }
function Arriving({ note, OnTheWay, children }: { note: OnItsWay; OnTheWay: ComponentType<OnItsWay>; children: ReactNode }) {
  const hydrated = useHydrated(), [linked] = useState(hydrated);
  return linked ? <Suspense fallback={<Waiting OnTheWay={OnTheWay} {...note}/>}>{children}</Suspense> : children;
}

/** alone(), for pages that say it in these ways: `Failed` in the place of a part that did not arrive, `OnTheWay` of one that has not yet. */
export const aloneWith = ({ Failed, OnTheWay }: { Failed: ComponentType; OnTheWay: ComponentType<OnItsWay> }) =>
  <P extends object>(Part: ComponentType<P>, note?: OnItsWay): ComponentType<P> => function Alone(props: P) {
    const part = <Part {...props}/>;
    return <Boundary Failed={Failed}><Activity>{note ? <Arriving note={note} OnTheWay={OnTheWay}>{part}</Arriving> : part}</Activity></Boundary>;
  };
