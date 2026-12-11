'use client';

import { useId, useMemo, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { axisFor, place, shownNumber } from '@/lib/ml/chart';
import { columnIndex, columnOf, decimalsOf, rowsOf, shownCell, type MlColumn, type MlDataset } from '@/lib/ml/data';
import { DEFAULT_BINS, labelOf, partsOf, type DataExplorer, type DataView } from '@/lib/ml/lesson';
import { prepare, prepProblems, score, type Part, type PrepSpec, type Score } from '@/lib/ml/prep';
import { boxPlot, correlation, counts, groupsOf, histogram, MAX_BINS, mostCommon, pairsOf, stat, valuesOf, type BoxPlot } from '@/lib/ml/stats';
import { isSeed, MAX_SEED } from '@/lib/llm/prng';
import { Rich } from './rich';
import base from './curriculum.module.css';
import styles from './ml-explorer.module.css';

/*
 * ENG-ML1a (ME0): the data explorer. A small dataset and up to six views of it; every number is computed here from the
 * lesson's data (src/lib/ml), with the same result on the server and in the browser. Every chart has its numbers in a
 * table below it, and categories differ by marker shape as well as colour.
 */
const ILLUSTRATIVE = '示意資料：由課程編寫或以固定種子產生，不是真實的人或店家。';
const VIEW_LABEL: Record<DataView, string> = { table: '資料表', summary: '摘要統計', distribution: '分布', groups: '分組比較', relation: '兩欄關係', prep: '前處理與評分' };
const W = 320;
/** A tick label is centred on its tick, unless that would push it over the chart's edge. */
const anchorAt = (x: number, label: string) => x + label.length * 3.6 > W ? 'end' : x < label.length * 3.6 ? 'start' : 'middle';
const unitOf = (c: MlColumn) => c.type === 'number' && c.unit ? `（${c.unit}）` : '';
const named = (c: MlColumn) => c.label + unitOf(c);
type Col<T extends MlColumn['type']> = Extract<MlColumn, { type: T }>;
const columnsOfType = <T extends MlColumn['type']>(d: MlDataset, type: T) => d.columns.filter((c): c is Col<T> => c.type === type);

export function DataExplorerView({ explorer, dataset }: { explorer: DataExplorer; dataset: MlDataset }) {
  const [view, setView] = useState<DataView>(explorer.views[0]);
  return <div className={base.example} data-ml-explorer="data">
    <h3>{explorer.title}</h3>
    <p className={base.muted}><Rich text={explorer.description}/></p>
    <p className={styles.illustrative}><strong>{dataset.title}</strong>：<Rich text={dataset.note}/>共 {rowsOf(dataset).length} 列、{dataset.columns.length} 欄。{ILLUSTRATIVE}</p>
    {explorer.views.length > 1 && <div className={styles.views} role="group" aria-label="檢視方式">
      {explorer.views.map(v => <button key={v} type="button" aria-pressed={v === view} onClick={() => setView(v)}>{VIEW_LABEL[v]}</button>)}
    </div>}
    {view === 'table' ? <TableView dataset={dataset}/>
      : view === 'summary' ? <SummaryView dataset={dataset}/>
      : view === 'distribution' ? <DistributionView dataset={dataset} start={explorer.start}/>
      : view === 'groups' ? <GroupsView dataset={dataset} start={explorer.start}/>
      : view === 'relation' ? <RelationView dataset={dataset} start={explorer.start}/>
      : <PrepView dataset={dataset} start={explorer.prep!}/>}
  </div>;
}

type Start = DataExplorer['start'];
function Choose({ label, value, options, set }: { label: string; value: string; options: { id: string; label: string }[]; set: (id: string) => void }) {
  const id = useId();
  return <div className={styles.control}><label htmlFor={id}>{label}</label>
    <select id={id} value={value} onChange={e => set(e.target.value)}>{options.map(o => <option key={o.id} value={o.id}>{o.label}</option>)}</select></div>;
}
const asOptions = (columns: readonly MlColumn[]) => columns.map(c => ({ id: c.id, label: named(c) }));

// ---- table --------------------------------------------------------------------------------------------------------
const FIRST_ROWS = 10;
function TableView({ dataset }: { dataset: MlDataset }) {
  const [all, setAll] = useState(false), rows = rowsOf(dataset), shown = all ? rows : rows.slice(0, FIRST_ROWS);
  return <>
    <div className={styles.tableWrap} data-tall={all || undefined} tabIndex={0} role="region" aria-label={`${dataset.title}的資料表`}><table className={styles.table}>
      <caption>{all || rows.length <= FIRST_ROWS ? `全部 ${rows.length} 列` : `前 ${shown.length} 列，共 ${rows.length} 列`}</caption>
      <thead><tr><th scope="col">列</th>{dataset.columns.map(c => <th key={c.id} scope="col">{named(c)}</th>)}</tr></thead>
      <tbody>{shown.map((row, i) => <tr key={i}><th scope="row">{i + 1}</th>{row.map((v, j) => <td key={j} data-missing={v === null || undefined} data-number={dataset.columns[j].type === 'number' || undefined}>{shownCell(dataset.columns[j], v)}</td>)}</tr>)}</tbody>
    </table></div>
    {rows.length > FIRST_ROWS && <div className={base.vizControls}><button type="button" onClick={() => setAll(!all)}>{all ? `只看前 ${FIRST_ROWS} 列` : `顯示全部 ${rows.length} 列`}</button></div>}
  </>;
}

// ---- summary ------------------------------------------------------------------------------------------------------
function SummaryView({ dataset }: { dataset: MlDataset }) {
  const numeric = columnsOfType(dataset, 'number'), categories = columnsOfType(dataset, 'category');
  return <>
    {numeric.length > 0 && <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="數值欄的摘要統計"><table className={styles.table}>
      <caption>數值欄</caption>
      <thead><tr>{['欄位', '筆數', '缺值', '平均數', '中位數', '標準差', '最小值', 'Q1', 'Q3', '最大值'].map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>
      <tbody>{numeric.map(c => <tr key={c.id}><th scope="row">{named(c)}</th>
        {(['count', 'missing'] as const).map(s => <td key={s} data-number>{stat(dataset, c.id, s)}</td>)}
        {(['mean', 'median', 'sd', 'min', 'q1', 'q3', 'max'] as const).map(s => <td key={s} data-number>{shownNumber(stat(dataset, c.id, s), decimalsOf(c))}</td>)}</tr>)}</tbody>
    </table></div>}
    {categories.length > 0 && <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="類別欄的摘要統計"><table className={styles.table}>
      <caption>類別欄</caption>
      <thead><tr>{['欄位', '筆數', '缺值', '最多的值', '各值的筆數'].map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>
      <tbody>{categories.map(c => <tr key={c.id}><th scope="row">{c.label}</th><td data-number>{stat(dataset, c.id, 'count')}</td><td data-number>{stat(dataset, c.id, 'missing')}</td>
        <td>{mostCommon(dataset, c.id) ?? '—'}</td><td>{counts(dataset, c.id).map(x => `${x.value} ${x.count}`).join('、')}</td></tr>)}</tbody>
    </table></div>}
    {numeric.length > 0 && <p className={base.muted}>缺值不列入計算。標準差除以筆數 n（NumPy 的預設）；pandas 的 <code>std</code> 預設除以 n − 1，會稍微大一點。</p>}
  </>;
}

// ---- distribution -------------------------------------------------------------------------------------------------
function DistributionView({ dataset, start }: { dataset: MlDataset; start: Start }) {
  const id = useId(), numeric = columnsOfType(dataset, 'number');
  const [column, setColumn] = useState(start?.column ?? numeric[0].id), [bins, setBins] = useState(start?.bins ?? DEFAULT_BINS);
  const c = columnOf(dataset, column), values = valuesOf(dataset, column), list = histogram(values.map(v => v.value), bins), box = boxPlot(values);
  const x = axisFor(list[0]?.from ?? 0, list[list.length - 1]?.to ?? 1), top = Math.max(1, ...list.map(b => b.count)), y = axisFor(0, top), H = 190, L = 34, R = W - 12, T = 22, B = H - 40;
  const fmt = (n: number) => shownNumber(n, decimalsOf(c));
  const range = (i: number) => `${fmt(list[i].from)}–${fmt(list[i].to)}`;
  return <>
    <div className={styles.controls}>
      <Choose label="欄位" value={column} options={asOptions(numeric)} set={setColumn}/>
      <div className={styles.control}><span><label htmlFor={`${id}-bins`}>直方圖分成幾組</label>：<output htmlFor={`${id}-bins`}>{bins}</output></span>
        <input id={`${id}-bins`} type="range" min={1} max={MAX_BINS} value={bins} onChange={e => setBins(Number(e.target.value))}/></div>
    </div>
    {!box ? <p>這一欄沒有任何數值。</p> : <>
      <svg className={styles.chart} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${c.label}的直方圖：${list.length} 組，最多的一組有 ${top} 筆；各組筆數見下方表格`}>
        {y.ticks.filter(t => Number.isInteger(t.value)).map(t => <g key={t.value}><line x1={L} x2={R} y1={place(y, t.value, B, T)} y2={place(y, t.value, B, T)} className={styles.grid}/><text x={L - 5} y={place(y, t.value, B, T) + 4} textAnchor="end" className={styles.tick}>{t.label}</text></g>)}
        {list.map((b, i) => {
          const from = place(x, b.from, L, R), to = list.length === 1 && b.from === b.to ? from + 24 : place(x, b.to, L, R), h = place(y, b.count, B, T);
          return b.count > 0 && <rect key={i} x={from + 1} y={h} width={Math.max(1, to - from - 2)} height={B - h} className={styles.bar}><title>{`${range(i)}：${b.count} 筆`}</title></rect>;
        })}
        <line x1={L} x2={R} y1={B} y2={B} className={styles.axis}/>
        {x.ticks.map(t => <text key={t.value} x={place(x, t.value, L, R)} y={B + 16} textAnchor={anchorAt(place(x, t.value, L, R), t.label)} className={styles.tick}>{t.label}</text>)}
        <text x={(L + R) / 2} y={H - 6} textAnchor="middle" className={styles.name}>{named(c)}</text><text x={4} y={13} className={styles.name}>筆數</text>
      </svg>
      <BoxChart column={c} rows={[{ label: c.label, box }]}/>
      <p className={styles.note}>盒子從 Q1（{fmt(box.q1)}）到 Q3（{fmt(box.q3)}），中線是中位數（{fmt(box.median)}）。超出 Q1 − 1.5 × IQR（{fmt(box.lowFence)}）或 Q3 + 1.5 × IQR（{fmt(box.highFence)}）的值列為離群值：{box.outliers.length ? box.outliers.map(o => `第 ${o.row + 1} 列（${fmt(o.value)}）`).join('、') : '沒有'}。</p>
      <details className={base.details}><summary>直方圖的數字（{list.length} 組）</summary>
        <div className={styles.tableWrap}><table className={styles.table}><thead><tr><th scope="col">組</th><th scope="col">範圍{unitOf(c)}</th><th scope="col">筆數</th></tr></thead>
          <tbody>{list.map((b, i) => <tr key={i}><th scope="row">{i + 1}</th><td>{range(i)}</td><td data-number>{b.count}</td></tr>)}</tbody></table></div>
        <p className={base.muted}>每一組包含左邊界，不含右邊界；最後一組兩邊都包含。</p>
      </details>
    </>}
  </>;
}

/** Box plots of one column, one row per group. */
function BoxChart({ column, rows }: { column: MlColumn; rows: { label: string; box: BoxPlot }[] }) {
  const L = 12, R = W - 12, rowH = 50, B = rows.length * rowH + 4, H = B + 36;
  const ends = rows.flatMap(r => [r.box.low, r.box.high, ...r.box.outliers.map(o => o.value)]);
  const axis = axisFor(Math.min(...ends), Math.max(...ends)), at = (v: number) => place(axis, v, L, R);
  return <svg className={styles.chart} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${column.label}的箱型圖：${rows.map(r => `${r.label}中位數 ${shownNumber(r.box.median, decimalsOf(column))}`).join('，')}`}>
    {axis.ticks.map(t => <g key={t.value}><line x1={at(t.value)} x2={at(t.value)} y1={4} y2={B} className={styles.grid}/><text x={at(t.value)} y={B + 14} textAnchor={anchorAt(at(t.value), t.label)} className={styles.tick}>{t.label}</text></g>)}
    {rows.map((r, i) => {
      const y = i * rowH + 34, b = r.box;
      return <g key={r.label}>
        <text x={L} y={y - 18} className={styles.name}>{r.label}</text>
        <line x1={at(b.low)} x2={at(b.high)} y1={y} y2={y} className={styles.whisker}/>
        <line x1={at(b.low)} x2={at(b.low)} y1={y - 5} y2={y + 5} className={styles.whisker}/><line x1={at(b.high)} x2={at(b.high)} y1={y - 5} y2={y + 5} className={styles.whisker}/>
        <rect x={at(b.q1)} y={y - 10} width={Math.max(1, at(b.q3) - at(b.q1))} height={20} rx={3} className={styles.box}/>
        <line x1={at(b.median)} x2={at(b.median)} y1={y - 10} y2={y + 10} className={styles.median}/>
        {b.outliers.map(o => <circle key={o.row} cx={at(o.value)} cy={y} r={4} className={styles.outlier}><title>{`第 ${o.row + 1} 列：${shownNumber(o.value, decimalsOf(column))}`}</title></circle>)}
      </g>;
    })}
    <text x={(L + R) / 2} y={H - 5} textAnchor="middle" className={styles.name}>{named(column)}</text>
  </svg>;
}

// ---- groups -------------------------------------------------------------------------------------------------------
function GroupsView({ dataset, start }: { dataset: MlDataset; start: Start }) {
  const numeric = columnsOfType(dataset, 'number'), categories = columnsOfType(dataset, 'category');
  const [by, setBy] = useState(start?.by ?? categories[0].id), [column, setColumn] = useState(start?.column ?? numeric[0].id);
  const c = columnOf(dataset, column), groups = groupsOf(dataset, by);
  const boxes = groups.flatMap(g => { const box = boxPlot(valuesOf(dataset, column, g.rows)); return box ? [{ label: g.value, box }] : []; });
  return <>
    <div className={styles.controls}><Choose label="依哪一欄分組" value={by} options={asOptions(categories)} set={setBy}/><Choose label="比較哪一欄" value={column} options={asOptions(numeric)} set={setColumn}/></div>
    {boxes.length > 0 && <BoxChart column={c} rows={boxes}/>}
    <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="各組的統計"><table className={styles.table}>
      <caption>各「{labelOf(dataset, by)}」的{named(c)}</caption>
      <thead><tr>{[labelOf(dataset, by), '筆數', '平均數', '中位數', '標準差', '最小值', '最大值'].map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>
      <tbody>{groups.map(g => <tr key={g.value}><th scope="row">{g.value}</th><td data-number>{stat(dataset, column, 'count', g.rows)}</td>
        {(['mean', 'median', 'sd', 'min', 'max'] as const).map(s => <td key={s} data-number>{shownNumber(stat(dataset, column, s, g.rows), decimalsOf(c))}</td>)}</tr>)}</tbody>
    </table></div>
  </>;
}

// ---- relation -----------------------------------------------------------------------------------------------------
/** The colours stay apart for colour-blind readers up to three at a time in a scatter plot, where any two can touch. */
const MAX_SERIES = 3;
const MARKERS = [
  (x: number, y: number) => <circle cx={x} cy={y} r={4.5}/>,
  (x: number, y: number) => <rect x={x - 4} y={y - 4} width={8} height={8}/>,
  (x: number, y: number) => <polygon points={`${x},${y - 5.5} ${x + 5},${y + 4} ${x - 5},${y + 4}`}/>,
];
function RelationView({ dataset, start }: { dataset: MlDataset; start: Start }) {
  const numeric = columnsOfType(dataset, 'number'), colours = columnsOfType(dataset, 'category').filter(c => c.values.length <= MAX_SERIES);
  const [xId, setX] = useState(start?.x ?? numeric.find(c => c.id !== start?.y)!.id), [yId, setY] = useState(start?.y ?? numeric.find(c => c.id !== xId)!.id);
  const [color, setColor] = useState(colours.some(c => c.id === start?.color) ? start!.color! : ''), [picked, setPicked] = useState<number>();
  const cx = columnOf(dataset, xId), cy = columnOf(dataset, yId), pairs = pairsOf(dataset, xId, yId), rows = rowsOf(dataset);
  const series = colours.find(c => c.id === color), at = series ? columnIndex(dataset, color) : -1;
  const kind = (row: number) => series ? series.values.indexOf(String(rows[row][at])) : 0;
  const H = 240, L = 44, R = W - 12, T = 22, B = H - 40;
  const ax = axisFor(Math.min(...pairs.map(p => p.x)), Math.max(...pairs.map(p => p.x))), ay = axisFor(Math.min(...pairs.map(p => p.y)), Math.max(...pairs.map(p => p.y)));
  const points = pairs.map(p => ({ ...p, px: place(ax, p.x, L, R), py: place(ay, p.y, B, T), kind: kind(p.row) }));
  const r = correlation(dataset, xId, yId), shown = points.find(p => p.row === picked);
  // The nearest point to the pointer, so a finger does not have to hit a 9-pixel marker.
  const near = (e: React.PointerEvent<SVGSVGElement>) => {
    const box = e.currentTarget.getBoundingClientRect(), x = (e.clientX - box.left) / box.width * W, y = (e.clientY - box.top) / box.height * H;
    let best: number | undefined, least = 24 * 24;
    for (const p of points) { const d = (p.px - x) * (p.px - x) + (p.py - y) * (p.py - y); if (d < least) { least = d; best = p.row; } }
    setPicked(best);
  };
  return <>
    <div className={styles.controls}>
      <Choose label="橫軸" value={xId} options={asOptions(numeric.filter(c => c.id !== yId))} set={setX}/>
      <Choose label="縱軸" value={yId} options={asOptions(numeric.filter(c => c.id !== xId))} set={setY}/>
      {colours.length > 0 && <Choose label="依類別區分" value={color} options={[{ id: '', label: '不區分' }, ...asOptions(colours)]} set={setColor}/>}
    </div>
    {!pairs.length ? <p>沒有任何一列同時有這兩欄的值。</p> : <>
      <svg className={styles.chart} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${cx.label}與${cy.label}的散佈圖，${pairs.length} 個點，相關係數 ${shownNumber(r)}；座標見下方表格`} onPointerMove={near} onPointerDown={near} onPointerLeave={e => { if (e.pointerType === 'mouse') setPicked(undefined); }}>
        {ax.ticks.map(t => <g key={t.value}><line x1={place(ax, t.value, L, R)} x2={place(ax, t.value, L, R)} y1={T} y2={B} className={styles.grid}/><text x={place(ax, t.value, L, R)} y={B + 16} textAnchor={anchorAt(place(ax, t.value, L, R), t.label)} className={styles.tick}>{t.label}</text></g>)}
        {ay.ticks.map(t => <g key={t.value}><line x1={L} x2={R} y1={place(ay, t.value, B, T)} y2={place(ay, t.value, B, T)} className={styles.grid}/><text x={L - 5} y={place(ay, t.value, B, T) + 4} textAnchor="end" className={styles.tick}>{t.label}</text></g>)}
        {points.map(p => <g key={p.row} className={styles.point} data-series={p.kind} data-picked={p.row === picked || undefined}>{(MARKERS[p.kind] ?? MARKERS[0])(p.px, p.py)}</g>)}
        {shown && <circle cx={shown.px} cy={shown.py} r={9} className={styles.ring}/>}
        <text x={(L + R) / 2} y={H - 6} textAnchor="middle" className={styles.name}>{named(cx)}</text><text x={4} y={13} className={styles.name}>{named(cy)}</text>
      </svg>
      {series && <ul className={styles.legend} aria-label={`${series.label}的圖例`}>{series.values.map((v, i) => <li key={v}><svg viewBox="0 0 14 14" width={14} height={14} aria-hidden><g className={styles.point} data-series={i}>{MARKERS[i](7, 7)}</g></svg>{v}</li>)}{points.some(p => p.kind < 0) && <li><svg viewBox="0 0 14 14" width={14} height={14} aria-hidden><g className={styles.point} data-series={-1}>{MARKERS[0](7, 7)}</g></svg>（缺）</li>}</ul>}
      <p className={styles.readout}>{shown ? `第 ${shown.row + 1} 列：${cx.label} ${shownCell(cx, shown.x)}、${cy.label} ${shownCell(cy, shown.y)}${series ? `、${shownCell(series, rows[shown.row][at])}` : ''}` : '把指標移到圖上，或點一下，看最近的那一列。'}</p>
      <p className={styles.note} aria-live="polite">相關係數 r = <strong>{Number.isFinite(r) ? shownNumber(r, 1) : '無法計算'}</strong>（{pairs.length} 列同時有兩欄的值）。{Number.isFinite(r) ? 'r 只量直線關係的強弱；相關不代表一方造成另一方。' : '其中一欄的值全都相同。'}</p>
      <details className={base.details}><summary>散佈圖的數字（{pairs.length} 列）</summary>
        <div className={styles.tableWrap} data-tall><table className={styles.table}><thead><tr><th scope="col">列</th><th scope="col">{named(cx)}</th><th scope="col">{named(cy)}</th>{series && <th scope="col">{series.label}</th>}</tr></thead>
          <tbody>{pairs.map(p => <tr key={p.row}><th scope="row">{p.row + 1}</th><td data-number>{shownCell(cx, p.x)}</td><td data-number>{shownCell(cy, p.y)}</td>{series && <td>{shownCell(series, rows[p.row][at])}</td>}</tr>)}</tbody></table></div>
      </details>
    </>}
  </>;
}

// ---- preparation --------------------------------------------------------------------------------------------------
const PART_LABEL: Record<Part, string> = { train: '訓練集', validation: '驗證集', test: '測試集' };
const percent = (p: number) => `${shownNumber(p * 100)}%`;
/** Shares offered, with the lesson's own one among them. */
const shares = (list: number[], own: number) => [...new Set([...list, own])].sort((a, b) => a - b).map(s => ({ id: String(s), label: s ? percent(s) : '不切出' }));
function PrepView({ dataset, start }: { dataset: MlDataset; start: PrepSpec }) {
  const id = useId();
  const [spec, setSpec] = useState(start), [seedText, setSeedText] = useState(String(start.split.seed)), [kText, setKText] = useState(String(start.model.kind === 'knn' ? start.model.k : 3));
  const change = (patch: Partial<PrepSpec>) => setSpec(old => ({ ...old, ...patch }));
  const split = (patch: Partial<PrepSpec['split']>) => setSpec(old => ({ ...old, split: { ...old.split, ...patch } }));
  const seedOk = /^\d+$/.test(seedText.trim()) && isSeed(Number(seedText));
  const { problems, p, scores } = useMemo(() => {
    const problems = prepProblems(dataset, spec);
    if (problems.length) return { problems };
    const p = prepare(dataset, spec);
    return { problems, p, scores: partsOf(spec).map(part => ({ part, ...score(dataset, spec, part, p) })) };
  }, [dataset, spec]);
  const target = columnOf(dataset, spec.target), features = spec.features.map(f => columnOf(dataset, f)), categorical = features.some(f => f.type === 'category');
  const shownScore = (s: Score) => s.metric === 'accuracy' ? `${percent(s.value)}（${s.correct}／${s.n}）` : `${shownNumber(s.value, decimalsOf(target))}${target.type === 'number' && target.unit ? ` ${target.unit}` : ''}`;
  const sample = p ? [...p.split.train].sort((a, b) => a - b).slice(0, 5) : [];
  return <>
    <p>要預測：<strong>{target.label}</strong>（{target.type === 'number' ? '數值，所以是迴歸' : '類別，所以是分類'}）；用來預測的特徵：{features.map(f => f.label).join('、')}。</p>
    <div className={styles.controls}>
      <Choose label="測試集的比例" value={String(spec.split.test)} options={shares([0.1, 0.2, 0.3, 0.4], start.split.test)} set={v => split({ test: Number(v) })}/>
      <Choose label="驗證集的比例" value={String(spec.split.validation ?? 0)} options={shares([0, 0.1, 0.2], start.split.validation ?? 0)} set={v => split({ validation: Number(v) })}/>
      <div className={styles.control}><label htmlFor={`${id}-seed`}>切分的亂數種子</label>
        <input id={`${id}-seed`} inputMode="numeric" value={seedText} aria-invalid={!seedOk || undefined} aria-describedby={seedOk ? undefined : `${id}-seed-note`}
          onChange={e => { const t = e.target.value; setSeedText(t); if (/^\d+$/.test(t.trim()) && isSeed(Number(t))) split({ seed: Number(t) }); }}/>
        {!seedOk && <span id={`${id}-seed-note`} className={styles.warn}>種子要是 0 到 {MAX_SEED} 的整數；目前仍使用 {spec.split.seed}。</span>}</div>
      <Choose label="缺值怎麼處理" value={spec.missing} options={[{ id: 'mean', label: '用平均數補' }, { id: 'median', label: '用中位數補' }, { id: 'drop', label: '刪除那一列' }]} set={v => change({ missing: v as PrepSpec['missing'] })}/>
      <Choose label="數值怎麼縮放" value={spec.scale} options={[{ id: 'none', label: '不縮放' }, { id: 'standard', label: '標準化（減平均、除以標準差）' }, { id: 'minmax', label: 'min-max（縮到 0–1）' }]} set={v => change({ scale: v as PrepSpec['scale'] })}/>
      {categorical && <Choose label="類別怎麼編碼" value={spec.encode} options={[{ id: 'one-hot', label: 'one-hot（每一類一欄）' }, { id: 'ordinal', label: 'ordinal（0、1、2…）' }]} set={v => change({ encode: v as PrepSpec['encode'] })}/>}
      <Choose label="補值與縮放看哪些列" value={spec.fitOn} options={[{ id: 'train', label: '只看訓練集' }, { id: 'all', label: '看全部（資料洩漏）' }]} set={v => change({ fitOn: v as PrepSpec['fitOn'] })}/>
      <Choose label="模型" value={spec.model.kind} options={[{ id: 'baseline', label: target.type === 'number' ? '基準：都猜訓練集的平均' : '基準：都猜最常見的類別' }, { id: 'knn', label: 'k 個最近的鄰居' }]} set={v => change({ model: v === 'knn' ? { kind: 'knn', k: Number(kText) || 3 } : { kind: 'baseline' } })}/>
      {spec.model.kind === 'knn' && <div className={styles.control}><label htmlFor={`${id}-k`}>鄰居數 k</label>
        <input id={`${id}-k`} inputMode="numeric" value={kText} onChange={e => { const t = e.target.value; setKText(t); if (/^\d{1,3}$/.test(t.trim()) && Number(t) > 0) change({ model: { kind: 'knn', k: Number(t) } }); }}/></div>}
      <label className={styles.check}><input type="checkbox" checked={!!spec.dropDuplicates} onChange={e => change({ dropDuplicates: e.target.checked })}/>先刪除重複的列</label>
    </div>
    <div className={base.vizControls}><button type="button" onClick={() => { setSpec(start); setSeedText(String(start.split.seed)); setKText(String(start.model.kind === 'knn' ? start.model.k : 3)); }}><RotateCcw size={14} aria-hidden/>恢復預設設定</button></div>
    {problems.length || !p ? <p className={styles.note} role="status">這組設定下資料不夠（可能是 k 比訓練集的列數還大，或某一份沒有任何一列），請換一組。</p> : <>
      <div className={styles.note} aria-live="polite">
        <p>{partsOf(spec).map(part => `${PART_LABEL[part]} ${p.split[part].length} 列`).join('、')}{p.dropped.length ? `；刪掉 ${p.dropped.length} 列` : ''}。</p>
        <p>{scores[0].metric === 'accuracy' ? '正確率（越高越好）' : '平均絕對誤差（越低越好）'}：{scores.map(s => `${PART_LABEL[s.part]} ${shownScore(s)}`).join('、')}。</p>
        {spec.fitOn === 'all' && <p><strong>注意：</strong>補值與縮放看過了測試集，這個測試分數不能當成對新資料的預估。</p>}
      </div>
      <details className={base.details}><summary>從{spec.fitOn === 'all' ? '全部的列' : '訓練集'}學到的值</summary>
        <div className={styles.tableWrap}><table className={styles.table}><thead><tr>{['特徵', '缺值補成', '減去', '除以'].map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>
          <tbody>{p.fitted.map(f => <tr key={f.column}><th scope="row">{labelOf(dataset, f.column)}</th>{f.type === 'number' ? <><td data-number>{spec.missing === 'drop' ? '—' : shownNumber(f.fill, 2)}</td><td data-number>{shownNumber(f.center, 2)}</td><td data-number>{shownNumber(f.spread, 2)}</td></>
            : <><td>{spec.missing === 'drop' ? '—' : f.fill}</td><td colSpan={2}>類別：{f.categories.join('、')}</td></>}</tr>)}</tbody></table></div>
      </details>
      <details className={base.details}><summary>處理後的訓練集（前 {sample.length} 列）</summary>
        <div className={styles.tableWrap}><table className={styles.table}><thead><tr><th scope="col">列</th>{p.columns.map(c => <th key={c.id} scope="col">{c.label}</th>)}<th scope="col">{target.label}</th></tr></thead>
          <tbody>{sample.map(row => <tr key={row}><th scope="row">{row + 1}</th>{p.x.get(row)!.map((v, j) => <td key={j} data-number>{shownNumber(v, 2)}</td>)}<td>{shownCell(target, p.y.get(row)!)}</td></tr>)}</tbody></table></div>
      </details>
    </>}
  </>;
}
