import type { CSSProperties } from 'react';

/**
 * The least width of a column, for its head, from every text the column shows (UX-3, 2026-12-14). A browser may break
 * Chinese between any two characters, so a table of many columns used to shrink to its frame with one character a line,
 * and never scrolled. A column now holds its longest text whole up to four characters, and half of it, four to eight
 * characters a line, when it is longer: with four for every column, making room for the short ones squeezed the sentences
 * beside them (TESTING_STATUS, UX-3, compares the rules). The text size stays; what no longer fits scrolls in the table's
 * own frame. Nothing is set where no line can break (one character, a number, one Latin word). A column an exercise hides
 * shows 「？」 and is measured as that.
 */
const WHOLE = 4, LONG = 8;
export function columnWidth(texts: readonly string[]): CSSProperties | undefined {
  const length = (text: string) => [...text.replace(/`/g, '')].reduce((n, c) => n + (c.charCodeAt(0) < 0x300 ? 0.5 : 1), 0);
  const longest = Math.max(0, ...texts.filter(t => /[㐀-鿿]|\s/.test(t)).map(length));
  const least = longest <= WHOLE ? longest : Math.min(LONG, Math.max(WHOLE, longest / 2));
  return least > 1 ? { boxSizing: 'content-box', minWidth: `calc(var(--text-base) * ${least})` } : undefined;
}
