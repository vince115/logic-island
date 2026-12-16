'use client';

import { useState } from 'react';
import { RotateCcw, SearchCheck } from 'lucide-react';
import { chainOf, countChances, majority, VERDICT_WORDS, type ChainExplorer, type RepeatsExplorer, type VoteExplorer } from '@/lib/agent/repeats';
import { LoadingGate } from './hydration-gate';
import { Choice } from './llm-choice';
import { percent } from './llm-words';
import { Rich } from './rich';
import base from './curriculum.module.css';
import styles from './llm-explorer.module.css';

/* AE6 (docs/curriculum/AG0_AGENT_CAPABILITY.md §5): the majority of many answers, and a chain of reasoning checked step by step. The engine is src/lib/agent/repeats.ts. */
export const RepeatsExplorerView = ({ explorer }: { explorer: RepeatsExplorer }) => explorer.view === 'vote' ? <VoteView explorer={explorer}/> : <ChainView explorer={explorer}/>;

const VOTE_OWN = '示意資料：假設每次答對的機率已知，而且只有兩種答案。真的模型不會告訴你這個機率，答案也可能超過兩種。';
function VoteView({ explorer }: { explorer: VoteExplorer }) {
  const [p, setP] = useState(explorer.chance), [n, setN] = useState(explorer.count), [alike, setAlike] = useState(explorer.alike);
  const right = majority(p, n, alike), gain = right - p, half = Math.floor(n / 2) + 1, cost = (k: number) => (k * explorer.tokens).toLocaleString('en-US');
  return <LoadingGate><div className={base.example} data-agent-explorer="vote">
    <h3>{explorer.title}</h3>
    <p className={base.muted}><Rich text={explorer.description}/></p>
    <p className={styles.illustrative}>{VOTE_OWN}</p>
    <Choice name="每次答對的機率" all={explorer.chances.map(value => ({ value, label: percent(value) }))} value={p} set={setP}/>
    <Choice name="問幾次" all={explorer.counts.map(value => ({ value, label: `${value} 次` }))} value={n} set={setN}/>
    <Choice name="每次都犯同一個錯（或都對）的情形" all={explorer.alikes.map(value => ({ value, label: value ? percent(value) : '沒有' }))} value={alike} set={setAlike}/>
    <div className={base.vizControls}><button type="button" onClick={() => { setP(explorer.chance); setN(explorer.count); setAlike(explorer.alike); }}><RotateCcw size={14} aria-hidden/>恢復預設設定</button></div>
    <div className={styles.note} aria-live="polite">
      <p>問 {n} 次，取最多的答案：答對的機率是 {percent(right)}，用 {cost(n)} 個 token。</p>
      <p>{n === 1 ? '只問一次，就是原本的機率。' : `和只問一次比，${Math.abs(gain) < 0.0005 ? '幾乎一樣' : `${gain > 0 ? '多' : '少'} ${(Math.abs(gain) * 100).toFixed(1)} 個百分點`}，token 是 ${n} 倍。`}</p>
    </div>
    <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="問幾次的比較">
      <table className={styles.table}><caption>問幾次的比較（每次答對 {percent(p)}）</caption>
        <thead><tr><th scope="col">問幾次</th><th scope="col">多數答對</th><th scope="col">token</th></tr></thead>
        <tbody>{explorer.counts.map(k => <tr key={k} data-near={k === n || undefined}><th scope="row">{k}</th><td>{percent(majority(p, k, alike))}</td><td>{cost(k)}</td></tr>)}</tbody>
      </table>
    </div>
    <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="答對次數的機率">
      <table className={styles.table}><caption>問 {n} 次，答對幾次</caption>
        <thead><tr><th scope="col">答對</th><th scope="col">機率</th><th scope="col">多數的答案</th></tr></thead>
        <tbody>{countChances(p, n, alike).map((c, k) => <tr key={k}><th scope="row">{k} 次</th><td>{percent(c)}</td><td>{k >= half ? '對' : '錯'}</td></tr>)}</tbody>
      </table>
    </div>
  </div></LoadingGate>;
}

const CHAIN_OWN = '示意資料：每一段推理都由課程撰寫，不是任何模型的輸出。';
function ChainView({ explorer }: { explorer: ChainExplorer }) {
  const [id, setId] = useState(explorer.chain), [by, setBy] = useState<'model' | 'tool'>('model'), [open, setOpen] = useState(false);
  const chain = explorer.chains.find(c => c.id === id)!, checked = chainOf(explorer, id, by === 'tool');
  return <LoadingGate><div className={base.example} data-agent-explorer="chain">
    <h3>{explorer.title}</h3>
    <p className={base.muted}><Rich text={explorer.description}/></p>
    <p className={styles.illustrative}>{CHAIN_OWN}</p>
    <p className={styles.plain}>{explorer.question}</p>
    <Choice name="看哪一份回答" all={explorer.chains.map(c => ({ value: c.id, label: c.label }))} value={id} set={v => { setId(v); setOpen(false); }}/>
    <Choice name="誰做計算" all={[{ value: 'model', label: '模型自己算' }, { value: 'tool', label: '交給計算工具' }]} value={by} set={setBy}/>
    <div className={base.vizControls}>
      <button type="button" aria-pressed={open} onClick={() => setOpen(!open)}><SearchCheck size={14} aria-hidden/>{open ? '隱藏檢查結果' : '檢查每一步'}</button>
      <button type="button" onClick={() => { setId(explorer.chain); setBy('model'); setOpen(false); }}><RotateCcw size={14} aria-hidden/>恢復預設設定</button>
    </div>
    <div className={styles.note} aria-live="polite">
      <p>{chain.label}的答案：{checked.answer}。它說：「{chain.sure}」</p>
      <p>{!open ? '先自己找找看哪裡不對，再按「檢查每一步」。' : checked.right ? '每一步都對，題目給的數字也都用到了。'
        : [checked.first && `第 ${checked.first} 步有錯：${VERDICT_WORDS[checked.steps[checked.first - 1].verdict]}。`, checked.unused.length > 0 && `沒有用到：${checked.unused.map(f => f.label).join('、')}。`].filter(Boolean).join('')}</p>
    </div>
    <ol className={styles.ranking}>{checked.steps.map((s, i) => <li key={i}>{s.step.text}：{s.sum ? <code>{s.sum} = {s.value}</code> : <code>{s.value}</code>}{open && <> <strong>{VERDICT_WORDS[s.verdict]}</strong></>}</li>)}</ol>
  </div></LoadingGate>;
}
