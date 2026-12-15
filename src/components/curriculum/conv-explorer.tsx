'use client';

import { useMemo, useState } from 'react';
import { coveredAt, featureMap, fitProblems, leftOver, MAX_PADDING, MAX_STRIDE, outputSide, pooled, products, stacked, type Grid, type Slide } from '@/lib/ml/conv';
import type { ConvExplorer, ConvView } from '@/lib/ml/vision';
import { Choose, ExplorerFrame, Range } from './ml-parts';
import { factor, num, Table } from './net-parts';
import styles from './ml-explorer.module.css';

/*
 * ENG-DL5 (docs/curriculum/DL5A_CONVOLUTION_ENGINE.md §2.1): a kernel slid over a small picture, pooling, and a stack of
 * layers. Every number is worked out here by src/lib/ml/conv.ts. The pictures are tables: a number in every cell, and a
 * sign beside those the kernel covers, so nothing is told by colour alone.
 */
const VIEW_LABEL: Record<ConvView, string> = { slide: '滑動', pool: '池化', stack: '疊起來' };
const COVERED = ' ◆', CHOSEN = ' ●';
const places = (n: number, what: string) => Array.from({ length: n }, (_, i) => ({ id: String(i), label: `第 ${i + 1} ${what}` }));
const heads = (corner: string, n: number) => [corner, ...Array.from({ length: n }, (_, i) => `${i + 1}`)];
const gridRows = (g: Grid, mark: (r: number, c: number) => string = () => '') => g.map((row, r) => [`${r + 1}`, ...row.map((v, c) => `${num(v)}${mark(r, c)}`)]);

export function ConvExplorerView({ explorer: x }: { explorer: ConvExplorer }) {
  const [view, setView] = useState<ConvView>(x.views[0]);
  return <ExplorerFrame kind="conv" {...x} dataset={undefined} labels={VIEW_LABEL} view={view} setView={setView} restore={() => {}}>
    {view === 'slide' ? <SlideView x={x} start={x.start!}/> : view === 'pool' ? <PoolView x={x}/> : <StackView x={x}/>}
  </ExplorerFrame>;
}
const Picture = ({ x, at, set }: { x: ConvExplorer; at: number; set: (i: number) => void }) => x.pictures.length > 1 ? <Choose label="用哪張圖" value={String(at)} options={x.pictures.map((p, i) => ({ id: String(i), label: p.label }))} set={v => set(Number(v))}/> : null;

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
  const covered = coveredAt(g, slide, r, c), parts = products(covered, k), isCovered = (a: number, b: number) => covered.some(v => v.row === a && v.column === b);
  const padded = Array.from({ length: g.length + 2 * padding }, (_, i) => i - padding), across = Array.from({ length: g[0].length + 2 * padding }, (_, j) => j - padding), inside = (a: number, b: number) => a >= 0 && a < g.length && b >= 0 && b < g[0].length;
  const [below, right] = [leftOver(g.length, slide), leftOver(g[0].length, slide)], left = [below && `最下面 ${below} 列`, right && `最右邊 ${right} 欄`].filter(Boolean).join('、');
  return <>
    {controls}
    <div className={styles.controls}><Choose label="輸出的列" value={String(r)} options={places(high, '列')} set={v => setRow(Number(v))}/><Choose label="輸出的欄" value={String(c)} options={places(wide, '欄')} set={v => setColumn(Number(v))}/></div>
    <Table name="圖" caption={`圖${padding ? `，外圍補了 ${padding} 圈 0` : ''}（◆ 是卷積核現在蓋住的格子）`} head={['列＼欄', ...across.map(j => j < 0 || j >= g[0].length ? `補${j < 0 ? '左' : '右'}${j < 0 ? -j : j - g[0].length + 1}` : `${j + 1}`)]}
      rows={padded.map(i => [i < 0 ? `補上${-i}` : i >= g.length ? `補下${i - g.length + 1}` : `${i + 1}`, ...across.map(j => `${inside(i, j) ? num(g[i][j]) : '0'}${isCovered(i, j) ? COVERED : ''}`)])}/>
    <Table name="卷積核" head={heads('列＼欄', k.length)} rows={gridRows(k)}/>
    <Table name="特徵圖" caption={`特徵圖：${high} 列、${wide} 欄（● 是選的那一格）`} head={heads('列＼欄', wide)} rows={gridRows(map, (a, b) => a === r && b === c ? CHOSEN : '')}/>
    <p className={styles.note} role="status" aria-live="polite">第 {r + 1} 列第 {c + 1} 欄：{covered.map((v, i) => `${factor(v.value)} × ${factor(k.flat()[i])}`).join(' + ')} = <strong>{num(parts.reduce((a, b) => a + b, 0))}</strong>。
      輸出的列數是 ⌊({g.length} + 2 × {padding} − {k.length}) ÷ {stride}⌋ + 1 = {high}，欄數是 ⌊({g[0].length} + 2 × {padding} − {k.length}) ÷ {stride}⌋ + 1 = {wide}。{left && `補完之後，${left}沒有被蓋到過。`}</p>
  </>;
}

// ---- pooling -------------------------------------------------------------------------------------------------------
function PoolView({ x }: { x: ConvExplorer }) {
  const [picture, setPicture] = useState(0), [size, setSize] = useState(2), [stride, setStride] = useState(2), [row, setRow] = useState(0), [column, setColumn] = useState(0);
  const g = x.pictures[picture].cells, slide = { size, stride, padding: 0 }, most = useMemo(() => pooled(g, 'max', { size, stride }), [g, size, stride]), mean = useMemo(() => pooled(g, 'average', { size, stride }), [g, size, stride]);
  const r = Math.min(row, most.length - 1), c = Math.min(column, most[0].length - 1), covered = coveredAt(g, slide, r, c), mark = (a: number, b: number) => a === r && b === c ? CHOSEN : '';
  return <>
    <div className={styles.controls}><Picture x={x} at={picture} set={setPicture}/>
      <Range label="窗格大小" shown={`${size} × ${size}`} min={2} max={3} value={size} set={setSize}/><Range label="stride（一次走幾格）" shown={String(stride)} min={1} max={MAX_STRIDE} value={stride} set={setStride}/>
      <Choose label="輸出的列" value={String(r)} options={places(most.length, '列')} set={v => setRow(Number(v))}/><Choose label="輸出的欄" value={String(c)} options={places(most[0].length, '欄')} set={v => setColumn(Number(v))}/></div>
    <Table name="圖" caption="圖（◆ 是窗格現在蓋住的格子）" head={heads('列＼欄', g[0].length)} rows={gridRows(g, (a, b) => covered.some(v => v.row === a && v.column === b) ? COVERED : '')}/>
    <div className={styles.panes}><Table name="最大池化" head={heads('列＼欄', most[0].length)} rows={gridRows(most, mark)}/><Table name="平均池化" head={heads('列＼欄', mean[0].length)} rows={gridRows(mean, mark)}/></div>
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
