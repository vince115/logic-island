import type { CSSProperties } from 'react';
import { leastWidths, scrollsBelow, squeezedBelow } from './column-width';
import styles from './curriculum.module.css';
import { Rich } from './rich';

/** No phone gives the lesson text a narrower frame than this, in characters (20 × 14 px). */
const NARROWEST = 20;
/** A letter is often wider than the half character it is counted as, so a frame is taken to scroll a little early. */
const MARGIN = 0.9;

/**
 * A table of the lesson text. When its columns would be squeezed to one or two characters a line in some frame, the width of
 * that frame and the columns' least widths go to the stylesheet (`.squeezable`), which uses them only below that width: the
 * table then scrolls in its own frame instead. Any other table is drawn as before. A frame that scrolls on a phone is a
 * named stop for the Tab key: Safari lets the keyboard into a scrolling frame only then.
 * Every frame shows a shadow on the side that has more (`.textTable`).
 */
export function TextTable({ head, rows }: { head: readonly string[]; rows: readonly (readonly string[])[] }) {
  const table = { head, rows }, below = Math.ceil(squeezedBelow(table)), least = below > NARROWEST ? leastWidths(table) : null;
  const region = scrollsBelow(table) > NARROWEST * MARGIN ? { role: 'region', tabIndex: 0, 'aria-label': `表格：${head.filter(Boolean).join('、').replace(/`/g, '')}（可左右捲動）` } : {};
  return <div className={`${styles.tableWrap} ${styles.textTable}${least ? ` ${styles.squeezable}` : ''}`} style={least ? { '--squeezed-below': below } as CSSProperties : undefined} {...region}><table className={styles.table}>
    <thead><tr>{head.map((h, i) => <th key={h} scope="col" style={least ? { '--least': least[i] } as CSSProperties : undefined}><Rich text={h}/></th>)}</tr></thead>
    <tbody>{rows.map((row, r) => <tr key={r}>{row.map((cell, c) => c === 0 ? <th key={c} scope="row"><Rich text={cell}/></th> : <td key={c}><Rich text={cell}/></td>)}</tr>)}</tbody>
  </table></div>;
}
