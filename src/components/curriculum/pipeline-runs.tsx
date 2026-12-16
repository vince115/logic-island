'use client';

import { useId, useRef, useState, type ReactNode } from 'react';
import { Play, RotateCcw } from 'lucide-react';
import { affectedModels, evaluateModel, modelInputs, productionOf, questionInputs, registryOf, type Evaluation, type Pipeline, type PipelineRegistry, type PipelineRun, type StageRun, type Versions } from '@/lib/devops/pipeline';
import { MAX_RUNS, metricLabel, modelById, percent } from '@/lib/devops/pipeline-check';
import { PIPELINE_VIEWS, type PipelineExplorer } from '@/lib/devops/types';
import { LoadingGate } from './hydration-gate';
import { Rich } from './rich';
import base from './curriculum.module.css';
import styles from './devops-explorer.module.css';

/*
 * OPS09, devops-explorer stage D7 (docs/curriculum/OPS5_ENGINES.md §5): the runs of a machine-learning pipeline and what its
 * cache saves, where each registered model comes from, and two models on the same questions. Menus and buttons only; the
 * stages are an ordered list, and everything a colour says is said in words.
 */
const label = (p: Pipeline, input: string) => p.sources.find(s => s.id === input)!.label;
const named = (p: Pipeline, v: Versions, inputs: readonly string[]) => inputs.map(i => `${label(p, i)} ${v[i]}`).join('、');
const only = (v: Versions) => Object.values(v).join('、');

function Choice({ id, name, value, options, set }: { id: string; name: string; value: string; options: [value: string, text: string][]; set: (v: string) => void }) {
  return <><label htmlFor={id}>{name}</label><select id={id} className={styles.select} value={value} onChange={e => set(e.target.value)}>{options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></>;
}
function Table({ caption, head, rows, current }: { caption: string; head: string[]; rows: string[][]; current?: number }) {
  return <div className={styles.tableWrap}><table className={`${styles.table} ${styles.records}`}><caption>{caption}</caption>
    <thead><tr>{head.map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>
    <tbody>{rows.map((r, i) => <tr key={i} data-current={i === current ? '' : undefined}><th scope="row">{r[0]}</th>{r.slice(1).map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody>
  </table></div>;
}

const STATE: Record<StageRun['state'], (s: StageRun) => string> = { ran: s => `執行 ${s.minutes} 分鐘`, cached: () => '用之前的結果，0 分鐘', failed: s => `沒有通過，${s.minutes} 分鐘`, skipped: () => '略過', waiting: () => '等待核准' };
function why(p: Pipeline, run: PipelineRun, s: StageRun, first: boolean): string {
  if (s.gate) return `${metricLabel(p, s.gate.metric)} ${percent(s.gate.value)}，門檻 ${percent(s.gate.min)}`;
  if (s.state !== 'ran') return s.state === 'cached' ? '同樣的輸入執行過' : '';
  return first ? '第一次執行' : s.changed.length ? s.changed.map(i => `${label(p, i)}換成 ${run.versions[i]}`).join('、') : '之前沒有完成';
}

export function PipelineRunsView({ explorer: x }: { explorer: PipelineExplorer }) {
  const id = useId(), p = x.pipeline, shown = (v: typeof PIPELINE_VIEWS[number]) => (x.views ?? PIPELINE_VIEWS).includes(v), makes = modelInputs(p), asks = questionInputs(p), evaluate = p.stages.find(s => s.kind === 'evaluate');
  const result = useRef<HTMLDivElement>(null);
  /** The learner's own runs, and the evaluations added for a comparison. */
  const [own, setOwn] = useState<Versions[]>([]), [more, setMore] = useState<Evaluation[]>([]), [at, setAt] = useState<number>();
  const labels = [...x.runs.map(r => r.label), ...own.map(() => '你的執行')], made: PipelineRegistry = registryOf(p, [...x.runs.map(r => r.change), ...own]);
  let evaluations = made.evaluations, extra = 0;
  for (const e of more) { const done = evaluateModel(p, { evaluations }, e.model, e.on); evaluations = done.evaluations; extra += done.minutes; }
  const { runs, models } = made, n = Math.min(at ?? runs.length - 1, runs.length - 1), run = runs[n], ran = run.stages.filter(s => s.state === 'ran').length;
  const [next, setNext] = useState<Versions>(), versions = next ?? runs.at(-1)!.versions, full = runs.length >= MAX_RUNS;
  const [model, setModel] = useState(models.at(-1)!.id), [bad, setBad] = useState(`${makes[0]} ${p.sources.find(s => s.id === makes[0])!.versions[0]}`);
  const [a, setA] = useState((models.findLast(m => m.id !== x.champion) ?? models[0]).id), [b, setB] = useState(x.champion ?? models[0].id), [on, setOn] = useState<Versions>(() => Object.fromEntries(asks.map(i => [i, runs[0].versions[i]])));
  const reset = () => { setOwn([]); setMore([]); setAt(undefined); setNext(undefined); if (!registryOf(p, x.runs.map(r => r.change)).models.some(m => m.id === a || m.id === model)) { setA(models[0].id); setModel(models[0].id); } };
  /** The models there are, also after a run of the learner's was taken back. */
  const has = (m: string) => models.some(y => y.id === m) ? m : models[0].id, names = models.map((m): [string, string] => [m.id, m.id === x.champion ? `${m.id}（正式環境）` : m.id]), shownName = (m: string) => names.find(([i]) => i === m)![1];
  const made1 = modelById(made, has(model)), from = runs.findIndex(r => makes.every(i => r.versions[i] === made1.versions[i])), [source, version] = bad.split(' '), reached = affectedModels(models, source, version);
  const left = has(a), right = has(b), absent = [left, right].filter(m => !evaluations.some(e => e.model === m && asks.every(i => e.on[i] === on[i])));
  const of = (m: string, metric: string) => productionOf(p, modelById(made, m), metric, 0, on);
  const difference = (d: number) => d === 0 ? '相同' : `${d > 0 ? '多' : '少'} ${(Math.abs(d) / 10).toFixed(1)}`;
  const product = x.product ?? '模型', productName = (m?: string) => !m ? '—' : x.product ? m.replace(/^m/, `${x.product} `) : m;
  const back = <button type="button" onClick={reset}><RotateCcw size={14} aria-hidden/>恢復課程的紀錄</button>;

  const parts: Record<typeof PIPELINE_VIEWS[number], () => ReactNode> = {
    runs: () => <>
      <div className={styles.controls}><Choice id={`${id}-run`} name="看哪一次執行" value={String(n)} set={v => setAt(Number(v))} options={runs.map((r, i) => [String(i), `第 ${i + 1} 次：${labels[i]}（${only(r.versions)}）`])}/></div>
      <div aria-live="polite">
        <p className={styles.facts}><strong>第 {n + 1} 次「{labels[n]}」{n ? '重跑' : '執行'} {ran} 個階段，共 {run.minutes} 分鐘</strong>。{run.again && `其中 ${run.again.minutes} 分鐘用來以 ${only(run.again.on)} 重新評估正式環境的 ${run.again.model}，兩個模型才用同一份題目比較。`}{runs.length} 次加起來 {runs.reduce((t, r) => t + r.minutes, 0)} 分鐘。</p>
      </div>
      <ol className={styles.stages} aria-label={`第 ${n + 1} 次執行的階段`}>{run.stages.map((s, i) => <li key={s.id} data-state={s.state}>
        <strong>{i + 1}. {p.stages[i].label}</strong><span>{STATE[s.state](s)}</span><small>{why(p, run, s, n === 0)}</small>
      </li>)}</ol>
      <h4 className={styles.subhead}>換一版輸入，再執行一次</h4>
      <div className={styles.controls}>{p.sources.map(s => <Choice key={s.id} id={`${id}-${s.id}`} name={s.label} value={versions[s.id]} set={v => setNext({ ...versions, [s.id]: v })} options={s.versions.map(v => [v, v])}/>)}</div>
      <div className={base.vizControls}><button type="button" className={base.primaryButton} onClick={() => { if (!full) { setOwn([...own, versions]); setAt(undefined); } }}><Play size={14} aria-hidden/>執行</button>{back}</div>
      <div aria-live="polite">{full && <p className={styles.facts}>最多 {MAX_RUNS} 次：按「恢復課程的紀錄」可以重新開始。</p>}</div>
      <Table caption={`每一次執行用的版本、分鐘與${product}`} current={n} head={['執行', ...p.sources.map(s => s.label), '分鐘', product]} rows={runs.map((r, i) => [`${i + 1} ${labels[i]}`, ...p.sources.map(s => r.versions[s.id]), String(r.minutes), productName(models.find(m => makes.every(k => m.versions[k] === r.versions[k]))?.id)])}/>
    </>,
    lineage: () => <>
      <Table caption="登錄的模型與評估紀錄" head={['模型', ...makes.map(i => label(p, i)), ...asks.map(i => label(p, i)), ...p.metrics.map(m => m.label)]}
        rows={models.flatMap(m => evaluations.filter(e => e.model === m.id).map(e => [shownName(m.id), ...makes.map(i => m.versions[i]), ...asks.map(i => e.on[i]), ...p.metrics.map(k => percent(productionOf(p, m, k.id, 0, e.on)))]))}/>
      <div className={styles.controls}><Choice id={`${id}-model`} name="看哪一個模型" value={made1.id} set={setModel} options={names}/></div>
      <div className={styles.note} aria-live="polite"><p>{made1.id} 來自第 {from + 1} 次執行「{labels[from]}」：{named(p, made1.versions, makes)}。{asks.length > 0 && `評估過的題目：${evaluations.filter(e => e.model === made1.id).map(e => only(e.on)).join('、')}。`}</p></div>
      <div className={styles.controls}><Choice id={`${id}-bad`} name="哪一版有問題" value={bad} set={setBad} options={makes.flatMap(i => p.sources.find(s => s.id === i)!.versions.map((v): [string, string] => [`${i} ${v}`, `${label(p, i)} ${v}`]))}/></div>
      <div className={styles.note} aria-live="polite"><p>{label(p, source)} {version} {reached.length ? `影響 ${reached.length} 個模型：${reached.join('、')}。${x.champion && reached.includes(x.champion) ? `正式環境的 ${x.champion} 也在裡面。` : ''}` : '沒有用在任何登錄的模型。'}</p></div>
    </>,
    compare: () => <>
      <div className={styles.controls}><Choice id={`${id}-a`} name="挑戰者" value={left} set={setA} options={names}/><Choice id={`${id}-b`} name="和誰比" value={right} set={setB} options={names}/>
        {asks.map(i => <Choice key={i} id={`${id}-on-${i}`} name={label(p, i)} value={on[i]} set={v => setOn({ ...on, [i]: v })} options={p.sources.find(s => s.id === i)!.versions.map(v => [v, v])}/>)}</div>
      <div ref={result} tabIndex={-1} aria-live="polite" className={styles.note}>
        {left === right ? <p>選兩個不同的模型，才有東西可以比較。</p> : absent.length ? <p><strong>不能比較：{absent.join('、')} 沒有用 {only(on)} 評估過。</strong>題目不同，分數就不能相減：先用同一份題目評估，再比較。</p>
          : <Table caption={`用 ${only(on)} 比較 ${left} 和 ${right}（差距是百分點）`} head={['指標', left, right, '差距']} rows={p.metrics.map(m => [m.label, percent(of(left, m.id)), percent(of(right, m.id)), difference(of(left, m.id) - of(right, m.id))])}/>}
        {extra > 0 && <p>為了比較，另外評估 {more.map(e => `${e.model}（${only(e.on)}）`).join('、')}，多花 {extra} 分鐘。</p>}
      </div>
      <div className={base.vizControls}>{left !== right && absent.map(m => <button key={m} type="button" onClick={() => { setMore([...more, { model: m, on }]); result.current?.focus(); }}>用 {only(on)} 評估 {m}（{evaluate?.minutes ?? 0} 分鐘）</button>)}{!shown('runs') && back}</div>
    </>,
  };
  return <LoadingGate><div className={base.example} data-devops-explorer="pipeline">
    <h3>{x.title}</h3>
    <p className={base.muted}><Rich text={x.description}/></p>
    <p className={styles.illustrative}>示意資料：分數、分鐘與版本都是課程設定的，哪些階段重跑由固定的規則算出，不是任何產品的紀錄。</p>
    {PIPELINE_VIEWS.filter(shown).map(v => <div key={v}>{parts[v]()}</div>)}
  </div></LoadingGate>;
}
