'use client';

import { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { ALL, BENCH_WORDS, benchRun, SCORING_WORDS, SCORINGS, wayOf, type BenchExplorer, type BenchSettings, type Scoring } from '@/lib/agent/benchmark';
import { LoadingGate } from './hydration-gate';
import { Choice } from './llm-choice';
import { percent } from './llm-words';
import { Rich } from './rich';
import base from './curriculum.module.css';
import styles from './llm-explorer.module.css';

/*
 * AE6 `benchmark` (docs/curriculum/AG0_AGENT_CAPABILITY.md §5): the same two systems on one list of tasks, and how their scores move when the tasks that may
 * have been seen are left out, when the grading changes, or when only one group is looked at. The engine is src/lib/agent/benchmark.ts.
 */
const OWN = '示意資料：題目、兩個系統的結果都是課程寫好的，不是任何真實系統的成績，也沒有呼叫任何模型。';
const chance = (p: number) => p < 0.001 ? '小於 0.1%' : percent(p);
export function BenchmarkExplorerView({ explorer }: { explorer: BenchExplorer }) {
  const [set, setSet] = useState<BenchSettings>(explorer.settings), has = (s: keyof BenchSettings) => explorer.switches.includes(s);
  const run = benchRun(explorer, set), [a, b] = explorer.systems, label = (id: string) => explorer.groups.find(g => g.id === id)?.label ?? '全部';
  const gap = run.gap === 0 ? '兩邊的分數一樣' : `${run.gap > 0 ? a.label : b.label}多 ${Math.abs(run.gap)} 題（${(Math.abs(run.gap) / run.n * 100).toFixed(1)} 個百分點）`;
  return <LoadingGate><div className={base.example} data-agent-explorer="benchmark">
    <h3>{explorer.title}</h3>
    <p className={base.muted}><Rich text={explorer.description}/></p>
    <p className={styles.illustrative}>{OWN}</p>
    <p className={styles.plain}>{explorer.request}</p>
    {has('unseen') && <Choice name="可能被看過的題目" all={[{ value: 'keep', label: '留著' }, { value: 'drop', label: '拿掉' }]} value={set.unseen ? 'drop' : 'keep'} set={v => setSet(old => ({ ...old, unseen: v === 'drop' }))}/>}
    {has('scoring') && <Choice name="評分方式" all={SCORINGS.map(value => ({ value, label: SCORING_WORDS[value] }))} value={set.scoring} set={(v: Scoring) => setSet(old => ({ ...old, scoring: v }))}/>}
    {has('group') && <Choice name="只看哪一組" all={[{ value: ALL, label: '全部' }, ...explorer.groups.map(g => ({ value: g.id, label: g.label }))]} value={set.group} set={v => setSet(old => ({ ...old, group: v }))}/>}
    <div className={base.vizControls}><button type="button" onClick={() => setSet(explorer.settings)}><RotateCcw size={14} aria-hidden/>恢復預設設定</button></div>
    <div className={styles.note} aria-live="polite">
      <p>{set.unseen ? '拿掉可能被看過的題目' : '全部的題目都算'}，{SCORING_WORDS[set.scoring]}，範圍：{label(set.group)}。共 {run.n} 題，其中 {run.seen} 題可能被看過。</p>
      {run.scores.map((s, i) => <p key={i}>{explorer.systems[i].label}：過 {s.right}／{s.of} 題，{percent(s.right / s.of)}，95% 範圍 {percent(s.range[0])} 到 {percent(s.range[1])}。</p>)}
      <p>差距：{gap}。只有{a.label}過的有 {run.only[0]} 題，只有{b.label}過的有 {run.only[1]} 題；光靠運氣就這麼不平均的機會是 {chance(run.chance)}。結論：{BENCH_WORDS[run.verdict]}。</p>
    </div>
    <h4 className={styles.subhead}>同一組，四種算法</h4>
    <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="四種算法">
      <table className={styles.table}><caption>範圍：{label(set.group)}。同樣的兩個系統，只換題目和評分方式。</caption>
        <thead><tr><th scope="col">題目</th><th scope="col">評分</th><th scope="col">題數</th><th scope="col">{a.label}</th><th scope="col">{b.label}</th><th scope="col">結論</th></tr></thead>
        <tbody>{wayOf(explorer, set.group).map(w => <tr key={`${w.unseen}${w.scoring}`} data-near={w.unseen === set.unseen && w.scoring === set.scoring || undefined}><th scope="row">{w.unseen ? '拿掉看過的' : '全部'}</th><td>{w.scoring === 'strict' ? '嚴格' : '寬鬆'}</td><td>{w.run.n}</td><td className={styles.num}>{percent(w.run.scores[0].right / w.run.n)}</td><td className={styles.num}>{percent(w.run.scores[1].right / w.run.n)}</td><td>{BENCH_WORDS[w.run.verdict]}</td></tr>)}</tbody>
      </table>
    </div>
    <h4 className={styles.subhead}>每一組</h4>
    <ul className={styles.ranking}>{explorer.groups.map(g => { const r = benchRun(explorer, { ...set, group: g.id }); return <li key={g.id}><strong>{g.label}</strong>：{r.n} 題，{a.label} {percent(r.scores[0].right / r.n)}，{b.label} {percent(r.scores[1].right / r.n)}。{BENCH_WORDS[r.verdict]}。</li>; })}</ul>
  </div></LoadingGate>;
}
