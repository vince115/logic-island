'use client';

import { useState } from 'react';
import { axisFor, shownNumber } from '@/lib/ml/chart';
import type { WindowExplorer, WindowView } from '@/lib/ml/sequential';
import { cutWindows, splitWindows, type SplitSpec, type WindowSpec } from '@/lib/ml/windows';
import { Choose, ExplorerFrame, high, Legend, low, MARKERS, Plot, polyline, Seed } from './ml-parts';
import { Table } from './net-parts';
import styles from './ml-explorer.module.css';

/*
 * ENG-DL7 (docs/curriculum/DL6A_TRANSFER_WINDOWS_ENGINE.md §2.2): a series cut into examples, and what a split lets the
 * validation examples share with the training ones. An answer that leaks and an input out of the past are two numbers.
 */
const VIEW_LABEL: Record<WindowView, string> = { cut: '切成一筆一筆', split: '訓練和驗證怎麼分' };
interface Picks extends WindowSpec { at: number; /** random, or the gap of a split by time. */ way: string; seed: number }
const atFirst = (x: WindowExplorer): Picks => ({ size: x.sizes[0], ahead: x.aheads[0], stride: x.strides[0], at: 0, way: 'random', seed: x.split?.seed ?? 0 });

export function WindowExplorerView({ explorer: x }: { explorer: WindowExplorer }) {
  const [view, setView] = useState<WindowView>(x.views[0]), [picks, setPicks] = useState(() => atFirst(x)), set = (some: Partial<Picks>) => setPicks(old => ({ ...old, ...some })), { step } = x.series;
  const choose = (label: string, list: readonly number[], value: number, shown: (v: number) => string, put: (v: number) => void) => list.length > 1 && <Choose label={label} value={String(value)} options={list.map(v => ({ id: String(v), label: shown(v) }))} set={v => put(Number(v))}/>;
  const props = { x, picks, set };
  return <ExplorerFrame kind="window" {...x} dataset={undefined} labels={VIEW_LABEL} view={view} setView={setView} restore={() => setPicks(atFirst(x))}>
    <div className={styles.controls}>{choose('輸入看多長', x.sizes, picks.size, v => `${v} ${step}`, size => set({ size }))}{choose('往後猜多久', x.aheads, picks.ahead, v => `${v} ${step}`, ahead => set({ ahead }))}{choose('每一筆往後移', x.strides, picks.stride, v => `${v} ${step}`, stride => set({ stride }))}</div>
    {view === 'cut' ? <CutView {...props}/> : <SplitView {...props}/>}
  </ExplorerFrame>;
}
interface ViewProps { x: WindowExplorer; picks: Picks; set: (some: Partial<Picks>) => void }
/** Places from 0, told from 1. */
const span = (from: number, count: number, step: string) => count === 1 ? `第 ${from + 1} ${step}` : `第 ${from + 1}～${from + count} ${step}`;
/** The line of the series, with a marker of some kind at some places. */
function Series({ x, kinds, label }: { x: WindowExplorer; kinds: (number | undefined)[]; label: string }) {
  const { series } = x, points = series.values.map((y, i) => ({ x: i + 1, y }));
  return <Plot x={axisFor(1, points.length)} y={axisFor(low(series.values), high(series.values))} xName={`第幾${series.step}`} yName={`${series.label}（${series.unit}）`} label={label}>{(px, py) => <>
    <polyline points={polyline(points, px, py)} className={styles.sample}/>
    {points.map((p, i) => kinds[i] === undefined ? null : <g key={i} className={styles.point} data-series={kinds[i]}>{MARKERS[kinds[i]!](px(p.x), py(p.y))}</g>)}</>}</Plot>;
}

function CutView({ x, picks, set }: ViewProps) {
  const { series } = x, { step, values } = series, all = cutWindows(values.length, picks), at = Math.min(picks.at, all.length - 1), w = all[at], { size, ahead } = picks, shown = (from: number, count: number) => values.slice(from, from + count).map(v => shownNumber(v)).join('、');
  return <>
    <div className={styles.controls}><Choose label="看哪一筆" value={String(at)} options={all.map((_, i) => ({ id: String(i), label: `第 ${i + 1} 筆` }))} set={v => set({ at: Number(v) })}/></div>
    <Series x={x} kinds={values.map((_, i) => i >= w.from && i < w.answer ? 0 : i >= w.answer && i < w.answer + ahead ? 1 : undefined)} label={`${series.label}，共 ${values.length} ${step}；第 ${at + 1} 筆的輸入是${span(w.from, size, step)}，答案是${span(w.answer, ahead, step)}`}/>
    <Legend label="標記的圖例" items={[{ name: '這一筆的輸入', kind: 0 }, { name: '這一筆的答案', kind: 1 }]}/>
    <Table name={`第 ${at + 1} 筆`} head={['部分', '哪幾個', `${series.label}（${series.unit}）`]} rows={[['輸入', span(w.from, size, step), shown(w.from, size)], ['答案', span(w.answer, ahead, step), shown(w.answer, ahead)]]}/>
    <p className={styles.note} role="status" aria-live="polite">{values.length} {step}的資料切成 <strong>{all.length}</strong> 筆。第 {at + 1} 筆：看{span(w.from, size, step)}，猜{span(w.answer, ahead, step)}。</p>
  </>;
}

function SplitView({ x, picks, set }: ViewProps) {
  const { series, split } = x, { values, step } = series, { share, gaps } = split!, { size, ahead, way } = picks, spec: SplitSpec = way === 'random' ? { way, share, seed: picks.seed } : { way: 'time', share, gap: Number(way) };
  const all = cutWindows(values.length, picks), s = splitWindows(values.length, picks, spec), asked = values.map((_, p) => all.some((w, i) => s.parts[i] === 'held' && p >= w.answer && p < w.answer + ahead));
  return <>
    <div className={styles.controls}><Choose label="怎麼分" value={way} options={[{ id: 'random', label: '隨機抽' }, ...gaps.map(g => ({ id: String(g), label: g ? `照時間，再空 ${g} ${step}` : '照時間' }))]} set={v => set({ way: v })}/>
      {way === 'random' && <Seed label="亂數種子" seed={picks.seed} set={seed => set({ seed })}/>}</div>
    <Series x={x} kinds={values.map((_, p) => asked[p] ? s.seen[p] ? 2 : 1 : s.seen[p] ? 0 : undefined)} label={`訓練看過的數字、驗證要猜的答案；有 ${s.leaked} 筆驗證的答案在訓練時看過`}/>
    <Legend label="標記的圖例" items={[{ name: '訓練看過的數字', kind: 0 }, { name: '驗證的答案，訓練沒看過', kind: 1 }, { name: '驗證的答案，訓練看過了', kind: 2 }]}/>
    <div className={styles.note} role="status" aria-live="polite">
      <p>訓練 <strong>{s.train}</strong> 筆，驗證 <strong>{s.held}</strong> 筆{s.unused > 0 && <>，另外 <strong>{s.unused}</strong> 筆兩邊都不用</>}。</p>
      <p>答案洩漏：<strong>{s.leaked}</strong> 筆驗證的答案，訓練時已經看過。{s.leaked ? '這幾筆考不出模型會不會猜新的數字。' : '驗證的答案都是新的。'}</p>
      <p>輸入用到訓練看過的數字：<strong>{s.past}</strong> 筆。這不是問題，真的拿來用時，過去的數字本來就看得到。</p></div>
    <Table name="驗證的每一筆" head={['筆', '輸入', '答案', '答案洩漏', '輸入用到訓練看過的']} rows={all.flatMap((w, i) => s.parts[i] === 'held' ? [[`第 ${i + 1} 筆`, span(w.from, size, step), span(w.answer, ahead, step), s.leaks[i] ? '有' : '沒有', s.reaches[i] ? '有' : '沒有']] : [])}/>
  </>;
}
