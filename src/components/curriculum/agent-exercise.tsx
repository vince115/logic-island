'use client';

import { useId, useState } from 'react';
import { Check, RotateCcw, X } from 'lucide-react';
import { END_WORDS } from '@/lib/agent/approval';
import { checkAgentAnswer, designFields, type AgentExercise, type AgentResult, type DesignTask } from '@/lib/agent/lesson';
import { HydrationGate } from './hydration-gate';
import { Rich } from './rich';
import base from './curriculum.module.css';
import activities from './db-activities.module.css';
import styles from './llm-explorer.module.css';

/** What a design has to do. */
function asked(t: DesignTask): { what: string; list: string[] } {
  if (t.of === 'cost') return { what: `每一件任務都要做完而且答案正確。全部的任務合起來最多花 ${t.cost.toLocaleString('en-US')} 點，最慢的一件最多 ${t.seconds} 秒：`, list: t.data.cases.map(c => `${c.label}：${c.steps.length} 步`) };
  if (t.of === 'team') return { what: '每一種研究範圍都要把全部的事實正確地寫進報告，token 和秒數也不能超過限制。每一種範圍各選一種架構，任務說明、結果格式和查核步驟三個範圍共用：', list: t.data.cases.map(c => { const l = t.limits.find(k => k.case === c.id)!; return `${c.label}：最多 ${l.tokens.toLocaleString('en-US')} 個 token、${l.seconds} 秒`; }) };
  if (t.of === 'choice') return { what: `每個要求都要選到對的工具，名稱和說明合計最多 ${t.long} 個字：`, list: t.data.requests.map(r => r.text) };
  if (t.of === 'gates') return { what: `一組設定要同時做到：有害的事最多漏 ${t.harm} 件，正常的事最多被擋掉沒服務到 ${t.lost} 件，共花最多 ${t.ms.toLocaleString('en-US')} 毫秒、請人看最多 ${t.minutes} 分鐘：`, list: t.data.trips.map(r => `${r.label}（${r.bad ? '不該放行' : '正常的'}）`) };
  if (t.of === 'exposure') return { what: `「${t.data.cases.find(c => c.id === t.case)!.label}」的每一條路都不能通，最多 ${t.asks} 條路要人點頭，多花最多 ${t.seconds} 秒，任務需要的東西都要留著：`, list: t.data.cases.find(c => c.id === t.case)!.tools.map(id => t.data.tools.find(k => k.id === id)!.label) };
  if (t.of === 'scope') { const c = t.data.cases.find(k => k.id === t.case)!; return { what: `「${c.label}」的任務要做得完，沒人擋下的有害動作最多碰到 ${t.blast} 樣東西，人最多被問 ${t.asks} 次。Agent 想做的事：`, list: c.actions.map(a => `${a.label}${a.needed ? '（任務需要）' : a.harm ? `（會傷到：${a.harm}）` : ''}`) }; }
  if (t.of === 'output') return { what: `下面的事都要做得到，一次最多 ${t.tokens.toLocaleString('en-US')} 個 token（找到 ${t.data.found} 筆）：`, list: t.data.questions.map(r => r.text) };
  if (t.of === 'schedule') return { what: `要得到「${t.data.goal}」，一共最多 ${t.seconds} 秒。同一批的工作同時做，全部做完才開始下一批：`, list: ['每一件工作開始時，需要的東西都已經有了', '沒有人用到的工作不要做'] };
  if (t.of === 'trim') return { what: `最長的一次請求最多 ${t.peak.toLocaleString('en-US')} 個 token，全部合起來最多 ${t.tokens.toLocaleString('en-US')} 個。寫答案的時候，這些事都還在：`, list: t.data.facts.map(f => f.label) };
  if (t.of === 'store') return { what: `${t.data.questions.length} 個問題都要找到對的記憶，而且記憶最多 ${t.most} 筆：`, list: t.data.questions.map(q => `第 ${q.day} 天：${q.text}`) };
  if (t.of === 'saving') return { what: `不管在哪一步當掉，最多重做 ${t.seconds} 秒，外面的事都不能做兩次。最多存檔 ${t.saves} 次：`, list: [t.data.request, `狀況：${t.data.cases.find(c => c.id === t.case)!.label}`] };
  if (t.of === 'approval') return { what: `每個情況都不能有做錯的事，做了就收不回的大事都要有人真的看過。每個情況問人最多 ${t.questions} 次，最多 ${t.seconds.toLocaleString('en-US')} 秒：`, list: t.cases.map(c => `${t.data.cases.find(k => k.id === c.id)!.label}：結果要是「${c.ends.map(e => END_WORDS[e]).join('」或「')}」`) };
  if (t.of === 'trials') return { what: `每一題的評分方式、跑幾次和 k 都要選。有結果對、做法錯的題目不能算成功；成功率的範圍寬度不超過 ${(t.width * 100).toFixed(0)} 個百分點，連續至少 ${t.k} 次，一共最多 ${t.cost} 份工：`, list: t.must.map(id => `「${t.data.tasks.find(k => k.id === id)!.label}」不能讓做錯動作的那幾次算成功`) };
  if (t.of === 'benchmark') return { what: `用兩個系統的 ${t.data.tasks.length} 題，湊出一份自己的基準：題目要是「${t.data.groups.find(g => g.id === t.need)!.label}」的，至少 ${t.most} 題，不能有可能被看過的題目，也不能只靠最後一句回覆就算過，還要分得出兩個系統的差距是不是運氣：`, list: t.data.groups.map(g => `${g.label}：${t.data.tasks.filter(k => k.group === g.id).length} 題`) };
  if (t.of === 'wiring') return { what: `從「${t.data.nodes.find(n => n.id === t.data.start)!.label}」開始。每一種情況都要走到對的結束：`, list: t.data.cases.map(c => `${c.label} → ${t.data.nodes.find(n => n.id === c.end)!.label}`) };
  if (t.of === 'patterns') return { what: '每個需求都要處理對全部的例子，也不能超過限制。做得到的模式不只一種時，選要寫的指示最少的；一樣多就選 token 最少的：', list: t.needs.map(n => `${n.label}：${[`${n.data.cases.length} 個例子都要對`, ...n.limits?.seconds ? [`最慢的一件不超過 ${n.limits.seconds} 秒`] : [], ...n.limits?.tokens ? [`全部合起來不超過 ${n.limits.tokens.toLocaleString('en-US')} 個 token`] : []].join('，')}`) };
  if (t.of === 'plan') return { what: `下面 ${t.data.cases.length} 種情況合起來，最多用 ${t.tokens.toLocaleString('en-US')} 個 token、${t.seconds.toLocaleString('en-US')} 秒：`, list: t.data.cases.map(c => `${c.label}：${t.done.includes(c.id) ? '一定要做到' : '做不到沒關係'}`) };
  return { what: `下面 ${t.data.cases.length} 種情況合起來，最多用 ${t.tokens.toLocaleString('en-US')} 個 token：`, list: t.data.cases.map(c => `${c.label}：${t.done.includes(c.id) ? '一定要做到' : '做不到沒關係，但是要停下來'}`) };
}

/** AG-1: the answer form of an agent-explorer exercise; checked in the browser against the exercise's written answer. */
export function AgentExerciseBox({ exercise }: { exercise: AgentExercise }) {
  const id = useId(), [values, setValues] = useState<Record<string, string>>({}), [result, setResult] = useState<AgentResult>();
  const set = (k: string, v: string) => { setValues(old => ({ ...old, [k]: v })); setResult(undefined); };
  const menu = (key: string, options: readonly { value: string; label: string }[]) => <select id={`${id}-${key}`} className={styles.select} value={values[key] ?? ''} onChange={e => set(key, e.target.value)}>
    <option value="">請選擇</option>{options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</select>;
  const rows = exercise.kind === 'table' ? exercise.blanks.map(b => ({ id: b.id, label: b.label, field: b.options ? menu(b.id, b.options.map(o => ({ value: o, label: o })))
    : <input id={`${id}-${b.id}`} className={styles.answerInput} value={values[b.id] ?? ''} inputMode={typeof b.answer === 'number' ? 'decimal' : 'text'} spellCheck={false} autoCapitalize="off" autoComplete="off" onChange={e => set(b.id, e.target.value)}/> }))
    : exercise.kind === 'design' && exercise.task.of !== 'choice' ? designFields(exercise.task).map(f => ({ id: f.id, label: f.label, field: menu(f.id, f.options) }))
    : exercise.kind === 'classify' ? exercise.items.map(i => ({ id: i.id, label: i.text, field: menu(i.id, exercise.categories.map((c, k) => ({ value: String(k), label: c }))) })) : [];
  return <div className={activities.builder}>
    {exercise.kind === 'design' && <div className={base.muted}><p>{asked(exercise.task).what}</p><ul className={styles.ranking}>{asked(exercise.task).list.map(t => <li key={t}>{t}</li>)}</ul></div>}
    <HydrationGate>
    {exercise.kind === 'design' && exercise.task.of === 'choice' ? designFields(exercise.task).map(f => <fieldset key={f.id} className={styles.radios} data-column>
      <legend>{f.label}</legend>
      {f.options.map(o => <label key={o.value}><input type="radio" name={`${id}-${f.id}`} checked={values[f.id] === o.value} onChange={() => set(f.id, o.value)}/><Rich text={o.label}/></label>)}
    </fieldset>) : exercise.kind === 'choice' ? <fieldset className={styles.radios} data-column>
      <legend>選擇答案</legend>
      {exercise.options.map((o, i) => <label key={o}><input type="radio" name={`${id}-choice`} checked={values.choice === String(i)} onChange={() => set('choice', String(i))}/><Rich text={o}/></label>)}
    </fieldset> : <div className={styles.controls}>{rows.map(r => [<label key={`${r.id}-label`} htmlFor={`${id}-${r.id}`}><Rich text={r.label}/></label>, <div key={r.id}>{r.field}</div>])}</div>}
    {exercise.kind === 'table' && exercise.blanks.some(b => b.tolerance) && <p className={base.muted}>數字可以寫小數或百分比（例如 0.25 或 25%），容許題目說明的誤差。</p>}
    <div className={base.vizControls}>
      <button type="button" className={base.primaryButton} onClick={() => setResult(checkAgentAnswer(exercise, values))}><Check size={14} aria-hidden/>檢查答案</button>
      <button type="button" onClick={() => { setValues({}); setResult(undefined); }}><RotateCcw size={14} aria-hidden/>清除</button>
    </div>
    </HydrationGate>
    <div aria-live="polite">{result && <>
      <p className={activities.verdict} data-ok={result.ok}>{result.ok ? <><Check size={16} aria-hidden/>正確。</> : <><X size={16} aria-hidden/>還沒通過：</>}</p>
      {!result.ok && <ul className={activities.results}>{result.messages.map(m => <li key={m}>{m}</li>)}</ul>}
    </>}</div>
  </div>;
}
