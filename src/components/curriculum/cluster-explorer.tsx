'use client';

import { useState } from 'react';
import { axisFor, shownLarge, shownNumber, type Axis } from '@/lib/ml/chart';
import { clusterName, clusterProblems, elbow, elbowSpec, ELBOW_KS, finalOf, kMeans, meanOf, PLUS_SEEDS, silhouettes, squared, toUnits, type ClusterSpec, type Clustering } from '@/lib/ml/cluster';
import { columnOf, decimalsOf, rowsOf, type MlColumn, type MlDataset } from '@/lib/ml/data';
import type { ClusterExplorer, ClusterView } from '@/lib/ml/lesson';
import { numbers } from '@/lib/ml/stats';
import { Choose, ExplorerFrame, high, Legend, low, MARKERS, named, Plot, polyline } from './ml-parts';
import base from './curriculum.module.css';
import styles from './ml-explorer.module.css';

/*
 * ENG-ML7a (ME5, docs/curriculum/ML7A_CLUSTERING_EXPLORER.md): the cluster explorer. k-means on the lesson's rows, round
 * by round, with the elbow and the silhouettes. Everything is computed here (src/lib/ml/cluster.ts); each view keeps its
 * own settings, and "restore" brings back the lesson's. A scatter plot tells only three colours apart for every reader
 * (colour-blind or not, on either theme), so the steps view offers k = 2 or 3, each cluster with its own shape too; the
 * silhouette bars stand in groups side by side, where six colours stay apart, so that view offers k = 2…6.
 */
const VIEW_LABEL: Record<ClusterView, string> = { steps: '一步一步', elbow: '手肘圖', silhouette: '輪廓係數', table: '資料表' };
const PLOTTED_KS = [2, 3], BARRED_KS = [2, 3, 4, 5, 6];
const SCALE_LABEL = { none: '不縮放（原來的單位）', standard: '標準化（每欄平均 0、標準差 1）' } as const;

/** The lesson's start, or k-means++ with a seed. */
type Start = 'rows' | number;
const startOf = (spec: ClusterSpec): Start => 'rows' in spec.init ? 'rows' : spec.init.plus;
const specWith = (spec: ClusterSpec, k: number, start: Start, scale: ClusterSpec['scale']): ClusterSpec =>
  start === 'rows' ? { ...spec, k, scale, init: spec.init, restarts: undefined } : { ...spec, k, scale, init: { plus: start }, restarts: 'plus' in spec.init ? spec.restarts : undefined };
const run = (d: MlDataset, spec: ClusterSpec): Clustering | undefined => clusterProblems(d, spec).length ? undefined : kMeans(d, spec);
const plotOf = (x: ClusterExplorer) => x.plot ?? [x.clustering.features[0], x.clustering.features[1]];

export function ClusterExplorerView({ explorer, dataset }: { explorer: ClusterExplorer; dataset: MlDataset }) {
  const [view, setView] = useState<ClusterView>(explorer.views[0]);
  return <ExplorerFrame kind="cluster" {...explorer} dataset={view === 'table' ? withClusters(dataset, explorer.clustering) : dataset} fresh={['cluster', 'distance']}
    labels={VIEW_LABEL} view={view} setView={setView} restore={() => undefined}>
    {view === 'steps' ? <StepsView explorer={explorer} dataset={dataset}/> : view === 'elbow' ? <ElbowView explorer={explorer} dataset={dataset}/> : <SilhouetteView explorer={explorer} dataset={dataset}/>}
  </ExplorerFrame>;
}

/** The table view: the rows, with each one's cluster and its distance to the center (in the space distances are measured in). */
function withClusters(d: MlDataset, spec: ClusterSpec): MlDataset {
  const c = run(d, spec);
  if (!c) return d;
  const last = finalOf(c.run), names = Array.from({ length: c.k }, (_, i) => clusterName(i));
  const columns: MlColumn[] = [...d.columns, { id: 'cluster', label: '群', type: 'category', values: names },
    { id: 'distance', label: spec.scale === 'standard' ? '到中心的距離（標準化後）' : '到中心的距離', type: 'number', decimals: 2 }];
  return { ...d, recipe: undefined, columns, rows: rowsOf(d).map((r, i) => [...r, names[last.assign[i]], Math.round(Math.sqrt(squared(c.space.points[i], last.centers[last.assign[i]])) * 100) / 100]) };
}

// ---- shared -------------------------------------------------------------------------------------------------------
/** The lesson's start and the seeds, as options; the lesson's rows only while k is no more than their number. */
function startOptions(spec: ClusterSpec, k: number) {
  const rows = 'rows' in spec.init ? spec.init.rows : [], seeds = [...new Set([...PLUS_SEEDS, ...'plus' in spec.init ? [spec.init.plus] : []])].sort((a, b) => a - b);
  return [...rows.length >= k ? [{ id: 'rows', label: `課程指定的列（${rows.slice(0, k).map(r => `第 ${r} 列`).join('、')}）` }] : [],
    ...seeds.map(s => ({ id: String(s), label: `k-means++，種子 ${s}` }))];
}
const startFrom = (id: string): Start => id === 'rows' ? 'rows' : Number(id);
/** k and the start; a start the new k cannot use falls back to the first seed. */
function useSettings(spec: ClusterSpec, ks: readonly number[], changed: () => void = () => undefined) {
  const [k, setK] = useState(ks.includes(spec.k) ? spec.k : ks[ks.length - 1]), [start, setStart] = useState<Start>(startOf(spec));
  const usable = startOptions(spec, k).some(o => o.id === String(start)) ? start : PLUS_SEEDS[0];
  return { k, start: usable, controls: <>
    <Choose label="群數 k" value={String(k)} options={ks.map(n => ({ id: String(n), label: String(n) }))} set={v => { setK(Number(v)); changed(); }}/>
    <Choose label="起點" value={String(usable)} options={startOptions(spec, k)} set={v => { setStart(startFrom(v)); changed(); }}/>
  </> };
}
const Unfit = ({ text }: { text: string }) => <p className={styles.note} role="status">{text}</p>;
/** How many times wider one column's range must be than another's for the steps view to warn about scaling. */
const UNEVEN = 3;
const NOT_RUN = '這組設定跑不出 k-means（例如群數比列數多）。請換一組。';
const shownIn = (c: MlColumn, v: number) => shownNumber(v, decimalsOf(c));
const Marker = ({ k, x, y }: { k: number; x: number; y: number }) => MARKERS[k](x, y);

// ---- step by step -------------------------------------------------------------------------------------------------
/** Where step s is: 0 the start; then for each round, its assignment and its update. */
function stepAt(c: Clustering, s: number) {
  const rounds = c.run.rounds, r = Math.floor((s - 1) / 2), round = rounds[r];
  if (s === 0) return { phase: 'start' as const, round: 0, centers: c.run.start, assign: undefined, inertia: undefined };
  if (s % 2 === 1) return { phase: 'assign' as const, round: r + 1, centers: r === 0 ? c.run.start : rounds[r - 1].centers, assign: round.assign, inertia: round.assigned };
  return { phase: 'update' as const, round: r + 1, centers: round.centers, assign: round.assign, inertia: round.updated };
}
function StepsView({ explorer, dataset: d }: { explorer: ClusterExplorer; dataset: MlDataset }) {
  const spec = explorer.clustering, [scale, setScale] = useState(spec.scale), [step, setStep] = useState(0), settings = useSettings(spec, PLOTTED_KS, () => setStep(0));
  const c = run(d, specWith(spec, settings.k, settings.start, scale));
  const [fx, fy] = plotOf(explorer), [cx, cy] = [columnOf(d, fx), columnOf(d, fy)], [ix, iy] = [fx, fy].map(f => d.columns.findIndex(k => k.id === f)), features = spec.features.map(f => columnOf(d, f));
  const [ax, ay] = [fx, fy].map(f => { const v = numbers(d, f); return axisFor(low(v), high(v)); }), [jx, jy] = [fx, fy].map(f => spec.features.indexOf(f));
  const ranges = features.map(f => { const v = numbers(d, f.id); return { f, range: high(v) - low(v) }; }).sort((a, b) => b.range - a.range);
  /** Unscaled distances are mostly one column's only when its range is several times another's. */
  const uneven = ranges[0].range >= UNEVEN * ranges[ranges.length - 1].range;
  const controls = <div className={styles.controls}>
    {settings.controls}
    {explorer.scaleToggle && <Choose label="縮放" value={scale} options={(['none', 'standard'] as const).map(id => ({ id, label: SCALE_LABEL[id] }))} set={v => { setScale(v as ClusterSpec['scale']); setStep(0); }}/>}
  </div>;
  if (!c) return <>{controls}<Unfit text={NOT_RUN}/></>;
  const last = 2 * c.run.rounds.length, at = stepAt(c, Math.min(step, last)), units = (center: readonly number[]) => toUnits(c.space, center);
  const trail = (k: number) => [c.run.start[k], ...c.run.rounds.slice(0, at.phase === 'start' ? 0 : at.phase === 'assign' ? at.round - 1 : at.round).map(r => r.centers[k])].map(units);
  const sizes = Array.from({ length: c.k }, (_, k) => at.assign ? at.assign.filter(a => a === k).length : 0);
  const done = step >= last;
  const what = at.phase === 'start' ? `起點：${c.k} 個中心${settings.start === 'rows' ? '放在課程指定的列上' : `由 k-means++（種子 ${settings.start}）挑出`}，點還沒有分群。`
    : at.phase === 'assign' ? `第 ${at.round} 輪・指派：每一點歸給最近的中心。慣性（每一點到自己中心的距離平方和）${shownLarge(at.inertia!, 2)}。`
    : `第 ${at.round} 輪・更新：每個中心移到它那一群的點的平均。慣性 ${shownLarge(at.inertia!, 2)}。`;
  return <>
    {controls}
    <div className={base.vizControls}>
      <button type="button" disabled={step === 0} onClick={() => setStep(s => Math.max(0, s - 1))}>上一步</button>
      <button type="button" disabled={done} onClick={() => setStep(s => s + 1)}>下一步</button>
      <button type="button" disabled={done} onClick={() => setStep(last)}>跑到停</button>
      <button type="button" disabled={step === 0} onClick={() => setStep(0)}>從頭開始</button>
    </div>
    <p role="status" aria-live="polite">{what}{done && ` 第 ${c.run.rounds.length} 輪的指派和前一輪完全一樣，k-means 停止（${c.run.rounds.length} 輪）。`}</p>
    <Plot x={ax} y={ay} xName={named(cx)} yName={named(cy)} label={`${named(cx)}對${named(cy)}的散佈圖：點的顏色與形狀是它的群，× 是中心`}>{(px, py) => <>
      {rowsOf(d).map((row, i) => { const x = px(row[ix] as number), y = py(row[iy] as number); return <g key={i} className={styles.point} data-series={at.assign?.[i]}>{at.assign ? <Marker k={at.assign[i]} x={x} y={y}/> : <circle cx={x} cy={y} r={3.5}/>}</g>; })}
      {at.centers.map((center, k) => { const t = trail(k), u = units(center), x = px(u[jx]), y = py(u[jy]); return <g key={k}>
        {t.length > 1 && <polyline points={polyline(t.map(p => ({ x: p[jx], y: p[jy] })), px, py)} className={styles.trail} data-series={k}/>}
        <path d={`M${x - 7} ${y - 7}L${x + 7} ${y + 7}M${x + 7} ${y - 7}L${x - 7} ${y + 7}`} className={styles.centerRing}/>
        <path d={`M${x - 7} ${y - 7}L${x + 7} ${y + 7}M${x + 7} ${y - 7}L${x - 7} ${y + 7}`} className={styles.center} data-series={k}/></g>; })}</>}</Plot>
    <Legend label="群的圖例" items={Array.from({ length: c.k }, (_, kind) => ({ name: clusterName(kind), kind }))}/>
    {spec.features.length > 2 && <p className={base.muted}>圖上只畫出{named(cx)}與{named(cy)}；距離用全部 {spec.features.length} 個特徵（{features.map(f => f.label).join('、')}）計算，所以有的點看起來離別的中心比較近。</p>}
    {scale === 'none' && uneven && <p className={styles.note}>沒有縮放：{named(ranges[0].f)}最大和最小差 {shownIn(ranges[0].f, ranges[0].range)}，{named(ranges[ranges.length - 1].f)}只差 {shownIn(ranges[ranges.length - 1].f, ranges[ranges.length - 1].range)}。距離幾乎由範圍大的欄決定。</p>}
    <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="每一群的點數與中心"><table className={styles.table}>
      <caption>{at.phase === 'start' ? '起點的中心' : `第 ${at.round} 輪${at.phase === 'assign' ? '指派後' : '更新後'}`}（原來的單位）</caption>
      <thead><tr><th scope="col">群</th><th scope="col">點數</th>{features.map(f => <th key={f.id} scope="col">中心的{named(f)}</th>)}</tr></thead>
      <tbody>{at.centers.map((center, k) => <tr key={k}><th scope="row">{clusterName(k)}</th><td data-number>{at.assign ? sizes[k] : '—'}</td>{units(center).map((v, j) => <td key={j} data-number>{shownIn(features[j], v)}</td>)}</tr>)}</tbody>
    </table></div>
    {c.runs.length > 1 && <p className={base.muted}>k-means++ 重來 {c.runs.length} 次，這裡是慣性最小的第 {c.restart + 1} 次。</p>}
  </>;
}

// ---- the elbow ----------------------------------------------------------------------------------------------------
function ElbowView({ explorer, dataset: d }: { explorer: ClusterExplorer; dataset: MlDataset }) {
  const spec = explorer.clustering, [k, setK] = useState(spec.k), list = elbow(d, spec), plus = elbowSpec(spec);
  const x: Axis = { lo: 0.5, hi: ELBOW_KS.length + 0.5, ticks: ELBOW_KS.map(n => ({ value: n, label: String(n) })) }, y = axisFor(0, high(list.map(e => e.inertia)));
  const at = list.find(e => e.k === k);
  return <>
    <div className={styles.controls}><Choose label="標出的 k" value={String(k)} options={list.map(e => ({ id: String(e.k), label: String(e.k) }))} set={v => setK(Number(v))}/></div>
    <p>每個 k 都用 k-means++（種子 {'plus' in plus.init ? plus.init.plus : 1}{(plus.restarts ?? 1) > 1 ? `，重來 ${plus.restarts} 次取慣性最小的` : ''}）跑到停，記下慣性。k 越大慣性一定越小；要找的是「再加一群也少不了多少」的轉折。</p>
    <Plot x={x} y={y} xName="群數 k" yName="慣性" label={`k 從 1 到 ${list.length} 的慣性折線圖`}>{(px, py) => <>
      <polyline points={polyline(list.map(e => ({ x: e.k, y: e.inertia })), px, py)} className={styles.series} data-series={0}/>
      {list.map(e => <g key={e.k} className={styles.point} data-series={0}>{MARKERS[0](px(e.k), py(e.inertia))}</g>)}
      {at && <circle cx={px(at.k)} cy={py(at.inertia)} r={9} className={styles.ring}/>}</>}</Plot>
    <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="每個 k 的慣性與輪廓係數"><table className={styles.table}>
      <caption>每個 k 的慣性與平均輪廓係數</caption>
      <thead><tr><th scope="col">k</th><th scope="col">慣性</th><th scope="col">比 k − 1 少</th><th scope="col">平均輪廓係數</th></tr></thead>
      <tbody>{list.map((e, i) => <tr key={e.k} data-chosen={e.k === k || undefined}><th scope="row">{e.k}{e.k === k ? '（標出）' : ''}</th><td data-number>{shownLarge(e.inertia, 2)}</td>
        <td data-number>{i ? shownLarge(list[i - 1].inertia - e.inertia, 2) : '—'}</td><td data-number>{e.silhouette === undefined ? '—' : shownNumber(e.silhouette, 3)}</td></tr>)}</tbody>
    </table></div>
  </>;
}

// ---- silhouettes --------------------------------------------------------------------------------------------------
function SilhouetteView({ explorer, dataset: d }: { explorer: ClusterExplorer; dataset: MlDataset }) {
  const spec = explorer.clustering, settings = useSettings(spec, BARRED_KS), c = run(d, specWith(spec, settings.k, settings.start, spec.scale));
  const controls = <div className={styles.controls}>{settings.controls}</div>;
  if (!c) return <>{controls}<Unfit text={NOT_RUN}/></>;
  const assign = finalOf(c.run).assign, s = silhouettes(c.space.points, assign, c.k), mean = meanOf(s), gap = 4;
  const groups = Array.from({ length: c.k }, (_, k) => assign.flatMap((a, i) => a === k ? [{ row: i, s: s[i] }] : []).sort((a, b) => b.s - a.s || a.row - b.row));
  let slot = 0;
  const bars = groups.flatMap((g, k) => { const out = g.map(p => ({ ...p, k, at: slot++ })); slot += gap; return out; });
  const x: Axis = { lo: -1, hi: slot - gap + 1, ticks: [] }, y = axisFor(-1, 1), negative = bars.filter(b => b.s < 0).map(b => b.row + 1).sort((a, b) => a - b);
  return <>
    {controls}
    <p>輪廓係數 s ＝ (b − a) ÷ max(a, b)：a 是和同一群其他點的平均距離，b 是到最近的另一群的平均距離。接近 1 表示分得很開，接近 0 表示在兩群的邊界，負的表示離另一群比較近。</p>
    <Plot x={x} y={y} xName="點（依群排列，每群由大到小）" yName="輪廓係數" label={`每一點的輪廓係數，依群排列；平均 ${shownNumber(mean, 3)}`}>{(px, py) => { const w = Math.max(0.6, px(1) - px(0) - 0.3); return <>
      {bars.map(b => <rect key={b.row} x={px(b.at) - w / 2} width={w} y={Math.min(py(0), py(b.s))} height={Math.abs(py(b.s) - py(0))} className={styles.clusterBar} data-series={b.k}/>)}
      <line x1={px(x.lo)} x2={px(x.hi)} y1={py(0)} y2={py(0)} className={styles.axis}/>
      <line x1={px(x.lo)} x2={px(x.hi)} y1={py(mean)} y2={py(mean)} className={styles.marker}/></>; }}</Plot>
    <Legend label="群的圖例" items={Array.from({ length: c.k }, (_, kind) => ({ name: clusterName(kind), kind }))}/>
    <p className={base.muted}>虛線是全部點的平均 {shownNumber(mean, 3)}。</p>
    <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="每一群的輪廓係數"><table className={styles.table}>
      <caption>每一群的輪廓係數（k ＝ {c.k}）</caption>
      <thead><tr><th scope="col">群</th><th scope="col">點數</th><th scope="col">平均</th><th scope="col">最小</th><th scope="col">負的點</th></tr></thead>
      <tbody>{groups.map((g, k) => <tr key={k}><th scope="row">{clusterName(k)}</th><td data-number>{g.length}</td><td data-number>{g.length ? shownNumber(meanOf(g.map(p => p.s)), 3) : '—'}</td>
        <td data-number>{g.length ? shownNumber(g[g.length - 1].s, 3) : '—'}</td><td data-number>{g.filter(p => p.s < 0).length}</td></tr>)}
        <tr><th scope="row">全部</th><td data-number>{s.length}</td><td data-number>{shownNumber(mean, 3)}</td><td data-number>{shownNumber(low(s), 3)}</td><td data-number>{negative.length}</td></tr></tbody>
    </table></div>
    <p>{negative.length ? `輪廓係數是負的點：第 ${negative.join('、')} 列。` : '沒有輪廓係數是負的點。'}</p>
  </>;
}
