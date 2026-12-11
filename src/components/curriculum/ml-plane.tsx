'use client';

import { useId, useMemo, useState } from 'react';
import { axisFor, type Axis } from '@/lib/ml/chart';
import { columnIndex, columnOf, decimalsOf, rowsOf, shownCell, type MlColumn, type MlDataset } from '@/lib/ml/data';
import { PARTS, type Part, type Split } from '@/lib/ml/prep';
import { median, numbers } from '@/lib/ml/stats';
import { roundTo } from '@/lib/ml/strict';
import { high, Legend, low, MARKERS, named, Plot, Range, type Place } from './ml-parts';
import base from './curriculum.module.css';
import styles from './ml-explorer.module.css';

/* The plane of two features that a classifier (ME2) or a tree (ME3) cuts into classes, with the dataset's rows on it. */
export const planeAxes = (d: MlDataset, features: readonly string[]): [Axis, Axis] => {
  const [x, y] = features.map(f => { const v = numbers(d, f); return axisFor(low(v), high(v)); });
  return [x, y];
};
/** The cells of one class, each run along a row as one rectangle of a single path. */
export function regionPath(grid: number[][], k: number, x: Axis, y: Axis, px: Place, py: Place): string {
  const n = grid.length, at = (a: Axis, i: number) => a.lo + (a.hi - a.lo) * i / n, out: string[] = [];
  grid.forEach((row, j) => {
    for (let i = 0; i < n; i++) if (row[i] === k) {
      const from = i;
      while (i + 1 < n && row[i + 1] === k) i++;
      out.push(`M${px(at(x, from))} ${py(at(y, j))}H${px(at(x, i + 1))}V${py(at(y, j + 1))}H${px(at(x, from))}Z`);
    }
  });
  return out.join('');
}
/** What is trained: anything with two features, a category target and a split. `regions` gives the class of each cell, row 0 at the bottom. */
export interface Planar { spec: { features: string[]; target: string }; classes: string[]; split: Split }
export function Plane<T extends Planar>({ dataset, model, regions, label, over }: { dataset: MlDataset; model: T; regions: (model: T, x: Axis, y: Axis) => number[][]; label: string; over?: (px: Place, py: Place) => React.ReactNode }) {
  const id = useId(), { spec, classes, split } = model, { x, y, grid } = useMemo(() => { const [x, y] = planeAxes(dataset, model.spec.features); return { x, y, grid: regions(model, x, y) }; }, [dataset, model, regions]);
  const [cx, cy] = spec.features.map(f => columnOf(dataset, f)), [ax, ay, at] = [spec.features[0], spec.features[1], spec.target].map(f => columnIndex(dataset, f)), hollow = (p: Part) => p !== 'train', rows = rowsOf(dataset);
  const points = PARTS.flatMap(p => split[p].map(row => ({ row, part: p, x: rows[row][ax] as number, y: rows[row][ay] as number, k: classes.indexOf(rows[row][at] as string) })));
  return <>
    <Plot x={x} y={y} xName={named(cx)} yName={named(cy)} label={label}>{(px, py) => <>
      <defs>
        <pattern id={`${id}-1`} patternUnits="userSpaceOnUse" width="7" height="7"><path d="M0 7L7 0" className={styles.hatch}/></pattern>
        <pattern id={`${id}-2`} patternUnits="userSpaceOnUse" width="7" height="7"><circle cx="3.5" cy="3.5" r="1" className={styles.dots}/></pattern>
      </defs>
      {classes.map((name, k) => { const path = regionPath(grid, k, x, y, px, py); return <g key={name}><path d={path} className={styles.region} data-series={k}/>{k > 0 && <path d={path} fill={`url(#${id}-${k})`}/>}</g>; })}
      {points.map(p => <g key={p.row} className={styles.point} data-series={p.k} data-hollow={hollow(p.part) || undefined}>{MARKERS[p.k](px(p.x), py(p.y))}</g>)}
      {over?.(px, py)}</>}</Plot>
    <Legend label="類別的圖例" items={classes.map((name, kind) => ({ name, kind }))}/>
    <p className={base.muted}>底色是模型在那個位置會說的類別。實心的點是訓練集，空心的點沒有用來訓練。</p>
  </>;
}
/** A star where the learner's own point is. */
export const Star = ({ x, y }: { x: number; y: number }) => <polygon points={[[0, -8], [2.5, -2.5], [8, 0], [2.5, 2.5], [0, 8], [-2.5, 2.5], [-8, 0], [-2.5, -2.5]].map(([a, b]) => `${x + a},${y + b}`).join(' ')} className={styles.target}/>;

/** A value on a column's own grid, so that every value the table can hold can be chosen. */
const onGrid = (c: MlColumn, v: number) => roundTo(v, decimalsOf(c));
/** The learner's own point: a value of each feature, at first the lesson's or the medians. */
export function usePoint(d: MlDataset, features: readonly string[], start?: Record<string, number>) {
  const columns = features.map(f => columnOf(d, f)), [at, setAt] = useState(() => columns.map(c => onGrid(c, start?.[c.id] ?? median(numbers(d, c.id)))));
  return { columns, at, move: (j: number) => (v: number) => setAt(old => old.map((o, i) => i === j ? onGrid(columns[j], v) : o)) };
}
export function PointControls({ dataset, point: { columns, at, move } }: { dataset: MlDataset; point: ReturnType<typeof usePoint> }) {
  return <div className={styles.controls}>{columns.map((c, j) => { const v = numbers(dataset, c.id), a = axisFor(low(v), high(v)); return <Range key={c.id} label={`要分類的${c.label}`} shown={`${shownCell(c, at[j])}${c.type === 'number' && c.unit ? ` ${c.unit}` : ''}`} min={a.lo} max={a.hi} step={1 / [1, 10, 100, 1000, 1e4, 1e5, 1e6][decimalsOf(c)]} value={at[j]} set={move(j)}/>; })}</div>;
}
