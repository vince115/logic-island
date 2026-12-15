'use client';

import { useMemo, useState } from 'react';
import { coveredAt, featureMap, fitProblems, MAX_PADDING, MAX_STRIDE, missed, outputSide, pooled, products, stacked, type Grid, type Slide } from '@/lib/ml/conv';
import type { ConvExplorer, ConvView } from '@/lib/ml/vision';
import { Choose, ExplorerFrame, Range } from './ml-parts';
import { factor, num, Table } from './net-parts';
import base from './curriculum.module.css';
import styles from './ml-explorer.module.css';

/*
 * ENG-DL5 (docs/curriculum/DL5A_CONVOLUTION_ENGINE.md §2.1): a kernel slid over a small picture, pooling, and a stack of
 * layers. Every number is worked out here by src/lib/ml/conv.ts. The pictures are tables: a number in every cell, and a
 * frame around those the kernel covers, so nothing is told by colour alone.
 */
const VIEW_LABEL: Record<ConvView, string> = { slide: '滑動', pool: '池化', stack: '疊起來' };
const CHOSEN = ' ●';
const places = (n: number, what: string) => Array.from({ length: n }, (_, i) => ({ id: String(i), label: `第 ${i + 1} ${what}` }));
const numbered = (n: number) => Array.from({ length: n }, (_, i) => `${i + 1}`);
/** Numbers as cells: the larger a positive one, the deeper its tint, so that a stroke can be seen; those that `on` picks are framed, and say so to a screen reader. */
function Cells({ name, caption = name, g, rows = numbered(g.length), columns = numbered(g[0].length), on = () => false, what }: { name: string; caption?: string; g: Grid; rows?: string[]; columns?: string[]; on?: (row: number, column: number) => boolean; what?: string }) {
  const most = Math.max(...g.flat());
  return <div className={styles.tableWrap} tabIndex={0} role="region" aria-label={name}><table className={`${styles.table} ${styles.heat}`}>
    <caption>{caption}</caption><thead><tr>{['列＼欄', ...columns].map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>
    <tbody>{g.map((row, r) => <tr key={r}><th scope="row">{rows[r]}</th>{row.map((v, c) => <td key={c} data-number data-best={on(r, c) || undefined} style={{ '--heat': `${most > 0 && v > 0 ? Math.round(v / most * 45) : 0}%` } as React.CSSProperties}>{num(v)}{on(r, c) && <span className={base.srOnly}>（{what}）</span>}</td>)}</tr>)}</tbody></table></div>;
}

export function ConvExplorerView({ explorer: x }: { explorer: ConvExplorer }) {
  const [view, setView] = useState<ConvView>(x.views[0]);
  return <ExplorerFrame kind="conv" {...x} dataset={undefined} labels={VIEW_LABEL} view={view} setView={setView} restore={() => {}}>
    {view === 'slide' ? <SlideView x={x} start={x.start!}/> : view === 'pool' ? <PoolView x={x}/> : <StackView x={x}/>}
  </ExplorerFrame>;
}
const Picture = ({ x, at, set }: { x: ConvExplorer; at: number; set: (i: number) => void }) => x.pictures.length > 1 ? <Choose label="用哪張圖" value={String(at)} options={x.pictures.map((p, i) => ({ id: String(i), label: p.label }))} set={v => set(Number(v))}/> : null;

/** A row or column of the padded picture: its number, or which ring of 0 it is and on which side. */
const edge = (i: number, n: number, before: string, after: string) => i < 0 ? `補${before}${-i}` : i >= n ? `補${after}${i - n + 1}` : `${i + 1}`;

// ---- one cell of the output -----------------------------------------------------------------------------------------
function SlideView({ x, start }: { x: ConvExplorer; start: NonNullable<ConvExplorer['start']> }) {
  const [picture, setPicture] = useState(0), [kernel, setKernel] = useState(0), [stride, setStride] = useState(start.stride), [padding, setPadding] = useState(start.padding), [row, setRow] = useState(0), [column, setColumn] = useState(0);
  const g = x.pictures[picture].cells, k = x.kernels[kernel].cells, slide: Slide = { size: k.length, stride, padding }, fits = !fitProblems(g, slide).length;
  const controls = <div className={styles.controls}>
    <Picture x={x} at={picture} set={setPicture}/>
    {x.kernels.length > 1 && <Choose label="用哪個卷積核" value={String(kernel)} options={x.kernels.map((n, i) => ({ id: String(i), label: n.label }))} set={v => setKernel(Number(v))}/>}
    <Range label="stride（一次走幾格）" shown={String(stride)} min={1} max={MAX_STRIDE} value={stride} set={setStride}/>
    <Range label="padding（外圍補幾圈 0）" shown={String(padding)} min={0} max={MAX_PADDING} value={padding} set={setPadding}/></div>;
  if (!fits) return <>{controls}<p className={styles.note} role="status" aria-live="polite">這張圖放不下這個卷積核。</p></>;
  const map = featureMap(g, k, slide), [high, wide] = [map.length, map[0].length], r = Math.min(row, high - 1), c = Math.min(column, wide - 1);
  const covered = coveredAt(g, slide, r, c), parts = products(covered, k);
  const padded = Array.from({ length: g.length + 2 * padding }, (_, i) => i - padding), across = Array.from({ length: g[0].length + 2 * padding }, (_, j) => j - padding), inside = (a: number, b: number) => a >= 0 && a < g.length && b >= 0 && b < g[0].length;
  const [rows, columns] = [missed(g.length, slide), missed(g[0].length, slide)], list = (a: string[], b: string[]) => [a.length && `${a.join('、')}列`, b.length && `${b.join('、')}欄`].filter(Boolean).join('、');
  const data = list(rows.picture.length ? [`第 ${rows.picture.map(i => i + 1).join('、')} `] : [], columns.picture.length ? [`第 ${columns.picture.map(i => i + 1).join('、')} `] : []);
  const zeros = list(rows.padding.map(i => `「${edge(i, g.length, '上', '下')}」`), columns.padding.map(i => `「${edge(i, g[0].length, '左', '右')}」`));
  return <>
    {controls}
    <div className={styles.controls}><Choose label="輸出的列" value={String(r)} options={places(high, '列')} set={v => setRow(Number(v))}/><Choose label="輸出的欄" value={String(c)} options={places(wide, '欄')} set={v => setColumn(Number(v))}/></div>
    <Cells name="圖" caption={`圖${padding ? `，外圍補了 ${padding} 圈 0` : ''}（粗框是卷積核現在蓋住的格子）`} g={padded.map(i => across.map(j => inside(i, j) ? g[i][j] : 0))} rows={padded.map(i => edge(i, g.length, '上', '下'))} columns={across.map(j => edge(j, g[0].length, '左', '右'))} on={(a, b) => covered.some(v => v.row === padded[a] && v.column === across[b])} what="蓋住"/>
    <Cells name="卷積核" g={k}/>
    <Cells name="特徵圖" caption={`特徵圖：${high} 列、${wide} 欄（粗框是選的那一格）`} g={map} on={(a, b) => a === r && b === c} what="選的格子"/>
    <p className={styles.note} role="status" aria-live="polite">第 {r + 1} 列第 {c + 1} 欄：{covered.map((v, i) => `${factor(v.value)} × ${factor(k.flat()[i])}`).join(' + ')} = <strong>{num(parts.reduce((a, b) => a + b, 0))}</strong>。
      輸出的列數是 ⌊({g.length} + 2 × {padding} − {k.length}) ÷ {stride}⌋ + 1 = {high}，欄數是 ⌊({g[0].length} + 2 × {padding} − {k.length}) ÷ {stride}⌋ + 1 = {wide}。{data ? `原圖的${data}從來沒有被蓋到，這些數字漏掉了。` : '原圖的每一格都蓋到了。'}{zeros && `補上去的 0 有${zeros}沒蓋到${data ? '。' : '，不影響原圖。'}`}</p>
  </>;
}

// ---- pooling -------------------------------------------------------------------------------------------------------
function PoolView({ x }: { x: ConvExplorer }) {
  const [picture, setPicture] = useState(0), [size, setSize] = useState(2), [stride, setStride] = useState(2), [row, setRow] = useState(0), [column, setColumn] = useState(0);
  const g = x.pictures[picture].cells, slide = { size, stride, padding: 0 }, most = useMemo(() => pooled(g, 'max', { size, stride }), [g, size, stride]), mean = useMemo(() => pooled(g, 'average', { size, stride }), [g, size, stride]);
  const r = Math.min(row, most.length - 1), c = Math.min(column, most[0].length - 1), covered = coveredAt(g, slide, r, c), chosen = (a: number, b: number) => a === r && b === c;
  return <>
    <div className={styles.controls}><Picture x={x} at={picture} set={setPicture}/>
      <Range label="窗格大小" shown={`${size} × ${size}`} min={2} max={3} value={size} set={setSize}/><Range label="stride（一次走幾格）" shown={String(stride)} min={1} max={MAX_STRIDE} value={stride} set={setStride}/>
      <Choose label="輸出的列" value={String(r)} options={places(most.length, '列')} set={v => setRow(Number(v))}/><Choose label="輸出的欄" value={String(c)} options={places(most[0].length, '欄')} set={v => setColumn(Number(v))}/></div>
    <Cells name="圖" caption="圖（粗框是窗格現在蓋住的格子）" g={g} on={(a, b) => covered.some(v => v.row === a && v.column === b)} what="蓋住"/>
    <div className={styles.panes}><Cells name="最大池化" g={most} on={chosen} what="選的格子"/><Cells name="平均池化" g={mean} on={chosen} what="選的格子"/></div>
    <p className={styles.note} role="status" aria-live="polite">窗格裡是 {covered.map(v => num(v.value)).join('、')}：最大的是 <strong>{num(most[r][c])}</strong>，平均是 <strong>{num(mean[r][c])}</strong>。{g.length * g[0].length} 格變成 {most.length * most[0].length} 格，池化沒有要學的參數。</p>
  </>;
}

// ---- a stack -------------------------------------------------------------------------------------------------------
function StackView({ x }: { x: ConvExplorer }) {
  const [at, setAt] = useState(0), { side, layers } = x.stacks[at], [chosen, setChosen] = useState(layers.length - 1), runs = stacked(side, layers), n = Math.min(chosen, layers.length - 1), run = runs[n];
  return <>
    <div className={styles.controls}>{x.stacks.length > 1 && <Choose label="疊法" value={String(at)} options={x.stacks.map((s, i) => ({ id: String(i), label: s.label }))} set={v => { setAt(Number(v)); setChosen(x.stacks[Number(v)].layers.length - 1); }}/>}
      <Choose label="看哪一層" value={String(n)} options={places(layers.length, '層')} set={v => setChosen(Number(v))}/></div>
    <Table name="每一層的輸出與感受野" caption={`輸入是 ${side} × ${side}（● 是選的那一層）`} head={['層', '種類', '大小', 'stride', 'padding', '輸出', '感受野']}
      rows={layers.map((l, i) => [`第 ${i + 1} 層${i === n ? CHOSEN : ''}`, l.kind === 'conv' ? '卷積' : '池化', `${l.size} × ${l.size}`, `${l.stride}`, `${l.padding}`, `${runs[i].side} × ${runs[i].side}`, `${runs[i].sees} × ${runs[i].sees}`])}/>
    <p className={styles.note} role="status" aria-live="polite">第 {n + 1} 層的輸出是 {run.side} × {run.side}：它從 {n ? `${runs[n - 1].side} × ${runs[n - 1].side}` : `${side} × ${side}`} 來，⌊({n ? runs[n - 1].side : side} + 2 × {layers[n].padding} − {layers[n].size}) ÷ {layers[n].stride}⌋ + 1 = {outputSide(n ? runs[n - 1].side : side, layers[n])}。
      一格看得到原圖 <strong>{run.sees} × {run.sees}</strong> 格{run.sees > side ? '，比原圖還大，中間的格子看得到整張圖' : ''}。</p>
  </>;
}
