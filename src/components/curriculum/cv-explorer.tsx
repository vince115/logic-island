'use client';

import { useMemo, useState } from 'react';
import { axisFor, type Axis } from '@/lib/ml/chart';
import { classesOf } from '@/lib/ml/classification';
import { betterBy, classAtOf, finalScore, foldProblems, foldsOf, metricsFor, cvParts, summary, tryFolds, type CvMetric, type Fold } from '@/lib/ml/cv';
import { columnIndex, columnOf, rowsOf, type MlDataset } from '@/lib/ml/data';
import { CV_KS, cutSpec, type CvCut, type CvExplorer, type CvView } from '@/lib/ml/lesson';
import { Choose, ExplorerFrame, high, Legend, low, MARKERS, Plot, Seed, unitOf, W } from './ml-parts';
import base from './curriculum.module.css';
import styles from './ml-explorer.module.css';

/*
 * ENG-ML8b (ME6, docs/curriculum/ML8B_CROSS_VALIDATION.md): cross-validation. The folds are cut and every model is trained
 * here, on the lesson's data (src/lib/ml/cv.ts). The views share the cut, k, the shuffle's seed and the score.
 */
const VIEW_LABEL: Record<CvView, string> = { folds: '怎麼切', scores: '每一折的分數', seeds: '換種子看看', compare: '比較模型', table: '資料表' };
const CUT_LABEL: Record<CvCut, string> = { 'in-order': 'K 折，照資料順序', shuffled: 'K 折，先打散', stratified: '分層 K 折，先打散', loo: '留一法', time: '時間序列切分' };
const METRIC_LABEL: Record<CvMetric, string> = { accuracy: '準確率', precision: '精確率', recall: '召回率', f1: 'F1', rmse: 'RMSE', mae: 'MAE', r2: 'R²' };
const shuffles = (cut: CvCut) => cut === 'shuffled' || cut === 'stratified';
const shown = (v: number | undefined) => v === undefined ? '沒有' : v.toFixed(3);
/** How many shuffles the seeds view tries, from the seed on. */
export const CV_SEEDS = 20;
const SHOWN_FOLDS = 10;

interface Setting { cut: CvCut; k: number; seed: number; metric: CvMetric; model: number }
interface Seen { explorer: CvExplorer; d: MlDataset; at: Setting; parts: { held: number[]; learning: number[] }; folds: Fold[]; score: string; controls: React.ReactNode; pickModel: React.ReactNode; pickMetric: React.ReactNode }

export function CvExplorerView({ explorer, dataset: d }: { explorer: CvExplorer; dataset: MlDataset }) {
  const start: Setting = { cut: explorer.cuts[0], k: explorer.k, seed: explorer.seed, metric: explorer.metric, model: 0 };
  const [view, setView] = useState<CvView>(explorer.views[0]), [own, setAt] = useState(start);
  // The seeds view is about shuffling, so there it takes the first cut that shuffles.
  const cuts = view === 'seeds' ? explorer.cuts.filter(shuffles) : explorer.cuts, at = cuts.includes(own.cut) ? own : { ...own, cut: cuts[0] };
  const first = explorer.models[0].model, parts = useMemo(() => cvParts(d, first, explorer.time), [d, first, explorer.time]), folds = useFolds(d, explorer, parts.learning, at);
  const set = (part: Partial<Setting>) => setAt({ ...at, ...part }), unit = unitOf(columnOf(d, first.spec.target));
  const seen: Seen = { explorer, d, at, parts, folds, score: METRIC_LABEL[at.metric] + (at.metric === 'rmse' || at.metric === 'mae' ? unit : ''),
    controls: <>
      {cuts.length > 1 && <Choose label="切法" value={at.cut} options={cuts.map(c => ({ id: c, label: CUT_LABEL[c] }))} set={v => set({ cut: v as CvCut })}/>}
      {at.cut !== 'loo' && <Choose label="折數 k" value={String(at.k)} options={CV_KS.map(k => ({ id: String(k), label: String(k) }))} set={v => set({ k: Number(v) })}/>}
      {shuffles(at.cut) && <Seed label="打散的亂數種子" seed={at.seed} set={seed => set({ seed })}/>}</>,
    pickModel: explorer.models.length > 1 && <Choose label="模型" value={String(at.model)} options={explorer.models.map((m, i) => ({ id: String(i), label: m.label }))} set={v => set({ model: Number(v) })}/>,
    pickMetric: <Choose label="分數" value={at.metric} options={metricsFor(first).map(m => ({ id: m, label: METRIC_LABEL[m] }))} set={v => set({ metric: v as CvMetric })}/> };
  return <ExplorerFrame kind="cv" {...explorer} dataset={d} labels={VIEW_LABEL} view={view} setView={setView} restore={() => setAt(start)}>
    {view === 'folds' ? <FoldsView {...seen}/> : view === 'scores' ? <ScoresView {...seen}/> : view === 'seeds' ? <SeedsView {...seen}/> : <CompareView {...seen}/>}
  </ExplorerFrame>;
}
function cutFolds(d: MlDataset, explorer: CvExplorer, rows: readonly number[], cut: CvCut, k: number, seed: number): Fold[] {
  const spec = cutSpec(cut, k, seed), classAt = classAtOf(d, explorer.models[0].model);
  return foldProblems(rows, spec, classAt).length ? [] : foldsOf(rows, spec, classAt);
}
const useFolds = (d: MlDataset, explorer: CvExplorer, rows: number[], { cut, k, seed }: Setting) => useMemo(() => cutFolds(d, explorer, rows, cut, k, seed), [d, explorer, rows, cut, k, seed]);
const useScores = ({ explorer, d, at, parts, folds }: Seen) => useMemo(() => tryFolds(d, explorer.models[at.model].model, folds, parts.learning, at.metric), [explorer, d, at.model, at.metric, parts, folds]);
const meanOf = (s: { mean?: number; sd?: number }) => s.mean === undefined ? '沒有（有的折算不出分數）' : `${s.mean.toFixed(3)} ± ${s.sd!.toFixed(3)}`;

// ---- which rows are where ---------------------------------------------------------------------------------------------
const SMALL = (n: number) => Math.round(n * 100) / 100;
/** One path of a block for each run of neighbouring places. */
function blocks(places: readonly number[], x: (place: number) => number, y: number, height: number): string {
  const sorted = [...places].sort((a, b) => a - b), runs: [number, number][] = [];
  for (const p of sorted) { const last = runs[runs.length - 1]; if (last && last[1] === p) last[1] = p + 1; else runs.push([p, p + 1]); }
  return runs.map(([a, b]) => `M${SMALL(x(a))} ${y}H${SMALL(x(b))}V${y + height}H${SMALL(x(a))}z`).join('');
}
function FoldsView({ explorer, d, at, parts, folds, controls }: Seen) {
  const { learning, held } = parts, m = explorer.models[0].model, classAt = classAtOf(d, m), classes = m.type === 'classification' ? classesOf(d, m.spec) : [], yes = classes.length === 2 ? classes[1] : undefined;
  const all = learning.length + held.length, L = 34, R = W - 8, x = (place: number) => L + place / all * (R - L), place = new Map(learning.map((r, i) => [r, i])), strip = 14, gap = 8, T = 22;
  const drawn = folds.slice(0, SHOWN_FOLDS), H = T + drawn.length * (strip + gap) + 18, positive = (rows: readonly number[]) => rows.filter(r => classAt?.(r) === 1);
  const time = explorer.time === undefined ? undefined : columnOf(d, explorer.time), j = explorer.time === undefined ? -1 : columnIndex(d, explorer.time);
  const span = (rows: readonly number[]) => `${rowsOf(d)[rows[0]][j]}–${rowsOf(d)[rows[rows.length - 1]][j]}`;
  return <>
    <div className={styles.controls}>{controls}</div>
    <p role="status" aria-live="polite">{folds.length ? <>{learning.length} 列切成 {folds.length} 折，模型要訓練 <strong>{folds.length}</strong> 次。測試集 {held.length} 列{time ? `（${time.label} ${span(held)}）` : ''}不參與。</> : '這些資料不夠切成這麼多折。'}</p>
    {folds.length > 0 && <>
      <svg className={styles.chart} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${CUT_LABEL[at.cut]}：每一折拿哪些列評分；列數見下方表格`}>
        <text x={L} y={14} className={styles.tick}>{time ? `${time.label}（由早到晚）` : '資料的列（由上到下）'}</text>
        <text x={R} y={14} textAnchor="end" className={styles.tick}>測試集</text>
        {drawn.map((f, i) => { const y = T + i * (strip + gap); return <g key={i}>
          <text x={L - 5} y={y + 11} textAnchor="end" className={styles.tick}>{i + 1}</text>
          <path d={blocks(f.train.map(r => place.get(r)!), x, y + 4, strip - 8)} className={styles.foldTrain}/>
          <path d={blocks(f.test.map(r => place.get(r)!), x, y, strip)} className={styles.foldTest}/>
          {yes && <path d={positive(f.test).map(r => `M${SMALL(x(place.get(r)! + 0.5))} ${y - 3}V${y + strip + 3}`).join('')} className={styles.foldClass}/>}
          <rect x={SMALL(x(learning.length) + 2)} y={y + 1} width={SMALL(R - x(learning.length) - 2)} height={strip - 2} className={styles.foldHeld}/>
        </g>; })}
        <text x={L} y={H - 5} className={styles.tick}>{folds.length > SHOWN_FOLDS ? `左邊是第幾折；只畫前 ${SHOWN_FOLDS} 折` : '左邊是第幾折'}</text>
      </svg>
      <p className={base.muted}>橘色高塊是這一折拿來評分的列，藍色細帶是拿來訓練的列，虛線框是先留起來的測試集。{yes && <>上下都超出高塊的細直線是評分的列裡的「{yes}」。</>}{at.cut === 'time' && '沒有畫的是還沒發生的資料：這一折不能用。'}</p>
      <div className={styles.tableWrap} data-tall={folds.length > SHOWN_FOLDS || undefined} tabIndex={0} role="region" aria-label="每一折的列數"><table className={styles.table}>
        <thead><tr>{['折', '訓練', '評分', ...yes ? [`評分的列裡「${yes}」`] : [], ...time ? [`訓練用的${time.label}`, `評分用的${time.label}`] : []].map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>
        <tbody>{folds.map((f, i) => <tr key={i}><th scope="row">{i + 1}</th><td data-number>{f.train.length}</td><td data-number>{f.test.length}</td>{yes && <td data-number>{positive(f.test).length}</td>}{time && <><td>{at.cut === 'shuffled' ? '散在各處' : at.cut === 'time' ? span(f.train) : '其餘各段'}</td><td>{at.cut === 'shuffled' ? '散在各處' : span(f.test)}</td></>}</tr>)}</tbody>
      </table></div></>}
  </>;
}

// ---- the scores of the folds --------------------------------------------------------------------------------------------
/** An axis in whole numbers from 1, at most eight of them labelled. */
const counting = (n: number): Axis => { const every = Math.ceil(n / 8); return { lo: 0.5, hi: n + 0.5, ticks: Array.from({ length: n }, (_, i) => i + 1).filter(i => (i - 1) % every === 0).map(value => ({ value, label: String(value) })) }; };
const around = (values: number[]) => axisFor(low(values), high(values));
const Unscored = ({ untrained, scores }: { untrained: number[]; scores: (number | undefined)[] }) => {
  const none = scores.flatMap((v, i) => v === undefined && !untrained.includes(i) ? [i + 1] : []);
  return <>{untrained.length > 0 && <p className={styles.warn}>第 {untrained.map(i => i + 1).join('、')} 折訓練不出模型：訓練的列太少，或少了其中一類。</p>}
    {none.length > 0 && <p className={styles.warn}>第 {none.join('、')} 折沒有分數：算式的分母是 0，或只有一列算不出 R²。</p>}</>;
};
function ScoresView(seen: Seen) {
  const { explorer, at, folds, score, controls, pickModel, pickMetric } = seen, s = useScores(seen), known = s.folds.filter(v => v !== undefined), y = around(known.length ? known : [0, 1]);
  return <>
    <div className={styles.controls}>{pickModel}{controls}{pickMetric}</div>
    <p role="status" aria-live="polite">{explorer.models[at.model].label}，{folds.length} 折的{score}：平均 ± 標準差 ＝ <strong>{meanOf(s)}</strong></p>
    <Unscored untrained={s.untrained} scores={s.folds}/>
    {known.length > 0 && <Plot x={counting(folds.length)} y={y} xName="第幾折" yName={score} label={`每一折的${score}；數字見下方表格`}>{(px, py) => <>
      {s.mean !== undefined && <line x1={0} x2={W} y1={py(s.mean)} y2={py(s.mean)} className={styles.marker}/>}
      {s.folds.map((v, i) => v !== undefined && <g key={i} className={styles.point} data-series={0}>{MARKERS[0](px(i + 1), py(v))}</g>)}</>}</Plot>}
    <p className={base.muted}>虛線是平均。標準差是各折分數離平均的典型距離，除以折數（NumPy 的 <code>std()</code> 也是）。</p>
    <details className={base.details}><summary>每一折的數字</summary><div className={styles.tableWrap} data-tall={folds.length > SHOWN_FOLDS || undefined} tabIndex={0} role="region" aria-label="每一折的分數"><table className={styles.table}>
      <thead><tr>{['折', '訓練', '評分', score].map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>
      <tbody>{folds.map((f, i) => <tr key={i}><th scope="row">{i + 1}</th><td data-number>{f.train.length}</td><td data-number>{f.test.length}</td><td data-number>{shown(s.folds[i])}</td></tr>)}</tbody>
    </table></div></details>
  </>;
}

// ---- one split against the mean of the folds ------------------------------------------------------------------------------
function SeedsView({ explorer, d, at, parts, score, controls, pickModel, pickMetric }: Seen) {
  const { cut, k, seed, metric } = at, m = explorer.models[at.model].model;
  const tries = useMemo(() => Array.from({ length: CV_SEEDS }, (_, i) => {
    const s = (seed + i) % 4294967296, folds = cutFolds(d, explorer, parts.learning, cut, k, s), scores = tryFolds(d, m, folds, parts.learning, metric);
    return { seed: s, one: scores.folds[0], mean: scores.mean };
  }), [d, explorer, parts, m, cut, k, seed, metric]);
  const lists = [['one', '只切一次'], ['mean', `${k} 折平均`]] as const, of = (key: 'one' | 'mean') => tries.flatMap(t => t[key] === undefined ? [] : [t[key]!]), every = [...of('one'), ...of('mean')];
  const spread = (key: 'one' | 'mean') => { const v = of(key), s = summary(v); return v.length ? [low(v).toFixed(3), high(v).toFixed(3), s.sd!.toFixed(3)] : ['沒有', '沒有', '沒有']; };
  return <>
    <div className={styles.controls}>{pickModel}{controls}{pickMetric}</div>
    {every.length > 0 && <Plot x={around(every)} y={{ lo: 0.5, hi: 2.5, ticks: [{ value: 2, label: '一次' }, { value: 1, label: '平均' }] }} xName={score} yName="" label={`${CV_SEEDS} 個種子下，只切一次與 ${k} 折平均的${score}；數字見下方表格`}>{(px, py) => lists.map(([key], lane) => <g key={key} className={styles.point} data-series={lane ? 0 : 1}>
      {tries.map((t, i) => t[key] !== undefined && <g key={t.seed}>{MARKERS[lane ? 0 : 1](px(t[key]!), py(lane ? 1 : 2) + (i % 5 - 2) * 9)}</g>)}</g>)}</Plot>}
    <Legend label="換種子的圖例" items={[{ name: `只切一次：拿第 1 折當驗證集`, kind: 1 }, { name: `${k} 折的平均`, kind: 0 }]}/>
    <div aria-live="polite"><div className={styles.tableWrap} tabIndex={0} role="region" aria-label="分數晃動多少"><table className={styles.table}>
      <caption>{explorer.models[at.model].label}，{CV_SEEDS} 個種子（{tries[0].seed} 到 {tries[CV_SEEDS - 1].seed}）的{score}</caption>
      <thead><tr>{['做法', '最低', '最高', '標準差'].map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>
      <tbody>{lists.map(([key, name]) => <tr key={key}><th scope="row">{name}</th>{spread(key).map((v, i) => <td key={i} data-number>{v}</td>)}</tr>)}</tbody>
    </table></div></div>
    {every.length < 2 * CV_SEEDS && <p className={styles.warn}>有的種子算不出分數，沒有算進來。</p>}
    <details className={base.details}><summary>每一個種子</summary><div className={styles.tableWrap} data-tall tabIndex={0} role="region" aria-label="每一個種子的分數"><table className={styles.table}>
      <thead><tr>{['種子', ...lists.map(l => l[1])].map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>
      <tbody>{tries.map(t => <tr key={t.seed}><th scope="row">{t.seed}</th><td data-number>{shown(t.one)}</td><td data-number>{shown(t.mean)}</td></tr>)}</tbody>
    </table></div></details>
  </>;
}

// ---- the models on the same folds -----------------------------------------------------------------------------------------
function CompareView({ explorer, d, at, parts, folds, score, controls, pickMetric }: Seen) {
  const { metric } = at, scores = useMemo(() => explorer.models.map(m => tryFolds(d, m.model, folds, parts.learning, metric)), [explorer, d, folds, parts, metric]);
  const [looked, setLooked] = useState<string[]>([]);
  const ranked = scores.flatMap((s, i) => s.mean === undefined ? [] : [{ i, mean: s.mean }]).sort((a, b) => betterBy(metric, b.mean, a.mean) || a.i - b.i), best = ranked[0];
  const ends = scores.flatMap(s => s.mean === undefined ? [] : [s.mean - s.sd!, s.mean + s.sd!]), untrained = scores.flatMap((s, i) => s.mean === undefined ? [i + 1] : []);
  const key = best && `${best.i}|${at.cut}|${at.k}|${at.seed}|${metric}`, seenNow = !!key && looked.includes(key), test = seenNow ? finalScore(d, explorer.models[best.i].model, metric, explorer.time) : undefined;
  return <>
    <div className={styles.controls}>{controls}{pickMetric}</div>
    <p role="status" aria-live="polite">{best ? <>{CUT_LABEL[at.cut]}：平均{score}最好的是 <strong>{explorer.models[best.i].label}</strong>，{meanOf(scores[best.i])}。</> : '沒有一個模型每一折都有分數。'}</p>
    {best && <Plot x={counting(explorer.models.length)} y={around(ends)} xName="模型的編號（見下表）" yName={score} label={`每個模型的平均${score}，線段是加減一個標準差；數字見下方表格`}>{(px, py) => scores.map((s, i) => s.mean !== undefined && <g key={i}>
      <line x1={px(i + 1)} x2={px(i + 1)} y1={py(s.mean - s.sd!)} y2={py(s.mean + s.sd!)} className={styles.whisker}/>
      <g className={styles.point} data-series={i === best.i ? 1 : 0}>{MARKERS[i === best.i ? 1 : 0](px(i + 1), py(s.mean))}</g></g>)}</Plot>}
    <Legend label="比較的圖例" items={[{ name: '平均（線段是 ± 標準差）', kind: 0 }, { name: '平均最好', kind: 1 }]}/>
    <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="每個模型的分數"><table className={styles.table}>
      <caption>每個模型都用同樣的 {folds.length} 折</caption>
      <thead><tr>{['編號', '模型', '平均', '標準差'].map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>
      <tbody>{scores.map((s, i) => <tr key={i} data-best={i === best?.i || undefined}><td data-number>{i + 1}</td><th scope="row">{explorer.models[i].label}</th><td data-number>{shown(s.mean)}</td><td data-number>{shown(s.sd)}</td></tr>)}</tbody>
    </table></div>
    {untrained.length > 0 && <p className={styles.warn}>編號 {untrained.join('、')} 有的折算不出分數，所以沒有平均。</p>}
    {best && <div className={styles.note} aria-live="polite">
      {seenNow ? <p>用 {parts.learning.length} 列重新訓練「{explorer.models[best.i].label}」，在測試集 {parts.held.length} 列上的{score}是 <strong>{shown(test)}</strong>。{looked.length > 1 && <> 你已經看過 {looked.length} 種設定的測試分數：如果接著挑分數最好的那一種，測試集就變成驗證集，這個分數也不再能代表沒看過的資料。</>}</p>
        : <p>選定之後，才用先留起來的測試集評分，而且只評一次。</p>}
      {!seenNow && <div className={base.vizControls}><button type="button" onClick={() => setLooked([...looked, key!])}>用測試集評一次分</button></div>}
    </div>}
  </>;
}
