'use client';

import { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { criticalOf, diffOf, earliestWrong, FAIL_WORDS, FATE_WORDS, FILTER_WORDS, FILTERS, KIND_WORDS, KINDS, regressionRun, rowsOf, SCOPE_WORDS, SCOPES, shownOf, SHOW_WORDS, SHOWS, showsError, SIDE_WORDS, SIDES, slowestOf, STATUS_WORDS, totalsOf, VERDICT_WORDS, WHERE_WORDS, type Row, type Span, type TraceExplorer, type TraceSettings } from '@/lib/agent/trace';
import { LoadingGate } from './hydration-gate';
import { Choice } from './llm-choice';
import { Rich } from './rich';
import base from './curriculum.module.css';
import styles from './llm-explorer.module.css';

/*
 * AE1 `trace` (docs/curriculum/AG0_AGENT_CAPABILITY.md §5; AG24): the spans of one run of an agent, in time order, with the time on a bar and the same in words; what is
 * wrong first, a failed run against the run after the fix, and the old cases run again after a fix. The engine is src/lib/agent/trace.ts. Every span is the lesson's own and
 * no model is called. Nothing is said by colour alone: a span says in words whether it shows an error and whether it did what it should.
 */
const OWN = '示意資料：每一個 span 的時間、token、輸入和輸出都是課程寫的，沒有呼叫任何模型或工具，也沒有真的圖書館或修理店。結果是這一頁當場算的。';
const sec = (ms: number) => (ms / 1000).toFixed(1);
const n = (v: number) => v.toLocaleString('en-US');
/** What marking a span comes to. */
function markWord(spans: readonly Span[], rows: readonly Row[], id: string, cause: string): string {
  const r = rows.find(k => k.span.id === id); if (!r) return '還沒有標記。在下面的清單裡，點一個 span 的「標記為根因」。';
  const first = earliestWrong(spans)!, at = rows.findIndex(k => k.span.id === id) + 1, firstAt = rows.findIndex(k => k.span.id === first.id) + 1;
  if (r.span.id === first.id) return `你標記的是第 ${at} 個「${r.span.name}」：對，它是最早做錯的一步，失敗的類型是${cause}。`;
  if (r.span.fine) return `你標記的是第 ${at} 個「${r.span.name}」：這一步照收到的做了，沒有做錯${r.span.status === 'error' ? '。它顯示出錯，是因為前面送來的東西就不對' : ''}。要往前找，最早做錯的是第 ${firstAt} 個「${first.name}」。`;
  return `你標記的是第 ${at} 個「${r.span.name}」：它也不對，可是前面第 ${firstAt} 個「${first.name}」已經先錯了，它是後面的結果。`;
}
export function TraceExplorerView({ explorer }: { explorer: TraceExplorer }) {
  const [set, setSet] = useState<TraceSettings>(explorer.settings), has = (s: keyof TraceSettings) => explorer.switches.includes(s), put = (more: Partial<TraceSettings>) => setSet(old => ({ ...old, ...more }));
  const c = explorer.cases.find(k => k.id === set.case)!, side = has('side') ? set.side : 'failed', spans = side === 'failed' ? c.failed : c.fixed, rows = rowsOf(spans), t = totalsOf(spans);
  const parts = explorer.parts, tree = parts.some(p => p !== 'regression'), show = has('show') ? set.show : 'full', cause = earliestWrong(spans), err = showsError(spans), slow = slowestOf(rows), crit = criticalOf(rows, t.ms), diff = diffOf(c);
  const keep = (r: Row) => set.filter === 'all' || (set.filter === 'model' ? r.span.kind === 'model' : set.filter === 'tool' ? r.span.kind === 'tool' : set.filter === 'error' ? r.span.status === 'error' : !r.span.fine);
  const shown = rows.filter(keep), reg = regressionRun(explorer, parts.includes('regression') ? set.fix : explorer.fixes[0]?.id ?? '', set.scope), fix = explorer.fixes.find(f => f.id === set.fix);
  const at = (id: string) => rows.findIndex(r => r.span.id === id) + 1, markable = parts.includes('cause') && has('mark') && side === 'failed';
  return <LoadingGate><div className={base.example} data-agent-explorer="trace">
    <h3>{explorer.title}</h3>
    <p className={base.muted}><Rich text={explorer.description}/></p>
    <p className={styles.illustrative}>{OWN}</p>
    <p className={styles.plain}>要追蹤的 Agent：{explorer.request}</p>
    {tree && has('case') && <Choice name="哪一種情況" all={explorer.cases.map(k => ({ value: k.id, label: k.label }))} value={set.case} set={v => put({ case: v, mark: '' })}/>}
    {tree && has('side') && <Choice name="看哪一次" all={SIDES.map(value => ({ value, label: SIDE_WORDS[value] }))} value={set.side} set={v => put({ side: v, mark: '' })}/>}
    {tree && has('filter') && <Choice name="顯示哪些 span" all={FILTERS.map(value => ({ value, label: FILTER_WORDS[value] }))} value={set.filter} set={v => put({ filter: v })}/>}
    {tree && has('show') && <Choice name="記錄的內容" all={SHOWS.map(value => ({ value, label: SHOW_WORDS[value] }))} value={set.show} set={v => put({ show: v })}/>}
    {parts.includes('regression') && has('fix') && <Choice name="做哪一個修正" all={explorer.fixes.map(f => ({ value: f.id, label: `${f.label}（${WHERE_WORDS[f.where]}）` }))} value={set.fix} set={v => put({ fix: v })}/>}
    {parts.includes('regression') && has('scope') && <Choice name="重跑哪些案例" all={SCOPES.map(value => ({ value, label: SCOPE_WORDS[value] }))} value={set.scope} set={v => put({ scope: v })}/>}
    <div className={base.vizControls}><button type="button" onClick={() => setSet(explorer.settings)}><RotateCcw size={14} aria-hidden/>恢復預設設定</button></div>
    <div className={styles.note} aria-live="polite">
      {tree && <p>{c.label}：{c.ask}（{SIDE_WORDS[side]}）</p>}
      {parts.includes('sum') && <><p>共 {t.spans} 個 span，最深 {t.depth} 層，全部花 {sec(t.ms)} 秒，用了 {n(t.tokens)} 個 token。</p>
        <p>最慢的是「{slow.span.name}」，自己花了 {sec(slow.self)} 秒。要讓總時間少一半，先看這 {crit.rows.length} 個 span：{crit.rows.map(r => `「${r.span.name}」`).join('、')}，自己的時間加起來 {sec(crit.ms)} 秒。</p></>}
      {parts.includes('cause') && (side === 'failed' ? <><p>最早做錯的是第 {at(cause!.id)} 個「{cause!.name}」，失敗的類型是{FAIL_WORDS[c.cause]}。顯示出錯的是{err ? `第 ${at(err.id)} 個「${err.name}」` : '沒有任何一個 span'}。</p>
        {markable && <p>{markWord(spans, rows, set.mark, FAIL_WORDS[c.cause])}</p>}</> : <p>修正後沒有做錯的步驟，也沒有哪一個 span 顯示出錯。</p>)}
      {parts.includes('diff') && <p>失敗的那次和修正後的那次比：{diff.changed} 個 span 改變，{diff.same} 個沒變，{diff.failedOnly} 個只在失敗的那次，{diff.fixedOnly} 個只在修正後。最先改變的是「{(diff.first!.failed ?? diff.first!.fixed)!.name}」。總時間差 {sec(diff.ms)} 秒，token 差 {n(diff.tokens)} 個。這個修正是：{c.fix}</p>}
      {parts.includes('regression') && <><p>修正：{fix?.label}（{fix ? WHERE_WORDS[fix.where] : ''}）。{SCOPE_WORDS[set.scope]}，看到 {reg.seen.length} 個案例的結果，共 {reg.total} 個。</p>
        <p>{VERDICT_WORDS[reg.verdict]}。{set.scope === 'all' ? `修好 ${reg.fixed.length} 個，壞掉 ${reg.broken.length} 個，維持 ${reg.kept.length} 個，還是不過 ${reg.still.length} 個。修正前 ${reg.before} 個過，修正後 ${reg.passed} 個過。` : '只重跑這一個案例，看不到其他案例有沒有壞。'}</p></>}
    </div>
    {tree && <><h4 className={styles.subhead}>每一個 span（顯示 {shown.length}／{rows.length} 個）</h4>
      <ol className={styles.ranking} data-trace-spans>{shown.map(r => <li key={r.span.id} data-depth={r.depth}>
        <strong>第 {at(r.span.id)} 個：{r.span.name}</strong>（{KIND_WORDS[r.span.kind]}，第 {r.depth + 1} 層{r.span.parent ? `，在第 ${at(r.span.parent)} 個裡面` : ''}）
        <div className={styles.barTrack} aria-hidden><div className={styles.barFill} style={{ left: `${r.at * 100}%`, width: `${Math.max(r.width * 100, 1)}%` }}/></div>
        <small className={styles.plain}>開始 {sec(r.span.start)} 秒，花 {sec(r.span.ms)} 秒（自己的時間 {sec(r.self)} 秒），{n(r.span.tokens)} 個 token。狀態：{STATUS_WORDS[r.span.status]}。{r.span.fine ? '這一步做得對。' : '這一步做得不對。'}{r.span.id === (side === 'failed' ? cause?.id : undefined) ? '這是最早做錯的一步。' : ''}
          輸入：{shownOf(r.span.input, show)}；輸出：{shownOf(r.span.output, show)}</small>
        {markable && <button type="button" aria-pressed={set.mark === r.span.id} onClick={() => put({ mark: set.mark === r.span.id ? '' : r.span.id })}>標記為根因</button>}
      </li>)}</ol></>}
    {parts.includes('sum') && <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="依種類加總">
      <table className={styles.table}><caption>每個 span 只算自己的時間，不含裡面的 span，所以三種加起來就是總時間。</caption>
        <thead><tr><th scope="col">種類</th><th scope="col">個數</th><th scope="col">時間（秒）</th><th scope="col">token</th></tr></thead>
        <tbody>{KINDS.map(k => <tr key={k}><th scope="row">{KIND_WORDS[k]}</th><td>{t.by[k].n}</td><td>{sec(t.by[k].ms)}</td><td>{n(t.by[k].tokens)}</td></tr>)}</tbody></table></div>}
    {parts.includes('diff') && <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="失敗的那次和修正後比較">
      <table className={styles.table}><caption>用 span 的編號對起來：名稱、輸入、輸出或狀態不一樣，就算改變。</caption>
        <thead><tr><th scope="col">span</th><th scope="col">失敗的那次</th><th scope="col">修正後</th><th scope="col">比較</th></tr></thead>
        <tbody>{diff.rows.map(r => <tr key={r.id}><th scope="row">{(r.failed ?? r.fixed)!.name}</th><td>{r.failed ? shownOf(r.failed.output, show) : '沒有這一步'}</td><td>{r.fixed ? shownOf(r.fixed.output, show) : '沒有這一步'}</td><td>{{ same: '沒變', changed: '改變', 'failed-only': '只在失敗那次', 'fixed-only': '只在修正後' }[r.state]}</td></tr>)}</tbody></table></div>}
    {parts.includes('regression') && <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="評估集的結果">
      <table className={styles.table}><caption>每個案例原來過不過，修正後過不過。{explorer.evalSet.find(e => e.id === explorer.target)?.label}是這次新加進來的案例。</caption>
        <thead><tr><th scope="col">案例</th><th scope="col">原來</th><th scope="col">修正後</th><th scope="col">結果</th></tr></thead>
        <tbody>{explorer.evalSet.map(e => { const ran = reg.seen.includes(e.id); return <tr key={e.id}><th scope="row">{e.label}{e.id === explorer.target ? '（新加的）' : ''}</th><td>{e.base ? '過' : '不過'}</td><td>{ran ? (fix?.after[e.id] ? '過' : '不過') : '沒有重跑'}</td><td>{ran ? FATE_WORDS[reg.fate[e.id]] : '不知道'}</td></tr>; })}</tbody></table></div>}
  </div></LoadingGate>;
}
