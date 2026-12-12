'use client';

import { useId, useState } from 'react';
import { Check, RotateCcw, X } from 'lucide-react';
import { blanksOf, checkMlAnswer, shapeOf, type MlExercise, type MlResult } from '@/lib/ml/lesson';
import { HydrationGate } from './hydration-gate';
import { Rich } from './rich';
import base from './curriculum.module.css';
import activities from './db-activities.module.css';
import styles from './ml-explorer.module.css';

/** ENG-ML1a: the answer form of an ml-explorer exercise; checked in the browser against the exercise's written answer. */
export function MlExerciseBox({ exercise }: { exercise: MlExercise }) {
  const id = useId();
  const [values, setValues] = useState<Record<string, string>>({});
  const [result, setResult] = useState<MlResult>();
  const set = (k: string, v: string) => { setValues(old => ({ ...old, [k]: v })); setResult(undefined); };
  const input = (key: string, numeric: boolean) => <input id={`${id}-${key}`} className={styles.answer} value={values[key] ?? ''}
    inputMode={numeric ? 'decimal' : 'text'} spellCheck={false} autoCapitalize="off" autoComplete="off" onChange={e => set(key, e.target.value)}/>;
  const blanks = blanksOf(exercise), numeric = blanks.some(b => typeof b.answer === 'number'), sets = blanks.some(b => shapeOf(b.query) === 'set');
  return <div className={activities.builder}>
    <HydrationGate>
    {exercise.kind === 'choice' && <fieldset className={styles.options}>
      <legend>選擇答案</legend>
      {exercise.options.map((o, i) => <label key={o}><input type="radio" name={`${id}-choice`} checked={values.choice === String(i)} onChange={() => set('choice', String(i))}/><span><Rich text={o}/></span></label>)}
    </fieldset>}
    {exercise.kind === 'value' && <div className={styles.item}><label htmlFor={`${id}-value`}><Rich text={exercise.blank.label}/></label>{input('value', numeric)}</div>}
    {exercise.kind === 'table' && blanks.map(b => <div key={b.id} className={styles.item}><label htmlFor={`${id}-${b.id}`}><Rich text={b.label}/></label>{input(b.id, typeof b.answer === 'number')}</div>)}
    {exercise.kind === 'classify' && exercise.items.map(i => <div key={i.id} className={styles.item}>
      <label htmlFor={`${id}-${i.id}`}><Rich text={i.text}/></label>
      <select id={`${id}-${i.id}`} className={styles.answer} value={values[i.id] ?? ''} onChange={e => set(i.id, e.target.value)}>
        <option value="">請選擇</option>{exercise.categories.map((c, k) => <option key={c} value={k}>{c}</option>)}
      </select></div>)}
    {numeric && <p className={base.muted}>數字可以寫小數或百分比（例如 0.25 或 25%），容許題目說明的誤差。</p>}
    {sets && <p className={base.muted}>有好幾項時用空白或頓號分開，順序不限；一項都沒有時寫「無」。</p>}
    <div className={base.vizControls}>
      <button type="button" className={base.primaryButton} onClick={() => setResult(checkMlAnswer(exercise, values))}><Check size={14} aria-hidden/>檢查答案</button>
      <button type="button" onClick={() => { setValues({}); setResult(undefined); }}><RotateCcw size={14} aria-hidden/>清除</button>
    </div>
    </HydrationGate>
    <div aria-live="polite">{result && <>
      <p className={activities.verdict} data-ok={result.ok}>{result.ok ? <><Check size={16} aria-hidden/>正確。</> : <><X size={16} aria-hidden/>還沒通過：</>}</p>
      {!result.ok && <ul className={activities.results}>{result.messages.map(m => <li key={m}>{m}</li>)}</ul>}
    </>}</div>
  </div>;
}
