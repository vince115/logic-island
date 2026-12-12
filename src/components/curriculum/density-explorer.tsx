'use client';

import { useState } from 'react';
import { axisFor, shownNumber, type Axis } from '@/lib/ml/chart';
import { clusterName, spaceOf } from '@/lib/ml/cluster';
import { columnOf, rowsOf, type MlColumn, type MlDataset } from '@/lib/ml/data';
import { dbscan, densityDoubt, densityProblems, kDistances, median, type Density, type DensitySpec } from '@/lib/ml/density';
import { DENSITY_MIN_SAMPLES, type DensityExplorer, type DensityView } from '@/lib/ml/lesson';
import { numbers } from '@/lib/ml/stats';
import { Choose, ExplorerFrame, high, Legend, low, MARKERS, named, Plot, polyline, Range } from './ml-parts';
import base from './curriculum.module.css';
import styles from './ml-explorer.module.css';

/*
 * ENG-ML7b (ME5, docs/curriculum/ML7B_HIERARCHY_DENSITY_EXPLORER.md): DBSCAN. Core points are filled, border points
 * hollow and noise a grey ×; clusters 1–3 have their own colour and shape, and with more than three every cluster is
 * neutral with its number written in its middle (a scatter plot tells only three colours apart). The k-distance view
 * shows which eps leaves which points without a dense neighbourhood. Computed here by src/lib/ml/density.ts.
 */
const VIEW_LABEL: Record<DensityView, string> = { dbscan: 'DBSCAN', kdistance: 'k-距離圖', table: '資料表' };
const COLOURED = 3;
const KIND_LABEL = { core: '核心點', border: '邊界點', noise: '雜訊' } as const;
const run = (d: MlDataset, spec: DensitySpec): Density | undefined => densityProblems(d, spec).length ? undefined : dbscan(spaceOf(d, spec), spec.eps, spec.minSamples);
const plotOf = (x: DensityExplorer) => x.plot ?? [x.density.features[0], x.density.features[1]];
const Unfit = () => <p className={styles.note} role="status">這組設定跑不出 DBSCAN。請換一組。</p>;
/** How eps is shown: as many decimals as the slider's step has. */
const decimalsOf = (step: number) => { const t = String(step), dot = t.indexOf('.'); return dot < 0 ? 0 : t.length - dot - 1; };

export function DensityExplorerView({ explorer, dataset }: { explorer: DensityExplorer; dataset: MlDataset }) {
  const [view, setView] = useState<DensityView>(explorer.views[0]), settings = useSettings(explorer);
  return <ExplorerFrame kind="density" {...explorer} dataset={view === 'table' ? withClusters(dataset, explorer.density, settings) : dataset} fresh={['cluster', 'kind']}
    labels={VIEW_LABEL} view={view} setView={setView} restore={settings.restore}>
    {view === 'dbscan' ? <DbscanView explorer={explorer} dataset={dataset} settings={settings}/> : <KDistanceView explorer={explorer} dataset={dataset} settings={settings}/>}
  </ExplorerFrame>;
}

function withClusters(d: MlDataset, spec: DensitySpec, { eps, minSamples, shownEps }: Settings): MlDataset {
  const r = run(d, { ...spec, eps, minSamples });
  if (!r) return d;
  const names = [...Array.from({ length: r.clusters }, (_, i) => clusterName(i)), '雜訊'];
  const columns: MlColumn[] = [...d.columns, { id: 'cluster', label: `群（eps ${shownEps}、min_samples ${minSamples}）`, type: 'category', values: names },
    { id: 'kind', label: '種類', type: 'category', values: Object.values(KIND_LABEL) }];
  return { ...d, recipe: undefined, columns, rows: rowsOf(d).map((row, i) => [...row, r.labels[i] < 0 ? '雜訊' : names[r.labels[i]], KIND_LABEL[r.kinds[i]]]) };
}

/** eps on its slider and minSamples, shared by the views: the eps picked on the k-distances is the one DBSCAN then uses. */
type Settings = { eps: number; minSamples: number; shownEps: string; restore: () => void; controls: React.ReactNode };
function useSettings(explorer: DensityExplorer): Settings {
  const spec = explorer.density, [eps, setEps] = useState(spec.eps), [minSamples, setMinSamples] = useState(spec.minSamples), places = decimalsOf(explorer.eps.step);
  const shownEps = shownNumber(eps, places);
  return { eps, minSamples, shownEps, restore: () => { setEps(spec.eps); setMinSamples(spec.minSamples); }, controls: <div className={styles.controls}>
    <Range label="eps（鄰居的半徑）" shown={shownEps} min={explorer.eps.min} max={explorer.eps.max} step={explorer.eps.step} value={eps} set={setEps}/>
    <Choose label="min_samples（含自己）" value={String(minSamples)} options={DENSITY_MIN_SAMPLES.map(n => ({ id: String(n), label: String(n) }))} set={v => setMinSamples(Number(v))}/>
  </div> };
}
const Scaled = ({ spec }: { spec: DensitySpec }) => spec.scale === 'standard' ? <p className={base.muted}>每一欄先標準化（平均 0、標準差 1），eps 是標準化後的距離。</p> : null;
const Doubt = ({ text }: { text?: string }) => text ? <p className={styles.warn}>有兩點的距離和 eps 幾乎一樣：它們算不算鄰居取決於電腦的捨入。把 eps 移一格再看。</p> : null;
const cross = (x: number, y: number) => `M${x - 4} ${y - 4}L${x + 4} ${y + 4}M${x + 4} ${y - 4}L${x - 4} ${y + 4}`;

// ---- DBSCAN -------------------------------------------------------------------------------------------------------
function DbscanView({ explorer, dataset: d, settings }: { explorer: DensityExplorer; dataset: MlDataset; settings: Settings }) {
  const spec = explorer.density, [around, setAround] = useState(-1);
  const now = { ...spec, eps: settings.eps, minSamples: settings.minSamples }, r = run(d, now);
  if (!r) return <>{settings.controls}<Unfit/></>;
  const [fx, fy] = plotOf(explorer), [cx, cy] = [columnOf(d, fx), columnOf(d, fy)], [ix, iy] = [fx, fy].map(f => d.columns.findIndex(k => k.id === f));
  const [ax, ay] = [fx, fy].map(f => { const v = numbers(d, f); return axisFor(low(v), high(v)); }), [jx, jy] = [fx, fy].map(f => spec.features.indexOf(f));
  const at = rowsOf(d).map(row => [row[ix] as number, row[iy] as number]), coloured = r.clusters <= COLOURED;
  const count = (kind: keyof typeof KIND_LABEL, c?: number) => r.kinds.filter((k, i) => k === kind && (c === undefined || r.labels[i] === c)).length;
  const middles = Array.from({ length: r.clusters }, (_, c) => { const rows = at.filter((_, i) => r.labels[i] === c); return [rows.reduce((s, p) => s + p[0], 0) / rows.length, rows.reduce((s, p) => s + p[1], 0) / rows.length]; });
  const rx = (px: (v: number) => number, x: number) => Math.abs(px(x + settings.eps * r.space.scale[jx]) - px(x)), ry = (py: (v: number) => number, y: number) => Math.abs(py(y + settings.eps * r.space.scale[jy]) - py(y));
  const chosen = around >= 0 ? { row: around, kind: r.kinds[around], neighbours: r.neighbours[around].length } : undefined;
  return <>
    {settings.controls}
    <p role="status" aria-live="polite">eps ＝ {settings.shownEps}、min_samples ＝ {settings.minSamples}：{r.clusters} 群；核心點 {count('core')}、邊界點 {count('border')}、雜訊 {count('noise')}。</p>
    <Plot x={ax} y={ay} xName={named(cx)} yName={named(cy)} label={`${named(cx)}對${named(cy)}的散佈圖：實心是核心點，空心是邊界點，灰色 × 是雜訊`}>{(px, py) => <>
      {chosen && <ellipse cx={px(at[chosen.row][0])} cy={py(at[chosen.row][1])} rx={rx(px, at[chosen.row][0])} ry={ry(py, at[chosen.row][1])} className={styles.reach}/>}
      {at.map(([x, y], i) => r.kinds[i] === 'noise' ? <path key={i} d={cross(px(x), py(y))} className={styles.noise}/>
        : <g key={i} className={styles.point} data-series={coloured ? r.labels[i] : undefined} data-hollow={r.kinds[i] === 'border' || undefined}>{MARKERS[coloured ? r.labels[i] : 0](px(x), py(y))}</g>)}
      {chosen && <circle cx={px(at[chosen.row][0])} cy={py(at[chosen.row][1])} r={8} className={styles.ring}/>}
      {!coloured && middles.map(([x, y], c) => <text key={c} x={px(x)} y={py(y) - 8} textAnchor="middle" className={styles.clusterLabel}>{c + 1}</text>)}</>}</Plot>
    {coloured && r.clusters > 0 && <Legend label="群的圖例" items={Array.from({ length: r.clusters }, (_, kind) => ({ name: clusterName(kind), kind }))}/>}
    <p className={base.muted}>實心是核心點（eps 內含自己至少 {settings.minSamples} 點），空心是邊界點（不是核心點，但在某個核心點的 eps 內），灰色 × 是雜訊。{coloured ? '' : `超過 ${COLOURED} 群時不分顏色，群號寫在每群中間，請對照下表。`}</p>
    <div className={styles.controls}><Choose label="畫出這一列的 eps 範圍" value={String(around)} options={[{ id: '-1', label: '不畫' }, ...at.map((_, i) => ({ id: String(i), label: `第 ${i + 1} 列` }))]} set={v => setAround(Number(v))}/></div>
    {chosen && <p>第 {chosen.row + 1} 列：eps 內有 {chosen.neighbours} 點（含自己），是{KIND_LABEL[chosen.kind]}{r.labels[chosen.row] >= 0 ? `，在${clusterName(r.labels[chosen.row])}` : ''}。{spec.features.length > 2 ? '距離用全部特徵計算，圖上的圈只是兩個特徵的切面。' : ''}</p>}
    <Scaled spec={spec}/>
    <Doubt text={densityDoubt(r.space, settings.eps)}/>
    <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="每一群的點數"><table className={styles.table}>
      <caption>每一群的點數（群依列的順序裡第一個核心點編號）</caption>
      <thead><tr><th scope="col">群</th><th scope="col">核心點</th><th scope="col">邊界點</th><th scope="col">合計</th></tr></thead>
      <tbody>{Array.from({ length: r.clusters }, (_, c) => <tr key={c}><th scope="row">{clusterName(c)}</th><td data-number>{count('core', c)}</td><td data-number>{count('border', c)}</td><td data-number>{count('core', c) + count('border', c)}</td></tr>)}
        <tr><th scope="row">雜訊</th><td data-number>—</td><td data-number>—</td><td data-number>{count('noise')}</td></tr></tbody>
    </table></div>
  </>;
}

// ---- k-distances --------------------------------------------------------------------------------------------------
function KDistanceView({ explorer, dataset: d, settings }: { explorer: DensityExplorer; dataset: MlDataset; settings: Settings }) {
  const spec = explorer.density;
  const now = { ...spec, eps: settings.eps, minSamples: settings.minSamples };
  if (densityProblems(d, now).length) return <>{settings.controls}<Unfit/></>;
  const ks = kDistances(spaceOf(d, now), settings.minSamples), sorted = [...ks].sort((a, b) => a - b), n = sorted.length;
  const above = sorted.filter(v => v > settings.eps).length;
  const x: Axis = axisFor(1, n), y = axisFor(0, Math.max(high(sorted), explorer.eps.max));
  return <>
    {settings.controls}
    <p>每一點到第 {settings.minSamples} 近的點（含自己）的距離叫 k-距離，由小排到大畫出來。k-距離不超過 eps 的點，eps 內就有 {settings.minSamples} 點，是核心點。曲線突然往上翹的地方，常是挑 eps 的好位置。</p>
    <Plot x={x} y={y} xName="點（依 k-距離由小到大）" yName="k-距離" label={`排序後的 k-距離（min_samples ${settings.minSamples}），虛線是 eps ${settings.shownEps}`}>{(px, py) => <>
      <polyline points={polyline(sorted.map((v, i) => ({ x: i + 1, y: v })), px, py)} className={styles.series} data-series={0}/>
      <line x1={px(x.lo)} x2={px(x.hi)} y1={py(settings.eps)} y2={py(settings.eps)} className={styles.marker}/></>}</Plot>
    <p role="status" aria-live="polite">虛線是 eps ＝ {settings.shownEps}：線上方有 {above} 點不是核心點，{n - above} 點是核心點。k-距離的中位數 {median(sorted).toFixed(3)}。</p>
    <Scaled spec={spec}/>
  </>;
}
