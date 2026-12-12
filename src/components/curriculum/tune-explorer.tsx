'use client';

import { useMemo, useState } from 'react';
import { axisFor, logAxisFor, type Axis as PlotAxis } from '@/lib/ml/chart';
import { betterBy, classAtOf, cvParts, finalScore, foldProblems, foldsOf, type CvMetric, type Fold } from '@/lib/ml/cv';
import { columnOf, type MlDataset } from '@/lib/ml/data';
import { TUNE_KS, TUNE_TRIES, tuneFolds, type TuneExplorer, type TuneView } from '@/lib/ml/lesson';
import { log10 } from '@/lib/ml/strict';
import { bestOf, bestSoFar, fitsOf, gridOf, modelWith, nested, nestedFits, randomOf, search, type Axis, type Setting, type Space, type Trial, type Value } from '@/lib/ml/tune';
import { Choose, ExplorerFrame, high, Legend, low, MARKERS, Plot, polyline, Seed, unitOf } from './ml-parts';
import base from './curriculum.module.css';
import styles from './ml-explorer.module.css';

/*
 * ENG-ML8d (ME6, docs/curriculum/ML8D_TUNING.md): choosing hyperparameters. Every candidate is trained and scored here, on
 * the lesson's data (src/lib/ml/tune.ts). The views share k, the folds' seed and the random candidates' seed.
 */
const VIEW_LABEL: Record<TuneView, string> = { grid: '網格搜尋', random: '網格與隨機', progress: '越試越多', nested: '分數可信嗎', table: '資料表' };
export const SETTING_LABEL: Record<Setting, string> = { k: 'k（鄰居數）', distance: '距離', c: 'C', gamma: 'γ', degree: '次數', alpha: '懲罰強度 α' };
const METRIC_LABEL: Record<CvMetric, string> = { accuracy: '準確率', precision: '精確率', recall: '召回率', f1: 'F1', rmse: 'RMSE', mae: 'MAE', r2: 'R²' };
const shownValue = (v: Value) => v === 'euclidean' ? '歐氏' : v === 'manhattan' ? '曼哈頓' : String(v);
const shownSet = (s: Space, values: readonly Value[]) => s.axes.map((a, i) => `${SETTING_LABEL[a.setting]} ${shownValue(values[i])}`).join('、');
const shown = (v: number | undefined) => v === undefined ? '沒有' : v.toFixed(3);
/** What a reader's own k or seed can make impossible: undefined instead of a crash. */
const attempt = <T,>(make: () => T): T | undefined => { try { return make(); } catch { return undefined; } };
const FAILED = <p className={styles.warn}>這種切法有的模型訓練不出來；換一個種子或折數。</p>;

interface Setup { k: number; seed: number; draw: number; tries: number }
interface Seen { x: TuneExplorer; d: MlDataset; at: Setup; folds: Fold[]; grid: Value[][]; score: string; pickFolds: React.ReactNode; pickDraw: React.ReactNode; pickTries: React.ReactNode }

export function TuneExplorerView({ explorer: x, dataset: d }: { explorer: TuneExplorer; dataset: MlDataset }) {
  const start: Setup = { k: x.k, seed: x.seed, draw: x.draw, tries: TUNE_TRIES[2] };
  const [view, setView] = useState<TuneView>(x.views[0]), [at, setAt] = useState(start), set = (part: Partial<Setup>) => setAt({ ...at, ...part });
  const grid = useMemo(() => gridOf(x.space), [x]);
  const folds = useMemo(() => {
    const rows = cvParts(d, x.space.model).learning, spec = tuneFolds(x.space, at.k, at.seed), classAt = classAtOf(d, x.space.model);
    return foldProblems(rows, spec, classAt).length ? [] : foldsOf(rows, spec, classAt);
  }, [x, d, at.k, at.seed]);
  const seen: Seen = { x, d, at, folds, grid, score: METRIC_LABEL[x.metric] + (x.metric === 'rmse' || x.metric === 'mae' ? unitOf(columnOf(d, x.space.model.spec.target)) : ''),
    pickFolds: <><Choose label={view === 'nested' ? '外層折數' : '折數 k'} value={String(at.k)} options={TUNE_KS.map(k => ({ id: String(k), label: String(k) }))} set={v => set({ k: Number(v) })}/><Seed label="切折的亂數種子" seed={at.seed} set={seed => set({ seed })}/></>,
    pickDraw: <Seed label="隨機抽樣的種子" seed={at.draw} set={draw => set({ draw })}/>,
    pickTries: <Choose label="隨機試幾組" value={String(at.tries)} options={TUNE_TRIES.map(n => ({ id: String(n), label: String(n) }))} set={v => set({ tries: Number(v) })}/> };
  return <ExplorerFrame kind="tune" {...x} dataset={d} labels={VIEW_LABEL} view={view} setView={setView} restore={() => setAt(start)}>
    {view === 'grid' ? <GridView {...seen}/> : view === 'random' ? <RandomView {...seen}/> : view === 'progress' ? <ProgressView {...seen}/> : <NestedView {...seen}/>}
  </ExplorerFrame>;
}
const useSearch = ({ x, d, folds }: Seen, candidates: Value[][]) => useMemo(() => attempt(() => folds.length ? search(d, x.space, candidates, folds, x.metric) : undefined), [x, d, folds, candidates]);
/** How many others are as good as the best: the first of them is taken. */
/** A name that starts in Latin letters stands off from the Chinese before it. */
const spaced = (name: string) => /^[A-Z]/.test(name) ? ` ${name}` : name;
const ties = (trials: readonly Trial[], best: number) => trials.filter((t, i) => i !== best && t.scores.mean !== undefined && Math.abs(t.scores.mean - trials[best].scores.mean!) <= 1e-9).length;

// ---- every pairing ------------------------------------------------------------------------------------------------------
function GridView(seen: Seen) {
  const { x, d, at, folds, grid, score, pickFolds } = seen, trials = useSearch(seen, grid), best = trials && bestOf(trials, x.metric);
  if (!trials || best === undefined) return <><div className={styles.controls}>{pickFolds}</div>{FAILED}</>;
  const [down, across] = x.space.axes, means = trials.flatMap(t => t.scores.mean === undefined ? [] : [t.scores.mean]), worst = betterBy(x.metric, low(means), high(means)) < 0 ? low(means) : high(means), top = trials[best], span = Math.abs(top.scores.mean! - worst) || 1, same = ties(trials, best);
  return <>
    <div className={styles.controls}>{pickFolds}</div>
    <p role="status" aria-live="polite">{grid.length} 組設定 × {folds.length} 折，加上最後一次，共訓練 <strong>{fitsOf(grid.length, folds.length)}</strong> 次。平均{spaced(score)}最好的是 <strong>{shownSet(x.space, top.values)}</strong>：{shown(top.scores.mean)} ± {shown(top.scores.sd)}。{same > 0 && `另有 ${same} 組同分，取先試的。`}</p>
    <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="每一組設定的平均分數"><table className={`${styles.table} ${styles.heat}`}>
      <caption>每一組的平均{spaced(score)}（{folds.length} 折）</caption>
      <thead><tr><th scope="col">{SETTING_LABEL[down.setting]} ＼ {SETTING_LABEL[across.setting]}</th>{across.values.map(v => <th key={String(v)} scope="col">{shownValue(v)}</th>)}</tr></thead>
      <tbody>{down.values.map((v, i) => <tr key={String(v)}><th scope="row">{shownValue(v)}</th>{across.values.map((w, j) => {
        const n = i * across.values.length + j, m = trials[n].scores.mean;
        return <td key={String(w)} data-number data-best={n === best || undefined} style={m === undefined ? undefined : { '--heat': `${Math.round(Math.abs(m - worst) / span * 45)}%` } as React.CSSProperties}>{n === best && '★ '}{shown(m)}</td>;
      })}</tr>)}</tbody>
    </table></div>
    {means.length < trials.length && <p className={styles.warn}>寫著「沒有」的設定，有的折訓練不出模型，不能勝出。</p>}
    <p className={base.muted}>藍色越濃，平均越好；粗框與 ★ 是最好的一組。每一組都用同樣的折。</p>
    <Once seen={seen} best={top} setting={`${at.k}|${at.seed}`}/>
  </>;
}
/** The test part, looked at once the settings are chosen. */
function Once({ seen: { x, d, score }, best, setting }: { seen: Seen; best: Trial; setting: string }) {
  const [looked, setLooked] = useState<string[]>([]), key = `${best.values.join()}|${setting}`, now = looked.includes(key), { learning, held } = cvParts(d, x.space.model);
  return <div className={styles.note} aria-live="polite">
    {now ? <p>用 {learning.length} 列以「{shownSet(x.space, best.values)}」重新訓練，在測試集 {held.length} 列上的{spaced(score)}是 <strong>{shown(finalScore(d, modelWith(x.space, best.values), x.metric))}</strong>；搜尋時的平均是 {shown(best.scores.mean)}。{looked.length > 1 && <> 你已經看過 {looked.length} 次測試分數：如果接著挑最好的一次，測試集就變成驗證集。</>}</p>
      : <p>測試集沒有參加搜尋。選定之後才用它評分，而且只評一次。</p>}
    {!now && <div className={base.vizControls}><button type="button" onClick={() => setLooked([...looked, key])}>用測試集評一次分</button></div>}
  </div>;
}

// ---- the same number of candidates, paired up or drawn ----------------------------------------------------------------------
/** A little beyond its last tick, so the ring around a mark on the edge is whole. */
const roomy = (a: PlotAxis): PlotAxis => ({ ...a, hi: a.hi + (a.hi - a.lo) * 0.06 });
const scaleOf = (a: Axis): { axis: PlotAxis; at: (v: Value) => number } => a.range!.scale === 'log' ? { axis: roomy(logAxisFor(a.range!.lo, a.range!.hi)), at: v => log10(v as number) } : { axis: roomy(axisFor(a.range!.lo, a.range!.hi)), at: v => v as number };
const axisName = (a: Axis) => SETTING_LABEL[a.setting] + (a.range?.scale === 'log' ? '（對數刻度）' : '');
function RandomView(seen: Seen) {
  const { x, at, grid, score, pickFolds, pickDraw } = seen, drawn = useMemo(() => randomOf(x.space, grid.length, at.draw), [x, grid, at.draw]), tried = [useSearch(seen, grid), useSearch(seen, drawn)];
  const [across, down] = x.space.axes, sx = scaleOf(across), sy = scaleOf(down), names = ['網格', '隨機'];
  const best = tried.map(t => t && bestOf(t, x.metric));
  return <>
    <div className={styles.controls}>{pickDraw}{pickFolds}</div>
    {tried.some((t, i) => !t || best[i] === undefined) ? FAILED : <>
      <Plot x={sx.axis} y={sy.axis} xName={axisName(across)} yName={axisName(down)} label={`網格與隨機各試了哪 ${grid.length} 組；數字見下方表格`}>{(px, py) => tried.map((t, way) => <g key={way} className={styles.point} data-series={way}>
        {t!.map((c, i) => { const a = px(sx.at(c.values[0])), b = py(sy.at(c.values[1])); return <g key={i}>{i === best[way] && <circle cx={a} cy={b} r={way ? 12 : 9.5} className={styles.again}/>}{MARKERS[way](a, b)}</g>; })}</g>)}</Plot>
      <Legend label="兩種搜尋的圖例" items={names.map((name, kind) => ({ name, kind }))}/>
      <p className={base.muted}>外圈是各自最好的一組。</p>
      <div aria-live="polite"><div className={styles.tableWrap} tabIndex={0} role="region" aria-label="兩種搜尋的比較"><table className={styles.table}>
        <caption>同樣試 {grid.length} 組，用同樣的折</caption>
        <thead><tr>{['搜尋', ...x.space.axes.map(a => `試了幾個${SETTING_LABEL[a.setting]}`), '最好的一組', score].map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>
        <tbody>{tried.map((t, way) => <tr key={way}><th scope="row">{names[way]}</th>{x.space.axes.map((a, i) => <td key={a.setting} data-number>{new Set(t!.map(c => c.values[i])).size}</td>)}<td>{shownSet(x.space, t![best[way]!].values)}</td><td data-number>{shown(t![best[way]!].scores.mean)}</td></tr>)}</tbody>
      </table></div></div>
      <details className={base.details}><summary>隨機抽到的每一組</summary><Tried seen={seen} trials={tried[1]!}/></details></>}
  </>;
}
const Tried = ({ seen: { x, score }, trials, so }: { seen: Seen; trials: Trial[]; so?: (number | undefined)[] }) => <div className={styles.tableWrap} data-tall={trials.length > 10 || undefined} tabIndex={0} role="region" aria-label="試過的每一組"><table className={styles.table}>
  <thead><tr>{['第幾組', ...x.space.axes.map(a => SETTING_LABEL[a.setting]), score, ...so ? ['到目前最好'] : []].map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>
  <tbody>{trials.map((t, i) => <tr key={i}><th scope="row">{i + 1}</th>{t.values.map((v, j) => <td key={j} data-number>{shownValue(v)}</td>)}<td data-number>{shown(t.scores.mean)}</td>{so && <td data-number>{shown(so[i])}</td>}</tr>)}</tbody>
</table></div>;

// ---- the best so far --------------------------------------------------------------------------------------------------------
function ProgressView(seen: Seen) {
  const { x, at, folds, score, pickFolds, pickDraw, pickTries } = seen, drawn = useMemo(() => randomOf(x.space, at.tries, at.draw), [x, at.tries, at.draw]), trials = useSearch(seen, drawn), so = trials && bestSoFar(trials, x.metric);
  const last = so?.[so.length - 1];
  if (!trials || !so || last === undefined) return <><div className={styles.controls}>{pickTries}{pickDraw}{pickFolds}</div>{FAILED}</>;
  const means = trials.flatMap(t => t.scores.mean === undefined ? [] : [t.scores.mean]), steps = so.flatMap((v, i) => v === undefined ? [] : [...i && so[i - 1] !== undefined && so[i - 1] !== v ? [{ x: i + 1, y: so[i - 1]! }] : [], { x: i + 1, y: v }]);
  return <>
    <div className={styles.controls}>{pickTries}{pickDraw}{pickFolds}</div>
    <p role="status" aria-live="polite">試了 {trials.length} 組，訓練 {fitsOf(trials.length, folds.length)} 次；最好的平均{spaced(score)}從第 1 組的 {shown(so[0])} 變成 <strong>{shown(last)}</strong>。</p>
    <Plot x={axisFor(0, trials.length)} y={axisFor(low(means), high(means))} xName="試到第幾組" yName={score} label={`每一組的平均${spaced(score)}，以及到目前為止最好的；數字見下方表格`}>{(px, py) => <>
      <g className={styles.point} data-series={1}>{trials.map((t, i) => t.scores.mean !== undefined && <g key={i}>{MARKERS[1](px(i + 1), py(t.scores.mean))}</g>)}</g>
      <polyline points={polyline(steps, px, py)} className={styles.series} data-series={0}/></>}</Plot>
    <Legend label="越試越多的圖例" items={[{ name: '到目前最好的', kind: 0, line: true }, { name: '這一組的平均', kind: 1 }]}/>
    <details className={base.details}><summary>試過的每一組</summary><Tried seen={seen} trials={trials} so={so}/></details>
  </>;
}

// ---- may the best score be believed -------------------------------------------------------------------------------------------
function NestedView(seen: Seen) {
  const { x, d, at, folds, grid, score, pickFolds } = seen, trials = useSearch(seen, grid), best = trials && bestOf(trials, x.metric);
  const own = useMemo(() => attempt(() => folds.length ? nested(d, x.space, grid, folds, tuneFolds(x.space, x.inner, at.seed), x.metric) : undefined), [x, d, folds, grid, at.seed]);
  if (!trials || best === undefined || !own) return <><div className={styles.controls}>{pickFolds}</div>{FAILED}</>;
  const top = trials[best];
  return <>
    <div className={styles.controls}>{pickFolds}</div>
    <div aria-live="polite"><div className={styles.tableWrap} tabIndex={0} role="region" aria-label="兩種估計"><table className={styles.table}>
      <caption>{grid.length} 組設定</caption>
      <thead><tr>{['做法', `平均${spaced(score)}`, '訓練次數'].map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>
      <tbody><tr><th scope="row">搜尋時最好的一組</th><td data-number>{shown(top.scores.mean)}</td><td data-number>{fitsOf(grid.length, folds.length)}</td></tr>
        <tr><th scope="row">巢狀交叉驗證</th><td data-number>{shown(own.scores.mean)}</td><td data-number>{nestedFits(grid.length, folds.length, x.inner)}</td></tr></tbody>
    </table></div></div>
    <p className={base.muted}>巢狀：外層每一折只用自己的訓練列，再切 {x.inner} 折搜尋一次，選定之後才用外層留下的列評分。</p>
    <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="每一外折選中的設定"><table className={styles.table}>
      <caption>外層每一折各自的搜尋</caption>
      <thead><tr>{['外折', ...x.space.axes.map(a => SETTING_LABEL[a.setting]), '內層最好的平均', '外層的分數'].map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>
      <tbody>{own.picks.map((p, i) => <tr key={i}><th scope="row">{i + 1}</th>{p.values.map((v, j) => <td key={j} data-number>{shownValue(v)}</td>)}<td data-number>{shown(p.inner)}</td><td data-number>{shown(p.score)}</td></tr>)}</tbody>
    </table></div>
    <Once seen={seen} best={top} setting={`${at.k}|${at.seed}`}/>
  </>;
}
