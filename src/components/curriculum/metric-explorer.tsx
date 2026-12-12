'use client';

import { useMemo, useState } from 'react';
import { axisFor, shownNumber, type Axis } from '@/lib/ml/chart';
import { classificationProblems, confusionAt, fitClassifier, positives, type ClassificationSpec, type Classifier, type Confusion } from '@/lib/ml/classification';
import { columnOf, type MlDataset } from '@/lib/ml/data';
import { COSTS, type ErrorExplorer, type ErrorView, type MetricExplorer, type MetricView, type MistakeCost } from '@/lib/ml/lesson';
import { aucOf, averagePrecision, cheapest, costOf, curveOf, RATES, rateOf, residualsOf, scoreOfResiduals, THRESHOLDS, withOutlier, worstOf, type CurvePoint, type Rate, type Scored } from '@/lib/ml/metrics';
import { PARTS, type Part } from '@/lib/ml/prep';
import { fitRegression } from '@/lib/ml/regression';
import { Choose, ExplorerFrame, high, Legend, low, MARKERS, named, PART_LABEL, percent, Plot, polyline, Range, unitOf } from './ml-parts';
import base from './curriculum.module.css';
import styles from './ml-explorer.module.css';

/*
 * ENG-ML8a (ME6, docs/curriculum/ML8A_METRIC_EXPLORER.md): evaluation metrics. The model is trained here on the lesson's
 * data; every number is counted from its probabilities (src/lib/ml/metrics.ts). The views share the threshold and the part.
 */
const VIEW_LABEL: Record<MetricView, string> = { matrix: '混淆矩陣', roc: 'ROC 曲線', pr: 'PR 曲線', cost: '誤判成本', table: '資料表' };
const UNIT: Axis = { lo: 0, hi: 1, ticks: [0, 0.25, 0.5, 0.75, 1].map(value => ({ value, label: String(value) })) };
const NONE = '沒有（分母是 0）';
const shown = (v: number | undefined) => v === undefined ? NONE : v.toFixed(3);
interface Seen { list: Scored[]; part: Part; threshold: number; no: string; yes: string; c: Confusion; controls: React.ReactNode }

export function MetricExplorerView({ explorer, dataset }: { explorer: MetricExplorer; dataset: MlDataset }) {
  const [view, setView] = useState<MetricView>(explorer.views[0]), [at, setAt] = useState(explorer.threshold), [part, setPart] = useState<Part>('test'), [cost, setCost] = useState<MistakeCost>(explorer.cost ?? { fp: 1, fn: 1 });
  const clf = useTrained(dataset, explorer.classification), list = useScored(dataset, clf, part);
  const restore = () => { setAt(explorer.threshold); setPart('test'); setCost(explorer.cost ?? { fp: 1, fn: 1 }); };
  if (!clf) return null;
  const seen: Seen = { list, part, threshold: at, no: clf.classes[0], yes: clf.classes[1], c: confusionAt(list, at), controls: <>
    <Range label="決策門檻" shown={percent(at)} min={1} max={THRESHOLDS.length} value={THRESHOLDS.indexOf(at) + 1} set={i => setAt(THRESHOLDS[i - 1])}/>
    <Choose label="看哪一份資料" value={part} options={PARTS.filter(p => clf.split[p].length).map(p => ({ id: p, label: PART_LABEL[p] }))} set={v => setPart(v as Part)}/></> };
  return <ExplorerFrame kind="metric" {...explorer} dataset={dataset} labels={VIEW_LABEL} view={view} setView={setView} restore={restore}>
    {view === 'matrix' ? <MatrixView {...seen}/> : view === 'roc' ? <RocView {...seen}/> : view === 'pr' ? <PrView {...seen}/> : <CostView {...seen} cost={cost} setCost={setCost}/>}
  </ExplorerFrame>;
}
const trained = (d: MlDataset, spec: ClassificationSpec) => classificationProblems(d, spec).length ? undefined : fitClassifier(d, spec);
const useTrained = (d: MlDataset, spec: ClassificationSpec) => useMemo(() => trained(d, spec), [d, spec]);
const useScored = (d: MlDataset, clf: Classifier | undefined, part: Part) => useMemo(() => clf ? positives(d, clf, part) : [], [d, clf, part]);

// ---- the counts and the rates -----------------------------------------------------------------------------------------
const RATE: Record<Rate, { label: string; how: (c: Confusion) => string }> = {
  accuracy: { label: '準確率', how: c => `(${c.tp} ＋ ${c.tn}) ÷ ${c.tp + c.fp + c.fn + c.tn}` },
  precision: { label: '精確率', how: c => `${c.tp} ÷ (${c.tp} ＋ ${c.fp})` },
  recall: { label: '召回率', how: c => `${c.tp} ÷ (${c.tp} ＋ ${c.fn})` },
  specificity: { label: '特異度', how: c => `${c.tn} ÷ (${c.tn} ＋ ${c.fp})` },
  fpr: { label: '偽陽性率', how: c => `${c.fp} ÷ (${c.tn} ＋ ${c.fp})` },
  f1: { label: 'F1', how: c => `2 × ${c.tp} ÷ (2 × ${c.tp} ＋ ${c.fp} ＋ ${c.fn})` },
};
function MatrixView({ part, threshold, no, yes, c, controls }: Seen) {
  return <>
    <div className={styles.controls}>{controls}</div>
    <div aria-live="polite"><div className={styles.tableWrap} tabIndex={0} role="region" aria-label="混淆矩陣"><table className={styles.table}>
      <caption>{PART_LABEL[part]}，門檻 {percent(threshold)}：機率到門檻就判成「{yes}」</caption>
      <thead><tr><th scope="col">真正的類別</th><th scope="col">判成「{yes}」</th><th scope="col">判成「{no}」</th></tr></thead>
      <tbody><tr><th scope="row">{yes}</th><td data-number>{c.tp}（TP）</td><td data-number>{c.fn}（FN，漏報）</td></tr><tr><th scope="row">{no}</th><td data-number>{c.fp}（FP，誤報）</td><td data-number>{c.tn}（TN）</td></tr></tbody>
    </table></div></div>
    <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="指標"><table className={styles.table}>
      <caption>從四個數字算出來的指標</caption>
      <thead><tr><th scope="col">指標</th><th scope="col">算式</th><th scope="col">值</th></tr></thead>
      <tbody>{RATES.map(r => <tr key={r}><th scope="row">{RATE[r].label}</th><td>{RATE[r].how(c)}</td><td data-number>{shown(rateOf(c, r))}</td></tr>)}</tbody>
    </table></div>
  </>;
}

// ---- the curves ---------------------------------------------------------------------------------------------------------
function Points({ points, yes, columns }: { points: CurvePoint[]; yes: string; columns: Rate[] }) {
  return <details className={base.details}><summary>曲線上的每一點</summary><div className={styles.tableWrap} tabIndex={0} role="region" aria-label="曲線上的每一點"><table className={styles.table}>
    <thead><tr><th scope="col">機率到多少就判成「{yes}」</th>{columns.map(r => <th key={r} scope="col">{RATE[r].label}</th>)}</tr></thead>
    <tbody>{points.map((p, i) => <tr key={i}><th scope="row">{p.threshold === undefined ? '全部都不判' : shownNumber(p.threshold, 3)}</th>{columns.map(r => <td key={r} data-number>{shown(rateOf(p, r))}</td>)}</tr>)}</tbody>
  </table></div></details>;
}
function RocView({ list, threshold, yes, c, controls }: Seen) {
  const points = curveOf(list), auc = aucOf(list), x = rateOf(c, 'fpr') ?? 0, y = rateOf(c, 'recall') ?? 0;
  return <>
    <div className={styles.controls}>{controls}</div>
    <p role="status" aria-live="polite">門檻 {percent(threshold)}：偽陽性率 {shown(rateOf(c, 'fpr'))}，召回率 {shown(rateOf(c, 'recall'))}。AUC ＝ {shown(auc)}。</p>
    <Plot x={UNIT} y={UNIT} xName="偽陽性率（誤報的比例）" yName="召回率" label={`ROC 曲線，AUC ${shown(auc)}；每一點見下方表格`}>{(px, py) => <>
      <line x1={px(0)} y1={py(0)} x2={px(1)} y2={py(1)} className={styles.marker}/>
      <polyline points={polyline(points.map(p => ({ x: rateOf(p, 'fpr') ?? 0, y: rateOf(p, 'recall') ?? 0 })), px, py)} className={styles.series} data-series={0}/>
      <g className={styles.point} data-series={1}>{MARKERS[1](px(x), py(y))}</g></>}</Plot>
    <Legend label="ROC 曲線的圖例" items={[{ name: '這個模型', kind: 0, line: true }, { name: '目前的門檻', kind: 1 }]}/>
    <p className={base.muted}>越靠左上角越好；虛線是亂猜，AUC ＝ 0.5。AUC 是「隨便挑一筆『{yes}』和一筆不是的，模型給前者較高機率」的比例。</p>
    <Points points={points} yes={yes} columns={['fpr', 'recall']}/>
  </>;
}
function PrView({ list, threshold, yes, c, controls }: Seen) {
  const points = curveOf(list), ap = averagePrecision(list), share = list.filter(p => p.y === 1).length / list.length, precision = rateOf(c, 'precision');
  // Drawn in steps, as average precision counts it: the precision of a threshold holds for the recall it adds.
  const steps = points.slice(1).flatMap((p, i) => [{ x: rateOf(points[i], 'recall') ?? 0, y: rateOf(p, 'precision') ?? 0 }, { x: rateOf(p, 'recall') ?? 0, y: rateOf(p, 'precision') ?? 0 }]);
  return <>
    <div className={styles.controls}>{controls}</div>
    <p role="status" aria-live="polite">門檻 {percent(threshold)}：召回率 {shown(rateOf(c, 'recall'))}，精確率 {shown(precision)}。平均精確率（AP）＝ {shown(ap)}。</p>
    <Plot x={UNIT} y={UNIT} xName="召回率" yName="精確率" label={`PR 曲線，平均精確率 ${shown(ap)}；每一點見下方表格`}>{(px, py) => <>
      <line x1={px(0)} x2={px(1)} y1={py(share)} y2={py(share)} className={styles.marker}/>
      <polyline points={polyline(steps, px, py)} className={styles.series} data-series={0}/>
      {precision !== undefined && <g className={styles.point} data-series={1}>{MARKERS[1](px(rateOf(c, 'recall') ?? 0), py(precision))}</g>}</>}</Plot>
    <Legend label="PR 曲線的圖例" items={[{ name: '這個模型', kind: 0, line: true }, { name: '目前的門檻', kind: 1 }]}/>
    <p className={base.muted}>越靠右上角越好。虛線是「{yes}」在這份資料裡的比例 {shown(share)}：亂猜的精確率大約就是這麼多，所以「{yes}」越少，線越低。</p>
    <Points points={points} yes={yes} columns={['recall', 'precision']}/>
  </>;
}

// ---- what the mistakes cost ---------------------------------------------------------------------------------------------
function CostView({ list, threshold, c, controls, cost, setCost }: Seen & { cost: MistakeCost; setCost: (c: MistakeCost) => void }) {
  const costs = THRESHOLDS.map(t => costOf(confusionAt(list, t), cost)), best = cheapest(list, THRESHOLDS, cost), options = COSTS.map(v => ({ id: String(v), label: String(v) }));
  return <>
    <div className={styles.controls}>{controls}<Choose label="一次誤報的代價" value={String(cost.fp)} options={options} set={v => setCost({ ...cost, fp: Number(v) })}/><Choose label="一次漏報的代價" value={String(cost.fn)} options={options} set={v => setCost({ ...cost, fn: Number(v) })}/></div>
    <p role="status" aria-live="polite">門檻 {percent(threshold)}：{c.fp} 次誤報 × {cost.fp} ＋ {c.fn} 次漏報 × {cost.fn} ＝ <strong>{costOf(c, cost)}</strong>。最低的成本是 {best.cost}，門檻 {best.thresholds.map(percent).join('、')}。</p>
    <Plot x={UNIT} y={axisFor(0, high(costs))} xName="決策門檻" yName="總成本" label="每一個門檻的總成本；數字見下方表格">{(px, py) => <>
      <line x1={px(threshold)} x2={px(threshold)} y1={0} y2={240} className={styles.marker}/>
      <polyline points={polyline(THRESHOLDS.map((t, i) => ({ x: t, y: costs[i] })), px, py)} className={styles.series} data-series={0}/>
      {THRESHOLDS.map((t, i) => <g key={t} className={styles.point} data-series={costs[i] === best.cost ? 1 : 0}>{MARKERS[costs[i] === best.cost ? 1 : 0](px(t), py(costs[i]))}</g>)}</>}</Plot>
    <Legend label="成本的圖例" items={[{ name: '總成本', kind: 0, line: true }, { name: '成本最低', kind: 1 }]}/>
    <details className={base.details}><summary>每一個門檻的成本</summary><div className={styles.tableWrap} tabIndex={0} role="region" aria-label="每一個門檻的成本"><table className={styles.table}>
      <thead><tr>{['門檻', '誤報', '漏報', '總成本'].map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>
      <tbody>{THRESHOLDS.map((t, i) => { const a = confusionAt(list, t); return <tr key={t}><th scope="row">{percent(t)}</th><td data-number>{a.fp}</td><td data-number>{a.fn}</td><td data-number>{costs[i]}</td></tr>; })}</tbody>
    </table></div></details>
  </>;
}

// ---- a regression's errors ------------------------------------------------------------------------------------------------
const ERROR_LABEL: Record<ErrorView, string> = { errors: '誤差與指標', table: '資料表' };
export function ErrorExplorerView({ explorer, dataset }: { explorer: ErrorExplorer; dataset: MlDataset }) {
  const [view, setView] = useState<ErrorView>(explorer.views[0]);
  return <ExplorerFrame kind="errors" {...explorer} dataset={dataset} labels={ERROR_LABEL} view={view} setView={setView} restore={() => {}}><ErrorsView explorer={explorer} dataset={dataset}/></ExplorerFrame>;
}
function ErrorsView({ explorer, dataset: d }: { explorer: ErrorExplorer; dataset: MlDataset }) {
  const [step, setStep] = useState(0), extra = step * explorer.extra.step, target = columnOf(d, explorer.regression.target), unit = unitOf(target);
  const first = useMemo(() => residualsOf(d, fitRegression(d, explorer.regression), 'test'), [d, explorer.regression]);
  const worst = worstOf(first)!, now = withOutlier(first, extra), was = scoreOfResiduals(first), is = scoreOfResiduals(now), ends = [...first, ...withOutlier(first, explorer.extra.max)].flatMap(r => [r.truth, r.said]), axis = axisFor(low(ends), high(ends));
  return <>
    <div className={styles.controls}><Range label={`把第 ${worst.row + 1} 列的誤差再加大`} shown={`${shownNumber(extra)}${unit}`} min={0} max={Math.round(explorer.extra.max / explorer.extra.step)} value={step} set={setStep}/></div>
    <Plot x={axis} y={axis} xName={`模型預測的${named(target)}`} yName={`真正的${target.label}`} label={`測試集每一列的預測與真正的${target.label}；數字見下方表格`}>{(px, py) => <>
      <line x1={px(axis.lo)} y1={py(axis.lo)} x2={px(axis.hi)} y2={py(axis.hi)} className={styles.marker}/>
      {now.map(r => <line key={r.row} x1={px(r.said)} x2={px(r.said)} y1={py(r.truth)} y2={py(r.said)} className={styles.residual}/>)}
      {now.map(r => { const k = r.row === worst.row ? 1 : 0; return <g key={r.row} className={styles.point} data-series={k}>{MARKERS[k](px(r.said), py(r.truth))}</g>; })}</>}</Plot>
    <Legend label="誤差圖的圖例" items={[{ name: '測試集的列', kind: 0 }, { name: `誤差最大的第 ${worst.row + 1} 列`, kind: 1 }]}/>
    <div aria-live="polite"><div className={styles.tableWrap} tabIndex={0} role="region" aria-label="三個指標"><table className={styles.table}>
      <caption>測試集 {first.length} 列；在虛線上的點是預測得剛好</caption>
      <thead><tr><th scope="col">指標</th><th scope="col">原本</th><th scope="col">加大之後</th></tr></thead>
      <tbody>{([['mae', `MAE${unit}`], ['rmse', `RMSE${unit}`], ['r2', 'R²']] as const).map(([m, label]) => <tr key={m}><th scope="row">{label}</th><td data-number>{was[m].toFixed(3)}</td><td data-number>{is[m].toFixed(3)}</td></tr>)}</tbody>
    </table></div></div>
    <details className={base.details}><summary>每一列的誤差</summary><div className={styles.tableWrap} tabIndex={0} role="region" aria-label="每一列的誤差"><table className={styles.table}>
      <thead><tr>{['列', `真正的${target.label}`, '預測', '誤差（真正 − 預測）'].map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>
      <tbody>{now.map(r => <tr key={r.row}><th scope="row">{r.row + 1}</th><td data-number>{shownNumber(r.truth, 2)}</td><td data-number>{r.said.toFixed(2)}</td><td data-number>{(r.truth - r.said).toFixed(2)}</td></tr>)}</tbody>
    </table></div></details>
  </>;
}
