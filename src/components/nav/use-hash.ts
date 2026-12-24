'use client';

import { useLayoutEffect, useMemo, useReducer, useSyncExternalStore } from 'react';

/*
 * V1.0.1: the part of the address after #, for the sidebar. An island's own address is /curriculum#island-<id>, and the
 * router tells its components the path only. The router and the course list (catalog-accordion.tsx) also write the
 * address without a hashchange event, so this listens to the browser's list of visited addresses itself.
 */
/** How long after a press a browser without that list (before Safari 26.2 and Firefox 147) is asked again, in frames. */
const FRAMES = 60;

function subscribe(changed: () => void) {
  const list = (window as { navigation?: EventTarget }).navigation;
  // After React is done: the router writes the address while it is still drawing.
  const soon = () => queueMicrotask(changed);
  let frame = 0;
  const pressed = () => {
    cancelAnimationFrame(frame);
    let left = FRAMES;
    const ask = () => { changed(); if (left-- > 0) frame = requestAnimationFrame(ask); };
    frame = requestAnimationFrame(ask);
  };
  addEventListener('hashchange', changed); addEventListener('popstate', changed);
  if (list) list.addEventListener('currententrychange', soon); else document.addEventListener('click', pressed);
  return () => {
    cancelAnimationFrame(frame);
    removeEventListener('hashchange', changed); removeEventListener('popstate', changed);
    if (list) list.removeEventListener('currententrychange', soon); else document.removeEventListener('click', pressed);
  };
}

/**
 * One page's hash. On Back and Forward the address changes before the page does: until they agree, the page keeps the
 * hash it had, so the sidebar never shows something in between.
 */
function hashOf(pathname: string) {
  let last = '';
  return { listen: (changed: () => void) => subscribe(changed), read: () => { if (location.pathname === pathname) last = location.hash; return last; } };
}

/** The hash of the page on the screen, '' on the server. */
export function useHash(pathname: string): string {
  const { listen, read } = useMemo(() => hashOf(pathname), [pathname]);
  const hash = useSyncExternalStore(listen, read, () => ''), [, again] = useReducer((n: number) => n + 1, 0);
  // The router writes a new page's address as it puts the page on the screen: read once more before the browser draws it.
  useLayoutEffect(() => { if (read() !== hash) again(); });
  return hash;
}
