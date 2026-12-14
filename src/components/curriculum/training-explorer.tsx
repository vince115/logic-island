'use client';

import { useEffect, useMemo, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { axisFor, logAxisFor, shownNumber, shownSmall } from '@/lib/ml/chart';
import { columnOf, type MlDataset } from '@/lib/ml/data';
import { labelledRows } from '@/lib/ml/deep';
import { examplesOf, rightOf, shapeOfRows, thinned, type TrainingExplorer, type TrainingView } from '@/lib/ml/learn';
import { forward, saysOf, type Activation } from '@/lib/ml/net';
import { log10 } from '@/lib/ml/strict';
import { drawNet, initLimit, layerSizes, lengthOf, meanGradient, training, type Example, type Init, type Training } from '@/lib/ml/train';
import { Choose, ExplorerFrame, high, Legend, low, MARKERS, Plot, polyline, Seed } from './ml-parts';
import { ACTIVATION_LABEL, Cut, Table } from './net-parts';
import base from './curriculum.module.css';
import styles from './ml-explorer.module.css';

/*
 * ENG-DL2 (DE4, docs/curriculum/DL2A_GRAPH_TRAINING_ENGINE.md): a small network trained in the reader's browser, a slice
 * of passes at a time so that the page stays usable. No result is stored: every number comes from src/lib/ml/train.ts.
 */
const VIEW_LABEL: Record<TrainingView, string> = { train: '訓練', inits: '比較初始化', sizes: '各層的梯度', weights: '第一層的權重', table: '資料表' };
export const INIT_LABEL: Record<Init, string> = { zero: '全部是 0', small: '很小（±0.01）', large: '很大（±2）', xavier: 'Xavier', he: 'He' };
/** The loss at or below which the axis stops: smaller ones only stretch it. */
const FLOOR = 1e-4;
/** While it trains: how often the page is drawn anew (ms), and the cells along a side of the plane. Measured at a 6× slower processor (DL2A_GRAPH_TRAINING_ENGINE.md). */
const REDRAW = 250, COARSE = 24;

/** Runs trainings one after another, a few milliseconds at a time. */
function useRuns(make: () => Training[]) {
  // The trainings are kept as they are and go on in place; `draw` shows how far they have come. Their view has a key, so other choices start anew.
  const [runs] = useState(() => ({ list: make() })), [going, setGoing] = useState(false), [, draw] = useState(0), { list } = runs;
  useEffect(() => {
    if (!going) return;
    let stop = false, timer: ReturnType<typeof setTimeout>, shown = performance.now();
    const slice = () => {
      if (stop) return;
      const end = performance.now() + 8;
      let next = list.find(t => !t.done);
      while (next && performance.now() < end) { next.go(1); if (next.done) next = list.find(t => !t.done); }
      if (!next) { draw(n => n + 1); setGoing(false); return; }
      if (performance.now() - shown > REDRAW) { draw(n => n + 1); shown = performance.now(); }
      timer = setTimeout(slice, 0);
    };
    timer = setTimeout(slice, 0);
    return () => { stop = true; clearTimeout(timer); };
  }, [going, list]);
  return { list, going, setGoing, done: list.every(t => t.done) };
}

interface Picks { hidden: number[]; activation: Activation; init: Init; rate: number; batch: number; clip: number | null; seed: number }
const atFirst = ({ choices: c }: TrainingExplorer): Picks => ({ hidden: c.hidden[0], activation: c.activations[0], init: c.inits[0], rate: c.rates[0], batch: c.batches[0], clip: c.clips?.[0] ?? null, seed: c.seed });
const trainingOf = (x: TrainingExplorer, rows: Example[], names: string[], p: Picks) =>
  training(drawNet(shapeOfRows(names, p.hidden, p.activation), p.init, p.seed), rows, 'entropy', { rate: p.rate, batch: p.batch, epochs: x.choices.epochs, seed: p.seed, ...p.clip === null ? {} : { clip: p.clip } });

export function TrainingExplorerView({ explorer: x, dataset: d }: { explorer: TrainingExplorer; dataset: MlDataset }) {
  const [view, setView] = useState<TrainingView>(x.views[0]), [picks, setPicks] = useState(() => atFirst(x)), rows = useMemo(() => examplesOf(d, x), [d, x]), names = useMemo(() => x.columns.map(c => columnOf(d, c).label), [d, x]);
  const set = <K extends keyof Picks>(k: K) => (v: Picks[K]) => setPicks(old => ({ ...old, [k]: v })), { choices: c } = x, key = JSON.stringify(picks);
  const choose = <T,>(label: string, list: readonly T[], value: T, shown: (v: T) => string, put: (v: T) => void) => list.length > 1 && <Choose label={label} value={String(list.findIndex(v => JSON.stringify(v) === JSON.stringify(value)))} options={list.map((v, i) => ({ id: String(i), label: shown(v) }))} set={i => put(list[Number(i)])}/>;
  const start = view !== 'sizes', controls = <div className={styles.controls}>
    {choose('隱藏層', c.hidden, picks.hidden, shownHidden, set('hidden'))}{choose('激活函數', c.activations, picks.activation, a => ACTIVATION_LABEL[a], set('activation'))}
    {(view === 'train' || view === 'weights') && choose('初始權重', c.inits, picks.init, i => INIT_LABEL[i], set('init'))}
    {start && choose('學習率', c.rates, picks.rate, String, set('rate'))}{start && choose('一批幾列', c.batches, picks.batch, b => b === rows.length ? `全部 ${b} 列` : `${b} 列`, set('batch'))}
    {start && c.clips && choose('梯度裁剪', c.clips, picks.clip, v => v === null ? '不裁剪' : `長度最多 ${v}`, set('clip'))}<Seed label="亂數種子" seed={picks.seed} set={set('seed')}/></div>;
  const props = { x, d, rows, names, picks };
  return <ExplorerFrame kind="training" {...x} dataset={d} labels={VIEW_LABEL} view={view} setView={setView} restore={() => setPicks(atFirst(x))}>
    {controls}
    {view === 'train' ? <TrainView key={key} {...props}/> : view === 'inits' ? <InitsView key={key} {...props}/> : view === 'sizes' ? <SizesView {...props}/> : <WeightsView key={key} {...props}/>}
  </ExplorerFrame>;
}
const shownHidden = (h: readonly number[]) => !h.length ? '沒有隱藏層' : h.length > 3 && h.every(n => n === h[0]) ? `${h.length} 層，各 ${h[0]} 個` : `${h.join('、')} 個`;
interface ViewProps { x: TrainingExplorer; d: MlDataset; rows: Example[]; names: string[]; picks: Picks }
const passesOf = (t: Training) => t.losses.length - 1, lossNow = (t: Training) => t.losses[t.losses.length - 1], shownLoss = (v: number) => Number.isFinite(v) ? shownSmall(v) : '太大了';
const Buttons = ({ going, setGoing, done, some }: { going: boolean; setGoing: (g: boolean) => void; done: boolean; some: boolean }) => <div className={base.vizControls}><button type="button" disabled={done} onClick={() => setGoing(!going)}>{going ? <Pause size={14} aria-hidden/> : <Play size={14} aria-hidden/>}{going ? '暫停' : done ? '訓練完了' : some ? '繼續訓練' : '開始訓練'}</button></div>;
/** Loss against passes, on a scale of powers of ten; one line strong, or each with a colour of its own. */
function Losses({ runs, epochs, label }: { runs: Training[]; epochs: number; label: string }) {
  const seen = runs.flatMap(t => t.losses).filter(Number.isFinite), floor = Math.max(FLOOR, low(seen)), y = logAxisFor(floor, Math.max(1, Math.min(100, high(seen))));
  return <Plot x={axisFor(0, epochs)} y={y} xName="看過幾輪資料" yName="平均損失（對數刻度）" label={label}>{(px, py) => runs.map((t, i) => {
    // Some 300 points a line: more cannot be told apart on a phone.
    const points = thinned(t.losses, 300).map(p => ({ x: p.x, y: Number.isFinite(p.y) ? log10(Math.max(p.y, floor)) : y.hi + 1 })), end = points[points.length - 1];
    return <g key={i}><polyline points={polyline(points, px, py)} className={styles.series} data-series={i}/><g className={styles.point} data-series={i}>{MARKERS[i](px(end.x), Math.max(-20, py(end.y)))}</g></g>;
  })}</Plot>;
}

// ---- one training -------------------------------------------------------------------------------------------------
function TrainView({ x, d, rows, names, picks }: ViewProps) {
  const run = useRuns(() => [trainingOf(x, rows, names, picks)]), [t] = run.list, right = rightOf(t.net, rows), done = passesOf(t), net = t.net, points = useMemo(() => labelledRows(d, x.columns, x.target), [d, x]);
  return <>
    <Buttons {...run} some={done > 0}/>
    <p className={styles.note} role="status" aria-live={run.going ? 'off' : 'polite'}>{t.diverged ? <>第 {done} 輪之後失控了（發散）：損失比起點高出太多。</> : <>看過 <strong>{done}</strong> 輪：平均損失 <strong>{shownLoss(lossNow(t))}</strong>，{rows.length} 列裡對了 <strong>{right}</strong> 列。</>}</p>
    <Losses runs={[t]} epochs={x.choices.epochs} label={`看過 ${done} 輪，平均損失從 ${shownLoss(t.losses[0])} 變成 ${shownLoss(lossNow(t))}`}/>
    <Cut columns={x.columns} d={d} target={x.target} points={points} cells={run.going ? COARSE : undefined} says={at => saysOf(forward(net, at).output)} label={`網路目前把平面切開的樣子；${rows.length} 列裡對了 ${right} 列`}/>
  </>;
}

// ---- ways to start ------------------------------------------------------------------------------------------------
function InitsView({ x, rows, names, picks }: ViewProps) {
  const inits = x.choices.inits, run = useRuns(() => inits.map(init => trainingOf(x, rows, names, { ...picks, init })));
  return <>
    <Buttons {...run} some={passesOf(run.list[0]) > 0}/>
    <Losses runs={run.list} epochs={x.choices.epochs} label="每種初始權重的平均損失；數字見下方表格"/>
    <Legend label="初始權重的圖例" items={inits.map((init, kind) => ({ name: INIT_LABEL[init], kind, line: true }))}/>
    <Table name="每種初始權重的結果" head={['初始權重', '看過幾輪', '開始的損失', '目前的損失', `${rows.length} 列裡對了`]} rows={run.list.map((t, i) => [INIT_LABEL[inits[i]], String(passesOf(t)), shownLoss(t.losses[0]), t.diverged ? '發散了' : shownLoss(lossNow(t)), String(rightOf(t.net, rows))])}/>
  </>;
}

// ---- the gradient of every layer ----------------------------------------------------------------------------------
function SizesView({ x, rows, names, picks }: ViewProps) {
  const inits = x.choices.inits, list = useMemo(() => inits.map(init => { const g = meanGradient(drawNet(shapeOfRows(names, picks.hidden, picks.activation), init, picks.seed), rows, 'entropy'); return { init, sizes: layerSizes(g), length: lengthOf(g) }; }), [inits, names, picks.hidden, picks.activation, picks.seed, rows]);
  const some = list.flatMap(l => l.sizes).filter(v => v > 0), y = logAxisFor(Math.max(1e-12, low(some)), high(some)), layers = list[0].sizes.length, whole = { lo: 0.5, hi: layers + 0.5, ticks: Array.from({ length: layers }, (_, i) => ({ value: i + 1, label: String(i + 1) })) };
  return <>
    <Plot x={whole} y={y} xName="第幾層（最右邊是輸出層）" yName="權重梯度的大小（對數刻度）" label="還沒訓練時，每種初始權重在每一層的梯度大小；數字見下方表格">{(px, py) => list.map((l, i) => { const points = l.sizes.flatMap((v, k) => v > 0 ? [{ x: k + 1, y: log10(v) }] : []); return <g key={l.init}><polyline points={polyline(points, px, py)} className={styles.series} data-series={i}/>{points.map(p => <g key={p.x} className={styles.point} data-series={i}>{MARKERS[i](px(p.x), py(p.y))}</g>)}</g>; })}</Plot>
    <Legend label="初始權重的圖例" items={list.map((l, kind) => ({ name: INIT_LABEL[l.init], kind, line: true }))}/>
    <p className={base.muted}>還沒訓練時，每一層權重梯度的典型大小（平方平均再開根號）。</p>
    <Table name="每一層的梯度大小" head={['層', ...list.map(l => INIT_LABEL[l.init])]} rows={[...Array.from({ length: layers }, (_, k) => [k === layers - 1 ? `第 ${k + 1} 層（輸出層）` : `第 ${k + 1} 層`, ...list.map(l => shownSmall(l.sizes[k]))]), ['整個梯度的長度', ...list.map(l => shownSmall(l.length))]]}/>
    <div className={styles.note} role="status" aria-live="polite">{list.map(l => <p key={l.init}>{INIT_LABEL[l.init]}：{l.sizes[0] > 0 ? <>輸出層的梯度是第 1 層的 <strong>{shownRatio(l.sizes[layers - 1] / l.sizes[0])}</strong> 倍。</> : '第 1 層的梯度是 0，學不到東西。'}</p>)}</div>
  </>;
}
const shownRatio = (v: number) => v >= 100 ? String(Math.round(v)).replace(/\B(?=(\d{3})+$)/g, ',') : shownNumber(v);

// ---- the first layer ----------------------------------------------------------------------------------------------
function WeightsView({ x, rows, names, picks }: ViewProps) {
  const start = useMemo(() => drawNet(shapeOfRows(names, picks.hidden, picks.activation), picks.init, picks.seed).layers[0], [names, picks]), run = useRuns(() => [trainingOf(x, rows, names, picks)]), [t] = run.list, now = t.net.layers[0];
  const kinds = new Set(now.weights.map((r, i) => JSON.stringify([...r, now.bias[i]]))).size, limit = initLimit(picks.init, names.length, start.bias.length);
  return <>
    <Buttons {...run} some={passesOf(t) > 0}/>
    <Table name="第一層每個神經元的權重" caption={`看過 ${passesOf(t)} 輪之後；初始權重${limit ? `在 ±${shownNumber(limit, 2)} 之間` : '全部是 0'}`} head={['神經元', ...names.map(n => `${n}：開始`), ...names.map(n => `${n}：現在`), '偏差：現在']} rows={now.weights.map((r, i) => [`第 1 層之 ${i + 1}`, ...start.weights[i].map(v => shownNumber(v, 2)), ...r.map(v => shownNumber(v, 2)), shownNumber(now.bias[i], 2)])}/>
    <p className={styles.note} role="status" aria-live={run.going ? 'off' : 'polite'}>看過 {passesOf(t)} 輪：{now.weights.length} 個神經元裡，有 <strong>{kinds}</strong> 種不同的權重。{kinds === 1 && now.weights.length > 1 ? '全部一樣，等於只有一個神經元。' : ''}平均損失 {shownLoss(lossNow(t))}，{rows.length} 列裡對了 {rightOf(t.net, rows)} 列。</p>
  </>;
}
