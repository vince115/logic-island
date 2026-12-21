'use client';

import { useState } from 'react';
import { ChevronLeft, ChevronRight, ListRestart, RotateCcw, SkipForward } from 'lucide-react';
import { SHOWS, TRIM_END_WORDS, trimRun, WHERE_WORDS, type Piece, type TrimExplorer, type TrimRequest, type TrimSettings } from '@/lib/agent/trim';
import { LoadingGate } from './hydration-gate';
import { Choice } from './llm-choice';
import { Rich } from './rich';
import base from './curriculum.module.css';
import styles from './llm-explorer.module.css';

/*
 * AE4 `trim` (docs/curriculum/AG0_AGENT_CAPABILITY.md §5): each request of a long task, what is in it, and which facts are still there. The engine is
 * src/lib/agent/trim.ts. The page shows what is there, never how well a model would answer: no 示意資料 can say that.
 */
const OWN = '示意資料：token 數是課程寫的，「哪些事會寫進摘要」也是。這裡只顯示重點還在不在，不代表模型一定會用對。';
const FIXED: Readonly<Record<string, string>> = { base: '指示、工具定義與使用者的要求', summary: '前面步驟的摘要', notes: '筆記檔的內容' }, STATES: Readonly<Record<Piece['state'], string>> = { kept: '', full: '完整', cleared: '結果已裁掉，只剩請求與一句說明' };
const n = (v: number) => v.toLocaleString('en-US'), did = (r: TrimRequest) => r.kind === 'summary' ? '先把前面整理成摘要' : r.kind === 'answer' ? '寫出答案' : r.label;
export function TrimExplorerView({ explorer }: { explorer: TrimExplorer }) {
  const [settings, setSettings] = useState(explorer.settings), [at, setAt] = useState<number>(), run = trimRun(explorer, settings), { requests } = run, shown = at ?? requests.length, r = requests[shown - 1], whole = at === undefined || at >= requests.length;
  const set = (patch: Partial<TrimSettings>) => { setSettings(old => ({ ...old, ...patch })); setAt(undefined); }, has = (s: keyof TrimSettings) => explorer.switches.includes(s), yes = [{ value: 'no', label: '不要' }, { value: 'yes', label: '要' }], most = Math.max(...requests.flatMap(q => q.pieces.map(p => p.tokens)));
  return <LoadingGate><div className={base.example} data-agent-explorer="trim">
    <h3>{explorer.title}</h3>
    <p className={base.muted}><Rich text={explorer.description}/></p>
    <p className={styles.illustrative}>{OWN}</p>
    {has('show') && <Choice name="工具結果完整送幾次" all={SHOWS.map(value => ({ value, label: value === 'all' ? '每一次都送' : `${value} 次` }))} value={settings.show} set={show => set({ show })}/>}
    {has('compact') && <Choice name={`超過 ${n(explorer.limit)} 個 token 時，先整理成摘要`} all={yes} value={settings.compact ? 'yes' : 'no'} set={v => set({ compact: v === 'yes' })}/>}
    {has('notes') && <Choice name="把重點寫進筆記檔" all={yes} value={settings.notes ? 'yes' : 'no'} set={v => set({ notes: v === 'yes' })}/>}
    {has('load') && <Choice name="讀資料的方式" all={[{ value: 'whole', label: '一次讀整份' }, { value: 'part', label: '先搜尋，再讀需要的部分' }]} value={settings.load} set={load => set({ load: load as TrimSettings['load'] })}/>}
    <p className={styles.plain}>{explorer.request}</p>
    <div className={base.vizControls}>
      <button type="button" onClick={() => setAt(1)}><ListRestart size={14} aria-hidden/>看第一次請求</button>
      <button type="button" disabled={shown <= 1} onClick={() => setAt(shown - 1)}><ChevronLeft size={14} aria-hidden/>上一次</button>
      <button type="button" disabled={whole} onClick={() => setAt(shown + 1 >= requests.length ? undefined : shown + 1)}><ChevronRight size={14} aria-hidden/>下一次</button>
      <button type="button" disabled={whole} onClick={() => setAt(undefined)}><SkipForward size={14} aria-hidden/>看最後一次</button>
      <button type="button" onClick={() => { setSettings(explorer.settings); setAt(undefined); }}><RotateCcw size={14} aria-hidden/>恢復預設設定</button>
    </div>
    <div className={styles.note} aria-live="polite">
      <p>第 {shown} 次請求，共 {requests.length} 次：{did(r)}。{r.over ? `要讀 ${n(r.input)} 個 token，模型一次最多讀 ${n(explorer.window)} 個，放不下。` : `讀 ${n(r.input)} 個 token，寫 ${n(r.output)} 個。`}</p>
      {whole && <p>{TRIM_END_WORDS[run.end]}。{run.end === 'done' ? '整件事' : '停下來之前'}共用 {n(run.tokens)} 個 token，最長的一次請求有 {n(run.peak)} 個。</p>}
    </div>
    <h4 className={styles.subhead}>這次請求送了什麼</h4>
    <ul className={`${styles.bars} ${styles.aligned}`} aria-label="這次請求送了什麼">
      {r.pieces.map(p => <li key={p.id}><span>{FIXED[p.id] ?? p.label}{STATES[p.state] && <span className={base.muted}>（{STATES[p.state]}）</span>}</span>
        <span className={styles.barTrack} aria-hidden><span className={styles.barFill} style={{ width: `${p.tokens / most * 100}%` }}/></span><span>{n(p.tokens)} 個 token</span></li>)}
    </ul>
    <h4 className={styles.subhead}>答案需要的事，現在在哪裡</h4>
    <ul className={styles.ranking}>{explorer.facts.map(f => <li key={f.id}>{f.label}：<strong>{WHERE_WORDS[r.facts[f.id]]}</strong></li>)}</ul>
    <details className={base.details}><summary>每一次請求的 token</summary>
      <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="每一次請求的 token">
        <table className={styles.table}><thead><tr><th scope="col">次</th><th scope="col">模型決定做什麼</th><th scope="col">讀</th><th scope="col">寫</th></tr></thead>
          <tbody>{requests.map((q, i) => <tr key={i}><th scope="row">{i + 1}</th><td>{did(q)}</td><td>{n(q.input)}{q.over && '（放不下）'}</td><td>{n(q.output)}</td></tr>)}</tbody></table>
      </div>
    </details>
  </div></LoadingGate>;
}
