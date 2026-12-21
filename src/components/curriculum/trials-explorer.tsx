'use client';

import { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { FAULT_WORDS, faultsOf, JUDGE_WORDS, JUDGES, passK, trialsRun, VERDICT_WORDS, type Judge, type TrialsExplorer, type TrialsSettings } from '@/lib/agent/trials';
import { LoadingGate } from './hydration-gate';
import { Choice } from './llm-choice';
import { percent } from './llm-words';
import { Rich } from './rich';
import base from './curriculum.module.css';
import styles from './llm-explorer.module.css';

/*
 * AE6 `trials` (docs/curriculum/AG0_AGENT_CAPABILITY.md §5): one set of tasks, each run many times. The engine is src/lib/agent/trials.ts; the runs are the lesson's.
 * A run is "right", "wrong", or "right in outcome and wrong in trace": always said in words, never by colour alone.
 */
const OWN = '示意資料：每一次執行的結果和軌跡都是課程寫好的，沒有呼叫任何模型，也不是真的 Agent 跑出來的。成功率的範圍把每一次都當成獨立的一次來算，真的 Agent 的幾次執行不一定互相獨立。';
export function TrialsExplorerView({ explorer }: { explorer: TrialsExplorer }) {
  const [set, setSet] = useState<TrialsSettings>(explorer.settings);
  const k = Math.min(set.k, set.samples), run = trialsRun(explorer, { ...set, k }), has = (s: keyof TrialsSettings) => explorer.switches.includes(s);
  const task = (id: string) => explorer.tasks.find(t => t.id === id)!, tool = (id: string) => explorer.tools.find(t => t.id === id)!.label;
  const ks = explorer.ks.filter(v => v <= set.samples);
  return <LoadingGate><div className={base.example} data-agent-explorer="trials">
    <h3>{explorer.title}</h3>
    <p className={base.muted}><Rich text={explorer.description}/></p>
    <p className={styles.illustrative}>{OWN}</p>
    <p className={styles.plain}>要評估的 Agent：{explorer.request}</p>
    {has('samples') && <Choice name="每一題跑幾次" all={explorer.samples.map(value => ({ value, label: `${value} 次` }))} value={set.samples} set={v => setSet(old => ({ ...old, samples: v }))}/>}
    {has('k') && <Choice name="連續幾次都成功" all={ks.map(value => ({ value, label: `連續 ${value} 次` }))} value={k} set={v => setSet(old => ({ ...old, k: v }))}/>}
    {has('judge') && <Choice name="怎麼評分" all={JUDGES.map(value => ({ value, label: JUDGE_WORDS[value] }))} value={set.judge} set={(v: Judge) => setSet(old => ({ ...old, judge: v }))}/>}
    <div className={base.vizControls}><button type="button" onClick={() => setSet(explorer.settings)}><RotateCcw size={14} aria-hidden/>恢復預設設定</button></div>
    <div className={styles.note} aria-live="polite">
      <p>{JUDGE_WORDS[set.judge]}：{explorer.tasks.length} 題各跑 {set.samples} 次，共 {run.n} 次，成功 {run.right} 次，成功率 {percent(run.rate)}。</p>
      <p>成功率的 95% 範圍：{percent(run.range[0])} 到 {percent(run.range[1])}。連續 {k} 次都成功的估計：{percent(run.pass)}。平均 {run.steps.toFixed(1)} 步。</p>
      <p>{run.lucky > 0 ? `其中 ${run.lucky} 次結果對、軌跡錯。${set.judge === 'outcome' ? '只看結果的時候，它們都算成功。' : '它們沒有算成功。'}` : '這幾次沒有結果對、軌跡錯的。'}</p>
    </div>
    <h4 className={styles.subhead}>每一題</h4>
    <ul className={styles.ranking} data-trials-tasks>{run.tasks.map(t => <li key={t.task}><strong>{task(t.task).label}</strong>：成功 {t.c}／{t.n} 次（{percent(t.rate)}），連續 {k} 次都成功的估計 {percent(t.pass)}，平均 {t.steps.toFixed(1)} 步。{t.lucky > 0 && `有 ${t.lucky} 次結果對、軌跡錯。`}</li>)}</ul>
    <h4 className={styles.subhead}>連續幾次都成功</h4>
    <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="連續幾次都成功">
      <table className={styles.table}><caption>同樣的 {set.samples} 次、{JUDGE_WORDS[set.judge]}，連續 k 次都成功的估計。</caption>
        <thead><tr><th scope="col">k</th><th scope="col">估計</th></tr></thead>
        <tbody>{ks.map(v => <tr key={v} data-near={v === k || undefined}><th scope="row">{v}</th><td>{percent(run.tasks.reduce((s, t) => s + passK(t.c, t.n, v), 0) / run.tasks.length)}</td></tr>)}</tbody>
      </table>
    </div>
    <details className={base.details}><summary>每一次執行（{explorer.tasks.length} 題，各 {set.samples} 次）</summary>
      <ul className={styles.ranking}>{run.tasks.map(t => <li key={t.task}><strong>{task(t.task).label}</strong>（要用：{task(t.task).needs.map(tool).join('、') || '沒有'}；不能用：{task(t.task).forbids.map(tool).join('、') || '沒有'}；最多 {task(t.task).limit} 步）
        <ul className={styles.ranking}>{task(t.task).runs.slice(0, set.samples).map((r, i) => <li key={i}>第 {i + 1} 次：{VERDICT_WORDS[t.verdicts[i]]}。用了{r.tools.map(tool).join('、')}，{r.steps} 步。{faultsOf(task(t.task), r).length > 0 && `軌跡的問題：${faultsOf(task(t.task), r).map(f => FAULT_WORDS[f]).join('、')}。`}</li>)}</ul></li>)}</ul>
    </details>
  </div></LoadingGate>;
}
