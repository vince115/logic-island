'use client';

import { useEffect, useLayoutEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { ChevronsDownUp, ChevronsUpDown } from 'lucide-react';
import { LoadingGate, useHydrated } from './hydration-gate';
import overview from './catalog-overview.module.css';

/*
 * /curriculum: each island's lesson list is a native <details>, closed at first. The browser opens and closes it (by
 * mouse, touch or keyboard, before React attaches and without JavaScript), and find-in-page reaches the closed lists.
 * What the browser does not do is here: opening the list an address or a link names, 全部展開／全部收合, and giving a
 * learner who comes back from a lesson the lists they had open.
 */
const lists = () => [...document.querySelectorAll<HTMLDetailsElement>('#main details[data-list]')];

/** The list an address names, around its target: an island's heading, or one of its levels. A planned island has none. */
function listOf(hash: string) {
  const target = hash.startsWith('#island-') ? document.getElementById(hash.slice(1)) : null;
  const list = target?.closest('details');
  return target && list ? { target, list } : null;
}

/** Opens the list `hash` names. Everything it adds is below the island's heading, so a page already there does not move. */
function reveal(hash: string) {
  const found = listOf(hash);
  if (!found || found.list.open) return;
  // Two cases leave the target out of place: it was inside the closed list, or the page was too short to bring it to the top.
  const hidden = !found.target.checkVisibility(), atEnd = scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
  const seen = found.target.getBoundingClientRect(), inView = seen.top >= 0 && seen.top < innerHeight;
  found.list.open = true;
  if (hidden || (atEnd && inView)) found.target.scrollIntoView();
}

/*
 * Which lists are open is kept in the page's entry of the browser's history, so Back, Forward and a reload show them
 * again and a new visit starts folded. `y`: how far down the page was when a link was pressed. Back at an address with a
 * target, the router and the browser go to the target; the learner goes back to where they were.
 */
type Saved = { open: string[]; y?: number };
const saved = () => (history.state as { lessonLists?: Saved } | null)?.lessonLists;
// Never in an entry that has no state yet: the router reloads the page at an entry it did not write.
const save = (y?: number) => { if (history.state) history.replaceState({ ...history.state, lessonLists: { open: lists().filter(l => l.open).map(l => l.dataset.list!), y } satisfies Saved }, ''); };

// On a full load the lists open while the page is being read, before React and before the first paint: opened later, they would push the page down.
const OPEN_EARLY = `(function(){var s=history.state&&history.state.lessonLists,h=location.hash,t=!s&&h.indexOf('#island-')===0&&document.getElementById(h.slice(1)),d=t&&t.closest('details');if(d)d.open=true;if(s)document.querySelectorAll('#main details[data-list]').forEach(function(l){if(s.open.indexOf(l.dataset.list)>=0)l.open=true})})()`;

/** Mounted once on the page, after the lists. */
export function CatalogAnchors() {
  const router = useRouter(), hydrated = useHydrated(), inSite = useRef(hydrated);
  // Before the first paint, and before the router scrolls to the address's target.
  useLayoutEffect(() => {
    const was = saved();
    if (was) for (const list of lists()) { if (was.open.includes(list.dataset.list!)) list.open = true; }
    else reveal(location.hash);
  }, []);
  useEffect(() => {
    const was = saved(), y = was?.y;
    let frame = 0, back = 0;
    if (y !== undefined) {
      // In the next frame: the browser goes to the target once more, after this and before that frame is drawn.
      if (inSite.current && location.hash) back = requestAnimationFrame(() => scrollTo({ top: y, behavior: 'instant' }));
      save();
    }
    // One write for all the lists of a press on 全部展開: a browser limits how often the history may be written.
    const toggled = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(() => save()); };
    const changed = () => {
      reveal(location.hash);
      // A plain #link (a card, a region, an edited address) adds an entry the router does not know, and Back from a lesson
      // to it would leave the lesson on the screen. Replaced by the router, the entry is one of its own.
      if (!history.state) router.replace(location.pathname + location.search + location.hash, { scroll: false });
    };
    // A link to a list on this page opens it before the page scrolls there, and does so again when the address already says it.
    const pressed = (e: MouseEvent) => {
      const link = (e.target as Element).closest?.('a[href]') as HTMLAnchorElement | null;
      if (!link || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || link.origin !== location.origin) return;
      save(scrollY);
      if (link.pathname === location.pathname) reveal(link.hash);
    };
    document.addEventListener('toggle', toggled, true);
    addEventListener('hashchange', changed);
    document.addEventListener('click', pressed, true);
    return () => { cancelAnimationFrame(frame); cancelAnimationFrame(back); document.removeEventListener('toggle', toggled, true); removeEventListener('hashchange', changed); document.removeEventListener('click', pressed, true); };
  }, [router]);
  return hydrated ? null : <script dangerouslySetInnerHTML={{ __html: OPEN_EARLY }}/>;
}

/** 全部展開／全部收合 acts on every list of the page; the pressed button stays where it is on the screen. */
export function AccordionControls() {
  const setAll = (open: boolean) => (e: React.MouseEvent<HTMLButtonElement>) => {
    const button = e.currentTarget, before = button.getBoundingClientRect().top;
    for (const list of lists()) list.open = open;
    scrollBy({ top: button.getBoundingClientRect().top - before, behavior: 'instant' });
  };
  return <LoadingGate><span className={overview.controls}>
    <button type="button" onClick={setAll(true)}><ChevronsUpDown size={14} aria-hidden/>全部展開</button>
    <button type="button" onClick={setAll(false)}><ChevronsDownUp size={14} aria-hidden/>全部收合</button>
  </span></LoadingGate>;
}
