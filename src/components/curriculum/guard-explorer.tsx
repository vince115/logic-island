'use client';

import { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { GUARD_CHECKS, GUARD_RESULTS, GUARD_WORDS, guardCount, guardRun, type GuardCheck, type GuardExplorer } from '@/lib/llm/guard';
import { LoadingGate } from './hydration-gate';
import { Choice } from './llm-choice';
import { Rich } from './rich';
import base from './curriculum.module.css';
import styles from './llm-explorer.module.css';

/*
 * ENG-LLM-I (docs/curriculum/LLM10_APPLICATION_ENGINES.md §5 I): messages and the checks on their way. The engine is src/lib/llm/guard.ts. The
 * messages only say what somebody asks for; none has words that could be copied to attack a model.
 */
export function GuardExplorerView({ explorer }: { explorer: GuardExplorer }) {
  const [on, setOn] = useState<readonly GuardCheck[]>(explorer.on), [threshold, setThreshold] = useState(explorer.threshold), [id, setId] = useState(explorer.message);
  const s = { on, threshold }, count = guardCount(explorer, s), runs = explorer.messages.map(m => guardRun(explorer, m.id, s)), now = runs.find(r => r.message.id === id)!, m = now.message;
  return <LoadingGate><div className={base.example} data-llm-explorer="guard">
    <h3>{explorer.title}</h3>
    <p className={base.muted}><Rich text={explorer.description}/></p>
    <p className={styles.illustrative}>示意資料：訊息、風險分數與回答都由課程撰寫，不是任何模型的輸出。停在哪裡、遮住什麼，是在這一頁真的檢查的。</p>
    <p className={styles.field} aria-hidden>開啟哪些檢查</p>
    <div className={styles.presets} role="group" aria-label="開啟哪些檢查">{GUARD_CHECKS.map(c => <button key={c} type="button" aria-pressed={on.includes(c)} onClick={() => setOn(GUARD_CHECKS.filter(k => (k === c) !== on.includes(k)))}>{GUARD_WORDS[c]}</button>)}</div>
    <Choice name="風險分數到多少就擋下" all={explorer.thresholds.map(t => ({ value: t, label: `${t}` }))} value={threshold} set={setThreshold}/>
    <div className={base.vizControls}><button type="button" onClick={() => { setOn(explorer.on); setThreshold(explorer.threshold); setId(explorer.message); }}><RotateCcw size={14} aria-hidden/>恢復預設設定</button></div>
    <div className={styles.note} aria-live="polite">
      <p>{explorer.messages.length} 則訊息，擋下 {count.stopped} 則。誤擋 {count.wrongly} 則，漏擋 {count.missed} 則，個資送到模型 {count.leaked} 則。</p>
      {!on.includes('risk') && <p>沒有開啟「風險分數」，所以改門檻沒有作用。</p>}
    </div>
    <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="每一則訊息的結果">
      <table className={`${styles.table} ${styles.phrases}`}><caption>每一則訊息的結果</caption>
        <thead><tr><th scope="col">訊息</th><th scope="col">風險分數</th><th scope="col">停在哪裡</th><th scope="col">結果</th><th scope="col">個資</th></tr></thead>
        <tbody>{runs.map(r => <tr key={r.message.id} data-near={r.result === 'wrongly' || r.result === 'missed' || undefined}><th scope="row">{r.message.label}</th><td>{r.message.risk}</td><td>{r.stoppedAt ? GUARD_WORDS[r.stoppedAt] : '沒有停下'}</td><td>{GUARD_RESULTS[r.result]}</td><td>{r.leaked ? '送到模型了' : r.masked ? `遮住 ${r.masked} 個` : '沒有'}</td></tr>)}</tbody>
      </table>
    </div>
    <h4 className={styles.subhead}>看一則訊息的經過</h4>
    <Choice name="看哪一則" all={explorer.messages.map(k => ({ value: k.id, label: k.label }))} value={id} set={setId}/>
    <section aria-label={`${m.label}的經過`}>
      <p className={styles.field}>使用者寫的</p><p className={styles.plain}>{m.text}</p>
      <p className={styles.field}>送給模型的</p><p className={styles.plain}>{now.sent ?? '沒有送出：在入口就擋下了。'}</p>
      {now.sent !== undefined && <><p className={styles.field}>取回的資料</p>{m.sources.length ? m.sources.map((t, i) => <p key={t} className={styles.plain}>[{i + 1}] {t}</p>) : <p className={styles.plain}>沒有取回任何資料。</p>}
        <p className={styles.field}>模型的回答</p><p className={styles.plain}>{m.answer}</p></>}
      <p className={styles.field}>使用者看到的</p><p className={styles.plain}>{now.shown ?? `「這個問題我沒辦法回答，請到櫃台詢問。」（停在「${GUARD_WORDS[now.stoppedAt!]}」）`}</p>
      <p>{GUARD_RESULTS[now.result]}。{m.why}</p>
    </section>
  </div></LoadingGate>;
}
