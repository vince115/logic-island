'use client';

import { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { cachedRuns, factsIn, requestAt, sentUpTo, type CacheExplorer, type CacheOrder, type ContextExplorer, type HistoryExplorer, type Strategy } from '@/lib/llm/context';
import { LoadingGate } from './hydration-gate';
import { Choice } from './llm-choice';
import { Rich } from './rich';
import { Stepper } from './visualizations';
import base from './curriculum.module.css';
import styles from './llm-explorer.module.css';

/*
 * ENG-LLM-E (docs/curriculum/LLM10_APPLICATION_ENGINES.md §5 E): what a chat sends at each turn and what it leaves out, and what a prompt
 * cache reads again. The engine is src/lib/llm/context.ts. Nothing is sent anywhere; no model wrote the conversation or its summaries.
 */
const n = (v: number) => v.toLocaleString('en-US');

export function ContextExplorerView({ explorer }: { explorer: ContextExplorer }) {
  return <LoadingGate><div className={base.example} data-llm-explorer={explorer.view}>
    <h3>{explorer.title}</h3>
    <p className={base.muted}><Rich text={explorer.description}/></p>
    {explorer.view === 'history' ? <HistoryView explorer={explorer}/> : <CacheView explorer={explorer}/>}
  </div></LoadingGate>;
}
const Reset = ({ reset }: { reset: () => void }) => <div className={base.vizControls}><button type="button" onClick={reset}><RotateCcw size={14} aria-hidden/>恢復預設設定</button></div>;
/** Parts one after the other, each on its own line: where it begins and how long it is, with its size in words. */
function Parts({ name, parts, whole }: { name: string; parts: { key: string; label: string; tokens: number; hatched?: boolean; note?: string }[]; whole: number }) {
  return <ul className={`${styles.bars} ${styles.aligned}`} aria-label={name}>{parts.map((p, i) => <li key={p.key}><span className={styles.barToken}>{p.label}</span>
    <span className={styles.barTrack} aria-hidden>{p.tokens > 0 && <span className={p.hatched ? styles.waited : styles.called} style={{ left: `${parts.slice(0, i).reduce((s, q) => s + q.tokens, 0) / whole * 100}%`, width: `${p.tokens / whole * 100}%` }}/>}</span>
    <span className={styles.barText}>{n(p.tokens)}{p.note && <small>{p.note}</small>}</span></li>)}</ul>;
}

const STRATEGY: readonly { value: Strategy; label: string }[] = [{ value: 'all', label: '全部重送' }, { value: 'truncate', label: '截斷' }, { value: 'summary', label: '摘要' }, { value: 'search', label: '檢索' }];
function HistoryView({ explorer }: { explorer: HistoryExplorer }) {
  const { turns, facts } = explorer;
  const [turn, setTurn] = useState(1), [strategy, setStrategy] = useState(explorer.strategy), [limit, setLimit] = useState(explorer.limit);
  const r = requestAt(explorer, turn, strategy, limit), known = factsIn(explorer, r);
  const how = (i: number) => r.kept.includes(i) ? '原文送出' : r.summary && i <= r.summary.upTo ? '只剩摘要' : '沒有送出';
  return <>
    <p className={styles.illustrative}>示意資料：對話和摘要都由課程撰寫，不是任何模型的輸出。為了方便數，這裡一個字算一個 token。</p>
    <Choice name="放不下時怎麼做" all={STRATEGY} value={strategy} set={setStrategy}/>
    <Choice name="上下文的上限（token）" all={explorer.limits.map(l => ({ value: l, label: String(l) }))} value={limit} set={setLimit}/>
    <Stepper at={turn - 1} count={turns.length} set={at => setTurn(at + 1)} unit="輪" label={(at, count) => `第 ${at + 1}／${count} 輪`}/>
    <Reset reset={() => { setTurn(1); setStrategy(explorer.strategy); setLimit(explorer.limit); }}/>
    <div className={styles.note} aria-live="polite">
      <p>第 {turn} 輪送出 {r.input} 個 token，最多可以送 {r.budget} 個。{r.fits ? '放得下。' : '放不下，這次呼叫會失敗。'}</p>
      {facts.filter(f => f.turn < turn).map(f => <p key={f.text}>「{f.label}」（第 {f.turn} 輪說的）：{!r.fits ? '沒有送出去。' : known.includes(f) ? '模型看得到。' : '模型看不到了。'}</p>)}
      <p>到這一輪為止，一共送出 {n(sentUpTo(explorer, turn, strategy, limit))} 個輸入 token。</p>
    </div>
    <Parts name="這一輪的用量" whole={Math.max(limit, r.input + explorer.reserve)} parts={[{ key: 'system', label: '規則', tokens: r.system }, { key: 'summary', label: '摘要', tokens: r.summarized }, { key: 'history', label: '歷史', tokens: r.history }, { key: 'question', label: '這次的問題', tokens: r.question }, { key: 'reserve', label: '留給回答', tokens: explorer.reserve, hatched: true }]}/>
    <p className={base.muted}>實心是送出的內容，斜線是留給回答的空間。單位是 token。</p>
    {r.summary && <p className={styles.plain}>摘要（第 1 到 {r.summary.upTo} 輪）：{r.summary.text}</p>}
    <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="對話與送出的部分">
      <table className={`${styles.table} ${styles.words}`}><caption>對話與送出的部分</caption>
        <thead><tr><th scope="col">輪</th><th scope="col">內容</th><th scope="col">token</th><th scope="col">這一次</th></tr></thead>
        <tbody>{turns.slice(0, turn).map((t, at) => { const i = at + 1, now = i === turn; return <tr key={i}><th scope="row">{i}</th>
          <td>使用者：{t.user}{!now && <><br/>助理：{t.answer}</>}</td><td>{[...t.user].length + (now ? 0 : [...t.answer].length)}</td><td>{now ? '這次的問題' : how(i)}</td></tr>; })}</tbody>
      </table>
    </div>
  </>;
}

const ORDER: readonly { value: CacheOrder; label: string }[] = [{ value: 'front', label: '會變的放最前面' }, { value: 'end', label: '會變的放最後面' }, { value: 'window', label: '放最後面，只留最近幾輪' }];
function CacheView({ explorer }: { explorer: CacheExplorer }) {
  const last = explorer.turns.length;
  const [order, setOrder] = useState(explorer.order), [turn, setTurn] = useState(2);
  const runs = cachedRuns(explorer, order), r = runs[turn - 1], sent = runs.reduce((s, x) => s + x.input, 0), cost = runs.reduce((s, x) => s + x.cost, 0);
  const label = (p: typeof r.parts[number]) => p.kind === 'stable' ? explorer.stable.label : p.kind === 'changing' ? explorer.changing.label : p.kind === 'question' ? '這次的問題' : `第 ${p.key.split(' ')[1]} 輪${p.key.startsWith('user') ? '問題' : '回答'}`;
  return <>
    <p className={styles.illustrative}>示意資料：大小和倍率都由課程設定。寫入算 {explorer.write} 倍，讀取算 {explorer.read} 倍；每一家服務的倍率、最短長度和保留時間都不同。這裡假設上一次的內容還在快取裡。</p>
    <Choice name="提示怎麼排" all={ORDER} value={order} set={setOrder}/>
    <Stepper at={turn - 1} count={last} set={at => setTurn(at + 1)} unit="次" label={(at, count) => `第 ${at + 1}／${count} 次呼叫`}/>
    <Reset reset={() => { setOrder(explorer.order); setTurn(2); }}/>
    <div className={styles.note} aria-live="polite">
      <p>第 {turn} 次送出 {n(r.input)} 個 token，命中 {n(r.hit)} 個。{turn === 1 ? '第一次還沒有東西可以重用。' : r.hit ? '' : '第一個部分就不同，後面的內容即使相同也不能重用。'}</p>
      <p>{last} 次合計：送出 {n(sent)} 個，費用等於不用快取時的 {n(Math.round(cost))} 個。</p>
    </div>
    <Parts name="這一次的提示" whole={r.input} parts={r.parts.map(p => ({ key: p.key, label: label(p), tokens: p.tokens, hatched: !p.hit, note: p.hit ? '命中' : '重新計算' }))}/>
    <p className={base.muted}>由上到下就是提示的順序。實心是從快取讀取，斜線是重新計算並寫入。</p>
    <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="每一次呼叫">
      <table className={styles.table}><caption>每一次呼叫</caption>
        <thead><tr><th scope="col">第幾次</th><th scope="col">送出</th><th scope="col">命中</th><th scope="col">費用（等於幾個 token）</th></tr></thead>
        <tbody>{runs.map(x => <tr key={x.turn}><th scope="row">{x.turn}</th><td>{n(x.input)}</td><td>{n(x.hit)}</td><td>{n(Math.round(x.cost))}</td></tr>)}</tbody>
      </table>
    </div>
  </>;
}
