'use client';

import type { Attended, Mask } from '@/lib/ml/attend';
import { num } from './net-parts';
import base from './curriculum.module.css';
import styles from './ml-explorer.module.css';

/* What the explorers of self-attention (DL16, DL17) and of a Transformer block (DL18) share: a head's map, and its words. */
export const MASK_LABEL: Record<Mask, string> = { none: '不遮', causal: '只看自己和前面', padding: '不看補的位置' };
export const options = (labels: readonly string[]) => labels.map((label, i) => ({ id: String(i), label }));
export const vector = (v: readonly number[]) => `(${v.map(num).join(', ')})`;
/** Every token's shares, a row each; `seen` names what is looked at, when it is another text. */
export const Shares = ({ name, caption, names, seen = names, looks, at }: { name: string; caption: string; names: readonly string[]; seen?: readonly string[]; looks: Attended['looks']; at: number }) =>
  <div className={styles.tableWrap} tabIndex={0} role="region" aria-label={name}><table className={`${styles.table} ${styles.heat}`}>
    <caption>{caption}</caption>
    <thead><tr><th scope="col">誰在看＼看誰</th>{seen.map((n, i) => <th key={i} scope="col">{i + 1}. {n}</th>)}</tr></thead>
    <tbody>{looks.map((l, r) => <tr key={r}><th scope="row">{r + 1}. {names[r]}{r === at && <span className={base.srOnly}>（選的列）</span>}</th>{l.weights.map((w, c) => <td key={c} data-number data-best={r === at || undefined} style={{ '--heat': `${Math.round(w * 45)}%` } as React.CSSProperties}>{l.seen[c] ? num(w) : '遮住'}</td>)}</tr>)}</tbody></table></div>;
/** Whom a look looks at most: all that share the largest weight, or that it looks at every place alike. */
export const mostOf = ({ weights, seen }: Attended['looks'][number], names: readonly string[]) => {
  const top = Math.max(...weights), first = names.filter((_, i) => top - weights[i] < 1e-12), open = seen.filter(Boolean).length;
  return { top, most: first.length === open && open > 2 ? `平均看${open < names.length ? '沒被遮住的' : ''}每個位置` : `最注意${first.map(n => `「${n}」`).join('和')}` };
};
