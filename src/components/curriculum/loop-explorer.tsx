'use client';

import { useState } from 'react';
import { ChevronLeft, ChevronRight, ListChecks, ListRestart, RotateCcw } from 'lucide-react';
import { CHECK_WORDS } from '@/lib/agent/lesson';
import { LOOP_END_WORDS, loopRun, messagesOf, SAME_WORDS, SAMES, truthOf, type LoopExplorer, type LoopRound, type LoopSettings, type Message } from '@/lib/agent/loop';
import { changedRows, DONE_WORDS, type Cell, type Row } from '@/lib/agent/run';
import { LoadingGate } from './hydration-gate';
import { Choice } from './llm-choice';
import { Rich } from './rich';
import base from './curriculum.module.css';
import styles from './llm-explorer.module.css';

/*
 * AE1 `loop` (docs/curriculum/AG0_AGENT_CAPABILITY.md §5): thinking, acting and looking in turns, and when the program stops it. The engine is
 * src/lib/agent/loop.ts. Its model is a table of rules written by the course, wrong steps included, and the page says so.
 */
const OWN = '示意資料：這裡的「模型」是課程寫好的規則，不是真的模型，走錯的步驟也是故意安排的；token 和秒數也是示意。工具查到什麼、為什麼停下來、有沒有做到，都是當場算出來的。';
const ROLE: Readonly<Record<Message['role'], string>> = { user: '使用者', model: '模型', tool: '工具', program: '你的程式' };
const said = (v: Cell) => typeof v === 'boolean' ? v ? '是' : '否' : String(v);
const fields = (row: Row) => Object.entries(row).map(([k, v]) => `${k}：${said(v)}`).join('，');
function RoundText({ round }: { round: LoopRound }) {
  const { call, seen } = round;
  return <><strong>思考</strong>：{round.thought} <span className={base.muted}>（讀 {round.input.toLocaleString('en-US')} 個 token，寫 {round.output} 個）</span><br/>
    {call ? <><strong>行動</strong>：<code>{`${call.tool}(${Object.entries(call.args).map(([k, v]) => `${k}=${said(v)}`).join(', ')})`}</code><br/><strong>觀察</strong>：{!seen!.ok ? `拒絕：${seen!.error}` : seen!.rows.length ? seen!.rows.map(fields).join('；') : '什麼都沒找到'}</>
      : <><strong>回答</strong>：「{round.say}」</>}
    {round.note !== undefined && <><br/><strong>你的程式</strong>：{round.note}</>}</>;
}

export function LoopExplorerView({ explorer }: { explorer: LoopExplorer }) {
  const [id, setId] = useState(explorer.case), [settings, setSettings] = useState(explorer.settings), [at, setAt] = useState<number>();
  const c = explorer.cases.find(k => k.id === id)!, run = loopRun(explorer, id, settings), { rounds } = run, shown = at ?? rounds.length, whole = shown >= rounds.length, loop = settings.way === 'loop';
  const changed = changedRows(explorer.world, run.world), right = c.truth === undefined ? undefined : truthOf(explorer.world, c.truth), put = settings.fix ? rounds[settings.fix - 1] : undefined;
  // Another question or setting is another run: it is shown whole again, with nothing put right.
  const set = (patch: Partial<LoopSettings>) => { setSettings(old => ({ ...old, fix: 0, ...patch })); setAt(undefined); }, has = (s: keyof LoopSettings) => explorer.switches.includes(s) && (loop || s === 'way');
  return <LoadingGate><div className={base.example} data-agent-explorer="loop">
    <h3>{explorer.title}</h3>
    <p className={base.muted}><Rich text={explorer.description}/></p>
    <p className={styles.illustrative}>{OWN}</p>
    <Choice name="問題" all={explorer.cases.map(k => ({ value: k.id, label: k.label }))} value={id} set={v => { setId(v); set({}); }}/>
    {has('way') && <Choice name="怎麼問" all={[{ value: 'loop', label: '思考、行動、觀察' }, { value: 'once', label: '只問一次，不給工具' }] as const} value={settings.way} set={way => set({ way })}/>}
    {has('most') && <Choice name="最多問模型幾次" all={explorer.limits.map(value => ({ value, label: `${value} 次` }))} value={settings.most} set={most => set({ most })}/>}
    {has('same') && <Choice name="重複偵測" all={SAMES.map(value => ({ value, label: SAME_WORDS[value] }))} value={settings.same} set={same => set({ same })}/>}
    {has('check') && <Choice name="說做完的時候" all={[{ value: 'no', label: CHECK_WORDS.no }, { value: 'yes', label: CHECK_WORDS.yes }]} value={settings.check ? 'yes' : 'no'} set={v => set({ check: v === 'yes' })}/>}
    {has('fix') && <Choice name="改正哪一輪" all={[{ value: 0, label: '不改' }, ...loopRun(explorer, id, { ...settings, fix: 0 }).rounds.map((_, i) => ({ value: i + 1, label: `第 ${i + 1} 輪` }))]} value={settings.fix} set={fix => set({ fix })}/>}
    <p className={styles.plain}>{c.text}</p>
    <p className={base.muted}>要做到：{c.wants}</p>
    <div className={base.vizControls}>
      <button type="button" onClick={() => setAt(1)}><ListRestart size={14} aria-hidden/>從第一輪看</button>
      <button type="button" disabled={shown <= 1} onClick={() => setAt(shown - 1)}><ChevronLeft size={14} aria-hidden/>上一輪</button>
      <button type="button" disabled={whole} onClick={() => setAt(shown + 1 >= rounds.length ? undefined : shown + 1)}><ChevronRight size={14} aria-hidden/>下一輪</button>
      <button type="button" disabled={whole} onClick={() => setAt(undefined)}><ListChecks size={14} aria-hidden/>全部顯示</button>
      <button type="button" onClick={() => { setId(explorer.case); setSettings(explorer.settings); setAt(undefined); }}><RotateCcw size={14} aria-hidden/>恢復預設設定</button>
    </div>
    <div className={styles.note} aria-live="polite">
      {!whole ? <p>第 {shown} 輪，共 {rounds.length} 輪。</p> : <>
        <p>「{c.label}」：{DONE_WORDS[run.done ? 1 : 0]}。結束的原因：{LOOP_END_WORDS[run.end]}。</p>
        {right !== undefined && <p>模型的答案：{run.answer === undefined ? '沒有' : said(run.answer)}。正確的答案：{said(right)}。</p>}
        <p>問模型 {run.models} 次，用工具 {run.tools} 次，共 {run.tokens.toLocaleString('en-US')} 個 token、{run.seconds} 秒。</p>
        {put && <p>{put.fixed ? `第 ${settings.fix} 輪原本想的是「${put.was}」，已經改正。` : `第 ${settings.fix} 輪本來就沒有走錯，改正它沒有作用。`}</p>}
      </>}
    </div>
    <h4 className={styles.subhead}>{loop ? '軌跡' : '回答'}</h4>
    <ol className={styles.ranking}>{rounds.slice(0, shown).map((r, i) => <li key={i}><RoundText round={r}/></li>)}</ol>
    {explorer.messages && <><h4 className={styles.subhead}>訊息歷史</h4>
      <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="訊息歷史">
        <table className={styles.table}><caption>程式留著的每一則訊息。下一輪會全部再讀一次。</caption>
          <thead><tr><th scope="col">順序</th><th scope="col">誰</th><th scope="col">編號</th><th scope="col">內容</th></tr></thead>
          <tbody>{messagesOf(explorer, id, settings).filter(m => m.round <= shown).map((m, i) => <tr key={i}><th scope="row">{i + 1}</th><td>{ROLE[m.role]}</td><td>{m.id && <code>{m.id}</code>}</td><td>{m.text}</td></tr>)}</tbody>
        </table>
      </div></>}
    {whole && c.goals && <><h4 className={styles.subhead}>資料表最後的改變</h4>
      {changed.length ? <ul className={styles.ranking}>{changed.map(r => <li key={`${r.table} ${r.id}`}>「{r.table}」{r.added ? '多了' : '改了'}一列（{r.id}）：{fields(r.row)}</li>)}</ul> : <p className={base.muted}>沒有任何改變。</p>}</>}
    {loop && <details className={base.details}><summary>模型可以用的工具（{explorer.tools.length}）</summary>
      <ul className={styles.ranking}>{explorer.tools.map(t => <li key={t.name}><code>{t.name}</code>：{t.does}<ul className={styles.ranking}>{Object.entries(t.params).map(([name, what]) => <li key={name}><code>{name}</code>：{what}</li>)}</ul></li>)}</ul>
    </details>}
  </div></LoadingGate>;
}
