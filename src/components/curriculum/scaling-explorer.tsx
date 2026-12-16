'use client';

import { useMemo, useState } from 'react';
import { axisFor, logAxisFor, superscript, type Axis } from '@/lib/ml/chart';
import { bought, curve, mantissa, tenfold, type Along, type ScalingExplorer, type ScalingView } from '@/lib/ml/budget';
import { answerFlops, parts } from '@/lib/ml/scaling';
import { log10 } from '@/lib/ml/strict';
import { Choose, ExplorerFrame, MARKERS, Plot, polyline } from './ml-parts';
import { Table } from './net-parts';
import base from './curriculum.module.css';
import styles from './ml-explorer.module.css';

/*
 * ENG-LLM-A (docs/curriculum/LLM0_LANGUAGE_MODEL_CAPABILITY.md §15.4 A): a made-up scaling law, along one of its two sizes
 * on plain or logarithmic axes, and what a budget buys when it pays for the training and the answers. Every chart says that
 * the numbers are the lesson's own. src/lib/ml/scaling.ts and budget.ts work everything out.
 */
const VIEW_LABEL: Record<ScalingView, string> = { curve: '損失怎麼下降', budget: '同一份預算' };
const OWN = '係數是課程自訂的，不是任何真實模型的結果。';
const NAME: Record<Along, string> = { size: '參數量', data: '訓練 token 數' }, OTHER: Record<Along, Along> = { size: 'data', data: 'size' };
const big = (v: number, digits = 3) => { if (!v) return '0'; const [m, k] = mantissa(v, digits); return m === 1 ? `10${superscript(k)}` : `${m} × 10${superscript(k)}`; };
const three = (v: number) => v.toFixed(3), BEST = '最好', SHORT = '預算不夠';
interface Picks { along: Along; size: number; read: number; logs: boolean; alone: boolean; budget: number; answers: number }
const atFirst = (x: ScalingExplorer): Picks => ({ along: 'size', size: x.size, read: x.read, logs: false, alone: false, budget: x.budgets[0], answers: x.answers[0] });
type Set = (some: Partial<Picks>) => void;
const options = (values: readonly number[], unit: string) => values.map(v => ({ id: String(v), label: v ? `${big(v)} ${unit}` : '不回答' }));

export function ScalingExplorerView({ explorer: x }: { explorer: ScalingExplorer }) {
  const [view, setView] = useState<ScalingView>(x.views[0]), [picks, setPicks] = useState(() => atFirst(x)), set: Set = some => setPicks(old => ({ ...old, ...some }));
  return <ExplorerFrame kind="scaling" {...x} dataset={undefined} labels={VIEW_LABEL} view={view} setView={setView} restore={() => setPicks(atFirst(x))}>
    {view === 'curve' ? <Curve x={x} picks={picks} set={set}/> : <Budget x={x} picks={picks} set={set}/>}
  </ExplorerFrame>;
}

/** An axis of large numbers, in units of a power of ten. */
function plain(values: readonly number[], name: string): { axis: Axis; name: string; of: (v: number) => number } {
  const k = mantissa(values[values.length - 1])[1], unit = Number(`1e${k}`); return { axis: axisFor(0, values[values.length - 1] / unit), name: `${name}（× 10${superscript(k)}）`, of: v => v / unit };
}
function Curve({ x, picks: { along, size, read, logs, alone }, set }: { x: ScalingExplorer; picks: Picks; set: Set }) {
  const other = OTHER[along], held = along === 'size' ? read : size, points = useMemo(() => curve(x, along, held, alone), [x, along, held, alone]), values = points.map(p => p.value), first = points[0], last = points[points.length - 1];
  const wide = logs ? { axis: logAxisFor(first.at, last.at), name: `${NAME[along]}（對數）`, of: log10 } : plain(points.map(p => p.at), NAME[along]);
  const high = logs ? { axis: logAxisFor(Math.min(...values), Math.max(...values)), of: log10 } : { axis: axisFor(alone ? 0 : x.law.floor, Math.max(...values)), of: (v: number) => v };
  const what = alone ? `只看${NAME[along]}的那一項` : '損失', drawn = points.map(p => ({ x: wide.of(p.at), y: high.of(p.value) }));
  return <>
    <div className={styles.controls}>
      <Choose label="沿著哪一個看" value={along} options={(['size', 'data'] as const).map(id => ({ id, label: NAME[id] }))} set={v => set({ along: v as Along })}/>
      <Choose label={`固定的${NAME[other]}`} value={String(held)} options={options(along === 'size' ? x.tokens : x.sizes, along === 'size' ? '個 token' : '個參數')} set={v => set(along === 'size' ? { read: Number(v) } : { size: Number(v) })}/>
      <Choose label="座標軸" value={logs ? 'log' : 'plain'} options={[{ id: 'plain', label: '一般座標' }, { id: 'log', label: '兩軸都用對數座標' }]} set={v => set({ logs: v === 'log' })}/>
      <Choose label="看哪個數字" value={alone ? 'part' : 'loss'} options={[{ id: 'loss', label: '整個損失' }, { id: 'part', label: `扣掉固定的部分，只看${NAME[along]}的那一項` }]} set={v => set({ alone: v === 'part' })}/></div>
    <div className={styles.note} role="status" aria-live="polite">
      <p>{NAME[along]}從 {big(first.at)} 增加到 {big(last.at)}，{what}從 <strong>{three(first.value)}</strong> 降到 <strong>{three(last.value)}</strong>。{alone
        ? `${NAME[along]}每變成 10 倍，這一項就變成原來的 ${three(tenfold(x.law, along))} 倍，所以在兩軸都是對數的圖上是一條直線。`
        : `固定的部分是 ${three(x.law.floor + (along === 'size' ? parts(x.law, first.at, held) : parts(x.law, held, first.at))[other])}：只增加${NAME[along]}，再多也降不到它以下。`}</p></div>
    <p className={styles.illustrative}>{OWN}</p>
    <Plot x={wide.axis} y={high.axis} xName={wide.name} yName={`${what}${logs ? '（對數）' : ''}`} label={`${what}隨${NAME[along]}的變化，${logs ? '兩軸都是對數座標' : '一般座標'}：從 ${three(first.value)} 降到 ${three(last.value)}`}>
      {(px, py) => <><polyline points={polyline(drawn, px, py)} className={styles.series} data-series={0} fill="none"/>{drawn.map(p => <circle key={p.x} cx={px(p.x)} cy={py(p.y)} r={2.5} style={{ fill: 'var(--ml-1)' }}/>)}</>}</Plot>
    <details className={base.details}><summary>圖上的數字</summary><Table name={`${what}的數字`} head={[NAME[along], what]} rows={points.map(p => [big(p.at), p.value.toFixed(4)])}/></details>
  </>;
}

function Budget({ x, picks: { size, budget, answers }, set }: { x: ScalingExplorer; picks: Picks; set: Set }) {
  const { all, at, second, flat } = useMemo(() => bought(x.law, x.sizes, budget, answers), [x, budget, answers]), now = all[x.sizes.indexOf(size)], top = all[at];
  const reached = all.filter(c => c.loss !== undefined), wide = logAxisFor(x.sizes[0], x.sizes[x.sizes.length - 1]), losses = reached.map(c => c.loss!), high = axisFor(x.law.floor, reached.length ? Math.max(...losses) : x.law.floor + 1);
  return <>
    <div className={styles.controls}>
      {x.budgets.length > 1 && <Choose label="總運算量" value={String(budget)} options={options(x.budgets, 'FLOPs')} set={v => set({ budget: Number(v) })}/>}
      {x.answers.length > 1 && <Choose label="之後要回答多少 token" value={String(answers)} options={options(x.answers, '個 token')} set={v => set({ answers: Number(v) })}/>}
      <Choose label="模型大小" value={String(size)} options={options(x.sizes, '個參數')} set={v => set({ size: Number(v) })}/></div>
    <div className={styles.note} role="status" aria-live="polite">
      <p>{big(size)} 個參數：{now.loss === undefined ? `光是回答就要 ${big(answerFlops(size, answers))} FLOPs，${SHORT}，沒有剩下的可以訓練。` : <>能讀 <strong>{big(now.tokens!)}</strong> 個 token，損失 <strong>{three(now.loss)}</strong>。</>}</p>
      {top ? <p>這份預算最好的大小是 <strong>{big(top.params)}</strong> 個參數，損失 {three(top.loss!)}。{flat && `不過最低點附近很平：${big(all[second].params)} 只差不到 0.001，幾乎一樣好。`}</p>
        : <p><strong>列出的大小全部都{SHORT}</strong>：光是回答 {big(answers)} 個 token，最小的模型也要 {big(answerFlops(x.sizes[0], answers))} FLOPs。把總運算量調大，或把回答量調小。</p>}</div>
    <p className={styles.illustrative}>{OWN}同一筆運算量同時付訓練和回答：回答越多，能讀的 token 就越少。訓練用 6 × 參數 × token、回答用 2 × 參數 × token 粗估，沒有算進注意力、記憶體與批次的影響。</p>
    {top && <Plot x={wide} y={high} xName="參數量（對數）" yName="損失" label={`總運算量 ${big(budget)} FLOPs、回答 ${big(answers)} 個 token 時，各種大小的損失：最低點在 ${big(top.params)} 個參數，損失 ${three(top.loss!)}。${reached.length < all.length ? `有 ${all.length - reached.length} 種大小${SHORT}，沒有畫出來。` : ''}`}>
      {(px, py) => { const X = px(log10(top.params)), Y = py(top.loss!); return <>
        <polyline points={polyline(reached.map(c => ({ x: log10(c.params), y: c.loss! })), px, py)} className={styles.series} data-series={0} fill="none"/>{reached.map(c => <circle key={c.params} cx={px(log10(c.params))} cy={py(c.loss!)} r={2.5} style={{ fill: 'var(--ml-1)' }}/>)}
        {now.loss !== undefined && <g className={styles.point} data-series={1}>{MARKERS[1](px(log10(size)), py(now.loss))}</g>}
        <line x1={X} x2={X} y1={Y - 6} y2={Y - 22} style={{ stroke: 'var(--text)' }}/><text x={X} y={Y - 26} textAnchor="middle" className={styles.name}>{BEST}</text></>; }}</Plot>}
    {top && <p className={base.muted}>{now.loss === undefined ? `現在選的大小${SHORT}，圖上沒有方塊。` : '方塊是現在選的大小。'}「{BEST}」指著最低點。{reached.length < all.length && `有 ${all.length - reached.length} 種大小${SHORT}，圖上沒有畫，下表有列出。`}</p>}
    <Table name="各種大小的比較" caption="同一份預算，各種大小的結果（● 是現在選的）" head={['參數量', '能讀的 token', '損失', '說明']} rows={all.map((c, i) => [`${big(c.params)}${c.params === size ? ' ●' : ''}`, c.tokens === undefined ? '—' : big(c.tokens), c.loss === undefined ? '—' : three(c.loss), c.loss === undefined ? SHORT : i === at ? BEST : ''])}/>
  </>;
}
