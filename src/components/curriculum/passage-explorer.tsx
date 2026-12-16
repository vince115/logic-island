'use client';

import { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { OUTCOMES, ragRun, SUPPORT, type RagExplorer } from '@/lib/llm/retrieval';
import { LoadingGate } from './hydration-gate';
import { Choice } from './llm-choice';
import { Rich } from './rich';
import base from './curriculum.module.css';
import styles from './llm-explorer.module.css';

/*
 * ENG-LLM-H (docs/curriculum/LLM10_APPLICATION_ENGINES.md §5 H): passages looked up for a question, the prompt they go into, and an answer held
 * against them. The engine is src/lib/llm/retrieval.ts. The answers are the course's own, and nothing is sent anywhere.
 */
export function PassageExplorerView({ explorer }: { explorer: RagExplorer }) {
  const [id, setId] = useState(explorer.question), [k, setK] = useState(explorer.k);
  const r = ragRun(explorer, id, k), { label, why } = OUTCOMES[r.outcome];
  return <LoadingGate><div className={base.example} data-llm-explorer="answer">
    <h3>{explorer.title}</h3>
    <p className={base.muted}><Rich text={explorer.description}/></p>
    <p className={styles.illustrative}>示意資料：向量由課程的小詞典相加，不是 embedding 模型算的；回答也由課程撰寫，不是任何模型的輸出。排名、提示和出處的查證是在這一頁算的。</p>
    <Choice name="問哪一題" all={explorer.questions.map(q => ({ value: q.id, label: q.label }))} value={id} set={setId}/>
    <Choice name="取回幾段" all={explorer.ks.map(n => ({ value: n, label: `${n} 段` }))} value={k} set={setK}/>
    <div className={base.vizControls}><button type="button" onClick={() => { setId(explorer.question); setK(explorer.k); }}><RotateCcw size={14} aria-hidden/>恢復預設設定</button></div>
    <div className={styles.note} aria-live="polite">
      <p>{label}。{why}</p>
      <p>{r.evidenceRank === undefined ? '沒有任何一段寫到這題的答案。' : `寫著答案的那一段排第 ${r.evidenceRank} 名，這次取前 ${k} 名。`}</p>
    </div>
    <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="所有段落的排名">
      <table className={`${styles.table} ${styles.sentences}`}><caption>所有段落的排名</caption>
        <thead><tr><th scope="col">名次</th><th scope="col">段落</th><th scope="col">分數</th><th scope="col">這一次</th><th scope="col">詞典裡的詞</th></tr></thead>
        <tbody>{r.all.map((h, i) => <tr key={h.passage.id} data-near={i < k || undefined}><td>{i + 1}</td><th scope="row">{h.passage.title}：{h.passage.text}</th><td>{h.score.toFixed(3)}</td><td>{i < k ? '取回' : '沒有取回'}</td><td>{h.words.join('、')}</td></tr>)}</tbody>
      </table>
    </div>
    <h4 className={styles.subhead}>送給模型的提示</h4>
    <pre className={styles.plain} tabIndex={0} role="region" aria-label="送給模型的提示">{r.prompt}</pre>
    <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="回答和出處">
      <table className={`${styles.table} ${styles.sentences}`}><caption>回答和出處</caption>
        <thead><tr><th scope="col">回答的每一句</th><th scope="col">出處</th><th scope="col">查證</th></tr></thead>
        <tbody>{r.claims.map(({ claim, mark, support }) => <tr key={claim.text}><th scope="row">{claim.text}</th><td>{mark || '沒有'}</td><td>{r.answer.declines ? '說明沒有資料，不用出處' : SUPPORT[support]}</td></tr>)}</tbody>
      </table>
    </div>
  </div></LoadingGate>;
}
