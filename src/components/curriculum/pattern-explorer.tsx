'use client';

import { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { PATTERN_WORDS, patternRun, patternTotals, promptsOf, TASK_WORDS, WHO_WORDS, type PatternEvent, type PatternExplorer } from '@/lib/agent/patterns';
import { LoadingGate } from './hydration-gate';
import { Choice } from './llm-choice';
import { Rich } from './rich';
import base from './curriculum.module.css';
import styles from './llm-explorer.module.css';

/*
 * AE2 `patterns` (docs/curriculum/AG0_AGENT_CAPABILITY.md §5): the same requests through six ways of putting model calls together. The engine is
 * src/lib/agent/patterns.ts: what comes out follows from what each call is given; the tasks and the numbers are the lesson's.
 */
const OWN = '示意資料：工作、token 和秒數都是課程寫的。這裡用固定的規則代替真的模型：一次呼叫最多顧到幾件事，指示裡每多一類規則就少一件。真的模型不會這麼整齊，要用自己的例子測試。';
const n = (v: number) => v.toLocaleString('en-US');
export function PatternExplorerView({ explorer }: { explorer: PatternExplorer }) {
  const [id, setId] = useState(explorer.case), [pattern, setPattern] = useState(explorer.pattern), c = explorer.cases.find(k => k.id === id)!, run = patternRun(explorer, pattern, id), all = patternTotals(explorer, pattern);
  const task = (t: string) => explorer.tasks.find(k => k.id === t)!, kind = (k: string) => explorer.kinds.find(j => j.id === k)!.label, list = (tasks: readonly string[]) => tasks.map(t => `「${task(t).label}」`).join('、'), wrong = run.fates.filter(f => f.fate !== 'done');
  const does = (e: PatternEvent) => e.who === 'sort' ? `這一封是「${kind(c.kinds[0])}」` : e.who === 'split' ? `分給 ${run.events.filter(k => k.who === 'work').length} 個工作者` : e.who === 'join' ? '把結果合成一封回覆' : e.who === 'check' ? e.tasks.length ? `還不對：${list(e.tasks)}` : '全部通過' : e.tasks.length ? list(e.tasks) : '這一封不需要';
  return <LoadingGate><div className={base.example} data-agent-explorer="patterns">
    <h3>{explorer.title}</h3>
    <p className={base.muted}><Rich text={explorer.description}/></p>
    <p className={styles.illustrative}>{OWN}</p>
    <p className={styles.plain}>要做的事：{explorer.request}</p>
    <Choice name="例子" all={explorer.cases.map(k => ({ value: k.id, label: k.label }))} value={id} set={setId}/>
    <Choice name="模式" all={explorer.offered.map(value => ({ value, label: PATTERN_WORDS[value] }))} value={pattern} set={setPattern}/>
    <div className={base.vizControls}><button type="button" onClick={() => { setId(explorer.case); setPattern(explorer.pattern); }}><RotateCcw size={14} aria-hidden/>恢復預設設定</button></div>
    <div className={styles.note} aria-live="polite">
      <p>{PATTERN_WORDS[pattern]}：{wrong.length ? `${run.fates.length} 件事裡，有 ${wrong.length} 件不對。` : `${run.fates.length} 件事都做對了。`}</p>
      <p>呼叫模型 {run.events.length} 次，共 {n(run.tokens)} 個 token、{run.seconds} 秒。要寫 {promptsOf(explorer, pattern)} 份指示。</p>
      <p>全部 {explorer.cases.length} 個例子：{all.right} 個完全做對，共 {n(all.tokens)} 個 token，最慢的 {all.slowest} 秒。</p>
    </div>
    <h4 className={styles.subhead}>這個例子要做的事</h4>
    <ul className={styles.ranking}>{run.fates.map(f => <li key={f.task}><strong>{TASK_WORDS[f.fate]}</strong>：{task(f.task).label}</li>)}</ul>
    <h4 className={styles.subhead}>經過</h4>
    <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="經過">
      <table className={styles.table}><caption>每一次呼叫從第幾秒到第幾秒，拿到哪些規則，做了什麼。開始時間相同的同時進行。</caption>
        <thead><tr><th scope="col">次</th><th scope="col">時間（秒）</th><th scope="col">這一次呼叫</th><th scope="col">帶著的規則</th><th scope="col">做了什麼</th></tr></thead>
        <tbody>{run.events.map((e, i) => <tr key={i}><th scope="row">{i + 1}</th><td>{e.at}–{e.to}</td><td>{WHO_WORDS[e.who]}</td><td>{e.rules.map(kind).join('、') || '沒有'}</td><td>{does(e)} <span className={base.muted}>（讀 {n(e.input)} 個 token，寫 {n(e.output)} 個）</span></td></tr>)}</tbody>
      </table>
    </div>
    <details className={base.details}><summary>事先寫好的安排</summary>
      <ul className={styles.ranking}>
        {explorer.offered.includes('chain') && <li>提示串接的步驟：{explorer.steps.map(list).join(' → ')}</li>}
        {explorer.offered.includes('parallel') && <li>平行化的部分：{explorer.parts.map(list).join('；')}</li>}
        <li>指示只帶一類規則時，一次呼叫最多顧到 {explorer.focus} 件事。</li>
        {explorer.tasks.filter(t => t.needs).map(t => <li key={t.id}>「{t.label}」要先知道「{task(t.needs!).label}」的結果。</li>)}
      </ul>
    </details>
  </div></LoadingGate>;
}
