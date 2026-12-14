'use client';

import { useMemo, useState } from 'react';
import { axisFor, shownNumber } from '@/lib/ml/chart';
import { coderSpec, drawn, meanNearest, NEW, nearest, picturesOf, walk, type LatentExplorer, type LatentView } from '@/lib/ml/generate';
import { coding, decode, encode, type Coding, type Picture } from '@/lib/ml/latent';
import { thinned } from '@/lib/ml/learn';
import { Choose, ExplorerFrame, high, Legend, low, MARKERS, Plot, polyline, Range, Seed } from './ml-parts';
import { Table } from './net-parts';
import { LampRow, Lamps, ToyNote } from './picture-parts';
import { RunButtons, useRuns } from './training-run';
import base from './curriculum.module.css';
import styles from './ml-explorer.module.css';

/* ENG-GEN2 (GE1, docs/curriculum/GEN2_GENERATIVE_ENGINES.md): small pictures squeezed into two numbers and drawn again, trained in the reader's browser. */
const VIEW_LABEL: Record<LatentView, string> = { pictures: '範例', train: '重建', space: '潛在空間', walk: '插值', draws: '抽新圖' };
const two = (v: number) => shownNumber(v, 0), far = (v: number) => shownNumber(v, 1), WALK = 7, DRAWS = 6;
const betaName = (b: number | null) => b === null ? '一般自編碼器' : `VAE，β ＝ ${b}`;

export function LatentExplorerView({ explorer: x }: { explorer: LatentExplorer }) {
  const [view, setView] = useState<LatentView>(x.views[0]), first = { beta: x.choices.betas[0], seed: x.choices.seed }, [picks, setPicks] = useState(first), pictures = useMemo(() => picturesOf(x.pictures), [x]);
  return <ExplorerFrame kind="latent" {...x} labels={VIEW_LABEL} view={view} setView={setView} restore={() => setPicks(first)}>
    <ToyNote/>
    {view === 'pictures' ? <LampRow name="全部的範例" items={pictures.map((p, i) => ({ pixels: p.pixels, label: `第 ${i + 1} 張，${p.label}`, below: `${i + 1}：${p.label}` }))}/> : null}
    {/* One training for every view but the first, so that a trained model can be looked at from each side. */}
    <div hidden={view === 'pictures'}>
      <div className={styles.controls}>
        {x.choices.betas.length > 1 && <Choose label="模型" value={String(picks.beta)} options={x.choices.betas.map(b => ({ id: String(b), label: betaName(b) }))} set={id => setPicks(p => ({ ...p, beta: id === 'null' ? null : Number(id) }))}/>}
        <Seed label="亂數種子" seed={picks.seed} set={seed => setPicks(p => ({ ...p, seed }))}/>
      </div>
      <Trained key={JSON.stringify(picks)} x={x} view={view} pictures={pictures} {...picks}/>
    </div>
  </ExplorerFrame>;
}
interface Props { x: LatentExplorer; view: LatentView; pictures: Picture[]; beta: number | null; seed: number }
function Trained({ x, view, pictures, beta, seed }: Props) {
  const run = useRuns(() => [coding(pictures, coderSpec(x.choices, beta, seed))]), [t] = run.list, passes = t.redraws.length - 1, last = <T,>(l: T[]) => l[l.length - 1], shared = { t, pictures, seed };
  return <>
    <RunButtons {...run} some={passes > 0}/>
    <p className={styles.note} role="status" aria-live={run.going ? 'off' : 'polite'}>{betaName(beta)}：{t.diverged ? <>第 {passes} 輪之後失控了。</> : <>看過 <strong>{passes}</strong> 輪，重建誤差 <strong>{shownNumber(last(t.redraws), 1)}</strong>{beta === null ? '' : <>，KL <strong>{shownNumber(last(t.divergences), 1)}</strong></>}。{passes ? '' : '還沒訓練，現在畫出來的都是亂的。'}</>}</p>
    {view === 'train' ? <Redraws {...shared} epochs={x.choices.epochs} cloudy={beta !== null}/> : view === 'space' ? <Space {...shared}/> : view === 'walk' ? <Walk {...shared} ends={x.walk}/> : view === 'draws' ? <Draws {...shared} going={run.going}/> : null}
  </>;
}
interface ViewProps { t: Coding; pictures: Picture[]; seed: number }
const kindsOf = (pictures: readonly Picture[]) => [...new Set(pictures.map(p => p.label))];

// ---- drawn again --------------------------------------------------------------------------------------------------
function Redraws({ t, pictures, epochs, cloudy }: ViewProps & { epochs: number; cloudy: boolean }) {
  const lines = cloudy ? [t.redraws, t.divergences] : [t.redraws], finite = lines.flat().filter(Number.isFinite);
  const some = pictures.filter((_, i) => i % Math.ceil(pictures.length / 4) === 0), again = some.map(p => decode(t.coder, encode(t.coder, p.pixels).mean));
  return <>
    <Plot x={axisFor(0, epochs)} y={axisFor(0, Math.max(0.1, high(finite)))} xName="看過幾輪範例" yName={cloudy ? '重建誤差與 KL' : '重建誤差'} label="每一輪之後的數字；目前的數字見上方文字">{(px, py) => lines.map((l, i) => { const points = thinned(l, 300), end = points[points.length - 1]; return <g key={i}><polyline points={polyline(points, px, py)} className={styles.series} data-series={i}/><g className={styles.point} data-series={i}>{MARKERS[i](px(end.x), py(end.y))}</g></g>; })}</Plot>
    <Legend label="線的圖例" items={[{ name: '重建誤差', kind: 0, line: true }, ...cloudy ? [{ name: 'KL', kind: 1, line: true }] : []]}/>
    <p className={base.muted}>上排是範例，下排是只靠兩個數字畫回來的樣子。</p>
    <LampRow name="範例" items={some.map(p => ({ pixels: p.pixels, label: `範例：${p.label}`, below: `範例 ${pictures.indexOf(p) + 1}` }))}/>
    <LampRow name="畫回來的圖" items={some.map((p, i) => ({ pixels: again[i], label: `範例 ${pictures.indexOf(p) + 1} 畫回來的樣子`, below: `誤差 ${shownNumber(p.pixels.reduce((s, v, k) => s + (v - again[i][k]) ** 2, 0), 1)}` }))}/>
  </>;
}

// ---- where the codes lie ------------------------------------------------------------------------------------------
function Space({ t, pictures }: ViewProps) {
  const codes = pictures.map(p => encode(t.coder, p.pixels)), kinds = kindsOf(pictures), all = codes.flatMap(c => c.mean.flatMap((m, i) => [m - (c.spread?.[i] ?? 0), m + (c.spread?.[i] ?? 0)])), most = Math.ceil(Math.max(3, -low(all), high(all)));
  const [at, setAt] = useState<[number, number]>([0, 0]), z = at.map(v => Math.max(-most, Math.min(most, v))), pixels = decode(t.coder, z), axis = axisFor(-most, most);
  return <>
    <Plot x={axis} y={axis} xName="潛在向量的第 1 個數字" yName="第 2 個數字" label={`${pictures.length} 個範例在潛在空間的位置；數字見下方表格`}>{(px, py) => <>
      {codes.map((c, i) => c.spread && <ellipse key={i} cx={px(c.mean[0])} cy={py(c.mean[1])} rx={px(c.spread[0]) - px(0)} ry={py(0) - py(c.spread[1])} className={styles.cloud} data-series={kinds.indexOf(pictures[i].label)}/>)}
      {codes.map((c, i) => { const k = kinds.indexOf(pictures[i].label); return <g key={i} className={styles.point} data-series={k}>{MARKERS[k](px(c.mean[0]), py(c.mean[1]))}</g>; })}
      <path d={`M${px(z[0]) - 9} ${py(z[1])}h18M${px(z[0])} ${py(z[1]) - 9}v18`} className={styles.spot}/></>}</Plot>
    <Legend label="範例的圖例" items={kinds.map((name, kind) => ({ name, kind }))}/>
    <p className={base.muted}>每個記號是一張範例的位置{codes[0].spread ? '，外圈是它那一小團雲的寬度（σ）' : ''}；十字是下面兩支拉桿選的位置。</p>
    <div className={styles.controls}>{[0, 1].map(i => <Range key={i} label={`第 ${i + 1} 個數字`} shown={two(z[i])} min={-most} max={most} step={0.1} value={z[i]} set={v => setAt(i ? [z[0], v] : [v, z[1]])}/>)}</div>
    <Lamps pixels={pixels} label={`位置（${two(z[0])}，${two(z[1])}）畫出來的圖`}/>
    <p className={styles.note} role="status" aria-live="polite">位置（{two(z[0])}，{two(z[1])}）畫出來的圖，和最像的範例相差 <strong>{far(nearest(pixels, pictures))}</strong>。</p>
    <Table name="每張範例的潛在向量" head={['範例', '第 1 個數字', '第 2 個數字', ...codes[0].spread ? ['σ₁', 'σ₂'] : []]} rows={codes.map((c, i) => [`${i + 1}：${pictures[i].label}`, ...[...c.mean, ...c.spread ?? []].map(v => two(v))])}/>
  </>;
}

// ---- from one picture to another ----------------------------------------------------------------------------------
function Walk({ t, pictures, ends }: ViewProps & { ends: [number, number] }) {
  const [from, setFrom] = useState(ends[0]), [to, setTo] = useState(ends[1]), options = pictures.map((p, i) => ({ id: String(i), label: `${i + 1}：${p.label}` })), path = walk(t.coder, pictures[from], pictures[to], WALK), a = pictures[from].pixels, b = pictures[to].pixels;
  return <>
    <div className={styles.controls}><Choose label="從這張" value={String(from)} options={options} set={i => setFrom(Number(i))}/><Choose label="到這張" value={String(to)} options={options} set={i => setTo(Number(i))}/></div>
    <p className={base.muted}>在潛在空間裡走直線：每一步把兩個數字移動六分之一，再畫出來。</p>
    <LampRow name="在潛在空間裡走過去" items={path.map((p, k) => ({ pixels: p.pixels, label: `第 ${k + 1} 步`, below: `（${two(p.z[0])}，${two(p.z[1])}）` }))}/>
    <p className={base.muted}>直接把兩張圖的亮度混合（不經過模型），只會看到兩張疊在一起：</p>
    <LampRow name="直接混合亮度" items={path.map((_, k) => { const s = k / (WALK - 1); return { pixels: a.map((v, i) => v + s * (b[i] - v)), label: `混合 ${Math.round(s * 100)}%`, below: `${Math.round(s * 100)}%` }; })}/>
    <Table name="每一步和最像的範例相差多少" head={['第幾步', '走潛在空間', '直接混合']} rows={path.map((p, k) => [String(k + 1), far(nearest(p.pixels, pictures)), far(nearest(a.map((v, i) => v + k / (WALK - 1) * (b[i] - v)), pictures))])}/>
  </>;
}

// ---- new pictures -------------------------------------------------------------------------------------------------
function Draws({ t, pictures, seed, going }: ViewProps & { going: boolean }) {
  const [turn, setTurn] = useState(0), list = drawn(t.coder, DRAWS, seed + turn), miss = going ? undefined : meanNearest(t.coder, pictures, seed);
  return <>
    <div className={base.vizControls}><button type="button" onClick={() => setTurn(n => n + 1)}>再抽 {DRAWS} 張</button></div>
    <p className={base.muted}>從標準常態分布抽兩個數字，直接交給解碼器。</p>
    <LampRow name="抽出來的新圖" items={list.map((p, k) => ({ pixels: p.pixels, label: `新圖 ${k + 1}`, below: <>（{two(p.z[0])}，{two(p.z[1])}）<br/>相差 {far(nearest(p.pixels, pictures))}</> }))}/>
    <p className={styles.note} role="status" aria-live="polite">{miss === undefined ? '訓練停下來之後，會算出平均相差多少。' : <>抽 {NEW} 張，和最像的範例平均相差 <strong>{far(miss)}</strong>。</>}</p>
  </>;
}
