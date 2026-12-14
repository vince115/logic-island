'use client';

import { useMemo, useState } from 'react';
import { axisFor, shownNumber } from '@/lib/ml/chart';
import { columnOf, type MlDataset } from '@/lib/ml/data';
import { duel, judge, type Duel, type Real } from '@/lib/ml/gan';
import { ganSpec, LAST, lastLosses, madeBy, reached, realsOf, SHOWN, type DuelExplorer, type DuelView } from '@/lib/ml/generate';
import { thinned } from '@/lib/ml/learn';
import { Choose, ExplorerFrame, high, Legend, low, MARKERS, named, percent, Plot, polyline, Seed } from './ml-parts';
import { Table } from './net-parts';
import { ToyNote } from './picture-parts';
import { RunButtons, useRuns } from './training-run';
import base from './curriculum.module.css';
import styles from './ml-explorer.module.css';

/* ENG-GEN2 (GE2, docs/curriculum/GEN2_GENERATIVE_ENGINES.md): a generator and a discriminator trained against each other in the reader's browser, on one number. */
const VIEW_LABEL: Record<DuelView, string> = { losses: '兩條損失', numbers: '做出來的數字', table: '資料表' };
const BINS = 24, EVEN = [0.6931471805599453, 1.3862943611198906];

export function DuelExplorerView({ explorer: x, dataset: d }: { explorer: DuelExplorer; dataset: MlDataset }) {
  const [view, setView] = useState<DuelView>(x.views[0]), [at, setAt] = useState(0), [seed, setSeed] = useState(x.settings[0].seed), real = useMemo(() => realsOf(d, x), [d, x]);
  const pick = (i: number) => { setAt(i); setSeed(x.settings[i].seed); };
  return <ExplorerFrame {...x} kind="duel" dataset={d} labels={VIEW_LABEL} view={view} setView={setView} restore={() => pick(0)}>
    <ToyNote/>
    <div className={styles.controls}>
      {x.settings.length > 1 && <Choose label="訓練設定" value={String(at)} options={x.settings.map((s, i) => ({ id: String(i), label: s.label }))} set={i => pick(Number(i))}/>}
      <Seed key={at} label="亂數種子" seed={seed} set={setSeed}/>
    </div>
    <Trained key={`${at}-${seed}`} x={x} d={d} view={view} real={real} at={at} seed={seed}/>
  </ExplorerFrame>;
}
function Trained({ x, d, view, real, at, seed }: { x: DuelExplorer; d: MlDataset; view: DuelView; real: Real[]; at: number; seed: number }) {
  const column = columnOf(d, x.kind), names = column.type === 'category' ? column.values : [], setting = { ...x.settings[at], seed }, run = useRuns(() => [duel(real, ganSpec(x, setting, names.length))]), [t] = run.list, rounds = t.losses.length;
  const made = madeBy(t.gan), shares = reached(made, real, names.length), now = rounds ? lastLosses(t) : undefined;
  return <>
    <RunButtons {...run} some={rounds > 0}/>
    <p className={styles.note} role="status" aria-live={run.going ? 'off' : 'polite'}>生成器的學習率 {setting.rates[0]}，判別器 {setting.rates[1]}。{now ? <>第 <strong>{rounds}</strong> 回合：最近 {Math.min(LAST, rounds)} 回合的平均損失，生成器 <strong>{shownNumber(now.generator, 0)}</strong>、判別器 <strong>{shownNumber(now.discriminator, 0)}</strong>。</> : '還沒訓練。'}</p>
    {view === 'losses' ? <Losses t={t} rounds={x.rounds}/> : <Numbers t={t} real={real} made={made} names={names} xName={named(columnOf(d, x.value))}/>}
    <Table name="做出來的數字落在哪裡" caption={`生成器做的 ${SHOWN} 個數字`} head={['落在哪一群的範圍裡', '真實資料', '生成器']} rows={[...names.map((n, k) => [n, percent(real.filter(r => r.kind === k).length / real.length), percent(shares[k])]), ['都不是', '0%', percent(Math.max(0, 1 - shares.reduce((a, b) => a + b, 0)))]]}/>
  </>;
}
function Losses({ t, rounds }: { t: Duel; rounds: number }) {
  const lines = [t.losses.map(l => l.generator), t.losses.map(l => l.discriminator)], top = Math.max(2, Math.min(10, high(lines.flat().filter(Number.isFinite))));
  return <>
    <Plot x={axisFor(0, rounds)} y={axisFor(0, top)} xName="第幾回合" yName="損失" label="每一回合的生成器與判別器損失；平均見上方文字">{(px, py) => <>
      {EVEN.map(v => <line key={v} x1={px(0)} x2={px(rounds)} y1={py(v)} y2={py(v)} className={styles.spot} strokeDasharray="5 5" strokeOpacity={0.5}/>)}
      {t.losses.length > 0 && lines.map((l, i) => { const points = thinned(l, 300), end = points[points.length - 1]; return <g key={i}><polyline points={polyline(points, px, py)} className={styles.series} data-series={i}/><g className={styles.point} data-series={i}>{MARKERS[i](px(end.x), Math.max(-20, py(end.y)))}</g></g>; })}</>}</Plot>
    <Legend label="損失的圖例" items={[{ name: '生成器', kind: 0, line: true }, { name: '判別器', kind: 1, line: true }]}/>
    <p className={base.muted}>兩條虛線是勢均力敵時的值：生成器 0.69，判別器 1.39。</p>
  </>;
}
function Numbers({ t, real, made, names, xName }: { t: Duel; real: Real[]; made: number[]; names: string[]; xName: string }) {
  const told = t.gan.kinds > 0, values = real.map(r => r.value), a = low(values), b = high(values), x = axisFor(a - (b - a) / 3, b + (b - a) / 3), size = (x.hi - x.lo) / BINS;
  const count = (list: number[]) => { const bins = Array<number>(BINS).fill(0); for (const v of list) { const i = Math.floor((v - x.lo) / size); if (i >= 0 && i < BINS) bins[i]++; } return bins.map(n => n / list.length); };
  const bars = [count(values), count(made)], out = made.filter(v => v < x.lo || v >= x.hi).length, y = axisFor(0, Math.max(0.2, high(bars.flat()))), curve = Array.from({ length: 81 }, (_, i) => x.lo + (x.hi - x.lo) * i / 80);
  return <>
    <Plot x={x} y={y} xName={xName} yName="佔多少比例" label="真實資料與生成器的數字各有多少落在每一格；各群的比例見下方表格">{(px, py) => bars.map((bins, s) => bins.map((n, i) => n > 0 && <rect key={`${s}-${i}`} className={styles.heap} data-series={s} x={px(x.lo + (i + s / 2) * size)} width={(px(size) - px(0)) / 2} y={py(n)} height={py(0) - py(n)}/>))}</Plot>
    <Legend label="長條的圖例" items={[{ name: '真實資料（左半格）', kind: 0 }, { name: '生成器（右半格）', kind: 1 }]}/>
    {out > 0 && <p className={styles.note}>另外有 {out} 個數字落在圖的外面。</p>}
    <Plot x={x} y={axisFor(0, 1)} xName={xName} yName="判別器說「是真的」的機率" label="判別器在每個數字給的機率">{(px, py) => <>
      <line x1={px(x.lo)} x2={px(x.hi)} y1={py(0.5)} y2={py(0.5)} className={styles.spot} strokeDasharray="5 5" strokeOpacity={0.5}/>
      {(told ? names : [names[0]]).map((n, k) => <polyline key={n} points={polyline(curve.map(v => ({ x: v, y: judge(t.gan, v, k) })), px, py)} className={styles.series} data-series={k}/>)}</>}</Plot>
    {told && <Legend label="判別器曲線的圖例" items={names.map((name, kind) => ({ name: `被告知是${name}`, kind, line: true }))}/>}
    <p className={base.muted}>虛線是 0.5：判別器分不出真假。</p>
    {told && <Table name="要求哪一群，做出哪一群" head={['要求', ...names.map(n => `落在${n}`)]} rows={names.map((n, k) => [n, ...reached(madeBy(t.gan, k), real, names.length).map(percent)])}/>}
  </>;
}
