'use client';

import { useState } from 'react';
import { axisFor, shownNumber } from '@/lib/ml/chart';
import { columnIndex, columnOf, rowsOf, type MlColumn, type MlDataset } from '@/lib/ml/data';
import { componentName, componentsFor, DIRECTIONS, kept, pca, pcaDoubt, pcaProblems, rebuildError, rebuiltUnits, STEP_DEGREES, varianceAlong, type Pca, type PcaSpec } from '@/lib/ml/pca';
import { SHARES, type PcaExplorer, type PcaView } from '@/lib/ml/lesson';
import { Choose, ExplorerFrame, high, Legend, low, MARKERS, named, Plot, polyline, Range } from './ml-parts';
import base from './curriculum.module.css';
import styles from './ml-explorer.module.css';

/*
 * ENG-ML7c (ME5, docs/curriculum/ML7C_PCA_EXPLORER.md): principal components. A line turned by hand shows what PC1 is (the
 * direction with the most variance); the shares say how many components to keep; the projection, the loadings and the
 * rebuilt rows show what is kept and what is lost. Computed here by src/lib/ml/pca.ts.
 */
const VIEW_LABEL: Record<PcaView, string> = { direction: '轉方向', scree: '解釋變異', projection: '2D 投影', loadings: '負荷量', rebuild: '重建', table: '資料表' };
type Scale = PcaSpec['scale'];
const SCALES: { id: Scale; label: string }[] = [{ id: 'standard', label: '先標準化' }, { id: 'none', label: '不縮放（只置中）' }];
/** A loading, always three places, never −0.000. */
const loading = (v: number) => (Math.abs(v) < 0.0005 ? 0 : v).toFixed(3);
const percent = (v: number) => `${(v * 100).toFixed(1)}%`;
const run = (d: MlDataset, spec: PcaSpec): Pca | undefined => pcaProblems(d, spec).length ? undefined : pca(d, spec);
const Unfit = () => <p className={styles.note} role="status">這組設定算不出主成分。請換一組。</p>;
/** What the components shown leave to rounding. */
function Doubt({ r, shown }: { r: Pca; shown: number[] }) {
  return shown.some(c => pcaDoubt(r, c)) ? <p className={styles.warn}>這裡有主成分的方向或正負號不是由資料決定的（變異一樣大，或兩個負荷量一樣大、正負相反），換一台電腦可能會反過來。</p> : null;
}

export function PcaExplorerView({ explorer, dataset }: { explorer: PcaExplorer; dataset: MlDataset }) {
  const [view, setView] = useState<PcaView>(explorer.views[0]), [scale, setScale] = useState<Scale>(explorer.pca.scale), spec = { ...explorer.pca, scale };
  const r = run(dataset, spec), chooseScale = <Choose label="縮放" value={scale} options={SCALES} set={v => setScale(v as Scale)}/>;
  return <ExplorerFrame kind="pca" {...explorer} dataset={view === 'table' ? withScores(dataset, r) : dataset} fresh={['__pc1', '__pc2']}
    labels={VIEW_LABEL} view={view} setView={setView} restore={() => setScale(explorer.pca.scale)}>
    {view === 'direction' ? <DirectionView explorer={explorer} dataset={dataset}/>
      : !r ? <><div className={styles.controls}>{chooseScale}</div><Unfit/></>
      : view === 'scree' ? <ScreeView r={r} chooseScale={chooseScale}/>
      : view === 'projection' ? <ProjectionView r={r} explorer={explorer} dataset={dataset} chooseScale={chooseScale}/>
      : view === 'loadings' ? <LoadingsView r={r} explorer={explorer} dataset={dataset} chooseScale={chooseScale}/>
      : <RebuildView r={r} explorer={explorer} dataset={dataset} chooseScale={chooseScale}/>}
  </ExplorerFrame>;
}
type Part = { r: Pca; explorer: PcaExplorer; dataset: MlDataset; chooseScale: React.ReactNode };

function withScores(d: MlDataset, r: Pca | undefined): MlDataset {
  if (!r) return d;
  const columns: MlColumn[] = [...d.columns, ...[0, 1].map(c => ({ id: `__pc${c + 1}`, label: `${componentName(c)} 分數`, type: 'number' as const, decimals: 3 }))];
  return { ...d, recipe: undefined, columns, rows: rowsOf(d).map((row, i) => [...row, r.scores[i][0], r.scores[i][1]]) };
}

// ---- a line turned by hand ------------------------------------------------------------------------------------------
const SIDE = 300, EDGE = 14;
function DirectionView({ explorer, dataset: d }: { explorer: PcaExplorer; dataset: MlDataset }) {
  const [degrees, setDegrees] = useState(0), [best, setBest] = useState(false), pair = explorer.pair ?? [explorer.pca.features[0], explorer.pca.features[1]];
  const r = run(d, { features: [...pair], scale: explorer.pca.scale });
  if (!r) return <Unfit/>;
  const [cx, cy] = pair.map(f => columnOf(d, f)), points = r.space.points.map(x => [x[0] - r.center[0], x[1] - r.center[1]]), u = DIRECTIONS[degrees / STEP_DEGREES];
  // One scale for both axes, or a right angle would not look like one.
  const reach = points.reduce((m, p) => Math.max(m, Math.sqrt(p[0] * p[0] + p[1] * p[1])), 0) * 1.05, at = (v: number) => Math.round((SIDE / 2 + v / reach * (SIDE / 2 - EDGE)) * 100) / 100;
  const line = (v: readonly number[], className: string) => <line x1={at(-v[0] * reach)} y1={at(v[1] * reach)} x2={at(v[0] * reach)} y2={at(-v[1] * reach)} className={className}/>;
  const along = varianceAlong(r, degrees), unit = explorer.pca.scale === 'standard' ? '標準差' : cx.type === 'number' && cy.type === 'number' && cx.unit === cy.unit ? cx.unit : undefined;
  return <>
    <div className={styles.controls}><Range label="線的角度" shown={`${degrees}°`} min={0} max={180 - STEP_DEGREES} step={STEP_DEGREES} value={degrees} set={setDegrees}/></div>
    <p role="status" aria-live="polite">{degrees}°：投影到這條線上，變異數 {shownNumber(along, 2)}，占兩欄總變異的 {percent(along / r.total)}。</p>
    <svg className={styles.chart} viewBox={`0 0 ${SIDE} ${SIDE}`} role="img" aria-label={`${cx.label}（橫）與${cy.label}（縱）離平均多少的散佈圖，一條 ${degrees}° 的線與每一點在線上的投影`}>
      <line x1={EDGE} x2={SIDE - EDGE} y1={SIDE / 2} y2={SIDE / 2} className={styles.grid}/><line y1={EDGE} y2={SIDE - EDGE} x1={SIDE / 2} x2={SIDE / 2} className={styles.grid}/>
      {best && line(r.axes[0], styles.marker)}
      {line(u, styles.mergeNow)}
      {points.map((p, i) => { const s = p[0] * u[0] + p[1] * u[1]; return <g key={i}>
        <line x1={at(p[0])} y1={at(-p[1])} x2={at(s * u[0])} y2={at(-s * u[1])} className={styles.residual}/>
        <circle cx={at(p[0])} cy={at(-p[1])} r={3.5} className={styles.point}/><circle cx={at(s * u[0])} cy={at(-s * u[1])} r={3} className={styles.point} data-series={0}/></g>; })}
      <text x={SIDE - 4} y={SIDE / 2 - 5} textAnchor="end" className={styles.name}>{cx.label}</text><text x={SIDE / 2 + 5} y={12} className={styles.name}>{cy.label}</text>
    </svg>
    <p className={base.muted}>兩軸都是離平均多少{unit ? `（${unit}）` : ''}，中心是平均。灰點是資料，藍點是它在線上的投影，紅線是丟掉的部分。藍點散得越開，這條線留下的變異越多。</p>
    <div className={styles.views}><button type="button" aria-pressed={best} onClick={() => setBest(b => !b)}>畫出 PC1</button></div>
    {best && <p>虛線是 PC1：變異數 {shownNumber(r.variances[0], 2)}（{percent(r.ratios[0])}），沒有別的方向比它大。和它垂直的 PC2 有 {shownNumber(r.variances[1], 2)}（{percent(r.ratios[1])}）。</p>}
  </>;
}

// ---- how many to keep -----------------------------------------------------------------------------------------------
function ScreeView({ r, chooseScale }: Pick<Part, 'r' | 'chooseScale'>) {
  const [share, setShare] = useState(0.9), p = r.ratios.length, needs = componentsFor(r, share), x = { lo: 0.5, hi: p + 0.5, ticks: r.ratios.map((_, c) => ({ value: c + 1, label: String(c + 1) })) };
  const y = { lo: 0, hi: 1, ticks: [0, 0.25, 0.5, 0.75, 1].map(value => ({ value, label: `${value * 100}%` })) };
  return <>
    <div className={styles.controls}>{chooseScale}<Choose label="至少保留多少變異" value={String(share)} options={SHARES.map(s => ({ id: String(s), label: `${Math.round(s * 100)}%` }))} set={v => setShare(Number(v))}/></div>
    <p role="status" aria-live="polite">要保留至少 {Math.round(share * 100)}% 的變異，最少要 {needs} 個主成分（保留 {percent(kept(r, needs))}）。</p>
    <Plot x={x} y={y} xName="第幾個主成分" yName="占總變異" label="每個主成分的解釋變異比例（直條）與累積比例（折線）">{(px, py) => <>
      {r.ratios.map((v, c) => <rect key={c} x={px(c + 0.7)} width={px(c + 1.3) - px(c + 0.7)} y={py(v)} height={py(0) - py(v)} className={styles.bar}/>)}
      <line x1={px(x.lo)} x2={px(x.hi)} y1={py(share)} y2={py(share)} className={styles.marker}/>
      <polyline points={polyline(r.ratios.map((_, c) => ({ x: c + 1, y: kept(r, c + 1) })), px, py)} className={styles.series} data-series={1}/>
      {r.ratios.map((_, c) => <g key={c} className={styles.point} data-series={1}>{MARKERS[1](px(c + 1), py(kept(r, c + 1)))}</g>)}</>}</Plot>
    <p className={base.muted}>藍色直條是每個主成分自己的比例，橘色折線是累積比例，灰色虛線是要保留的比例。</p>
    <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="解釋變異比例"><table className={styles.table}>
      <caption>每個主成分的變異數與比例</caption>
      <thead><tr><th scope="col">主成分</th><th scope="col">變異數</th><th scope="col">比例</th><th scope="col">累積比例</th></tr></thead>
      <tbody>{r.ratios.map((v, c) => <tr key={c}><th scope="row">{componentName(c)}</th><td data-number>{shownNumber(r.variances[c], 2)}</td><td data-number>{percent(v)}</td><td data-number>{percent(kept(r, c + 1))}</td></tr>)}</tbody>
    </table></div>
  </>;
}

// ---- the rows on two components -------------------------------------------------------------------------------------
function ProjectionView({ r, explorer, dataset: d, chooseScale }: Part) {
  const p = r.ratios.length, [a, setA] = useState(0), [b, setB] = useState(1), color = explorer.color ? columnOf(d, explorer.color) : undefined;
  const values = color?.type === 'category' ? color.values : [], at = color ? columnIndex(d, color.id) : -1, rows = rowsOf(d), options = r.ratios.map((v, c) => ({ id: String(c), label: `${componentName(c)}（${percent(v)}）` }));
  const xs = r.scores.map(s => s[a]), ys = r.scores.map(s => s[b]), kindOf = (i: number) => values.indexOf(rows[i][at] as string);
  return <>
    <div className={styles.controls}>{chooseScale}{p > 2 && <><Choose label="橫軸" value={String(a)} options={options} set={v => setA(Number(v))}/><Choose label="縱軸" value={String(b)} options={options} set={v => setB(Number(v))}/></>}</div>
    <p role="status" aria-live="polite">{a === b ? `兩軸都是 ${componentName(a)}，點排成一條線：請選兩個不同的主成分。` : `這張圖留下 ${percent(r.ratios[a] + r.ratios[b])} 的變異，其他 ${percent(Math.max(0, 1 - r.ratios[a] - r.ratios[b]))} 看不到。`}</p>
    <Plot x={axisFor(low(xs), high(xs))} y={axisFor(low(ys), high(ys))} xName={componentName(a)} yName={componentName(b)} label={`每一列在 ${componentName(a)} 與 ${componentName(b)} 上的位置${color ? `，依${color.label}著色` : ''}`}>{(px, py) => <>
      {xs.map((x, i) => { const k = kindOf(i); return <g key={i} className={styles.point} data-series={k < 0 ? undefined : k}>{MARKERS[Math.max(0, k)](px(x), py(ys[i]))}</g>; })}</>}</Plot>
    {values.length > 0 && <Legend label={`${color!.label}的圖例`} items={values.map((name, kind) => ({ name, kind }))}/>}
    <p className={base.muted}>PCA 沒有看{color ? `${color.label}，顏色是事後塗上的` : '任何標籤'}。每一列的座標在「資料表」。</p>
    <Doubt r={r} shown={[a, b]}/>
  </>;
}

// ---- what a component is made of --------------------------------------------------------------------------------------
function LoadingsView({ r, explorer, dataset: d, chooseScale }: Part) {
  const [c, setC] = useState(0), names = explorer.pca.features.map(f => columnOf(d, f).label), p = names.length;
  const W = 320, ROW = 24, LEFT = 96, MID = LEFT + (W - LEFT - 10) / 2, half = (W - LEFT - 10) / 2, H = p * ROW + 24, at = (v: number) => Math.round((MID + v * half) * 100) / 100;
  return <>
    <div className={styles.controls}>{chooseScale}<Choose label="主成分" value={String(c)} options={r.ratios.map((v, i) => ({ id: String(i), label: `${componentName(i)}（${percent(v)}）` }))} set={v => setC(Number(v))}/></div>
    <p>{componentName(c)} 的分數 ＝ 每一欄（置中{r.space.scale.every(s => s === 1) ? '' : '、標準化'}後）乘上它的負荷量，再加起來。</p>
    <svg className={styles.chart} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${componentName(c)} 的負荷量，每欄一條，往右是正、往左是負`}>
      {[-1, 0, 1].map(v => <g key={v}><line x1={at(v)} x2={at(v)} y1={4} y2={p * ROW + 4} className={styles.grid}/><text x={at(v)} y={H - 4} textAnchor={v < 0 ? 'start' : v > 0 ? 'end' : 'middle'} className={styles.tick}>{v}</text></g>)}
      {r.axes[c].map((v, j) => <g key={j}><text x={LEFT - 6} y={j * ROW + 20} textAnchor="end" className={styles.name}>{names[j]}</text>
        <rect x={Math.min(at(0), at(v))} width={Math.abs(at(v) - at(0))} y={j * ROW + 8} height={ROW - 8} className={styles.bar}/></g>)}
    </svg>
    <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="全部的負荷量"><table className={styles.table}>
      <caption>負荷量：每個主成分一列，平方加起來是 1</caption>
      <thead><tr><th scope="col">主成分</th>{names.map(n => <th key={n} scope="col">{n}</th>)}</tr></thead>
      <tbody>{r.axes.map((axis, i) => <tr key={i}><th scope="row">{componentName(i)}</th>{axis.map((v, j) => <td key={j} data-number>{loading(v)}</td>)}</tr>)}</tbody>
    </table></div>
    <Doubt r={r} shown={r.ratios.map((_, i) => i)}/>
  </>;
}

// ---- rows rebuilt from k components -----------------------------------------------------------------------------------
function RebuildView({ r, explorer, dataset: d, chooseScale }: Part) {
  const p = r.ratios.length, [k, setK] = useState(Math.min(2, p)), [row, setRow] = useState(0), back = rebuiltUnits(r, k)[row], cells = rowsOf(d)[row];
  return <>
    <div className={styles.controls}>{chooseScale}<Choose label="用前幾個主成分" value={String(k)} options={r.ratios.map((_, c) => ({ id: String(c + 1), label: String(c + 1) }))} set={v => setK(Number(v))}/>
      <Choose label="看哪一列" value={String(row)} options={r.scores.map((_, i) => ({ id: String(i), label: `第 ${i + 1} 列` }))} set={v => setRow(Number(v))}/></div>
    <p role="status" aria-live="polite">前 {k} 個主成分保留 {percent(kept(r, k))} 的變異；每一列只存 {k} 個分數（原本 {p} 欄）。重建誤差（平均的距離平方）{shownNumber(rebuildError(r, k), 2)}。</p>
    <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="重建的一列"><table className={styles.table}>
      <caption>第 {row + 1} 列：原值與重建的值</caption>
      <thead><tr><th scope="col">欄</th><th scope="col">原值</th><th scope="col">重建</th><th scope="col">差</th></tr></thead>
      <tbody>{explorer.pca.features.map((f, j) => { const c = columnOf(d, f), was = cells[columnIndex(d, f)] as number, places = c.type === 'number' ? c.decimals ?? 0 : 0;
        return <tr key={f}><th scope="row">{named(c)}</th><td data-number>{shownNumber(was, places)}</td><td data-number>{shownNumber(back[j], places)}</td><td data-number>{shownNumber(back[j] - was, places)}</td></tr>; })}</tbody>
    </table></div>
    <p className={base.muted}>用全部 {p} 個主成分時，重建和原值一樣，只剩計算的捨入。</p>
  </>;
}
