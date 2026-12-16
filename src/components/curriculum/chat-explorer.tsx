'use client';

import { useMemo, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { chatText, chatTokens, cleaned, kindsOf, lookOver, type ChatExplorer, type CompareExplorer, type DatasetExplorer, type Role, type TemplateExplorer } from '@/lib/llm/prompt';
import { LoadingGate } from './hydration-gate';
import { Choice } from './llm-choice';
import { percent, shown } from './llm-words';
import { Rich } from './rich';
import base from './curriculum.module.css';
import styles from './llm-explorer.module.css';

/*
 * ENG-LLM-C (docs/curriculum/LLM0_LANGUAGE_MODEL_CAPABILITY.md §15.4 C): a chat as tokens, the same prompt answered twice, and a set of
 * instructions looked over. The engine is src/lib/llm/prompt.ts. Every text is the course's own, and each view says so.
 */
const OWN: Readonly<Record<ChatExplorer['view'], string>> = {
  template: '示意資料：對話由課程撰寫，模板是教學用的。真實的模型各有自己的標記，用錯模板，結果會變差。',
  compare: '示意資料：兩份回應都由課程撰寫，不是任何模型的輸出。',
  dataset: '示意資料：每一筆都由課程撰寫，沒有拿來訓練任何模型。',
};
const TONE: Readonly<Record<Role, number>> = { system: 3, user: 0, assistant: 1 };

export function ChatExplorerView({ explorer }: { explorer: ChatExplorer }) {
  return <LoadingGate><div className={base.example} data-llm-explorer={explorer.view}>
    <h3>{explorer.title}</h3>
    <p className={base.muted}><Rich text={explorer.description}/></p>
    <p className={styles.illustrative}>{OWN[explorer.view]}</p>
    {explorer.view === 'template' ? <TemplateView explorer={explorer}/> : explorer.view === 'compare' ? <CompareView explorer={explorer}/> : <DatasetView explorer={explorer}/>}
  </div></LoadingGate>;
}

function TemplateView({ explorer }: { explorer: TemplateExplorer }) {
  const { table, templates, messages } = explorer;
  const [id, setId] = useState(explorer.template), [count, setCount] = useState(messages.length), [open, setOpen] = useState(false);
  const template = templates.find(t => t.id === id)!, some = messages.slice(0, count), asks = some.at(-1)!.role !== 'assistant', reply = open && asks;
  const tokens = useMemo(() => chatTokens(table, template, messages.slice(0, count), reply), [table, template, messages, count, reply]);
  const marks = tokens.filter(t => t.mark).length, scored = tokens.filter(t => t.scored).length;
  return <>
    {templates.length > 1 && <Choice name="聊天模板（教學用）" all={templates.map(t => ({ value: t.id, label: t.label }))} value={id} set={setId}/>}
    {messages.length > 1 && <Choice name="放進前幾則訊息" all={messages.map((_, i) => ({ value: i + 1, label: `${i + 1} 則` }))} value={count} set={setCount}/>}
    <label className={styles.check}><input type="checkbox" checked={reply} disabled={!asks} onChange={e => setOpen(e.target.checked)}/>加上 assistant 的開頭（輪到模型寫）{asks ? '' : '：最後一則已經是 assistant'}</label>
    <div className={base.vizControls}><button type="button" onClick={() => { setId(explorer.template); setCount(messages.length); setOpen(false); }}><RotateCcw size={14} aria-hidden/>恢復預設設定</button></div>
    <div className={styles.note} aria-live="polite"><p>共 {tokens.length} 個 token：標記 {marks} 個，文字 {tokens.length - marks} 個。微調時計分的有 {scored} 個。</p></div>
    <h4 className={styles.subhead}>排好的文字</h4>
    <pre className={styles.plain}>{chatText(template, some, reply)}</pre>
    <h4 className={styles.subhead}>切成 token</h4>
    <ol className={styles.tokens} aria-label={`這段對話的 ${tokens.length} 個 token`}>
      {tokens.map((t, i) => <li key={i} className={styles.token} data-tone={TONE[t.role]} data-special={t.mark || undefined}>
        <span className={styles.tokenText}>{shown(t.spelling)}</span><span className={styles.tokenId}>{[t.mark && '標記', t.scored && '計分'].filter(Boolean).join('・') || t.role}</span></li>)}
    </ol>
    <p className={base.muted}>虛線框是標記，只有程式能放。訊息裡打的「{template.open.assistant}」會照普通的字元切開。這只擋住假冒標記，擋不住用普通的話影響模型。</p>
  </>;
}

function CompareView({ explorer }: { explorer: CompareExplorer }) {
  const [id, setId] = useState(explorer.cases[0].id), one = explorer.cases.find(c => c.id === id)!;
  return <>
    {explorer.cases.length > 1 && <Choice name="提示" all={explorer.cases.map(c => ({ value: c.id, label: c.label }))} value={id} set={setId}/>}
    <div aria-live="polite">
      <div className={styles.note}><p>提示：「{one.prompt}」</p></div>
      <div className={styles.pair}>{one.answers.map(a => <section key={a.label} aria-label={a.label}>
        <h4 className={styles.subhead}>{a.label}</h4><p className={styles.plain}>{a.text}</p><p className={base.muted}>{a.note}</p>
      </section>)}</div>
    </div>
  </>;
}

type Filter = 'all' | 'repeated' | 'empty' | 'clean';
function DatasetView({ explorer }: { explorer: DatasetExplorer }) {
  const { rows } = explorer, [filter, setFilter] = useState<Filter>('all');
  const notes = useMemo(() => lookOver(rows), [rows]), left = useMemo(() => cleaned(rows), [rows]);
  const list: Record<Filter, typeof notes> = { all: notes, repeated: notes.filter(n => n.repeats !== undefined), empty: notes.filter(n => n.empty), clean: notes.filter(n => left.includes(n.row)) };
  const counted = filter === 'clean' ? left : rows, name = filter === 'clean' ? '清理之後' : '全部的資料';
  return <>
    <Choice name="只看哪些" all={[{ value: 'all', label: `全部（${rows.length}）` }, { value: 'repeated', label: `重複（${list.repeated.length}）` }, { value: 'empty', label: `沒有回答（${list.empty.length}）` }, { value: 'clean', label: `清理之後（${left.length}）` }]} value={filter} set={setFilter}/>
    <h4 className={styles.subhead}>各種類的比例（{name}，{counted.length} 筆）</h4>
    <ul className={`${styles.bars} ${styles.aligned}`} aria-label={`各種類的比例（${name}）`}>
      {kindsOf(counted).map(k => <li key={k.kind}><span className={styles.barToken}>{k.kind}</span>
        <span className={styles.barTrack} aria-hidden><span className={styles.barFill} style={{ width: `${k.share * 100}%` }}/></span>
        <span className={styles.barText}>{k.count} 筆 · {percent(k.share)}</span></li>)}
    </ul>
    <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="指令資料">
      <table className={`${styles.table} ${styles.words}`}><caption>{list[filter].length} 筆指令資料</caption>
        <thead><tr><th scope="col">編號</th><th scope="col">種類</th><th scope="col">要求</th><th scope="col">回答</th><th scope="col">發現</th></tr></thead>
        <tbody>{list[filter].map(({ row, repeats, empty }) => <tr key={row.id}><th scope="row">{row.id}</th><td>{row.kind}</td><td>{row.prompt}</td><td>{row.answer || '（空白）'}</td><td>{[repeats !== undefined && `和第 ${repeats} 筆重複`, empty && '沒有回答'].filter(Boolean).join('；') || '—'}</td></tr>)}</tbody>
      </table>
    </div>
    <p className={base.muted}>比較要求時，忽略空白、大小寫和最後的標點。回答對不對，程式看不出來，要人來核對。</p>
  </>;
}
