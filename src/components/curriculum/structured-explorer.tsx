'use client';

import { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { candidates, DONE, greedyWritten, judge, switchesOf, WAYS, withSwitches, written, type ConstrainExplorer, type SchemaExplorer, type StructuredExplorer } from '@/lib/llm/structured';
import { jsonText } from '@/lib/llm/json-text';
import type { Json } from '@/lib/llm/schema-check';
import { LoadingGate } from './hydration-gate';
import { Choice } from './llm-choice';
import { Rich } from './rich';
import base from './curriculum.module.css';
import styles from './llm-explorer.module.css';

/*
 * ENG-LLM-F (docs/curriculum/LLM10_APPLICATION_ENGINES.md §5 F): whether an answer is JSON, is by the schema, and is right; and decoding held
 * to a format. The engines are src/lib/llm/schema-check.ts and structured.ts. No model wrote the answers, and nothing is sent anywhere.
 */
const percent = (p: number) => `${(p * 100).toFixed(1)}%`;

export function StructuredExplorerView({ explorer }: { explorer: StructuredExplorer }) {
  return <LoadingGate><div className={base.example} data-llm-explorer={explorer.view}>
    <h3>{explorer.title}</h3>
    <p className={base.muted}><Rich text={explorer.description}/></p>
    {explorer.view === 'schema' ? <SchemaView explorer={explorer}/> : <ConstrainView explorer={explorer}/>}
  </div></LoadingGate>;
}
const Reset = ({ reset }: { reset: () => void }) => <div className={base.vizControls}><button type="button" onClick={reset}><RotateCcw size={14} aria-hidden/>恢復預設設定</button></div>;

const ON_OFF = (on: string, off: string) => [{ value: 'on', label: on }, { value: 'off', label: off }] as const;
function SchemaView({ explorer }: { explorer: SchemaExplorer }) {
  const first = switchesOf(explorer);
  const [id, setId] = useState(explorer.output), [required, setRequired] = useState(first.required), [closed, setClosed] = useState(first.closed);
  const output = explorer.outputs.find(o => o.id === id)!, v = judge(explorer, id, { required, closed });
  return <>
    <p className={styles.illustrative}>示意資料：每一份輸出都由課程撰寫，不是任何模型的輸出。檢查是在這一頁真的執行的。</p>
    <p className={styles.plain}>{explorer.source}</p>
    <Choice name="看哪一份輸出" all={explorer.outputs.map(o => ({ value: o.id, label: o.label }))} value={id} set={setId}/>
    <Choice name="必填的欄位" all={ON_OFF('照規格檢查', '都不必填')} value={required ? 'on' : 'off'} set={s => setRequired(s === 'on')}/>
    <Choice name="規格沒有的欄位" all={ON_OFF('不准', '可以')} value={closed ? 'on' : 'off'} set={s => setClosed(s === 'on')}/>
    <Reset reset={() => { setId(explorer.output); setRequired(first.required); setClosed(first.closed); }}/>
    <div className={styles.note} aria-live="polite">
      <p>1. 是合法的 JSON 嗎？{v.json ? '是。' : '不是，程式讀不進來。'}</p>
      <p>2. 符合規格嗎？{!v.json ? '沒有東西可以檢查。' : v.fits ? '符合。' : `不符合，有 ${v.faults.length} 個問題。`}</p>
      <p>3. 內容正確嗎？{!v.fits ? '前面沒有通過，先不看。' : v.right ? '正確。' : `不正確：${v.wrong.join('、')} 和原文不同。`}</p>
    </div>
    <h4 className={styles.subhead}>輸出（{WAYS[output.way]}）</h4>
    <pre className={styles.plain} tabIndex={0} role="region" aria-label="輸出">{output.text}</pre>
    <p className={base.muted}>{output.note}</p>
    {v.faults.length > 0 && <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="不符合規格的地方">
      <table className={`${styles.table} ${styles.words}`}><caption>不符合規格的地方</caption>
        <thead><tr><th scope="col">欄位</th><th scope="col">問題</th><th scope="col">關鍵字</th></tr></thead>
        <tbody>{v.faults.map(f => <tr key={`${f.path} ${f.keyword}`}><th scope="row">{f.path || '（整份資料）'}</th><td>{f.message}</td><td>{f.keyword}</td></tr>)}</tbody>
      </table>
    </div>}
    <h4 className={styles.subhead}>目前的規格</h4>
    <pre className={styles.plain} tabIndex={0} role="region" aria-label="目前的規格">{jsonText(withSwitches(explorer.schema, { required, closed }) as Json)}</pre>
  </>;
}

function ConstrainView({ explorer }: { explorer: ConstrainExplorer }) {
  const [on, setOn] = useState(true), [tokens, setTokens] = useState<string[]>([]);
  const now = written(explorer, tokens), open = now.state !== undefined && now.state !== DONE, list = open ? candidates(explorer, now.state!) : [];
  const free = greedyWritten(explorer, false), held = greedyWritten(explorer, true);
  return <>
    <p className={styles.illustrative}>示意資料：候選的 token 和機率都由課程設定，不是任何模型的輸出。為了好讀，一個 token 是一小段文字。</p>
    <p className={styles.plain}>{explorer.prompt}</p>
    <Choice name="依格式限制" all={ON_OFF('打開', '關掉')} value={on ? 'on' : 'off'} set={s => { setOn(s === 'on'); setTokens([]); }}/>
    <Reset reset={() => { setOn(true); setTokens([]); }}/>
    <div className={styles.note} aria-live="polite">
      <p>已經寫出：{now.text ? <code>{now.text}</code> : '還沒有。'}</p>
      <p>{now.state === undefined ? '這個 token 不在格式裡，後面再怎麼寫都不是合格的 JSON。' : now.state === DONE ? '寫完了，是符合規格的 JSON。內容對不對，格式管不到。' : on ? `${list.filter(c => !c.allowed).length} 個候選被排除，剩下的重新分配機率。選一個繼續。` : '沒有限制，每一個候選都可以選。選一個繼續。'}</p>
    </div>
    {open && <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="下一個 token">
      <table className={styles.table}><caption>下一個 token</caption>
        <thead><tr><th scope="col">候選</th><th scope="col">原本的機率</th><th scope="col">{on ? '限制之後' : '合乎格式'}</th><th scope="col">選它</th></tr></thead>
        <tbody>{list.map(c => <tr key={c.token}><th scope="row"><code>{c.token}</code></th><td>{percent(c.p)}</td><td>{on ? c.allowed ? percent(c.after) : '排除' : c.allowed ? '是' : '否'}</td>
          <td>{on && !c.allowed ? '不能選' : <button type="button" className={styles.pick} aria-label={`選 ${c.token}`} onClick={() => setTokens([...tokens, c.token])}>選</button>}</td></tr>)}</tbody>
      </table>
    </div>}
    <div className={base.vizControls}><button type="button" disabled={!tokens.length} onClick={() => setTokens(tokens.slice(0, -1))}>退回一個</button></div>
    <p className={base.muted}>每次都選機率最高的：不限制時寫出「{free.text}」{free.state === DONE ? '' : '，已經離開格式'}；限制時寫出「{held.text}」。</p>
  </>;
}
