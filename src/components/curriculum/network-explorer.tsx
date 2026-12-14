'use client';

import { useId, useMemo, useState } from 'react';
import { axisFor, shownNumber, type Axis } from '@/lib/ml/chart';
import { columnOf, rowsOf, type MlDataset } from '@/lib/ml/data';
import { labelledRows, type NetworkExplorer, type NetworkView } from '@/lib/ml/deep';
import { activate, forward, saysOf, type Activation, type Labelled, type NetLayer, type NetSpec } from '@/lib/ml/net';
import { Choose, ExplorerFrame, high, Legend, low, MARKERS, named, Plot, Range, W, within } from './ml-parts';
import { regionPath } from './ml-plane';
import base from './curriculum.module.css';
import styles from './ml-explorer.module.css';

/*
 * ENG-DL1 (DE1, docs/curriculum/DL1A_NETWORK_SURFACE_ENGINE.md): a small network whose weights are given, or set by hand.
 * Every number is worked out here by src/lib/ml/net.ts; nothing is trained.
 */
const VIEW_LABEL: Record<NetworkView, string> = { neuron: '調一個神經元', forward: '逐層計算', matrix: '寫成矩陣', boundary: '把平面切開', table: '資料表' };
export const ACTIVATION_LABEL: Record<Activation, string> = { identity: '不彎（恆等）', step: '門檻', sigmoid: 'sigmoid', tanh: 'tanh', relu: 'ReLU', gelu: 'GELU' };
const num = (v: number) => shownNumber(v, 2), factor = (v: number) => v < 0 ? `(${num(v)})` : num(v);
/** The weighted sum written out: 0.5 × 2 + (-1) × 1 + 0.5. */
const sumOf = (weights: readonly number[], x: readonly number[], bias: number) => `${weights.map((w, j) => `${factor(w)} × ${factor(x[j])}`).join(' + ')} + ${factor(bias)}`;

interface ViewProps { x: NetworkExplorer; d?: MlDataset }
export function NetworkExplorerView({ explorer: x, dataset: d }: { explorer: NetworkExplorer; dataset?: MlDataset }) {
  const [view, setView] = useState<NetworkView>(x.views[0]), [net, setNet] = useState(0), [at, setAt] = useState(x.at);
  const spec = x.nets[net].net, pick = x.nets.length > 1 && <Choose label="網路" value={String(net)} options={x.nets.map((n, i) => ({ id: String(i), label: n.label }))} set={v => setNet(Number(v))}/>;
  const inputs = x.at.map((_, j) => <Range key={j} label={`輸入${within(spec.inputs[j])}`.trim()} shown={num(at[j])} {...x.input[j]} value={at[j]} set={v => setAt(old => old.map((o, i) => i === j ? v : o))}/>);
  return <ExplorerFrame kind="network" {...x} dataset={d} labels={VIEW_LABEL} view={view} setView={setView} restore={() => { setNet(0); setAt(x.at); }}>
    {view === 'neuron' ? <NeuronView x={x} d={d}/> : view === 'boundary' ? <BoundaryView x={x} d={d} net={spec} pick={pick}/>
      : view === 'matrix' ? <MatrixView net={spec} at={at} controls={<div className={styles.controls}>{pick}{inputs}</div>}/> : <ForwardView net={spec} at={at} controls={<div className={styles.controls}>{pick}{inputs}</div>}/>}
  </ExplorerFrame>;
}
const Table = ({ name, caption = name, head, rows }: { name: string; caption?: string; head: string[]; rows: (string | number)[][] }) => <div className={styles.tableWrap} data-tall={rows.length > 10 || undefined} tabIndex={0} role="region" aria-label={name}><table className={styles.table}>
  <caption>{caption}</caption><thead><tr>{head.map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>
  <tbody>{rows.map((r, i) => <tr key={i}>{r.map((v, j) => j ? <td key={j} data-number={typeof v === 'number' || undefined}>{typeof v === 'number' ? num(v) : v}</td> : <th key={j} scope="row">{v}</th>)}</tr>)}</tbody></table></div>;

// ---- the plane ----------------------------------------------------------------------------------------------------
const CELLS = 60;
/** The labelled rows on the plane of the two inputs, over where `says` gives each label. */
function Cut({ x, d, target, points, says, label }: { x: NetworkExplorer; d: MlDataset; target: string; points: Labelled[]; says: (at: number[]) => number; label: string }) {
  const id = useId(), column = columnOf(d, target), names = column.type === 'category' ? column.values : [];
  const axis = (j: number): Axis => { const v = points.map(p => p.x[j]), a = low(v), b = high(v), pad = (b - a) / 4; return axisFor(a - pad, b + pad); };
  const ax = axis(0), ay = axis(1), middle = (a: Axis, i: number) => a.lo + (a.hi - a.lo) * (i + 0.5) / CELLS;
  const grid = Array.from({ length: CELLS }, (_, j) => Array.from({ length: CELLS }, (_, i) => says([middle(ax, i), middle(ay, j)])));
  return <>
    <Plot x={ax} y={ay} xName={named(columnOf(d, x.columns![0]))} yName={named(columnOf(d, x.columns![1]))} label={label}>{(px, py) => <>
      <defs><pattern id={id} patternUnits="userSpaceOnUse" width="7" height="7"><path d="M0 7L7 0" className={styles.hatch}/></pattern></defs>
      {[0, 1].map(k => { const path = regionPath(grid, k, ax, ay, px, py); return <g key={k}><path d={path} className={styles.region} data-series={k}/>{k > 0 && <path d={path} fill={`url(#${id})`}/>}</g>; })}
      {points.map((p, i) => <g key={i} className={styles.point} data-series={p.label}>{MARKERS[p.label](px(p.x[0]), py(p.x[1]))}</g>)}</>}</Plot>
    <Legend label="標籤的圖例" items={names.map((name, kind) => ({ name: `${column.label}：${name}（${kind}）`, kind }))}/>
    <p className={base.muted}>底色是網路在那個位置的答案，點是資料表的列。</p>
  </>;
}
function useTarget(x: NetworkExplorer, d: MlDataset) {
  const [target, setTarget] = useState(x.targets![0]), points = useMemo(() => labelledRows(d, x.columns!, target), [d, x.columns, target]);
  return { target, points, pickTarget: x.targets!.length > 1 && <Choose label="要學的標籤" value={target} options={x.targets!.map(t => ({ id: t, label: columnOf(d, t).label }))} set={setTarget}/> };
}

// ---- one neuron by hand -------------------------------------------------------------------------------------------
function NeuronView({ x, d: given }: ViewProps) {
  const d = given!, start = x.neuron!, [weights, setWeights] = useState<number[]>(start.weights), [bias, setBias] = useState(start.bias), { target, points, pickTarget } = useTarget(x, d);
  const sum = (at: readonly number[]) => weights[0] * at[0] + weights[1] * at[1] + bias, says = (at: readonly number[]) => activate('step', sum(at)), right = points.filter(p => says(p.x) === p.label).length, inputs = x.nets[0].net.inputs;
  return <>
    <div className={styles.controls}>{pickTarget}
      {weights.map((w, j) => <Range key={j} label={`${within(inputs[j])}的權重`.trim()} shown={num(w)} {...start.range} value={w} set={v => setWeights(old => old.map((o, i) => i === j ? v : o))}/>)}
      <Range label="偏差" shown={num(bias)} {...start.range} value={bias} set={setBias}/>
    </div>
    <Cut x={x} d={d} target={target} points={points} says={says} label={`一個神經元把平面切成兩半；${points.length} 列裡對了 ${right} 列，每一列見下方表格`}/>
    <p className={styles.note} role="status" aria-live="polite">加總 ＝ {factor(weights[0])} × {inputs[0]} + {factor(weights[1])} × {inputs[1]} + {factor(bias)}；不小於 0 就答 1。{rowsOf(d).length} 列裡對了 <strong>{right}</strong> 列。</p>
    <Table name="每一列的答案" head={['列', ...inputs, '加總', '答案', '正確答案', '對嗎']} rows={points.map((p, i) => [i + 1, p.x[0], p.x[1], sum(p.x), says(p.x), p.label, says(p.x) === p.label ? '對' : '不對'])}/>
  </>;
}

// ---- layer by layer -----------------------------------------------------------------------------------------------
function ForwardView({ net, at, controls }: { net: NetSpec; at: number[]; controls: React.ReactNode }) {
  const run = forward(net, at), { layers, output } = run, columns = [at, ...layers.map(l => l.answers)], H = Math.max(...columns.map(c => c.length)) * 62 + 30;
  const cx = (i: number) => 34 + (W - 68) * i / (columns.length - 1), cy = (i: number, j: number) => 22 + (H - 22) * (j + 0.5) / columns[i].length;
  return <>
    {controls}
    <svg className={styles.chart} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`網路圖：${net.inputs.length} 個輸入，接著 ${net.layers.length} 層，各有 ${net.layers.map(l => l.bias.length).join('、')} 個神經元；每一個的數字見下方表格`}>
      {net.layers.map((l, i) => l.weights.map((row, to) => row.map((w, from) => w !== 0 && <line key={`${i}-${to}-${from}`} x1={cx(i)} y1={cy(i, from)} x2={cx(i + 1)} y2={cy(i + 1, to)} className={styles.wire} data-negative={w < 0 || undefined}/>)))}
      {columns.map((c, i) => <g key={i}><text x={cx(i)} y={14} textAnchor="middle" className={styles.name}>{i ? i === columns.length - 1 ? '輸出層' : `第 ${i} 層` : '輸入'}</text>
        {c.map((v, j) => <g key={j}><circle cx={cx(i)} cy={cy(i, j)} r={23} className={styles.unit}/><text x={cx(i)} y={cy(i, j) + 4} textAnchor="middle" className={styles.name}>{shownNumber(v)}</text></g>)}</g>)}
    </svg>
    <p className={base.muted}>圓圈裡是那個神經元傳出去的數字（最多兩位小數）。實線是正的權重，虛線是負的。</p>
    <Table name="每個神經元的計算" head={['神經元', '加總', '激活函數', '傳出去']} rows={net.layers.flatMap((l, i) => l.weights.map((row, k) => [`第 ${i + 1} 層之 ${k + 1}`, `${sumOf(row, columns[i], l.bias[k])} = ${num(layers[i].sums[k])}`, ACTIVATION_LABEL[l.activation], layers[i].answers[k]]))}/>
    <p className={styles.note} role="status" aria-live="polite">輸出{net.softmax ? '（經過 softmax）' : ''}：<strong>{output.map(num).join('、')}</strong>。</p>
  </>;
}

// ---- a layer as a matrix ------------------------------------------------------------------------------------------
const bracket = (rows: number[][]) => `[${rows.map(r => `[${r.map(num).join(', ')}]`).join(', ')}]`;
const size = (l: NetLayer) => l.weights.length * l.weights[0].length + l.bias.length;
function MatrixView({ net, at, controls }: { net: NetSpec; at: number[]; controls: React.ReactNode }) {
  const [picked, setPicked] = useState(0), i = Math.min(picked, net.layers.length - 1), l = net.layers[i], { layers } = forward(net, at), into = i ? layers[i - 1].answers : at, names = into.map((_, j) => i ? `第 ${i} 層之 ${j + 1}` : net.inputs[j]);
  return <>
    {controls}
    {net.layers.length > 1 && <div className={styles.controls}><Choose label="哪一層" value={String(i)} options={net.layers.map((_, k) => ({ id: String(k), label: k === net.layers.length - 1 ? `第 ${k + 1} 層（輸出層）` : `第 ${k + 1} 層` }))} set={v => setPicked(Number(v))}/></div>}
    <Table name="權重矩陣 W 與偏差 b" caption={`W 是 ${l.weights.length} × ${into.length} 的矩陣：一列是一個神經元，一欄是一個輸入`} head={['神經元', ...names, '偏差 b']} rows={l.weights.map((row, k) => [`之 ${k + 1}`, ...row, l.bias[k]])}/>
    <div className={styles.note} role="status" aria-live="polite">
      <p>z ＝ W x ＋ b，其中 x ＝ [{into.map(num).join(', ')}]</p>
      <p>W x ＝ [{l.weights.map(row => num(row.reduce((s, w, j) => s + w * into[j], 0))).join(', ')}]</p>
      <p>z ＝ [<strong>{layers[i].sums.map(num).join(', ')}</strong>]，再經過{within(ACTIVATION_LABEL[l.activation]).trimEnd()}：[{layers[i].answers.map(num).join(', ')}]</p>
    </div>
    <p className={base.muted}>寫成程式的樣子：W ＝ <code>{bracket(l.weights)}</code>，b ＝ <code>[{l.bias.map(num).join(', ')}]</code>。</p>
    <Table name="每一層的參數" head={['層', '權重', '偏差', '合計']} rows={[...net.layers.map((k, n) => [`第 ${n + 1} 層`, `${k.weights.length} × ${k.weights[0].length} = ${size(k) - k.bias.length}`, k.bias.length, size(k)]), ['整個網路', '', '', net.layers.reduce((s, k) => s + size(k), 0)]]}/>
  </>;
}

// ---- where it says which ------------------------------------------------------------------------------------------
function BoundaryView({ x, d: given, net, pick }: ViewProps & { net: NetSpec; pick: React.ReactNode }) {
  const d = given!, { target, points, pickTarget } = useTarget(x, d), says = (at: readonly number[]) => saysOf(forward(net, at).output), right = points.filter(p => says(p.x) === p.label).length, hidden = net.layers.slice(0, -1);
  return <>
    <div className={styles.controls}>{pick}{pickTarget}</div>
    <Cut x={x} d={d} target={target} points={points} says={says} label={`網路把平面切開的樣子；${points.length} 列裡對了 ${right} 列，每一列見下方表格`}/>
    <p className={styles.note} role="status" aria-live="polite">{points.length} 列裡對了 <strong>{right}</strong> 列。</p>
    <Table name="每一列走過網路" head={['列', ...net.inputs, ...hidden.flatMap((l, i) => l.bias.map((_, k) => `第 ${i + 1} 層之 ${k + 1}`)), '輸出', '答案', '正確答案']}
      rows={points.map((p, i) => { const { layers, output } = forward(net, p.x); return [i + 1, ...p.x, ...layers.slice(0, -1).flatMap(l => l.answers), output.map(num).join('、'), saysOf(output), p.label]; })}/>
  </>;
}
