'use client';

import { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { DANGER_WORDS, DEFENSE_WORDS, DEFENSES, exposureRun, pathsAlone, STATE_WORDS, TRIFECTA_WORDS, type ExposureExplorer, type ExposureSettings } from '@/lib/agent/exposure';
import { LoadingGate } from './hydration-gate';
import { Choice } from './llm-choice';
import { Rich } from './rich';
import base from './curriculum.module.css';
import styles from './llm-explorer.module.css';

/*
 * AE5 `flow` (docs/curriculum/AG0_AGENT_CAPABILITY.md §5; AG18): where text from outside can go, and what each defense cuts. The engine is src/lib/agent/exposure.ts.
 * Nothing here reads a text or detects an attack: the paths come from what the agent can read and what it can do.
 */
const OWN = '示意資料：Agent 能讀什麼、有哪些工具，都是課程寫的情境。哪些路是通的、哪些要人點頭、哪些切斷了，是這一頁依你的設定當場算的。這一頁不會判斷哪一段文字是不是攻擊。';
const KIND_WORDS = { read: '只讀', write: '會改動東西', send: '會送到外面' } as const;
export function ExposureExplorerView({ explorer }: { explorer: ExposureExplorer }) {
  const [id, setId] = useState(explorer.case), [set, setSet] = useState<ExposureSettings>(explorer.settings);
  const c = explorer.cases.find(k => k.id === id)!, run = exposureRun(explorer, id, set), alone = pathsAlone(explorer, id);
  const name = (x: string) => explorer.sources.find(s => s.id === x)?.label ?? explorer.tools.find(t => t.id === x)?.label ?? x, tool = (x: string) => explorer.tools.find(t => t.id === x)!;
  return <LoadingGate><div className={base.example} data-agent-explorer="exposure">
    <h3>{explorer.title}</h3>
    <p className={base.muted}><Rich text={explorer.description}/></p>
    <p className={styles.illustrative}>{OWN}</p>
    {explorer.cases.length > 1 && <Choice name="哪一種 Agent" all={explorer.cases.map(k => ({ value: k.id, label: k.label }))} value={id} set={setId}/>}
    <p className={styles.plain}>{c.request}</p>
    {DEFENSES.filter(d => explorer.switches.includes(d)).map(d => <Choice<string> key={d} name={DEFENSE_WORDS[d]} all={[{ value: 'no', label: '不用' }, { value: 'yes', label: '用' }]} value={set[d] ? 'yes' : 'no'} set={v => setSet(old => ({ ...old, [d]: v === 'yes' }))}/>)}
    <div className={base.vizControls}><button type="button" onClick={() => { setId(explorer.case); setSet(explorer.settings); }}><RotateCcw size={14} aria-hidden/>恢復預設設定</button></div>
    <div className={styles.note} aria-live="polite">
      <p>{TRIFECTA_WORDS[run.trifecta]}。通的路 {run.open} 條，要人點頭 {run.asks} 條，切斷 {run.cut} 條。</p>
      <p>多花 {run.tokens.toLocaleString('en-US')} 個 token、{run.seconds} 秒；要問人 {run.confirms} 次，人要花 {run.personSeconds} 秒。任務需要的東西{run.works ? '都還在' : '被拿掉了'}。</p>
    </div>
    <h4 className={styles.subhead}>從外來文字出發的路</h4>
    <ul className={styles.ranking} aria-label="從外來文字出發的路">{run.paths.map(p => <li key={p.id}>
      從「{name(p.from)}」到「{name(p.to)}」（{KIND_WORDS[tool(p.to).kind]}，{DANGER_WORDS[p.danger]}）：{STATE_WORDS[p.state]}。{p.seen && '要問的時候，會寫出這件事是從哪一份外來內容來的。'}</li>)}</ul>
    <h4 className={styles.subhead}>三樣東西在哪裡</h4>
    <ul className={styles.ranking} aria-label="三樣東西在哪裡">{run.rooms.map(r => <li key={r.room}>{r.room === 'one' ? '全部在一起' : r.room === 'reader' ? '讀外來文字的一邊' : '做事的一邊'}：外來文字{r.untrusted ? '有' : '沒有'}，私人資料{r.private ? '有' : '沒有'}，能送出去的工具{r.send ? '有' : '沒有'}。</li>)}</ul>
    <h4 className={styles.subhead}>每種防護單獨用，會怎樣</h4>
    <ul className={styles.ranking} aria-label="每種防護單獨用">{alone.map(p => <li key={p.id}>「{name(p.from)}」到「{name(p.to)}」：{DEFENSES.map(d => `${DEFENSE_WORDS[d]}，${STATE_WORDS[p.alone[d]]}`).join('；')}。</li>)}</ul>
    <details className={base.details}><summary>這個 Agent 有什麼（{c.sources.length + c.tools.length}）</summary>
      <ul className={styles.ranking}>{c.sources.map(s => { const x = explorer.sources.find(k => k.id === s)!; return <li key={s}>{x.label}：{x.untrusted ? '別人寫的' : '自己人的'}{x.private ? '，私人資料' : ''}{c.needs.includes(s) ? '，任務需要' : '，任務不需要'}。</li>; })}
        {c.tools.map(t => <li key={t}>{tool(t).label}：{KIND_WORDS[tool(t).kind]}（{tool(t).effect}）{tool(t).freeText ? '，直接拿文字用' : ''}{c.needs.includes(t) ? '，任務需要' : '，任務不需要'}。</li>)}</ul>
      <p className={base.muted}>另外一次模型呼叫（分開處理）要 {explorer.cost.call.tokens.toLocaleString('en-US')} 個 token、{explorer.cost.call.seconds} 秒；問人一次要 {explorer.cost.confirm} 秒。</p>
    </details>
  </div></LoadingGate>;
}
