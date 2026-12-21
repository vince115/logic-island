'use client';

import { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { flips, judgeCount, LIMIT, scoresRun, verdict, type GradeExplorer, type JudgeExplorer, type JudgeOrder, type ScoresExplorer, type ScoreSet } from '@/lib/llm/scores';
import { LoadingGate } from './hydration-gate';
import { Choice } from './llm-choice';
import { Rich } from './rich';
import base from './curriculum.module.css';
import styles from './llm-explorer.module.css';

/*
 * ENG-LLM-D (docs/curriculum/LLM10_APPLICATION_ENGINES.md §5 D): two models on the same questions, and a model as the judge. The engine is
 * src/lib/llm/scores.ts. Answers and choices are the course's own, so the page teaches how to read a score and says nothing about any real model.
 */
const percent = (p: number) => `${(p * 100).toFixed(1)}%`, NAMES = ['甲', '乙'] as const;
type Wanted = 'all' | 'wrong' | 'split';

function ScoresView({ explorer }: { explorer: ScoresExplorer }) {
  const [set, setSet] = useState<ScoreSet>('all'), [wanted, setWanted] = useState<Wanted>('all'), run = scoresRun(explorer, set), [a, b] = explorer.models;
  const show = { all: run.rows, wrong: run.rows.filter(r => !r.right[0] || !r.right[1]), split: run.rows.filter(r => r.right[0] !== r.right[1]) }, rows = show[wanted], unseen = explorer.cases.filter(c => !c.seen).length, kinds = explorer.kinds ?? { seen: '公開題', unseen: '新題' };
  return <div className={base.example} data-llm-explorer="scores">
    <h3>{explorer.title}</h3>
    <p className={base.muted}><Rich text={explorer.description}/></p>
    <p className={styles.illustrative}>示意資料：題目和兩個模型的回答都由課程撰寫，不是任何模型的輸出。對錯、範圍與比較由頁面算出。</p>
    <Choice name="算哪些題目" all={[{ value: 'all', label: `全部（${explorer.cases.length}）` }, { value: 'unseen', label: `只算${kinds.unseen}（${unseen}）` }]} value={set} set={setSet}/>
    <Choice name="列出哪些題目" all={[{ value: 'all', label: `全部（${show.all.length}）` }, { value: 'wrong', label: `有模型答錯（${show.wrong.length}）` }, { value: 'split', label: `只有一個答對（${show.split.length}）` }]} value={wanted} set={setWanted}/>
    <div className={base.vizControls}><button type="button" onClick={() => { setSet('all'); setWanted('all'); }}><RotateCcw size={14} aria-hidden/>恢復預設設定</button></div>
    <div className={styles.note} aria-live="polite">
      <p>{run.rows.length} 題裡，{explorer.models.map((m, i) => `${m.label}答對 ${run.scores[i].right} 題`).join('，')}。</p>
      <p>只有{a.label}答對的有 {run.only[0]} 題，只有{b.label}答對的有 {run.only[1]} 題。如果兩個模型一樣好，光靠運氣就分得這麼不平均的機會是 {percent(run.chance)}，{run.chance < LIMIT ? '很難只用運氣解釋。' : '所以不能說誰比較好。'}</p>
    </div>
    <p className={styles.field}>通過率（直線）和 95% 範圍（色塊）</p>
    <ul className={`${styles.bars} ${styles.aligned}`} aria-label="通過率和 95% 範圍">{explorer.models.map((m, i) => { const { right, of, range: [low, high] } = run.scores[i]; return <li key={m.id}>
      <span>{m.label}</span>
      <span className={styles.barTrack} aria-hidden><span className={styles.barRange} style={{ left: `${low * 100}%`, width: `${(high - low) * 100}%` }}/><span className={styles.barBase} style={{ left: `${right / of * 100}%` }}/></span>
      <span className={styles.barText}>{percent(right / of)}<small>範圍 {percent(low)} 到 {percent(high)}</small></span>
    </li>; })}</ul>
    {rows.length ? <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="每一題的回答">
      <table className={`${styles.table} ${styles.sentences}`}><caption>每一題的回答</caption>
        <thead><tr><th scope="col">題目</th>{explorer.models.map(m => <th key={m.id} scope="col">{m.label}</th>)}</tr></thead>
        <tbody>{rows.map(r => <tr key={r.case.id}><th scope="row">{r.case.input}<br/><span className={base.muted}>{r.case.seen ? kinds.seen : kinds.unseen}，答案 {r.case.expected}</span></th>{r.answers.map((t, i) => <td key={i}>{t}<br/>{r.right[i] ? '答對' : <strong>答錯</strong>}</td>)}</tr>)}</tbody>
      </table>
    </div> : <p className={base.muted}>沒有這樣的題目。</p>}
  </div>;
}

type Kind = 'all' | 'flips' | 'differs';
const ORDERS: { value: JudgeOrder; label: string }[] = [{ value: 'first', label: '甲先放' }, { value: 'swapped', label: '乙先放' }, { value: 'both', label: '兩次一樣才算' }];
function JudgeView({ explorer }: { explorer: JudgeExplorer }) {
  const [order, setOrder] = useState<JudgeOrder>('first'), [kind, setKind] = useState<Kind>('all'), c = judgeCount(explorer, order);
  const differs = (p: JudgeExplorer['pairs'][number]) => { const v = verdict(p, order); return v !== undefined && v !== p.human; };
  const show = { all: explorer.pairs, flips: explorer.pairs.filter(flips), differs: explorer.pairs.filter(differs) }, pairs = show[kind];
  return <div className={base.example} data-llm-explorer="judge">
    <h3>{explorer.title}</h3>
    <p className={base.muted}><Rich text={explorer.description}/></p>
    <p className={styles.illustrative}>示意資料：問題、回答、人工的選擇和評審的選擇都由課程撰寫，沒有呼叫任何模型。</p>
    <p className={styles.field}>給評審的提示</p>
    <p className={styles.plain}>{explorer.prompt}</p>
    <Choice name="用哪一次的結果" all={ORDERS} value={order} set={setOrder}/>
    <Choice name="列出哪些" all={[{ value: 'all', label: `全部（${show.all.length}）` }, { value: 'flips', label: `換順序就改選（${show.flips.length}）` }, { value: 'differs', label: `和人工不同（${show.differs.length}）` }]} value={kind} set={setKind}/>
    <div className={base.vizControls}><button type="button" onClick={() => { setOrder('first'); setKind('all'); }}><RotateCcw size={14} aria-hidden/>恢復預設設定</button></div>
    <div className={styles.note} aria-live="polite">
      <p>{c.pairs} 組裡有 {c.decided} 組有結論，其中 {c.agree} 組和人工一樣，一致率 {percent(c.agree / c.decided)}。</p>
      <p>兩種順序各評一次：{c.flips} 組換了順序就改選，翻轉率 {percent(c.flips / c.pairs)}。{c.pairs * 2} 次裡有 {c.first} 次選了先放的回答。</p>
    </div>
    {pairs.length ? pairs.map(p => { const v = verdict(p, order); return <section key={p.id} aria-label={`第 ${p.id} 組`}>
      <h4 className={styles.subhead}>第 {p.id} 組：{p.question}</h4>
      <div className={styles.pair}>{p.answers.map((t, i) => <div key={i}><p className={styles.field}>回答{NAMES[i]}</p><p className={styles.plain}>{t}</p></div>)}</div>
      <p>甲先放時，評審選{NAMES[p.judge[0]]}；乙先放時，選{NAMES[p.judge[1]]}。人工選{NAMES[p.human]}。{v === undefined ? '兩次不同，沒有結論。' : v === p.human ? '和人工一樣。' : <strong>和人工不同。</strong>}{p.note}</p>
    </section>; }) : <p className={base.muted}>沒有這樣的組。</p>}
  </div>;
}

export function GradeExplorerView({ explorer }: { explorer: GradeExplorer }) {
  return <LoadingGate>{explorer.view === 'scores' ? <ScoresView explorer={explorer}/> : <JudgeView explorer={explorer}/>}</LoadingGate>;
}
