'use client';

import { useLayoutEffect } from 'react';

/*
 * PRESS-KEPT (2026-12-16): the words that stand for a part on its way are lower than the part, so what is below goes down when it
 * arrives (the first 「提示」 of SA01 by 421 px). Who was holding a button there let go of something else, and the press
 * did nothing. The browsers' scroll anchoring keeps the place only when the part is above the window, not in it.
 *
 * So while such words are on the page (usePressKept, in whatever shows them), what is pressed stays under the pointer: a
 * MutationObserver is told in the same turn as the page changed, before anything is drawn and before the button can go
 * up, and scrolls by as much as the button was moved. Later (a frame, a message) is too late: WebKit then looks for what
 * is under the pointer in the page as it was. A page without such words has no listener.
 */
let waiting = 0;

function press(e: PointerEvent) {
  const pressed = e.target instanceof Element && e.target.closest('button, a, summary, label, input, select'); if (!pressed) return;
  const now = () => pressed.getBoundingClientRect().top, over = new AbortController(), on = { capture: true, signal: over.signal };
  // In whole pixels: WebKit scrolls no less than one, and a rest taken for its new place would add up from part to part.
  let top = now(); const away = () => Math.trunc(now() - top);
  const moved = new MutationObserver(() => { const by = away(); if (by && pressed.isConnected) scrollBy({ top: by, behavior: 'instant' }); });
  moved.observe(document.body, { subtree: true, childList: true });
  // Scrolled, by the reader or by us: that is its place from now on.
  addEventListener('scroll', () => { if (away()) top = now(); }, on);
  // The click comes after pointerup; a finger that begins to scroll is a pointercancel.
  for (const end of ['pointerup', 'pointercancel']) addEventListener(end, () => { moved.disconnect(); over.abort(); }, on);
}

/** For what stands in the place of a part on its way: as long as it does, a press is not lost to the part's arrival. */
export function usePressKept() {
  useLayoutEffect(() => {
    if (!waiting++) addEventListener('pointerdown', press, true);
    return () => { if (!--waiting) removeEventListener('pointerdown', press, true); };
  }, []);
}
