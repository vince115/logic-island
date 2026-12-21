'use client';

import { useState } from 'react';
import { ChevronLeft, ChevronRight, ListChecks, ListRestart, RotateCcw } from 'lucide-react';
import { FAIL_WORDS, FAILS, PLAN_END_WORDS, planRun, TODO_WORDS, todoAt, WAY_WORDS, type PlanEvent, type PlanExplorer, type PlanSettings } from '@/lib/agent/plan';
import { LoadingGate } from './hydration-gate';
import { Choice } from './llm-choice';
import { Rich } from './rich';
import base from './curriculum.module.css';
import styles from './llm-explorer.module.css';

/*
 * AE2 `plan` (docs/curriculum/AG0_AGENT_CAPABILITY.md §5): a request of several jobs, planned at once or step by step, and what is done when one of
 * them fails. The engine is src/lib/agent/plan.ts: it works the plans out; the jobs, their times and their troubles are the lesson's.
 */
const OWN = '示意資料：工作、時間、token 和會出的狀況都是課程寫的。「模型」在這裡由程式代替：它用已經知道的事，找出總時間最短的計畫。真的模型不一定找得到最好的計畫，也可能漏掉步驟。';
const ASKED: Readonly<Record<Extract<PlanEvent, { kind: 'model' }>['what'], string>> = { plan: '寫出計畫', replan: '重新規劃', choose: '決定下一步', finish: '確認做完了' };
export function PlanExplorerView({ explorer }: { explorer: PlanExplorer }) {
  const [id, setId] = useState(explorer.case), [settings, setSettings] = useState(explorer.settings), [at, setAt] = useState<number>();
  const c = explorer.cases.find(k => k.id === id)!, run = planRun(explorer, id, settings), { events } = run, shown = at ?? events.length, whole = shown >= events.length, planned = settings.way === 'plan';
  const set = (patch: Partial<PlanSettings>) => { setSettings(old => ({ ...old, ...patch })); setAt(undefined); }, has = (s: keyof PlanSettings) => explorer.switches.includes(s) && (planned || s === 'way');
  const label = (job: string) => explorer.jobs.find(j => j.id === job)!.label, list = (jobs: readonly string[]) => jobs.map(j => `「${label(j)}」`).join('、'), todo = todoAt(run, shown), left = todo.filter(t => t.state !== 'dropped'), things = (all: readonly string[]) => all.join('、') || '沒有';
  return <LoadingGate><div className={base.example} data-agent-explorer="plan">
    <h3>{explorer.title}</h3>
    <p className={base.muted}><Rich text={explorer.description}/></p>
    <p className={styles.illustrative}>{OWN}</p>
    {explorer.cases.length > 1 && <Choice name="狀況" all={explorer.cases.map(k => ({ value: k.id, label: k.label }))} value={id} set={v => { setId(v); setAt(undefined); }}/>}
    {has('way') && <Choice name="怎麼決定下一步" all={(['plan', 'steps'] as const).map(value => ({ value, label: WAY_WORDS[value] }))} value={settings.way} set={way => set({ way })}/>}
    {has('fail') && <Choice name="有一步失敗時" all={FAILS.map(value => ({ value, label: FAIL_WORDS[value] }))} value={settings.fail} set={fail => set({ fail })}/>}
    {has('together') && <Choice name="互不相關的步驟" all={[{ value: 'yes', label: '同時做' }, { value: 'no', label: '一件一件做' }]} value={settings.together ? 'yes' : 'no'} set={v => set({ together: v === 'yes' })}/>}
    <p className={styles.plain}>{explorer.request}</p>
    <div className={base.vizControls}>
      <button type="button" onClick={() => setAt(1)}><ListRestart size={14} aria-hidden/>從頭看</button>
      <button type="button" disabled={shown <= 1} onClick={() => setAt(shown - 1)}><ChevronLeft size={14} aria-hidden/>上一步</button>
      <button type="button" disabled={whole} onClick={() => setAt(shown + 1 >= events.length ? undefined : shown + 1)}><ChevronRight size={14} aria-hidden/>下一步</button>
      <button type="button" disabled={whole} onClick={() => setAt(undefined)}><ListChecks size={14} aria-hidden/>全部顯示</button>
      <button type="button" onClick={() => { setId(explorer.case); setSettings(explorer.settings); setAt(undefined); }}><RotateCcw size={14} aria-hidden/>恢復預設設定</button>
    </div>
    <div className={styles.note} aria-live="polite">
      {!whole ? <p>第 {shown} 步，共 {events.length} 步。完成 {left.filter(t => t.state === 'done').length} 件{planned && `，清單上共 ${left.length} 件`}。</p> : <>
        <p>「{c.label}」：{PLAN_END_WORDS[run.end]}。</p>
        <p>問模型 {run.models} 次，動手 {run.tries} 次，共 {run.tokens.toLocaleString('en-US')} 個 token、{run.seconds} 秒。</p>
        {run.wasted.length > 0 && <p>做了卻沒有用到：{list(run.wasted)}。</p>}
      </>}
    </div>
    <h4 className={styles.subhead}>{planned ? '待辦清單' : '做過的事'}</h4>
    {todo.length ? <ul className={styles.ranking}>{(planned ? todo : todo.filter(t => t.state !== 'todo')).map(t => <li key={t.id}><strong>{TODO_WORDS[t.state]}</strong>：{label(t.id)}</li>)}</ul> : <p className={base.muted}>還沒有計畫。</p>}
    <h4 className={styles.subhead}>經過</h4>
    <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="經過">
      <table className={styles.table}><caption>每一步從第幾秒到第幾秒，發生了什麼事。</caption>
        <thead><tr><th scope="col">步</th><th scope="col">時間（秒）</th><th scope="col">誰</th><th scope="col">做了什麼</th></tr></thead>
        <tbody>{events.slice(0, shown).map((e, i) => <tr key={i}><th scope="row">{i + 1}</th><td>{e.at}–{e.to}</td><td>{e.kind === 'model' ? '模型' : '工具'}</td>
          <td>{e.kind === 'model' ? <>{ASKED[e.what]}{!e.plan ? '：沒有別的辦法了' : e.what === 'choose' ? `：${label(e.plan[0])}` : e.what === 'finish' ? '' : `：${e.plan.map(label).join(' → ')}`}。 <span className={base.muted}>（讀 {e.input.toLocaleString('en-US')} 個 token，寫 {e.output} 個）</span></>
            : <ul className={styles.ranking}>{e.jobs.map(g => <li key={g.id}>{label(g.id)}：{g.got === 'done' ? '完成' : `失敗。「${g.error}」`}</li>)}</ul>}</td></tr>)}</tbody>
      </table>
    </div>
    <details className={base.details}><summary>可以做的工作（{explorer.jobs.length}）</summary>
      <ul className={styles.ranking}>{explorer.jobs.map(j => <li key={j.id}>{j.label}（{j.seconds} 秒）。需要：{things(j.needs)}；得到：{j.gives}</li>)}</ul>
    </details>
  </div></LoadingGate>;
}
