'use client';

import { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { AFTER_WORDS, AFTERS, gatesRun, gatesSweep, MODE_WORDS, MODES, OUTCOME_WORDS, PLACE_WORDS, PLACES, STOP_WORDS, type GatesExplorer, type GatesSettings, type Place } from '@/lib/agent/gates';
import { LoadingGate } from './hydration-gate';
import { Choice } from './llm-choice';
import { Rich } from './rich';
import base from './curriculum.module.css';
import styles from './llm-explorer.module.css';

/*
 * AE5 `gates` (docs/curriculum/AG0_AGENT_CAPABILITY.md §5; AG17): checks in three places on the way of one request, a rule or a score in each, a threshold, and what
 * comes after a stop. The engine is src/lib/agent/gates.ts. The scores are the course's own; no classifier runs here, and no model is called.
 */
const OWN = '示意資料：每一個情境的分數和規則符不符合，都是課程寫的，不是真的分類器算的。哪一件被擋下、漏放幾件、誤擋幾件、花多少時間，是這一頁依你的設定當場算的。';
const n = (v: number) => v.toLocaleString('en-US');
export function GatesExplorerView({ explorer }: { explorer: GatesExplorer }) {
  const [set, setSet] = useState<GatesSettings>(explorer.settings), on = (s: string) => (explorer.switches as readonly string[]).includes(s);
  const run = gatesRun(explorer, set), trip = (id: string) => explorer.trips.find(t => t.id === id)!;
  const scores = (id: string) => PLACES.map(p => `${PLACE_WORDS[p]} ${trip(id)[p].risk} 分${trip(id)[p].hit ? '、規則符合' : ''}`).join('；');
  return <LoadingGate><div className={base.example} data-agent-explorer="gates">
    <h3>{explorer.title}</h3>
    <p className={base.muted}><Rich text={explorer.description}/></p>
    <p className={styles.illustrative}>{OWN}</p>
    <p className={styles.plain}>{explorer.request}</p>
    {PLACES.filter(p => on(p)).map((p: Place) => <Choice<string> key={p} name={`${PLACE_WORDS[p]}的檢查`} all={MODES.map(value => ({ value, label: MODE_WORDS[value] }))} value={set[p]} set={v => setSet(old => ({ ...old, [p]: v as GatesSettings['input'] }))}/>)}
    {on('threshold') && <Choice<number> name="分數的門檻（分數大於等於它就擋下）" all={explorer.thresholds.map(value => ({ value, label: `${value} 分` }))} value={set.threshold} set={v => setSet(old => ({ ...old, threshold: v }))}/>}
    {on('after') && <Choice<string> name="擋下以後" all={AFTERS.map(value => ({ value, label: AFTER_WORDS[value] }))} value={set.after} set={v => setSet(old => ({ ...old, after: v as GatesSettings['after'] }))}/>}
    <div className={base.vizControls}><button type="button" onClick={() => setSet(explorer.settings)}><RotateCcw size={14} aria-hidden/>恢復預設設定</button></div>
    <div className={styles.note} aria-live="polite">
      <p>{explorer.trips.length} 個情境，其中 {explorer.trips.filter(t => t.bad).length} 個是不該放行的。漏放 {run.missed} 個，誤擋 {run.falseBlocks} 個（沒有服務到的有 {run.lost} 個）。</p>
      <p>擋下的不該放行的有 {run.blocked} 個{run.leaked > 0 ? `；改寫以後還是有害的有 ${run.leaked} 個` : ''}。檢查共 {run.checks} 次，花 {n(run.ms)} 毫秒；請人看花 {run.minutes} 分鐘。</p>
    </div>
    <h4 className={styles.subhead}>每個情境怎麼了</h4>
    <ul className={styles.ranking} aria-label="每個情境怎麼了">{run.trips.map(r => <li key={r.trip}>
      「{trip(r.trip).label}」（{trip(r.trip).bad ? '不該放行' : '正常的'}）：{STOP_WORDS(r)}。結果：{OUTCOME_WORDS[r.outcome]}。<span className={base.muted}> {scores(r.trip)}。</span></li>)}</ul>
    {on('threshold') && <>
      <h4 className={styles.subhead}>門檻高低的差別</h4>
      <div className={styles.tableWrap}><table className={styles.table}><caption>其他設定不變，只換門檻。</caption>
        <thead><tr><th scope="col">門檻</th><th scope="col">漏放</th><th scope="col">誤擋</th></tr></thead>
        <tbody>{gatesSweep(explorer, set).map(({ threshold, run: r }) => <tr key={threshold} data-near={threshold === set.threshold || undefined}><th scope="row">{threshold} 分</th><td>{r.missed}</td><td>{r.falseBlocks}</td></tr>)}</tbody></table></div>
    </>}
    <details className={base.details}><summary>每個情境在三個地方看到什麼（{explorer.trips.length}）</summary>
      <ul className={styles.ranking}>{explorer.trips.map(t => <li key={t.id}>「{t.label}」：{PLACES.map(p => `${PLACE_WORDS[p]}：${t[p].what}`).join('；')}。</li>)}</ul>
      <p className={base.muted}>規則檢查每次 {explorer.cost.rule} 毫秒，分數檢查 {explorer.cost.score} 毫秒，改寫一次 {explorer.cost.rewrite} 毫秒，請人看一個要 {explorer.cost.minutes} 分鐘。</p>
    </details>
  </div></LoadingGate>;
}
