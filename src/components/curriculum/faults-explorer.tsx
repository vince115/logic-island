'use client';

import { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { END_WORDS, faultsCrowd, faultsFields, faultsRun, faultsText, faultsWith, secondsOf, statusWord, STOP_WORDS, type FaultCall, type FaultsExplorer, type FaultsSettings, type FaultsSwitch } from '@/lib/agent/faults';
import { LoadingGate } from './hydration-gate';
import { Choice } from './llm-choice';
import { Rich } from './rich';
import base from './curriculum.module.css';
import styles from './llm-explorer.module.css';

/*
 * AE1 `faults` (docs/curriculum/AG0_AGENT_CAPABILITY.md §5; AG22): one job that calls a tool for several items, and what a failed call, a retry, a key, a spare, a
 * breaker and a plain answer come to. The engine is src/lib/agent/faults.ts. The tools and the faults are the course's own, nothing is sent anywhere, and no model is called.
 */
const OWN = '示意資料：工具、故障發生在第幾次呼叫、花的時間和 token 都是課程寫的，沒有真的呼叫任何服務，頁面也沒有呼叫模型。結果是這一頁當場算的；抖動用固定的種子，所以每次都一樣。';
const n = (v: number) => v.toLocaleString('en-US');
/** What the world did in a call, in words. */
const effectOf = (c: FaultCall, has: boolean) => !has ? '只是讀取，外面沒有任何改變' : c.replay ? '對方認得這把鍵，沒有再做一次' : c.effect ? '外面做了一次' : '外面沒有做';
export function FaultsExplorerView({ explorer }: { explorer: FaultsExplorer }) {
  const [settings, setSettings] = useState<FaultsSettings>(explorer.settings), [chosen, setChosen] = useState(explorer.case);
  const run = faultsRun(explorer, chosen, settings), crowd = faultsCrowd(explorer, chosen, settings), c = explorer.cases.find(k => k.id === chosen)!, tool = (id: string) => explorer.tools.find(t => t.id === id)!;
  const fields = faultsFields(explorer).filter(f => explorer.switches.includes(f.id)), items = c.items.length;
  return <LoadingGate><div className={base.example} data-agent-explorer="faults">
    <h3>{explorer.title}</h3>
    <p className={base.muted}><Rich text={explorer.description}/></p>
    <p className={styles.illustrative}>{OWN}</p>
    <Choice name="哪一種情況" all={explorer.cases.map(k => ({ value: k.id, label: k.label }))} value={chosen} set={setChosen}/>
    <p>{c.text}</p>
    {fields.map(f => <Choice<string> key={f.id} name={f.label} all={f.options} value={faultsText(settings, f.id as FaultsSwitch)} set={v => setSettings(old => ({ ...old, ...faultsWith(f.id as FaultsSwitch, v) }))}/>)}
    <div className={base.vizControls}><button type="button" onClick={() => { setSettings(explorer.settings); setChosen(explorer.case); }}><RotateCcw size={14} aria-hidden/>恢復預設設定</button></div>
    <div className={styles.note} aria-live="polite">
      <p>做完 {run.done} 件，共 {items} 件。{run.done === items ? '全部完成。' : `還有 ${items - run.done} 件沒做成。`}</p>
      <p>{tool(c.tool).effect === undefined ? `「${tool(c.tool).label}」只讀取，外面不會改變。` : `外面做了 ${run.world} 次「${tool(c.tool).effect}」，應該是 ${items} 次。${run.doubled ? `多做了 ${run.doubled} 次，是重複。` : '沒有重複。'}${run.lost ? `有 ${run.lost} 件外面其實做了，卻回報沒做成。` : ''}`}</p>
      <p>呼叫 {run.calls.length} 次，共 {secondsOf(run.ms)} 秒，{n(run.tokens)} 個 token。</p>
      <p>如果同時有 {explorer.crowd} 個一模一樣的呼叫者：打給「{tool(c.tool).label}」的呼叫共 {crowd.calls} 次，其中重試 {crowd.retries} 次，同一個 0.1 秒內最多 {crowd.peak} 次重試。</p>
    </div>
    <h4 className={styles.subhead}>每一次呼叫</h4>
    <ol className={styles.ranking} aria-label="每一次呼叫">
      {run.calls.map((k, i) => <li key={i}>第 {i + 1} 次呼叫：「{tool(k.tool).label}」，對象 {k.item}，這一件的第 {k.attempt} 次。第 {secondsOf(k.start)} 秒開始，花 {secondsOf(k.ms)} 秒：{statusWord(k.status)}。{effectOf(k, tool(k.tool).effect !== undefined)}。{k.wait ? `接著等 ${secondsOf(k.wait.ms)} 秒${k.wait.by === 'server' ? '（對方要求的）' : ''}。` : ''}</li>)}
    </ol>
    <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="每一件的結果">
      <table className={`${styles.table} ${styles.sentences}`}><caption>每一件的結果</caption>
        <thead><tr><th scope="col">對象</th><th scope="col">結果</th><th scope="col">停止的原因</th><th scope="col">外面做了幾次</th><th scope="col">呼叫幾次</th></tr></thead>
        <tbody>{run.items.map(i => <tr key={i.item}><th scope="row">{i.item}</th><td>{END_WORDS[i.end]}{i.end === 'degraded' ? `：${c.degraded}` : ''}</td><td>{STOP_WORDS[i.stop]}</td><td>{i.world}</td><td>{i.calls}</td></tr>)}</tbody>
      </table>
    </div>
    <details className={base.details}><summary>這一頁的工具</summary>
      <ul className={styles.ranking} aria-label="工具">{explorer.tools.map(t => <li key={t.id}><code>{t.id}</code> {t.label}：{t.effect === undefined ? '只讀取' : `會做「${t.effect}」${t.keyed ? '，認得冪等鍵' : '，不認得冪等鍵'}`}；正常要 {secondsOf(t.ms)} 秒，說「不行」要 {secondsOf(t.early)} 秒，一次呼叫 {t.tokens} 個 token。</li>)}</ul>
      <p className={base.muted}>等待時間照 <code>call.ts</code> 的算法：第一次等 {secondsOf(explorer.policy.base)} 秒，最長 {secondsOf(explorer.policy.cap)} 秒；對方要求的更久，就等對方要求的。錯誤算 {explorer.errorTokens} 個 token，指示和最後的回答共 {explorer.base + explorer.reply} 個。</p>
    </details>
  </div></LoadingGate>;
}
