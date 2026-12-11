'use client';

import { useId, useMemo, useState } from 'react';
import { RotateCcw, StepForward } from 'lucide-react';
import { isSeed, MAX_SEED } from '@/lib/llm/prng';
import { axisFor, logAxisFor, place, shownLarge, shownNumber, type Axis } from '@/lib/ml/chart';
import { columnOf, decimalsOf, rowsOf, shownCell, type MlColumn, type MlDataset } from '@/lib/ml/data';
import { leastSquares } from '@/lib/ml/linalg';
import { DEFAULT_MAX_DEGREE, type RegressionExplorer, type RegressionView } from '@/lib/ml/lesson';
import { PARTS, type Part } from '@/lib/ml/prep';
import { ALPHAS, biasAndVariance, CURVE_SPLITS, degreeOf, descend, diverged, droppedTerms, errorsByDegree, fitRegression, isPenalized, learningCurve, lineError, MAX_STEPS, penaltyPath,
  predictRow, predictWith, regressionProblems, SAMPLES, scorePart, standardize, targetOf, type Fit, type PartErrors, type RegressionModel, type RegressionSpec } from '@/lib/ml/regression';
import { mean, pairsOf, sd } from '@/lib/ml/stats';
import { log10 } from '@/lib/ml/strict';
import { anchorAt, Choose, ILLUSTRATIVE, MARKERS, named, shares, TableView, unitOf, W } from './ml-parts';
import { Rich } from './rich';
import base from './curriculum.module.css';
import styles from './ml-explorer.module.css';

/*
 * ENG-ML2a (ME1, docs/curriculum/ML2A_REGRESSION_EXPLORER.md): the regression explorer. One dataset and up to eight views
 * of a linear model on it; the views share their settings. Every number is computed here from the lesson's data
 * (src/lib/ml/regression.ts). Every chart has its numbers in a table, and the parts of a split differ by marker shape
 * and dash as well as colour.
 */
const VIEW_LABEL: Record<RegressionView, string> = { table: '資料表', line: '手動調直線', descent: '梯度下降', model: '訓練與評分', degrees: '次數與誤差', learning: '學習曲線', variance: '換一批資料', penalty: '正則化強度' };
const PART_LABEL: Record<Part, string> = { train: '訓練集', validation: '驗證集', test: '測試集' };
/** Colour, marker and dash of a part, everywhere. */
const KIND: Record<Part, number> = { train: 0, test: 1, validation: 2 };
const MODEL_LABEL: Record<RegressionModel['kind'], string> = { ols: '線性迴歸（不加懲罰）', ridge: 'Ridge（L2 懲罰）', lasso: 'Lasso（L1 懲罰）', 'elastic-net': 'Elastic Net（L1 ＋ L2）' };
const UNFIT = '這組設定算不出結果：可能是訓練集的列數不夠、特徵彼此重複，或多項式加上懲罰時沒有先標準化。請換一組設定。';
const low = (xs: readonly number[]) => xs.reduce((a, b) => Math.min(a, b), Infinity), high = (xs: readonly number[]) => xs.reduce((a, b) => Math.max(a, b), -Infinity);

export function RegressionExplorerView({ explorer, dataset }: { explorer: RegressionExplorer; dataset: MlDataset }) {
  const [view, setView] = useState<RegressionView>(explorer.views[0]), [spec, setSpec] = useState(explorer.regression), [restored, setRestored] = useState(0);
  const props: ViewProps = { explorer, dataset, spec, change: patch => setSpec(old => ({ ...old, ...patch })) };
  const restore = () => { setSpec(explorer.regression); setRestored(n => n + 1); };
  return <div className={base.example} data-ml-explorer="regression">
    <h3>{explorer.title}</h3>
    <p className={base.muted}><Rich text={explorer.description}/></p>
    <p className={styles.illustrative}><strong>{dataset.title}</strong>：<Rich text={dataset.note}/>共 {rowsOf(dataset).length} 列、{dataset.columns.length} 欄。{ILLUSTRATIVE}</p>
    {explorer.views.length > 1 && <div className={styles.views} role="group" aria-label="檢視方式">
      {explorer.views.map(v => <button key={v} type="button" aria-pressed={v === view} onClick={() => setView(v)}>{VIEW_LABEL[v]}</button>)}
    </div>}
    {view === 'table' ? <TableView dataset={dataset}/> : <div key={restored}>
      {view === 'line' ? <LineView {...props}/> : view === 'descent' ? <DescentView {...props}/> : view === 'model' ? <ModelView {...props}/> : view === 'degrees' ? <DegreesView {...props}/>
        : view === 'learning' ? <LearningView {...props}/> : view === 'variance' ? <VarianceView {...props}/> : <PenaltyView {...props}/>}
      <div className={base.vizControls}><button type="button" onClick={restore}><RotateCcw size={14} aria-hidden/>恢復預設設定</button></div>
    </div>}
  </div>;
}
interface ViewProps { explorer: RegressionExplorer; dataset: MlDataset; spec: RegressionSpec; change: (patch: Partial<RegressionSpec>) => void }

// ---- charts -------------------------------------------------------------------------------------------------------
type Place = (v: number) => number;
/** Axes, ticks and names; what is drawn inside is clipped to the plot (with room for a marker on its edge). */
function Plot({ x, y, xName, yName, label, children }: { x: Axis; y: Axis; xName: string; yName: string; label: string; children: (px: Place, py: Place) => React.ReactNode }) {
  const H = 240, L = 50, R = W - 12, T = 22, B = H - 40, pad = 6, px: Place = v => place(x, v, L, R), py: Place = v => place(y, v, B, T);
  return <svg className={styles.chart} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}>
    {x.ticks.map(t => <g key={t.value}><line x1={px(t.value)} x2={px(t.value)} y1={T} y2={B} className={styles.grid}/><text x={px(t.value)} y={B + 16} textAnchor={anchorAt(px(t.value), t.label)} className={styles.tick}>{t.label}</text></g>)}
    {y.ticks.map(t => <g key={t.value}><line x1={L} x2={R} y1={py(t.value)} y2={py(t.value)} className={styles.grid}/><text x={L - 5} y={py(t.value) + 4} textAnchor="end" className={styles.tick}>{t.label}</text></g>)}
    <svg x={L - pad} y={T - pad} width={R - L + 2 * pad} height={B - T + 2 * pad} viewBox={`${L - pad} ${T - pad} ${R - L + 2 * pad} ${B - T + 2 * pad}`}>{children(px, py)}</svg>
    <text x={(L + R) / 2} y={H - 6} textAnchor="middle" className={styles.name}>{xName}</text><text x={4} y={13} className={styles.name}>{yName}</text>
  </svg>;
}
/** Far outside the plot is as good as any further, and keeps the markup short. */
const near = (v: number) => Math.max(-2000, Math.min(2000, v));
const polyline = (points: { x: number; y: number }[], px: Place, py: Place) => points.map(p => `${px(p.x)},${near(py(p.y))}`).join(' ');
function Legend({ label, items }: { label: string; items: { name: string; kind: number; line?: boolean }[] }) {
  return <ul className={styles.legend} aria-label={label}>{items.map(i => <li key={i.name}><svg viewBox="0 0 26 14" width={26} height={14} aria-hidden>
    {i.line && <line x1={0} x2={26} y1={7} y2={7} className={styles.series} data-series={i.kind}/>}<g className={styles.point} data-series={i.kind}>{MARKERS[i.kind](13, 7)}</g></svg>{i.name}</li>)}</ul>;
}

/** Mean squared errors on a scale of powers of ten: over a fit's whole range they differ by orders of magnitude. */
function ErrorChart({ x, xName, label, points, at }: { x: Axis; xName: string; label: string; points: { x: number; errors: PartErrors }[]; at?: number }) {
  const parts = PARTS.filter(p => points.some(q => q.errors[p] !== undefined)), all = points.flatMap(q => parts.flatMap(p => q.errors[p] ?? []));
  const floor = Math.max(high(all) * 1e-9, 1e-9), y = logAxisFor(Math.max(low(all), floor), Math.max(high(all), floor));
  return <>
    <Plot x={x} y={y} xName={xName} yName="MSE（對數刻度）" label={label}>{(px, py) => <>
      {at !== undefined && <line x1={px(at)} x2={px(at)} y1={0} y2={240} className={styles.marker}/>}
      {parts.map(p => {
        const own = points.flatMap(q => q.errors[p] === undefined ? [] : [{ x: q.x, y: log10(Math.max(q.errors[p]!, floor)) }]);
        return <g key={p}><polyline points={polyline(own, px, py)} className={styles.series} data-series={KIND[p]}/>
          {own.map(q => <g key={q.x} className={styles.point} data-series={KIND[p]}>{MARKERS[KIND[p]](px(q.x), py(q.y))}</g>)}</g>;
      })}</>}</Plot>
    <Legend label="誤差的圖例" items={parts.map(p => ({ name: PART_LABEL[p], kind: KIND[p], line: true }))}/>
  </>;
}
function ErrorTable({ summary, head, target, rows }: { summary: string; head: string; target: MlColumn; rows: { label: string; errors: PartErrors }[] }) {
  const parts = PARTS.filter(p => rows.some(r => r.errors[p] !== undefined));
  return <details className={base.details}><summary>{summary}</summary><div className={styles.tableWrap}><table className={styles.table}>
    <thead><tr><th scope="col">{head}</th>{parts.map(p => <th key={p} scope="col">{PART_LABEL[p]} MSE</th>)}</tr></thead>
    <tbody>{rows.map(r => <tr key={r.label}><th scope="row">{r.label}</th>{parts.map(p => <td key={p} data-number>{r.errors[p] === undefined ? '—' : squared(target, r.errors[p]!)}</td>)}</tr>)}</tbody></table></div></details>;
}

/** The points of a split and the model's curve, for one number feature; otherwise the predictions against the truth. */
function FitPlot({ dataset, fit }: { dataset: MlDataset; fit: Fit }) {
  const { spec, split } = fit, parts = PARTS.filter(p => split[p].length), target = columnOf(dataset, spec.target), rows = parts.flatMap(p => split[p].map(row => ({ row, part: p, y: targetOf(dataset, spec, row) })));
  const only = spec.features.length === 1 ? columnOf(dataset, spec.features[0]) : undefined, curve = only?.type === 'number';
  const at = curve ? dataset.columns.indexOf(only) : -1, points = rows.map(r => ({ ...r, x: curve ? rowsOf(dataset)[r.row][at] as number : r.y, y: curve ? r.y : predictRow(dataset, fit, r.row) }));
  const xs = points.map(p => p.x), ys = points.map(p => p.y), x = axisFor(low(xs), high(xs)), y = curve ? axisFor(low(ys), high(ys)) : axisFor(Math.min(low(xs), low(ys)), Math.max(high(xs), high(ys)));
  const grid = Array.from({ length: 101 }, (_, i) => low(xs) + (high(xs) - low(xs)) * i / 100);
  return <>
    <Plot x={x} y={y} xName={curve ? named(only) : `實際的${named(target)}`} yName={curve ? named(target) : `預測的${named(target)}`}
      label={curve ? `${only.label}與${target.label}的散佈圖，以及模型畫出的線；資料見資料表` : `實際與預測的${target.label}：越靠近斜線，預測越準`}>{(px, py) => <>
      {points.map(p => <g key={p.row} className={styles.point} data-series={KIND[p.part]}>{MARKERS[KIND[p.part]](px(p.x), py(p.y))}</g>)}
      {curve ? <polyline points={polyline(grid.map(v => ({ x: v, y: predictWith(fit, () => v) })), px, py)} className={styles.fit}/>
        : <line x1={px(x.lo)} y1={near(py(x.lo))} x2={px(x.hi)} y2={near(py(x.hi))} className={styles.ideal}/>}</>}</Plot>
    <Legend label="資料的圖例" items={parts.map(p => ({ name: PART_LABEL[p], kind: KIND[p] }))}/>
  </>;
}

/** Every weight as a bar from zero. */
function WeightChart({ fit, decimals }: { fit: Fit; decimals: number }) {
  const most = Math.max(...fit.weights.map(Math.abs), 1e-12), rowH = 38, L = 8, mid = W / 2, reach = mid - 64, H = fit.terms.length * rowH + 8;
  return <svg className={styles.chart} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`各特徵的係數：${fit.terms.map((t, j) => `${t.label} ${shownLarge(fit.weights[j], decimals)}`).join('，')}`}>
    <line x1={mid} x2={mid} y1={4} y2={H - 4} className={styles.axis}/>
    {fit.terms.map((t, j) => {
      const w = fit.weights[j], size = Math.round(Math.abs(w) / most * reach * 100) / 100, y = j * rowH + 6;
      return <g key={t.id}><text x={L} y={y + 10} className={styles.name}>{t.label}</text>
        <rect x={w < 0 ? mid - size : mid} y={y + 17} width={size} height={10} rx={2} className={styles.bar}/>
        <text x={w < 0 ? mid - size - 4 : mid + size + 4} y={y + 26} textAnchor={w < 0 ? 'end' : 'start'} className={styles.tick}>{shownLarge(w, decimals)}</text></g>;
    })}
  </svg>;
}

// ---- settings -----------------------------------------------------------------------------------------------------
type Field = 'features' | 'degree' | 'model' | 'penalty' | 'scale' | 'test' | 'seed';
function Seed({ seed, set }: { seed: number; set: (seed: number) => void }) {
  const id = useId(), [text, setText] = useState(String(seed)), good = (t: string) => /^\d+$/.test(t.trim()) && isSeed(Number(t));
  return <div className={styles.control}><label htmlFor={id}>切分的亂數種子</label>
    <input id={id} inputMode="numeric" value={text} aria-invalid={!good(text) || undefined} aria-describedby={good(text) ? undefined : `${id}-note`} onChange={e => { const t = e.target.value; setText(t); if (good(t)) set(Number(t)); }}/>
    {!good(text) && <span id={`${id}-note`} className={styles.warn}>種子要是 0 到 {MAX_SEED} 的整數；目前仍使用 {seed}。</span>}</div>;
}
function Range({ label, shown, min, max, step = 1, value, set }: { label: string; shown: string; min: number; max: number; step?: number; value: number; set: (v: number) => void }) {
  const id = useId();
  return <div className={styles.control}><span><label htmlFor={id}>{label}</label>：<output htmlFor={id}>{shown}</output></span>
    <input id={id} type="range" min={min} max={max} step={step} value={value} aria-valuetext={shown} onChange={e => set(Number(e.target.value))}/></div>;
}
function Settings({ explorer, dataset, spec, change, fields }: ViewProps & { fields: Field[] }) {
  const { model } = spec, has = (f: Field) => fields.includes(f), first = explorer.regression;
  const curved = spec.features.length === 1 && columnOf(dataset, spec.features[0]).type === 'number';
  const alpha = isPenalized(model) ? model.alpha : isPenalized(first.model) ? first.model.alpha : 1, l1Ratio = model.kind === 'elastic-net' ? model.l1Ratio : 0.5;
  const pick = (kind: string, patch: { alpha?: number; l1Ratio?: number } = {}) => {
    const next = { alpha, l1Ratio, ...patch };
    change({ model: kind === 'ols' ? { kind } : kind === 'elastic-net' ? { kind, ...next } : { kind: kind as 'ridge' | 'lasso', alpha: next.alpha } });
  };
  const kinds = (Object.keys(MODEL_LABEL) as RegressionModel['kind'][]).filter(k => has('model') || k !== 'ols');
  return <div className={styles.controls}>
    {has('features') && first.features.length > 1 && <fieldset className={styles.features}><legend>用來預測的特徵</legend>
      {first.features.map(f => { const on = spec.features.includes(f);
        return <label key={f} className={styles.check}><input type="checkbox" checked={on} disabled={on && spec.features.length === 1} onChange={() => { const features = first.features.filter(x => x === f ? !on : spec.features.includes(x)); change({ features, ...features.length > 1 ? { degree: 1 } : {} }); }}/>{columnOf(dataset, f).label}</label>; })}
    </fieldset>}
    {has('degree') && curved && <Range label="多項式的次數" shown={String(degreeOf(spec))} min={1} max={explorer.maxDegree ?? DEFAULT_MAX_DEGREE} value={degreeOf(spec)} set={v => change({ degree: v })}/>}
    {(has('model') || has('penalty')) && <Choose label="模型" value={model.kind} options={kinds.map(k => ({ id: k, label: MODEL_LABEL[k] }))} set={k => pick(k)}/>}
    {has('model') && isPenalized(model) && <Choose label="正則化強度 α" value={String(alpha)} options={[...new Set([...ALPHAS, alpha])].sort((a, b) => a - b).map(a => ({ id: String(a), label: String(a) }))} set={a => pick(model.kind, { alpha: Number(a) })}/>}
    {has('penalty') && <Range label="正則化強度 α" shown={String(alpha)} min={0} max={ALPHAS.length - 1} value={Math.max(0, ALPHAS.indexOf(alpha))} set={i => pick(model.kind, { alpha: ALPHAS[i] })}/>}
    {model.kind === 'elastic-net' && (has('model') || has('penalty')) && <Choose label="L1 佔的比例" value={String(l1Ratio)} options={[...new Set([0.2, 0.5, 0.8, l1Ratio])].sort((a, b) => a - b).map(a => ({ id: String(a), label: String(a) }))} set={a => pick(model.kind, { l1Ratio: Number(a) })}/>}
    {has('test') && <Choose label="測試集的比例" value={String(spec.split.test)} options={shares([0.1, 0.2, 0.3, 0.4], first.split.test)} set={v => change({ split: { ...spec.split, test: Number(v) } })}/>}
    {has('seed') && <Seed seed={spec.split.seed} set={seed => change({ split: { ...spec.split, seed } })}/>}
    {has('scale') && <label className={styles.check}><input type="checkbox" checked={spec.scale === 'standard'} onChange={e => change({ scale: e.target.checked ? 'standard' : 'none' })}/>先把特徵標準化</label>}
  </div>;
}
const Unfit = () => <p className={styles.note} role="status">{UNFIT}</p>;
const squared = (c: MlColumn, v: number) => shownLarge(v, decimalsOf(c));
const equation = (y: MlColumn, x: string, slope: number, intercept: number) => `${y.label} ＝ ${shownNumber(slope, 1)} × ${x} ${intercept < 0 ? '−' : '＋'} ${shownNumber(Math.abs(intercept), 1)}`;

// ---- a line by hand -----------------------------------------------------------------------------------------------
function LineView({ explorer, dataset, spec }: ViewProps) {
  const ranges = explorer.line!, x = columnOf(dataset, explorer.regression.features[0]), y = columnOf(dataset, spec.target);
  const [slope, setSlope] = useState(ranges.slope.start), [intercept, setIntercept] = useState(ranges.intercept.start), [errors, setErrors] = useState(true), [best, setBest] = useState(false);
  const pairs = useMemo(() => pairsOf(dataset, x.id, y.id), [dataset, x.id, y.id]), xs = pairs.map(p => p.x), ys = pairs.map(p => p.y);
  const solved = leastSquares(xs.map(v => [1, v]), ys), ax = axisFor(low(xs), high(xs)), ay = axisFor(low(ys), high(ys)), said = (v: number) => slope * v + intercept, mse = lineError(xs, ys, slope, intercept);
  const draw = (m: number, b: number) => [ax.lo, ax.hi].map(v => ({ x: v, y: m * v + b }));
  return <>
    <div className={styles.controls}>
      <Range label="斜率" shown={shownNumber(slope, 2)} {...ranges.slope} value={slope} set={setSlope}/>
      <Range label="截距" shown={shownNumber(intercept, 2)} {...ranges.intercept} value={intercept} set={setIntercept}/>
      <label className={styles.check}><input type="checkbox" checked={errors} onChange={e => setErrors(e.target.checked)}/>畫出每一點的誤差</label>
      <label className={styles.check}><input type="checkbox" checked={best} onChange={e => setBest(e.target.checked)}/>顯示最小平方解</label>
    </div>
    <Plot x={ax} y={ay} xName={named(x)} yName={named(y)} label={`${x.label}與${y.label}的散佈圖，${pairs.length} 個點，和你調的直線；每一點的誤差見下方表格`}>{(px, py) => <>
      {errors && pairs.map(p => <line key={p.row} x1={px(p.x)} x2={px(p.x)} y1={py(p.y)} y2={near(py(said(p.x)))} className={styles.residual}/>)}
      {pairs.map(p => <g key={p.row} className={styles.point} data-series={0}>{MARKERS[0](px(p.x), py(p.y))}</g>)}
      <polyline points={polyline(draw(slope, intercept), px, py)} className={styles.fit}/>
      {best && solved && <polyline points={polyline(draw(solved[1], solved[0]), px, py)} className={styles.ideal}/>}</>}</Plot>
    <div className={styles.note} aria-live="polite">
      <p>你的直線（實線）：{equation(y, x.label, slope, intercept)}；MSE = <strong>{squared(y, mse)}</strong>。</p>
      {best && solved && <p>最小平方解（虛線）：{equation(y, x.label, solved[1], solved[0])}；MSE = <strong>{squared(y, lineError(xs, ys, solved[1], solved[0]))}</strong>。沒有別的直線比它小。</p>}
    </div>
    <details className={base.details}><summary>每一點的誤差（{pairs.length} 列）</summary><div className={styles.tableWrap} data-tall><table className={styles.table}>
      <thead><tr>{['列', named(x), named(y), '直線的預測', '誤差', '誤差的平方'].map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>
      <tbody>{pairs.map(p => { const e = said(p.x) - p.y; return <tr key={p.row}><th scope="row">{p.row + 1}</th><td data-number>{shownCell(x, p.x)}</td><td data-number>{shownCell(y, p.y)}</td><td data-number>{shownNumber(said(p.x), decimalsOf(y))}</td><td data-number>{shownNumber(e, decimalsOf(y))}</td><td data-number>{squared(y, e * e)}</td></tr>; })}</tbody></table></div></details>
  </>;
}

// ---- gradient descent ---------------------------------------------------------------------------------------------
function DescentView({ explorer, dataset, spec }: ViewProps) {
  const { rates, standardized: start } = explorer.descent!, x = columnOf(dataset, explorer.regression.features[0]), y = columnOf(dataset, spec.target);
  const [rate, setRate] = useState(rates[0]), [standardized, setStandardized] = useState(start), [steps, setSteps] = useState(0);
  const pairs = useMemo(() => pairsOf(dataset, x.id, y.id), [dataset, x.id, y.id]);
  const { xs, ys, path, least } = useMemo(() => {
    const xs = pairs.map(p => p.x), ys = pairs.map(p => p.y), u = standardized ? standardize(xs) : xs, best = leastSquares(u.map(v => [1, v]), ys);
    return { xs, ys, path: descend(u, ys, rate, steps), least: best && lineError(u, ys, best[1], best[0]) };
  }, [pairs, rate, steps, standardized]);
  const now = path[path.length - 1], done = path.length - 1, lost = diverged(path), m = standardized ? mean(xs) : 0, s = standardized ? sd(xs) || 1 : 1;
  const go = (n: number) => setSteps(Math.min(MAX_STEPS, done + n));
  const ax = axisFor(low(xs), high(xs)), ay = axisFor(low(ys), high(ys)), losses = path.map((p, i) => ({ x: i, y: log10(Math.max(p.loss, 1e-9)) })), feature = standardized ? `${x.label}（標準化後）` : x.label;
  const top = high(path.map(p => p.loss)), floor = Math.max(low([...path.map(p => p.loss), least ?? Infinity]), 1e-9);
  return <>
    <div className={styles.controls}>
      <Choose label="學習率" value={String(rate)} options={rates.map(r => ({ id: String(r), label: String(r) }))} set={v => { setRate(Number(v)); setSteps(0); }}/>
      <label className={styles.check}><input type="checkbox" checked={standardized} onChange={e => { setStandardized(e.target.checked); setSteps(0); }}/>先把{x.label}標準化</label>
    </div>
    <div className={base.vizControls}>{[1, 10, 100].map(n => <button key={n} type="button" disabled={lost || done >= MAX_STEPS} onClick={() => go(n)}><StepForward size={14} aria-hidden/>走 {n} 步</button>)}
      <button type="button" disabled={!done} onClick={() => setSteps(0)}>從頭開始</button></div>
    <Plot x={ax} y={ay} xName={named(x)} yName={named(y)} label={`${x.label}與${y.label}的散佈圖，和走了 ${done} 步的直線`}>{(px, py) => <>
      {pairs.map(p => <g key={p.row} className={styles.point} data-series={0}>{MARKERS[0](px(p.x), py(p.y))}</g>)}
      <polyline points={polyline([ax.lo, ax.hi].map(v => ({ x: v, y: now.slope * (v - m) / s + now.intercept })), px, py)} className={styles.fit}/></>}</Plot>
    <div className={styles.note} aria-live="polite">
      <p>走了 <strong>{done}</strong> 步：{equation(y, feature, now.slope, now.intercept)}；MSE = <strong>{squared(y, now.loss)}</strong>。</p>
      {lost ? <p><strong>發散了：</strong>每一步都跨過頭，誤差比一開始還大。換一個小一點的學習率，從頭開始。</p>
        : least !== undefined && <p>這份資料上最小的 MSE 是 {squared(y, least)}。</p>}
    </div>
    {done > 0 && <>
      <Plot x={axisFor(0, done)} y={logAxisFor(floor, Math.max(top, floor))} xName="步數" yName="MSE（對數刻度）" label={`損失曲線：從 ${squared(y, path[0].loss)} 到 ${squared(y, now.loss)}`}>{(px, py) => <polyline points={polyline(losses, px, py)} className={styles.series} data-series={0}/>}</Plot>
      <details className={base.details}><summary>最後 {Math.min(10, done)} 步的數字</summary><div className={styles.tableWrap}><table className={styles.table}>
        <thead><tr>{['第幾步', '斜率', '截距', 'MSE'].map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>
        <tbody>{path.map((p, i) => ({ ...p, i })).slice(-Math.min(10, done)).map(p => <tr key={p.i}><th scope="row">{p.i}</th><td data-number>{shownLarge(p.slope, 2)}</td><td data-number>{shownLarge(p.intercept, 2)}</td><td data-number>{squared(y, p.loss)}</td></tr>)}</tbody></table></div></details>
    </>}
  </>;
}

// ---- fit and score ------------------------------------------------------------------------------------------------
const fitOf = (d: MlDataset, spec: RegressionSpec) => regressionProblems(d, spec).length ? undefined : fitRegression(d, spec);
function ModelView(props: ViewProps) {
  const { dataset, spec } = props, fit = useMemo(() => fitOf(dataset, spec), [dataset, spec]), target = columnOf(dataset, spec.target), decimals = decimalsOf(target);
  const references = spec.features.map(f => columnOf(dataset, f)).filter(c => c.type === 'category');
  return <>
    <p>要預測：<strong>{named(target)}</strong>。</p>
    <Settings {...props} fields={['features', 'degree', 'model', 'scale', 'test', 'seed']}/>
    {!fit ? <Unfit/> : <>
      <FitPlot dataset={dataset} fit={fit}/>
      <div aria-live="polite"><div className={styles.tableWrap} tabIndex={0} role="region" aria-label="模型的分數"><table className={styles.table}><caption>模型的分數</caption>
        <thead><tr>{['', '列數', 'MSE', `RMSE${unitOf(target)}`, 'R²'].map((h, i) => <th key={i} scope="col">{h || '資料'}</th>)}</tr></thead>
        <tbody>{PARTS.filter(p => fit.split[p].length).map(p => { const s = scorePart(dataset, fit, p); return <tr key={p}><th scope="row">{PART_LABEL[p]}</th><td data-number>{s.n}</td><td data-number>{squared(target, s.mse)}</td><td data-number>{shownLarge(s.rmse, decimals)}</td><td data-number>{shownLarge(s.r2, 1)}</td></tr>; })}</tbody></table></div></div>
      <p className={base.muted}>R² 是 1 減去「模型的 MSE ÷ 一律猜平均的 MSE」：1 是全對，0 和猜平均一樣，負的比猜平均還差。</p>
      <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="模型的係數"><table className={styles.table}><caption>模型的係數</caption>
        <thead><tr><th scope="col">項目</th><th scope="col">係數</th></tr></thead>
        <tbody>{fit.terms.map((t, j) => <tr key={t.id}><th scope="row">{t.label}</th><td data-number>{shownLarge(fit.weights[j], decimals)}</td></tr>)}<tr><th scope="row">截距</th><td data-number>{shownLarge(fit.intercept, decimals)}</td></tr></tbody></table></div>
      <p className={base.muted}>{spec.scale === 'standard' ? '特徵已標準化：係數是特徵增加一個標準差時，預測值的變化。' : '係數是其他特徵不變、這個特徵增加 1 時，預測值的變化。'}{references.map(c => `「${c.label}」的係數，是和${referenceValue(dataset, fit, c)}相比的差。`).join('')}</p>
    </>}
  </>;
}
/** The category value the others are compared with: the first one seen in training, which has no term. */
const referenceValue = (d: MlDataset, fit: Fit, c: Extract<MlColumn, { type: 'category' }>) => `「${c.values.find(v => fit.split.train.some(r => rowsOf(d)[r][d.columns.indexOf(c)] === v))}」`;

// ---- degrees ------------------------------------------------------------------------------------------------------
function DegreesView(props: ViewProps) {
  const { explorer, dataset, spec } = props, max = explorer.maxDegree ?? DEFAULT_MAX_DEGREE, target = columnOf(dataset, spec.target);
  const fit = useMemo(() => fitOf(dataset, spec), [dataset, spec]), list = useMemo(() => errorsByDegree(dataset, spec, max), [dataset, spec, max]), now = list.find(l => l.degree === degreeOf(spec));
  return <>
    <Settings {...props} fields={['degree', 'seed']}/>
    {fit ? <FitPlot dataset={dataset} fit={fit}/> : <Unfit/>}
    {now && <p className={styles.note} aria-live="polite">{now.degree} 次多項式的 MSE：{PARTS.filter(p => now.errors[p] !== undefined).map((p, i) => <span key={p}>{i ? '、' : ''}{PART_LABEL[p]} <strong>{squared(target, now.errors[p]!)}</strong></span>)}。</p>}
    {list.length > 1 && <>
      <ErrorChart x={{ lo: 1, hi: list[list.length - 1].degree, ticks: list.map(l => ({ value: l.degree, label: String(l.degree) })) }} xName="多項式的次數" label={`1 到 ${list[list.length - 1].degree} 次多項式的誤差；數字見下方表格`} points={list.map(l => ({ x: l.degree, errors: l.errors }))} at={degreeOf(spec)}/>
      <ErrorTable summary="每一個次數的誤差" head="次數" target={target} rows={list.map(l => ({ label: String(l.degree), errors: l.errors }))}/>
    </>}
  </>;
}

// ---- learning curve -----------------------------------------------------------------------------------------------
function LearningView(props: ViewProps) {
  const { dataset, spec } = props, list = useMemo(() => fitOf(dataset, spec) ? learningCurve(dataset, spec) : [], [dataset, spec]), target = columnOf(dataset, spec.target), last = list[list.length - 1];
  return <>
    <Settings {...props} fields={['degree', 'seed']}/>
    {list.length < 2 ? <Unfit/> : <>
      <ErrorChart x={axisFor(list[0].rows, last.rows)} xName="用來訓練的列數" label={`訓練列數從 ${list[0].rows} 到 ${last.rows} 的誤差；數字見下方表格`} points={list.map(l => ({ x: l.rows, errors: { train: l.train, test: l.test } }))}/>
      <p className={styles.note} aria-live="polite">用 {last.rows} 列訓練時：訓練集 MSE <strong>{squared(target, last.train)}</strong>、測試集 MSE <strong>{squared(target, last.test)}</strong>。</p>
      <p className={base.muted}>每一點是 {CURVE_SPLITS} 次不同切分的中位數，比只看一次切分穩定。</p>
      <ErrorTable summary="學習曲線的數字" head="訓練列數" target={target} rows={list.map(l => ({ label: String(l.rows), errors: { train: l.train, test: l.test } }))}/>
    </>}
  </>;
}

// ---- bias and variance --------------------------------------------------------------------------------------------
function VarianceView(props: ViewProps) {
  const { explorer, dataset, spec } = props, degree = degreeOf(spec), max = explorer.maxDegree ?? DEFAULT_MAX_DEGREE;
  // The model without a penalty, so that the degree alone decides how much it can bend.
  const list = useMemo(() => Array.from({ length: max }, (_, i) => ({ degree: i + 1, ...biasAndVariance(dataset, { ...spec, degree: i + 1, model: { kind: 'ols' } }) })), [dataset, spec, max]);
  const now = list[Math.min(degree, max) - 1], x = columnOf(dataset, spec.features[0]), y = columnOf(dataset, spec.target), line = (ys: number[]) => now.grid.map((v, i) => ({ x: v, y: ys[i] }));
  const spreadOut = high(now.truth) - low(now.truth), ay = axisFor(low(now.truth) - spreadOut * 0.4, high(now.truth) + spreadOut * 0.4);
  return <>
    <Settings {...props} fields={['degree']}/>
    <Plot x={axisFor(low(now.grid), high(now.grid))} y={ay} xName={named(x)} yName={named(y)} label={`用 ${SAMPLES} 批新資料各訓練一次 ${now.degree} 次多項式：${SAMPLES} 條曲線、它們的平均，和產生資料的真正曲線`}>{(px, py) => <>
      {now.curves.map((c, i) => <polyline key={i} points={polyline(line(c), px, py)} className={styles.sample}/>)}
      <polyline points={polyline(line(now.average), px, py)} className={styles.fit}/>
      <polyline points={polyline(line(now.truth), px, py)} className={styles.ideal}/></>}</Plot>
    <ul className={styles.legend} aria-label="曲線的圖例">{([['sample', `${SAMPLES} 批資料各自的模型`], ['fit', '它們的平均'], ['ideal', '產生資料的真正曲線']] as const).map(([c, name]) => <li key={c}><svg viewBox="0 0 26 14" width={26} height={14} aria-hidden><line x1={0} x2={26} y1={7} y2={7} className={styles[c]}/></svg>{name}</li>)}</ul>
    <p className={styles.note} aria-live="polite">{now.degree} 次多項式：偏差² <strong>{squared(y, now.bias2)}</strong>（平均離真正的曲線多遠）、變異 <strong>{squared(y, now.variance)}</strong>（每一批之間差多少）、雜訊 {squared(y, now.noise2)}（任何模型都消不掉）。</p>
    <details className={base.details}><summary>每一個次數的偏差與變異</summary><div className={styles.tableWrap}><table className={styles.table}>
      <thead><tr>{['次數', '偏差²', '變異', '偏差²＋變異'].map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>
      <tbody>{list.map(l => <tr key={l.degree}><th scope="row">{l.degree}</th><td data-number>{squared(y, l.bias2)}</td><td data-number>{squared(y, l.variance)}</td><td data-number>{squared(y, l.bias2 + l.variance)}</td></tr>)}</tbody></table></div></details>
  </>;
}

// ---- penalty ------------------------------------------------------------------------------------------------------
function PenaltyView(props: ViewProps) {
  const { explorer, dataset, spec: own } = props;
  // Shared settings may have chosen plain least squares in another view; here there is always a penalty.
  const spec = useMemo(() => isPenalized(own.model) ? own : { ...own, model: explorer.regression.model }, [own, explorer]), model = spec.model as Exclude<RegressionModel, { kind: 'ols' }>;
  const path = useMemo(() => fitOf(dataset, spec) ? penaltyPath(dataset, spec) : [], [dataset, spec]), at = path.findIndex(p => p.alpha === model.alpha), now = path[at];
  const [chosen, setChosen] = useState(''), target = columnOf(dataset, spec.target), decimals = decimalsOf(target), terms = now?.fit.terms ?? [], strong = terms.find(t => t.id === chosen) ?? terms[0];
  const weights = path.flatMap(p => p.fit.weights), x: Axis = { lo: 0, hi: ALPHAS.length - 1, ticks: ALPHAS.flatMap((a, i) => i % 2 === 0 ? [{ value: i, label: String(a) }] : []) };
  const none = now ? droppedTerms(now.fit) : [];
  return <>
    <Settings {...props} spec={spec} fields={['penalty', 'scale', 'seed']}/>
    {!now ? <Unfit/> : <>
      <WeightChart fit={now.fit} decimals={decimals}/>
      <p className={styles.note} aria-live="polite">α = {model.alpha}：{PARTS.filter(p => now.errors[p] !== undefined).map((p, i) => <span key={p}>{i ? '、' : ''}{PART_LABEL[p]} MSE <strong>{squared(target, now.errors[p]!)}</strong></span>)}。{none.length ? `係數剛好是 0 的特徵：${none.map(t => t.label).join('、')}。` : '沒有任何係數剛好是 0。'}</p>
      <div className={styles.controls}><Choose label="在下圖強調哪一個係數" value={strong.id} options={terms.map(t => ({ id: t.id, label: t.label }))} set={setChosen}/></div>
      <Plot x={x} y={axisFor(Math.min(0, low(weights)), Math.max(0, high(weights)))} xName="正則化強度 α" yName="係數" label={`α 從小到大，每個係數的變化；強調${strong.label}；數字見下方表格`}>{(px, py) => <>
        <line x1={px(0)} x2={px(ALPHAS.length - 1)} y1={py(0)} y2={py(0)} className={styles.axis}/><line x1={px(at)} x2={px(at)} y1={0} y2={240} className={styles.marker}/>
        {[...terms].sort((a, b) => Number(a === strong) - Number(b === strong)).map(t => <polyline key={t.id} points={polyline(path.map((p, i) => ({ x: i, y: p.fit.weights[terms.indexOf(t)] })), px, py)} className={t === strong ? styles.series : styles.sample} data-series={t === strong ? 0 : undefined}/>)}</>}</Plot>
      <details className={base.details}><summary>每一個 α 的係數</summary><div className={styles.tableWrap}><table className={styles.table}>
        <thead><tr><th scope="col">α</th>{terms.map(t => <th key={t.id} scope="col">{t.label}</th>)}</tr></thead>
        <tbody>{path.map(p => <tr key={p.alpha}><th scope="row">{p.alpha}</th>{p.fit.weights.map((w, j) => <td key={j} data-number>{shownLarge(w, decimals)}</td>)}</tr>)}</tbody></table></div></details>
      <ErrorChart x={x} xName="正則化強度 α" label="每一個 α 的誤差；數字見下方表格" points={path.map((p, i) => ({ x: i, errors: p.errors }))} at={at}/>
      <ErrorTable summary="每一個 α 的誤差" head="α" target={target} rows={path.map(p => ({ label: String(p.alpha), errors: p.errors }))}/>
    </>}
  </>;
}
