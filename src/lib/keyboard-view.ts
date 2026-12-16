/*
 * What can be seen while a phone's on-screen keyboard is open, and the shortest way to bring something into it. The keyboard covers
 * the page without changing the layout's height; only window.visualViewport tells. Positions are those of getBoundingClientRect.
 */

/** The smallest height that is a keyboard: an address bar that comes and goes is less, every on-screen keyboard is more. */
const KEYBOARD = 120;
export interface Span { top: number; bottom: number }

/**
 * The part of the page above the keyboard; undefined when no keyboard is open. The top is pageTop − scrollY, not offsetTop: with the
 * keyboard open, iOS moves scrollY along and counts positions from the top of what is visible (0), while Chrome counts them from the
 * top of the window (offsetTop). Both come out right this way. Zooming the page makes the height smaller too, so scale undoes that.
 */
export function aboveKeyboard(): Span | undefined {
  const view = window.visualViewport;
  if (!view || document.documentElement.clientHeight - view.height * view.scale < KEYBOARD) return undefined;
  const top = view.pageTop - window.scrollY;
  return { top, bottom: top + view.height };
}

/** How far to scroll (down is positive) so that `part` is inside `view`, and no farther. When it does not fit, its bottom comes first. */
export function shortestScroll(view: Span, part: Span): number {
  if (part.bottom > view.bottom) return part.bottom - view.bottom;
  return part.top < view.top ? Math.max(part.top - view.top, part.bottom - view.bottom) : 0;
}

/**
 * For a terminal (`screen` is its log, followed by the input row), after a command and with the keyboard open: the last command, what
 * it printed and the input row come into view, by the shortest way and at once (no animation). Only then: a page or a log the learner
 * has scrolled stays as it is until the next command.
 */
export function showAboveKeyboard(screen: HTMLElement) {
  const row = screen.nextElementSibling;
  if (!row || !screen.parentElement?.contains(document.activeElement)) return;
  const view = aboveKeyboard();
  if (!view) return;
  // On a phone the site's menu bar stays at the top of the window and covers what is under it.
  const bar = document.querySelector('[aria-controls="site-sidebar"]')?.parentElement?.getBoundingClientRect().bottom ?? 0;
  const commands = screen.querySelectorAll('[data-kind="cmd"]'), last = commands[commands.length - 1] ?? screen.lastElementChild ?? screen;
  const by = shortestScroll({ top: Math.max(view.top, bar), bottom: view.bottom },
    { top: Math.max(last.getBoundingClientRect().top, screen.getBoundingClientRect().top), bottom: row.getBoundingClientRect().bottom });
  if (by) window.scrollBy({ top: by, behavior: 'instant' });
}
