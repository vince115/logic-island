'use client';

import { useId, useMemo, useState } from 'react';
import type { Axis } from '@/lib/ml/chart';
import { classWeights, MADE_UP, resamples, smaller, type Example } from '@/lib/ml/balance';
import { classesOf, confusionAt, fitClassifier, regionsOf, type ClassificationSpec, type Confusion } from '@/lib/ml/classification';
import { classAtOf, cvParts, foldAucs, foldProblems, foldsOf, outOfFold, resampledFirst, type Fold } from '@/lib/ml/cv';
import { columnOf, type MlDataset } from '@/lib/ml/data';
import { balanceOf, type BalanceExplorer, type BalanceView, type BalanceWay } from '@/lib/ml/lesson';
import { curveOf, rateOf, type Rate } from '@/lib/ml/metrics';
import { planeAxes, regionPath } from './ml-plane';
import { Choose, ExplorerFrame, Legend, MARKERS, named, percent, Plot, polyline, Range, Seed } from './ml-parts';
import base from './curriculum.module.css';
import styles from './ml-explorer.module.css';

/*
 * ENG-ML8c (ME6, docs/curriculum/ML8C_IMBALANCE.md): two unequal classes. Every model is trained here, on the lesson's
 * data (src/lib/ml/balance.ts, cv.ts). The views share the model, the seed and the threshold.
 */
const VIEW_LABEL: Record<BalanceView, string> = { points: '訓練資料變成什麼樣', compare: '比較做法', leak: '折內或折外', table: '資料表' };
export const WAY_LABEL: Record<BalanceWay, string> = { none: '什麼都不做', weight: '類別權重', over: '過採樣', under: '欠採樣', smote: 'SMOTE' };
const RATE_LABEL: Partial<Record<Rate, string>> = { accuracy: '準確率', precision: '精確率', recall: '召回率', f1: 'F1' };
const COLUMNS: Rate[] = ['accuracy', 'precision', 'recall', 'f1'];
const UNIT: Axis = { lo: 0, hi: 1, ticks: [0, 0.2, 0.4, 0.6, 0.8, 1].map(value => ({ value, label: value.toFixed(1) })) };
const shown = (v: number | undefined) => v === undefined ? '沒有' : v.toFixed(3);

interface Setting { model: number; way: BalanceWay; seed: number; step: number }
interface Seen { explorer: BalanceExplorer; d: MlDataset; at: Setting; spec: ClassificationSpec; ways: BalanceWay[]; rows: number[]; held: number[]; folds: Fold[]; threshold: number; no: string; yes: string; pickModel: React.ReactNode; pickSeed: React.ReactNode; pickThreshold: React.ReactNode; pickWay: (ways: BalanceWay[]) => React.ReactNode }
const balanced = (x: BalanceExplorer, spec: ClassificationSpec, way: BalanceWay, seed: number): ClassificationSpec => ({ ...spec, balance: balanceOf(way, x.neighbors, seed) });

export function BalanceExplorerView({ explorer, dataset: d }: { explorer: BalanceExplorer; dataset: MlDataset }) {
  const start: Setting = { model: 0, way: explorer.ways[0], seed: explorer.seed, step: Math.round(explorer.threshold * 20) };
  const [view, setView] = useState<BalanceView>(explorer.views[0]), [own, setAt] = useState(start), set = (part: Partial<Setting>) => setAt({ ...own, ...part });
  const spec = explorer.models[own.model].classification, weighs = spec.model.kind === 'logistic', leak = view === 'leak';
  // Memoized: the views train their models again whenever this list is a new one, which a moved threshold must not cause.
  const ways = useMemo(() => explorer.ways.filter(w => w === 'weight' ? weighs && !leak : w !== 'none' || !leak), [explorer.ways, weighs, leak]);
  const at = ways.includes(own.way) ? own : { ...own, way: ways[0] }, first = explorer.models[0].classification, [no, yes] = classesOf(d, first), threshold = at.step / 20;
  const parts = useMemo(() => cvParts(d, { type: 'classification', spec: first }), [d, first]);
  const folds = useMemo(() => {
    const cut = { kind: 'stratified' as const, k: explorer.k, seed: at.seed }, classAt = classAtOf(d, { type: 'classification', spec: first });
    return foldProblems(parts.learning, cut, classAt).length ? [] : foldsOf(parts.learning, cut, classAt);
  }, [d, first, parts, explorer.k, at.seed]);
  const seen: Seen = { explorer, d, at, spec, ways, rows: parts.learning, held: parts.held, folds, threshold, no, yes,
    pickModel: explorer.models.length > 1 && <Choose label="模型" value={String(at.model)} options={explorer.models.map((m, i) => ({ id: String(i), label: m.label }))} set={v => set({ model: Number(v) })}/>,
    pickSeed: <Seed label="亂數種子" seed={at.seed} set={seed => set({ seed })}/>,
    pickThreshold: <Range label="決策門檻" shown={percent(threshold)} min={1} max={19} value={at.step} set={step => set({ step })}/>,
    pickWay: list => list.length > 1 && <Choose label="做法" value={at.way} options={list.map(w => ({ id: w, label: WAY_LABEL[w] }))} set={v => set({ way: v as BalanceWay })}/> };
  return <ExplorerFrame kind="balance" {...explorer} dataset={d} labels={VIEW_LABEL} view={view} setView={setView} restore={() => setAt(start)}>
    {view === 'points' ? <PointsView {...seen}/> : view === 'compare' ? <CompareView {...seen}/> : <LeakView {...seen}/>}
  </ExplorerFrame>;
}

// ---- what the model is trained on -------------------------------------------------------------------------------------------
function PointsView({ explorer, d, at, spec, ways, rows, no, yes, pickModel, pickSeed, pickWay }: Seen) {
  const id = useId(), how = balanced(explorer, spec, at.way, at.seed), clf = useMemo(() => fitClassifier(d, balanced(explorer, spec, at.way, at.seed), rows), [explorer, d, spec, at.way, at.seed, rows]);
  const { x, y, path } = useMemo(() => { const [x, y] = planeAxes(d, spec.features); return { x, y, path: regionsOf(clf, x, y) }; }, [d, spec.features, clf]);
  const own = useMemo(() => fitClassifier(d, { ...spec, balance: undefined, model: { kind: 'knn', k: 1, metric: 'euclidean' } }, rows).train, [d, spec, rows]);
  const place = (t: Example) => t.x.map((v, j) => v * clf.spread[j] + clf.center[j]), drawn = new Map<number, number>();
  for (const t of clf.train) if (t.row !== MADE_UP) drawn.set(t.row, (drawn.get(t.row) ?? 0) + 1);
  const made = clf.train.filter(t => t.row === MADE_UP), counts = [0, 1].map(k => clf.train.filter(t => t.y === k).length), before = [0, 1].map(k => own.filter(t => t.y === k).length), weights = how.balance?.kind === 'weight' ? classWeights(clf.train) : undefined;
  const few = [no, yes][smaller(own)], repeated = [...drawn.values()].filter(n => n > 1).length, [cx, cy] = spec.features.map(f => columnOf(d, f));
  return <>
    <div className={styles.controls}>{pickModel}{pickWay(ways)}{resamples(how.balance) && pickSeed}</div>
    <p role="status" aria-live="polite">{WAY_LABEL[at.way]}：訓練資料有「{no}」<strong>{counts[0]}</strong> 列、「{yes}」<strong>{counts[1]}</strong> 列{counts[0] + counts[1] !== before[0] + before[1] && `（原本 ${before[0]} 與 ${before[1]}）`}。
      {weights && `猜錯一列「${no}」算 ${weights[0].toFixed(3)} 次，猜錯一列「${yes}」算 ${weights[1].toFixed(3)} 次。`}{at.way === 'over' && `「${few}」有 ${repeated} 列被重複使用。`}{at.way === 'under' && `丟掉了 ${own.length - drawn.size} 列。`}{made.length > 0 && `其中 ${made.length} 列是編出來的。`}</p>
    <Plot x={x} y={y} xName={named(cx)} yName={named(cy)} label={`${WAY_LABEL[at.way]}之後的訓練資料與決策邊界；列數見上方文字`}>{(px, py) => <>
      <defs><pattern id={id} patternUnits="userSpaceOnUse" width="7" height="7"><path d="M0 7L7 0" className={styles.hatch}/></pattern></defs>
      {[0, 1].map(k => { const area = regionPath(path, k, x, y, px, py); return <g key={k}><path d={area} className={styles.region} data-series={k}/>{k > 0 && <path d={area} fill={`url(#${id})`}/>}</g>; })}
      {own.map(t => { const [a, b] = place({ ...t }), n = drawn.get(t.row) ?? 0; return <g key={t.row} className={n ? styles.point : styles.leftOut} data-series={t.y}>{MARKERS[t.y](px(a), py(b))}{n > 1 && <circle cx={px(a)} cy={py(b)} r={5 + 1.5 * Math.min(n, 6)} className={styles.again}/>}</g>; })}
      {made.map((t, i) => { const [a, b] = place(t); return <g key={`m${i}`} className={styles.point} data-series={t.y} data-hollow>{MARKERS[t.y](px(a), py(b))}</g>; })}</>}</Plot>
    <Legend label="類別的圖例" items={[no, yes].map((name, kind) => ({ name, kind }))}/>
    <p className={base.muted}>底色是模型在那個位置會說的類別（門檻 50%）。{at.way === 'over' && '外圈越大，這一列被抽到越多次。'}{at.way === 'under' && '淡的空心點是被丟掉的列。'}{at.way === 'smote' && `空心的點是編出來的：每一點都在兩列「${few}」的連線上。`}</p>
  </>;
}

// ---- the ways side by side ----------------------------------------------------------------------------------------------------
const Counts = ({ c }: { c: Confusion }) => <>{(['tp', 'fp', 'fn'] as const).map(k => <td key={k} data-number>{c[k]}</td>)}</>;
const Rates = ({ c }: { c: Confusion }) => <>{COLUMNS.map(r => <td key={r} data-number>{shown(rateOf(c, r))}</td>)}</>;
function CompareView({ explorer, d, at, spec, ways, rows, folds, threshold, yes, pickModel, pickSeed, pickThreshold }: Seen) {
  const answers = useMemo(() => ways.map(way => { const scored = outOfFold(d, balanced(explorer, spec, way, at.seed), folds); return { way, scored, auc: foldAucs(folds, scored).mean }; }), [explorer, d, spec, ways, at.seed, folds]);
  const base0 = answers.find(a => a.way === 'none') ?? answers[0], line = curveOf(base0.scored).slice(1).map(p => ({ x: rateOf(p, 'recall') ?? 0, y: rateOf(p, 'precision') ?? 0 })), now = answers.map(a => ({ ...a, c: confusionAt(a.scored, threshold) }));
  const total = now[0].c.tp + now[0].c.fn;
  if (!folds.length) return <><div className={styles.controls}>{pickModel}{pickSeed}</div><p className={styles.warn}>這些資料不夠切成 {explorer.k} 折。</p></>;
  return <>
    <div className={styles.controls}>{pickModel}{pickThreshold}{pickSeed}</div>
    <Plot x={UNIT} y={UNIT} xName="召回率" yName="精確率" label={`門檻 ${percent(threshold)} 時，每一種做法的召回率與精確率；數字見下方表格`}>{(px, py) => <>
      <polyline points={polyline(line, px, py)} className={styles.series} data-series={0}/>
      {now.map((a, i) => { const p = rateOf(a.c, 'precision'), r = rateOf(a.c, 'recall'); return p !== undefined && r !== undefined && <g key={a.way} className={styles.point} data-series={i}>{MARKERS[i](px(r), py(p))}</g>; })}</>}</Plot>
    <Legend label="做法的圖例" items={now.map((a, kind) => ({ name: WAY_LABEL[a.way], kind }))}/>
    <p className={base.muted}>線是「{WAY_LABEL[base0.way]}」的模型只移動門檻時走過的地方，點是每一種做法在目前門檻的位置。</p>
    <div aria-live="polite"><div className={styles.tableWrap} tabIndex={0} role="region" aria-label="每一種做法的分數"><table className={styles.table}>
      <caption>門檻 {percent(threshold)}；{rows.length} 列各由沒看過它的模型回答一次，其中「{yes}」{total} 列</caption>
      <thead><tr>{['做法', '抓到', '誤報', '漏掉', ...COLUMNS.map(r => RATE_LABEL[r]!), 'AUC'].map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>
      <tbody>{now.map(a => <tr key={a.way}><th scope="row">{WAY_LABEL[a.way]}</th><Counts c={a.c}/><Rates c={a.c}/><td data-number>{shown(a.auc)}</td></tr>)}</tbody>
    </table></div></div>
    <p className={base.muted}>重抽樣與權重都只用在每一折的訓練資料。AUC 是各折的平均，只看誰排在前面，不受門檻影響。</p>
  </>;
}

// ---- inside the folds or before them --------------------------------------------------------------------------------------------
function LeakView({ explorer, d, at, spec, ways, rows, held, folds, threshold, yes, pickModel, pickSeed, pickThreshold, pickWay }: Seen) {
  const { inside, early, test } = useMemo(() => { const how = balanced(explorer, spec, at.way, at.seed); return { inside: outOfFold(d, how, folds), early: folds.length ? resampledFirst(d, how, rows, explorer.k, at.seed) : { scored: [], seen: 0 }, test: outOfFold(d, how, [{ train: rows, test: held }]) }; }, [explorer, d, spec, at.way, at.seed, folds, rows, held]);
  const lines = [{ name: '先重抽樣，再切折', list: early.scored }, { name: '切折之後，只重抽訓練資料', list: inside }, { name: '測試集', list: test }];
  if (!folds.length) return <><div className={styles.controls}>{pickModel}{pickSeed}</div><p className={styles.warn}>這些資料不夠切成 {explorer.k} 折。</p></>;
  return <>
    <div className={styles.controls}>{pickModel}{pickWay(ways)}{pickThreshold}{pickSeed}</div>
    <p role="status" aria-live="polite">先重抽樣再切折：評分的 {early.scored.length} 列裡，有 <strong>{early.seen}</strong> 列的{at.way === 'smote' ? '原始資料' : '同一列'}也出現在訓練資料裡。</p>
    <div aria-live="polite"><div className={styles.tableWrap} tabIndex={0} role="region" aria-label="折內與折外的分數"><table className={styles.table}>
      <caption>{WAY_LABEL[at.way]}，門檻 {percent(threshold)}</caption>
      <thead><tr>{['評分的方式', '評分的列', `其中「${yes}」`, ...COLUMNS.map(r => RATE_LABEL[r]!)].map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>
      <tbody>{lines.map(l => <tr key={l.name}><th scope="row">{l.name}</th><td data-number>{l.list.length}</td><td data-number>{l.list.filter(s => s.y === 1).length}</td><Rates c={confusionAt(l.list, threshold)}/></tr>)}</tbody>
    </table></div></div>
    <p className={base.muted}>測試集從頭到尾沒有重抽樣，保持原來的比例；評分的模型用其他 {rows.length} 列重抽樣之後訓練。</p>
  </>;
}
