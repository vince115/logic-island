'use client';

import { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { HYBRID_WAYS, HYBRID_WORDS, hybridRun, type HybridExplorer } from '@/lib/llm/hybrid';
import { LoadingGate } from './hydration-gate';
import { Choice } from './llm-choice';
import { Rich } from './rich';
import base from './curriculum.module.css';
import styles from './llm-explorer.module.css';

/*
 * ENG-LLM-H (docs/curriculum/LLM10_APPLICATION_ENGINES.md §5 H): the same passages by their words, by their vectors, by both, and put in order
 * again. The engine is src/lib/llm/hybrid.ts; the reranker's scores are the course's own.
 */
const score = (n: number | undefined, digits: number) => n ? n.toFixed(digits) : '—';

export function HybridExplorerView({ explorer }: { explorer: HybridExplorer }) {
  const [id, setId] = useState(explorer.question), [asked, setAsked] = useState<'first' | 'again'>('first'), [way, setWay] = useState(explorer.way);
  const q = explorer.questions.find(c => c.id === id)!, again = asked === 'again' && q.rewritten !== undefined, r = hybridRun(explorer, id, again), found = r.order(way);
  const order = [...found, ...r.rows.filter(x => x.ranks[way] === undefined)], at = r.rows.find(x => x.passage.id === q.answer)!.ranks[way], title = explorer.passages.find(p => p.id === q.answer)!.title;
  return <LoadingGate><div className={base.example} data-llm-explorer="hybrid">
    <h3>{explorer.title}</h3>
    <p className={base.muted}><Rich text={explorer.description}/></p>
    <p className={styles.illustrative}>示意資料：向量由課程的小詞典相加，重排序的分數由課程撰寫，都不是模型的輸出。BM25 與 RRF 是在這一頁照公式算的。</p>
    <Choice name="問哪一題" all={explorer.questions.map(c => ({ value: c.id, label: c.label }))} value={id} set={v => { setId(v); setAsked('first'); }}/>
    <Choice name="怎麼問" all={[{ value: 'first' as const, label: '原本的問題' }, ...(q.rewritten ? [{ value: 'again' as const, label: '改寫後的問題' }] : [])]} value={again ? 'again' : 'first'} set={setAsked}/>
    <Choice name="照哪一種排" all={HYBRID_WAYS.map(w => ({ value: w, label: HYBRID_WORDS[w] }))} value={way} set={setWay}/>
    <div className={base.vizControls}><button type="button" onClick={() => { setId(explorer.question); setAsked('first'); setWay(explorer.way); }}><RotateCcw size={14} aria-hidden/>恢復預設設定</button></div>
    <div className={styles.note} aria-live="polite">
      <p>查的是「{r.text}」。寫著答案的是「{title}」。</p>
      <p>{at === undefined ? `「${HYBRID_WORDS[way]}」沒有找到它。` : `「${HYBRID_WORDS[way]}」把它排在第 ${at} 名，${at <= explorer.k ? '有取回' : '沒有取回'}（取前 ${explorer.k} 名）。`}</p>
    </div>
    <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="每一段的名次與分數">
      <table className={`${styles.table} ${styles.sentences}`}><caption>照「{HYBRID_WORDS[way]}」排；— 是沒有找到，或沒有交給重排序</caption>
        <thead><tr><th scope="col">名次</th><th scope="col">段落</th><th scope="col">BM25</th><th scope="col">向量</th><th scope="col">RRF</th><th scope="col">重排序</th><th scope="col">命中的詞</th></tr></thead>
        <tbody>{order.map(x => <tr key={x.passage.id} data-near={(x.ranks[way] ?? Infinity) <= explorer.k || undefined}><td>{x.ranks[way] ?? '—'}</td><th scope="row">{x.passage.title}：{x.passage.text}</th><td>{score(x.bm25, 3)}</td><td>{score(x.vector, 3)}</td><td>{score(x.rrf, 4)}</td><td>{score(x.rerank, 2)}</td><td>{x.words.join('、') || '沒有'}</td></tr>)}</tbody>
      </table>
    </div>
  </div></LoadingGate>;
}
