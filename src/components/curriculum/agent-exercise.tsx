'use client';

import { useId, useState } from 'react';
import { Check, RotateCcw, X } from 'lucide-react';
import { checkAgentAnswer, designFields, type AgentExercise, type AgentResult } from '@/lib/agent/lesson';
import { HydrationGate } from './hydration-gate';
import { Rich } from './rich';
import base from './curriculum.module.css';
import activities from './db-activities.module.css';
import styles from './llm-explorer.module.css';

/** AG-1: the answer form of an agent-explorer exercise; checked in the browser against the exercise's written answer. */
export function AgentExerciseBox({ exercise }: { exercise: AgentExercise }) {
  const id = useId(), [values, setValues] = useState<Record<string, string>>({}), [result, setResult] = useState<AgentResult>();
  const set = (k: string, v: string) => { setValues(old => ({ ...old, [k]: v })); setResult(undefined); };
  const menu = (key: string, options: readonly { value: string; label: string }[]) => <select id={`${id}-${key}`} className={styles.select} value={values[key] ?? ''} onChange={e => set(key, e.target.value)}>
    <option value="">請選擇</option>{options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</select>;
  const rows = exercise.kind === 'table' ? exercise.blanks.map(b => ({ id: b.id, label: b.label, field: b.options ? menu(b.id, b.options.map(o => ({ value: o, label: o })))
    : <input id={`${id}-${b.id}`} className={styles.answerInput} value={values[b.id] ?? ''} inputMode={typeof b.answer === 'number' ? 'decimal' : 'text'} spellCheck={false} autoCapitalize="off" autoComplete="off" onChange={e => set(b.id, e.target.value)}/> }))
    : exercise.kind === 'design' && exercise.task.of === 'output' ? designFields(exercise.task).map(f => ({ id: f.id, label: f.label, field: menu(f.id, f.options) }))
    : exercise.kind === 'classify' ? exercise.items.map(i => ({ id: i.id, label: i.text, field: menu(i.id, exercise.categories.map((c, k) => ({ value: String(k), label: c }))) })) : [];
  return <div className={activities.builder}>
    {exercise.kind === 'design' && <div className={base.muted}><p>{exercise.task.of === 'choice' ? `每個要求都要選到對的工具，名稱和說明合計最多 ${exercise.task.long} 個字：` : `下面的事都要做得到，一次最多 ${exercise.task.tokens.toLocaleString('en-US')} 個 token（找到 ${exercise.task.data.found} 筆）：`}</p>
      <ul>{(exercise.task.of === 'choice' ? exercise.task.data.requests : exercise.task.data.questions).map(r => <li key={r.id}>{r.text}</li>)}</ul></div>}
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
