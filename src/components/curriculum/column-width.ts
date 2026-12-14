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
/** The length of a text in Chinese characters: a letter or a digit is half of one, and `code` marks are not shown. */
const length = (text: string) => [...text.replace(/`/g, '')].reduce((n, c) => n + (c.charCodeAt(0) < 0x300 ? 0.5 : 1), 0);
/** The longest text of a column that can break between lines. */
const longestOf = (texts: readonly string[]) => Math.max(0, ...texts.filter(t => /[㐀-鿿]|\s/.test(t)).map(length));
export function columnWidth(texts: readonly string[]): CSSProperties | undefined {
  const longest = longestOf(texts);
  const least = longest <= WHOLE ? longest : Math.min(LONG, Math.max(WHOLE, longest / 2));
  return least > 1 ? { boxSizing: 'content-box', minWidth: `calc(var(--text-base) * ${least})` } : undefined;
}

/**
 * The tables of the lesson text (2026-12-14). Most of them fit a phone, and the rule above would make four in five of them
 * scroll, so only a table estimated to be squeezed gets a least width, and only in a frame narrower than the estimate
 * (text-table.tsx). This is that width, in characters; 0 when no column can be squeezed.
 *
 * A browser makes each column at least as wide as its longest piece without a line break, and at most as wide as its text
 * on one line. In between, Chromium and Firefox add to the least width in proportion to what a column still lacks; WebKit
 * shares the whole frame in proportion to the full widths, which squeezes a short column beside long ones much sooner.
 * The answer is the widest frame in which either way leaves a column under ENOUGH characters.
 */
const CELL = 1.5 /* a cell's padding and border */, ENOUGH = 2.6 + CELL, HOLD = 3;
type Table = { head: readonly string[]; rows: readonly (readonly string[])[] };
const columnsOf = ({ head, rows }: Table) => head.map((h, i) => [h, ...rows.map(row => row[i] ?? '')]).map(texts => ({
  least: CELL + Math.max(1, ...texts.flatMap(t => t.replace(/`[^`]*`/g, ' ').match(/[!-~À-ʯ]+/g) ?? []).map(length)), // code breaks anywhere
  full: CELL + Math.max(...texts.map(length)),
  hold: Math.min(HOLD, longestOf(texts)),
}));
export function squeezedBelow(table: Table): number {
  const columns = columnsOf(table), least = columns.reduce((n, c) => n + c.least, 0), full = columns.reduce((n, c) => n + c.full, 0);
  return Math.max(0, ...columns.filter(c => c.least < ENOUGH && c.full > ENOUGH).flatMap(c => [
    least + (ENOUGH - c.least) * (full - least) / (c.full - c.least), // Chromium, Firefox
    ENOUGH * full / c.full, // WebKit
  ]));
}
/** The least width of each column of such a table, in characters: three, or its longest text when that is shorter. */
export const leastWidths = (table: Table) => columnsOf(table).map(c => c.hold);
/** The narrowest such a table gets with those widths: a frame narrower than this scrolls. */
export const scrollsBelow = (table: Table) => columnsOf(table).reduce((n, c) => n + Math.max(c.least, c.hold + CELL), 0);
