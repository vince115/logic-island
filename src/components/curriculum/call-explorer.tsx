'use client';

import { useMemo, useState } from 'react';
import { RotateCcw, Shuffle } from 'lucide-react';
import { callResult, requestBody, responseBody, retryRun, type CallExplorer, type Reply, type RetryExplorer, type RetryPolicy, type ServiceExplorer } from '@/lib/llm/call';
import { LoadingGate } from './hydration-gate';
import { Choice } from './llm-choice';
import { Rich } from './rich';
import { Stepper } from './visualizations';
import base from './curriculum.module.css';
import styles from './llm-explorer.module.css';

/*
 * ENG-LLM-C (docs/curriculum/LLM0_LANGUAGE_MODEL_CAPABILITY.md §15.4 C): a call with its limit, usage and cost, whole or as a stream, and
 * the attempts of a call that fails. The engine is src/lib/llm/call.ts. Nothing is sent anywhere, and there is no field for a key.
 */
const OWN = '示意資料：回應、模型名稱和價格都由課程撰寫，不是任何一家服務的。這裡不會送出任何請求，也不需要金鑰。';
const MANY = 10000;
const money = (v: number) => `${Number(v.toPrecision(3))} 元`;
const seconds = (ms: number) => `${Number((ms / 1000).toFixed(2))} 秒`;

export function CallExplorerView({ explorer }: { explorer: ServiceExplorer }) {
  return <LoadingGate><div className={base.example} data-llm-explorer={explorer.view}>
    <h3>{explorer.title}</h3>
    <p className={base.muted}><Rich text={explorer.description}/></p>
    <p className={styles.illustrative}>{OWN}</p>
    {explorer.view === 'call' ? <CallView explorer={explorer}/> : <RetryView explorer={explorer}/>}
  </div></LoadingGate>;
}

const Json = ({ name, value }: { name: string; value: string }) => <><h4 className={styles.subhead}>{name}</h4><pre className={styles.plain} tabIndex={0} role="region" aria-label={name}>{value}</pre></>;

function CallView({ explorer }: { explorer: CallExplorer }) {
  const [model, setModel] = useState(explorer.model), [limit, setLimit] = useState(explorer.limit), [stream, setStream] = useState(false), [at, setAt] = useState(0);
  const result = useMemo(() => callResult(explorer, model, limit), [explorer, model, limit]), price = explorer.models.find(m => m.id === model)!;
  const events = [...result.pieces.map(text => JSON.stringify({ text })), JSON.stringify({ stop_reason: result.stop, usage: { input_tokens: result.input, output_tokens: result.output } })], done = !stream || at === events.length;
  const change = (f: () => void) => { f(); setAt(0); };
  return <>
    <Choice name="模型（示意）" all={explorer.models.map(m => ({ value: m.id, label: m.label }))} value={model} set={v => change(() => setModel(v))}/>
    <Choice name="最多寫幾個 token" all={explorer.limits.map(l => ({ value: l, label: String(l) }))} value={limit} set={v => change(() => setLimit(v))}/>
    <Choice name="怎麼收" all={[{ value: 'whole', label: '一次收完' }, { value: 'stream', label: '串流' }]} value={stream ? 'stream' : 'whole'} set={v => change(() => setStream(v === 'stream'))}/>
    <div className={base.vizControls}><button type="button" onClick={() => change(() => { setModel(explorer.model); setLimit(explorer.limit); setStream(false); })}><RotateCcw size={14} aria-hidden/>恢復預設設定</button></div>
    <Json name="請求的內容" value={requestBody(explorer, model, limit, stream)}/>
    {stream ? <>
      <Stepper at={at} count={events.length + 1} set={setAt} unit="收到" label={(n, count) => `收到 ${n}／${count - 1} 個事件`}/>
      <div className={base.vizControls}><button type="button" disabled={done} onClick={() => setAt(events.length)}>一次顯示全部</button></div>
      <Json name="收到的事件" value={events.slice(0, at).map(e => `data: ${e}`).join('\n\n') || '（還沒有收到）'}/>
    </> : <Json name="收到的回應" value={responseBody(result)}/>}
    {/* Said once the whole answer is there, not at each piece of a stream. */}
    <div className={styles.note} aria-live="polite">{done
      ? <><p>文字：「{result.text}」</p><p>停止的原因：{result.stop === 'end' ? 'end，模型寫完了。' : 'limit，到了上限，回答被切斷。'}</p></>
      : <p>還在接收，現在不能確定回答是否完整。</p>}</div>
    {stream && !done && <p className={styles.plain}>{result.pieces.slice(0, at).join('') || '（還沒有文字）'}</p>}
    {done && <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="用量與費用">
      <table className={styles.table}><caption>用量與費用（{price.label}，示意價格）</caption>
        <thead><tr><th scope="col">項目</th><th scope="col">token</th><th scope="col">每 100 萬個</th></tr></thead>
        <tbody><tr><th scope="row">輸入</th><td>{result.input}</td><td>{price.input} 元</td></tr><tr><th scope="row">輸出</th><td>{result.output}</td><td>{price.output} 元</td></tr></tbody>
      </table>
      <p className={styles.counts}>這一次：{money(result.cost)}。一萬次：{money(result.cost * MANY)}。</p>
    </div>}
  </>;
}

const STATUS: Readonly<Record<Reply['status'], string>> = { 200: '200 成功', 400: '400 請求有誤', 401: '401 金鑰無效', 429: '429 太多請求', 500: '500 伺服器錯誤', 503: '503 暫時無法服務', timeout: '逾時' };
const WAITS: readonly { value: RetryPolicy['wait']; label: string }[] = [{ value: 'fixed', label: '每次一樣久' }, { value: 'exponential', label: '指數退避' }, { value: 'jitter', label: '退避加上隨機' }];
function RetryView({ explorer }: { explorer: RetryExplorer }) {
  const { servers, policy } = explorer;
  const [server, setServer] = useState(explorer.server), [attempts, setAttempts] = useState(policy.attempts), [wait, setWait] = useState(policy.wait), [seed, setSeed] = useState(explorer.seed);
  const run = useMemo(() => retryRun(servers.find(s => s.id === server)!.replies, { ...policy, attempts, wait }, seed), [servers, server, policy, attempts, wait, seed]);
  const last = run.attempts[run.attempts.length - 1], part = (ms: number) => `${ms / run.total * 100}%`;
  return <>
    <Choice name="伺服器的狀況" all={servers.map(s => ({ value: s.id, label: s.label }))} value={server} set={setServer}/>
    <Choice name="最多試幾次" all={explorer.attempts.map(n => ({ value: n, label: `${n} 次` }))} value={attempts} set={setAttempts}/>
    <Choice name="等待的方式" all={WAITS} value={wait} set={setWait}/>
    <div className={base.vizControls}>
      {wait === 'jitter' && <button type="button" onClick={() => setSeed(s => (s + 1) % 2 ** 32)}><Shuffle size={14} aria-hidden/>換一組隨機</button>}
      <button type="button" onClick={() => { setServer(explorer.server); setAttempts(policy.attempts); setWait(policy.wait); setSeed(explorer.seed); }}><RotateCcw size={14} aria-hidden/>恢復預設設定</button>
    </div>
    <div className={styles.note} aria-live="polite">
      <p>{run.result === 'ok' ? `第 ${last.number} 次成功。` : run.result === 'refused' ? `失敗：${STATUS[last.status]}。請求本身有問題，不重試。` : `失敗：試了 ${last.number} 次，放棄。最後的錯誤是 ${STATUS[last.status]}。`}</p>
      <p>一共花 {seconds(run.total)}，其中 {seconds(run.waited)}在等待。</p>
      {run.attempts.some(a => a.status === 'timeout') && <p>逾時不代表伺服器沒有處理。它可能已經寫完並計費，再送一次就可能算兩次錢。</p>}
    </div>
    <ul className={`${styles.bars} ${styles.aligned}`} aria-label="時間軸">
      {run.attempts.map(a => <li key={a.number}><span className={styles.barToken}>第 {a.number} 次</span>
        <span className={styles.barTrack} aria-hidden><span className={styles.called} style={{ left: part(a.start), width: part(a.end - a.start) }}/>{a.wait && <span className={styles.waited} style={{ left: part(a.end), width: part(a.wait.ms) }}/>}</span>
        <span className={styles.barText}>{STATUS[a.status]}<small>{a.wait ? `等 ${seconds(a.wait.ms)}` : '不再等'}</small></span></li>)}
    </ul>
    <p className={base.muted}>實心是呼叫的時間，斜線是等待的時間。</p>
    <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="每一次呼叫">
      <table className={styles.table}><caption>每一次呼叫</caption>
        <thead><tr><th scope="col">第幾次</th><th scope="col">開始</th><th scope="col">結果</th><th scope="col">之後等多久</th><th scope="col">誰決定的</th></tr></thead>
        <tbody>{run.attempts.map(a => <tr key={a.number}><th scope="row">{a.number}</th><td>{seconds(a.start)}</td><td>{STATUS[a.status]}</td><td>{a.wait ? seconds(a.wait.ms) : '—'}</td><td>{a.wait ? a.wait.by === 'server' ? '伺服器（Retry-After）' : '自己的規則' : '—'}</td></tr>)}</tbody>
      </table>
    </div>
  </>;
}
