'use client';

import { useState } from 'react';
import { codeProducts, manyHeads, positionCode, withPositions, type Attended, type Mask } from '@/lib/ml/attend';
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
const VIEW_LABEL: Record<SelfAttentionView, string> = { one: '算一個位置', map: '整張熱圖', heads: '每個頭並排', positions: '位置編碼' };
const MASK_LABEL: Record<Mask, string> = { none: '不遮', causal: '只看自己和前面', padding: '不看補的位置' };
const options = (labels: readonly string[]) => labels.map((label, i) => ({ id: String(i), label }));
const vector = (v: readonly number[]) => `(${v.map(num).join(', ')})`;
/** Every token's shares, a row each. */
const Shares = ({ name, caption, names, looks, at }: { name: string; caption: string; names: readonly string[]; looks: Attended['looks']; at: number }) =>
  <div className={styles.tableWrap} tabIndex={0} role="region" aria-label={name}><table className={`${styles.table} ${styles.heat}`}>
    <caption>{caption}</caption>
    <thead><tr><th scope="col">誰在看＼看誰</th>{names.map((n, i) => <th key={i} scope="col">{i + 1}. {n}</th>)}</tr></thead>
    <tbody>{looks.map((l, r) => <tr key={r}><th scope="row">{r + 1}. {names[r]}{r === at && <span className={base.srOnly}>（選的列）</span>}</th>{l.weights.map((w, c) => <td key={c} data-number data-best={r === at || undefined} style={{ '--heat': `${Math.round(w * 45)}%` } as React.CSSProperties}>{l.seen[c] ? num(w) : '遮住'}</td>)}</tr>)}</tbody></table></div>;
/** Whom a look looks at most, all that share the largest weight. */
const mostOf = ({ weights }: Attended['looks'][number], names: readonly string[]) => { const top = Math.max(...weights); return { top, most: names.filter((_, i) => top - weights[i] < 1e-12).map(n => `「${n}」`).join('和') }; };

export function SelfAttentionExplorerView({ explorer: x }: { explorer: SelfAttentionExplorer }) {
  const [view, setView] = useState<SelfAttentionView>(x.views[0]), [sentence, setSentence] = useState(0), [head, setHead] = useState(0), [mask, setMask] = useState<Mask>(x.masks[0]), [row, setRow] = useState(0), [placed, setPlaced] = useState(false);
  const { tokens, real = tokens.length } = x.sentences[sentence], names = tokens.map(t => t.label), bare = tokens.map(t => t.vector), vectors = placed ? withPositions(bare) : bare, all = manyHeads(vectors, x.heads, mask, real, x.out), run = all.heads[head], at = Math.min(row, tokens.length - 1), look = run.looks[at];
  const restore = () => { setSentence(0); setHead(0); setMask(x.masks[0]); setRow(0); setPlaced(false); }, { top, most } = mostOf(look, names), hidden = look.seen.filter(s => !s).length, wide = run.keys[0].length;
  return <ExplorerFrame kind="self-attention" {...x} dataset={undefined} labels={VIEW_LABEL} view={view} setView={setView} restore={restore}>
    <div className={styles.controls}>
      {x.sentences.length > 1 && <Choose label="哪一句" value={String(sentence)} options={options(x.sentences.map(s => s.label))} set={v => setSentence(Number(v))}/>}
      {x.heads.length > 1 && (view === 'one' || view === 'map') && <Choose label="用哪一組權重" value={String(head)} options={options(x.heads.map(h => h.label))} set={v => setHead(Number(v))}/>}
      {x.positions && view !== 'positions' && <Choose label="位置編碼" value={placed ? 'added' : 'none'} options={[{ id: 'none', label: '不加' }, { id: 'added', label: '加上' }]} set={v => setPlaced(v === 'added')}/>}
      {x.masks.length > 1 && view !== 'positions' && <Choose label="遮罩" value={mask} options={x.masks.map(m => ({ id: m, label: MASK_LABEL[m] }))} set={v => setMask(v as Mask)}/>}
      <Choose label="從哪個位置看" value={String(at)} options={options(names.map((n, i) => `${i + 1}. ${n}`))} set={v => setRow(Number(v))}/></div>
    {view === 'one' ? <>
      <Table name="一個位置的注意力" caption={`「${names[at]}」的 query 是 ${vector(run.queries[at])}`} head={['看誰', 'key', '分數', `÷ √${wide}`, '權重', 'value']}
        rows={names.map((n, i) => [`${i + 1}. ${n}`, vector(run.keys[i]), num(look.scores[i]), look.seen[i] ? num(look.scaled[i]) : '遮住', look.seen[i] ? num(look.weights[i]) : '0', vector(run.values[i])])}/>
      <p className={styles.note} role="status" aria-live="polite">「{names[at]}」最注意{most}，權重 {num(top)}。輸出的第 1 個數是 {look.weights.map((w, i) => look.seen[i] ? `${num(w)} × ${factor(run.values[i][0])}` : '').filter(Boolean).join(' + ')} = <strong>{num(look.output[0])}</strong>，整個輸出是 {vector(look.output)}。{hidden > 0 && `有 ${hidden} 個位置被遮住，權重剛好是 0。`}</p>
    </> : view === 'map' ? <>
      <Shares name="注意力權重" caption="每列加起來是 1（粗框是選的列）" names={names} looks={run.looks} at={at}/>
      <p className={styles.note} role="status" aria-live="polite">「{names[at]}」最注意{most}，權重 <strong>{num(top)}</strong>。{hidden > 0 && `它有 ${hidden} 個位置被遮住，其餘的權重仍然加起來是 1。`}</p>
    </> : view === 'heads' ? <Heads x={x} all={all} names={names} at={at} wide={vectors[0].length}/> : <Positions vectors={bare} names={names} at={at}/>}
  </ExplorerFrame>;
}

// ---- every head side by side ----------------------------------------------------------------------------------------
function Heads({ x, all, names, at, wide }: { x: SelfAttentionExplorer; all: ReturnType<typeof manyHeads>; names: readonly string[]; at: number; wide: number }) {
  const n = names.length, h = all.heads.length, asks = all.heads[0].queries[0].length, gives = all.heads[0].values[0].length;
  return <>
    <div className={styles.panes}>{all.heads.map((a, i) => <Shares key={i} name={x.heads[i].label} caption={`第 ${i + 1} 個頭：${x.heads[i].label}（每列加起來是 1）`} names={names} looks={a.looks} at={at}/>)}</div>
    <Table name="形狀" caption="每一步的形狀" head={['步驟', '形狀', '意思']} rows={[
      ['輸入', `${n} × ${wide}`, '幾個字 × 每個字幾個數字'], ['query、key', `${h} × ${n} × ${asks}`, '幾個頭 × 幾個字 × 每個頭分到幾個數字'], ['value', `${h} × ${n} × ${gives}`, '同上'],
      ['分數、權重', `${h} × ${n} × ${n}`, '每個頭各有一張熱圖'], ['每個頭的輸出', `${h} × ${n} × ${gives}`, '照權重混合 value'], ['接起來', `${n} × ${h * gives}`, '同一個字的輸出排成一排'], ...x.out ? [['乘上輸出矩陣', `${n} × ${wide}`, '把各個頭混合，回到輸入的形狀']] : []]}/>
    <p className={styles.note} role="status" aria-live="polite">{all.heads.map((a, i) => { const { top, most } = mostOf(a.looks[at], names); return `第 ${i + 1} 個頭裡，「${names[at]}」最注意${most}，權重 ${num(top)}。`; }).join('')}接起來是 <strong>{vector(all.joined[at])}</strong>{x.out ? <>，乘上輸出矩陣是 <strong>{vector(all.output[at])}</strong></> : ''}。</p>
  </>;
}

// ---- the sine codes --------------------------------------------------------------------------------------------------
function Positions({ vectors, names, at }: { vectors: readonly (readonly number[])[]; names: readonly string[]; at: number }) {
  const wide = vectors[0].length, codes = names.map((_, p) => positionCode(p, wide)), products = codeProducts(names.length, wide), placed = withPositions(vectors);
  return <>
    <Table name="位置編碼" caption="第幾個字，加上哪幾個數字（位置從 0 開始）" head={['字', '位置', ...codes[0].map((_, i) => `第 ${i + 1} 個數`)]} rows={names.map((n, p) => [`${p + 1}. ${n}${p === at ? ' ●' : ''}`, `${p}`, ...codes[p].map(num)])}/>
    <Table name="位置編碼的內積" caption="任兩個位置的編碼做內積：只看相隔幾個字" head={['位置', ...names.map((_, p) => `${p}`)]} rows={products.map((r, p) => [`${p}`, ...r.map(num)])}/>
    <p className={styles.note} role="status" aria-live="polite">「{names[at]}」在位置 {at}：{vector(vectors[at])} 加上編碼 {vector(codes[at])} 是 <strong>{vector(placed[at])}</strong>。</p>
  </>;
}
