'use client';

import { useDeferredValue, useMemo, useState } from 'react';
import { axisFor, shownNumber, type Axis } from '@/lib/ml/chart';
import type { Source } from '@/lib/ml/diffusion';
import { crossings, detour, lengthOf, pairsOf, randomPairs, unwarp, warp, warpedDensity, type Pair, type Way } from '@/lib/ml/flow';
import { missOf, nearestExample, RUNS, sourceOf, waysFrom, type FlowExplorer, type FlowView, type WarpExplorer, type WarpView } from '@/lib/ml/generate';
import { Choose, ExplorerFrame, high, Legend, low, MARKERS, Plot, polyline, Range, Seed } from './ml-parts';
import { Table } from './net-parts';
import { ToyNote } from './picture-parts';
import base from './curriculum.module.css';
import styles from './ml-explorer.module.css';

/* ENG-GEN3 (GE5, docs/curriculum/GEN2_GENERATIVE_ENGINES.md §6): an invertible change of one number, and the ways from noise to an example. Nothing is trained and nothing plays by itself. */
const num = (v: number) => shownNumber(v, 1), two = (v: number) => shownNumber(v, 0), inOrder = (list: readonly number[]) => [...list].sort((a, b) => a - b);
const place = (v: readonly number[]) => `（${v.map(two).join('，')}）`;

// ---- an invertible change of one number -----------------------------------------------------------------------------
const WARP_LABEL: Record<WarpView, string> = { map: '一個數字怎麼走', density: '密度怎麼變' };
/** The curve is drawn between these z, far enough out that nothing is left to see. */
const EDGE = 3, DOTS = 120;
export function WarpExplorerView({ explorer: x }: { explorer: WarpExplorer }) {
  const first = { count: x.layers.length, z: x.start };
  const [view, setView] = useState<WarpView>(x.views[0]), [picks, setPicks] = useState(first), layers = useMemo(() => x.layers.slice(0, picks.count).map(l => l.layer), [x, picks.count]), at = warp(layers, picks.z);
  return <ExplorerFrame kind="warp" {...x} labels={WARP_LABEL} view={view} setView={setView} restore={() => setPicks(first)}>
    <ToyNote/>
    <div className={styles.controls}>
      <Choose label="用到第幾層" value={String(picks.count)} options={[{ id: '0', label: '還沒有轉換' }, ...x.layers.map((l, i) => ({ id: String(i + 1), label: `第 ${i + 1} 層：${l.label}` }))]} set={c => setPicks(p => ({ ...p, count: Number(c) }))}/>
      <Range label="起點 z" shown={num(picks.z)} min={-2.5} max={2.5} step={0.1} value={picks.z} set={v => setPicks(p => ({ ...p, z: Math.round(v * 10) / 10 }))}/>
    </div>
    {view === 'map' ? <Journey x={x} count={picks.count} z={picks.z}/> : <Curve layers={layers} value={at.value}/>}
    <p className={styles.note} role="status" aria-live="polite">z ＝ {num(picks.z)} 走到 x ＝ <strong>{num(at.value)}</strong>，這裡拉寬了 {num(at.slope)} 倍。x 的密度 ＝ {num(warpedDensity([], picks.z))} ÷ {num(at.slope)} ＝ <strong>{num(warpedDensity(layers, at.value))}</strong>。倒著走回去：z ＝ {num(unwarp(layers, at.value))}。</p>
  </ExplorerFrame>;
}
function Journey({ x, count, z }: { x: WarpExplorer; count: number; z: number }) {
  const stops = Array.from({ length: count + 1 }, (_, k) => warp(x.layers.slice(0, k).map(l => l.layer), z));
  return <Table name="一層一層走" head={['走完哪一層', '數字', '到這裡一共拉寬幾倍']} rows={stops.map((s, k) => [k ? `第 ${k} 層：${x.layers[k - 1].label}` : '起點 z', num(s.value), num(s.slope)])}/>;
}
function Curve({ layers, value }: { layers: WarpExplorer['layers'][number]['layer'][]; value: number }) {
  const dots = useMemo(() => Array.from({ length: DOTS + 1 }, (_, i) => { const v = warp(layers, -EDGE + 2 * EDGE * i / DOTS).value; return { x: v, y: warpedDensity(layers, v) }; }), [layers]), here = warpedDensity(layers, value);
  return <Plot x={axisFor(low(dots.map(d => d.x)), high(dots.map(d => d.x)))} y={axisFor(0, high(dots.map(d => d.y)))} xName="x" yName="密度" label="轉換之後的密度曲線；目前位置的數字見下方文字">{(px, py) => <>
    <polyline points={polyline(dots, px, py)} className={styles.series} data-series={0}/><line x1={px(value)} x2={px(value)} y1={py(0)} y2={py(here)} className={styles.spot} strokeDasharray="4 4"/><circle cx={px(value)} cy={py(here)} r={6} className={styles.spot}/></>}</Plot>;
}

// ---- from noise to an example -------------------------------------------------------------------------------------
const FLOW_LABEL: Record<FlowView, string> = { lines: '怎麼配對', paths: '實際走的路', counts: '要走幾步' };
export const WAY_LABEL: Record<Way, string> = { ddpm: '擴散，加新雜訊', ddim: '擴散，不加新雜訊', flow: 'flow matching', rectified: 'rectified flow' };
const LINES = 12, SHOWN = 6;
const AXIS: Axis = axisFor(-3, 3);
interface Picks { way: Way; steps: number; seed: number; again: boolean }
export function FlowExplorerView({ explorer: x }: { explorer: FlowExplorer }) {
  const first: Picks = { way: x.ways[0], steps: x.steps[0], seed: x.seed, again: false };
  const [view, setView] = useState<FlowView>(x.views[0]), [picks, setPicks] = useState(first), source = useMemo(() => sourceOf(x), [x]);
  const set = <K extends keyof Picks>(k: K) => (v: Picks[K]) => setPicks(p => ({ ...p, [k]: v }));
  return <ExplorerFrame kind="flow" {...x} labels={FLOW_LABEL} view={view} setView={setView} restore={() => setPicks(first)}>
    <ToyNote/>
    <div className={styles.controls}>
      {view === 'lines' && <Choose label="雜訊和終點怎麼配對" value={picks.again ? '1' : '0'} options={[{ id: '0', label: '隨機配對' }, { id: '1', label: '用第一個流重新配對' }]} set={v => set('again')(v === '1')}/>}
      {view === 'paths' && x.ways.length > 1 && <Choose label="走法" value={picks.way} options={x.ways.map(w => ({ id: w, label: WAY_LABEL[w] }))} set={w => set('way')(w as Way)}/>}
      {view === 'paths' && x.steps.length > 1 && <Choose label="一共走幾步" value={String(picks.steps)} options={inOrder(x.steps).map(s => ({ id: String(s), label: `${s} 步` }))} set={s => set('steps')(Number(s))}/>}
      <Seed label="亂數種子" seed={picks.seed} set={set('seed')}/>
    </div>
    {view === 'lines' ? <Lines x={x} source={source} picks={picks}/> : view === 'paths' ? <Paths x={x} source={source} picks={picks}/> : <Counts x={x} source={source} seed={picks.seed}/>}
  </ExplorerFrame>;
}
/** The examples, and lines from a circle (noise) to a cross (the end). */
function Ways({ x, ways, label }: { x: FlowExplorer; ways: readonly (readonly number[])[][]; label: string }) {
  const { points, kinds } = x.source;
  return <>
    <Plot x={AXIS} y={AXIS} xName="第 1 個數字" yName="第 2 個數字" label={label}>{(px, py) => <>
      {points.map((p, i) => <g key={i} className={styles.point} data-series={p.kind}>{MARKERS[p.kind](px(p.at[0]), py(p.at[1]))}</g>)}
      {ways.map((w, i) => { const [a, b] = w[0], [c, d] = w[w.length - 1]; return <g key={i} className={styles.spot}>
        <polyline points={polyline(w.map(([u, v]) => ({ x: u, y: v })), px, py)} strokeOpacity={0.7}/><circle cx={px(a)} cy={py(b)} r={4}/><path d={`M${px(c) - 5} ${py(d) - 5}l10 10m0 -10l-10 10`}/></g>; })}</>}</Plot>
    <Legend label="範例的圖例" items={kinds.map((name, kind) => ({ name, kind }))}/>
    <p className={base.muted}>圓圈是純雜訊，叉是終點。</p>
  </>;
}
function Lines({ x, source, picks }: { x: FlowExplorer; source: Source; picks: Picks }) {
  const pairs = useMemo(() => picks.again ? pairsOf(source, LINES, picks.seed) : randomPairs(source, LINES, picks.seed), [source, picks.again, picks.seed]);
  return <>
    <Ways x={x} ways={pairs.map(p => [p.noise, p.end])} label={`${LINES} 份雜訊各自用直線連到終點；相交的次數見下方文字`}/>
    <p className={styles.note} role="status" aria-live="polite">{LINES} 條直線，相交 <strong>{crossings(pairs)}</strong> 次。{picks.again ? '終點是第一個流把每份雜訊送到的地方。' : '每份雜訊隨機配一個範例，兩者沒有關係。'}</p>
  </>;
}
/** The first flow's pairs, for the one way that needs them. */
const pairsFor = (source: Source, way: Way): Pair[] => way === 'rectified' ? pairsOf(source) : [];
function Paths({ x, source, picks }: { x: FlowExplorer; source: Source; picks: Picks }) {
  const { way, steps, seed } = picks, ways = useMemo(() => waysFrom(source, pairsFor(source, way), way, steps, seed, SHOWN), [source, way, steps, seed]);
  return <>
    <Ways x={x} ways={ways} label={`${SHOWN} 份雜訊走到終點的路；長度見下方表格`}/>
    <p className={styles.note} role="status" aria-live="polite">{WAY_LABEL[way]}，{steps} 步：這 {SHOWN} 條路加起來，是直線距離的 <strong>{num(detour(ways))}</strong> 倍。</p>
    <Table name="每一條路" head={['起點', '終點', '走了多長', '直線距離', '離最近的範例']} rows={ways.map(w => { const l = lengthOf(w), end = w[w.length - 1]; return [place(w[0]), place(end), num(l.walked), num(l.apart), num(nearestExample(source, end))]; })}/>
  </>;
}
/** One cell of the table. Each is a component, so that the page stays answerable between two of them. */
function Miss({ source, pairs, way, steps, seed }: { source: Source; pairs: readonly Pair[]; way: Way; steps: number; seed: number }) {
  return <>{useMemo(() => num(missOf(source, waysFrom(source, pairs, way, steps, seed))), [source, pairs, way, steps, seed])}</>;
}
/** The view answers the press at once with empty cells, and fills them as they are ready: all of them take a slow phone most of a second. */
function Counts({ x, source, seed }: { x: FlowExplorer; source: Source; seed: number }) {
  const late = useDeferredValue<number | null>(seed, null), begun = late !== null, pairs = useMemo(() => begun && x.ways.includes('rectified') ? pairsOf(source) : [], [begun, x, source]);
  const rows = inOrder(x.steps).map(steps => [`${steps} 步`, ...x.ways.map(way => late === seed ? <Miss key={way} source={source} pairs={pairs} way={way} steps={steps} seed={seed}/> : '…')]);
  return <>
    <p className={base.muted}>每一格從 {RUNS} 份不同的純雜訊開始走到底，算終點離最近的範例平均多遠。走幾步，就要呼叫幾次模型。</p>
    <Table name="走幾步，離範例多遠" head={['步數', ...x.ways.map(w => WAY_LABEL[w])]} rows={rows}/>
  </>;
}
