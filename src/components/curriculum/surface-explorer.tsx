'use client';

import { useMemo, useState } from 'react';
import { StepForward } from 'lucide-react';
import { axisFor, logAxisFor, shownLarge, shownNumber, type Axis } from '@/lib/ml/chart';
import { columnOf, type MlDataset } from '@/lib/ml/data';
import { OUTCOME_NAMES, RATE_STEPS, type SurfaceExplorer, type SurfaceView } from '@/lib/ml/deep';
import { leastSquares } from '@/lib/ml/linalg';
import { lineError } from '@/lib/ml/regression';
import { optimize, OPTIMIZER_NAMES, shareAt, type OptimizedStep, type Optimizer } from '@/lib/ml/optimize';
import { pairsOf } from '@/lib/ml/stats';
import { log10 } from '@/lib/ml/strict';
import { batchWalk, gradientAt, lossAt, MAX_DESCENT, outcomeOf, updatesPerEpoch, walk, type SurfaceSpec, type SurfaceStep } from '@/lib/ml/surface';
import { Choose, ExplorerFrame, high, Legend, low, MARKERS, near, Plot, polyline, Range, Seed, within, type Place } from './ml-parts';
import { regionPath, Star } from './ml-plane';
import base from './curriculum.module.css';
import styles from './ml-explorer.module.css';

/*
 * ENG-DL1 (DE2, docs/curriculum/DL1A_NETWORK_SURFACE_ENGINE.md): gradient descent on a loss that can be drawn, and on the
 * rows of a dataset a batch at a time. Every number is worked out here by src/lib/ml/surface.ts.
 */
const VIEW_LABEL: Record<SurfaceView, string> = { slope: '一點的斜率', path: '一步一步走', rates: '比較學習率', optimizers: '比較最佳化器', schedule: '學習率排程', batches: '比較批次大小', table: '資料表' };
const num = (v: number) => Number.isFinite(v) ? shownLarge(v, 2) : '太大了';

interface ViewProps { x: SurfaceExplorer; d?: MlDataset; index: number; setIndex: (i: number) => void }
export function SurfaceExplorerView({ explorer: x, dataset: d }: { explorer: SurfaceExplorer; dataset?: MlDataset }) {
  const [view, setView] = useState<SurfaceView>(x.views[0]), [index, setIndex] = useState(0), props = { x, d, index, setIndex };
  return <ExplorerFrame kind="surface" {...x} dataset={d} labels={VIEW_LABEL} view={view} setView={setView} restore={() => setIndex(0)}>
    {view === 'slope' ? <SlopeView {...props}/> : view === 'path' ? <PathView key={index} {...props}/> : view === 'rates' ? <RatesView {...props}/> : view === 'optimizers' ? <OptimizersView {...props}/> : view === 'schedule' ? <ScheduleView {...props}/> : <BatchesView x={x} d={d!}/>}
  </ExplorerFrame>;
}
const PickSurface = ({ x, index, setIndex, flat }: Omit<ViewProps, 'd'> & { flat?: boolean }) => {
  const options = x.surfaces.flatMap((s, i) => flat && s.surface.axes.length > 1 ? [] : [{ id: String(i), label: s.label }]);
  return options.length > 1 && <Choose label="損失曲面" value={String(index)} options={options} set={v => setIndex(Number(v))}/>;
};
const PickRate = ({ rates, rate, set }: { rates: number[]; rate: number; set: (r: number) => void }) => <Choose label="學習率" value={String(rate)} options={rates.map(r => ({ id: String(r), label: String(r) }))} set={v => set(Number(v))}/>;
/** A slider's step: 1, 2 or 5 of a power of ten, so that the places are numbers one can write down; 60 of them or more. */
const stepOf = ({ min, max }: { min: number; max: number }) => [0.01, 0.02, 0.05, 0.1, 0.2, 0.5].findLast(s => (max - min) / s >= 60) ?? 0.01;

// ---- drawing a surface --------------------------------------------------------------------------------------------
const across = (a: { min: number; max: number }, n: number) => Array.from({ length: n + 1 }, (_, i) => a.min + (a.max - a.min) * i / n);
const whole = ({ min, max }: { min: number; max: number }): Axis => { const a = axisFor(min, max); return { lo: min, hi: max, ticks: a.ticks.filter(t => t.value >= min - 1e-9 && t.value <= max + 1e-9) }; };
const CELLS = 48, BANDS = 8;
/** One parameter: the curve. Two: a map whose colour grows stronger with the loss, in bands that are closer together low down. */
function Surface({ s, label, children }: { s: SurfaceSpec; label: string; children: (px: Place, py: Place) => React.ReactNode }) {
  const [a, b] = s.axes;
  const { curve, grid } = useMemo(() => {
    if (!b) return { curve: across(a, 100).map(v => ({ x: v, y: lossAt(s, [v]) })), grid: [] };
    const middle = (r: { min: number; max: number }, i: number) => r.min + (r.max - r.min) * (i + 0.5) / CELLS, losses = Array.from({ length: CELLS }, (_, j) => Array.from({ length: CELLS }, (_, i) => lossAt(s, [middle(a, i), middle(b, j)])));
    const least = low(losses.flat()), most = high(losses.flat());
    return { curve: [], grid: losses.map(row => row.map(v => Math.min(BANDS - 1, Math.floor(BANDS * Math.sqrt((v - least) / (most - least || 1)))))) };
  }, [s, a, b]);
  const x = whole(a), y = b ? whole(b) : axisFor(low(curve.map(p => p.y)), high(curve.map(p => p.y)));
  return <>
    <Plot x={x} y={y} xName={a.name} yName={b ? b.name : '損失'} label={label}>{(px, py) => <>
      {b ? Array.from({ length: BANDS }, (_, k) => <path key={k} d={regionPath(grid, k, x, y, px, py)} className={styles.band} fillOpacity={(0.04 + k * 0.1).toFixed(2)}/>) : <polyline points={polyline(curve, px, py)} className={styles.series} data-series={0}/>}
      {children(px, py)}</>}</Plot>
    {b && <p className={base.muted}>藍色愈濃，損失愈高；同一種濃淡的損失差不多。星號是現在的位置。</p>}
  </>;
}
const trail = (path: readonly SurfaceStep[], px: Place, py: Place) => path.map(p => `${near(px(p.at[0]))},${near(py(p.at.length > 1 ? p.at[1] : p.loss))}`).join(' ');
const placeOf = (s: SurfaceSpec, at: readonly number[]) => s.axes.map((a, k) => `${a.name} ＝ ${num(at[k])}`).join('、');

// ---- one slope ----------------------------------------------------------------------------------------------------
function SlopeView({ x, index, setIndex }: ViewProps) {
  const at = x.surfaces[index].surface.axes.length === 1 ? index : x.surfaces.findIndex(s => s.surface.axes.length === 1);
  return <><div className={styles.controls}><PickSurface x={x} index={at} setIndex={setIndex} flat/></div><Tangent key={at} s={x.surfaces[at].surface} start={x.surfaces[at].start[0]} rates={x.rates}/></>;
}
function Tangent({ s, start, rates }: { s: SurfaceSpec; start: number; rates: number[] }) {
  const [w, setW] = useState(start), [rate, setRate] = useState(rates[0]), [a] = s.axes, loss = lossAt(s, [w]), [g] = gradientAt(s, [w]), next = w - rate * g, reach = (a.max - a.min) / 5;
  return <>
    <div className={styles.controls}><Range label={a.name} shown={num(w)} min={a.min} max={a.max} step={stepOf(a)} value={w} set={setW}/><PickRate rates={rates} rate={rate} set={setRate}/></div>
    <Surface s={s} label={`損失隨${within(a.name)}的變化，與在 ${num(w)} 的切線`}>{(px, py) => <>
      <line x1={near(px(w - reach))} y1={near(py(loss - g * reach))} x2={near(px(w + reach))} y2={near(py(loss + g * reach))} className={styles.ideal}/>
      <g className={styles.point} data-series={0}>{MARKERS[0](px(w), py(loss))}</g></>}</Surface>
    <div className={styles.note} role="status" aria-live="polite">
      <p>{a.name} ＝ {num(w)}：損失 {num(loss)}，斜率 <strong>{num(g)}</strong>（虛線）。{Math.abs(g) < 1e-9 ? '這裡是平的。' : g > 0 ? `${within(a.name).trimStart()}變大，損失會變大，所以往左走。` : `${within(a.name).trimStart()}變大，損失會變小，所以往右走。`}</p>
      <p>走一步：{num(w)} − {rate} × {g < 0 ? `(${num(g)})` : num(g)} ＝ <strong>{num(next)}</strong>，損失變成 {num(lossAt(s, [next]))}。</p>
    </div>
    <div className={base.vizControls}><button type="button" disabled={!(next >= a.min && next <= a.max)} onClick={() => setW(next)}><StepForward size={14} aria-hidden/>走這一步</button></div>
  </>;
}

// ---- step by step -------------------------------------------------------------------------------------------------
function PathView({ x, index, setIndex }: ViewProps) {
  const { surface: s, start: first } = x.surfaces[index], [start, setStart] = useState(first), [rate, setRate] = useState(x.rates[0]), [steps, setSteps] = useState(0);
  const path = useMemo(() => walk(s, start, rate, steps), [s, start, rate, steps]), done = path.length - 1, now = path[done], lost = done < steps, outcome = outcomeOf(path);
  return <>
    <div className={styles.controls}><PickSurface x={x} index={index} setIndex={setIndex}/><PickRate rates={x.rates} rate={rate} set={r => { setRate(r); setSteps(0); }}/>
      {s.axes.map((a, k) => <Range key={a.name} label={`起點的${within(a.name)}`.trimEnd()} shown={num(start[k])} min={a.min} max={a.max} step={stepOf(a)} value={start[k]} set={v => { setStart(old => old.map((o, i) => i === k ? v : o)); setSteps(0); }}/>)}</div>
    <div className={base.vizControls}>{[1, 10, 50].map(n => <button key={n} type="button" disabled={lost || done >= MAX_DESCENT} onClick={() => setSteps(Math.min(MAX_DESCENT, done + n))}><StepForward size={14} aria-hidden/>走 {n} 步</button>)}
      <button type="button" disabled={!done} onClick={() => setSteps(0)}>回到起點</button></div>
    <Surface s={s} label={`從 ${placeOf(s, start)} 走了 ${done} 步，到 ${placeOf(s, now.at)}`}>{(px, py) => <>
      <polyline points={trail(path, px, py)} className={styles.fit}/>
      {path.slice(0, -1).map((p, i) => <circle key={i} cx={near(px(p.at[0]))} cy={near(py(p.at.length > 1 ? p.at[1] : p.loss))} r={2.5} className={styles.target}/>)}
      <Star x={near(px(now.at[0]))} y={near(py(now.at.length > 1 ? now.at[1] : now.loss))}/></>}</Surface>
    <div className={styles.note} role="status" aria-live="polite">
      <p>走了 <strong>{done}</strong> 步：{placeOf(s, now.at)}，損失 <strong>{num(now.loss)}</strong>，斜率 {now.gradient.map(num).join('、')}。</p>
      {done > 0 && <p>{outcome === 'settled' ? '收斂：這裡幾乎是平的，再走也不太動。' : outcome === 'diverged' ? '發散：損失比起點還高，學習率太大了。' : outcome === 'swinging' ? '震盪：每一步都跨到另一邊。' : '還在路上。'}</p>}
      {done === 0 && outcome === 'settled' && <p>起點就是平的：斜率是 0，走幾步都不會動。</p>}
    </div>
    {done > 0 && <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="最後幾步的數字"><table className={styles.table}><caption>最後 {Math.min(8, done + 1)} 個位置</caption>
      <thead><tr>{['步', ...s.axes.map(a => a.name), '損失', ...s.axes.map(a => `${within(a.name).trimStart()}的斜率`)].map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>
      <tbody>{path.map((p, i) => ({ p, i })).slice(-8).map(({ p, i }) => <tr key={i}><th scope="row">{i}</th>{[...p.at, p.loss, ...p.gradient].map((v, j) => <td key={j} data-number>{num(v)}</td>)}</tr>)}</tbody></table></div>}
  </>;
}

// ---- learning rates -----------------------------------------------------------------------------------------------
function RatesView({ x, index, setIndex }: ViewProps) {
  const { surface: s, start } = x.surfaces[index], [chosen, setChosen] = useState(x.rates[0]), list = useMemo(() => x.rates.map(rate => ({ rate, path: walk(s, start, rate, RATE_STEPS) })), [x.rates, s, start]);
  const first = list[0].path[0].loss, least = low(list.flatMap(l => l.path.map(p => p.loss))), top = least + (first - least || 1) * 1.25;
  return <>
    <div className={styles.controls}><PickSurface x={x} index={index} setIndex={setIndex}/><Choose label="在下圖強調哪一個學習率" value={String(chosen)} options={x.rates.map(r => ({ id: String(r), label: String(r) }))} set={v => setChosen(Number(v))}/></div>
    <Plot x={axisFor(0, RATE_STEPS)} y={axisFor(least, top)} xName="步數" yName="損失" label={`從 ${placeOf(s, start)} 出發，每個學習率走 ${RATE_STEPS} 步的損失；強調 ${chosen}；數字見下方表格`}>{(px, py) => [...list].sort((a, b) => Number(a.rate === chosen) - Number(b.rate === chosen)).map(l =>
      <polyline key={l.rate} points={polyline(l.path.map((p, i) => ({ x: i, y: p.loss })), px, py)} className={l.rate === chosen ? styles.series : styles.sample} data-series={l.rate === chosen ? 0 : undefined}/>)}</Plot>
    <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="每個學習率的結果"><table className={styles.table}><caption>都從 {placeOf(s, start)} 出發，走 {RATE_STEPS} 步（發散時提早停）</caption>
      <thead><tr>{['學習率', '走了幾步', ...s.axes.map(a => `最後的${within(a.name)}`.trimEnd()), '最後的損失', '結果'].map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>
      <tbody>{list.map(({ rate, path }) => { const last = path[path.length - 1]; return <tr key={rate}><th scope="row">{rate}</th><td data-number>{path.length - 1}</td>{last.at.map((v, k) => <td key={k} data-number>{num(v)}</td>)}<td data-number>{num(last.loss)}</td><td>{OUTCOME_NAMES[outcomeOf(path)]}</td></tr>; })}</tbody></table></div>
    <p className={base.muted}>線衝出圖的上緣，表示損失比起點還高。</p>
  </>;
}

// ---- optimizers ---------------------------------------------------------------------------------------------------
/** What an optimizer keeps, in the words of the lesson; the two with one mean keep the other at 0. */
const KEEPS: Record<Optimizer, ('mean' | 'square')[]> = { sgd: [], momentum: ['mean'], rmsprop: ['square'], adam: ['mean', 'square'], adamw: ['mean', 'square'] };
const KEPT = { mean: '梯度的累積', square: '梯度平方的平均' };
/** The last steps of one optimizer: where it was, the gradient there, what it kept after taking it in, and how far it went. */
function Steps({ s, path, kind }: { s: SurfaceSpec; path: readonly OptimizedStep[]; kind: Optimizer }) {
  const rows = path.slice(1).map((to, i) => ({ n: i + 1, from: path[i], to })).slice(-8), name = (k: number) => within(s.axes[k].name).trimStart();
  return <div className={styles.tableWrap} tabIndex={0} role="region" aria-label={`${OPTIMIZER_NAMES[kind]} 最後幾步的數字`}><table className={styles.table}><caption>{OPTIMIZER_NAMES[kind]} 的最後 {rows.length} 步</caption>
    <thead><tr>{['第幾步', ...s.axes.flatMap((_, k) => [`${name(k)}的斜率`, ...KEEPS[kind].map(w => `${name(k)}：${KEPT[w]}`), `${name(k)}走了`])].map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>
    <tbody>{rows.map(({ n, from, to }) => <tr key={n}><th scope="row">{n}</th>{s.axes.flatMap((_, k) => [from.gradient[k], ...KEEPS[kind].map(w => to.memory[w][k]), to.at[k] - from.at[k]].map((v, j) => <td key={`${k}-${j}`} data-number>{shownNumber(v, 3)}</td>))}</tr>)}</tbody></table></div>;
}
function OptimizersView({ x, index, setIndex }: ViewProps) {
  const o = x.optimizers!, { surface: s, start } = x.surfaces[index], [rate, setRate] = useState(o.rates[0]), [decay, setDecay] = useState(o.decays?.[0] ?? 0), [chosen, setChosen] = useState<Optimizer>(o.kinds[0]), [steps, setSteps] = useState(o.steps);
  const list = useMemo(() => o.kinds.map(kind => ({ kind, path: optimize(s, start, { kind, rate, decay }, steps) })), [o.kinds, s, start, rate, decay, steps]), now = list.find(l => l.kind === chosen)!, end = now.path[now.path.length - 1];
  const inside = (at: readonly number[]) => s.axes.every((a, k) => at[k] >= a.min && at[k] <= a.max);
  return <>
    <div className={styles.controls}><PickSurface x={x} index={index} setIndex={setIndex}/><PickRate rates={o.rates} rate={rate} set={setRate}/>
      {o.decays && <Choose label="權重衰減 λ" value={String(decay)} options={o.decays.map(v => ({ id: String(v), label: v ? String(v) : '不用' }))} set={v => setDecay(Number(v))}/>}
      <Choose label="強調哪一個" value={chosen} options={o.kinds.map(kind => ({ id: kind, label: OPTIMIZER_NAMES[kind] }))} set={v => setChosen(v as Optimizer)}/>
      <Range label="走幾步" shown={String(steps)} min={1} max={o.steps} step={1} value={steps} set={setSteps}/></div>
    <Surface s={s} label={`從 ${placeOf(s, start)} 出發，每種最佳化器走 ${steps} 步；強調 ${OPTIMIZER_NAMES[chosen]}，走到 ${placeOf(s, end.at)}；數字見下方表格`}>{(px, py) => <>
      {list.filter(l => l !== now).map(l => <polyline key={l.kind} points={trail(l.path, px, py)} className={styles.sample}/>)}
      <polyline points={trail(now.path, px, py)} className={styles.fit}/>
      {now.path.slice(0, -1).filter(p => inside(p.at)).map((p, i) => <circle key={i} cx={near(px(p.at[0]))} cy={near(py(p.at[1]))} r={2.5} className={styles.target}/>)}
      {inside(end.at) && <Star x={near(px(end.at[0]))} y={near(py(end.at[1]))}/>}</>}</Surface>
    <div className={styles.note} role="status" aria-live="polite"><p><strong>{OPTIMIZER_NAMES[chosen]}</strong> 走了 {now.path.length - 1} 步：{placeOf(s, end.at)}，損失 <strong>{num(end.loss)}</strong>，{OUTCOME_NAMES[outcomeOf(now.path)]}。{!inside(end.at) && '已經走出圖的範圍。'}</p></div>
    <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="每種最佳化器的結果"><table className={styles.table}><caption>都從 {placeOf(s, start)} 出發，學習率 {rate}，走 {steps} 步（發散時提早停）</caption>
      <thead><tr>{['最佳化器', ...s.axes.map(a => `第一步，${within(a.name).trimStart()}走了`), ...s.axes.map(a => `最後的${within(a.name)}`.trimEnd()), '最後的損失', '結果'].map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>
      <tbody>{list.map(({ kind, path }) => { const last = path[path.length - 1]; return <tr key={kind}><th scope="row">{OPTIMIZER_NAMES[kind]}</th>{s.axes.map((_, k) => <td key={`f${k}`} data-number>{num(path[1].at[k] - path[0].at[k])}</td>)}{last.at.map((v, k) => <td key={`l${k}`} data-number>{num(v)}</td>)}<td data-number>{num(last.loss)}</td><td>{OUTCOME_NAMES[outcomeOf(path)]}</td></tr>; })}</tbody></table></div>
    <Steps s={s} path={now.path} kind={chosen}/>
  </>;
}

// ---- learning rates that change -----------------------------------------------------------------------------------
function ScheduleView({ x, index, setIndex }: ViewProps) {
  const plan = x.schedules!, { surface: s, start } = x.surfaces[index], { steps } = plan, [run, setRun] = useState(0), { kind, rate } = plan.runs[run];
  const list = useMemo(() => plan.choices.map(c => ({ ...c, path: optimize(s, start, { kind, rate, schedule: c.schedule }, plan.steps) })), [plan, s, start, kind, rate]);
  const rateAt = (c: typeof list[number], t: number) => rate * shareAt(c.schedule, t), losses = list.flatMap(l => l.path.map(p => p.loss)).filter(v => Number.isFinite(v) && v > 0), floor = Math.max(low(losses), 1e-9), y = logAxisFor(floor, Math.min(high(losses), list[0].path[0].loss * 100));
  return <>
    <div className={styles.controls}><PickSurface x={x} index={index} setIndex={setIndex}/>{plan.runs.length > 1 && <Choose label="最佳化器與最高的學習率" value={String(run)} options={plan.runs.map((r, i) => ({ id: String(i), label: `${OPTIMIZER_NAMES[r.kind]}，${r.rate}` }))} set={v => setRun(Number(v))}/>}</div>
    <p>{OPTIMIZER_NAMES[kind]} 從 {placeOf(s, start)} 出發，最高的學習率都是 {rate}，走 {steps} 步。上圖是每一步用的學習率，下圖是損失。</p>
    <Plot x={axisFor(0, steps)} y={axisFor(0, rate)} xName="步數" yName="學習率" label="每種排程在每一步的學習率；數字見下方表格">{(px, py) => list.map((l, i) => <polyline key={l.label} points={polyline(Array.from({ length: steps }, (_, t) => ({ x: t + 1, y: rateAt(l, t + 1) })), px, py)} className={styles.series} data-series={i}/>)}</Plot>
    <Plot x={axisFor(0, steps)} y={y} xName="步數" yName="損失（對數刻度）" label="每種排程的損失曲線；數字見下方表格">{(px, py) => list.map((l, i) => <polyline key={l.label} points={polyline(l.path.map((p, t) => ({ x: t, y: log10(Math.max(p.loss, floor)) })), px, py)} className={styles.series} data-series={i}/>)}</Plot>
    <Legend label="排程的圖例" items={list.map((l, i) => ({ name: l.label, kind: i, line: true }))}/>
    <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="每種排程的結果"><table className={styles.table}><caption>走 {steps} 步（發散時提早停）</caption>
      <thead><tr>{['排程', '第 1 步的學習率', `第 ${Math.ceil(steps / 2)} 步`, `第 ${steps} 步`, '途中最高的損失', '最後的損失'].map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>
      <tbody>{list.map(l => <tr key={l.label}><th scope="row">{l.label}</th>{[1, Math.ceil(steps / 2), steps].map(t => <td key={t} data-number>{shownNumber(rateAt(l, t), 4)}</td>)}<td data-number>{num(high(l.path.map(p => p.loss)))}</td><td data-number>{shownNumber(l.path[l.path.length - 1].loss, 4)}</td></tr>)}</tbody></table></div>
  </>;
}

// ---- batches ------------------------------------------------------------------------------------------------------
function BatchesView({ x, d }: { x: SurfaceExplorer; d: MlDataset }) {
  const b = x.batches!, [rate, setRate] = useState(b.rates[0]), [seed, setSeed] = useState(b.seed), sizeName = (n: number, rows: number) => n === rows ? `全部 ${rows} 列（批次）` : n === 1 ? '1 列（隨機）' : `${n} 列（小批次）`;
  const { n, list, least } = useMemo(() => {
    const pairs = pairsOf(d, b.x, b.y), xs = pairs.map(p => p.x), ys = pairs.map(p => p.y), best = leastSquares(xs.map(v => [1, v]), ys)!;
    return { n: xs.length, least: lineError(xs, ys, best[1], best[0]), list: b.sizes.map(size => ({ size, each: updatesPerEpoch(xs.length, size), path: batchWalk(xs, ys, { rate, batch: size, epochs: b.epochs, seed }) })) };
  }, [d, b, rate, seed]);
  const losses = list.flatMap(l => l.path.map(p => p.loss)).filter(Number.isFinite), floor = Math.max(low(losses), 1e-9), y = logAxisFor(floor, Math.min(high(losses), list[0].path[0].loss * 100));
  return <>
    <p>用直線從「{columnOf(d, b.x).label}」預測「{columnOf(d, b.y).label}」，從斜率 0、截距 0 開始，把 {n} 列看過 {b.epochs} 輪。</p>
    <div className={styles.controls}><PickRate rates={b.rates} rate={rate} set={setRate}/><Seed label="打亂順序的亂數種子" seed={seed} set={setSeed}/></div>
    <Plot x={axisFor(0, b.epochs)} y={y} xName="看過幾輪資料" yName="全部資料的 MSE（對數刻度）" label="每種批次大小的損失曲線；數字見下方表格">{(px, py) => list.map((l, i) =>
      <polyline key={l.size} points={polyline(l.path.map((p, t) => ({ x: t / l.each, y: log10(Math.max(p.loss, floor)) })), px, py)} className={styles.series} data-series={i}/>)}</Plot>
    <Legend label="批次大小的圖例" items={list.map((l, kind) => ({ name: sizeName(l.size, n), kind, line: true }))}/>
    <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="每種批次大小的結果"><table className={styles.table}><caption>看過 {b.epochs} 輪之後</caption>
      <thead><tr>{['一批', '一輪更新幾次', '一共更新', '最後的 MSE', '最後一輪裡最低', '最後一輪裡最高'].map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>
      <tbody>{list.map(l => { const full = l.path.length === 1 + l.each * b.epochs, tail = l.path.slice(-l.each).map(p => p.loss); return <tr key={l.size}><th scope="row">{sizeName(l.size, n)}</th><td data-number>{l.each}</td><td data-number>{l.path.length - 1}</td>{full ? [l.path[l.path.length - 1].loss, low(tail), high(tail)].map((v, k) => <td key={k} data-number>{num(v)}</td>) : <td colSpan={3}>發散了</td>}</tr>; })}</tbody></table></div>
    <p className={styles.note} role="status" aria-live="polite">這份資料上最好的直線，MSE 是 <strong>{shownNumber(least, 2)}</strong>。</p>
  </>;
}
