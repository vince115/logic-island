'use client';

import { useState } from 'react';
import { attended, type Mask } from '@/lib/ml/attend';
import type { SelfAttentionExplorer, SelfAttentionView } from '@/lib/ml/sequential';
import { Choose, ExplorerFrame } from './ml-parts';
import { factor, num, Table } from './net-parts';
import base from './curriculum.module.css';
import styles from './ml-explorer.module.css';

/*
 * ENG-DL6 (docs/curriculum/DL5B_SEQUENCE_ATTENTION_ENGINE.md §2.2): scaled dot-product attention over a few tokens.
 * src/lib/ml/attend.ts works out every number. The map is a table with a number in every cell, and a masked cell says
 * so in words, so nothing is told by colour alone.
 */
const VIEW_LABEL: Record<SelfAttentionView, string> = { one: '算一個位置', map: '整張熱圖' };
const MASK_LABEL: Record<Mask, string> = { none: '不遮', causal: '只看自己和前面', padding: '不看補的位置' };
const options = (labels: readonly string[]) => labels.map((label, i) => ({ id: String(i), label }));
const vector = (v: readonly number[]) => `(${v.map(num).join(', ')})`;

export function SelfAttentionExplorerView({ explorer: x }: { explorer: SelfAttentionExplorer }) {
  const [view, setView] = useState<SelfAttentionView>(x.views[0]), [sentence, setSentence] = useState(0), [head, setHead] = useState(0), [mask, setMask] = useState<Mask>(x.masks[0]), [row, setRow] = useState(0);
  const { tokens, real = tokens.length } = x.sentences[sentence], names = tokens.map(t => t.label), vectors = tokens.map(t => t.vector), run = attended(vectors, x.heads[head], mask, real), at = Math.min(row, tokens.length - 1), look = run.looks[at];
  const restore = () => { setSentence(0); setHead(0); setMask(x.masks[0]); setRow(0); }, top = Math.max(...look.weights), most = names.filter((_, i) => top - look.weights[i] < 1e-12).map(n => `「${n}」`).join('和'), hidden = look.seen.filter(s => !s).length, wide = run.keys[0].length;
  return <ExplorerFrame kind="self-attention" {...x} dataset={undefined} labels={VIEW_LABEL} view={view} setView={setView} restore={restore}>
    <div className={styles.controls}>
      {x.sentences.length > 1 && <Choose label="哪一句" value={String(sentence)} options={options(x.sentences.map(s => s.label))} set={v => setSentence(Number(v))}/>}
      {x.heads.length > 1 && <Choose label="用哪一組權重" value={String(head)} options={options(x.heads.map(h => h.label))} set={v => setHead(Number(v))}/>}
      {x.masks.length > 1 && <Choose label="遮罩" value={mask} options={x.masks.map(m => ({ id: m, label: MASK_LABEL[m] }))} set={v => setMask(v as Mask)}/>}
      <Choose label="從哪個位置看" value={String(at)} options={options(names.map((n, i) => `${i + 1}. ${n}`))} set={v => setRow(Number(v))}/></div>
    {view === 'one' ? <>
      <Table name="一個位置的注意力" caption={`「${names[at]}」的 query 是 ${vector(run.queries[at])}`} head={['看誰', 'key', '分數', `÷ √${wide}`, '權重', 'value']}
        rows={names.map((n, i) => [`${i + 1}. ${n}`, vector(run.keys[i]), num(look.scores[i]), look.seen[i] ? num(look.scaled[i]) : '遮住', look.seen[i] ? num(look.weights[i]) : '0', vector(run.values[i])])}/>
      <p className={styles.note} role="status" aria-live="polite">「{names[at]}」最注意{most}，權重 {num(top)}。輸出的第 1 個數是 {look.weights.map((w, i) => look.seen[i] ? `${num(w)} × ${factor(run.values[i][0])}` : '').filter(Boolean).join(' + ')} = <strong>{num(look.output[0])}</strong>，整個輸出是 {vector(look.output)}。{hidden > 0 && `有 ${hidden} 個位置被遮住，權重剛好是 0。`}</p>
    </> : <>
      <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="注意力權重"><table className={`${styles.table} ${styles.heat}`}>
        <caption>每列加起來是 1（粗框是選的列）</caption>
        <thead><tr><th scope="col">誰在看＼看誰</th>{names.map((n, i) => <th key={i} scope="col">{i + 1}. {n}</th>)}</tr></thead>
        <tbody>{run.looks.map((l, r) => <tr key={r}><th scope="row">{r + 1}. {names[r]}{r === at && <span className={base.srOnly}>（選的列）</span>}</th>{l.weights.map((w, c) => <td key={c} data-number data-best={r === at || undefined} style={{ '--heat': `${Math.round(w * 45)}%` } as React.CSSProperties}>{l.seen[c] ? num(w) : '遮住'}</td>)}</tr>)}</tbody></table></div>
      <p className={styles.note} role="status" aria-live="polite">「{names[at]}」最注意{most}，權重 <strong>{num(top)}</strong>。{hidden > 0 && `它有 ${hidden} 個位置被遮住，其餘的權重仍然加起來是 1。`}</p>
    </>}
  </ExplorerFrame>;
}
