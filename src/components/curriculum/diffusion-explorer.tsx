'use client';

import { useMemo, useState } from 'react';
import { StepForward } from 'lucide-react';
import { mulberry32 } from '@/lib/llm/prng';
import { axisFor, shownNumber, type Axis } from '@/lib/ml/chart';
import { guess, levelsOf, noised, sample, type Level, type ScheduleName, type Source } from '@/lib/ml/diffusion';
import { endOf, kindAt, missBy, nearestExample, RUNS, sameEnds, sourceOf, type DiffusionExplorer, type DiffusionView } from '@/lib/ml/generate';
import { normal } from '@/lib/ml/strict';
import { Choose, ExplorerFrame, Legend, low, MARKERS, percent, Plot, polyline, Range, Seed } from './ml-parts';
import { Table } from './net-parts';
import { Lamps, ToyNote } from './picture-parts';
import base from './curriculum.module.css';
import styles from './ml-explorer.module.css';

/* ENG-GEN2 (GE3, docs/curriculum/GEN2_GENERATIVE_ENGINES.md): diffusion on points or small pictures. Nothing is trained: the best guess is worked out from the examples. Nothing plays by itself either: the reader takes every step. */
const VIEW_LABEL: Record<DiffusionView, string> = { noise: '加雜訊', guess: '猜回來', steps: '一步步去雜訊', counts: '要走幾步', seeds: '同一個種子', schedules: '雜訊排程' };
export const SCHEDULE_LABEL: Record<ScheduleName, string> = { linear: '線性', cosine: '餘弦', straight: '直線' };
/** Levels and distances have three decimals; a place on the plane has two. */
const num = (v: number) => shownNumber(v, 1), two = (v: number) => shownNumber(v, 0), inOrder = (list: readonly number[]) => [...list].sort((a, b) => a - b);
interface Picks { schedule: ScheduleName; seed: number; example: number; level: number; steps: number; stir: number }

export function DiffusionExplorerView({ explorer: x }: { explorer: DiffusionExplorer }) {
  const first: Picks = { schedule: x.schedules[0], seed: x.seed, example: 0, level: Math.round(x.levels * 0.3), steps: x.steps[0], stir: x.stirs[0] };
  const [view, setView] = useState<DiffusionView>(x.views[0]), [picks, setPicks] = useState(first), source = useMemo(() => sourceOf(x), [x]), levels = useMemo(() => levelsOf({ name: picks.schedule, levels: x.levels }), [picks.schedule, x.levels]);
  const set = <K extends keyof Picks>(k: K) => (v: Picks[K]) => setPicks(p => ({ ...p, [k]: v })), props = { x, source, levels, picks }, one = view === 'noise' || view === 'guess';
  return <ExplorerFrame kind="diffusion" {...x} labels={VIEW_LABEL} view={view} setView={setView} restore={() => setPicks(first)}>
    <ToyNote/>
    <div className={styles.controls}>
      {view !== 'schedules' && view !== 'counts' && x.schedules.length > 1 && <Choose label="雜訊排程" value={picks.schedule} options={x.schedules.map(s => ({ id: s, label: SCHEDULE_LABEL[s] }))} set={s => set('schedule')(s as ScheduleName)}/>}
      {one && <Choose label="範例" value={String(picks.example)} options={source.examples.map((_, i) => ({ id: String(i), label: nameOf(x, i) }))} set={i => set('example')(Number(i))}/>}
      {view === 'steps' && x.steps.length > 1 && <Choose label="一共走幾步" value={String(picks.steps)} options={inOrder(x.steps).map(s => ({ id: String(s), label: `${s} 步` }))} set={s => set('steps')(Number(s))}/>}
      {(view === 'steps' || view === 'counts') && x.stirs.length > 1 && <Choose label="每一步要不要加新雜訊" value={String(picks.stir)} options={x.stirs.map(s => ({ id: String(s), label: s === 0 ? '不加（DDIM）' : s === 1 ? '加（DDPM）' : `加 ${s} 倍` }))} set={s => set('stir')(Number(s))}/>}
      {one && <Range label="第幾級雜訊" shown={`${picks.level}`} min={0} max={x.levels} value={picks.level} set={set('level')}/>}
      {view !== 'schedules' && <Seed label="亂數種子" seed={picks.seed} set={set('seed')}/>}
    </div>
    {one ? <One {...props} back={view === 'guess'}/> : view === 'steps' ? <Steps key={JSON.stringify(picks)} {...props}/> : view === 'counts' ? <Counts {...props}/> : view === 'seeds' ? <Seeds {...props}/> : <Schedules x={x}/>}
  </ExplorerFrame>;
}
interface Props { x: DiffusionExplorer; source: Source; levels: Level[]; picks: Picks }
const kindsOf = (x: DiffusionExplorer) => 'pictures' in x.source ? x.source.pictures.map(p => p.label) : x.source.kinds;
const nameOf = (x: DiffusionExplorer, i: number) => 'pictures' in x.source ? x.source.pictures[i].label : `${i + 1}：${x.source.kinds[x.source.points[i].kind]}`;
/** The shares of the examples, added up for each name. */
const sharesOf = (x: DiffusionExplorer, source: Source, shares: readonly number[]) => kindsOf(x).map((name, k) => ({ name, share: shares.reduce((sum, s, i) => source.examples[i].kind === k ? sum + s : sum, 0) }));
const levelText = (l: Level) => `訊號 ${num(l.signal)}，雜訊量 ${num(l.noise)}`;

/** Any of: the examples, the noisy one, the guess. Pictures side by side, or points on one plane. */
function Scene({ x, now, clean, trail = [], nowName }: { x: DiffusionExplorer; now: readonly number[]; clean?: readonly number[]; trail?: readonly (readonly number[])[]; nowName: string }) {
  if ('pictures' in x.source) {
    const shown = (v: readonly number[]) => v.map(p => (p + 1) / 2);
    return <ul className={styles.lampRow} aria-label="目前的圖"><li><Lamps pixels={shown(now)} label={nowName}/><span>{nowName}</span></li>{clean && <li><Lamps pixels={shown(clean)} label="猜測的乾淨圖"/><span>猜測的乾淨圖</span></li>}</ul>;
  }
  const axis: Axis = axisFor(-3, 3), points = x.source.points, kinds = x.source.kinds;
  return <>
    <Plot x={axis} y={axis} xName="第 1 個數字" yName="第 2 個數字" label={`範例、${nowName}${clean ? '與猜測的乾淨位置' : ''}；位置見下方文字`}>{(px, py) => <>
      {points.map((p, i) => <g key={i} className={styles.point} data-series={p.kind}>{MARKERS[p.kind](px(p.at[0]), py(p.at[1]))}</g>)}
      {trail.length > 1 && <polyline points={polyline(trail.map(([a, b]) => ({ x: a, y: b })), px, py)} className={styles.spot} strokeOpacity={0.6}/>}
      {clean && <line x1={px(now[0])} y1={py(now[1])} x2={px(clean[0])} y2={py(clean[1])} className={styles.spot} strokeDasharray="4 4"/>}
      <circle cx={px(now[0])} cy={py(now[1])} r={8} className={styles.spot}/>
      {clean && <path d={`M${px(clean[0]) - 7} ${py(clean[1]) - 7}l14 14m0 -14l-14 14`} className={styles.spot}/>}</>}</Plot>
    <Legend label="範例的圖例" items={kinds.map((name, kind) => ({ name, kind }))}/>
    <p className={base.muted}>圓圈是{nowName}{clean ? '，叉是猜測的乾淨位置' : ''}。</p>
  </>;
}
/** The name of the example it is most like. */
const closest = (x: DiffusionExplorer, source: Source, v: readonly number[]) => { const far = source.examples.map(e => e.values.reduce((sum, w, i) => sum + (w - v[i]) * (w - v[i]), 0)); return nameOf(x, far.indexOf(low(far))); };
const placeText = (v: readonly number[]) => v.length === 2 ? `（${two(v[0])}，${two(v[1])}）` : '';

// ---- one level ----------------------------------------------------------------------------------------------------
function One({ x, source, levels, picks, back }: Props & { back: boolean }) {
  const level = levels[picks.level], clean = source.examples[picks.example].values, draw = useMemo(() => { const next = mulberry32(picks.seed); return clean.map(() => normal(next)); }, [clean, picks.seed]);
  const now = noised(clean, level, draw), g = back ? guess(source, now, level) : undefined, kinds = g && sharesOf(x, source, g.shares);
  return <>
    <Scene x={x} now={now} clean={g?.clean} nowName={picks.level ? '加了雜訊的樣子' : '原本的範例'}/>
    <p className={styles.note} role="status" aria-live="polite">第 <strong>{picks.level}</strong> 級：{levelText(level)}。{placeText(clean) && <>範例 {placeText(clean)} 變成 {placeText(now)}。</>}{g && <>猜測的乾淨樣子離原本的範例 <strong>{num(Math.sqrt(g.clean.reduce((s, v, i) => s + (v - clean[i]) * (v - clean[i]), 0)))}</strong>。</>}</p>
    {kinds && <Table name="雜訊背後可能是哪一個" head={['範例', '可能性']} rows={kinds.map(k => [k.name, percent(k.share)])}/>}
  </>;
}

// ---- from noise to an example -------------------------------------------------------------------------------------
function Steps({ x, source, levels, picks }: Props) {
  const stops = useMemo(() => sample(source, { schedule: { name: picks.schedule, levels: x.levels }, steps: picks.steps, stir: picks.stir, seed: picks.seed }), [source, x.levels, picks]), [at, setAt] = useState(0), s = stops[at], last = at === stops.length - 1, level = levels[s.level];
  return <>
    <Range label="走到第幾步" shown={`${at}／${picks.steps}`} min={0} max={picks.steps} value={at} set={setAt}/>
    <div className={base.vizControls}><button type="button" disabled={last} onClick={() => setAt(at + 1)}><StepForward size={14} aria-hidden/>下一步</button><button type="button" disabled={last} onClick={() => setAt(stops.length - 1)}>走到底</button><button type="button" disabled={!at} onClick={() => setAt(0)}>回到純雜訊</button></div>
    <Scene x={x} now={s.values} clean={s.guess?.clean} trail={stops.slice(0, at + 1).map(p => p.values)} nowName={last ? '最後的結果' : at ? '目前的樣子' : '純雜訊'}/>
    <p className={styles.note} role="status" aria-live="polite">{last ? <>走完 {picks.steps} 步。{placeText(s.values) ? <>停在 {placeText(s.values)}，離最近的範例 <strong>{num(nearestExample(source, s.values))}</strong>。</> : <>最像範例「<strong>{closest(x, source, s.values)}</strong>」。</>}</> : <>第 {at} 步，在第 <strong>{s.level}</strong> 級：{levelText(level)}。{placeText(s.values) && <>目前在 {placeText(s.values)}。</>}</>}</p>
    {s.guess && <Table name="這一步猜是哪一個" head={['範例', '可能性']} rows={sharesOf(x, source, s.guess.shares).map(k => [k.name, percent(k.share)])}/>}
  </>;
}

// ---- how many steps -----------------------------------------------------------------------------------------------
function Counts({ x, source, picks }: Props) {
  const rows = useMemo(() => inOrder(x.steps).map(steps => [`${steps} 步`, ...x.schedules.map(name => num(missBy(source, { schedule: { name, levels: x.levels }, steps, stir: picks.stir }, picks.seed)))]), [source, x, picks.stir, picks.seed]);
  return <>
    <p className={base.muted}>每一格從 {RUNS} 份不同的純雜訊開始走到底，算結果離最近的範例平均多遠。走幾步，就要呼叫幾次模型。</p>
    <Table name="走幾步，離範例多遠" head={['步數', ...x.schedules.map(s => `${SCHEDULE_LABEL[s]}排程`)]} rows={rows}/>
  </>;
}

// ---- one seed, other numbers of steps ------------------------------------------------------------------------------
const stirName = (s: number) => s === 0 ? 'DDIM' : s === 1 ? 'DDPM' : `加 ${s} 倍`;
function Seeds({ x, source, picks: { schedule: name, seed } }: Props) {
  const { ends, same, most } = useMemo(() => {
    const steps = inOrder(x.steps), most = steps[steps.length - 1], names = kindsOf(x), schedule = { name, levels: x.levels }, counts = x.stirs.map(stir => sameEnds(source, { schedule, stir }, steps.slice(0, -1), most, seed));
    return { most, ends: steps.map(n => [`${n} 步`, ...x.stirs.map(stir => { const end = endOf(source, { schedule, steps: n, stir, seed }); return `${names[kindAt(source, end)]}${placeText(end)}`; })]),
      same: steps.slice(0, -1).map((n, i) => [`${n} 步`, ...counts.map(c => `${c[i]}／${RUNS}`)]) };
  }, [source, x, name, seed]);
  return <>
    <Table name={`種子 ${seed} 走到哪裡`} head={['步數', ...x.stirs.map(stirName)]} rows={ends}/>
    <Table name={`${RUNS} 個種子，有幾個和走 ${most} 步時到同一處`} head={['步數', ...x.stirs.map(stirName)]} rows={same}/>
    <p className={base.muted}>第二張表從種子 {seed} 起，連續試 {RUNS} 個種子。隨便猜也會有一部分碰巧相同。</p>
  </>;
}

// ---- schedules ----------------------------------------------------------------------------------------------------
function Schedules({ x }: { x: DiffusionExplorer }) {
  const list = x.schedules.map(name => ({ name, levels: levelsOf({ name, levels: x.levels }) })), quarter = [0, 0.1, 0.25, 0.5, 0.75, 0.9, 1].map(s => Math.round(s * x.levels));
  return <>
    <Plot x={axisFor(0, x.levels)} y={axisFor(0, 1)} xName="第幾級" yName="還剩多少訊號" label="每一級還剩多少訊號；數字見下方表格">{(px, py) => list.map((l, i) => <polyline key={l.name} points={polyline(l.levels.map((v, k) => ({ x: k, y: v.signal })), px, py)} className={styles.series} data-series={i}/>)}</Plot>
    <Legend label="排程的圖例" items={list.map((l, kind) => ({ name: SCHEDULE_LABEL[l.name], kind, line: true }))}/>
    <Table name="每一級的訊號與雜訊量" head={['第幾級', ...list.flatMap(l => [`${SCHEDULE_LABEL[l.name]}：訊號`, `${SCHEDULE_LABEL[l.name]}：雜訊量`])]} rows={quarter.map(k => [String(k), ...list.flatMap(l => [num(l.levels[k].signal), num(l.levels[k].noise)])])}/>
  </>;
}
