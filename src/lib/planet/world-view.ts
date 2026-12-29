'use client';
import { useSyncExternalStore } from 'react';

/*
 * Planet View P0: whether the home page shows the sea chart or the planet. The choice stays on the device (localStorage),
 * and `?view=planet` or `?view=chart` in the address opens that one, for a link; without either it is the chart.
 */
export type WorldView = 'chart' | 'planet';
const KEY = 'logic-island.world-view', CHANGE = 'logic-island:world-view';
const known = (v: string | null): WorldView | null => v === 'planet' || v === 'chart' ? v : null;
export function readWorldView(): WorldView {
  const asked = known(new URLSearchParams(location.search).get('view'));
  if (asked) return asked;
  try { return known(localStorage.getItem(KEY)) ?? 'chart'; } catch { return chosen; }
}
/** Where nothing can be stored, the choice still holds until the page is left. */
let chosen: WorldView = 'chart';
export function setWorldView(view: WorldView) {
  chosen = view;
  try { localStorage.setItem(KEY, view); } catch {}
  // A link's own view gives way to the choice made here.
  const url = new URL(location.href);
  if (url.searchParams.has('view')) { url.searchParams.delete('view'); history.replaceState(history.state, '', `${url.pathname}${url.search}${url.hash}`); }
  dispatchEvent(new Event(CHANGE));
}
const subscribe = (onChange: () => void) => { addEventListener(CHANGE, onChange); addEventListener('popstate', onChange); return () => { removeEventListener(CHANGE, onChange); removeEventListener('popstate', onChange); }; };
export const useWorldView = () => useSyncExternalStore(subscribe, readWorldView, (): WorldView => 'chart');
