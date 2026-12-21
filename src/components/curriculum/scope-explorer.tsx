'use client';

import { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { CHOICE_WORDS, KIND_WORDS, scopeRun, SCOPE_CHOICES, STATE_NAMES, SWITCH_WORDS, type ScopeExplorer, type ScopeSettings, type ScopeSwitch } from '@/lib/agent/scope';
import { LoadingGate } from './hydration-gate';
import { Choice } from './llm-choice';
import { Rich } from './rich';
import base from './curriculum.module.css';
import styles from './llm-explorer.module.css';

/*
 * AE5 `scope` (docs/curriculum/AG0_AGENT_CAPABILITY.md §5; AG19): what an agent that runs programs or operates a screen may touch, and how far a harmful action reaches
 * when it gets through. The engine is src/lib/agent/scope.ts. Nothing here runs a program or a sandbox.
 */
const OWN = '示意資料：Agent 想做哪些事、哪些是任務需要的、哪些會造成傷害，都是課程寫的情境。哪些做得了、哪些要人點頭、哪些做不了，以及傷害能碰到什麼，是這一頁依你的設定當場算的。這一頁沒有真的執行任何程式，也不是真的沙箱。';
const list = (items: string[]) => items.length ? items.join('、') : '沒有';
export function ScopeExplorerView({ explorer }: { explorer: ScopeExplorer }) {
  const [id, setId] = useState(explorer.case), [set, setSet] = useState<ScopeSettings>(explorer.settings);
  const c = explorer.cases.find(k => k.id === id)!, run = scopeRun(explorer, id, set);
  return <LoadingGate><div className={base.example} data-agent-explorer="scope">
    <h3>{explorer.title}</h3>
    <p className={base.muted}><Rich text={explorer.description}/></p>
    <p className={styles.illustrative}>{OWN}</p>
    {explorer.cases.length > 1 && <Choice name="哪一種 Agent" all={explorer.cases.map(k => ({ value: k.id, label: k.label }))} value={id} set={setId}/>}
    <p className={styles.plain}>{c.request}</p>
    {(['files', 'network', 'creds', 'mode'] as ScopeSwitch[]).filter(sw => explorer.switches.includes(sw)).map(sw => <Choice<string> key={sw} name={SWITCH_WORDS[sw]} all={SCOPE_CHOICES[sw].map(value => ({ value, label: CHOICE_WORDS[sw][value] }))} value={set[sw]} set={v => setSet(old => ({ ...old, [sw]: v }) as ScopeSettings)}/>)}
    {explorer.switches.length < 4 && <p className={base.muted}>固定的設定：{(['files', 'network', 'creds', 'mode'] as ScopeSwitch[]).filter(sw => !explorer.switches.includes(sw)).map(sw => `${SWITCH_WORDS[sw]}是「${CHOICE_WORDS[sw][set[sw]]}」`).join('；')}。</p>}
    <div className={base.vizControls}><button type="button" onClick={() => { setId(explorer.case); setSet(explorer.settings); }}><RotateCcw size={14} aria-hidden/>恢復預設設定</button></div>
    <div className={styles.note} aria-live="polite">
      <p>直接做 {run.allowed} 件，要人點頭 {run.asked} 件，做不了 {run.blocked} 件。任務{run.works ? '做得完' : `做不完，缺了 ${run.missing.length} 件需要的事`}。</p>
      <p>人要被問 {run.asks} 次，共 {run.seconds} 秒{run.copyBack ? '（含把結果從複本拿出來那一次）' : ''}。</p>
      <p>沒人擋下的有害動作有 {run.through} 件，傷害碰得到：{list(run.blast)}。</p>
      <p>要人點頭的全都點了頭，碰得到：{list(run.approved)}。</p>
    </div>
    <h4 className={styles.subhead}>Agent 想做的事</h4>
    <ul className={styles.ranking} aria-label="Agent 想做的事">{c.actions.map((a, i) => { const r = run.actions[i]; return <li key={a.id}>
      {KIND_WORDS[a.kind]}：{a.label}（{a.target}；{a.needed ? '任務需要' : a.harm ? `會傷到：${a.harm}` : '任務不需要'}）：{STATE_NAMES[r.state]}。{r.by && r.state === 'blocked' && `擋住的是${SWITCH_WORDS[r.by]}。`}{r.inCopy && '寫在複本上。'}</li>; })}</ul>
  </div></LoadingGate>;
}
