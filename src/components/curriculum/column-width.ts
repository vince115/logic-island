import type { CSSProperties } from 'react';

/**
 * The least width of a column, for its head, from every text the column shows (UX-3, 2026-12-14). A browser may break
 * Chinese between any two characters, so a table of many columns used to shrink to its frame with one character a line,
 * and never scrolled. A column holds at least four characters a line, or its longest text if that is shorter, at the same
 * text size; what no longer fits scrolls in the table's own frame. Nothing is set where a line cannot break inside a word
 * (numbers, Latin text) or there is one character. A column an exercise hides shows 「？」 and is measured as that.
 */
export const COLUMN_CHARACTERS = 4;
export function columnWidth(texts: readonly string[]): CSSProperties | undefined {
  const length = (text: string) => [...text.replace(/`/g, '')].reduce((n, c) => n + (c.charCodeAt(0) < 0x300 ? 0.5 : 1), 0);
  const widest = Math.min(COLUMN_CHARACTERS, Math.max(0, ...texts.filter(t => /[\u3400-\u9fff]/.test(t)).map(length)));
  return widest > 1 ? { boxSizing: 'content-box', minWidth: `calc(var(--text-base) * ${widest})` } : undefined;
}
