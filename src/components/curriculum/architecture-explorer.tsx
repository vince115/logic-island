'use client';

import { useMemo, useState } from 'react';
import { convParameters, drawStack, gradientSizes, layerRuns, totalParameters, type LayerRun, type LayerSpec, type Shape } from '@/lib/ml/architecture';
import { axisFor, logAxisFor, shownNumber, shownSmall } from '@/lib/ml/chart';
import { log10 } from '@/lib/ml/strict';
import { COUNT_CHANNELS, COUNT_SIZES, type ArchitectureExplorer, type ArchitectureView } from '@/lib/ml/vision';
import { Choose, ExplorerFrame, high, Legend, low, MARKERS, Plot, polyline } from './ml-parts';
import { Table } from './net-parts';
import styles from './ml-explorer.module.css';

/*
 * ENG-DL5 (docs/curriculum/DL5A_CONVOLUTION_ENGINE.md §2.2): the layers of a network for pictures with their shapes and
 * parameters, one convolution's parameters, and the gradient through a deep stack. src/lib/ml/architecture.ts works out
 * every number from the layers; none is written by the lesson.
 */
const VIEW_LABEL: Record<ArchitectureView, string> = { layers: '逐層看', count: '算一層的參數', residual: '捷徑與梯度' };
const KIND_LABEL: Record<LayerSpec['kind'], string> = { conv: '卷積', pool: '池化', 'global-pool': '全域平均池化', dense: '全連接', residual: '殘差區塊' };
const whole = (v: number) => String(v).replace(/\B(?=(\d{3})+$)/g, ','), shape = (s: Shape) => s.side === 1 ? `${whole(s.channels)}` : `${s.channels} × ${s.side} × ${s.side}`;

export function ArchitectureExplorerView({ explorer: x }: { explorer: ArchitectureExplorer }) {
  const [view, setView] = useState<ArchitectureView>(x.views[0]);
  return <ExplorerFrame kind="architecture" {...x} dataset={undefined} labels={VIEW_LABEL} view={view} setView={setView} restore={() => {}}>
    {view === 'layers' ? <LayersView x={x}/> : view === 'count' ? <CountView count={x.count!}/> : <ResidualView residual={x.residual!}/>}
  </ExplorerFrame>;
}

function LayersView({ x }: { x: ArchitectureExplorer }) {
  const [at, setAt] = useState(0), a = x.architectures[at], runs = layerRuns(a), all = totalParameters(a), most = runs.reduce((m, r) => r.parameters > m.parameters ? r : m), of = (keep: (r: LayerRun) => boolean) => runs.filter(keep).reduce((s, r) => s + r.parameters, 0), dense = of(r => r.kind === 'dense');
  const share = (n: number) => `${shownNumber(n / all * 100, 1)}%`;
  return <>
    {x.architectures.length > 1 && <div className={styles.controls}><Choose label="架構" value={String(at)} options={x.architectures.map((n, i) => ({ id: String(i), label: n.label }))} set={v => setAt(Number(v))}/></div>}
    <Table name="每一層" caption={`${a.label}：輸入 ${shape(a.input)}（通道 × 高 × 寬）`} head={['層', '種類', '輸出', '參數量', '占全部']} rows={runs.map(r => [r.name, KIND_LABEL[r.kind], shape(r.to), whole(r.parameters), share(r.parameters)])}/>
    <p className={styles.note} role="status" aria-live="polite">{a.label}{/[!-~]$/.test(a.label) && ' '}全部有 <strong>{whole(all)}</strong> 個參數。最多的一層是{most.name}，占 {share(most.parameters)}；全連接層加起來占 {share(dense)}。</p>
  </>;
}

function CountView({ count }: { count: NonNullable<ArchitectureExplorer['count']> }) {
  const [size, setSize] = useState(count.size), [from, setFrom] = useState(count.from), [to, setTo] = useState(count.to), [norm, setNorm] = useState('bias'), normed = norm === 'norm';
  const options = (list: readonly number[], label: (n: number) => string = String) => list.map(n => ({ id: String(n), label: label(n) })), one = convParameters(1, from, to, normed), all = convParameters(size, from, to, normed);
  return <>
    <div className={styles.controls}><Choose label="卷積核大小" value={String(size)} options={options(COUNT_SIZES, n => `${n} × ${n}`)} set={v => setSize(Number(v))}/>
      <Choose label="輸入通道" value={String(from)} options={options(COUNT_CHANNELS)} set={v => setFrom(Number(v))}/><Choose label="輸出通道" value={String(to)} options={options(COUNT_CHANNELS)} set={v => setTo(Number(v))}/>
      <Choose label="後面接什麼" value={norm} options={[{ id: 'bias', label: '沒有 batch norm，用偏差' }, { id: 'norm', label: 'batch norm，不用偏差' }]} set={setNorm}/></div>
    <Table name="參數量" head={['部分', '算式', '個數']} rows={[['權重', `${size} × ${size} × ${from} × ${to}`, whole(size * size * from * to)], normed ? ['batch norm', `2 × ${to}`, whole(2 * to)] : ['偏差', `${to}`, whole(to)]]}/>
    <p className={styles.note} role="status" aria-live="polite">這一層有 <strong>{whole(all)}</strong> 個參數，和圖有多大無關。{size > 1 && `換成 1 × 1 的卷積核只有 ${whole(one)} 個。`}</p>
  </>;
}

function ResidualView({ residual }: { residual: NonNullable<ArchitectureExplorer['residual']> }) {
  const { depths, width, spread, seed } = residual, [depth, setDepth] = useState(depths[depths.length - 1]);
  const [plain, short] = useMemo(() => { const d = drawStack({ depth, width, spread, seed }); return [gradientSizes(d, false), gradientSizes(d, true)]; }, [depth, width, spread, seed]);
  const lines = [plain, short].map(sizes => sizes.map((v, i) => ({ x: i + 1, y: log10(v) }))), every = [...plain, ...short], x = axisFor(1, depth), y = logAxisFor(low(every), high(every));
  return <>
    <div className={styles.controls}><Choose label="疊幾層" value={String(depth)} options={depths.map(d => ({ id: String(d), label: `${d} 層` }))} set={v => setDepth(Number(v))}/></div>
    <Plot x={x} y={y} xName="第幾層" yName="梯度的大小" label={`${depth} 層時每一層權重的梯度大小，縱軸每一格差十倍；數字見下方表格`}>{(px, py) => lines.map((points, k) => <g key={k}><polyline points={polyline(points, px, py)} className={styles.series} data-series={k}/>
      <g className={styles.point} data-series={k}>{points.map(p => <g key={p.x}>{MARKERS[k](px(p.x), py(p.y))}</g>)}</g></g>)}</Plot>
    <Legend label="線的圖例" items={[{ name: '沒有捷徑', kind: 0, line: true }, { name: '有捷徑', kind: 1, line: true }]}/>
    <Table name="每一層的梯度" head={['層', '沒有捷徑', '有捷徑']} rows={plain.map((v, i) => [`第 ${i + 1} 層`, shownSmall(v), shownSmall(short[i])])}/>
    <p className={styles.note} role="status" aria-live="polite">{depth} 層時，第 1 層收到的梯度：沒有捷徑是 <strong>{shownSmall(plain[0])}</strong>，有捷徑是 <strong>{shownSmall(short[0])}</strong>。這是每層 {width} 個 tanh 神經元的小型示範，不是真正的 ResNet；兩邊的權重完全相同，只差有沒有把輸入加回去。</p>
  </>;
}
