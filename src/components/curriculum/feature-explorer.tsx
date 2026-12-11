'use client';

import { useMemo, useState } from 'react';
import { axisFor, shownLarge, shownNumber } from '@/lib/ml/chart';
import { columnIndex, columnOf, decimalsOf, rowsOf, type MlColumn, type MlDataset } from '@/lib/ml/data';
import { bestStep, binName, derive, featureProblems, filterRanking, forwardPath, type Derived, type FeatureSet, type FeatureStep } from '@/lib/ml/features';
import { SELECTION_ALPHAS, SMOOTHINGS, type FeatureExplorer, type FeatureView } from '@/lib/ml/lesson';
import { PARTS, type Part } from '@/lib/ml/prep';
import { fitRegression, predictWith, regressionProblems, scorePart, type Fit, type RegressionScore, type RegressionSpec } from '@/lib/ml/regression';
import { Choose, ExplorerFrame, high, KIND, low, MARKERS, named, near, PART_LABEL, Plot, polyline, Range, W } from './ml-parts';
import base from './curriculum.module.css';
import styles from './ml-explorer.module.css';

/*
 * ENG-ML6a (ME4, docs/curriculum/ML6A_FEATURE_EXPLORER.md): the feature explorer. A table, the feature set the lesson
 * adds to it, and five views of what the new columns do for a linear regression. Everything is computed here from the
 * lesson's data (src/lib/ml/features.ts); each view keeps its own settings, and "restore" brings back the lesson's.
 */
const VIEW_LABEL: Record<FeatureView, string> = { table: '資料表', compare: '比較特徵組合', bins: '分箱', encoding: '目標編碼', selection: '特徵選擇' };
const METHOD_LABEL = { width: '等寬（每組的範圍一樣大）', quantile: '等量（每組的列數差不多）' } as const;
const UNFIT = '這組特徵訓練不出模型：可能是勾選的欄在訓練列裡沒有變化。請換一組。';
const LINEAR = '模型都是線性迴歸（最小平方法；數值特徵先標準化，類別特徵每個值一欄）。';
const BINS_ID = '__bins', ENCODED_ID = '__encoded';

interface ViewProps { explorer: FeatureExplorer; source: MlDataset; made: Derived }
export function FeatureExplorerView({ explorer, dataset }: { explorer: FeatureExplorer; dataset: MlDataset }) {
  const [view, setView] = useState<FeatureView>(explorer.views[0]), made = useMemo(() => derive(dataset, explorer.features), [dataset, explorer.features]);
  const props: ViewProps = { explorer, source: dataset, made };
  return <ExplorerFrame kind="feature" {...explorer} dataset={made.dataset} fresh={explorer.features.steps.map(s => s.id)} labels={VIEW_LABEL} view={view} setView={setView} restore={() => undefined}>
    {view === 'compare' ? <CompareView {...props}/> : view === 'bins' ? <BinsView {...props}/> : view === 'encoding' ? <EncodingView {...props}/> : <SelectionView {...props}/>}
  </ExplorerFrame>;
}

// ---- shared -------------------------------------------------------------------------------------------------------
const linear = (set: FeatureSet, features: string[]): RegressionSpec => ({ features, target: set.target, split: set.split, scale: 'standard', model: { kind: 'ols' } });
const fitOf = (d: MlDataset, spec: RegressionSpec) => !spec.features.length || regressionProblems(d, spec).length ? undefined : fitRegression(d, spec);
const partsOf = (fit: Fit) => PARTS.filter(p => fit.split[p].length);
type Scores = Partial<Record<Part, RegressionScore>>;
const scoresOf = (d: MlDataset, fit: Fit | undefined): Scores | undefined => fit && Object.fromEntries(partsOf(fit).map(p => [p, scorePart(d, fit, p)]));
const Unfit = ({ text = UNFIT }: { text?: string }) => <p className={styles.note} role="status">{text}</p>;
/** The part a choice is made on: the validation rows when there are some, otherwise the test rows. */
const judgedOn = (set: FeatureSet): Part => (set.split.validation ?? 0) > 0 ? 'validation' : 'test';
const isNew = (x: FeatureExplorer, id: string) => x.features.steps.some(s => s.id === id);
const nameOf = (x: FeatureExplorer, d: MlDataset, id: string) => `${columnOf(d, id).label}${isNew(x, id) ? '（新）' : ''}`;

// ---- comparing feature sets ---------------------------------------------------------------------------------------
const tickedScores = (d: MlDataset, set: FeatureSet, candidates: readonly string[], ticked: readonly string[]) => scoresOf(d, fitOf(d, linear(set, candidates.filter(c => ticked.includes(c)))));
function CompareView({ explorer, made }: ViewProps) {
  const d = made.dataset, target = columnOf(d, explorer.features.target), places = decimalsOf(target) + 1;
  const [ticked, setTicked] = useState(explorer.start), ordered = explorer.candidates.filter(c => ticked.includes(c));
  // One small least squares fit: the compiler memoizes it.
  const scores = tickedScores(d, explorer.features, explorer.candidates, ticked);
  const [before, setBefore] = useState<{ ticked: string[]; scores?: Scores }>();
  const toggle = (id: string) => { setBefore({ ticked: ordered, scores }); setTicked(old => old.includes(id) ? old.filter(x => x !== id) : [...old, id]); };
  const parts = scores ? PARTS.filter(p => scores[p]) : [], on = judgedOn(explorer.features);
  const change = (p: Part) => { const a = before?.scores?.[p]?.rmse, b = scores?.[p]?.rmse; return a === undefined || b === undefined ? '—' : b < a ? `少 ${shownNumber(a - b, places)}` : b > a ? `多 ${shownNumber(b - a, places)}` : '一樣'; };
  const list = (ids: string[]) => ids.length ? ids.map(id => nameOf(explorer, d, id)).join('、') : '（沒有特徵）';
  return <>
    <p>要預測：<strong>{named(target)}</strong>。{LINEAR}</p>
    <div className={styles.controls}><fieldset className={styles.features}><legend>用來預測的特徵（標「新」的是做出來的特徵）</legend>
      {explorer.candidates.map(id => <label key={id} className={styles.check}><input type="checkbox" checked={ticked.includes(id)} onChange={() => toggle(id)}/>{nameOf(explorer, d, id)}</label>)}
    </fieldset></div>
    {!scores ? <Unfit text={ordered.length ? UNFIT : '至少勾選一個特徵。'}/> : <div aria-live="polite">
      <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="這組特徵的分數"><table className={styles.table}><caption>現在這組特徵的分數{before ? '，和上一組比較' : ''}</caption>
        <thead><tr>{['資料', `RMSE${unit(target)}`, 'R²', ...before ? ['上一組的 RMSE', 'RMSE 的變化'] : []].map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>
        <tbody>{parts.map(p => <tr key={p} data-judged={p === on || undefined}><th scope="row">{PART_LABEL[p]}{p === on ? '（用來比較）' : ''}</th><td data-number>{shownNumber(scores[p]!.rmse, places)}</td><td data-number>{shownNumber(scores[p]!.r2, 3)}</td>
          {before && <><td data-number>{before.scores?.[p] ? shownNumber(before.scores[p]!.rmse, places) : '—'}</td><td data-number>{change(p)}</td></>}</tr>)}</tbody></table></div>
      <p className={styles.note}>現在：{list(ordered)}。{before && <>上一組：{list(before.ticked)}。{before.scores?.[on] && scores[on] ? <>{PART_LABEL[on]}的 RMSE {scores[on]!.rmse < before.scores[on]!.rmse ? <strong>變小了</strong> : scores[on]!.rmse > before.scores[on]!.rmse ? <strong>變大了</strong> : '沒有變'}。</> : ''}</>}</p>
    </div>}
    <p className={base.muted}>判斷一個新特徵有沒有幫助，看{PART_LABEL[on]}：訓練集的分數幾乎一定會因為多一個特徵而變好，那不代表模型真的變好。測試集留到最後才看一次。</p>
  </>;
}
const unit = (c: MlColumn) => c.type === 'number' && c.unit ? `（${c.unit}）` : '';

// ---- bins ---------------------------------------------------------------------------------------------------------
/** A number column cut into groups (learned as the set learns), and a line and the groups' means fitted on it. */
function binned(source: MlDataset, set: FeatureSet, column: string, method: 'width' | 'quantile', bins: number) {
  const step: FeatureStep = { id: BINS_ID, label: `${columnOf(source, column).label}的組別`, kind: 'bins', from: column, method, bins };
  const one: FeatureSet = { ...set, steps: [step] };
  if (featureProblems(source, one).length) return undefined;
  const m = derive(source, one), learned = m.learned[0];
  const straight = fitOf(m.dataset, linear(set, [column])), grouped = fitOf(m.dataset, linear(set, [BINS_ID]));
  return learned.kind === 'bins' && straight && grouped ? { m, edges: learned.edges, straight, grouped } : undefined;
}
function BinsView({ explorer, source }: ViewProps) {
  const set = explorer.features, start = explorer.bins!, numbers = source.columns.filter(c => c.type === 'number' && c.id !== set.target);
  const [column, setColumn] = useState(start.column), [method, setMethod] = useState(start.method), [bins, setBins] = useState(start.bins);
  const c = columnOf(source, column), target = columnOf(source, set.target), places = decimalsOf(target) + 1, on = judgedOn(set);
  const result = useMemo(() => binned(source, explorer.features, column, method, bins), [source, explorer.features, column, method, bins]);
  const xs = rowsOf(source).map(r => r[columnIndex(source, column)] as number), ys = rowsOf(source).map(r => r[columnIndex(source, set.target)] as number);
  const ax = axisFor(low(xs), high(xs)), ay = axisFor(low(ys), high(ys));
  return <>
    <div className={styles.controls}>
      <Choose label="要分箱的欄" value={column} options={numbers.map(k => ({ id: k.id, label: named(k) }))} set={setColumn}/>
      <Choose label="怎麼切" value={method} options={(['width', 'quantile'] as const).map(id => ({ id, label: METHOD_LABEL[id] }))} set={v => setMethod(v as 'width' | 'quantile')}/>
      <Range label="組數" shown={`${bins} 組`} min={2} max={10} value={bins} set={setBins}/>
    </div>
    {!result ? <Unfit text={`${c.label}切不出 ${bins} 組：有幾個邊界重疊了（很多列的值相同）。請換組數或切法。`}/> : <>
      <Plot x={ax} y={ay} xName={named(c)} yName={named(target)} label={`${c.label}與${target.label}的散佈圖（訓練列），疊上直線與每組的平均；數字見下方表格`}>{(px, py) => <>
        {result.edges.slice(1, -1).map((e, i) => <line key={i} x1={px(e)} x2={px(e)} y1={-2000} y2={2000} className={styles.edge}/>)}
        {result.m.split.train.map(r => <g key={r} className={styles.point} data-series={KIND.train}>{MARKERS[KIND.train](px(xs[r]), py(ys[r]))}</g>)}
        <polyline points={polyline([ax.lo, ax.hi].map(x => ({ x, y: predictWith(result.straight, () => x) })), px, py)} className={styles.ideal}/>
        {result.edges.slice(0, -1).map((e, i) => { const y = predictWith(result.grouped, () => binName(i)), from = i ? e : ax.lo, to = i === bins - 1 ? ax.hi : result.edges[i + 1];
          return <line key={i} x1={px(from)} x2={px(to)} y1={near(py(y))} y2={near(py(y))} className={styles.fit}/>; })}</>}</Plot>
      <ul className={styles.legend} aria-label="線的圖例">{([['ideal', '一條直線'], ['fit', '每組的平均（分箱後）']] as const).map(([k, name]) => <li key={k}><svg viewBox="0 0 26 14" width={26} height={14} aria-hidden><line x1={0} x2={26} y1={7} y2={7} className={styles[k]}/></svg>{name}</li>)}</ul>
      <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="每一組"><table className={styles.table}><caption>每一組（邊界只從訓練列學）</caption>
        <thead><tr>{['組', '範圍', '訓練列數', `訓練列的平均${target.label}`].map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>
        <tbody>{result.edges.slice(0, -1).map((e, i) => { const rows = result.m.split.train.filter(r => rowsOf(result.m.dataset)[r][columnIndex(result.m.dataset, BINS_ID)] === binName(i));
          return <tr key={i}><th scope="row">{binName(i)}</th><td>{shownNumber(e, decimalsOf(c) + 1)} 到 {shownNumber(result.edges[i + 1], decimalsOf(c) + 1)}{i === bins - 1 ? '（含）' : '（不含）'}</td><td data-number>{rows.length}</td><td data-number>{rows.length ? shownNumber(rows.reduce((s, r) => s + ys[r], 0) / rows.length, places) : '—'}</td></tr>; })}</tbody></table></div>
      <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="直線與分箱的 RMSE"><table className={styles.table}><caption>只用{c.label}預測{target.label}：RMSE{unit(target)}</caption>
        <thead><tr>{['資料', '一條直線', `分成 ${bins} 組`].map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>
        <tbody>{partsOf(result.straight).map(p => <tr key={p}><th scope="row">{PART_LABEL[p]}{p === on ? '（用來比較）' : ''}</th><td data-number>{shownNumber(scorePart(result.m.dataset, result.straight, p).rmse, places)}</td><td data-number>{shownNumber(scorePart(result.m.dataset, result.grouped, p).rmse, places)}</td></tr>)}</tbody></table></div>
      <p className={base.muted}>分箱把一個數字換成「落在第幾組」，每組各有自己的平均，所以能描出彎的關係；代價是組內的差別看不到了，組太多時每組只剩幾列，又會過擬合。</p>
    </>}
  </>;
}

// ---- target encoding ----------------------------------------------------------------------------------------------
/** A category column's target encoding learned from the training rows, and (the leak) from every row; each with a line fitted on it. */
const encoded = (source: MlDataset, set: FeatureSet, column: string, smoothing: number) => (['train', 'all'] as const).map(fitOn => {
  const m = derive(source, { ...set, fitOn, steps: [{ id: ENCODED_ID, label: `${columnOf(source, column).label}的目標編碼`, kind: 'target', from: column, smoothing }] });
  const learned = m.learned[0];
  return { fitOn, m, encoding: learned.kind === 'target' ? learned.encoding : undefined, fit: fitOf(m.dataset, linear(set, [ENCODED_ID])) };
});
function EncodingView({ explorer, source }: ViewProps) {
  const set = explorer.features, start = explorer.encode!, categories = source.columns.filter(c => c.type === 'category');
  const [column, setColumn] = useState(start.column), [smoothing, setSmoothing] = useState(start.smoothing), [leak, setLeak] = useState(false);
  const c = columnOf(source, column), target = columnOf(source, set.target), places = decimalsOf(target) + 1;
  const ways = useMemo(() => encoded(source, explorer.features, column, smoothing), [source, explorer.features, column, smoothing]);
  const shown = ways[leak ? 1 : 0], parts = shown.fit ? partsOf(shown.fit) : [];
  return <>
    <div className={styles.controls}>
      <Choose label="要編碼的類別欄" value={column} options={categories.map(k => ({ id: k.id, label: named(k) }))} set={setColumn}/>
      <Choose label="平滑 m（往整體平均拉幾列的分量）" value={String(smoothing)} options={SMOOTHINGS.map(v => ({ id: String(v), label: String(v) }))} set={v => setSmoothing(Number(v))}/>
      <label className={styles.check}><input type="checkbox" checked={leak} onChange={e => setLeak(e.target.checked)}/>用全部的列（含測試集）來算平均</label>
    </div>
    {leak && <p className={styles.warn} role="alert">這是資料洩漏的示範：測試列的答案混進了特徵，測試集的分數不能相信。</p>}
    {shown.encoding && <div className={styles.tableWrap} data-tall tabIndex={0} role="region" aria-label="每個類別的編碼"><table className={styles.table}><caption>{c.label}的每個值：{leak ? '用全部的列' : '只用訓練列'}學到的平均（整體平均 {shownNumber(shown.encoding.overall, places)}）</caption>
      <thead><tr>{['值', '列數', `平均${target.label}`, '編碼後的值'].map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>
      <tbody>{shown.encoding.table.map(t => <tr key={t.value}><th scope="row">{t.value}</th><td data-number>{t.n}</td><td data-number>{t.n ? shownNumber(t.mean, places) : '（沒有）'}</td><td data-number>{shownNumber(t.encoded, places)}</td></tr>)}</tbody></table></div>}
    {!shown.fit || !ways[0].fit || !ways[1].fit ? <Unfit/> : <div aria-live="polite">
      <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="兩種算法的 RMSE"><table className={styles.table}><caption>只用這個編碼預測{target.label}：RMSE{unit(target)}</caption>
        <thead><tr>{['資料', '只用訓練列學', '用全部的列學（洩漏）'].map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>
        <tbody>{parts.map(p => <tr key={p}><th scope="row">{PART_LABEL[p]}</th>{ways.map(w => <td key={w.fitOn} data-number>{shownNumber(scorePart(w.m.dataset, w.fit!, p).rmse, places)}</td>)}</tr>)}</tbody></table></div>
      <p className={base.muted}>列數少的值，平均幾乎就是那幾列自己的答案。用全部的列來算，測試列的答案就藏在它自己的特徵裡，所以測試集看起來特別準；平滑 m 把列數少的值拉向整體平均，減少這種「背答案」。</p>
    </div>}
  </>;
}

// ---- choosing features --------------------------------------------------------------------------------------------
function SelectionView({ explorer, made }: ViewProps) {
  const d = made.dataset, set = explorer.features, target = columnOf(d, set.target), places = decimalsOf(target) + 1;
  const [alpha, setAlpha] = useState(explorer.selection!.alpha);
  const ranked = useMemo(() => filterRanking(d, explorer.candidates, set.target, made.split), [d, explorer.candidates, set.target, made.split]);
  const path = useMemo(() => forwardPath(d, linear(set, explorer.candidates)), [d, set, explorer.candidates]), best = bestStep(path);
  const lasso = useMemo(() => fitOf(d, { ...linear(set, explorer.candidates), model: { kind: 'lasso', alpha } }), [d, set, explorer.candidates, alpha]);
  const most = Math.max(...ranked.map(x => Math.abs(x.r)), 1e-12), rowH = 30, H = ranked.length * rowH + 8, reach = W - 150;
  const skipped = explorer.candidates.filter(id => columnOf(d, id).type !== 'number');
  return <>
    <h4>過濾法：和目標的相關係數</h4>
    <svg className={styles.chart} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`每個數值特徵和${target.label}的相關係數（訓練列）：${ranked.map(x => `${nameOf(explorer, d, x.column)} ${shownNumber(x.r, 3)}`).join('，')}`}>
      {ranked.map((x, i) => { const y = i * rowH + 6, size = Math.round(Math.abs(x.r) / most * reach * 100) / 100;
        return <g key={x.column}><text x={6} y={y + 16} className={styles.name}>{columnOf(d, x.column).label}</text><rect x={110} y={y + 6} width={size} height={12} rx={2} className={styles.bar}/><text x={114 + size} y={y + 16} className={styles.tick}>{shownNumber(x.r, 3)}</text></g>; })}
    </svg>
    <p className={base.muted}>只看每個特徵自己和目標有多相關（訓練列），快，但看不到特徵之間的重複，也看不到要和別的特徵一起才有用的。{skipped.length ? `類別特徵（${skipped.map(id => nameOf(explorer, d, id)).join('、')}）沒有相關係數，不在這張圖上。` : ''}</p>
    <h4>包裝法：前向選擇</h4>
    <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="前向選擇的每一步"><table className={styles.table}><caption>每一步加入讓驗證集 RMSE 最小的一個特徵</caption>
      <thead><tr>{['步驟', '加入的特徵', `驗證集的 RMSE${unit(target)}`, ''].map((h, i) => <th key={i} scope="col">{h || '說明'}</th>)}</tr></thead>
      <tbody>{path.map((s, i) => <tr key={i} data-best={i === best || undefined}><th scope="row">{i}</th><td>{s.added ? nameOf(explorer, d, s.added) : '（只猜訓練列的平均）'}</td><td data-number>{shownNumber(s.error, places)}</td><td>{i === best ? '最好的一步' : ''}</td></tr>)}</tbody></table></div>
    <p className={base.muted}>每一步都真的訓練模型來比，比過濾法慢，但看得到特徵之間的搭配。之後再加的特徵讓驗證集變差，就是只會讓模型背訓練資料的特徵。</p>
    <h4>嵌入法：Lasso</h4>
    <div className={styles.controls}><Choose label="Lasso 的 α（愈大，愈多權重變成 0）" value={String(alpha)} options={SELECTION_ALPHAS.map(a => ({ id: String(a), label: String(a) }))} set={v => setAlpha(Number(v))}/></div>
    {!lasso ? <Unfit/> : <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="Lasso 的權重" aria-live="polite"><table className={styles.table}><caption>Lasso（α ＝ {alpha}）訓練後的權重：{lasso.weights.filter(w => w === 0).length} 個變成 0</caption>
      <thead><tr>{['項目', '權重', ''].map((h, i) => <th key={i} scope="col">{h || '結果'}</th>)}</tr></thead>
      <tbody>{lasso.terms.map((t, j) => <tr key={t.id}><th scope="row">{t.label}</th><td data-number>{shownLarge(lasso.weights[j], places)}</td><td>{lasso.weights[j] === 0 ? '變成 0：被拿掉' : '留下'}</td></tr>)}</tbody></table></div>}
    <p className={base.muted}>Lasso 一邊訓練一邊把用不到的權重壓成 0，選特徵是訓練的一部分。特徵都先標準化，權重才能互相比較。</p>
  </>;
}
