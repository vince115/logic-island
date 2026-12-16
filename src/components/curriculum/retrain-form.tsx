import { Fragment } from 'react';
import { TRIGGER_KEYS, triggerLabels } from '@/lib/devops/retrain-check';
import type { RetrainingExplorer } from '@/lib/devops/types';
import styles from './devops-explorer.module.css';

/* OPS12, D7: what starts a training, shared by the timeline and the retrain-plan exercise; the fields hold the learner's text, read by retrain-check.ts. */
export function TriggerFields({ id, explorer, values, set, invalid, describedBy }: { id: string; explorer: RetrainingExplorer; values: Record<string, string>; set: (key: string, value: string) => void; invalid?: boolean; describedBy?: string }) {
  const labels = triggerLabels(explorer);
  return <>{TRIGGER_KEYS.map(k => <Fragment key={k}>
    <label htmlFor={`${id}-${k}`}>{labels[k]}</label>
    <input id={`${id}-${k}`} className={styles.input} value={values[k] ?? ''} inputMode={k === 'min' ? 'decimal' : 'numeric'} autoComplete="off" onChange={e => set(k, e.target.value)} aria-invalid={invalid || undefined} aria-describedby={invalid ? describedBy : undefined}/>
  </Fragment>)}</>;
}
