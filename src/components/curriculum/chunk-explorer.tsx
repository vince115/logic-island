'use client';

import { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { CHUNK_WORDS, chunkRun, type ChunkExplorer } from '@/lib/llm/chunking';
import { LoadingGate } from './hydration-gate';
import { Choice } from './llm-choice';
import { Rich } from './rich';
import base from './curriculum.module.css';
import styles from './llm-explorer.module.css';

/*
 * ENG-LLM-H (docs/curriculum/LLM10_APPLICATION_ENGINES.md §5 H): one document cut in three ways, and which chunk is found first. The engine is
 * src/lib/llm/chunking.ts.
 */
export function ChunkExplorerView({ explorer }: { explorer: ChunkExplorer }) {
  const [id, setId] = useState(explorer.question), [way, setWay] = useState(explorer.way), [size, setSize] = useState(explorer.size), [overlap, setOverlap] = useState(explorer.overlap);
  const q = explorer.questions.find(c => c.id === id)!, r = chunkRun(explorer, id, { way, size, overlap }), place = new Map(r.all.map((h, i) => [h.number, i + 1]));
  return <LoadingGate><div className={base.example} data-llm-explorer="chunk">
    <h3>{explorer.title}</h3>
    <p className={base.muted}><Rich text={explorer.description}/></p>
    <p className={styles.illustrative}>示意資料：大小用字數算，方便你數；真正的系統多半用 token 算。向量由課程的小詞典相加，不是 embedding 模型算的。</p>
    <Choice name="問哪一題" all={explorer.questions.map(c => ({ value: c.id, label: c.label }))} value={id} set={setId}/>
    <Choice name="怎麼切" all={explorer.ways.map(w => ({ value: w, label: CHUNK_WORDS[w] }))} value={way} set={setWay}/>
    <Choice name="一段最多幾個字" all={explorer.sizes.map(n => ({ value: n, label: `${n} 字` }))} value={size} set={setSize}/>
    <Choice name="重疊幾個字" all={explorer.overlaps.map(n => ({ value: n, label: `${n} 字` }))} value={overlap} set={setOverlap}/>
    <div className={base.vizControls}><button type="button" onClick={() => { setId(explorer.question); setWay(explorer.way); setSize(explorer.size); setOverlap(explorer.overlap); }}><RotateCcw size={14} aria-hidden/>恢復預設設定</button></div>
    <div className={styles.note} aria-live="polite">
      <p>切成 {r.chunks.length} 段，取前 {explorer.k} 段，共 {r.sent} 個字。第 1 名的分數是 {r.all[0].score.toFixed(3)}。</p>
      <p>{r.rank === undefined ? '答案被切成兩半，沒有任何一段有完整的答案。' : r.found ? `取回的段落裡有完整的答案，排第 ${r.rank} 名。` : `有一段有完整的答案，但是排第 ${r.rank} 名，沒有取回。`}</p>
    </div>
    <p>要找的答案：「{q.evidence}」</p>
    <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="切出來的每一段">
      <table className={`${styles.table} ${styles.sentences}`}><caption>切出來的每一段，照原文的順序</caption>
        <thead><tr><th scope="col">段</th><th scope="col">內容</th><th scope="col">名次</th><th scope="col">分數</th><th scope="col">完整的答案</th></tr></thead>
        <tbody>{r.chunks.map((c, i) => { const rank = place.get(i + 1)!, h = r.all[rank - 1]; return <tr key={i} data-near={rank <= explorer.k || undefined}><td>{i + 1}</td><th scope="row" className={styles.cut}>{c.heading !== undefined && <span className={base.muted}>標題：{c.heading}<br/></span>}{c.text}</th><td>{rank}{rank <= explorer.k ? '，取回' : ''}</td><td>{h.score.toFixed(3)}</td><td>{h.has ? '有' : '沒有'}</td></tr>; })}</tbody>
      </table>
    </div>
  </div></LoadingGate>;
}
