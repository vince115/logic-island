'use client';

import { useState } from 'react';
import { axisFor, logAxisFor, shownLarge, shownNumber, shownSmall } from '@/lib/ml/chart';
import { DEEPEST, throughLayers, type ActivationExplorer, type ActivationView } from '@/lib/ml/deep';
import { activate, crossEntropy, scoresLoss, slopeOf, softmax, type Activation } from '@/lib/ml/net';
import { exp, log10 } from '@/lib/ml/strict';
import { Choose, ExplorerFrame, high, Legend, low, MARKERS, Plot, polyline, Range, W, within } from './ml-parts';
import { ACTIVATION_LABEL } from './network-explorer';
import base from './curriculum.module.css';
import styles from './ml-explorer.module.css';

/*
 * ENG-DL1 (DE1, docs/curriculum/DL1A_NETWORK_SURFACE_ENGINE.md): the curves between the layers of a network and the losses
 * after the last one. Every number is worked out here by src/lib/ml/net.ts.
 */
const VIEW_LABEL: Record<ActivationView, string> = { shape: '曲線與斜率', deep: '穿過很多層', softmax: 'softmax', loss: '兩種損失' };
const num = (v: number) => shownNumber(v, 2), small = (v: number) => v < 0 ? `-${shownSmall(-v)}` : shownSmall(v);
export function ActivationExplorerView({ explorer: x }: { explorer: ActivationExplorer }) {
  const [view, setView] = useState<ActivationView>(x.views[0]), [kind, setKind] = useState(x.kinds[0]);
  const pick = x.kinds.length > 1 && <Choose label="激活函數" value={kind} options={x.kinds.map(k => ({ id: k, label: ACTIVATION_LABEL[k] }))} set={v => setKind(v as Activation)}/>;
  return <ExplorerFrame kind="activation" {...x} dataset={undefined} labels={VIEW_LABEL} view={view} setView={setView} restore={() => setKind(x.kinds[0])}>
    {view === 'shape' ? <ShapeView kinds={x.kinds} kind={kind} pick={pick}/> : view === 'deep' ? <DeepView kinds={x.kinds} kind={kind} pick={pick}/> : view === 'softmax' ? <SoftmaxView x={x}/> : <LossView/>}
  </ExplorerFrame>;
}
interface KindProps { kinds: Activation[]; kind: Activation; pick: React.ReactNode }
const GRID = Array.from({ length: 121 }, (_, i) => -6 + i / 10);

function ShapeView({ kinds, kind, pick }: KindProps) {
  const [z, setZ] = useState(1), curve = GRID.map(v => ({ x: v, y: activate(kind, v) })), slope = GRID.map(v => ({ x: v, y: slopeOf(kind, v) })), all = [...curve, ...slope].map(p => p.y);
  // A step is drawn as two flat pieces: joined, it would look like a steep slope.
  const pieces = kind === 'step' ? [curve.filter(p => p.x < 0), curve.filter(p => p.x >= 0)] : [curve];
  return <>
    <div className={styles.controls}>{pick}<Range label="加總 z" shown={num(z)} min={-6} max={6} step={0.1} value={z} set={setZ}/></div>
    <Plot x={axisFor(-6, 6)} y={axisFor(low(all), high(all))} xName="加總 z" yName="傳出去的值與斜率" label={`${within(ACTIVATION_LABEL[kind]).trimStart()}的曲線與它的斜率；在 z ＝ ${num(z)} 的數字見下方表格`}>{(px, py) => <>
      <line x1={px(-6)} x2={px(6)} y1={py(0)} y2={py(0)} className={styles.axis}/><line x1={px(z)} x2={px(z)} y1={0} y2={240} className={styles.marker}/>
      {pieces.map((p, i) => <polyline key={i} points={polyline(p, px, py)} className={styles.series} data-series={0}/>)}<polyline points={polyline(slope, px, py)} className={styles.series} data-series={1}/>
      <g className={styles.point} data-series={0}>{MARKERS[0](px(z), py(activate(kind, z)))}</g><g className={styles.point} data-series={1}>{MARKERS[1](px(z), py(slopeOf(kind, z)))}</g></>}</Plot>
    <Legend label="曲線的圖例" items={[{ name: ACTIVATION_LABEL[kind], kind: 0, line: true }, { name: '它的斜率', kind: 1, line: true }]}/>
    <p className={styles.note} role="status" aria-live="polite">z ＝ {num(z)} 時，{within(ACTIVATION_LABEL[kind]).trimStart()}傳出 <strong>{num(activate(kind, z))}</strong>，斜率是 <strong>{small(slopeOf(kind, z))}</strong>。</p>
    <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="各種激活函數在同一個 z"><table className={styles.table}><caption>各種激活函數在 z ＝ {num(z)}</caption>
      <thead><tr><th scope="col">激活函數</th><th scope="col">傳出去</th><th scope="col">斜率</th></tr></thead>
      <tbody>{kinds.map(k => <tr key={k}><th scope="row">{ACTIVATION_LABEL[k]}</th><td data-number>{num(activate(k, z))}</td><td data-number>{small(slopeOf(k, z))}</td></tr>)}</tbody></table></div>
  </>;
}

function DeepView({ kinds, kind, pick }: KindProps) {
  const [z, setZ] = useState(1), [layers, setLayers] = useState(10), slope = slopeOf(kind, z), through = Array.from({ length: layers + 1 }, (_, n) => ({ x: n, y: throughLayers(slope, n) })), alive = slope > 0;
  return <>
    <div className={styles.controls}>{pick}<Range label="每一層的加總 z" shown={num(z)} min={-6} max={6} step={0.1} value={z} set={setZ}/><Range label="層數" shown={String(layers)} min={1} max={DEEPEST} value={layers} set={setLayers}/></div>
    {alive && <Plot x={axisFor(0, layers)} y={logAxisFor(Math.min(...through.map(p => p.y)), Math.max(...through.map(p => p.y)))} xName="穿過幾層" yName="剩下的斜率（對數刻度）" label={`穿過 ${layers} 層${within(ACTIVATION_LABEL[kind])}之後，斜率剩下 ${small(through[layers].y)}`}>{(px, py) => <>
      <polyline points={polyline(through.map(p => ({ x: p.x, y: log10(p.y) })), px, py)} className={styles.series} data-series={0}/>
      <g className={styles.point} data-series={0}>{through.map(p => <g key={p.x}>{MARKERS[0](px(p.x), py(log10(p.y)))}</g>)}</g></>}</Plot>}
    <p className={styles.note} role="status" aria-live="polite">{alive ? <>每一層乘上 {small(slope)}，{layers} 層之後剩下 <strong>{small(through[layers].y)}</strong>。</> : <>{within(ACTIVATION_LABEL[kind]).trimStart()}在 z ＝ {num(z)} 的斜率是 <strong>0</strong>：只穿過一層，就什麼都不剩。</>}</p>
    <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="各種激活函數穿過很多層"><table className={styles.table}><caption>每一層的 z 都是 {num(z)}，穿過 {layers} 層</caption>
      <thead><tr><th scope="col">激活函數</th><th scope="col">一層的斜率</th><th scope="col">{layers} 層相乘</th></tr></thead>
      <tbody>{kinds.map(k => <tr key={k}><th scope="row">{ACTIVATION_LABEL[k]}</th><td data-number>{small(slopeOf(k, z))}</td><td data-number>{small(throughLayers(slopeOf(k, z), layers))}</td></tr>)}</tbody></table></div>
    <p className={base.muted}>這裡把每個權重都當成 1，只看激活函數的影響。真的網路還會再乘上各層的權重。</p>
  </>;
}

function SoftmaxView({ x }: { x: ActivationExplorer }) {
  const { classes, start, truth: first } = x.scores!, [own, setOwn] = useState(start), [shift, setShift] = useState(0), [truth, setTruth] = useState(first);
  const scores = own.map(s => s + shift), shares = softmax(scores), rowH = 34, L = 92, reach = W - L - 64, H = classes.length * rowH + 8;
  return <>
    <div className={styles.controls}>{classes.map((c, i) => <Range key={c} label={`「${c}」的分數`} shown={num(own[i])} min={-10} max={10} step={0.1} value={own[i]} set={v => setOwn(old => old.map((o, j) => j === i ? v : o))}/>)}
      <Range label="每個分數都加上" shown={num(shift)} min={0} max={10} step={1} value={shift} set={setShift}/>
      <Choose label="正確答案" value={String(truth)} options={classes.map((c, i) => ({ id: String(i), label: c }))} set={v => setTruth(Number(v))}/></div>
    <svg className={styles.chart} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`softmax 之後的機率：${classes.map((c, i) => `${c} ${small(shares[i])}`).join('，')}`}>
      <line x1={L} x2={L} y1={4} y2={H - 4} className={styles.axis}/>
      {classes.map((c, i) => { const w = Math.round(shares[i] * reach * 100) / 100, y = i * rowH + 12; return <g key={c}><text x={L - 6} y={y + 12} textAnchor="end" className={styles.name}>{c}{i === truth ? '（正確）' : ''}</text>
        <rect x={L} y={y} width={w} height={16} rx={2} className={styles.bar}/><text x={L + w + 5} y={y + 12} className={styles.tick}>{small(shares[i])}</text></g>; })}
    </svg>
    <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="softmax 的計算"><table className={styles.table}><caption>分數 → e 的次方 → 除以總和</caption>
      <thead><tr>{['類別', '分數 z', 'e 的 z 次方', '機率'].map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>
      <tbody>{classes.map((c, i) => <tr key={c}><th scope="row">{c}</th><td data-number>{num(scores[i])}</td><td data-number>{scores[i] < -4 ? small(exp(scores[i])) : shownLarge(exp(scores[i]), 2)}</td><td data-number>{small(shares[i])}</td></tr>)}</tbody></table></div>
    <p className={styles.note} role="status" aria-live="polite">正確答案「{classes[truth]}」的機率是 {small(shares[truth])}，交叉熵 ＝ −ln({small(shares[truth])}) ＝ <strong>{small(scoresLoss(scores, truth))}</strong>。</p>
  </>;
}

/** Of a yes-or-no question whose answer is yes. By the score z, with p = sigmoid(z). */
const squared = (z: number) => { const p = activate('sigmoid', z); return { loss: (p - 1) * (p - 1), slope: 2 * (p - 1) * p * (1 - p) }; };
const entropy = (z: number) => { const p = activate('sigmoid', z); return { loss: crossEntropy(p), slope: p - 1 }; };
function LossView() {
  const [z, setZ] = useState(-4), p = activate('sigmoid', z), both = [{ name: '平方誤差', of: squared }, { name: '交叉熵', of: entropy }];
  return <>
    <div className={styles.controls}><Range label="模型的分數 z" shown={num(z)} min={-8} max={8} step={0.1} value={z} set={setZ}/></div>
    <p>題目的正確答案是「是」（1）。模型說「是」的機率 p ＝ sigmoid(z)：</p>
    <Plot x={axisFor(-8, 8)} y={axisFor(0, 8)} xName="模型的分數 z" yName="損失" label={`正確答案是 1 時，平方誤差與交叉熵隨分數的變化；在 z ＝ ${num(z)} 的數字見下方表格`}>{(px, py) => <>
      <line x1={px(z)} x2={px(z)} y1={0} y2={240} className={styles.marker}/>
      {both.map((b, i) => <g key={b.name}><polyline points={polyline(GRID.map(v => ({ x: v * 8 / 6, y: b.of(v * 8 / 6).loss })), px, py)} className={styles.series} data-series={i}/><g className={styles.point} data-series={i}>{MARKERS[i](px(z), py(b.of(z).loss))}</g></g>)}</>}</Plot>
    <Legend label="損失的圖例" items={both.map((b, kind) => ({ name: b.name, kind, line: true }))}/>
    <div role="status" aria-live="polite" className={styles.tableWrap}><table className={styles.table}><caption>z ＝ {num(z)}，p ＝ {small(p)}</caption>
      <thead><tr>{['損失函數', '損失', '對 z 的斜率'].map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>
      <tbody>{both.map(b => <tr key={b.name}><th scope="row">{b.name}</th><td data-number>{small(b.of(z).loss)}</td><td data-number>{small(b.of(z).slope)}</td></tr>)}</tbody></table></div>
  </>;
}
