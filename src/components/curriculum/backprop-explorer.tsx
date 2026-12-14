'use client';

import { useMemo, useState } from 'react';
import { StepForward } from 'lucide-react';
import { axisFor, shownLarge } from '@/lib/ml/chart';
import type { BackpropExplorer, BackpropView } from '@/lib/ml/learn';
import { backprop, meanGradient, meanLoss, measuredGradient, updated, workOfSizes, type Gradient } from '@/lib/ml/train';
import { slopeOf, type NetSpec } from '@/lib/ml/net';
import { Choose, ExplorerFrame, high, Plot, polyline, Range } from './ml-parts';
import { ACTIVATION_LABEL, factor, NetDrawing, sumOf, Table } from './net-parts';
import base from './curriculum.module.css';
import styles from './ml-explorer.module.css';

/*
 * ENG-DL2 (DE3, docs/curriculum/DL2A_GRAPH_TRAINING_ENGINE.md): backpropagation of a small network whose weights the
 * lesson gives. Every number is worked out here by src/lib/ml/train.ts.
 */
const VIEW_LABEL: Record<BackpropView, string> = { passes: '前向與反向', check: '用差分檢查', update: '更新權重', work: '要算多少次' };
const num = (v: number) => Number.isFinite(v) ? shownLarge(v, 2) : '太大了';

export function BackpropExplorerView({ explorer: x }: { explorer: BackpropExplorer }) {
  const [view, setView] = useState<BackpropView>(x.views[0]);
  return <ExplorerFrame kind="backprop" {...x} dataset={undefined} labels={VIEW_LABEL} view={view} setView={setView} restore={() => {}}>
    {view === 'passes' ? <PassesView x={x}/> : view === 'check' ? <CheckView x={x}/> : view === 'update' ? <UpdateView x={x}/> : <WorkView x={x}/>}
  </ExplorerFrame>;
}
const neuron = (l: number, i: number) => `第 ${l + 1} 層之 ${i + 1}`;
/** Every weight and bias in order, with its name on the page. */
const everyPlace = (net: NetSpec) => net.layers.flatMap((layer, l) => layer.weights.flatMap((row, i) => [...row.map((_, j) => ({ layer: l, neuron: i, input: j, name: `${neuron(l, i)}，來自 ${l ? neuron(l - 1, j) : net.inputs[j]}` })), { layer: l, neuron: i, input: -1, name: `${neuron(l, i)}，偏差` }]));
const pick = (weights: number[][][], bias: number[][], p: { layer: number; neuron: number; input: number }) => p.input < 0 ? bias[p.layer][p.neuron] : weights[p.layer][p.neuron][p.input];

// ---- the two passes -----------------------------------------------------------------------------------------------
const STAGES = ['前向：從輸入算到輸出', '損失：離目標多遠', '反向：每個神經元的誤差訊號', '梯度：訊號乘上進來的數字'];
function PassesView({ x: { net, loss, rows } }: { x: BackpropExplorer }) {
  const [at, setAt] = useState(0), [stage, setStage] = useState(0), { run, loss: value, signals, gradient } = useMemo(() => backprop(net, rows[at], loss), [net, rows, at, loss]), { x, t } = rows[at], into = [x, ...run.layers.map(l => l.answers)], last = net.layers.length - 1;
  return <>
    {rows.length > 1 && <div className={styles.controls}><Choose label="哪一列資料" value={String(at)} options={rows.map((r, i) => ({ id: String(i), label: `${net.inputs.map((n, j) => `${n} ${num(r.x[j])}`).join('、')}，目標 ${r.t.map(num).join('、')}` }))} set={v => { setAt(Number(v)); setStage(0); }}/></div>}
    <div className={base.vizControls}><button type="button" disabled={stage === STAGES.length - 1} onClick={() => setStage(stage + 1)}><StepForward size={14} aria-hidden/>下一步</button><button type="button" disabled={!stage} onClick={() => setStage(0)}>重來</button></div>
    <p className={styles.note} role="status" aria-live="polite">第 {stage + 1} 步，共 {STAGES.length} 步。<strong>{STAGES[stage]}</strong>。</p>
    <NetDrawing net={net} columns={into} below={stage < 2 ? undefined : [x.map(() => undefined), ...signals.map(s => s.map(num))]} about={stage < 2 ? '每一個的數字見下方表格' : '圓圈下面是誤差訊號，數字見下方表格'}/>
    <p className={base.muted}>圓圈裡是傳出去的數字{stage < 2 ? '' : '，圓圈下面的粗體數字是誤差訊號'}。實線是正的權重，虛線是負的。</p>
    <Table name="前向" head={['神經元', '加總', '激活函數', '傳出去']} rows={net.layers.flatMap((l, i) => l.weights.map((row, k) => [neuron(i, k), `${sumOf(row, into[i], l.bias[k])} = ${num(run.layers[i].sums[k])}`, ACTIVATION_LABEL[l.activation], num(run.layers[i].answers[k])]))}/>
    {stage > 0 && <p className={styles.note}>輸出 {run.output.map(num).join('、')}，目標 {t.map(num).join('、')}，{loss === 'squared' ? '平方誤差' : '交叉熵'}是 <strong>{num(value)}</strong>。</p>}
    {stage > 1 && <p className={base.muted}>誤差訊號：那個神經元的加總增加一點點時，損失跟著增加幾倍。</p>}
    {stage > 1 && <Table name="誤差訊號" head={['神經元', '怎麼算', '誤差訊號']} rows={net.layers.flatMap((_, i) => i).reverse().flatMap(i => signals[i].map((s, k) => [neuron(i, k),
      i === last ? loss === 'entropy' ? `${num(run.output[k])} − ${num(t[k])}` : `2 × (${num(run.output[k])} − ${num(t[k])}) × ${factor(slopeOf(net.layers[i].activation, run.layers[i].sums[k]))}`
        : `(${net.layers[i + 1].weights.map((row, n) => `${factor(row[k])} × ${factor(signals[i + 1][n])}`).join(' + ')}) × ${factor(slopeOf(net.layers[i].activation, run.layers[i].sums[k]))}`, num(s)]))}/>}
    {stage > 2 && <Table name="每個權重的梯度" head={['權重', '怎麼算', '梯度']} rows={everyPlace(net).map(p => [p.name, p.input < 0 ? '誤差訊號本身' : `${factor(signals[p.layer][p.neuron])} × ${factor(into[p.layer][p.input])}`, num(pick(gradient.weights, gradient.bias, p))])}/>}
  </>;
}

// ---- the check ----------------------------------------------------------------------------------------------------
function CheckView({ x: { net, loss, rows } }: { x: BackpropExplorer }) {
  const [slip, setSlip] = useState(false), list = useMemo(() => { const g = meanGradient(net, rows, loss, slip); return everyPlace(net).map(p => ({ ...p, ours: pick(g.weights, g.bias, p), measured: measuredGradient(net, rows, loss, p) })); }, [net, rows, loss, slip]), wrong = list.filter(p => Math.abs(p.ours - p.measured) > 1e-6).length;
  return <>
    <div className={styles.controls}><label className={styles.check}><input type="checkbox" checked={slip} onChange={e => setSlip(e.target.checked)}/>故意漏乘隱藏層激活函數的斜率</label></div>
    <p className={base.muted}>差分：把那一個權重往兩邊各移 0.00001，兩次損失的差再除以 0.00002。{rows.length > 1 && `兩邊都是 ${rows.length} 列的平均。`}</p>
    <Table name="反向傳播的梯度與差分" head={['權重', '反向傳播', '差分', '相差']} rows={list.map(p => [p.name, p.ours.toFixed(6), p.measured.toFixed(6), Math.abs(p.ours - p.measured) > 1e-6 ? Math.abs(p.ours - p.measured).toFixed(6) : '吻合'])}/>
    <p className={styles.note} role="status" aria-live="polite">{wrong ? <><strong>{wrong}</strong> 個梯度和差分對不上，程式有錯。</> : <>{list.length} 個梯度都和差分吻合（相差不到 0.000001）。</>}</p>
  </>;
}

// ---- the update ---------------------------------------------------------------------------------------------------
const MOST_STEPS = 200;
function UpdateView({ x: { net: first, loss, rows, rates } }: { x: BackpropExplorer }) {
  const [rate, setRate] = useState(rates[0]), [steps, setSteps] = useState(0);
  const { net, before, gradient, losses } = useMemo(() => {
    let net = first, before = first, gradient: Gradient | undefined; const losses = [meanLoss(first, rows, loss)];
    for (let k = 0; k < steps; k++) { gradient = meanGradient(net, rows, loss); before = net; net = updated(net, gradient, rate); losses.push(meanLoss(net, rows, loss)); }
    return { net, before, gradient, losses };
  }, [first, rows, loss, rate, steps]);
  const of = (n: NetSpec, p: ReturnType<typeof everyPlace>[number]) => pick(n.layers.map(l => l.weights), n.layers.map(l => l.bias), p);
  return <>
    <div className={styles.controls}><Choose label="學習率" value={String(rate)} options={rates.map(r => ({ id: String(r), label: String(r) }))} set={v => { setRate(Number(v)); setSteps(0); }}/></div>
    <div className={base.vizControls}>{[1, 10, 50].map(n => <button key={n} type="button" disabled={steps >= MOST_STEPS} onClick={() => setSteps(Math.min(MOST_STEPS, steps + n))}><StepForward size={14} aria-hidden/>走 {n} 步</button>)}<button type="button" disabled={!steps} onClick={() => setSteps(0)}>回到起點</button></div>
    <Plot x={axisFor(0, Math.max(10, steps))} y={axisFor(0, Math.max(1e-6, high(losses.filter(Number.isFinite))))} xName="步數" yName={rows.length > 1 ? '平均損失' : '損失'} label={`走了 ${steps} 步，損失從 ${num(losses[0])} 變成 ${num(losses[steps])}`}>{(px, py) => <><polyline points={polyline(losses.map((y, i) => ({ x: i, y })), px, py)} className={styles.series} data-series={0}/><circle cx={px(steps)} cy={py(losses[steps])} r={4} className={styles.point} data-series={0}/></>}</Plot>
    <p className={styles.note} role="status" aria-live="polite">走了 <strong>{steps}</strong> 步：損失從 {num(losses[0])} 變成 <strong>{num(losses[steps])}</strong>。</p>
    <Table name="權重" caption={gradient ? `最後一步：新的權重 ＝ 舊的 − ${rate} × 梯度` : '還沒更新的權重'} head={gradient ? ['權重', '舊的', '梯度', '新的'] : ['權重', '目前的值']} rows={everyPlace(net).map(p => gradient ? [p.name, ...[of(before, p), pick(gradient.weights, gradient.bias, p), of(net, p)].map(num)] : [p.name, num(of(net, p))])}/>
  </>;
}

// ---- the work -----------------------------------------------------------------------------------------------------
const grouped = (n: number) => String(n).replace(/\B(?=(\d{3})+$)/g, ',');
function WorkView({ x: { net } }: { x: BackpropExplorer }) {
  const [width, setWidth] = useState(net.layers[0].bias.length), [hidden, setHidden] = useState(Math.max(1, net.layers.length - 1)), sizes = [net.inputs.length, ...Array<number>(hidden).fill(width), net.layers[net.layers.length - 1].bias.length], w = workOfSizes(sizes), both = w.forward + w.backward;
  return <>
    <div className={styles.controls}><Range label="隱藏層的神經元" shown={`${width} 個`} min={1} max={100} value={width} set={setWidth}/><Range label="隱藏層" shown={`${hidden} 層`} min={1} max={5} value={hidden} set={setHidden}/></div>
    <Table name="一列資料要做幾次權重的乘法" head={['做法', '乘法次數']} rows={[['前向一趟', grouped(w.forward)], ['反向一趟', grouped(w.backward)], ['反向傳播：前向加反向', grouped(both)], ['差分：每個參數重算兩趟', grouped(w.measured)]]}/>
    <p className={styles.note} role="status" aria-live="polite">{sizes.join('-')} 的網路有 {grouped(w.parameters)} 個參數。差分的乘法是反向傳播的 <strong>{grouped(Math.round(w.measured / both))}</strong> 倍。</p>
    <p className={base.muted}>只算權重的乘法；激活函數與加法沒有算進來。</p>
  </>;
}
