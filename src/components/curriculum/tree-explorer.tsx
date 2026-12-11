'use client';

import { useMemo, useState } from 'react';
import { axisFor, shownNumber, type Axis } from '@/lib/ml/chart';
import { classesOf } from '@/lib/ml/classification';
import { columnIndex, columnOf, decimalsOf, rowsOf, shownCell, type MlDataset } from '@/lib/ml/data';
import { DEFAULT_DEEPEST, type TreeExplorer, type TreeView } from '@/lib/ml/lesson';
import { PARTS } from '@/lib/ml/prep';
import { accuracyByDepth, cutsOf, depthOf, fitTree, leafOf, leavesOf, pathOf, rankedSplits, reportSplit, scoreTree, treeProblems, type Criterion, type FittedTree, type TreeNode, type TreeSpec } from '@/lib/ml/tree';
import { Choose, ExplorerFrame, high, KIND, Legend, low, MARKERS, named, PART_LABEL, percent, Plot, polyline, Range, Seed, shares } from './ml-parts';
import { Plane, PointControls, usePoint } from './ml-plane';
import base from './curriculum.module.css';
import styles from './ml-explorer.module.css';

/*
 * ENG-ML4a (ME3, docs/curriculum/ML4A_TREE_EXPLORER.md): the tree explorer. One dataset and up to five views of a decision
 * tree on it; the views share their settings. Everything is computed here from the lesson's data (src/lib/ml/tree.ts).
 * The tree is a nested list, so it reads the same on a phone and in a screen reader.
 */
const VIEW_LABEL: Record<TreeView, string> = { table: '資料表', split: '試一個問題', tree: '長出一棵樹', boundary: '決策邊界', depths: '深度與準確率' };
export const CRITERION_LABEL: Record<Criterion, string> = { gini: 'Gini 不純度', entropy: '熵（資訊增益）' };
const IMPURITY: Record<Criterion, string> = { gini: 'Gini', entropy: '熵' };
export const UNFIT = '這組設定切不出可以訓練的資料。請換一個測試集的比例。';

interface ViewProps { explorer: TreeExplorer; dataset: MlDataset; spec: TreeSpec; change: (patch: Partial<TreeSpec>) => void }
export function TreeExplorerView({ explorer, dataset }: { explorer: TreeExplorer; dataset: MlDataset }) {
  const [view, setView] = useState<TreeView>(explorer.views[0]), [spec, setSpec] = useState(explorer.tree);
  const props: ViewProps = { explorer, dataset, spec, change: patch => setSpec(old => ({ ...old, ...patch })) };
  return <ExplorerFrame kind="tree" {...explorer} dataset={dataset} labels={VIEW_LABEL} view={view} setView={setView} restore={() => setSpec(explorer.tree)}>
    {view === 'split' ? <SplitView {...props}/> : view === 'tree' ? <TreeGrownView {...props}/> : view === 'boundary' ? <BoundaryView {...props}/> : <DepthsView {...props}/>}
  </ExplorerFrame>;
}

const CriterionChoice = ({ spec, change }: Pick<ViewProps, 'spec' | 'change'>) => <Choose label="不純度的算法" value={spec.criterion} options={(Object.keys(CRITERION_LABEL) as Criterion[]).map(id => ({ id, label: CRITERION_LABEL[id] }))} set={c => change({ criterion: c as Criterion })}/>;
function Settings({ explorer, spec, change, depth = true }: ViewProps & { depth?: boolean }) {
  return <div className={styles.controls}>
    {depth && <Range label="最大深度" shown={String(spec.maxDepth)} min={0} max={explorer.deepest ?? DEFAULT_DEEPEST} value={spec.maxDepth} set={maxDepth => change({ maxDepth })}/>}
    <Range label="每片葉子最少幾列" shown={String(spec.minLeaf)} min={1} max={20} value={spec.minLeaf} set={minLeaf => change({ minLeaf })}/>
    <CriterionChoice spec={spec} change={change}/>
    <Choose label="測試集的比例" value={String(spec.split.test)} options={shares([0.1, 0.2, 0.3, 0.4], explorer.tree.split.test)} set={v => change({ split: { ...spec.split, test: Number(v) } })}/>
    <Seed seed={spec.split.seed} set={seed => change({ split: { ...spec.split, seed } })}/>
  </div>;
}
export const Unfit = () => <p className={styles.note} role="status">{UNFIT}</p>;
const useTree = (d: MlDataset, spec: TreeSpec) => useMemo(() => treeProblems(d, spec).length ? undefined : fitTree(d, spec), [d, spec]);
/** 2 列早到、3 列遲到 */
const mixOf = (classes: string[], counts: number[]) => classes.map((c, k) => `${c} ${counts[k]}`).join('、');
const at4 = (x: number) => shownNumber(x, 2);

// ---- one question ---------------------------------------------------------------------------------------------------
function SplitView({ dataset, spec, change }: ViewProps) {
  const { features, target, criterion } = spec, classes = classesOf(dataset, spec), to = columnIndex(dataset, target);
  const rows = useMemo(() => rowsOf(dataset).flatMap((r, i) => r[to] === null ? [] : [i]), [dataset, to]);
  const [feature, setFeature] = useState(features[0]), [step, setStep] = useState<number>(), c = columnOf(dataset, feature), from = columnIndex(dataset, feature);
  const cuts = useMemo(() => cutsOf(dataset, feature, rows), [dataset, feature, rows]), at = step ?? Math.floor(cuts.length / 2), threshold = cuts[at];
  const ranked = useMemo(() => rankedSplits(dataset, target, criterion, features, rows), [dataset, target, criterion, features, rows]);
  const gains = useMemo(() => cuts.map(t => ({ x: t, y: reportSplit(dataset, target, criterion, feature, t, rows)!.gain })), [cuts, dataset, target, criterion, feature, rows]);
  const s = reportSplit(dataset, target, criterion, feature, threshold, rows)!, shown = shownNumber(threshold, decimalsOf(c)), name = IMPURITY[criterion];
  const points = rows.flatMap(row => { const x = rowsOf(dataset)[row][from]; return typeof x === 'number' ? [{ row, x, k: classes.indexOf(rowsOf(dataset)[row][to] as string) }] : []; }), ax = axisFor(low(points.map(p => p.x)), high(points.map(p => p.x)));
  const line = (px: (v: number) => number) => <line x1={px(threshold)} x2={px(threshold)} y1={0} y2={240} className={styles.fit}/>;
  const best = features.flatMap(f => { const found = ranked.find(r => r.feature === f); return found ? [found] : []; });
  return <>
    <div className={styles.controls}>
      {features.length > 1 && <Choose label="問哪一個特徵" value={feature} options={features.map(f => ({ id: f, label: named(columnOf(dataset, f)) }))} set={f => { setFeature(f); setStep(undefined); }}/>}
      <Range label="門檻" shown={`${c.label} ≤ ${shown}？`} min={0} max={cuts.length - 1} value={at} set={setStep}/>
      <CriterionChoice spec={spec} change={change}/>
    </div>
    <div className={base.vizControls}><button type="button" onClick={() => { setFeature(ranked[0].feature); setStep(cutsOf(dataset, ranked[0].feature, rows).indexOf(ranked[0].threshold)); }}>跳到最好的問題</button></div>
    <Plot x={ax} y={{ lo: 0, hi: classes.length, ticks: classes.map((_, k) => ({ value: k + 0.5, label: '' })) }} xName={named(c)} yName="類別" label={`每一列的${c.label}，和門檻 ${shown}；兩邊各有幾列見下方表格`}>{(px, py) => <>
      {line(px)}{points.map(p => <g key={p.row} className={styles.point} data-series={p.k}>{MARKERS[p.k](px(p.x), py(p.k + 0.2 + p.row % 5 * 0.15))}</g>)}</>}</Plot>
    <Legend label="類別的圖例" items={classes.map((c, kind) => ({ name: c, kind }))}/>
    <div>
      <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="這個問題的結果"><table className={styles.table}><caption>問「{c.label} ≤ {shown}？」</caption>
        <thead><tr>{['', ...classes, '列數', name].map((h, i) => <th key={i} scope="col">{h || '哪一邊'}</th>)}</tr></thead>
        <tbody>{([['分裂前', s.counts, s.before], ['是（左邊）', s.left.counts, s.left.impurity], ['否（右邊）', s.right.counts, s.right.impurity]] as const).map(([side, counts, value]) =>
          <tr key={side}><th scope="row">{side}</th>{counts.map((n, k) => <td key={k} data-number>{n}</td>)}<td data-number>{counts.reduce((a, b) => a + b, 0)}</td><td data-number>{at4(value)}</td></tr>)}</tbody></table></div>
      <p className={styles.note} aria-live="polite">加權之後的{name}是 <strong>{at4(s.after)}</strong>，比分裂前的 {at4(s.before)} 少了 <strong>{at4(s.gain)}</strong>{criterion === 'entropy' ? '（資訊增益）' : ''}。{s.gain >= ranked[0].gain - 1e-12 ? '沒有別的問題減少得更多。' : ''}</p>
    </div>
    <Plot x={ax} y={axisFor(0, high([...gains.map(g => g.y), 1e-6]))} xName={named(c)} yName={`減少的${name}`} label={`門檻放在每個位置時，減少的${name}；最多是 ${at4(high(gains.map(g => g.y)))}`}>{(px, py) => <>
      {line(px)}<polyline points={polyline(gains, px, py)} className={styles.series} data-series={0}/>
      {gains.map(g => <g key={g.x} className={styles.point} data-series={0}>{MARKERS[0](px(g.x), py(g.y))}</g>)}</>}</Plot>
    <details className={base.details}><summary>每個特徵最好的門檻</summary><div className={styles.tableWrap}><table className={styles.table}>
      <thead><tr>{['特徵', '最好的門檻', `減少的${name}`].map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>
      <tbody>{best.map(b => { const k = columnOf(dataset, b.feature); return <tr key={b.feature}><th scope="row">{named(k)}</th><td data-number>≤ {shownNumber(b.threshold, decimalsOf(k))}</td><td data-number>{at4(b.gain)}</td></tr>; })}</tbody></table></div></details>
  </>;
}

// ---- the tree -------------------------------------------------------------------------------------------------------
const asked = (d: MlDataset, features: string[], q: NonNullable<TreeNode['question']>, op: '≤' | '>') => { const c = columnOf(d, features[q.feature]); return `${c.label} ${op} ${shownNumber(q.threshold, decimalsOf(c))}`; };
function Branch({ dataset, fit, node, way, side }: { dataset: MlDataset; fit: FittedTree; node: TreeNode; way: Set<TreeNode>; side?: '是' | '否' }) {
  const { classes, spec } = fit, on = way.has(node), q = node.question;
  return <li><div className={styles.node} data-on={on || undefined} data-leaf={!q || undefined}>
    {side && <span className={styles.side}>{side}</span>}
    {q ? <strong>{asked(dataset, spec.features, q, '≤')}？</strong>
      : <strong><svg viewBox="0 0 14 14" width={14} height={14} aria-hidden><g className={styles.point} data-series={node.value}>{MARKERS[node.value](7, 7)}</g></svg>說「{classes[node.value]}」</strong>}
    {on && <span className={styles.here}>★<span className={base.srOnly}>這個點經過這裡</span></span>}
    <small>{node.at.length} 列（{mixOf(classes, node.counts)}），{IMPURITY[spec.criterion]} {at4(node.impurity)}</small>
  </div>
  {q && <ul><Branch dataset={dataset} fit={fit} node={q.left} way={way} side="是"/><Branch dataset={dataset} fit={fit} node={q.right} way={way} side="否"/></ul>}</li>;
}
/** Every leaf as a rule: the questions on the way to it, answered. */
function rulesOf(d: MlDataset, f: FittedTree): { if: string[]; leaf: TreeNode }[] {
  const walk = (n: TreeNode, so: string[]): { if: string[]; leaf: TreeNode }[] => n.question ? [...walk(n.question.left, [...so, asked(d, f.spec.features, n.question, '≤')]), ...walk(n.question.right, [...so, asked(d, f.spec.features, n.question, '>')])] : [{ if: so, leaf: n }];
  return walk(f.tree, []);
}
function Scores({ dataset, fit }: { dataset: MlDataset; fit: FittedTree }) {
  return <div aria-live="polite"><div className={styles.tableWrap} tabIndex={0} role="region" aria-label="決策樹的分數"><table className={styles.table}><caption>這棵樹的分數（深度 {depthOf(fit.tree)}，{leavesOf(fit.tree).length} 片葉子）</caption>
    <thead><tr>{['資料', '答對', '準確率'].map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>
    <tbody>{PARTS.filter(p => fit.split[p].length).map(p => { const s = scoreTree(dataset, fit, p); return <tr key={p}><th scope="row">{PART_LABEL[p]}</th><td data-number>{s.correct}／{s.n}</td><td data-number>{percent(s.accuracy)}</td></tr>; })}</tbody></table></div></div>;
}
function TreeGrownView(props: ViewProps) {
  const { explorer, dataset, spec } = props, fit = useTree(dataset, spec), point = usePoint(dataset, spec.features, explorer.point), { columns, at } = point;
  const path = fit ? pathOf(fit.tree, at) : [], leaf = path[path.length - 1];
  return <>
    <Settings {...props}/>
    {!fit ? <Unfit/> : <>
      <div className={styles.tableWrap} data-tall tabIndex={0} role="region" aria-label="長出來的決策樹"><ul className={styles.tree}><Branch dataset={dataset} fit={fit} node={fit.tree} way={new Set(path)}/></ul></div>
      <Scores dataset={dataset} fit={fit}/>
      <PointControls dataset={dataset} point={point}/>
      <p className={styles.note} aria-live="polite">★ 這個點（{columns.map((c, j) => `${c.label} ${shownCell(c, at[j])}`).join('、')}）回答了 {path.length - 1} 個問題{path.slice(0, -1).map((n, i) => <span key={i}>{i ? '，' : '：'}{asked(dataset, spec.features, n.question!, '≤')}？{path[i + 1] === n.question!.left ? '是' : '否'}</span>)}，走到「<strong>{fit.classes[leaf.value]}</strong>」的葉子。</p>
      <details className={base.details}><summary>寫成規則（{leavesOf(fit.tree).length} 條）</summary><ol>{rulesOf(dataset, fit).map((r, i) => <li key={i}>{r.if.length ? `如果 ${r.if.join('，而且 ')}，` : '不問任何問題，'}就說「{fit.classes[r.leaf.value]}」（{r.leaf.at.length} 列）。</li>)}</ol></details>
    </>}
  </>;
}

// ---- the plane, and the depth ---------------------------------------------------------------------------------------
const CELLS = 60;
const regions = (fit: FittedTree, x: Axis, y: Axis): number[][] => Array.from({ length: CELLS }, (_, j) => Array.from({ length: CELLS }, (_, i) => leafOf(fit.tree, [x.lo + (x.hi - x.lo) * (i + 0.5) / CELLS, y.lo + (y.hi - y.lo) * (j + 0.5) / CELLS]).value));
function BoundaryView(props: ViewProps) {
  const { dataset, spec } = props, fit = useTree(dataset, spec);
  return <>
    <Settings {...props}/>
    {!fit ? <Unfit/> : <><Plane dataset={dataset} model={fit} regions={regions} label={`${fit.classes.join('、')}的散佈圖與決策樹的邊界；點的資料見資料表`}/><Scores dataset={dataset} fit={fit}/></>}
  </>;
}
function DepthsView(props: ViewProps) {
  const { explorer, dataset, spec } = props, max = explorer.deepest ?? DEFAULT_DEEPEST, works = treeProblems(dataset, spec).length === 0, { features, target, split, criterion, minLeaf, maxDepth } = spec;
  // The list does not depend on the depth chosen, only on everything else.
  const list = useMemo(() => works ? accuracyByDepth(dataset, { features, target, split, criterion, minLeaf, maxDepth: 0 }, max) : [], [works, dataset, features, target, split, criterion, minLeaf, max]);
  const parts = PARTS.filter(p => list[0]?.accuracy[p] !== undefined), now = list[maxDepth];
  return <>
    <Settings {...props}/>
    {!now ? <Unfit/> : <>
      <Plot x={{ lo: 0, hi: max, ticks: list.map(l => ({ value: l.depth, label: String(l.depth) })) }} y={axisFor(Math.min(90, 100 * low(list.flatMap(l => parts.map(p => l.accuracy[p]!)))), 100)} xName="最大深度" yName="準確率（%）" label={`最大深度 0 到 ${max} 的準確率；數字見下方表格`}>{(px, py) => <>
        <line x1={px(maxDepth)} x2={px(maxDepth)} y1={0} y2={240} className={styles.marker}/>
        {parts.map(p => <g key={p}><polyline points={polyline(list.map(l => ({ x: l.depth, y: l.accuracy[p]! * 100 })), px, py)} className={styles.series} data-series={KIND[p]}/>
          {list.map(l => <g key={l.depth} className={styles.point} data-series={KIND[p]}>{MARKERS[KIND[p]](px(l.depth), py(l.accuracy[p]! * 100))}</g>)}</g>)}</>}</Plot>
      <Legend label="準確率的圖例" items={parts.map(p => ({ name: PART_LABEL[p], kind: KIND[p], line: true }))}/>
      <p className={styles.note} aria-live="polite">最大深度 {maxDepth}（{now.leaves} 片葉子）的準確率：{parts.map((p, i) => <span key={p}>{i ? '、' : ''}{PART_LABEL[p]} <strong>{percent(now.accuracy[p]!)}</strong></span>)}。</p>
      <details className={base.details}><summary>每一種深度的準確率</summary><div className={styles.tableWrap}><table className={styles.table}>
        <thead><tr>{['最大深度', '葉子', ...parts.map(p => PART_LABEL[p])].map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>
        <tbody>{list.map(l => <tr key={l.depth}><th scope="row">{l.depth}</th><td data-number>{l.leaves}</td>{parts.map(p => <td key={p} data-number>{percent(l.accuracy[p]!)}</td>)}</tr>)}</tbody></table></div></details>
    </>}
  </>;
}
