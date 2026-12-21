'use client';

import { useState } from 'react';
import { ChevronLeft, ChevronRight, ListChecks, ListRestart, RotateCcw } from 'lucide-react';
import { approvalRun, ASK_WORDS, ASKS, DECISION_WORDS, END_WORDS, LEVEL_WORDS, OUTCOME_WORDS, riskOf, settingsOf, thing, UNDO_WORDS, type ApprovalExplorer, type ApprovalStart, type StepRun } from '@/lib/agent/approval';
import { LoadingGate } from './hydration-gate';
import { Choice } from './llm-choice';
import { Rich } from './rich';
import base from './curriculum.module.css';
import styles from './llm-explorer.module.css';

/*
 * AE2 `approval` (docs/curriculum/AG0_AGENT_CAPABILITY.md §5): which actions wait for a person, what the person says, and what happens while nobody
 * answers. The engine is src/lib/agent/approval.ts; what the person says, and when, is the lesson's. The words of a state are always text.
 */
const OWN = '示意資料：情境、金額、人回覆的內容和時間都是課程寫的，每次都一樣。真的人不會這麼整齊。頁面沒有呼叫任何模型，也沒有寄出任何東西。';
const n = (v: number) => v.toLocaleString('en-US');
export function ApprovalExplorerView({ explorer }: { explorer: ApprovalExplorer }) {
  const [id, setId] = useState(explorer.case), [picked, setPicked] = useState<ApprovalStart>(explorer.start), [at, setAt] = useState<number>();
  const c = explorer.cases.find(k => k.id === id)!, set = settingsOf(explorer, id, picked), run = approvalRun(explorer, id, set), { steps } = run;
  const shown = at ?? steps.length, whole = shown >= steps.length, now = steps[shown - 1];
  const change = (patch: Partial<ApprovalStart>) => { setPicked(old => ({ ...old, ...patch })); setAt(undefined); }, has = (s: ApprovalExplorer['switches'][number]) => explorer.switches.includes(s);
  const action = (a: string) => explorer.actions.find(k => k.id === a)!, name = (a: string) => `「${action(a).label}」`;
  const asking = (s: StepRun) => s.why === 'over' ? '不問：金額超過上限' : s.asked ? s.careful ? '問了，人有看' : '問了，人沒看就按核准' : action(s.action).allow.length ? '沒問' : '沒有關卡';
  const result = (s: StepRun) => `${OUTCOME_WORDS[s.outcome]}${s.why === 'late' ? '（等太久）' : s.why === 'over' ? '（超過金額上限）' : ''}${s.redone ? '；存檔恢復，草稿重做一次' : ''}${s.wrong ? '；而且是錯的' : ''}`;
  const outside = (s: StepRun) => s.done ? thing(action(s.action), s.done) : '沒有';
  const bad = [...run.harms.length ? [`做錯了：${run.harms.map(name).join('、')}`] : [], ...run.unreviewed.length ? [`做了就收不回、風險不小，卻沒有人真的看過：${run.unreviewed.map(name).join('、')}`] : []];
  return <LoadingGate><div className={base.example} data-agent-explorer="approval">
    <h3>{explorer.title}</h3>
    <p className={base.muted}><Rich text={explorer.description}/></p>
    <p className={styles.illustrative}>{OWN}</p>
    <p className={styles.plain}>{explorer.request}</p>
    {explorer.cases.length > 1 && <Choice name="狀況" all={explorer.cases.map(k => ({ value: k.id, label: k.label }))} value={id} set={v => { setId(v); setAt(undefined); }}/>}
    {has('ask') && <Choice name="先問人的動作" all={ASKS.map(v => ({ value: v, label: ASK_WORDS[v] }))} value={picked.ask} set={v => change({ ask: v })}/>}
    {has('save') && <Choice name="等人的時候" all={[{ value: 'yes', label: '把工作存下來' }, { value: 'no', label: '不存' }]} value={picked.save ? 'yes' : 'no'} set={v => change({ save: v === 'yes' })}/>}
    {has('timeout') && <Choice name="最多等多久" all={explorer.timeouts.map(v => ({ value: v, label: `${n(v)} 秒` }))} value={picked.timeout} set={v => change({ timeout: v })}/>}
    {has('timeout') && <Choice name="到了時間還沒有人回覆" all={[{ value: 'cancel', label: '取消這一步' }, { value: 'escalate', label: '交給人處理' }]} value={picked.onTimeout} set={v => change({ onTimeout: v })}/>}
    {has('over') && <Choice name="金額上限" all={[{ value: 0, label: '不設限制' }, ...explorer.overs.map(v => ({ value: v, label: `超過 NT$${n(v)} 交給人` }))]} value={picked.over} set={v => change({ over: v })}/>}
    <div className={base.vizControls}>
      <button type="button" onClick={() => setAt(1)}><ListRestart size={14} aria-hidden/>從頭看</button>
      <button type="button" disabled={shown <= 1} onClick={() => setAt(shown - 1)}><ChevronLeft size={14} aria-hidden/>上一步</button>
      <button type="button" disabled={whole} onClick={() => setAt(shown + 1 >= steps.length ? undefined : shown + 1)}><ChevronRight size={14} aria-hidden/>下一步</button>
      <button type="button" disabled={whole} onClick={() => setAt(undefined)}><ListChecks size={14} aria-hidden/>全部顯示</button>
      <button type="button" onClick={() => { setId(explorer.case); setPicked(explorer.start); setAt(undefined); }}><RotateCcw size={14} aria-hidden/>恢復預設設定</button>
    </div>
    <div className={styles.note} aria-live="polite">
      {!whole ? <p>第 {shown} 步，共 {steps.length} 步：{name(now.action)}，{asking(now)}，{result(now)}。</p> : <>
        <p>「{c.label}」：{END_WORDS[run.end]}{run.stoppedAt && `（${action(run.stoppedAt).label}）`}。</p>
        <p>人被問了 {run.questions} 次{run.blind > 0 && `，其中 ${run.blind} 次沒看就按核准`}，等了 {n(run.waited)} 秒。全部 {n(run.seconds)} 秒，{n(run.tokens)} 個 token。{run.redone.length > 0 && `存檔恢復後，重做了草稿：${run.redone.map(name).join('、')}。`}</p>
        <p>{run.did.length ? `在外面做了：${run.did.map(a => thing(action(a), steps.find(s => s.action === a)!.done!)).join('；')}。` : '在外面沒有做任何事。'}</p>
        <p>{bad.length ? `${bad.join('。')}。` : '沒有做錯的事，也沒有沒人看過的大事。'}</p>
      </>}
    </div>
    <h4 className={styles.subhead}>每件事的風險</h4>
    <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="每件事的風險">
      <table className={`${styles.table} ${styles.phrases}`}><caption>風險由三件事加起來：能不能收回、金額、影響幾個人。</caption>
        <thead><tr><th scope="col">動作</th><th scope="col">能不能收回</th><th scope="col">金額</th><th scope="col">影響</th><th scope="col">風險</th><th scope="col">先問人</th></tr></thead>
        <tbody>{c.steps.map(s => { const a = action(s.action), r = riskOf(a.undo, s); return <tr key={s.action}><th scope="row">{a.label}</th><td>{UNDO_WORDS[a.undo]}</td><td>{s.amount > 0 ? `NT$${n(s.amount)}` : '沒有'}</td><td>{s.people} 人</td><td>{LEVEL_WORDS[r.level]}（{r.points} 分）</td><td>{set.ask.includes(s.action) ? '先問人' : a.allow.length ? '不問' : '沒有關卡'}</td></tr>; })}</tbody>
      </table>
    </div>
    <h4 className={styles.subhead}>經過</h4>
    <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="經過">
      <table className={`${styles.table} ${styles.phrases}`}><caption>每一步有沒有問人、等了多久、結果，和在外面做了什麼。</caption>
        <thead><tr><th scope="col">步</th><th scope="col">動作</th><th scope="col">問人</th><th scope="col">等了</th><th scope="col">結果</th><th scope="col">在外面做了</th></tr></thead>
        <tbody>{steps.slice(0, shown).map((s, i) => <tr key={s.action}><th scope="row">{i + 1}</th><td>{action(s.action).label}</td><td>{asking(s)}</td><td>{s.asked ? `${n(s.waited)} 秒` : '沒有等'}</td><td>{result(s)}</td><td>{outside(s)}</td></tr>)}</tbody>
      </table>
    </div>
    <details className={base.details}><summary>這個流程的動作（{explorer.actions.length}）</summary>
      <ul className={styles.ranking}>{explorer.actions.map(a => <li key={a.id}>{a.label}：{UNDO_WORDS[a.undo]}。{a.allow.length ? `關卡可以：${a.allow.map(d => DECISION_WORDS[d]).join('、')}。` : '沒有關卡。'}草稿 {a.seconds} 秒，{n(a.tokens)} 個 token。</li>)}</ul>
    </details>
  </div></LoadingGate>;
}
