'use client';

import { useLayoutEffect, useSyncExternalStore } from 'react';

/*
 * TERMINAL-PREFETCH (2026-12-16): Next fetches every link in view ahead. On a page with a terminal those are some 30 requests
 * (398 KB), most of them the island's lessons in the sidebar, which share a slow connection with the terminal's own file: what
 * the reader came for was ready 1.5 s later for pages they may never open.
 *
 * So a page with a terminal asks the sidebar's lessons to wait until the terminal is there. They stay links: pressed before that,
 * they open as ever. The wait is over, whatever happens, when the terminal is there, when its file could not be had, after
 * WAIT_LIMIT, and when the page is left. A page without a terminal never waits, and asks for what it always did.
 */

/** Over twice what the terminal takes on a slow connection (6.6 s at 1.6 Mbps): by then something else is the matter. */
export const WAIT_LIMIT = 15_000;

/** The file is here, or will not come: import() does not ask for it twice, so there is nothing to wait for on later pages. */
let settled = false;
const waits = new Set<symbol>(), told = new Set<() => void>();
const tell = () => told.forEach(f => f());

/** For the place of the terminal: the sidebar's lessons wait from the moment it is on the page. */
export function useLinksWait() {
  // Before the browser draws: a link is fetched ahead once it was seen in view, which is after that.
  useLayoutEffect(() => {
    if (settled) return;
    const wait = Symbol(), over = () => { if (waits.delete(wait)) tell(); }, limit = setTimeout(over, WAIT_LIMIT);
    waits.add(wait); tell();
    return () => { clearTimeout(limit); over(); };
  }, []);
}

/** The terminal is there, or its file could not be had. */
export function linksMayGo() { settled = true; waits.clear(); tell(); }

const subscribe = (f: () => void) => { told.add(f); return () => { told.delete(f); }; };
/** Whether the sidebar's lessons are still waiting. */
export const useLinksWaiting = () => useSyncExternalStore(subscribe, () => waits.size > 0, () => false);
