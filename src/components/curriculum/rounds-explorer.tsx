'use client';

import { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { BACKING_WORDS, OUTCOME_WORDS, ROUNDS_FIELDS, roundsRun, roundsText, roundsTotals, roundsWay, roundsWith, STOP_WORDS, type RoundsExplorer, type RoundsRun, type RoundsSettings, type RoundsSwitch } from '@/lib/agent/rounds';
import { LoadingGate } from './hydration-gate';
import { Choice } from './llm-choice';
import { Rich } from './rich';
import base from './curriculum.module.css';
import styles from './llm-explorer.module.css';

/*
 * AE `rounds` (docs/curriculum/AG0_AGENT_CAPABILITY.md §5; AG10): one question looked up round after round by an agent, and by a pipeline that looks once. The engine is
 * src/lib/agent/rounds.ts. The wordings and the places are the course's own, nothing is sent anywhere, and no model is called.
 */
const OWN = '示意資料：三個地方的內容、詞典和每一次的問法都是課程寫的，不是模型想出來的；真的模型要自己決定怎麼問，也可能問得更差。每一次取回什麼、夠不夠、用了幾個 token，是這一頁當場算的。';
const n = (v: number) => v.toLocaleString('en-US');
/** What a run did, in a few words. */
const summary = (r: RoundsRun) => `${OUTCOME_WORDS[r.outcome]}。查 ${r.searches} 次，問模型 ${r.calls} 次，共 ${n(r.tokens)} 個 token。`;
export function RoundsExplorerView({ explorer }: { explorer: RoundsExplorer }) {
  const [settings, setSettings] = useState<RoundsSettings>(explorer.settings), [asked, setAsked] = useState(explorer.question);
  const agent = roundsRun(explorer, asked, settings), fixed = roundsWay(explorer, 'fixed', asked), label = (id: string) => explorer.tools.find(t => t.id === id)!.label;
  const fields = [...ROUNDS_FIELDS.map(f => ({ id: f.id as RoundsSwitch, label: f.label, options: f.options.map(([value, text]) => ({ value, label: text })) })), { id: 'most' as RoundsSwitch, label: '最多查幾次', options: explorer.limits.map(v => ({ value: String(v), label: `${v} 次` })) }].filter(f => explorer.switches.includes(f.id));
  /** A passage by its number; a cell of a table by the table's name, its row and its column. */
  const cited = (id: string | undefined) => { const t = explorer.tools.find(t => id?.startsWith(`${t.id}:`)); return id === undefined ? '沒有' : t ? `${t.label}：${id.slice(t.id.length + 1)}` : id; };
  const total = (way: 'fixed' | 'agent') => roundsTotals(explorer, way, settings), a = total('agent'), f = total('fixed');
  return <LoadingGate><div className={base.example} data-agent-explorer="rounds">
    <h3>{explorer.title}</h3>
    <p className={base.muted}><Rich text={explorer.description}/></p>
    <p className={styles.illustrative}>{OWN}</p>
    <Choice name="問哪一題" all={explorer.questions.map(k => ({ value: k.id, label: k.text }))} value={asked} set={setAsked}/>
    {fields.map(field => <Choice<string> key={field.id} name={field.label} all={field.options} value={roundsText(settings, field.id)} set={v => setSettings(old => ({ ...old, ...roundsWith(field.id, v) }))}/>)}
    <div className={base.vizControls}><button type="button" onClick={() => { setSettings(explorer.settings); setAsked(explorer.question); }}><RotateCcw size={14} aria-hidden/>恢復預設設定</button></div>
    <div className={styles.note} aria-live="polite">
      <p>Agent：{summary(agent)}結束的原因：{STOP_WORDS[agent.stop]}。</p>
      <p>固定查一次：{summary(fixed)}</p>
      <p>全部 {explorer.questions.length} 題：Agent 答對 {a.right} 題，查 {a.searches} 次，共 {n(a.tokens)} 個 token；固定查一次答對 {f.right} 題，查 {f.searches} 次，共 {n(f.tokens)} 個 token。</p>
    </div>
    <h4 className={styles.subhead}>Agent 每一輪做了什麼</h4>
    {agent.events.length ? <ol className={styles.ranking} aria-label="Agent 每一輪做了什麼">
      {agent.events.map(e => <li key={e.round}>第 {e.round} 輪：查「{label(e.tool)}」，問法是「{e.query}」。取回{e.hits.map(h => `「${h.text}」`).join('和')}。{e.need === undefined ? '' : e.found ? '找到了要找的。' : '沒有找到要找的。'}</li>)}
    </ol> : <p>不查資料，模型直接回答。</p>}
    <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="答案的每一句和出處">
      <table className={`${styles.table} ${styles.sentences}`}><caption>答案的每一句和出處</caption>
        <thead><tr><th scope="col">做法</th><th scope="col">寫的句子</th><th scope="col">出處</th><th scope="col">查證</th></tr></thead>
        <tbody>{([['Agent', agent], ['固定查一次', fixed]] as const).flatMap(([name, r]) => r.claims.length ? r.claims.map(c => <tr key={`${name}${c.need}`}><th scope="row">{name}</th><td>{c.text}</td><td>{cited(c.cites)}</td><td>{BACKING_WORDS[c.support]}</td></tr>)
          : [<tr key={name}><th scope="row">{name}</th><td>{r.stop === 'direct' ? '直接回答，不需要出處' : '說查不到'}</td><td>沒有</td><td>不用查證</td></tr>])}</tbody>
      </table>
    </div>
    <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="每一題的結果">
      <table className={`${styles.table} ${styles.sentences}`}><caption>每一題的結果</caption>
        <thead><tr><th scope="col">問題</th><th scope="col">固定查一次</th><th scope="col">固定：查幾次</th><th scope="col">固定：token</th><th scope="col">Agent</th><th scope="col">Agent：查幾次</th><th scope="col">Agent：token</th></tr></thead>
        <tbody>{explorer.questions.map(k => { const x = roundsWay(explorer, 'fixed', k.id), y = roundsRun(explorer, k.id, settings); return <tr key={k.id} data-near={k.id === asked || undefined}><th scope="row">{k.text}</th><td>{OUTCOME_WORDS[x.outcome]}</td><td>{x.searches}</td><td>{n(x.tokens)}</td><td>{OUTCOME_WORDS[y.outcome]}</td><td>{y.searches}</td><td>{n(y.tokens)}</td></tr>; })}
          <tr><th scope="row">答對幾題</th><td>{f.right}</td><td>{f.searches}</td><td>{n(f.tokens)}</td><td>{a.right}</td><td>{a.searches}</td><td>{n(a.tokens)}</td></tr></tbody>
      </table>
    </div>
    <details className={base.details}><summary>三個地方有什麼</summary>
      {explorer.tools.map(t => <div key={t.id}><h4 className={styles.subhead}>{t.label}</h4>
        <ul className={styles.ranking} aria-label={t.label}>{t.kind === 'table' ? t.rows.map(r => <li key={r.key}>{r.key}：{t.columns.map(c => `${c} ${r.cells[c]}`).join('，')}</li>) : t.passages.map(p => <li key={p.id}><code>{p.id}</code> {p.title}：{p.text}</li>)}</ul></div>)}
      <p className={base.muted}>文件和網頁用詞典的相似度排名，一次取 {explorer.k} 筆。資料表要寫成「列/欄」，例如 <code>{explorer.tools.find(t => t.kind === 'table') ? `${(explorer.tools.find(t => t.kind === 'table') as { rows: { key: string }[] }).rows[0].key}/${(explorer.tools.find(t => t.kind === 'table') as { columns: string[] }).columns[0]}` : ''}</code>。</p>
      <p className={base.muted}>每個字算 {explorer.perChar} 個 token。每次問模型，都要讀指示和問題（{explorer.base} 個 token）加上到目前為止查到的全部；它寫一次查詢花 {explorer.step} 個 token，最後的回答花 {explorer.reply} 個。</p>
    </details>
  </div></LoadingGate>;
}
