'use client';

import { useMemo, useState } from 'react';
import { axisFor, shownLarge, shownNumber, type Axis } from '@/lib/ml/chart';
import { columnOf, decimalsOf, shownCell, type MlDataset } from '@/lib/ml/data';
import { DEFAULT_DEEPEST, type EnsembleExplorer, type EnsembleView } from '@/lib/ml/lesson';
import { PARTS } from '@/lib/ml/prep';
import { mean, sd } from '@/lib/ml/stats';
import { accuracyByTrees, boostedAt, elected, ensembleProblems, errorsByRound, fitBoosting, fitForest, leafOf, leavesOf, MAX_ROUNDS, MAX_TREES, outOfBag, residualsAt, stability, votesOf, type Boosted, type BoostSpec, type EnsembleSpec, type Forest, type ForestSpec } from '@/lib/ml/tree';
import { Choose, ExplorerFrame, high, KIND, Legend, low, MARKERS, named, PART_LABEL, percent, Plot, polyline, Range, Seed } from './ml-parts';
import { Plane, PointControls, Star, usePoint } from './ml-plane';
import base from './curriculum.module.css';
import styles from './ml-explorer.module.css';

/*
 * ENG-ML4a (ME3, docs/curriculum/ML4A_TREE_EXPLORER.md): many trees. A random forest (bootstrap samples, votes, out-of-bag
 * rows) or gradient boosting (each tree on the residuals of the ones before). Everything is grown here from the
 * lesson's data (src/lib/ml/tree.ts); every chart has its numbers in a table.
 */
const VIEW_LABEL: Record<EnsembleView, string> = { table: '資料表', bootstrap: '抽出來的列', votes: '投票', trees: '樹的數量', stability: '穩定嗎', residuals: '一輪一輪補殘差', rounds: '輪數與誤差' };
interface ViewProps<S extends EnsembleSpec> { explorer: EnsembleExplorer; dataset: MlDataset; spec: S; change: (patch: Partial<S>) => void }
export function EnsembleExplorerView({ explorer, dataset }: { explorer: EnsembleExplorer; dataset: MlDataset }) {
  const [view, setView] = useState<EnsembleView>(explorer.views[0]), [spec, setSpec] = useState(explorer.ensemble);
  const change = (patch: object) => setSpec(old => ({ ...old, ...patch }) as EnsembleSpec), shared = { explorer, dataset, change };
  return <ExplorerFrame kind="ensemble" {...explorer} dataset={dataset} labels={VIEW_LABEL} view={view} setView={setView} restore={() => setSpec(explorer.ensemble)}>
    {spec.kind === 'forest'
      ? view === 'bootstrap' ? <BootstrapView {...shared} spec={spec}/> : view === 'votes' ? <VotesView {...shared} spec={spec}/> : view === 'trees' ? <TreesView {...shared} spec={spec}/> : <StabilityView {...shared} spec={spec}/>
      : view === 'residuals' ? <ResidualsView {...shared} spec={spec}/> : <RoundsView {...shared} spec={spec}/>}
  </ExplorerFrame>;
}
const Unfit = () => <p className={styles.note} role="status">這組設定切不出可以訓練的資料。請換一組設定。</p>;
const works = (d: MlDataset, spec: EnsembleSpec) => ensembleProblems(d, spec).length === 0;
const SplitSeed = ({ spec, change }: { spec: EnsembleSpec; change: (patch: { split: EnsembleSpec['split'] }) => void }) => <Seed seed={spec.split.seed} set={seed => change({ split: { ...spec.split, seed } })}/>;

// ---- random forest --------------------------------------------------------------------------------------------------
const useForest = (d: MlDataset, spec: ForestSpec) => useMemo(() => works(d, spec) ? fitForest(d, spec) : undefined, [d, spec]);
function ForestSettings({ spec, change, seeds = true }: ViewProps<ForestSpec> & { seeds?: boolean }) {
  return <div className={styles.controls}>
    <Range label="樹的數量" shown={`${spec.trees} 棵`} min={1} max={MAX_TREES} value={spec.trees} set={trees => change({ trees })}/>
    <Range label="每棵樹的最大深度" shown={String(spec.maxDepth)} min={1} max={DEFAULT_DEEPEST} value={spec.maxDepth} set={maxDepth => change({ maxDepth })}/>
    {spec.features.length > 1 && <Range label="每次分裂抽幾個特徵來挑" shown={`${spec.maxFeatures}／${spec.features.length}`} min={1} max={spec.features.length} value={spec.maxFeatures} set={maxFeatures => change({ maxFeatures })}/>}
    {seeds && <><Seed label="森林的亂數種子" seed={spec.seed} set={seed => change({ seed })}/><SplitSeed spec={spec} change={change}/></>}
  </div>;
}
const firstQuestion = (d: MlDataset, f: Forest, t: number) => { const q = f.trees[t].tree.question; if (!q) return '（沒有問題）'; const c = columnOf(d, f.spec.features[q.feature]); return `${c.label} ≤ ${shownNumber(q.threshold, decimalsOf(c))}？`; };

function BootstrapView(props: ViewProps<ForestSpec>) {
  const { dataset, spec } = props, f = useForest(dataset, spec), [chosen, setChosen] = useState(0), t = Math.min(chosen, spec.trees - 1);
  if (!f) return <><ForestSettings {...props}/><Unfit/></>;
  const { drawn } = f.trees[t], n = drawn.length, out = outOfBag(f, t);
  return <>
    <ForestSettings {...props}/>
    <div className={styles.controls}><Range label="看哪一棵樹" shown={`第 ${t + 1} 棵`} min={1} max={spec.trees} value={t + 1} set={v => setChosen(v - 1)}/></div>
    <div aria-live="polite"><p className={styles.note}>訓練集有 {n} 列。第 {t + 1} 棵樹從裡面抽 {n} 次，抽完放回去：抽到 <strong>{n - out}</strong> 種不同的列，有 <strong>{out}</strong> 列（{percent(out / n)}）一次也沒抽到，是它的袋外資料。它問的第一個問題是「{firstQuestion(dataset, f, t)}」。</p></div>
    <ul className={styles.chips} aria-label={`第 ${t + 1} 棵樹抽到的列；數字是列號，× 後面是抽到幾次`}>{f.split.train.map((row, i) => <li key={row} data-out={!drawn[i] || undefined} data-many={drawn[i] > 1 || undefined}>{row + 1}<small>×{drawn[i]}</small></li>)}</ul>
    <p className={base.muted}>每一格是訓練集的一列：列號，和抽到幾次。虛線框是沒抽到的列。</p>
    <details className={base.details}><summary>每一棵樹（{spec.trees} 棵）</summary><div className={styles.tableWrap} data-tall><table className={styles.table}>
      <thead><tr>{['第幾棵', '第一個問題', '葉子', '沒抽到的列'].map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>
      <tbody>{f.trees.map(({ tree }, i) => <tr key={i}><th scope="row">{i + 1}</th><td>{firstQuestion(dataset, f, i)}</td><td data-number>{leavesOf(tree).length}</td><td data-number>{outOfBag(f, i)}</td></tr>)}</tbody></table></div></details>
  </>;
}

const CELLS = 60;
const regions = (f: Forest, x: Axis, y: Axis): number[][] => Array.from({ length: CELLS }, (_, j) => Array.from({ length: CELLS }, (_, i) => elected(votesOf(f, [x.lo + (x.hi - x.lo) * (i + 0.5) / CELLS, y.lo + (y.hi - y.lo) * (j + 0.5) / CELLS]))));
function VotesView(props: ViewProps<ForestSpec>) {
  const { explorer, dataset, spec } = props, f = useForest(dataset, spec), point = usePoint(dataset, spec.features, explorer.point), { columns, at } = point;
  if (!f) return <><ForestSettings {...props}/><Unfit/></>;
  const votes = votesOf(f, at), said = f.trees.map(t => leafOf(t.tree, at).value), where = columns.map((c, j) => `${c.label} ${shownCell(c, at[j])}`).join('、');
  return <>
    <ForestSettings {...props}/>
    <PointControls dataset={dataset} point={point}/>
    {spec.features.length === 2 && <Plane dataset={dataset} model={f} regions={regions} label={`散佈圖上的一個新的點，森林說是${f.classes[elected(votes)]}`} over={(px, py) => <Star x={px(at[0])} y={py(at[1])}/>}/>}
    <div aria-live="polite">
      <p className={styles.note}>★ 這個點（{where}）：{f.classes.map((c, k) => `${c} ${votes[k]} 票`).join('、')}，森林說「<strong>{f.classes[elected(votes)]}</strong>」。</p>
    </div>
    <ul className={styles.chips} aria-label="每一棵樹投給誰">{said.map((k, i) => <li key={i}><small>{i + 1}</small><svg viewBox="0 0 14 14" width={14} height={14} aria-hidden><g className={styles.point} data-series={k}>{MARKERS[k](7, 7)}</g></svg>{f.classes[k]}</li>)}</ul>
  </>;
}

const SERIES = [...PARTS, 'oob'] as const;
const NAME: Record<typeof SERIES[number], string> = { ...PART_LABEL, oob: '袋外' };
const COLOUR: Record<typeof SERIES[number], number> = { ...KIND, oob: 2 };
function TreesView(props: ViewProps<ForestSpec>) {
  const { dataset, spec } = props, f = useForest(dataset, spec), list = useMemo(() => f ? accuracyByTrees(dataset, f) : [], [f, dataset]), last = list[list.length - 1];
  if (!last) return <><ForestSettings {...props}/><Unfit/></>;
  // The validation part, when there is one, stands in the out-of-bag line's place: a forest's lesson has one or the other.
  const shown = SERIES.filter(s => s === 'oob' ? last.accuracy.validation === undefined : last.accuracy[s] !== undefined), of = (l: typeof last, s: typeof SERIES[number]) => s === 'oob' ? l.oob : l.accuracy[s]!;
  const known = list.flatMap(l => shown.map(s => of(l, s))).filter(Number.isFinite), every = Math.max(1, Math.ceil(list.length / 8));
  return <>
    <ForestSettings {...props}/>
    <Plot x={{ lo: 1, hi: Math.max(2, list.length), ticks: list.filter(l => l.trees === 1 || l.trees % every === 0).map(l => ({ value: l.trees, label: String(l.trees) })) }} y={axisFor(Math.min(90, 100 * low(known)), 100)} xName="樹的數量" yName="準確率（%）" label={`1 到 ${list.length} 棵樹的準確率；數字見下方表格`}>{(px, py) =>
      shown.map(s => { const points = list.filter(l => Number.isFinite(of(l, s))).map(l => ({ x: l.trees, y: of(l, s) * 100 })); return <g key={s}><polyline points={polyline(points, px, py)} className={styles.series} data-series={COLOUR[s]}/>
        {points.filter(p => list.length <= 15 || p.x === 1 || p.x % every === 0).map(p => <g key={p.x} className={styles.point} data-series={COLOUR[s]}>{MARKERS[COLOUR[s]](px(p.x), py(p.y))}</g>)}</g>; })}</Plot>
    <Legend label="準確率的圖例" items={shown.map(s => ({ name: NAME[s], kind: COLOUR[s], line: true }))}/>
    <p className={styles.note} aria-live="polite">{spec.trees} 棵樹的準確率：{shown.map((s, i) => <span key={s}>{i ? '、' : ''}{NAME[s]} <strong>{Number.isFinite(of(last, s)) ? percent(of(last, s)) : '—'}</strong></span>)}。</p>
    <p className={base.muted}>袋外：訓練集的每一列，只請沒抽到它的樹投票。樹很少的時候，有些列每一棵樹都抽到了，就不算在內。</p>
    <details className={base.details}><summary>每一種數量的準確率</summary><div className={styles.tableWrap} data-tall><table className={styles.table}>
      <thead><tr><th scope="col">樹的數量</th>{shown.map(s => <th key={s} scope="col">{NAME[s]}</th>)}</tr></thead>
      <tbody>{list.map(l => <tr key={l.trees}><th scope="row">{l.trees}</th>{shown.map(s => <td key={s} data-number>{Number.isFinite(of(l, s)) ? percent(of(l, s)) : '—'}</td>)}</tr>)}</tbody></table></div></details>
  </>;
}

function StabilityView(props: ViewProps<ForestSpec>) {
  const { dataset, spec } = props, list = useMemo(() => works(dataset, spec) ? stability(dataset, spec) : [], [dataset, spec]);
  if (!list.length) return <><ForestSettings {...props} seeds={false}/><Unfit/></>;
  const pair = [['一棵樹', 'tree'], ['森林', 'forest']] as const, values = (k: 'tree' | 'forest') => list.map(l => l[k]);
  return <>
    <ForestSettings {...props} seeds={false}/>
    <Plot x={{ lo: 0.5, hi: list.length + 0.5, ticks: list.map(l => ({ value: l.seed, label: String(l.seed) })) }} y={axisFor(Math.min(90, 100 * low(list.flatMap(l => [l.tree, l.forest]))), 100)} xName="切分的亂數種子" yName="測試集的準確率（%）" label={`${list.length} 種切分的測試集準確率，一棵樹和森林；數字見下方表格`}>{(px, py) =>
      pair.map(([, key], k) => list.map(l => <g key={`${key}${l.seed}`} className={styles.point} data-series={k}>{MARKERS[k](px(l.seed + (k ? 0.12 : -0.12)), py(l[key] * 100))}</g>))}</Plot>
    <Legend label="模型的圖例" items={pair.map(([name], kind) => ({ name, kind }))}/>
    <div aria-live="polite"><div className={styles.tableWrap} tabIndex={0} role="region" aria-label="每一種切分的準確率"><table className={styles.table}><caption>同一份資料切 {list.length} 次，測試集的準確率</caption>
      <thead><tr><th scope="col">種子</th>{pair.map(([name]) => <th key={name} scope="col">{name}</th>)}</tr></thead>
      <tbody>{list.map(l => <tr key={l.seed}><th scope="row">{l.seed}</th>{pair.map(([, key]) => <td key={key} data-number>{percent(l[key])}</td>)}</tr>)}</tbody></table></div>
      <p className={styles.note}>{pair.map(([name, key], k) => <span key={key}>{k ? '；' : ''}{name}平均 <strong>{percent(mean(values(key)))}</strong>，標準差 {shownNumber(sd(values(key)) * 100)} 個百分點</span>)}。</p></div>
  </>;
}

// ---- gradient boosting ----------------------------------------------------------------------------------------------
const useBoosted = (d: MlDataset, spec: BoostSpec) => useMemo(() => works(d, spec) ? fitBoosting(d, spec) : undefined, [d, spec]);
const RATES = [0.01, 0.03, 0.1, 0.3, 1];
function BoostSettings({ explorer, spec, change }: ViewProps<BoostSpec>) {
  return <div className={styles.controls}>
    <Choose label="學習率" value={String(spec.rate)} options={[...new Set([...RATES, (explorer.ensemble as BoostSpec).rate])].sort((a, b) => a - b).map(r => ({ id: String(r), label: String(r) }))} set={r => change({ rate: Number(r) })}/>
    <Range label="每棵樹的最大深度" shown={String(spec.maxDepth)} min={1} max={6} value={spec.maxDepth} set={maxDepth => change({ maxDepth })}/>
    <SplitSeed spec={spec} change={change}/>
  </div>;
}
function ResidualsView(props: ViewProps<BoostSpec>) {
  const { dataset, spec } = props, b = useBoosted(dataset, spec), [chosen, setChosen] = useState(0), round = Math.min(chosen, spec.rounds), [x, y] = [spec.features[0], spec.target].map(f => columnOf(dataset, f));
  if (!b) return <><BoostSettings {...props}/><Unfit/></>;
  const rows = residualsAt(dataset, b, round);
  const ax = axisFor(low(rows.map(r => r.x[0])), high(rows.map(r => r.x[0]))), xs = Array.from({ length: 201 }, (_, i) => ax.lo + (ax.hi - ax.lo) * i / 200);
  const first = residualsAt(dataset, b, 0), far = high(first.map(r => Math.abs(r.residual))), next = b.trees[round] as Boosted['trees'][number] | undefined;
  const mse = (list: typeof rows) => mean(list.map(r => r.residual * r.residual)), places = decimalsOf(y);
  return <>
    <BoostSettings {...props}/>
    <div className={styles.controls}><Range label="做完幾輪" shown={`${round} 輪`} min={0} max={spec.rounds} value={round} set={setChosen}/></div>
    <Plot x={ax} y={axisFor(low(rows.map(r => r.y)), high(rows.map(r => r.y)))} xName={named(x)} yName={named(y)} label={`訓練集與 ${round} 輪之後的預測；每一列的數字見下方表格`}>{(px, py) => <>
      {rows.map(r => <g key={r.row} className={styles.point} data-series={0}>{MARKERS[0](px(r.x[0]), py(r.y))}</g>)}
      <polyline points={polyline(xs.map(v => ({ x: v, y: boostedAt(b, [v], round) })), px, py)} className={styles.fit}/></>}</Plot>
    <Plot x={ax} y={axisFor(-far, far)} xName={named(x)} yName={`殘差＝真正的${y.label} − 預測`} label={`${round} 輪之後每一列的殘差${next ? '，與下一棵樹要補的量' : ''}`}>{(px, py) => <>
      <line x1={0} x2={320} y1={py(0)} y2={py(0)} className={styles.marker}/>
      {rows.map(r => <g key={r.row} className={styles.point} data-series={1}>{MARKERS[1](px(r.x[0]), py(r.residual))}</g>)}
      {next && <polyline points={polyline(xs.map(v => ({ x: v, y: leafOf(next, [v]).value })), px, py)} className={styles.ideal}/>}</>}</Plot>
    <p className={styles.note} aria-live="polite">{round ? `做完 ${round} 輪` : `還沒有任何樹，每一列都預測訓練集的平均 ${shownNumber(b.start, places)}`}：訓練集的 MSE 是 <strong>{shownLarge(mse(rows), places)}</strong>。{next ? `下一棵樹（虛線）照著殘差長，有 ${leavesOf(next).length} 片葉子；它說的量乘上學習率 ${spec.rate}，再加進預測。` : ''}</p>
    <details className={base.details}><summary>每一列的殘差（{rows.length} 列）</summary><div className={styles.tableWrap} data-tall><table className={styles.table}>
      <thead><tr>{['列', named(x), named(y), '預測', '殘差'].map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>
      <tbody>{rows.map(r => <tr key={r.row}><th scope="row">{r.row + 1}</th><td data-number>{shownCell(x, r.x[0])}</td><td data-number>{shownCell(y, r.y)}</td><td data-number>{shownNumber(r.said, places)}</td><td data-number>{shownNumber(r.residual, places)}</td></tr>)}</tbody></table></div></details>
  </>;
}
const ROUNDS_IN_TABLE = 20;
function RoundsView(props: ViewProps<BoostSpec>) {
  const { dataset, spec, change } = props, b = useBoosted(dataset, spec), list = useMemo(() => b ? errorsByRound(dataset, b) : [], [b, dataset]), [chosen, setChosen] = useState<number>(), round = Math.min(chosen ?? spec.rounds, spec.rounds);
  const now = list[round];
  if (!now) return <><BoostSettings {...props}/><Unfit/></>;
  const parts = PARTS.filter(p => now.errors[p] !== undefined), places = decimalsOf(columnOf(dataset, spec.target)), judge = parts.includes('validation') ? 'validation' : undefined;
  const best = judge && list.reduce((m, l) => l.errors[judge]! < m.errors[judge]! ? l : m), every = Math.max(1, Math.ceil(spec.rounds / ROUNDS_IN_TABLE));
  return <>
    <BoostSettings {...props}/>
    <div className={styles.controls}>
      <Range label="總共幾輪" shown={`${spec.rounds} 輪`} min={10} max={MAX_ROUNDS} step={10} value={spec.rounds} set={rounds => change({ rounds })}/>
      <Range label="停在第幾輪" shown={`第 ${round} 輪`} min={0} max={spec.rounds} value={round} set={setChosen}/>
    </div>
    <Plot x={axisFor(0, spec.rounds)} y={axisFor(0, high(list.flatMap(l => parts.map(p => l.errors[p]!))))} xName="輪數（樹的數量）" yName="均方誤差 MSE" label={`0 到 ${spec.rounds} 輪的誤差；數字見下方表格`}>{(px, py) => <>
      <line x1={px(round)} x2={px(round)} y1={0} y2={240} className={styles.marker}/>
      {parts.map(p => <g key={p}><polyline points={polyline(list.map(l => ({ x: l.round, y: l.errors[p]! })), px, py)} className={styles.series} data-series={KIND[p]}/>
        <g className={styles.point} data-series={KIND[p]}>{MARKERS[KIND[p]](px(round), py(now.errors[p]!))}</g></g>)}</>}</Plot>
    <Legend label="誤差的圖例" items={parts.map(p => ({ name: PART_LABEL[p], kind: KIND[p], line: true }))}/>
    <p className={styles.note} aria-live="polite">第 {round} 輪的 MSE：{parts.map((p, i) => <span key={p}>{i ? '、' : ''}{PART_LABEL[p]} <strong>{shownLarge(now.errors[p]!, places)}</strong></span>)}。{best && `驗證集的誤差在第 ${best.round} 輪最小，是 ${shownLarge(best.errors.validation!, places)}。`}</p>
    <details className={base.details}><summary>誤差的數字（每 {every} 輪）</summary><div className={styles.tableWrap} data-tall><table className={styles.table}>
      <thead><tr><th scope="col">輪數</th>{parts.map(p => <th key={p} scope="col">{PART_LABEL[p]}</th>)}</tr></thead>
      <tbody>{list.filter(l => l.round % every === 0 || l === best).map(l => <tr key={l.round}><th scope="row">{l.round}</th>{parts.map(p => <td key={p} data-number>{shownLarge(l.errors[p]!, places)}</td>)}</tr>)}</tbody></table></div></details>
  </>;
}
