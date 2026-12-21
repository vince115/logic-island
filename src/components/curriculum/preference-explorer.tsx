'use client';

import { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { agreed, labelCount, longerOf, push, type LabelExplorer, type PreferenceExplorer, type PushExplorer } from '@/lib/llm/preference';
import { LoadingGate } from './hydration-gate';
import { Choice } from './llm-choice';
import { Rich } from './rich';
import base from './curriculum.module.css';
import styles from './llm-explorer.module.css';

/*
 * ENG-LLM-J (docs/curriculum/LLM10_APPLICATION_ENGINES.md §5 J): a reward that pushes, and two people who choose. The engine is
 * src/lib/llm/preference.ts: the probabilities are worked out by the formula, nothing is trained.
 */
const percent = (p: number) => `${(p * 100).toFixed(1)}%`;

function PushView({ explorer }: { explorer: PushExplorer }) {
  const [beta, setBeta] = useState(explorer.beta), r = push(explorer, beta), old = explorer.answers.map(a => a.prior), first = explorer.betas[0], last = explorer.betas[explorer.betas.length - 1];
  const all = explorer.betas.map(b => ({ b, r: push(explorer, b) })), top = r.probabilities.indexOf(Math.max(...r.probabilities));
  const change = (i: number) => { const d = r.probabilities[i] - old[i]; return Math.abs(d) < 0.0005 ? '沒有改變' : d > 0 ? '變高' : '變低'; };
  return <div className={base.example} data-llm-explorer="push">
    <h3>{explorer.title}</h3>
    <p className={base.muted}><Rich text={explorer.description}/></p>
    <p className={styles.illustrative}>示意資料：回答、原本的機率、獎勵與真正的品質都由課程指定。這裡用公式算出最後的機率，沒有訓練任何模型。</p>
    <p>提示：「{explorer.prompt}」</p>
    <Choice name="β（離原本的模型多遠）" all={explorer.betas.map(b => ({ value: b, label: b === first ? `${b}（最近）` : b === last ? `${b}（最遠）` : `${b}` }))} value={beta} set={setBeta}/>
    <div className={base.vizControls}><button type="button" onClick={() => setBeta(explorer.beta)}><RotateCcw size={14} aria-hidden/>恢復預設設定</button></div>
    <div className={styles.note} aria-live="polite">
      <p>β ＝ {beta}：平均獎勵 {r.reward.toFixed(3)}，真正的平均品質 {r.quality.toFixed(3)}。</p>
      <p>最常出現的是「{explorer.answers[top].label}」，機率 {percent(r.probabilities[top])}。</p>
    </div>
    <p className={styles.field}>每一個回答的機率（直線是原本的機率）</p>
    <ul className={`${styles.bars} ${styles.aligned}`} aria-label="每一個回答的機率">{explorer.answers.map((a, i) => <li key={a.id}>
      <span>{a.label}</span>
      <span className={styles.barTrack} aria-hidden><span className={styles.barFill} style={{ width: `${r.probabilities[i] * 100}%` }}/><span className={styles.barBase} style={{ left: `${a.prior * 100}%` }}/></span>
      <span className={styles.barText}>{percent(r.probabilities[i])}<small>原本 {percent(a.prior)}，{change(i)}</small></span>
    </li>)}</ul>
    <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="回答、獎勵與品質">
      <table className={`${styles.table} ${styles.sentences}`}><caption>回答、獎勵與真正的品質</caption>
        <thead><tr><th scope="col">回答</th><th scope="col">獎勵</th><th scope="col">真正的品質</th></tr></thead>
        <tbody>{explorer.answers.map(a => <tr key={a.id}><th scope="row">{a.label}<br/><span className={base.muted}>{a.text}</span></th><td>{a.reward}</td><td>{a.quality}</td></tr>)}</tbody>
      </table>
    </div>
    <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="每一個 β 的平均">
      <table className={styles.table}><caption>每一個 β 的平均</caption>
        <thead><tr><th scope="col">β</th><th scope="col">平均獎勵</th><th scope="col">真正的平均品質</th></tr></thead>
        <tbody>{all.map(({ b, r }) => <tr key={b} data-near={b === beta || undefined}><th scope="row">{b}{b === beta && '（目前）'}</th><td>{r.reward.toFixed(3)}</td><td>{r.quality.toFixed(3)}</td></tr>)}</tbody>
      </table>
    </div>
  </div>;
}

type Shown = 'all' | 'agreed' | 'split';
function LabelView({ explorer }: { explorer: LabelExplorer }) {
  const [shown, setShown] = useState<Shown>('all'), c = labelCount(explorer.pairs), pairs = explorer.pairs.filter(p => shown === 'all' || agreed(p) === (shown === 'agreed'));
  return <div className={base.example} data-llm-explorer="labels">
    <h3>{explorer.title}</h3>
    <p className={base.muted}><Rich text={explorer.description}/></p>
    <p className={styles.illustrative}>示意資料：問題、回答和兩位標註者的選擇都由課程撰寫。</p>
    <Choice name="只看哪些" all={[{ value: 'all', label: `全部（${c.pairs}）` }, { value: 'agreed', label: `選的一樣（${c.agreed}）` }, { value: 'split', label: `選的不一樣（${c.pairs - c.agreed}）` }]} value={shown} set={setShown}/>
    <div className={base.vizControls}><button type="button" onClick={() => setShown('all')}><RotateCcw size={14} aria-hidden/>恢復預設設定</button></div>
    <div className={styles.note} aria-live="polite">
      <p>現在列出 {pairs.length} 組。{c.pairs} 組裡，兩個人選的一樣的有 {c.agreed} 組（{percent(c.agreed / c.pairs)}）。</p>
      <p>這 {c.agreed} 組裡，選中比較長的回答的有 {c.longer} 組（{percent(c.longer / c.agreed)}）。</p>
    </div>
    {pairs.map(p => <section key={p.id} aria-label={`第 ${p.id} 組`}>
      <h4 className={styles.subhead}>第 {p.id} 組：{p.question}</h4>
      <div className={styles.pair}>{p.answers.map((a, i) => <div key={i}><p className={styles.field}>回答 {'甲乙'[i]}（{[...a].length} 字{longerOf(p) === i && '，比較長'}）</p><p className={styles.plain}>{a}</p></div>)}</div>
      <p>第一位選{'甲乙'[p.picks[0]]}，第二位選{'甲乙'[p.picks[1]]}：{agreed(p) ? '一樣' : '不一樣'}。{p.note}</p>
    </section>)}
  </div>;
}

export function PreferenceExplorerView({ explorer }: { explorer: PreferenceExplorer }) {
  return <LoadingGate>{explorer.view === 'push' ? <PushView explorer={explorer}/> : <LabelView explorer={explorer}/>}</LoadingGate>;
}
