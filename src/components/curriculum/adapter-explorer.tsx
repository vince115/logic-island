'use client';

import { useMemo, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { HELD, inGb, KINDS, learned, methodsOf, roomOf, STEPS, trainAll, type AdapterExplorer, type MemoryExplorer, type Method, type RankExplorer, type TuningKind } from '@/lib/llm/adapter';
import { LoadingGate } from './hydration-gate';
import { Choice } from './llm-choice';
import { Rich } from './rich';
import base from './curriculum.module.css';
import styles from './llm-explorer.module.css';

/*
 * ENG-LLM-K (docs/curriculum/LLM21_MODEL_AND_CAPSTONE_ENGINES.md §6 K): what a low rank can learn, and how much room tuning takes. The engine is src/lib/llm/adapter.ts:
 * it really trains, but an 8 × 8 matrix and not a language model, and the page says so.
 */
const nameOf = (m: Method) => m === 'none' ? '不調整' : m === 'full' ? '全部微調' : `LoRA，秩 ${m}`, three = (v: number) => v.toFixed(3);

function RankView({ explorer }: { explorer: RankExplorer }) {
  const [method, setMethod] = useState<Method>(explorer.method), [size, setSize] = useState(explorer.size), all = useMemo(() => trainAll(explorer, size), [explorer, size]);
  const run = all.find(t => t.method === method)!, best = all.reduce((p, c) => c.held < p.held ? c : p), low = run.shown.reduce((p, c) => c.held < p.held ? c : p), worse = run.held > 1.1 * low.held;
  return <div className={base.example} data-llm-explorer="rank">
    <h3>{explorer.title}</h3>
    <p className={base.muted}><Rich text={explorer.description}/></p>
    <p className={styles.illustrative}>這裡真的在訓練，但對象是 8 × 8 的數字表，不是語言模型。資料由固定的種子產生，需要的改變剛好是秩 {explorer.change}，所以「哪一個秩最好」是題目設計的結果。</p>
    <Choice name="怎麼訓練" all={methodsOf(explorer).map(m => ({ value: m, label: nameOf(m) }))} value={method} set={setMethod}/>
    <Choice name="有幾筆訓練資料" all={explorer.sizes.map(s => ({ value: s, label: `${s} 筆` }))} value={size} set={setSize}/>
    <div className={base.vizControls}><button type="button" onClick={() => { setMethod(explorer.method); setSize(explorer.size); }}><RotateCcw size={14} aria-hidden/>恢復預設設定</button></div>
    <div className={styles.note} aria-live="polite">
      <p>{nameOf(method)}：學習 {learned(method)} 個數字。{method !== 'none' && `${STEPS} 步之後，`}訓練誤差 {three(run.train)}，評估誤差 {three(run.held)}。</p>
      <p>{method === 'none' ? '沒有訓練，所以兩個誤差都不會變。' : worse ? `評估誤差在第 ${low.step} 步只有 ${three(low.held)}，後來又變高：這是過擬合。` : '在下面列出的步數裡，評估誤差沒有明顯變高。'}</p>
    </div>
    <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="訓練中的誤差">
      <table className={styles.table}><caption>{nameOf(method)}，{size} 筆：訓練中的誤差</caption>
        <thead><tr><th scope="col">第幾步</th><th scope="col">訓練誤差</th><th scope="col">評估誤差</th></tr></thead>
        <tbody>{run.shown.map(s => <tr key={s.step}><th scope="row">{s.step}</th><td>{three(s.train)}</td><td>{three(s.held)}</td></tr>)}</tbody>
      </table>
    </div>
    <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="每一種方法的結果">
      <table className={`${styles.table} ${styles.phrases}`}><caption>{size} 筆：每一種方法的結果</caption>
        <thead><tr><th scope="col">方法</th><th scope="col">學習的數字</th><th scope="col">訓練誤差</th><th scope="col">評估誤差</th></tr></thead>
        <tbody>{all.map(t => <tr key={t.method} data-near={t.method === method || undefined}><th scope="row">{nameOf(t.method)}{t.method === method && '（目前）'}</th><td>{t.learned}</td><td>{three(t.train)}</td><td>{three(t.held)}{t === best && '（最低）'}</td></tr>)}</tbody>
      </table>
    </div>
    <p className={base.muted}>評估誤差用另外 {HELD} 筆資料計算，訓練時沒有看過。</p>
  </div>;
}

const KIND: Readonly<Record<TuningKind, string>> = { full: '全部微調', lora: 'LoRA', qlora: 'QLoRA（4 bit）' }, gb = (bytes: number) => { const v = inGb(bytes); return `${v >= 1 || v === 0 ? v.toFixed(2) : v.toFixed(3)} GB`; };
function MemoryView({ explorer }: { explorer: MemoryExplorer }) {
  const [kind, setKind] = useState<TuningKind>(explorer.kind), [rank, setRank] = useState(explorer.rank), r = roomOf(explorer, kind, rank), most = roomOf(explorer, 'full', rank).total;
  const parts: [string, number][] = [['不會變的權重', r.frozen], ['要學習的權重', r.weights], ['梯度', r.slopes], ['最佳化器的狀態', r.states]];
  return <div className={base.example} data-llm-explorer="memory">
    <h3>{explorer.title}</h3>
    <p className={base.muted}><Rich text={explorer.description}/></p>
    <p className={styles.illustrative}>虛構的模型：{explorer.params.toLocaleString('en-US')} 個參數，{explorer.layers} 層，寬 {explorer.width}，每層有 {explorer.matrices} 個矩陣加上 LoRA。只算這四項，沒有算中間結果，所以實際需要更多。</p>
    <Choice name="微調的方法" all={KINDS.map(k => ({ value: k, label: KIND[k] }))} value={kind} set={setKind}/>
    <Choice name="LoRA 的秩" all={explorer.ranks.map(v => ({ value: v, label: `${v}` }))} value={rank} set={setRank}/>
    <div className={base.vizControls}><button type="button" onClick={() => { setKind(explorer.kind); setRank(explorer.rank); }}><RotateCcw size={14} aria-hidden/>恢復預設設定</button></div>
    <div className={styles.note} aria-live="polite">
      <p>{KIND[kind]}{kind !== 'full' && `，秩 ${rank}`}：一共 {gb(r.total)}。</p>
      <p>要學習 {r.learned.toLocaleString('en-US')} 個數字，是全部參數的 {(r.learned / explorer.params * 100).toFixed(2)}%。{kind === 'full' && '全部微調不用 LoRA，改秩沒有作用。'}</p>
    </div>
    <p className={styles.field}>每一項占多少（滿格是全部微調的 {gb(most)}）</p>
    <ul className={`${styles.bars} ${styles.aligned}`} aria-label="每一項占多少">{parts.map(([label, bytes]) => <li key={label}>
      <span>{label}</span><span className={styles.barTrack} aria-hidden><span className={styles.barFill} style={{ width: `${bytes / most * 100}%` }}/></span><span className={styles.barText}>{gb(bytes)}</span>
    </li>)}</ul>
    <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="三種方法的比較">
      <table className={styles.table}><caption>三種方法，秩 {rank}</caption>
        <thead><tr><th scope="col">方法</th><th scope="col">不會變的權重</th><th scope="col">學習用的三項</th><th scope="col">合計</th></tr></thead>
        <tbody>{KINDS.map(k => { const v = roomOf(explorer, k, rank); return <tr key={k} data-near={k === kind || undefined}><th scope="row">{KIND[k]}{k === kind && '（目前）'}</th><td>{gb(v.frozen)}</td><td>{gb(v.total - v.frozen)}</td><td>{gb(v.total)}</td></tr>; })}</tbody>
      </table>
    </div>
  </div>;
}

export function AdapterExplorerView({ explorer }: { explorer: AdapterExplorer }) {
  return <LoadingGate>{explorer.view === 'rank' ? <RankView explorer={explorer}/> : <MemoryView explorer={explorer}/>}</LoadingGate>;
}
