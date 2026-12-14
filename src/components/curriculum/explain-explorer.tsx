'use client';

import { useMemo, useState } from 'react';
import { axisFor } from '@/lib/ml/chart';
import { classesOf } from '@/lib/ml/classification';
import { columnIndex, columnOf, rowsOf, type Cell, type MlDataset } from '@/lib/ml/data';
import { dependenceOf, explainRows, featuresOfPipe, groupsOf, permutationImportances, shapleyOf, treeImportances, valuesFor, weightsOf } from '@/lib/ml/explain';
import { DEPEND_STEPS, SHUFFLES, type ExplainExplorer, type ExplainView } from '@/lib/ml/lesson';
import { fitPipe, pipeParts, type Pipe } from '@/lib/ml/pipe';
import { Choose, ExplorerFrame, Legend, MARKERS, named, Plot, polyline, Seed, W } from './ml-parts';
import base from './curriculum.module.css';
import styles from './ml-explorer.module.css';

/*
 * ENG-ML9b (ME7, docs/curriculum/ML9B_EXPLAIN.md): why a trained classifier answers as it does. The models are trained
 * here on every row but the test part, and every number is worked out here (src/lib/ml/explain.ts).
 */
const VIEW_LABEL: Record<ExplainView, string> = { global: '整個模型看重什麼', one: '這一筆為什麼', depend: '換一個值會怎樣', groups: '分組比較', table: '資料表' };
const three = (v: number | undefined) => v === undefined ? '沒有' : v.toFixed(3).replace(/^-0\.000$/, '0.000');
const signed = (v: number) => { const s = three(v); return v > 0 && s !== '0.000' ? `+${s}` : s; };
const raw = (v: Cell) => v === null ? '空白' : String(v);

interface Seen { x: ExplainExplorer; d: MlDataset; pipe: Pipe; classes: string[]; test: number[]; pickModel: React.ReactNode }
export function ExplainExplorerView({ explorer: x, dataset: d }: { explorer: ExplainExplorer; dataset: MlDataset }) {
  const [view, setView] = useState<ExplainView>(x.views[0]), [model, setModel] = useState(0), spec = x.models[model].pipe;
  const { pipe, test } = useMemo(() => { const { learning, held } = pipeParts(d, spec); return { pipe: fitPipe(d, spec, learning), test: held }; }, [d, spec]);
  const seen: Seen = { x, d, pipe, test, classes: classesOf(d, spec),
    pickModel: x.models.length > 1 && <Choose label="模型" value={String(model)} options={x.models.map((m, i) => ({ id: String(i), label: m.label }))} set={v => setModel(Number(v))}/> };
  return <ExplorerFrame kind="explain" {...x} dataset={d} labels={VIEW_LABEL} view={view} setView={setView} restore={() => setModel(0)}>
    {view === 'one' ? <OneView {...seen}/> : view === 'depend' ? <DependView {...seen}/> : view === 'groups' ? <GroupsView {...seen}/> : <GlobalView {...seen}/>}
  </ExplorerFrame>;
}
const Scroll = ({ name, tall, children }: { name: string; tall?: boolean; children: React.ReactNode }) => <div className={styles.tableWrap} data-tall={tall || undefined} tabIndex={0} role="region" aria-label={name}><table className={styles.table}>{children}</table></div>;
const Head = ({ names }: { names: string[] }) => <thead><tr>{names.map(n => <th key={n} scope="col">{n}</th>)}</tr></thead>;
/** Values as bars from zero, to the left when they are below it. */
function Bars({ label, items }: { label: string; items: { name: string; value: number }[] }) {
  const most = Math.max(...items.map(i => Math.abs(i.value)), 1e-12), rowH = 38, mid = W / 2, reach = mid - 64, H = items.length * rowH + 8;
  return <svg className={styles.chart} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${label}：${items.map(i => `${i.name} ${signed(i.value)}`).join('，')}`}>
    <line x1={mid} x2={mid} y1={4} y2={H - 4} className={styles.axis}/>
    {items.map((i, j) => { const size = Math.round(Math.abs(i.value) / most * reach * 100) / 100, left = i.value < 0, y = j * rowH + 6; return <g key={i.name}><text x={8} y={y + 10} className={styles.name}>{i.name}</text>
      <rect x={left ? mid - size : mid} y={y + 17} width={size} height={10} rx={2} className={styles.bar}/><text x={left ? mid - size - 4 : mid + size + 4} y={y + 26} textAnchor={left ? 'end' : 'start'} className={styles.tick}>{signed(i.value)}</text></g>; })}
  </svg>;
}

// ---- the whole model ------------------------------------------------------------------------------------------------------------
function GlobalView({ x, d, pipe, test, pickModel }: Seen) {
  const [seed, setSeed] = useState(x.seed), features = featuresOfPipe(pipe), label = (f: string) => columnOf(d, f).label;
  const lost = useMemo(() => { const how = { repeats: SHUFFLES, seed, metric: 'accuracy' as const }; return { train: permutationImportances(d, pipe, explainRows(d, pipe, 'train'), how), test: permutationImportances(d, pipe, test, how) }; }, [d, pipe, test, seed]);
  const own = pipe.tree ? { name: '樹自己的重要性', of: treeImportances(pipe).map(three) } : undefined;
  return <>
    <div className={styles.controls}>{pickModel}<Seed label="打散的亂數種子" seed={seed} set={setSeed}/></div>
    <p role="status" aria-live="polite">準確率：訓練資料 <strong>{three(lost.train.base)}</strong>，測試集 <strong>{three(lost.test.base)}</strong>（{test.length} 列）。</p>
    <p>把測試集的一個特徵打散，準確率平均少了多少：</p>
    <Bars label="測試集的排列重要性" items={features.map((f, j) => ({ name: label(f), value: lost.test.list[j].mean }))}/>
    <Scroll name="每個特徵的重要性"><caption>打散 {SHUFFLES} 次，準確率平均掉多少（± 是標準差）</caption>
      <Head names={['特徵', ...own ? [own.name] : [], '打散：訓練資料', '打散：測試集']}/>
      <tbody>{features.map((f, j) => <tr key={f}><th scope="row">{label(f)}</th>{own && <td data-number>{own.of[j]}</td>}{(['train', 'test'] as const).map(p => <td key={p} data-number>{three(lost[p].list[j].mean)} ± {three(lost[p].list[j].sd)}</td>)}</tr>)}</tbody></Scroll>
    {pipe.linear && <Scroll name="邏輯迴歸的係數"><caption>邏輯迴歸的係數（數字欄已標準化）</caption><Head names={['進模型的欄', '係數']}/>
      <tbody>{weightsOf(pipe).columns.map(c => <tr key={c.id}><th scope="row">{c.label}</th><td data-number>{signed(c.weight)}</td></tr>)}</tbody></Scroll>}
    <p className={base.muted}>負數表示打散之後反而碰巧準了一點，通常當作 0 來讀。</p>
  </>;
}

// ---- one answer -----------------------------------------------------------------------------------------------------------------
function OneView({ d, pipe, test, classes, pickModel }: Seen) {
  const [picked, setPicked] = useState(test[0]), row = test.includes(picked) ? picked : test[0], cells = rowsOf(d)[row], features = featuresOfPipe(pipe);
  const s = useMemo(() => shapleyOf(d, pipe, cells, explainRows(d, pipe, 'train')), [d, pipe, cells]), said = pipe.answer(row), truth = cells[columnIndex(d, pipe.spec.target)];
  const order = features.map((_, j) => j).sort((a, b) => Math.abs(s.values[b]) - Math.abs(s.values[a]) || a - b);
  return <>
    <div className={styles.controls}>{pickModel}<Choose label="解釋哪一列" value={String(row)} options={test.map(r => ({ id: String(r), label: `第 ${r + 1} 列` }))} set={v => setPicked(Number(v))}/></div>
    <p role="status" aria-live="polite">第 {row + 1} 列「{classes[1]}」的機率是 <strong>{three(s.answer)}</strong>，模型答「{classes[said.said]}」；實際是「{truth}」。訓練資料的平均機率是 <strong>{three(s.base)}</strong>。</p>
    <Bars label={`第 ${row + 1} 列每個特徵的貢獻`} items={order.map(j => ({ name: `${columnOf(d, features[j]).label}＝${raw(cells[columnIndex(d, features[j])])}`, value: s.values[j] }))}/>
    <Scroll name="從平均走到這一筆"><caption>從平均開始，加上每個特徵的貢獻（SHAP 值），剛好是這一筆的機率</caption><Head names={['', '這一筆的值', '貢獻', '加到這裡']}/>
      <tbody><tr><th scope="row">平均</th><td/><td/><td data-number>{three(s.base)}</td></tr>
        {order.map((j, i) => <tr key={features[j]}><th scope="row">{named(columnOf(d, features[j]))}</th><td data-number>{raw(cells[columnIndex(d, features[j])])}</td><td data-number>{signed(s.values[j])}</td><td data-number>{three(order.slice(0, i + 1).reduce((sum, k) => sum + s.values[k], s.base))}</td></tr>)}</tbody></Scroll>
  </>;
}

// ---- one feature ------------------------------------------------------------------------------------------------------------------
function DependView({ d, pipe, test, classes, pickModel }: Seen) {
  const [picked, setPicked] = useState(''), { features, feature, dep } = useMemo(() => {
    const all = featuresOfPipe(pipe), one = all.includes(picked) ? picked : all[0];
    return { features: all, feature: one, dep: dependenceOf(d, pipe, one, valuesFor(d, one, test, DEPEND_STEPS), test) };
  }, [d, pipe, picked, test]), column = columnOf(d, feature);
  const numeric = column.type === 'number', at = dep.at.map((v, i) => numeric ? v as number : i + 1), shown = (v: Cell) => numeric ? (v as number).toFixed(column.decimals ?? 0) : String(v);
  const x = numeric ? axisFor(at[0], at[at.length - 1]) : { ...axisFor(0, at.length + 1), ticks: dep.at.map((v, i) => ({ value: i + 1, label: String(v) })) };
  return <>
    <div className={styles.controls}>{pickModel}<Choose label="換哪一個特徵" value={feature} options={features.map(f => ({ id: f, label: named(columnOf(d, f)) }))} set={setPicked}/></div>
    <Plot x={x} y={axisFor(0, 1)} xName={named(column)} yName={`「${classes[1]}」的機率`} label={`把每一列的${column.label}都換成同一個值，平均機率怎麼變；數字見下方表格`}>{(px, py) => <>
      {dep.lines.map(l => <polyline key={l.row} points={polyline(l.p.map((y, i) => ({ x: at[i], y })), px, py)} className={styles.sample}/>)}
      <polyline points={polyline(dep.mean.map((y, i) => ({ x: at[i], y })), px, py)} className={styles.series} data-series={0}/>
      <g className={styles.point} data-series={0}>{dep.mean.map((y, i) => <g key={i}>{MARKERS[0](px(at[i]), py(y))}</g>)}</g></>}</Plot>
    <Legend label="線的圖例" items={[{ name: '平均（部分依賴）', kind: 0, line: true }]}/>
    <Scroll name="每個值的平均機率"><caption>測試集的 {test.length} 列，全部換成同一個值；灰線是每一列自己的變化</caption><Head names={[column.label, '平均機率', '最低的一列', '最高的一列']}/>
      <tbody>{dep.at.map((v, i) => { const own = dep.lines.map(l => l.p[i]); return <tr key={i}><th scope="row">{shown(v)}</th><td data-number>{three(dep.mean[i])}</td><td data-number>{three(Math.min(...own))}</td><td data-number>{three(Math.max(...own))}</td></tr>; })}</tbody></Scroll>
  </>;
}

// ---- groups -------------------------------------------------------------------------------------------------------------------------
function GroupsView({ x, d, pipe, test, classes, pickModel }: Seen) {
  const list = useMemo(() => groupsOf(d, pipe, x.groups!, test), [d, pipe, x.groups, test]), column = columnOf(d, x.groups!), used = featuresOfPipe(pipe).includes(x.groups!);
  return <>
    {pickModel && <div className={styles.controls}>{pickModel}</div>}
    <p role="status" aria-live="polite">「{column.label}」{used ? '是' : '不是'}這個模型的特徵。{list.map(g => `${g.group}：${g.n} 列裡有 ${three(g.said)} 被說「${classes[1]}」`).join('；')}。</p>
    <Scroll name="各組的答案"><caption>測試集，依「{column.label}」分組。找出來：實際{classes[1]}的列裡，被說「{classes[1]}」的比例；冤枉：實際{classes[0]}的列裡，被說「{classes[1]}」的比例</caption><Head names={[column.label, '列數', `實際${classes[1]}`, `被說${classes[1]}`, '找出來', '冤枉']}/>
      <tbody>{list.map(g => <tr key={g.group}><th scope="row">{g.group}</th><td data-number>{g.n}</td><td data-number>{g.yes}</td><td data-number>{three(g.said)}</td><td data-number>{three(g.found)}</td><td data-number>{three(g.wronged)}</td></tr>)}</tbody></Scroll>
    <p className={base.muted}>列數少的組，差一兩列就差很多：先看列數，再看比例。</p>
  </>;
}
