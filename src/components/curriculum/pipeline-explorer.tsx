'use client';

import { useEffect, useMemo, useState } from 'react';
import { axisFor } from '@/lib/ml/chart';
import { classesOf } from '@/lib/ml/classification';
import { summary, type Fold } from '@/lib/ml/cv';
import { columnIndex, columnOf, rowsOf, type Cell, type MlDataset } from '@/lib/ml/data';
import { PIPE_KEEPS, stackFolds, TUNE_KS, type PipeExplorer, type PipeView } from '@/lib/ml/lesson';
import { fitPipe, learn, pipeFinal, pipeFolds, pipeParts, pipeProblems, pipeScores, saidBy, teamAnswers, teamScores, type Learned, type PipeModel, type PipeSpec, type TeamRow, type TeamWay } from '@/lib/ml/pipe';
import { Choose, ExplorerFrame, Legend, MARKERS, Plot, polyline, Seed, unitOf } from './ml-parts';
import base from './curriculum.module.css';
import styles from './ml-explorer.module.css';

/*
 * ENG-ML9a (ME7, docs/curriculum/ML9A_PIPELINE.md): a pipeline. Every step learns and every model is trained here, on the
 * lesson's data (src/lib/ml/pipe.ts). The views share k and the folds' seed. The stack trains six times as many models as
 * the votes, so it is worked out on request, a fold at a time, and the page stays quick to answer.
 */
const VIEW_LABEL: Record<PipeView, string> = { steps: '一步一步看', leak: '折內與折外', combine: '三個模型一起答', table: '資料表' };
const WAY_LABEL: Record<TeamWay, string> = { hard: '多數決', soft: '平均機率', stack: '堆疊' };
const three = (v: number | undefined) => v === undefined ? '沒有' : v.toFixed(3);
const two = (v: number) => v.toFixed(2).replace(/^-0\.00$/, '0.00');
const raw = (v: Cell) => v === null ? '空白' : String(v);
const modelName = (m: PipeModel) => m.kind === 'logistic' ? `邏輯迴歸（C＝${m.c}）` : m.kind === 'knn' ? `k-NN（k＝${m.k}）` : `決策樹（最多 ${m.depth} 層）`;
const FAILED = <p className={styles.warn}>這種切法有的折訓練不出模型；換一個種子或折數。</p>;

interface Setup { k: number; seed: number; keep?: number }
interface Seen { x: PipeExplorer; d: MlDataset; pipe: PipeSpec; folds: Fold[]; at: Setup; classes: string[]; pickFolds: React.ReactNode; pickKeep: React.ReactNode }

export function PipelineExplorerView({ explorer: x, dataset: d }: { explorer: PipeExplorer; dataset: MlDataset }) {
  const start: Setup = { k: x.k, seed: x.seed, keep: x.pipe.keep };
  const [view, setView] = useState<PipeView>(x.views[0]), [at, setAt] = useState(start), set = (part: Partial<Setup>) => setAt({ ...at, ...part });
  const pipe = useMemo(() => ({ ...x.pipe, keep: at.keep }), [x, at.keep]);
  // A seed of the reader's own may cut folds that a pipeline cannot learn from.
  const folds = useMemo(() => [pipe, ...x.team?.members.map(m => m.pipe) ?? []].some(p => pipeProblems(d, p, { kind: 'stratified', k: at.k, seed: at.seed }).length) ? [] : pipeFolds(d, pipe, at.k, at.seed), [x, d, pipe, at.k, at.seed]);
  const seen: Seen = { x, d, pipe, folds, at, classes: classesOf(d, x.pipe),
    pickFolds: <><Choose label="折數 k" value={String(at.k)} options={TUNE_KS.map(k => ({ id: String(k), label: String(k) }))} set={v => set({ k: Number(v) })}/><Seed label="切折的亂數種子" seed={at.seed} set={seed => set({ seed })}/></>,
    pickKeep: at.keep !== undefined && <Choose label="留下幾欄" value={String(at.keep)} options={PIPE_KEEPS.map(n => ({ id: String(n), label: String(n) }))} set={v => set({ keep: Number(v) })}/> };
  return <ExplorerFrame kind="pipeline" {...x} dataset={d} labels={VIEW_LABEL} view={view} setView={setView} restore={() => setAt(start)}>
    {!folds.length ? <><div className={styles.controls}>{seen.pickKeep}{seen.pickFolds}</div>{FAILED}</> : view === 'leak' ? <LeakView {...seen}/> : view === 'combine' ? <CombineView {...seen}/> : <StepsView {...seen}/>}
  </ExplorerFrame>;
}
const Scroll = ({ name, tall, children }: { name: string; tall?: boolean; children: React.ReactNode }) => <div className={styles.tableWrap} data-tall={tall || undefined} tabIndex={0} role="region" aria-label={name}><table className={styles.table}>{children}</table></div>;
const Head = ({ names }: { names: string[] }) => <thead><tr>{names.map(n => <th key={n} scope="col">{n}</th>)}</tr></thead>;

// ---- what each step learned, and one row on its way -----------------------------------------------------------------------------
function StepsView({ d, pipe, folds, at, classes, pickFolds, pickKeep }: Seen) {
  const [fold, setFold] = useState(0), [picked, setPicked] = useState<number>(), i = Math.min(fold, folds.length - 1), { train, test } = folds[i], row = picked !== undefined && test.includes(picked) ? picked : test[0];
  const fitted = useMemo(() => fitPipe(d, pipe, train), [d, pipe, train]), l = fitted.learned, said = fitted.answer(row), truth = rowsOf(d)[row][columnIndex(d, pipe.target)];
  const numbers = l.fitted.flatMap(f => f.type === 'number' ? [f] : []), categories = l.fitted.flatMap(f => f.type === 'category' ? [f] : []), scaled = pipe.scale === 'standard';
  return <>
    <div className={styles.controls}>{pickKeep}{pickFolds}
      <Choose label="第幾折當考題" value={String(i)} options={folds.map((_, j) => ({ id: String(j), label: `第 ${j + 1} 折` }))} set={v => setFold(Number(v))}/>
      <Choose label="送哪一列進去" value={String(row)} options={test.map(r => ({ id: String(r), label: `第 ${r + 1} 列` }))} set={v => setPicked(Number(v))}/></div>
    <p role="status" aria-live="polite">每一步只從 <strong>{train.length}</strong> 列訓練資料學習；第 {i + 1} 折的 {test.length} 列沒有參加。</p>
    {numbers.length > 0 && <Scroll name="數字欄學到的"><caption>數字欄：先補空白{scaled && '，再標準化'}</caption>
      <Head names={['欄', `空白補成（${pipe.fill === 'mean' ? '平均' : '中位數'}）`, ...scaled ? ['補完的平均', '補完的標準差'] : []]}/>
      <tbody>{numbers.map(f => <tr key={f.column}><th scope="row">{columnOf(d, f.column).label}{unitOf(columnOf(d, f.column))}</th><td data-number>{two(f.fill)}</td>{scaled && <><td data-number>{two(f.center)}</td><td data-number>{two(f.spread)}</td></>}</tr>)}</tbody></Scroll>}
    {categories.map(f => { const c = columnOf(d, f.column), never = c.type === 'category' ? c.values.filter(v => !f.categories.includes(v)) : []; return <div key={f.column}>
      <p>類別欄「{c.label}」變成 {f.categories.length} 欄 0 與 1{never.length > 0 && <>；訓練資料沒出現過「<strong>{never.join('、')}</strong>」，遇到就全部填 0</>}：</p>
      <ul className={styles.chips} aria-label={`${c.label}的欄`}>{f.categories.map(v => <li key={v}>{v}</li>)}{never.map(v => <li key={v} data-out>{v}（沒看過）</li>)}</ul></div>; })}
    {l.strengths && <Kept l={l}/>}
    <Scroll name="一列資料走過流程" tall={l.columns.length > 12}><caption>第 {row + 1} 列走過流程：最右邊的數字才進模型</caption>
      <Head names={['做好的欄', '原始值', '進模型的數字']}/>
      <tbody><Way d={d} l={l} row={row}/></tbody></Scroll>
    <p aria-live="polite">最後是{modelName(pipe.model).replace(/^k/, ' k')}：「{classes[1]}」的機率 <strong>{three(said.p)}</strong>，所以答「{classes[said.said]}」；實際是「{truth}」，{classes[said.said] === truth ? '答對了' : '答錯了'}。</p>
    <p className={base.muted}>換一折{at.keep !== undefined && '，或換留下的欄數'}，每一步學到的數字都會跟著變。</p>
  </>;
}
const Kept = ({ l }: { l: Learned }) => <Scroll name="選欄" tall={l.columns.length > 12}><caption>選欄：留下和答案關聯最強的 {l.kept.length} 欄</caption>
  <Head names={['做好的欄', '相關係數的大小', '留下嗎']}/>
  <tbody>{l.columns.map((c, j) => <tr key={c.id} data-judged={l.kept.includes(j) || undefined}><th scope="row">{c.label}</th><td data-number>{three(l.strengths![j])}</td><td>{l.kept.includes(j) ? '留下' : '不用'}</td></tr>)}</tbody></Scroll>;
function Way({ d, l, row }: { d: MlDataset; l: Learned; row: number }) {
  let j = 0;
  return l.fitted.flatMap(f => {
    const v = rowsOf(d)[row][columnIndex(d, f.column)], into = f.type === 'number' ? [((typeof v === 'number' ? v : f.fill) - f.center) / f.spread] : f.categories.map(k => k === (v ?? f.fill) ? 1 : 0);
    return into.map(n => { const at = j++, c = l.columns[at]; return <tr key={c.id}><th scope="row">{c.label}</th><td data-number>{raw(v)}</td><td data-number>{l.kept.includes(at) ? f.type === 'number' ? two(n) : n : '不用'}</td></tr>; });
  });
}

// ---- the steps inside the folds, and learned before them -------------------------------------------------------------------------
function LeakView({ d, pipe, folds, pickFolds, pickKeep }: Seen) {
  const { inside, outside, final, before, parts } = useMemo(() => {
    const parts = pipeParts(d, pipe);
    return { inside: pipeScores(d, pipe, folds, 'inside'), outside: pipeScores(d, pipe, folds, 'outside'), final: pipeFinal(d, pipe), before: learn(d, pipe, parts.learning), parts };
  }, [d, pipe, folds]);
  const names = ['每一折裡面才學', '切折之前先學'], lines = [inside, outside], keptIn = (l: Learned) => l.kept.map(j => l.columns[j].label).join('、'), chooses = pipe.keep !== undefined;
  return <>
    <div className={styles.controls}>{pickKeep}{pickFolds}</div>
    <p role="status" aria-live="polite">平均準確率：{names[0]}是 <strong>{three(inside.mean)}</strong>，{names[1]}是 <strong>{three(outside.mean)}</strong>；從頭到尾沒用過的測試集（{parts.held.length} 列）是 <strong>{three(final)}</strong>。</p>
    <Plot x={axisFor(0, folds.length + 0.5)} y={axisFor(0, 1)} xName="第幾折" yName="準確率" label="兩種做法在每一折的準確率；數字見下方表格">{(px, py) => lines.map((s, way) => <g key={way}>
      <polyline points={polyline(s.folds.map((v, i) => ({ x: i + 1, y: v! })), px, py)} className={styles.series} data-series={way}/>
      <g className={styles.point} data-series={way}>{s.folds.map((v, i) => <g key={i}>{MARKERS[way](px(i + 1), py(v!))}</g>)}</g></g>)}</Plot>
    <Legend label="兩種做法的圖例" items={names.map((name, kind) => ({ name, kind }))}/>
    <Scroll name="每一折的準確率"><caption>同樣的折、同樣的模型，只差前處理從哪些列學</caption>
      <Head names={['第幾折', names[0], names[1], ...chooses ? ['這一折裡面留下的欄'] : []]}/>
      <tbody>{folds.map((_, i) => <tr key={i}><th scope="row">{i + 1}</th><td data-number>{three(inside.folds[i])}</td><td data-number>{three(outside.folds[i])}</td>{chooses && <td>{keptIn(inside.learned[i])}</td>}</tr>)}
        <tr data-best><th scope="row">平均</th><td data-number>{three(inside.mean)}</td><td data-number>{three(outside.mean)}</td>{chooses && <td/>}</tr></tbody></Scroll>
    <p className={base.muted}>切折之前先學：{parts.learning.length} 列一起補空白與標準化{chooses && <>，選欄也看過全部答案，每一折都用{keptIn(before)}</>}。</p>
  </>;
}

// ---- three pipelines answering together --------------------------------------------------------------------------------------------
function CombineView({ x, d, folds, at, classes, pickFolds }: Seen) {
  const [split, setSplit] = useState(true), members = x.team!.members, pipes = useMemo(() => members.map(m => m.pipe), [members]);
  const answers = useMemo(() => teamAnswers(d, pipes, folds), [d, pipes, folds]), stacked = useStack(d, pipes, folds, x.team!.inner, at.seed);
  const shown = split ? answers.filter(a => new Set(a.members.map(m => m.said)).size > 1) : answers, mark = (said: number, y: number) => `${classes[said]} ${said === y ? '✓' : '✗'}`;
  const rows = [...members.map((m, i) => ({ name: m.label, s: teamScores(folds, answers, i) })), ...(['hard', 'soft'] as const).map(w => ({ name: WAY_LABEL[w], s: teamScores(folds, answers, w) })), ...stacked.done ? [{ name: WAY_LABEL.stack, s: summary(stacked.done) }] : []];
  return <>
    <div className={styles.controls}>{pickFolds}</div>
    <div aria-live="polite"><Scroll name="各自與一起的準確率"><caption>同樣的 {folds.length} 折，{answers.length} 列各當一次考題</caption>
      <Head names={['誰來答', '平均準確率', '標準差']}/>
      <tbody>{rows.map(r => <tr key={r.name}><th scope="row">{r.name}</th><td data-number>{three(r.s.mean)}</td><td data-number>{three(r.s.sd)}</td></tr>)}</tbody></Scroll></div>
    {!stacked.done && <div className={base.vizControls}><button type="button" disabled={stacked.busy} onClick={stacked.start}>{stacked.busy ? `訓練中：${stacked.count} ／ ${folds.length} 折` : '再算堆疊的分數'}</button></div>}
    <label className={styles.check}><input type="checkbox" checked={split} onChange={e => setSplit(e.target.checked)}/>只看三個模型意見不同的列</label>
    <p role="status" aria-live="polite">{answers.length} 列裡，三個模型意見不同的有 <strong>{answers.filter(a => new Set(a.members.map(m => m.said)).size > 1).length}</strong> 列；多數決與平均機率答得不一樣的有 <strong>{answers.filter(a => a.hard !== a.soft.said).length}</strong> 列。</p>
    <Scroll name="每一列的答案" tall={shown.length > 10}><caption>「{classes[1]}」的機率，與兩種合起來的答案</caption>
      <Head names={['第幾列', ...members.map(m => m.label), WAY_LABEL.hard, WAY_LABEL.soft, '實際']}/>
      <tbody>{shown.map(a => <tr key={a.row}><th scope="row">{a.row + 1}</th>{a.members.map((m, i) => <td key={i} data-number>{two(m.p)}</td>)}<td>{mark(a.hard, a.y)}</td><td>{two(a.soft.p)} {mark(a.soft.said, a.y)}</td><td>{classes[a.y]}</td></tr>)}</tbody></Scroll>
    <p className={base.muted}>機率超過 0.5 就投「{classes[1]}」一票。✓ 是答對，✗ 是答錯。</p>
  </>;
}
/** The stack's share of right answers, fold by fold, so that no step keeps the page waiting. Started anew when the folds change. */
function useStack(d: MlDataset, pipes: PipeSpec[], folds: Fold[], inner: number, seed: number): { done?: number[]; busy: boolean; count: number; start: () => void } {
  const [run, setRun] = useState<{ folds: Fold[]; scores: number[] }>(), own = run?.folds === folds ? run : undefined;
  useEffect(() => {
    if (!own || own.scores.length === folds.length) return;
    const timer = setTimeout(() => {
      const f = folds[own.scores.length], right = (t: TeamRow) => saidBy(t, 'stack') === t.y;
      setRun({ folds, scores: [...own.scores, teamAnswers(d, pipes, [f], stackFolds(inner, seed)).filter(right).length / f.test.length] });
    }, 0);
    return () => clearTimeout(timer);
  }, [own, d, pipes, folds, inner, seed]);
  const count = own?.scores.length ?? 0;
  return { done: own && count === folds.length ? own.scores : undefined, busy: !!own && count < folds.length, count, start: () => setRun({ folds, scores: [] }) };
}
