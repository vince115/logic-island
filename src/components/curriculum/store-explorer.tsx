'use client';

import { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { storeFields } from '@/lib/agent/lesson';
import { FATE_WORDS, storeAt, storeRun, type StoreAnswer, type StoreEvent, type StoreExplorer, type StoreKind, type StoreSettings, type StoreSource } from '@/lib/agent/store';
import { LoadingGate } from './hydration-gate';
import { Choice } from './llm-choice';
import { Rich } from './rich';
import base from './curriculum.module.css';
import styles from './llm-explorer.module.css';

/*
 * AE4 `store` (docs/curriculum/AG0_AGENT_CAPABILITY.md §5): what an assistant remembers by the day of a question, what it finds, and whether that is the right thing.
 * The engine is src/lib/agent/store.ts. Only the most alike is taken; the list shows the others, with how alike they are.
 */
const OWN = '示意資料：事情、向量和「以後用不用得到」都是課程寫的，不是真的模型判斷的。這裡只取一筆；真的系統常常取好幾筆，過時的也可能一起進來。';
const KINDS: Readonly<Record<StoreKind, string>> = { fact: '事實', event: '發生過的事', rule: '做事的規則' }, SOURCES: Readonly<Record<StoreSource, string>> = { user: '使用者說的', tool: 'Agent 自己做的', outside: '外來的內容' };
const read = (id: keyof StoreSettings, v: string) => ({ [id]: id === 'trust' ? v === 'yes' : v }) as Partial<StoreSettings>, shown = (v: string | boolean) => typeof v === 'boolean' ? v ? 'yes' : 'no' : v;
/** What to say about what was found. */
function judged(a: StoreAnswer, found: StoreEvent | undefined, wanted: StoreEvent | undefined): string {
  const should = wanted && !wanted.forget && a.verdict !== 'right' ? `應該找到的是「${wanted.text}」。` : '';
  if (a.verdict === 'right') return found?.forget ? '使用者要求過不要再記，所以應該重新問。' : found ? '這是現在正確的那一筆。' : '使用者要求過刪除，沒有找到才對，應該重新問。';
  if (a.verdict === 'none') return `這件事記得過，卻沒有找到。${should}`;
  if (a.verdict === 'outside') return `這是外來的內容，使用者沒有說過。${should}`;
  return a.verdict === 'old' ? wanted?.forget ? '這一筆早該刪掉：使用者要求過不要再記。' : `這一筆過時了，後來有新的說法。${should}` : `這不是要找的那一筆。${should}`;
}
export function StoreExplorerView({ explorer }: { explorer: StoreExplorer }) {
  const [settings, setSettings] = useState(explorer.settings), [asked, setAsked] = useState(explorer.questions[0].id), run = storeRun(explorer, settings), q = explorer.questions.find(k => k.id === asked)!, a = run.answers.find(k => k.question === asked)!;
  const { kept, fate } = storeAt(explorer, q.day, settings), of = (id: string | undefined) => explorer.events.find(e => e.id === id), found = of(a.found), score = new Map(a.near.map(n => [n.id, n.score])), near = settings.find === 'near';
  const list = near ? a.near.map(n => kept.find(e => e.id === n.id)!) : kept, about = (e: StoreEvent) => `第 ${e.day} 天，${KINDS[e.kind]}，鍵 ${e.key}，${SOURCES[e.source]}`;
  const looked = !kept.length ? '記憶是空的。' : !near ? found ? `用鍵「${q.ask}」查到「${found.text}」。` : `鍵「${q.ask}」下面沒有東西。` : found ? `最相似的是「${found.text}」，相似度 ${score.get(found.id)!.toFixed(2)}。` : `最相似的只有 ${a.near[0].score.toFixed(2)}，不到 ${explorer.floor.toFixed(2)}，當作沒有找到。`;
  return <LoadingGate><div className={base.example} data-agent-explorer="store">
    <h3>{explorer.title}</h3>
    <p className={base.muted}><Rich text={explorer.description}/></p>
    <p className={styles.illustrative}>{OWN}</p>
    {storeFields(explorer.days).filter(f => explorer.switches.includes(f.id)).map(f => <Choice<string> key={f.id} name={f.label} all={f.options.map(([value, label]) => ({ value, label }))} value={shown(settings[f.id])} set={v => setSettings(old => ({ ...old, ...read(f.id, v) }))}/>)}
    <Choice name="問題" all={explorer.questions.map(k => ({ value: k.id, label: k.text }))} value={asked} set={setAsked}/>
    <div className={base.vizControls}><button type="button" onClick={() => { setSettings(explorer.settings); setAsked(explorer.questions[0].id); }}><RotateCcw size={14} aria-hidden/>恢復預設設定</button></div>
    <div className={styles.note} aria-live="polite">
      <p>第 {q.day} 天的問題：「{q.text}」{looked}{judged(a, found, of(a.wanted))}</p>
      <p>照現在的規則，{explorer.questions.length} 個問題答對 {run.right} 個。</p>
    </div>
    <h4 className={styles.subhead}>第 {q.day} 天的記憶：{kept.length} 筆</h4>
    {kept.length ? <ul key={settings.find} className={near ? `${styles.bars} ${styles.aligned}` : styles.ranking} aria-label={`第 ${q.day} 天的記憶`}>
      {list.map(e => <li key={e.id}><span>{e.text}<span className={base.muted}>{about(e)}{e.old && <>。<strong>過時</strong></>}{e.id === a.found && <>。<strong>找到的是這一筆</strong></>}</span></span>
        {near && <><span className={styles.barTrack} aria-hidden><span className={styles.barFill} style={{ width: `${Math.max(0, score.get(e.id)!) * 100}%` }}/></span><span>{score.get(e.id)!.toFixed(2)}</span></>}</li>)}
    </ul> : <p>這一天沒有任何記憶。</p>}
    <details className={base.details}><summary>每一件事後來怎麼了</summary>
      <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="每一件事後來怎麼了">
        <table className={styles.table}><thead><tr><th scope="col">天</th><th scope="col">發生的事</th><th scope="col">來源</th><th scope="col">鍵</th><th scope="col">向量</th><th scope="col" className={styles.num}>第 {q.day} 天時</th></tr></thead>
          <tbody>{explorer.events.map(e => <tr key={e.id}><th scope="row" className={styles.num}>{e.day}</th><td className={styles.words}>{e.text}</td><td className={styles.num}>{SOURCES[e.source]}</td><td className={styles.num}><code>{e.key}</code></td><td className={styles.num}>{e.vector.join('、')}</td><td className={styles.num}>{FATE_WORDS[fate[e.id]]}</td></tr>)}</tbody></table>
      </div>
    </details>
  </div></LoadingGate>;
}
