'use client';

import { useId, useMemo, useState } from 'react';
import { axisFor, shownLarge, shownNumber, shownSmall, type Axis } from '@/lib/ml/chart';
import { accuracyByK, accuracyOf, bestCurve, binaryPoints, classesOf, classificationProblems, classify, classOf, confusionAt, curveLoss, fitClassifier, NOISE_DRAWS, neighborsOf, PENALTIES, positives, regionsOf, scoreClassifier, scoresOf, sigmoid, withNoise,
  type Classifier, type ClassificationSpec, type ClassifierModel, type Distance } from '@/lib/ml/classification';
import { columnOf, decimalsOf, rowsOf, shownCell, type MlColumn, type MlDataset } from '@/lib/ml/data';
import { DEFAULT_MAX_K, type ClassificationExplorer, type ClassificationView } from '@/lib/ml/lesson';
import { PARTS, type Part } from '@/lib/ml/prep';
import { median, numbers } from '@/lib/ml/stats';
import { log, roundTo } from '@/lib/ml/strict';
import { Choose, ExplorerFrame, high, KIND, Legend, low, MARKERS, named, PART_LABEL, percent, Plot, polyline, Range, Seed, shares, type Place } from './ml-parts';
import base from './curriculum.module.css';
import styles from './ml-explorer.module.css';

/*
 * ENG-ML3a (ME2, docs/curriculum/ML3A_CLASSIFICATION_EXPLORER.md): the classification explorer. One dataset and up to
 * eight views of a k-NN or logistic classifier on it; the views share their settings. Everything is computed here from
 * the lesson's data (src/lib/ml/classification.ts). A class has its own colour, marker and texture; every chart has its
 * numbers in a table.
 */
const VIEW_LABEL: Record<ClassificationView, string> = { table: '資料表', point: '分類一個點', boundary: '決策邊界', neighbors: 'k 與準確率', dimensions: '維度詛咒', sigmoid: '手動調 S 曲線', threshold: '決策門檻', loss: '交叉熵' };
const METRIC_LABEL: Record<Distance, string> = { euclidean: '歐氏距離（直線）', manhattan: '曼哈頓距離（直走加橫走）' };
const UNFIT = '這組設定訓練不出分類器：可能是訓練集裡少了某一類，或 k 比訓練集的列數還大。請換一組設定。';

interface ViewProps { explorer: ClassificationExplorer; dataset: MlDataset; spec: ClassificationSpec; change: (patch: Partial<ClassificationSpec>) => void }
export function ClassificationExplorerView({ explorer, dataset }: { explorer: ClassificationExplorer; dataset: MlDataset }) {
  const [view, setView] = useState<ClassificationView>(explorer.views[0]), [spec, setSpec] = useState(explorer.classification);
  const props: ViewProps = { explorer, dataset, spec, change: patch => setSpec(old => ({ ...old, ...patch })) };
  return <ExplorerFrame kind="classification" {...explorer} dataset={dataset} labels={VIEW_LABEL} view={view} setView={setView} restore={() => setSpec(explorer.classification)}>
    {view === 'point' ? <PointView {...props}/> : view === 'boundary' ? <BoundaryView {...props}/> : view === 'neighbors' ? <NeighborsView {...props}/> : view === 'dimensions' ? <DimensionsView {...props}/>
      : view === 'sigmoid' ? <SigmoidView {...props}/> : view === 'threshold' ? <ThresholdView {...props}/> : <LossView {...props}/>}
  </ExplorerFrame>;
}

// ---- settings -----------------------------------------------------------------------------------------------------
type Field = 'model' | 'scale' | 'test' | 'seed';
/** `model` is k and the distance for k-NN, and c for logistic regression. */
function Settings({ explorer, dataset, spec, change, fields }: ViewProps & { fields: Field[] }) {
  const { model } = spec, has = (f: Field) => fields.includes(f), set = (patch: Partial<ClassifierModel>) => change({ model: { ...model, ...patch } as ClassifierModel });
  const most = Math.min(explorer.maxK ?? DEFAULT_MAX_K, rowsOf(dataset).length);
  return <div className={styles.controls}>
    {has('model') && model.kind === 'knn' && <>
      <Range label="鄰居的數量 k" shown={String(model.k)} min={1} max={most} value={model.k} set={k => set({ k })}/>
      <Choose label="距離" value={model.metric} options={(Object.keys(METRIC_LABEL) as Distance[]).map(m => ({ id: m, label: METRIC_LABEL[m] }))} set={m => set({ metric: m as Distance })}/>
    </>}
    {has('model') && model.kind === 'logistic' && <Choose label="C（愈大，正則化愈弱）" value={String(model.c)} options={[...new Set([...PENALTIES, model.c])].sort((a, b) => a - b).map(c => ({ id: String(c), label: String(c) }))} set={c => set({ c: Number(c) })}/>}
    {has('test') && <Choose label="測試集的比例" value={String(spec.split.test)} options={shares([0.1, 0.2, 0.3, 0.4], explorer.classification.split.test)} set={v => change({ split: { ...spec.split, test: Number(v) } })}/>}
    {has('seed') && <Seed seed={spec.split.seed} set={seed => change({ split: { ...spec.split, seed } })}/>}
    {has('scale') && <label className={styles.check}><input type="checkbox" checked={spec.scale === 'standard'} onChange={e => change({ scale: e.target.checked ? 'standard' : 'none' })}/>先把特徵標準化</label>}
  </div>;
}
const Unfit = () => <p className={styles.note} role="status">{UNFIT}</p>;
const trainedOn = (d: MlDataset, spec: ClassificationSpec) => classificationProblems(d, spec).length ? undefined : fitClassifier(d, spec);
const useClassifier = (d: MlDataset, spec: ClassificationSpec) => useMemo(() => trainedOn(d, spec), [d, spec]);
const sign = (v: number) => v < 0 ? '−' : '＋';
/** 1.2 × 長度 − 3 × 寬度 ＋ 0.5 */
const sumOf = (clf: Classifier, names: string[], l: { weights: number[]; bias: number }) => `${l.weights.map((w, j) => `${j ? ` ${sign(w)} ` : w < 0 ? '−' : ''}${shownLarge(Math.abs(w), 1)} × ${names[j]}`).join('')} ${sign(l.bias)} ${shownLarge(Math.abs(l.bias), 1)}`;
const featureNames = (d: MlDataset, spec: ClassificationSpec) => spec.features.map(f => columnOf(d, f).label + (spec.scale === 'standard' ? '（標準化）' : ''));

function Scores({ dataset, clf }: { dataset: MlDataset; clf: Classifier }) {
  return <div aria-live="polite"><div className={styles.tableWrap} tabIndex={0} role="region" aria-label="分類器的分數"><table className={styles.table}><caption>分類器的分數</caption>
    <thead><tr>{['資料', '答對', '準確率', ...clf.linear ? ['平均交叉熵'] : []].map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>
    <tbody>{PARTS.filter(p => clf.split[p].length).map(p => { const s = scoreClassifier(dataset, clf, p); return <tr key={p}><th scope="row">{PART_LABEL[p]}</th><td data-number>{s.correct}／{s.n}</td><td data-number>{percent(s.accuracy)}</td>{s.loss !== undefined && <td data-number>{shownNumber(s.loss, 2)}</td>}</tr>; })}</tbody></table></div></div>;
}

// ---- the plane ----------------------------------------------------------------------------------------------------
const axes = (d: MlDataset, spec: ClassificationSpec): [Axis, Axis] => {
  const [x, y] = spec.features.map(f => { const v = numbers(d, f); return axisFor(low(v), high(v)); });
  return [x, y];
};
/** The cells of one class, each run along a row as one rectangle of a single path. */
function regionPath(grid: number[][], k: number, x: Axis, y: Axis, px: Place, py: Place): string {
  const n = grid.length, at = (a: Axis, i: number) => a.lo + (a.hi - a.lo) * i / n, out: string[] = [];
  grid.forEach((row, j) => {
    for (let i = 0; i < n; i++) if (row[i] === k) {
      const from = i;
      while (i + 1 < n && row[i + 1] === k) i++;
      out.push(`M${px(at(x, from))} ${py(at(y, j))}H${px(at(x, i + 1))}V${py(at(y, j + 1))}H${px(at(x, from))}Z`);
    }
  });
  return out.join('');
}
function Plane({ dataset, clf, label, over }: { dataset: MlDataset; clf: Classifier; label: string; over?: (px: Place, py: Place) => React.ReactNode }) {
  const id = useId(), { spec } = clf, { x, y, grid } = useMemo(() => { const [x, y] = axes(dataset, clf.spec); return { x, y, grid: regionsOf(clf, x, y) }; }, [dataset, clf]);
  const [cx, cy] = spec.features.map(f => columnOf(dataset, f)), ax = dataset.columns.indexOf(cx), ay = dataset.columns.indexOf(cy), hollow = (p: Part) => p !== 'train';
  const points = PARTS.flatMap(p => clf.split[p].map(row => ({ row, part: p, x: rowsOf(dataset)[row][ax] as number, y: rowsOf(dataset)[row][ay] as number, k: classOf(dataset, spec, row) })));
  return <>
    <Plot x={x} y={y} xName={named(cx)} yName={named(cy)} label={label}>{(px, py) => <>
      <defs>
        <pattern id={`${id}-1`} patternUnits="userSpaceOnUse" width="7" height="7"><path d="M0 7L7 0" className={styles.hatch}/></pattern>
        <pattern id={`${id}-2`} patternUnits="userSpaceOnUse" width="7" height="7"><circle cx="3.5" cy="3.5" r="1" className={styles.dots}/></pattern>
      </defs>
      {clf.classes.map((name, k) => { const path = regionPath(grid, k, x, y, px, py); return <g key={name}><path d={path} className={styles.region} data-series={k}/>{k > 0 && <path d={path} fill={`url(#${id}-${k})`}/>}</g>; })}
      {points.map(p => <g key={p.row} className={styles.point} data-series={p.k} data-hollow={hollow(p.part) || undefined}>{MARKERS[p.k](px(p.x), py(p.y))}</g>)}
      {over?.(px, py)}</>}</Plot>
    <Legend label="類別的圖例" items={clf.classes.map((name, kind) => ({ name, kind }))}/>
    <p className={base.muted}>底色是分類器在那個位置會說的類別。實心的點是訓練集，空心的點沒有用來訓練。</p>
  </>;
}

function BoundaryView(props: ViewProps) {
  const { dataset, spec } = props, clf = useClassifier(dataset, spec), names = featureNames(dataset, spec);
  return <>
    <Settings {...props} fields={['model', 'scale', 'test', 'seed']}/>
    {!clf ? <Unfit/> : <>
      <Plane dataset={dataset} clf={clf} label={`${clf.classes.join('、')}的散佈圖與決策邊界；點的資料見資料表`}/>
      <Scores dataset={dataset} clf={clf}/>
      {clf.linear && <div className={styles.note}>{clf.classes.length === 2
        ? <p>「{clf.classes[1]}」的分數 z ＝ {sumOf(clf, names, clf.linear[1])}。z 大於 0，機率就超過 50%；z ＝ 0 的地方是決策邊界。</p>
        : clf.linear.map((l, k) => <p key={k}>「{clf.classes[k]}」的分數 ＝ {sumOf(clf, names, l)}</p>)}</div>}
    </>}
  </>;
}

/** A value on a column's own grid, so that every value the table can hold can be chosen. */
const onGrid = (c: MlColumn, v: number) => roundTo(v, decimalsOf(c));
function PointView(props: ViewProps) {
  const { explorer, dataset, spec } = props, clf = useClassifier(dataset, spec), columns = spec.features.map(f => columnOf(dataset, f)), [x, y] = useMemo(() => axes(dataset, spec), [dataset, spec]);
  const [at, setAt] = useState(() => columns.map(c => onGrid(c, explorer.point?.[c.id] ?? median(numbers(dataset, c.id)))));
  const move = (j: number) => (v: number) => setAt(old => old.map((o, i) => i === j ? onGrid(columns[j], v) : o));
  const verdict = clf && classify(clf, at), near = clf && clf.spec.model.kind === 'knn' ? neighborsOf(clf, at) : undefined, scores = clf?.linear && scoresOf(clf, at);
  const cell = (row: number, j: number) => rowsOf(dataset)[row][dataset.columns.indexOf(columns[j])] as number;
  return <>
    <div className={styles.controls}>{columns.map((c, j) => { const a = [x, y][j]; return <Range key={c.id} label={`要分類的${c.label}`} shown={`${shownCell(c, at[j])}${c.type === 'number' && c.unit ? ` ${c.unit}` : ''}`} min={a.lo} max={a.hi} step={1 / [1, 10, 100, 1000, 1e4, 1e5, 1e6][decimalsOf(c)]} value={at[j]} set={move(j)}/>; })}</div>
    <Settings {...props} fields={['model', 'scale']}/>
    {!clf || !verdict ? <Unfit/> : <>
      <Plane dataset={dataset} clf={clf} label={`散佈圖上的一個新的點，被分為${clf.classes[verdict.said]}`} over={(px, py) => <>
        {near?.map(n => <line key={n.row} x1={px(at[0])} y1={py(at[1])} x2={px(cell(n.row, 0))} y2={py(cell(n.row, 1))} className={styles.link}/>)}
        <polygon points={[[0, -8], [2.5, -2.5], [8, 0], [2.5, 2.5], [0, 8], [-2.5, 2.5], [-8, 0], [-2.5, -2.5]].map(([a, b]) => `${px(at[0]) + a},${py(at[1]) + b}`).join(' ')} className={styles.target}/></>}/>
      <p className={styles.note} aria-live="polite">★ 這個點（{columns.map((c, j) => `${c.label} ${shownCell(c, at[j])}`).join('、')}）被分為<strong>{clf.classes[verdict.said]}</strong>。
        {near ? `最近的 ${near.length} 個鄰居：${clf.classes.map(name => `${name} ${near.filter(n => clf.classes[n.y] === name).length} 票`).join('、')}。` : `「${clf.classes[verdict.said]}」的機率是 ${percent(verdict.probabilities[verdict.said])}。`}</p>
      {near && <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="最近的鄰居"><table className={styles.table}><caption>最近的鄰居</caption>
        <thead><tr>{['第幾近', '列', ...columns.map(named), '類別', spec.scale === 'standard' ? '距離（標準化後）' : '距離'].map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>
        <tbody>{near.map((n, i) => <tr key={n.row}><th scope="row">{i + 1}</th><td data-number>{n.row + 1}</td>{columns.map((c, j) => <td key={c.id} data-number>{shownCell(c, cell(n.row, j))}</td>)}<td>{clf.classes[n.y]}</td><td data-number>{shownLarge(n.distance, 1)}</td></tr>)}</tbody></table></div>}
      {scores && <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="分數與機率"><table className={styles.table}><caption>{clf.classes.length === 2 ? '分數經過 sigmoid 變成機率' : '分數經過 softmax 變成機率'}</caption>
        <thead><tr>{['類別', '分數 z', '機率'].map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>
        <tbody>{clf.classes.map((name, k) => <tr key={name}><th scope="row">{name}</th><td data-number>{clf.classes.length === 2 && k === 0 ? '—' : shownLarge(scores[k], 1)}</td><td data-number>{percent(verdict.probabilities[k])}</td></tr>)}</tbody></table></div>}
    </>}
  </>;
}

// ---- k, and more dimensions -----------------------------------------------------------------------------------------
const percentAxis = (from: number): Axis => axisFor(Math.min(from * 100, 90), 100);
function NeighborsView(props: ViewProps) {
  const { explorer, dataset, spec } = props, works = useClassifier(dataset, spec), max = explorer.maxK ?? DEFAULT_MAX_K, k = spec.model.kind === 'knn' ? spec.model.k : 1;
  // The list does not depend on the k chosen, only on everything else.
  const metric = spec.model.kind === 'knn' ? spec.model.metric : 'euclidean', { split, scale, features, target } = spec;
  const list = useMemo(() => works ? accuracyByK(dataset, { split, scale, features, target, model: { kind: 'knn', k: 1, metric } }, max) : [], [works, dataset, split, scale, features, target, metric, max]);
  const parts = PARTS.filter(p => list[0]?.accuracy[p] !== undefined), now = list.find(l => l.k === k);
  return <>
    <Settings {...props} fields={['model', 'scale', 'seed']}/>
    {!now ? <Unfit/> : <>
      <Plot x={{ lo: 1, hi: list.length, ticks: list.filter(l => l.k === 1 || l.k % Math.ceil(list.length / 8) === 0).map(l => ({ value: l.k, label: String(l.k) })) }} y={percentAxis(low(list.flatMap(l => parts.map(p => l.accuracy[p]!))))} xName="鄰居的數量 k" yName="準確率（%）" label={`k 從 1 到 ${list.length} 的準確率；數字見下方表格`}>{(px, py) => <>
        <line x1={px(k)} x2={px(k)} y1={0} y2={240} className={styles.marker}/>
        {parts.map(p => <g key={p}><polyline points={polyline(list.map(l => ({ x: l.k, y: l.accuracy[p]! * 100 })), px, py)} className={styles.series} data-series={KIND[p]}/>
          {list.map(l => <g key={l.k} className={styles.point} data-series={KIND[p]}>{MARKERS[KIND[p]](px(l.k), py(l.accuracy[p]! * 100))}</g>)}</g>)}</>}</Plot>
      <Legend label="準確率的圖例" items={parts.map(p => ({ name: PART_LABEL[p], kind: KIND[p], line: true }))}/>
      <p className={styles.note} aria-live="polite">k = {k} 的準確率：{parts.map((p, i) => <span key={p}>{i ? '、' : ''}{PART_LABEL[p]} <strong>{percent(now.accuracy[p]!)}</strong></span>)}。</p>
      <details className={base.details}><summary>每一個 k 的準確率</summary><div className={styles.tableWrap}><table className={styles.table}>
        <thead><tr><th scope="col">k</th>{parts.map(p => <th key={p} scope="col">{PART_LABEL[p]}</th>)}</tr></thead>
        <tbody>{list.map(l => <tr key={l.k}><th scope="row">{l.k}</th>{parts.map(p => <td key={p} data-number>{percent(l.accuracy[p]!)}</td>)}</tr>)}</tbody></table></div></details>
    </>}
  </>;
}
function DimensionsView(props: ViewProps) {
  const { dataset, spec } = props, works = useClassifier(dataset, spec), list = useMemo(() => works ? withNoise(dataset, spec) : [], [works, dataset, spec]);
  const x: Axis = { lo: 0, hi: list.length - 1, ticks: list.map((l, i) => ({ value: i, label: String(l.extra) })) }, last = list[list.length - 1];
  return <>
    <Settings {...props} fields={['model', 'seed']}/>
    {!last ? <Unfit/> : <>
      {([['accuracy', '測試集的準確率（%）', percentAxis(low(list.map(l => l.accuracy)))], ['ratio', '最近的距離 ÷ 最遠的距離（%）', axisFor(0, 100)]] as const).map(([key, name, y]) =>
        <Plot key={key} x={x} y={y} xName="加進幾欄和答案無關的亂數" yName={name} label={`${name}：從 ${percent(list[0][key])} 到 ${percent(last[key])}；數字見下方表格`}>{(px, py) => <>
          <polyline points={polyline(list.map((l, i) => ({ x: i, y: l[key] * 100 })), px, py)} className={styles.series} data-series={0}/>
          {list.map((l, i) => <g key={i} className={styles.point} data-series={0}>{MARKERS[0](px(i), py(l[key] * 100))}</g>)}</>}</Plot>)}
      <p className={styles.note} aria-live="polite">原本 {spec.features.length} 個特徵，準確率 <strong>{percent(list[0].accuracy)}</strong>；再加 {last.extra} 欄亂數，準確率 <strong>{percent(last.accuracy)}</strong>；最近的列的距離，從最遠的列的 {percent(list[0].ratio)} 變成 {percent(last.ratio)}。</p>
      <p className={base.muted}>特徵都先標準化；亂數每次重抽，這裡是 {NOISE_DRAWS} 次的平均。</p>
      <details className={base.details}><summary>維度詛咒的數字</summary><div className={styles.tableWrap}><table className={styles.table}>
        <thead><tr>{['亂數欄數', '測試集準確率', '最近 ÷ 最遠'].map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>
        <tbody>{list.map(l => <tr key={l.extra}><th scope="row">{l.extra}</th><td data-number>{percent(l.accuracy)}</td><td data-number>{percent(l.ratio)}</td></tr>)}</tbody></table></div></details>
    </>}
  </>;
}

// ---- two classes: the curve, the threshold, the loss ----------------------------------------------------------------
const PROBABILITY: Axis = axisFor(0, 1);
function SigmoidView({ explorer, dataset, spec }: ViewProps) {
  const ranges = explorer.sigmoid!, x = columnOf(dataset, spec.features[0]), classes = classesOf(dataset, spec);
  const [weight, setWeight] = useState(ranges.weight.start), [bias, setBias] = useState(ranges.bias.start), [showBest, setShowBest] = useState(false);
  const { points, best } = useMemo(() => { const points = binaryPoints(dataset, spec.features[0], spec.target); return { points, best: bestCurve(points) }; }, [dataset, spec]), ax = axisFor(low(points.map(p => p.x)), high(points.map(p => p.x)));
  const curve = (w: number, b: number) => Array.from({ length: 81 }, (_, i) => ax.lo + (ax.hi - ax.lo) * i / 80).map(v => ({ x: v, y: sigmoid(w * v + b) }));
  const line = (w: number, b: number) => `z ＝ ${shownNumber(w, 1)} × ${x.label} ${sign(b)} ${shownNumber(Math.abs(b), 1)}`, half = weight ? -bias / weight : undefined;
  return <>
    <div className={styles.controls}>
      <Range label="權重" shown={shownNumber(weight, 2)} {...ranges.weight} value={weight} set={setWeight}/>
      <Range label="偏差" shown={shownNumber(bias, 2)} {...ranges.bias} value={bias} set={setBias}/>
      <label className={styles.check}><input type="checkbox" checked={showBest} onChange={e => setShowBest(e.target.checked)}/>顯示交叉熵最小的曲線</label>
    </div>
    <Plot x={ax} y={PROBABILITY} xName={named(x)} yName={`「${classes[1]}」的機率`} label={`${x.label}與「${classes[1]}」的機率：你調的 S 曲線，和 ${points.length} 個點；每一點的數字見下方表格`}>{(px, py) => <>
      <line x1={0} x2={320} y1={py(0.5)} y2={py(0.5)} className={styles.marker}/>
      {points.map(p => <g key={p.row} className={styles.point} data-series={p.y}>{MARKERS[p.y](px(p.x), py(p.y))}</g>)}
      <polyline points={polyline(curve(weight, bias), px, py)} className={styles.fit}/>
      {showBest && best && <polyline points={polyline(curve(best.weight, best.bias), px, py)} className={styles.ideal}/>}</>}</Plot>
    <Legend label="類別的圖例" items={classes.map((name, kind) => ({ name: `${name}（畫在 ${kind}）`, kind }))}/>
    <div className={styles.note} aria-live="polite">
      <p>你的曲線（實線）：{line(weight, bias)}，機率 ＝ sigmoid(z)；平均交叉熵 = <strong>{shownNumber(curveLoss(points, weight, bias), 2)}</strong>。{half !== undefined && half >= ax.lo && half <= ax.hi ? `機率剛好 50% 的地方：${x.label} ＝ ${shownNumber(half, decimalsOf(x))}。` : ''}</p>
      {showBest && best && <p>最好的曲線（虛線）：{line(best.weight, best.bias)}；平均交叉熵 = <strong>{shownNumber(curveLoss(points, best.weight, best.bias), 2)}</strong>。沒有別的權重和偏差比它小。</p>}
    </div>
    <details className={base.details}><summary>每一點的機率與交叉熵（{points.length} 列）</summary><div className={styles.tableWrap} data-tall><table className={styles.table}>
      <thead><tr>{['列', named(x), '真正的類別', 'z', `「${classes[1]}」的機率`, '真正那一類的機率', '交叉熵'].map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>
      <tbody>{points.map(p => { const z = weight * p.x + bias; return <tr key={p.row}><th scope="row">{p.row + 1}</th><td data-number>{shownCell(x, p.x)}</td><td>{classes[p.y]}</td><td data-number>{shownNumber(z, 1)}</td><td data-number>{shownSmall(sigmoid(z))}</td><td data-number>{shownSmall(sigmoid(p.y ? z : -z))}</td><td data-number>{shownNumber(curveLoss([p], weight, bias), 2)}</td></tr>; })}</tbody></table></div></details>
  </>;
}

const THRESHOLDS = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9];
function ThresholdView(props: ViewProps) {
  const { dataset, spec } = props, clf = useClassifier(dataset, spec), [step, setStep] = useState(50), [part, setPart] = useState<Part>('test'), threshold = step / 100;
  const list = useMemo(() => clf ? positives(dataset, clf, part) : [], [clf, dataset, part]);
  if (!clf) return <><Settings {...props} fields={['model', 'scale', 'test', 'seed']}/><Unfit/></>;
  const [no, yes] = clf.classes, c = confusionAt(list, threshold), lane = [0, 0];
  return <>
    <div className={styles.controls}>
      <Range label="決策門檻" shown={percent(threshold)} min={5} max={95} step={5} value={step} set={setStep}/>
      <Choose label="看哪一份資料" value={part} options={PARTS.filter(p => clf.split[p].length).map(p => ({ id: p, label: PART_LABEL[p] }))} set={v => setPart(v as Part)}/>
    </div>
    <Settings {...props} fields={['model', 'scale', 'test', 'seed']}/>
    <Plot x={PROBABILITY} y={{ lo: 0, hi: 2, ticks: [{ value: 0.5, label: '' }, { value: 1.5, label: '' }] }} xName={`模型說是「${yes}」的機率`} yName="" label={`${PART_LABEL[part]}每一列的機率，門檻 ${percent(threshold)}；計數見下方表格`}>{(px, py) => <>
      <line x1={px(threshold)} x2={px(threshold)} y1={0} y2={240} className={styles.fit}/>
      {list.map(q => { const at = lane[q.y]++; return <g key={q.row} className={styles.point} data-series={q.y}>{MARKERS[q.y](px(q.p), py(q.y + 0.2 + at % 7 * 0.1))}</g>; })}</>}</Plot>
    <Legend label="類別的圖例" items={clf.classes.map((name, kind) => ({ name: `真正是「${name}」${kind ? '（上半）' : '（下半）'}`, kind }))}/>
    <div aria-live="polite"><div className={styles.tableWrap} tabIndex={0} role="region" aria-label="在這個門檻的計數"><table className={styles.table}><caption>門檻 {percent(threshold)}：機率到門檻就說是「{yes}」</caption>
      <thead><tr>{['', `說是「${yes}」`, `說是「${no}」`].map((h, i) => <th key={i} scope="col">{h || '真正的類別'}</th>)}</tr></thead>
      <tbody><tr><th scope="row">{yes}</th><td data-number>{c.tp}（說對）</td><td data-number>{c.fn}（漏掉）</td></tr><tr><th scope="row">{no}</th><td data-number>{c.fp}（誤報）</td><td data-number>{c.tn}（說對）</td></tr></tbody></table></div>
      <p className={styles.note}>準確率 <strong>{percent(accuracyOf(c))}</strong>：{list.length} 列裡，誤報 <strong>{c.fp}</strong> 列、漏掉 <strong>{c.fn}</strong> 列。</p></div>
    <details className={base.details}><summary>每一個門檻的計數</summary><div className={styles.tableWrap}><table className={styles.table}>
      <thead><tr>{['門檻', '說對「' + yes + '」', '誤報', '漏掉', '說對「' + no + '」', '準確率'].map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>
      <tbody>{THRESHOLDS.map(t => { const a = confusionAt(list, t); return <tr key={t}><th scope="row">{percent(t)}</th>{[a.tp, a.fp, a.fn, a.tn].map((n, i) => <td key={i} data-number>{n}</td>)}<td data-number>{percent(accuracyOf(a))}</td></tr>; })}</tbody></table></div></details>
  </>;
}

function LossView(props: ViewProps) {
  void props;
  const [step, setStep] = useState(80), p = step / 100, grid = Array.from({ length: 99 }, (_, i) => (i + 1) / 100), TABLE = [0.01, 0.1, 0.25, 0.5, 0.75, 0.9, 0.99];
  return <>
    <div className={styles.controls}><Range label="模型給「真正那一類」的機率" shown={percent(p)} min={1} max={99} value={step} set={setStep}/></div>
    <Plot x={PROBABILITY} y={axisFor(0, 5)} xName="模型給真正那一類的機率 p" yName="損失" label="交叉熵與誤差平方隨機率的變化；數字見下方表格">{(px, py) => <>
      <line x1={px(p)} x2={px(p)} y1={0} y2={240} className={styles.marker}/>
      <polyline points={polyline(grid.map(v => ({ x: v, y: -log(v) })), px, py)} className={styles.series} data-series={0}/>
      <polyline points={polyline(grid.map(v => ({ x: v, y: (1 - v) * (1 - v) })), px, py)} className={styles.series} data-series={1}/>
      <g className={styles.point} data-series={0}>{MARKERS[0](px(p), py(-log(p)))}</g><g className={styles.point} data-series={1}>{MARKERS[1](px(p), py((1 - p) * (1 - p)))}</g></>}</Plot>
    <Legend label="損失的圖例" items={[{ name: '交叉熵 −ln p', kind: 0, line: true }, { name: '誤差平方 (1 − p)²', kind: 1, line: true }]}/>
    <p className={styles.note} aria-live="polite">p = {percent(p)}：交叉熵 <strong>{shownNumber(-log(p), 2)}</strong>，誤差平方 <strong>{shownNumber((1 - p) * (1 - p), 2)}</strong>。</p>
    <details className={base.details}><summary>幾個機率的損失</summary><div className={styles.tableWrap}><table className={styles.table}>
      <thead><tr>{['p', '交叉熵 −ln p', '誤差平方 (1 − p)²'].map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>
      <tbody>{TABLE.map(v => <tr key={v}><th scope="row">{percent(v)}</th><td data-number>{shownNumber(-log(v), 2)}</td><td data-number>{shownNumber((1 - v) * (1 - v), 2)}</td></tr>)}</tbody></table></div></details>
  </>;
}
