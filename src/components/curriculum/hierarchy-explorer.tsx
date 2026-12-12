'use client';

import { useState } from 'react';
import { axisFor, place, shownNumber } from '@/lib/ml/chart';
import { clusterName, meanOf, silhouettes, spaceOf } from '@/lib/ml/cluster';
import { columnOf, rowsOf, type MlColumn, type MlDataset } from '@/lib/ml/data';
import { agglomerate, cut, groupsAfter, hierarchyDoubt, hierarchyProblems, leafOrder, LINKAGE_LABEL, LINKAGES, linkSegment, type Hierarchy, type HierarchySpec, type Linkage } from '@/lib/ml/density';
import type { HierarchyExplorer, HierarchyView } from '@/lib/ml/lesson';
import { numbers } from '@/lib/ml/stats';
import { Choose, ExplorerFrame, high, Legend, low, MARKERS, named, Plot, W } from './ml-parts';
import base from './curriculum.module.css';
import styles from './ml-explorer.module.css';

/*
 * ENG-ML7b (ME5, docs/curriculum/ML7B_HIERARCHY_DENSITY_EXPLORER.md): agglomerative clustering. Merge by merge on a
 * scatter plot, the dendrogram cut at k, and the four linkages side by side. Everything is computed here
 * (src/lib/ml/density.ts). On a scatter plot three colours stay apart for every reader, so the merges view colours only
 * the two clusters being merged and the linkages view offers k = 2 or 3; a dendrogram's clusters are runs of adjacent
 * leaves, where the six colours of the silhouette bars stay apart, so it offers k = 2…6.
 */
const VIEW_LABEL: Record<HierarchyView, string> = { merges: '一次合併一對', dendrogram: '樹狀圖', linkages: 'linkage 比較', table: '資料表' };
const PLOTTED_KS = [2, 3], TREE_KS = [2, 3, 4, 5, 6];
const linkageOptions = LINKAGES.map(id => ({ id, label: LINKAGE_LABEL[id] }));
const treeOf = (d: MlDataset, spec: HierarchySpec): Hierarchy | undefined => hierarchyProblems(d, spec).length ? undefined : agglomerate(spaceOf(d, spec), spec.linkage);
const plotOf = (x: HierarchyExplorer) => x.plot ?? [x.hierarchy.features[0], x.hierarchy.features[1]];
/** A merge's distance: three places, as the lesson's programs print it. */
const km = (v: number) => v.toFixed(3);
const rowList = (rows: readonly number[]) => rows.map(r => r + 1).join('、');
const Unfit = () => <p className={styles.note} role="status">這組設定分不了群（例如群數比列數多）。請換一組。</p>;
const Doubt = ({ text }: { text?: string }) => text ? <p className={styles.warn}>有兩對群的距離幾乎一樣，先合併哪一對取決於電腦的捨入，換一台電腦結果可能不同。</p> : null;

export function HierarchyExplorerView({ explorer, dataset }: { explorer: HierarchyExplorer; dataset: MlDataset }) {
  const [view, setView] = useState<HierarchyView>(explorer.views[0]);
  return <ExplorerFrame kind="hierarchy" {...explorer} dataset={view === 'table' ? withClusters(dataset, explorer.hierarchy) : dataset} fresh={['cluster']}
    labels={VIEW_LABEL} view={view} setView={setView} restore={() => undefined}>
    {view === 'merges' ? <MergesView explorer={explorer} dataset={dataset}/> : view === 'dendrogram' ? <DendrogramView explorer={explorer} dataset={dataset}/> : <LinkagesView explorer={explorer} dataset={dataset}/>}
  </ExplorerFrame>;
}

/** The table view: the rows with their cluster at the lesson's linkage and k. */
function withClusters(d: MlDataset, spec: HierarchySpec): MlDataset {
  const h = treeOf(d, spec);
  if (!h) return d;
  const labels = cut(h, spec.k), names = Array.from({ length: spec.k }, (_, i) => clusterName(i));
  const columns: MlColumn[] = [...d.columns, { id: 'cluster', label: `群（${spec.linkage}，k ＝ ${spec.k}）`, type: 'category', values: names }];
  return { ...d, recipe: undefined, columns, rows: rowsOf(d).map((r, i) => [...r, names[labels[i]]]) };
}

/** The plot's two columns, their axes and where each row is drawn. */
function usePlot(explorer: HierarchyExplorer, d: MlDataset) {
  const [fx, fy] = plotOf(explorer), [cx, cy] = [columnOf(d, fx), columnOf(d, fy)], [ix, iy] = [fx, fy].map(f => d.columns.findIndex(k => k.id === f));
  const [ax, ay] = [fx, fy].map(f => { const v = numbers(d, f); return axisFor(low(v), high(v)); }), [jx, jy] = [fx, fy].map(f => explorer.hierarchy.features.indexOf(f));
  const at = rowsOf(d).map(r => [r[ix] as number, r[iy] as number]);
  return { cx, cy, ax, ay, jx, jy, at };
}
const Marker = ({ k, x, y }: { k: number; x: number; y: number }) => MARKERS[k](x, y);

// ---- merge by merge -----------------------------------------------------------------------------------------------
function MergesView({ explorer, dataset: d }: { explorer: HierarchyExplorer; dataset: MlDataset }) {
  const spec = explorer.hierarchy, [linkage, setLinkage] = useState<Linkage>(spec.linkage), [step, setStep] = useState(0);
  const h = treeOf(d, { ...spec, linkage }), p = usePlot(explorer, d);
  const controls = <div className={styles.controls}><Choose label="linkage（群與群的距離）" value={linkage} options={linkageOptions} set={v => { setLinkage(v as Linkage); setStep(0); }}/></div>;
  if (!h) return <>{controls}<Unfit/></>;
  const n = h.space.points.length, last = h.merges.length, s = Math.min(step, last), now = s ? h.merges[s - 1] : undefined;
  const before = groupsAfter(h, s ? s - 1 : 0), groupOf = (row: number) => before.find(g => g.includes(row))!;
  const [ga, gb] = now ? [groupOf(now.a), groupOf(now.b)] : [[], []];
  const units = (v: readonly number[]) => v.map((x, j) => x * h.space.scale[j] + h.space.mean[j]);
  /** Lines in the plot's units: a merge drawn between the rows or centers its linkage measures. */
  const segment = (a: number[], b: number[]) => linkSegment(h, a, b).map(units).map(u => [u[p.jx], u[p.jy]]);
  const done = h.merges.slice(0, s ? s - 1 : 0).map((m, i) => { const g = groupsAfter(h, i); return segment(g.find(x => x.includes(m.a))!, g.find(x => x.includes(m.b))!); });
  const what = !now ? `開始：每一點自成一群，共 ${n} 群。按「下一步」合併最近的兩群。`
    : `第 ${s} 次合併：含第 ${now.a + 1} 列的群（${ga.length} 點）和含第 ${now.b + 1} 列的群（${gb.length} 點），${linkage} 距離 ${km(now.height)}。剩 ${n - s} 群。`;
  return <>
    {controls}
    <div className={base.vizControls}>
      <button type="button" disabled={s === 0} onClick={() => setStep(Math.max(0, s - 1))}>上一步</button>
      <button type="button" disabled={s === last} onClick={() => setStep(s + 1)}>下一步</button>
      <button type="button" disabled={s === last} onClick={() => setStep(last)}>合併到剩一群</button>
      <button type="button" disabled={s === 0} onClick={() => setStep(0)}>從頭開始</button>
    </div>
    <p role="status" aria-live="polite">{what}</p>
    <Plot x={p.ax} y={p.ay} xName={named(p.cx)} yName={named(p.cy)} label={`${named(p.cx)}對${named(p.cy)}的散佈圖：細線是已經做過的合併，粗線是這一次合併的兩群`}>{(px, py) => <>
      {done.map(([u, v], i) => <line key={i} x1={px(u[0])} y1={py(u[1])} x2={px(v[0])} y2={py(v[1])} className={styles.mergeDone}/>)}
      {p.at.map(([x, y], i) => { const k = ga.includes(i) ? 0 : gb.includes(i) ? 1 : undefined; return <g key={i} className={styles.point} data-series={k}>{k === undefined ? <circle cx={px(x)} cy={py(y)} r={3.5}/> : <Marker k={k} x={px(x)} y={py(y)}/>}</g>; })}
      {now && (() => { const [u, v] = segment(ga, gb); return <line x1={px(u[0])} y1={py(u[1])} x2={px(v[0])} y2={py(v[1])} className={styles.mergeNow}/>; })()}</>}</Plot>
    {now && <Legend label="這一次合併的兩群" items={[{ name: `含第 ${now.a + 1} 列的群`, kind: 0 }, { name: `含第 ${now.b + 1} 列的群`, kind: 1 }]}/>}
    <p className={base.muted}>{linkage === 'single' ? '線連起兩群最近的兩點。' : linkage === 'complete' ? '線連起兩群最遠的兩點。' : '線連起兩群的中心（平均）。'}{spec.features.length > 2 ? `距離用全部 ${spec.features.length} 個特徵計算，圖上只畫出兩個。` : ''}</p>
    <Doubt text={hierarchyDoubt(h)}/>
    {s > 0 && <div className={styles.tableWrap} data-tall tabIndex={0} role="region" aria-label="做過的合併"><table className={styles.table}>
      <caption>做過的 {s} 次合併</caption>
      <thead><tr><th scope="col">次</th><th scope="col">合併的兩群（群裡最小的列）</th><th scope="col">距離</th><th scope="col">合併後點數</th></tr></thead>
      <tbody>{h.merges.slice(0, s).map((m, i) => <tr key={i} data-chosen={i === s - 1 || undefined}><th scope="row">{i + 1}</th><td>第 {m.a + 1} 列＋第 {m.b + 1} 列</td><td data-number>{km(m.height)}</td><td data-number>{m.size}</td></tr>)}</tbody>
    </table></div>}
  </>;
}

// ---- the dendrogram -----------------------------------------------------------------------------------------------
const LEAF = 13, TOP = 26, LEFT = 30, RIGHT = W - 14;
function DendrogramView({ explorer, dataset: d }: { explorer: HierarchyExplorer; dataset: MlDataset }) {
  const spec = explorer.hierarchy, [linkage, setLinkage] = useState<Linkage>(spec.linkage), [k, setK] = useState(TREE_KS.includes(spec.k) ? spec.k : 2);
  const h = treeOf(d, { ...spec, linkage, k });
  const controls = <div className={styles.controls}>
    <Choose label="linkage（群與群的距離）" value={linkage} options={linkageOptions} set={v => setLinkage(v as Linkage)}/>
    <Choose label="切成幾群 k" value={String(k)} options={TREE_KS.map(n => ({ id: String(n), label: String(n) }))} set={v => setK(Number(v))}/>
  </div>;
  if (!h) return <>{controls}<Unfit/></>;
  const n = h.space.points.length, order = leafOrder(h), labels = cut(h, k), heights = h.merges.map(m => m.height);
  const x = axisFor(0, high(heights)), px = (v: number) => place(x, v, LEFT, RIGHT), H = TOP + n * LEAF + 34, bottom = TOP + n * LEAF;
  const yOf = new Map<number, number>(order.map((row, i) => [row, TOP + (i + 0.5) * LEAF])), xOf = new Map<number, number>(order.map(row => [row, 0]));
  const links = h.merges.map(m => {
    const [ya, yb, xa, xb] = [yOf.get(m.a)!, yOf.get(m.b)!, xOf.get(m.a)!, xOf.get(m.b)!];
    yOf.set(m.a, (ya + yb) / 2); xOf.set(m.a, m.height);
    return `M${px(xa)} ${ya}H${px(m.height)}V${yb}H${px(xb)}`;
  });
  const cutAt = k < n ? (heights[n - k - 1] + (heights[n - k] ?? heights[n - k - 1])) / 2 : 0;
  const groups = Array.from({ length: k }, (_, c) => labels.flatMap((l, i) => l === c ? [i] : []));
  return <>
    {controls}
    <p>從左往右讀：每一點從距離 0 出發，兩群在多遠的距離合併，就在那裡接起來。在虛線切一刀，切到幾條線就是幾群。</p>
    <svg className={styles.chart} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${linkage} linkage 的樹狀圖，切成 ${k} 群；葉子是列號`}>
      {x.ticks.map(t => <g key={t.value}><line x1={px(t.value)} x2={px(t.value)} y1={TOP} y2={bottom} className={styles.grid}/><text x={px(t.value)} y={bottom + 14} textAnchor="middle" className={styles.tick}>{t.label}</text></g>)}
      {order.map((row, i) => <g key={row}><text x={LEFT - 12} y={TOP + (i + 0.5) * LEAF + 4} textAnchor="end" className={styles.tick}>{row + 1}</text>
        <g className={styles.point} data-series={labels[row]}>{MARKERS[labels[row]](LEFT - 5, TOP + (i + 0.5) * LEAF)}</g></g>)}
      {links.map((path, i) => <path key={i} d={path} className={styles.branch}/>)}
      <line x1={px(cutAt)} x2={px(cutAt)} y1={TOP - 8} y2={bottom} className={styles.cut}/>
      <text x={LEFT} y={14} className={styles.name}>列</text><text x={(LEFT + RIGHT) / 2} y={H - 6} textAnchor="middle" className={styles.name}>合併時的距離</text>
    </svg>
    <Legend label="群的圖例" items={groups.map((_, kind) => ({ name: clusterName(kind), kind }))}/>
    <Doubt text={hierarchyDoubt(h, k)}/>
    <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="切成 k 群時每一群的列"><table className={styles.table}>
      <caption>切在距離 {km(cutAt)}：{k} 群（群依最小的列編號）</caption>
      <thead><tr><th scope="col">群</th><th scope="col">點數</th><th scope="col" className={styles.wide}>列</th></tr></thead>
      <tbody>{groups.map((g, c) => <tr key={c}><th scope="row">{clusterName(c)}</th><td data-number>{g.length}</td><td className={styles.wide}>{rowList(g)}</td></tr>)}</tbody>
    </table></div>
    <p className={base.muted}>最後幾次合併的距離：{heights.slice(-Math.min(6, heights.length)).map(km).join('、')}。相鄰兩次差得多，表示在那裡切比較自然。</p>
  </>;
}

// ---- the linkages side by side ------------------------------------------------------------------------------------
function LinkagesView({ explorer, dataset: d }: { explorer: HierarchyExplorer; dataset: MlDataset }) {
  const spec = explorer.hierarchy, [k, setK] = useState(PLOTTED_KS.includes(spec.k) ? spec.k : 2), p = usePlot(explorer, d);
  const controls = <div className={styles.controls}><Choose label="切成幾群 k" value={String(k)} options={PLOTTED_KS.map(n => ({ id: String(n), label: String(n) }))} set={v => setK(Number(v))}/></div>;
  const all = LINKAGES.map(linkage => { const h = treeOf(d, { ...spec, linkage, k }); return h && { linkage, h, labels: cut(h, k) }; });
  if (all.some(a => !a)) return <>{controls}<Unfit/></>;
  const runs = all.map(a => a!);
  return <>
    {controls}
    <p>同一份資料、同樣切成 {k} 群，四種 linkage 分出的群可能完全不同。</p>
    <div className={styles.multiples}>{runs.map(r => <figure key={r.linkage}>
      <figcaption>{LINKAGE_LABEL[r.linkage]}</figcaption>
      <Plot x={p.ax} y={p.ay} xName={named(p.cx)} yName={named(p.cy)} label={`${r.linkage} linkage 切成 ${k} 群的散佈圖`}>{(px, py) => <>
        {p.at.map(([x, y], i) => <g key={i} className={styles.point} data-series={r.labels[i]}><Marker k={r.labels[i]} x={px(x)} y={py(y)}/></g>)}</>}</Plot>
    </figure>)}</div>
    <Legend label="群的圖例" items={Array.from({ length: k }, (_, kind) => ({ name: clusterName(kind), kind }))}/>
    <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="四種 linkage 的比較"><table className={styles.table}>
      <caption>四種 linkage 切成 {k} 群（群依最小的列編號）</caption>
      <thead><tr><th scope="col">linkage</th>{Array.from({ length: k }, (_, c) => <th key={c} scope="col">{clusterName(c)} 的點數</th>)}<th scope="col">平均輪廓係數</th></tr></thead>
      <tbody>{runs.map(r => <tr key={r.linkage}><th scope="row">{r.linkage}{hierarchyDoubt(r.h, k) ? '（有平手）' : ''}</th>
        {Array.from({ length: k }, (_, c) => <td key={c} data-number>{r.labels.filter(l => l === c).length}</td>)}
        <td data-number>{shownNumber(meanOf(silhouettes(r.h.space.points, r.labels, k)), 3)}</td></tr>)}</tbody>
    </table></div>
  </>;
}
