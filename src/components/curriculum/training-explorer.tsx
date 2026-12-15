'use client';

import { useMemo, useState } from 'react';
import { axisFor, logAxisFor, shownNumber, shownSmall } from '@/lib/ml/chart';
import { columnOf, type MlDataset } from '@/lib/ml/data';
import { labelledRows } from '@/lib/ml/deep';
import { examplesOf, partsOf, rightOf, shapeOfRows, thinned, type TrainingExplorer, type TrainingView } from '@/lib/ml/learn';
import { forward, saysOf, type Activation } from '@/lib/ml/net';
import { log10 } from '@/lib/ml/strict';
import { drawNet, initLimit, layerSizes, lengthOf, lowestAt, meanGradient, training, type Example, type Init, type Training } from '@/lib/ml/train';
import { Choose, ExplorerFrame, high, Legend, low, MARKERS, percent, Plot, polyline, Seed } from './ml-parts';
import { ACTIVATION_LABEL, Cut, Table } from './net-parts';
import { RunButtons, useRuns } from './training-run';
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
/** While it trains: the cells along a side of the plane. Measured at a 6× slower processor (DL2A_GRAPH_TRAINING_ENGINE.md). */
const COARSE = 24;

interface Picks { hidden: number[]; activation: Activation; init: Init; rate: number; batch: number; clip: number | null; decay: number; dropout: number; patience: number | null; seed: number }
const atFirst = ({ choices: c }: TrainingExplorer): Picks => ({ hidden: c.hidden[0], activation: c.activations[0], init: c.inits[0], rate: c.rates[0], batch: c.batches[0], clip: c.clips?.[0] ?? null, decay: c.decays?.[0] ?? 0, dropout: c.dropouts?.[0] ?? 0, patience: c.patiences?.[0] ?? null, seed: c.seed });
const trainingOf = (x: TrainingExplorer, rows: Example[], names: string[], p: Picks, held?: Example[]) =>
  training(drawNet(shapeOfRows(names, p.hidden, p.activation), p.init, p.seed), rows, 'entropy', { rate: p.rate, batch: p.batch, epochs: x.choices.epochs, seed: p.seed, decay: p.decay, dropout: p.dropout, ...p.clip === null ? {} : { clip: p.clip }, ...p.patience === null ? {} : { patience: p.patience } }, held);

export function TrainingExplorerView({ explorer: x, dataset: d }: { explorer: TrainingExplorer; dataset: MlDataset }) {
  const [view, setView] = useState<TrainingView>(x.views[0]), [picks, setPicks] = useState(() => atFirst(x)), { rows, held, heldAt } = useMemo(() => { const all = examplesOf(d, x), parts = partsOf(all.length, x.held); return { rows: parts.learned.map(i => all[i]), held: parts.held.map(i => all[i]), heldAt: new Set(parts.held) }; }, [d, x]), names = useMemo(() => x.columns.map(c => columnOf(d, c).label), [d, x]);
  const set = <K extends keyof Picks>(k: K) => (v: Picks[K]) => setPicks(old => ({ ...old, [k]: v })), { choices: c } = x, key = JSON.stringify(picks);
  const choose = <T,>(label: string, list: readonly T[], value: T, shown: (v: T) => string, put: (v: T) => void) => list.length > 1 && <Choose label={label} value={String(list.findIndex(v => JSON.stringify(v) === JSON.stringify(value)))} options={list.map((v, i) => ({ id: String(i), label: shown(v) }))} set={i => put(list[Number(i)])}/>;
  const start = view !== 'sizes', controls = <div className={styles.controls}>
    {choose('隱藏層', c.hidden, picks.hidden, shownHidden, set('hidden'))}{choose('激活函數', c.activations, picks.activation, a => ACTIVATION_LABEL[a], set('activation'))}
    {(view === 'train' || view === 'weights') && choose('初始權重', c.inits, picks.init, i => INIT_LABEL[i], set('init'))}
    {start && choose('學習率', c.rates, picks.rate, String, set('rate'))}{start && choose('一批幾列', c.batches, picks.batch, b => b === rows.length ? `全部 ${b} 列` : `${b} 列`, set('batch'))}
    {start && c.clips && choose('梯度裁剪', c.clips, picks.clip, v => v === null ? '不裁剪' : `長度最多 ${v}`, set('clip'))}
    {start && c.decays && choose('權重衰減 λ', c.decays, picks.decay, v => v ? String(v) : '不用', set('decay'))}{start && c.dropouts && choose('dropout', c.dropouts, picks.dropout, v => v ? `關掉 ${percent(v)}` : '不用', set('dropout'))}
    {start && c.patiences && choose('提早停止', c.patiences, picks.patience, v => v === null ? '不用，練完全部' : `等 ${v} 輪`, set('patience'))}<Seed label="亂數種子" seed={picks.seed} set={set('seed')}/></div>;
  const props = { x, d, rows, held, heldAt, names, picks };
  return <ExplorerFrame kind="training" {...x} dataset={d} labels={VIEW_LABEL} view={view} setView={setView} restore={() => setPicks(atFirst(x))}>
    {controls}
    {view === 'train' ? <TrainView key={key} {...props}/> : view === 'inits' ? <InitsView key={key} {...props}/> : view === 'sizes' ? <SizesView {...props}/> : <WeightsView key={key} {...props}/>}
  </ExplorerFrame>;
}
const shownHidden = (h: readonly number[]) => !h.length ? '沒有隱藏層' : h.length > 3 && h.every(n => n === h[0]) ? `${h.length} 層，各 ${h[0]} 個` : `${h.join('、')} 個`;
interface ViewProps { x: TrainingExplorer; d: MlDataset; /** What is learned from. */ rows: Example[]; /** The validation rows, and their places in the table. */ held: Example[]; heldAt: ReadonlySet<number>; names: string[]; picks: Picks }
const passesOf = (t: Training) => t.losses.length - 1, lossNow = (t: Training) => t.losses[t.losses.length - 1], shownLoss = (v: number) => Number.isFinite(v) ? shownSmall(v) : '太大了';
/** Loss against passes, on a scale of powers of ten; one line strong, or each with a colour of its own. */
function Losses({ lines, epochs, label }: { lines: number[][]; epochs: number; label: string }) {
  const seen = lines.flat().filter(Number.isFinite), floor = Math.max(FLOOR, low(seen)), y = logAxisFor(floor, Math.max(1, Math.min(100, high(seen))));
  return <Plot x={axisFor(0, epochs)} y={y} xName="看過幾輪資料" yName="平均損失（對數刻度）" label={label}>{(px, py) => lines.map((losses, i) => {
    // Some 300 points a line: more cannot be told apart on a phone.
    const points = thinned(losses, 300).map(p => ({ x: p.x, y: Number.isFinite(p.y) ? log10(Math.max(p.y, floor)) : y.hi + 1 })), end = points[points.length - 1];
    return <g key={i}><polyline points={polyline(points, px, py)} className={styles.series} data-series={i}/><g className={styles.point} data-series={i}>{MARKERS[i](px(end.x), Math.max(-20, py(end.y)))}</g></g>;
  })}</Plot>;
}

// ---- one training -------------------------------------------------------------------------------------------------
function TrainView({ x, d, rows, held, heldAt, names, picks }: ViewProps) {
  const run = useRuns(() => [trainingOf(x, rows, names, picks, held)]), [t] = run.list, done = passesOf(t), keeps = picks.patience !== null, net = keeps ? t.best.net : t.net, right = rightOf(net, rows), points = useMemo(() => labelledRows(d, x.columns, x.target), [d, x]);
  // With a patience the network used is the best pass's, not the last one's: so are the plane and the rows right.
  const best = lowestAt(t.held), used = keeps ? t.best.pass : done;
  return <>
    <RunButtons {...run} some={done > 0}/>
    <p className={styles.note} role="status" aria-live={run.going ? 'off' : 'polite'}>{t.diverged ? <>第 {done} 輪之後失控了（發散）：損失比起點高出太多。</> : keeps
      ? <>{t.early ? <>第 <strong>{done}</strong> 輪停下來：驗證損失連續 {picks.patience} 輪沒有更低。</> : <>看過 <strong>{done}</strong> 輪。</>}留下的是驗證損失最低的第 <strong>{used}</strong> 輪的權重。訓練資料：平均損失 <strong>{shownLoss(t.losses[used])}</strong>，{rows.length} 列裡對了 <strong>{right}</strong> 列。驗證資料：平均損失 <strong>{shownLoss(t.held[used])}</strong>，{held.length} 列裡對了 <strong>{rightOf(net, held)}</strong> 列。</> : held.length
      ? <>看過 <strong>{done}</strong> 輪。訓練資料：平均損失 <strong>{shownLoss(lossNow(t))}</strong>，{rows.length} 列裡對了 <strong>{right}</strong> 列。驗證資料：平均損失 <strong>{shownLoss(t.held[done])}</strong>，{held.length} 列裡對了 <strong>{rightOf(t.net, held)}</strong> 列；到目前為止，驗證損失最低的是第 <strong>{best}</strong> 輪的 {shownLoss(t.held[best])}。</>
      : <>看過 <strong>{done}</strong> 輪：平均損失 <strong>{shownLoss(lossNow(t))}</strong>，{rows.length} 列裡對了 <strong>{right}</strong> 列。</>}</p>
    <Losses lines={held.length ? [t.losses, t.held] : [t.losses]} epochs={x.choices.epochs} label={`看過 ${done} 輪，${held.length ? '訓練資料的' : ''}平均損失從 ${shownLoss(t.losses[0])} 變成 ${shownLoss(lossNow(t))}${held.length ? `，驗證資料的從 ${shownLoss(t.held[0])} 變成 ${shownLoss(t.held[done])}` : ''}`}/>
    {held.length > 0 && <Legend label="損失曲線的圖例" items={[{ name: `訓練資料（${rows.length} 列）`, kind: 0, line: true }, { name: `驗證資料（${held.length} 列）`, kind: 1, line: true }]}/>}
    <Cut columns={x.columns} d={d} target={x.target} points={points} cells={run.going ? COARSE : undefined} says={at => saysOf(forward(net, at).output)} label={`${keeps ? `第 ${used} 輪的網路` : '網路目前'}把平面切開的樣子；${held.length ? '訓練資料 ' : ''}${rows.length} 列裡對了 ${right} 列`} hollow={held.length ? { rows: heldAt, name: '驗證資料' } : undefined}/>
  </>;
}

// ---- ways to start ------------------------------------------------------------------------------------------------
function InitsView({ x, rows, names, picks }: ViewProps) {
  const inits = x.choices.inits, run = useRuns(() => inits.map(init => trainingOf(x, rows, names, { ...picks, init })));
  return <>
    <RunButtons {...run} some={passesOf(run.list[0]) > 0}/>
    <Losses lines={run.list.map(t => t.losses)} epochs={x.choices.epochs} label="每種初始權重的平均損失；數字見下方表格"/>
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
    <RunButtons {...run} some={passesOf(t) > 0}/>
    <Table name="第一層每個神經元的權重" caption={`看過 ${passesOf(t)} 輪之後；初始權重${limit ? `在 ±${shownNumber(limit, 2)} 之間` : '全部是 0'}`} head={['神經元', ...names.map(n => `${n}：開始`), ...names.map(n => `${n}：現在`), '偏差：現在']} rows={now.weights.map((r, i) => [`第 1 層之 ${i + 1}`, ...start.weights[i].map(v => shownNumber(v, 2)), ...r.map(v => shownNumber(v, 2)), shownNumber(now.bias[i], 2)])}/>
    <p className={styles.note} role="status" aria-live={run.going ? 'off' : 'polite'}>看過 {passesOf(t)} 輪：{now.weights.length} 個神經元裡，有 <strong>{kinds}</strong> 種不同的權重。{kinds === 1 && now.weights.length > 1 ? '全部一樣，等於只有一個神經元。' : ''}平均損失 {shownLoss(lossNow(t))}，{rows.length} 列裡對了 {rightOf(t.net, rows)} 列。</p>
  </>;
}
