'use client';

import { useMemo, useState } from 'react';
import { axisFor, shownNumber, type Axis } from '@/lib/ml/chart';
import { byPenalty, classificationProblems, classify, decisionsOf, fitClassifier, marginOf, regionsOf, scoreClassifier, streetAt, streetOf, supportRows, type Classifier, type ClassificationSpec, type Street, type SupportPlace } from '@/lib/ml/classification';
import { columnIndex, columnOf, decimalsOf, rowsOf, shownCell, type MlDataset } from '@/lib/ml/data';
import { KERNEL_PENALTIES, type MarginExplorer, type MarginView } from '@/lib/ml/lesson';
import { PARTS } from '@/lib/ml/prep';
import { penaltiesOf, type Kernel } from '@/lib/ml/svm';
import { Choose, ExplorerFrame, KIND, Legend, low, MARKERS, named, near, PART_LABEL, percent, Plot, polyline, Range, Seed, shares, type Place } from './ml-parts';
import { Plane, planeAxes, PointControls, regionPath, Star, usePoint } from './ml-plane';
import base from './curriculum.module.css';
import styles from './ml-explorer.module.css';

/*
 * ENG-ML5a (ME3, docs/curriculum/ML5A_SVM_EXPLORER.md): the margin explorer. One dataset of two number features and two
 * classes, and up to five views of a support vector machine on it; the views share their settings. Everything is computed
 * here from the lesson's data (src/lib/ml/svm.ts). Support vectors are ringed and listed in a table, not told by colour
 * alone; an SVM gives no probabilities, so nothing here speaks of how sure it is.
 */
const VIEW_LABEL: Record<MarginView, string> = { table: '資料表', street: '自己擺一條線', boundary: '決策邊界與街', penalties: 'C 與準確率', kernels: '三種核' };
const KERNEL_LABEL: Record<Kernel['type'], string> = { linear: '線性核', poly: '多項式核', rbf: 'RBF 核' };
const GAMMAS = [0.1, 0.5, 1, 2, 5, 10];
const PLACE_LABEL: Record<SupportPlace, string> = { edge: '在街邊', inside: '在街裡', wrong: '在另一邊（分錯）' };
const UNFIT = '這組設定訓練不出分類器：可能是訓練集裡少了某一類，或這組 C、γ 讓計算沒有收斂。請換一組設定。';
const UNITS = '距離都以標準化之後的單位計算：每個特徵先減掉平均、再除以標準差。';

type Svm = Extract<ClassificationSpec['model'], { kind: 'svm' }>;
interface ViewProps { explorer: MarginExplorer; dataset: MlDataset; spec: ClassificationSpec; change: (patch: Partial<ClassificationSpec>) => void }
export function MarginExplorerView({ explorer, dataset }: { explorer: MarginExplorer; dataset: MlDataset }) {
  const [view, setView] = useState<MarginView>(explorer.views[0]), [spec, setSpec] = useState(explorer.classification);
  const props: ViewProps = { explorer, dataset, spec, change: patch => setSpec(old => ({ ...old, ...patch })) };
  return <ExplorerFrame kind="margin" {...explorer} dataset={dataset} labels={VIEW_LABEL} view={view} setView={setView} restore={() => setSpec(explorer.classification)}>
    {view === 'street' ? <StreetView {...props}/> : view === 'boundary' ? <BoundaryView {...props}/> : view === 'penalties' ? <PenaltiesView {...props}/> : <KernelsView {...props}/>}
  </ExplorerFrame>;
}

// ---- settings -----------------------------------------------------------------------------------------------------
const kernelName = (k: Kernel) => k.type === 'poly' ? `${KERNEL_LABEL.poly}（次數 ${k.degree}）` : k.type === 'rbf' ? `${KERNEL_LABEL.rbf}（γ ＝ ${k.gamma}）` : KERNEL_LABEL.linear;
const svmOf = (spec: ClassificationSpec) => spec.model as Svm;
type Field = 'kernel' | 'c' | 'shape' | 'split';
function Settings({ explorer, spec, change, fields, penalties }: ViewProps & { fields: Field[]; penalties?: number[] }) {
  const m = svmOf(spec), has = (f: Field) => fields.includes(f), set = (patch: Partial<Svm>) => change({ model: { ...m, ...patch } });
  const kernelOf = (type: Kernel['type']): Kernel => type === 'poly' ? { type, degree: 3 } : type === 'rbf' ? { type, gamma: 1 } : { type };
  const cs = penalties ?? penaltiesOf(m.kernel), c = cs.includes(m.c) ? m.c : cs[cs.length - 1];
  return <div className={styles.controls}>
    {has('kernel') && <Choose label="核函數" value={m.kernel.type} options={(Object.keys(KERNEL_LABEL) as Kernel['type'][]).map(id => ({ id, label: KERNEL_LABEL[id] }))} set={t => { const kernel = kernelOf(t as Kernel['type']), allowed = penaltiesOf(kernel); set({ kernel, c: allowed.includes(m.c) ? m.c : allowed[allowed.length - 1] }); }}/>}
    {has('c') && <Choose label="C（愈大，愈不肯讓列進到街裡）" value={String(c)} options={cs.map(v => ({ id: String(v), label: String(v) }))} set={v => set({ c: Number(v) })}/>}
    {has('shape') && m.kernel.type === 'poly' && <Choose label="多項式的次數" value={String(m.kernel.degree)} options={[2, 3].map(v => ({ id: String(v), label: String(v) }))} set={v => set({ kernel: { type: 'poly', degree: Number(v) as 2 | 3 } })}/>}
    {has('shape') && m.kernel.type === 'rbf' && <Choose label="γ（愈大，每一列影響的範圍愈小）" value={String(m.kernel.gamma)} options={[...new Set([...GAMMAS, m.kernel.gamma])].sort((a, b) => a - b).map(v => ({ id: String(v), label: String(v) }))} set={v => set({ kernel: { type: 'rbf', gamma: Number(v) } })}/>}
    {has('split') && <>
      <Choose label="測試集的比例" value={String(spec.split.test)} options={shares([0.2, 0.3, 0.4, 0.5], explorer.classification.split.test)} set={v => change({ split: { ...spec.split, test: Number(v) } })}/>
      <Seed seed={spec.split.seed} set={seed => change({ split: { ...spec.split, seed } })}/>
    </>}
  </div>;
}
const Unfit = () => <p className={styles.note} role="status">{UNFIT}</p>;
const trainedOn = (d: MlDataset, spec: ClassificationSpec) => classificationProblems(d, spec).length ? undefined : fitClassifier(d, spec);
const useMachine = (d: MlDataset, spec: ClassificationSpec) => useMemo(() => trainedOn(d, spec), [d, spec]);
const at2 = (x: number) => shownNumber(x, 2);

function Scores({ dataset, clf, caption }: { dataset: MlDataset; clf: Classifier; caption: string }) {
  return <div className={styles.tableWrap} tabIndex={0} role="region" aria-label={caption}><table className={styles.table}><caption>{caption}</caption>
    <thead><tr>{['資料', '答對', '準確率'].map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>
    <tbody>{PARTS.filter(p => clf.split[p].length).map(p => { const s = scoreClassifier(dataset, clf, p); return <tr key={p}><th scope="row">{PART_LABEL[p]}</th><td data-number>{s.correct}／{s.n}</td><td data-number>{percent(s.accuracy)}</td></tr>; })}</tbody></table></div>;
}

// ---- a line set by hand ---------------------------------------------------------------------------------------------
/** Two points (unscaled) of the line where w·u + b = t in scaled units, or of the line through two scaled points moved by `by` along its normal. */
function unscaled(s: Street, u: number, v: number) { return { x: u * s.spread[0] + s.center[0], y: v * s.spread[1] + s.center[1] }; }
function levelLine(s: Street, w: number[], b: number, t: number, x: Axis): { x: number; y: number }[] {
  const u = (v: number) => (v - s.center[0]) / s.spread[0];
  if (Math.abs(w[1]) > 1e-9 * Math.abs(w[0])) return [x.lo, x.hi].map(e => unscaled(s, u(e), (t - b - w[0] * u(e)) / w[1]));
  const at = (t - b) / w[0];
  return [unscaled(s, at, -1e3), unscaled(s, at, 1e3)];
}
/** The street (its middle and edges) around the line of heights h at the least and greatest first feature, as levels of its own w and b. */
function ownLine(s: Street, h: readonly [number, number]): { w: number[]; b: number } {
  const u1 = (s.lo - s.center[0]) / s.spread[0], u2 = (s.hi - s.center[0]) / s.spread[0], v1 = (h[0] - s.center[1]) / s.spread[1], v2 = (h[1] - s.center[1]) / s.spread[1];
  const nx = v1 - v2, ny = u2 - u1, length = Math.sqrt(nx * nx + ny * ny);
  return { w: [nx / length, ny / length], b: -(nx * u1 + ny * v1) / length };
}
function Band({ s, w, b, half, x, px, py, kind }: { s: Street; w: number[]; b: number; half: number; x: Axis; px: Place; py: Place; kind: 'own' | 'widest' }) {
  const [a1, a2] = levelLine(s, w, b, half, x), [c1, c2] = levelLine(s, w, b, -half, x), [m1, m2] = levelLine(s, w, b, 0, x), pt = (p: { x: number; y: number }) => `${near(px(p.x))},${near(py(p.y))}`;
  return <g data-street={kind}>
    {kind === 'own' && <polygon points={[a1, a2, c2, c1].map(pt).join(' ')} className={styles.street}/>}
    {[[a1, a2], [c1, c2]].map(([p, q], i) => <line key={i} x1={near(px(p.x))} y1={near(py(p.y))} x2={near(px(q.x))} y2={near(py(q.y))} className={kind === 'own' ? styles.edge : styles.ideal}/>)}
    <line x1={near(px(m1.x))} y1={near(py(m1.y))} x2={near(px(m2.x))} y2={near(py(m2.y))} className={kind === 'own' ? styles.fit : styles.ideal}/>
  </g>;
}
function StreetView({ explorer, dataset, spec }: ViewProps) {
  const s = useMemo(() => streetOf(dataset, spec.features, spec.target), [dataset, spec.features, spec.target]), [x, y] = useMemo(() => planeAxes(dataset, spec.features), [dataset, spec.features]);
  const [heights, setHeights] = useState<[number, number]>(explorer.street!), [widest, setWidest] = useState(false), cy = columnOf(dataset, spec.features[1]), cx = columnOf(dataset, spec.features[0]);
  const around = streetAt(s, heights), own = ownLine(s, heights), classes = columnOf(dataset, spec.target), to = columnIndex(dataset, spec.target);
  const at = spec.features.map(f => columnIndex(dataset, f)), rows = rowsOf(dataset), names = classes.type === 'category' ? classes.values : [];
  const step = 1 / [1, 10, 100, 1000, 1e4, 1e5, 1e6][decimalsOf(cy)], shown = (h: number) => `${shownCell(cy, h)}${cy.type === 'number' && cy.unit ? ` ${cy.unit}` : ''}`;
  const nearest = around && s.rows[around.nearest];
  return <>
    <div className={styles.controls}>
      {([0, 1] as const).map(i => <Range key={i} label={`線在${cx.label} ${shownCell(cx, i ? s.hi : s.lo)} 的高度`} shown={shown(heights[i])} min={y.lo} max={y.hi} step={step} value={heights[i]} set={v => setHeights(old => i ? [old[0], v] : [v, old[1]])}/>)}
      <label className={styles.check}><input type="checkbox" checked={widest} onChange={e => setWidest(e.target.checked)}/>顯示最寬的街</label>
    </div>
    <Plot x={x} y={y} xName={named(cx)} yName={named(cy)} label={`${names.join('、')}的散佈圖，和你擺的線${around ? `，街寬 ${at2(around.width)}` : '（沒有把兩類分開）'}；點的資料見資料表`}>{(px, py) => <>
      {around && <Band s={s} {...own} half={around.width / 2} x={x} px={px} py={py} kind="own"/>}
      {!around && <line x1={px(s.lo)} y1={py(heights[0])} x2={px(s.hi)} y2={py(heights[1])} className={styles.fit}/>}
      {widest && s.widest && <Band s={s} w={s.widest.w} b={s.widest.bias} half={1} x={x} px={px} py={py} kind="widest"/>}
      {s.rows.map(row => { const k = names.indexOf(rows[row][to] as string); return <g key={row} className={styles.point} data-series={k}>{MARKERS[k](px(rows[row][at[0]] as number), py(rows[row][at[1]] as number))}</g>; })}
      {nearest !== undefined && <circle cx={px(rows[nearest][at[0]] as number)} cy={py(rows[nearest][at[1]] as number)} r={9} className={styles.ring}/>}</>}</Plot>
    <Legend label="類別的圖例" items={names.map((name, kind) => ({ name, kind }))}/>
    <div className={styles.note} aria-live="polite">
      <p>{around ? <>這條線把兩類分開了。離它最近的是第 {nearest! + 1} 列（圈起來的點），距離 {at2(around.width / 2)}，所以街寬 <strong>{at2(around.width)}</strong>。</> : <>這條線<strong>沒有</strong>把兩類分開，或者穿過了一個點，量不出街寬。</>}</p>
      {widest && s.widest && <p>最寬的街（虛線）寬 <strong>{at2(s.widest.width)}</strong>。{around ? around.width >= s.widest.width - 0.005 ? '你的線已經和它一樣寬了。' : `你的還差 ${at2(s.widest.width - around.width)}。` : ''}</p>}
      <p>{UNITS}</p>
    </div>
  </>;
}

// ---- the plane ----------------------------------------------------------------------------------------------------
function SupportTable({ dataset, clf }: { dataset: MlDataset; clf: Classifier }) {
  const list = supportRows(clf);
  return <details className={base.details}><summary>支援向量（{list.length} 列）</summary><div className={styles.tableWrap} tabIndex={0} role="region" aria-label="支援向量"><table className={styles.table}>
    <thead><tr>{['列', ...clf.spec.features.map(f => named(columnOf(dataset, f))), '類別', '決策值 f', '位置'].map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>
    <tbody>{list.map(v => { const r = rowsOf(dataset)[v.row]; return <tr key={v.row}><th scope="row">{v.row + 1}</th>{clf.spec.features.map(f => { const c = columnOf(dataset, f); return <td key={f} data-number>{shownCell(c, r[columnIndex(dataset, f)])}</td>; })}<td>{clf.classes[v.y]}</td><td data-number>{at2(v.f)}</td><td>{PLACE_LABEL[v.place]}</td></tr>; })}</tbody></table></div></details>;
}
/** The plane with the street |f| ≤ 1 shaded and the support vectors ringed. */
function MarginPlane({ dataset, clf, label, point }: { dataset: MlDataset; clf: Classifier; label: string; point?: number[] }) {
  const [x, y] = useMemo(() => planeAxes(dataset, clf.spec.features), [dataset, clf.spec.features]), inside = useMemo(() => decisionsOf(clf, x, y).map(r => r.map(f => Math.abs(f) <= 1 ? 1 : 0)), [clf, x, y]);
  const at = clf.spec.features.map(f => columnIndex(dataset, f)), support = supportRows(clf);
  return <Plane dataset={dataset} model={clf} regions={regionsOf} label={label} over={(px, py) => <>
    <path d={regionPath(inside, 1, x, y, px, py)} className={styles.street}/>
    {support.map(v => <circle key={v.row} cx={px(rowsOf(dataset)[v.row][at[0]] as number)} cy={py(rowsOf(dataset)[v.row][at[1]] as number)} r={8} className={styles.ring}/>)}
    {point && <Star x={px(point[0])} y={py(point[1])}/>}</>}/>;
}
function BoundaryView(props: ViewProps) {
  const { explorer, dataset, spec } = props, clf = useMachine(dataset, spec), point = usePoint(dataset, spec.features, explorer.point), { columns, at } = point, m = svmOf(spec);
  const verdict = clf && classify(clf, at);
  return <>
    <Settings {...props} fields={['kernel', 'c', 'shape', 'split']}/>
    {!clf || !verdict ? <Unfit/> : <>
      <MarginPlane dataset={dataset} clf={clf} point={at} label={`${clf.classes.join('、')}的散佈圖、決策邊界與街；圈起來的是支援向量，資料見下方表格`}/>
      <p className={base.muted}>淡灰色的帶子是「街」：決策值 f 在 −1 到 1 之間的地方。圈起來的點是支援向量，只有它們決定邊界。</p>
      <Scores dataset={dataset} clf={clf} caption={`${kernelName(m.kernel)}、C ＝ ${m.c} 的分數`}/>
      <SupportTable dataset={dataset} clf={clf}/>
      <PointControls dataset={dataset} point={point}/>
      <p className={styles.note} aria-live="polite">★ 這個點（{columns.map((c, j) => `${c.label} ${shownCell(c, at[j])}`).join('、')}）的決策值 f ＝ <strong>{at2(verdict.decision!)}</strong>，{verdict.decision! > 0 ? '大於' : '不大於'} 0，所以說「<strong>{clf.classes[verdict.said]}</strong>」。{Math.abs(verdict.decision!) <= 1 ? '它在街裡。' : ''}{m.kernel.type === 'linear' ? ` 這條街寬 ${at2(marginOf(clf))}。` : ''}</p>
      <p className={base.muted}>{UNITS}支援向量機不給機率：f 的大小不是「有多確定」。</p>
    </>}
  </>;
}

// ---- C ------------------------------------------------------------------------------------------------------------
function PenaltiesView(props: ViewProps) {
  const { dataset, spec } = props, list = useMemo(() => classificationProblems(dataset, { ...spec, model: { ...svmOf(spec), c: penaltiesOf(svmOf(spec).kernel)[0] } }).length ? undefined : byPenalty(dataset, spec), [dataset, spec]);
  const parts = PARTS.filter(p => list?.[0]?.accuracy[p] !== undefined), linear = svmOf(spec).kernel.type === 'linear';
  return <>
    <Settings {...props} fields={['kernel', 'shape', 'split']}/>
    {!list ? <Unfit/> : <>
      <Plot x={{ lo: -0.5, hi: list.length - 0.5, ticks: list.map((l, i) => ({ value: i, label: String(l.c) })) }} y={axisFor(Math.min(50, 100 * low(list.flatMap(l => parts.map(p => l.accuracy[p]!)))), 100)} xName="C" yName="準確率（%）" label={`C 從 ${list[0].c} 到 ${list[list.length - 1].c} 的準確率；數字見下方表格`}>{(px, py) => <>
        {parts.map(p => <g key={p}><polyline points={polyline(list.map((l, i) => ({ x: i, y: l.accuracy[p]! * 100 })), px, py)} className={styles.series} data-series={KIND[p]}/>
          {list.map((l, i) => <g key={l.c} className={styles.point} data-series={KIND[p]}>{MARKERS[KIND[p]](px(i), py(l.accuracy[p]! * 100))}</g>)}</g>)}</>}</Plot>
      <Legend label="準確率的圖例" items={parts.map(p => ({ name: PART_LABEL[p], kind: KIND[p], line: true }))}/>
      <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="每一個 C 的結果"><table className={styles.table}><caption>{kernelName(svmOf(spec).kernel)}：每一個 C 的結果</caption>
        <thead><tr>{['C', ...parts.map(p => PART_LABEL[p]), '支援向量', ...linear ? ['街寬'] : []].map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>
        <tbody>{list.map(l => <tr key={l.c}><th scope="row">{l.c}</th>{parts.map(p => <td key={p} data-number>{percent(l.accuracy[p]!)}</td>)}<td data-number>{l.support}</td>{linear && <td data-number>{at2(l.width!)}</td>}</tr>)}</tbody></table></div>
      <p className={base.muted}>C 小，願意讓很多列進到街裡，街比較寬，支援向量比較多；C 大，盡量不讓列進街裡，街比較窄。{linear ? '街寬只有線性核量得出來。' : ''}{UNITS}</p>
    </>}
  </>;
}

// ---- three kernels ------------------------------------------------------------------------------------------------
function KernelsView(props: ViewProps) {
  const { explorer, dataset, spec, change } = props, m = svmOf(spec), [shape, setShape] = useState(explorer.kernels!), c = KERNEL_PENALTIES.includes(m.c) ? m.c : KERNEL_PENALTIES[KERNEL_PENALTIES.length - 1];
  const { degree, gamma } = shape, kernels = useMemo((): Kernel[] => [{ type: 'linear' }, { type: 'poly', degree }, { type: 'rbf', gamma }], [degree, gamma]);
  const machines = useMemo(() => kernels.map(kernel => trainedOn(dataset, { ...spec, model: { kind: 'svm', c, kernel } })), [dataset, spec, c, kernels]);
  return <>
    <div className={styles.controls}>
      <Choose label="C（三種核相同）" value={String(c)} options={KERNEL_PENALTIES.map(v => ({ id: String(v), label: String(v) }))} set={v => change({ model: { ...m, c: Number(v) } })}/>
      <Choose label="多項式的次數" value={String(shape.degree)} options={[2, 3].map(v => ({ id: String(v), label: String(v) }))} set={v => setShape(old => ({ ...old, degree: Number(v) as 2 | 3 }))}/>
      <Choose label="RBF 的 γ" value={String(shape.gamma)} options={[...new Set([...GAMMAS, shape.gamma])].sort((a, b) => a - b).map(v => ({ id: String(v), label: String(v) }))} set={v => setShape(old => ({ ...old, gamma: Number(v) }))}/>
      <Choose label="測試集的比例" value={String(spec.split.test)} options={shares([0.2, 0.3, 0.4, 0.5], explorer.classification.split.test)} set={v => change({ split: { ...spec.split, test: Number(v) } })}/>
      <Seed seed={spec.split.seed} set={seed => change({ split: { ...spec.split, seed } })}/>
    </div>
    <div className={styles.panes}>{kernels.map((kernel, i) => { const clf = machines[i]; return <figure key={kernel.type} className={styles.pane}>
      <figcaption>{kernelName(kernel)}{clf && `：測試集 ${percent(scoreClassifier(dataset, clf, 'test').accuracy)}、訓練集 ${percent(scoreClassifier(dataset, clf, 'train').accuracy)}、${clf.svm!.solution.support.length} 個支援向量`}</figcaption>
      {clf ? <MarginPlane dataset={dataset} clf={clf} label={`${kernelName(kernel)}的決策邊界與街`}/> : <Unfit/>}
    </figure>; })}</div>
    <p className={base.muted}>同一份資料、同一個 C。換一個種子，名次可能就換了：不要只看一次的準確率。</p>
  </>;
}
