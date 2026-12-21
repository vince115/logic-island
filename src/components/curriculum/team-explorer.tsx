'use client';

import { useState } from 'react';
import { ChevronLeft, ChevronRight, ListChecks, ListRestart, RotateCcw } from 'lucide-react';
import { ARCH_WORDS, ARCHS, BRIEF_WORDS, CHECKED_WORDS, FATE_WORDS, FORMAT_WORDS, teamRun, WHO_WORDS, type Arch, type TeamEvent, type TeamExplorer, type TeamSettings } from '@/lib/agent/team';
import { LoadingGate } from './hydration-gate';
import { Choice } from './llm-choice';
import { Rich } from './rich';
import base from './curriculum.module.css';
import styles from './llm-explorer.module.css';

/*
 * AE2 `team` (docs/curriculum/AG0_AGENT_CAPABILITY.md §5): one piece of research by one agent, a lead with helpers, a hand-over or a group. The engine is
 * src/lib/agent/team.ts: tokens, seconds and what reaches the report follow from what each call is given; the jobs and the numbers are the lesson's.
 */
const OWN = '示意資料：要讀的頁面、每件工作的秒數和 token 都是課程寫的，每個 Agent 做什麼由固定的規則算出來，沒有呼叫任何模型。這裡的上下文上限比真正的模型小很多，才看得出放不下的樣子。';
const n = (v: number) => v.toLocaleString('en-US');
export function TeamExplorerView({ explorer }: { explorer: TeamExplorer }) {
  const [id, setId] = useState(explorer.case), [set, setSet] = useState<TeamSettings>(explorer.settings), [at, setAt] = useState<number>();
  const c = explorer.cases.find(k => k.id === id)!, run = teamRun(explorer, id, set), shown = at ?? run.events.length, whole = shown >= run.events.length, has = (k: keyof TeamSettings) => explorer.switches.includes(k);
  const task = (t: string) => explorer.tasks.find(k => k.id === t)!, name = (t: string) => `「${task(t).label}」`, change = (patch: Partial<TeamSettings>) => { setSet(old => ({ ...old, ...patch })); setAt(undefined); };
  const writer = set.arch === 'team' ? -1 : run.events.map(e => e.who).lastIndexOf('agent');
  const does = (e: TeamEvent, i: number) => e.who === 'lead' ? `分給 ${e.tasks.length} 件工作，每件寫${BRIEF_WORDS[set.brief]}的說明` : e.who === 'pick' ? '選下一位發言' : e.who === 'merge' ? '把結果合成報告' : e.who === 'check' ? '查核報告和筆記' : e.who === 'redo' ? `重做${name(e.tasks[0])}` : `${name(e.tasks[0])}${i === writer ? '，並寫出報告' : ''}`;
  const all = ARCHS.map(arch => ({ arch, run: teamRun(explorer, id, { ...set, arch }) })), wrong = run.fates.filter(f => f.fate !== 'right' && f.fate !== 'fixed');
  const first = { id: explorer.case, set: explorer.settings };
  return <LoadingGate><div className={base.example} data-agent-explorer="team">
    <h3>{explorer.title}</h3>
    <p className={base.muted}><Rich text={explorer.description}/></p>
    <p className={styles.illustrative}>{OWN}</p>
    <p className={styles.plain}>要做的事：{explorer.request}</p>
    {explorer.cases.length > 1 && <Choice name="研究的範圍" all={explorer.cases.map(k => ({ value: k.id, label: k.label }))} value={id} set={v => { setId(v); setAt(undefined); }}/>}
    {has('arch') && <Choice name="架構" all={ARCHS.map(value => ({ value, label: ARCH_WORDS[value] }))} value={set.arch} set={(v: Arch) => change({ arch: v })}/>}
    {has('brief') && <Choice name="任務說明" all={(['full', 'one'] as const).map(value => ({ value, label: BRIEF_WORDS[value] }))} value={set.brief} set={v => change({ brief: v })}/>}
    {has('format') && <Choice name="結果格式" all={(['fixed', 'free'] as const).map(value => ({ value, label: FORMAT_WORDS[value] }))} value={set.format} set={v => change({ format: v })}/>}
    {has('check') && <Choice name="查核步驟" all={[{ value: 'no', label: '沒有' }, { value: 'yes', label: '有' }]} value={set.check ? 'yes' : 'no'} set={v => change({ check: v === 'yes' })}/>}
    <div className={base.vizControls}>
      <button type="button" onClick={() => setAt(1)}><ListRestart size={14} aria-hidden/>從頭看</button>
      <button type="button" disabled={shown <= 1} onClick={() => setAt(shown - 1)}><ChevronLeft size={14} aria-hidden/>上一步</button>
      <button type="button" disabled={whole} onClick={() => setAt(shown + 1 >= run.events.length ? undefined : shown + 1)}><ChevronRight size={14} aria-hidden/>下一步</button>
      <button type="button" disabled={whole} onClick={() => setAt(undefined)}><ListChecks size={14} aria-hidden/>全部顯示</button>
      <button type="button" onClick={() => { setId(first.id); setSet(first.set); setAt(undefined); }}><RotateCcw size={14} aria-hidden/>恢復預設設定</button>
    </div>
    <div className={styles.note} aria-live="polite">
      {!whole ? <p>第 {shown} 次呼叫，共 {run.events.length} 次：{WHO_WORDS[run.events[shown - 1].who]}。</p> : <>
        <p>{ARCH_WORDS[set.arch]}，「{c.label}」：{run.fates.length} 件事裡，{run.done ? '全部都正確地寫進報告。' : `有 ${run.fates.length - run.reported} 件沒有正確地寫進報告。`}</p>
        <p>呼叫 {run.calls} 次，共 {n(run.tokens)} 個 token，{run.seconds} 秒。最長的一次上下文有 {n(run.peak)} 個 token（上限 {n(explorer.model.window)}）。</p>
        <p>重複讀了 {run.repeated} 份相同的頁面。{CHECKED_WORDS[run.checked]}。</p>
      </>}
    </div>
    <h4 className={styles.subhead}>呼叫的經過</h4>
    <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="呼叫的經過">
      <table className={`${styles.table} ${styles.phrases}`}><caption>每一次呼叫從第幾秒到第幾秒，讀進多少 token，寫出多少。開始時間相同的同時進行。</caption>
        <thead><tr><th scope="col">次</th><th scope="col">時間（秒）</th><th scope="col">誰</th><th scope="col">做了什麼</th><th scope="col">讀進</th><th scope="col">寫出</th></tr></thead>
        <tbody>{run.events.slice(0, shown).map((e, i) => <tr key={i}><th scope="row">{i + 1}</th><td>{e.at}–{e.to}</td><td>{WHO_WORDS[e.who]}</td><td>{does(e, i)}</td><td>{n(e.input)}</td><td>{n(e.output)}</td></tr>)}</tbody>
      </table>
    </div>
    <h4 className={styles.subhead}>哪些事實傳到最後的報告</h4>
    {whole ? <ul className={styles.ranking} data-team-facts>{run.fates.map(f => <li key={f.task}><strong>{name(f.task)}</strong>：{FATE_WORDS[f.fate]}{f.from && `（用了${name(f.from)}的結果）`}</li>)}</ul> : <p className={base.muted}>看完所有的呼叫，才知道哪些事實傳到報告。</p>}
    {whole && wrong.length > 0 && <p className={base.muted}>有問題的事實：{wrong.map(f => name(f.task)).join('、')}。</p>}
    <h4 className={styles.subhead}>四種架構的比較</h4>
    <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="四種架構的比較">
      <table className={`${styles.table} ${styles.phrases}`}><caption>同一個研究範圍、同樣的任務說明、結果格式與查核設定，換四種架構。</caption>
        <thead><tr><th scope="col">架構</th><th scope="col">正確的事實</th><th scope="col">token</th><th scope="col">秒</th><th scope="col">最長的上下文</th></tr></thead>
        <tbody>{all.map(a => <tr key={a.arch}><th scope="row">{ARCH_WORDS[a.arch]}{a.arch === set.arch && '（現在這個）'}</th><td>{a.run.reported}／{a.run.fates.length}</td><td>{n(a.run.tokens)}</td><td>{a.run.seconds}</td><td>{n(a.run.peak)}</td></tr>)}</tbody>
      </table>
    </div>
    <details className={base.details}><summary>這一次研究的工作（{c.tasks.length}）</summary>
      <ul className={styles.ranking}>{c.tasks.map(t => <li key={t}>{name(t)}：要讀約 {n(Math.ceil(task(t).reads * (c.size ?? 100) / 100))} 個 token 的頁面，寫出 {task(t).writes} 個 token 的筆記。{task(t).needs && `要先知道${name(task(t).needs!)}的結果。`}{c.stale === t && '它的來源是舊資料。'}</li>)}</ul>
    </details>
  </div></LoadingGate>;
}
