'use client';

import { useId, type ReactElement } from 'react';
import { axisFor, shownNumber, type Axis } from '@/lib/ml/chart';
import { columnOf, type MlDataset } from '@/lib/ml/data';
import type { Activation, Labelled, NetSpec } from '@/lib/ml/net';
import { high, Legend, low, MARKERS, named, Plot, W } from './ml-parts';
import { regionPath } from './ml-plane';
import base from './curriculum.module.css';
import styles from './ml-explorer.module.css';

/* What the explorers of a small network share (ENG-DL1, ENG-DL2): its drawing, the plane it cuts, and a table of numbers. */
export const ACTIVATION_LABEL: Record<Activation, string> = { identity: '不彎（恆等）', step: '門檻', sigmoid: 'sigmoid', tanh: 'tanh', relu: 'ReLU', gelu: 'GELU' };
export const num = (v: number) => shownNumber(v, 2), factor = (v: number) => v < 0 ? `(${num(v)})` : num(v);
/** The weighted sum written out: 0.5 × 2 + (-1) × 1 + 0.5. */
export const sumOf = (weights: readonly number[], x: readonly number[], bias: number) => `${weights.map((w, j) => `${factor(w)} × ${factor(x[j])}`).join(' + ')} + ${factor(bias)}`;
export const Table = ({ name, caption = name, head, rows }: { name: string; caption?: string; head: string[]; /** An element: a cell that works its own number out. */ rows: (string | number | ReactElement)[][] }) => <div className={styles.tableWrap} data-tall={rows.length > 10 || undefined} tabIndex={0} role="region" aria-label={name}><table className={styles.table}>
  <caption>{caption}</caption><thead><tr>{head.map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>
  <tbody>{rows.map((r, i) => <tr key={i}>{r.map((v, j) => j ? <td key={j} data-number={typeof v === 'number' || undefined}>{typeof v === 'number' ? num(v) : v}</td> : <th key={j} scope="row">{v}</th>)}</tr>)}</tbody></table></div>;

const CELLS = 60;
/** The labelled rows on the plane of the two inputs, over where `says` gives each label. */
export function Cut({ columns, d, target, points, says, label, cells = CELLS, hollow }: { columns: readonly [string, string]; d: MlDataset; target: string; points: Labelled[]; says: (at: number[]) => number; label: string; /** Along each side; fewer while the answers still change. */ cells?: number; /** The rows drawn as outlines, and what they are. */ hollow?: { rows: ReadonlySet<number>; name: string } }) {
  const id = useId(), column = columnOf(d, target), names = column.type === 'category' ? column.values : [];
  const axis = (j: number): Axis => { const v = points.map(p => p.x[j]), a = low(v), b = high(v), pad = (b - a) / 4; return axisFor(a - pad, b + pad); };
  const ax = axis(0), ay = axis(1), middle = (a: Axis, i: number) => a.lo + (a.hi - a.lo) * (i + 0.5) / cells;
  const grid = Array.from({ length: cells }, (_, j) => Array.from({ length: cells }, (_, i) => says([middle(ax, i), middle(ay, j)])));
  return <>
    <Plot x={ax} y={ay} xName={named(columnOf(d, columns[0]))} yName={named(columnOf(d, columns[1]))} label={label}>{(px, py) => <>
      <defs><pattern id={id} patternUnits="userSpaceOnUse" width="7" height="7"><path d="M0 7L7 0" className={styles.hatch}/></pattern></defs>
      {[0, 1].map(k => { const path = regionPath(grid, k, ax, ay, px, py); return <g key={k}><path d={path} className={styles.region} data-series={k}/>{k > 0 && <path d={path} fill={`url(#${id})`}/>}</g>; })}
      {points.map((p, i) => <g key={i} className={styles.point} data-series={p.label} data-hollow={hollow?.rows.has(i) || undefined}>{MARKERS[p.label](px(p.x[0]), py(p.x[1]))}</g>)}</>}</Plot>
    <Legend label="標籤的圖例" items={names.map((name, kind) => ({ name: `${column.label}：${name}（${kind}）`, kind }))}/>
    <p className={base.muted}>底色是網路在那個位置的答案，點是資料表的列{hollow && `，空心的是${hollow.name}`}。</p>
  </>;
}

/** The neurons layer by layer with a number in each, and a line for every weight that is not 0; a second number goes below (a slope, once known). */
export function NetDrawing({ net, columns, below, about = '每一個的數字見下方表格' }: { net: NetSpec; columns: readonly (readonly number[])[]; below?: readonly (readonly (string | undefined)[])[]; about?: string }) {
  const H = Math.max(...columns.map(c => c.length)) * (below ? 74 : 62) + 30;
  const cx = (i: number) => 34 + (W - 68) * i / (columns.length - 1), cy = (i: number, j: number) => 22 + (H - 22) * (j + 0.5) / columns[i].length - (below ? 6 : 0);
  return <svg className={styles.chart} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`網路圖：${net.inputs.length} 個輸入，接著 ${net.layers.length} 層，各有 ${net.layers.map(l => l.bias.length).join('、')} 個神經元；${about}`}>
    {net.layers.map((l, i) => l.weights.map((row, to) => row.map((w, from) => w !== 0 && <line key={`${i}-${to}-${from}`} x1={cx(i)} y1={cy(i, from)} x2={cx(i + 1)} y2={cy(i + 1, to)} className={styles.wire} data-negative={w < 0 || undefined}/>)))}
    {columns.map((c, i) => <g key={i}><text x={cx(i)} y={14} textAnchor="middle" className={styles.name}>{i ? i === columns.length - 1 ? '輸出層' : `第 ${i} 層` : '輸入'}</text>
      {c.map((v, j) => <g key={j}><circle cx={cx(i)} cy={cy(i, j)} r={23} className={styles.unit}/><text x={cx(i)} y={cy(i, j) + 4} textAnchor="middle" className={styles.name}>{shownNumber(v)}</text>
        {below?.[i]?.[j] !== undefined && <text x={cx(i)} y={cy(i, j) + 37} textAnchor="middle" className={styles.slope}>{below[i][j]}</text>}</g>)}</g>)}
  </svg>;
}
