import { METRIC_TEXT, SCALING_FIELDS } from '@/lib/devops/scaling-check';
import { SCALING_METRICS } from '@/lib/devops/scaling';
import styles from './devops-explorer.module.css';

/* OPS08, D8: the controls of a scaling rule, shared by the simulator and the scaling-plan exercise; they hold the learner's text, read by scaling-check.ts. */
export function RuleFields({ id, values, set, invalid, describedBy }: { id: string; values: Record<string, string>; set: (key: string, value: string) => void; invalid?: boolean; describedBy?: string }) {
  const aria = { 'aria-invalid': invalid || undefined, 'aria-describedby': invalid ? describedBy : undefined } as const;
  const field = (k: 'target' | 'min' | 'max' | 'downAfter', label: string = SCALING_FIELDS[k]) => <>
    <label htmlFor={`${id}-${k}`}>{label}</label>
    <input id={`${id}-${k}`} className={styles.input} value={values[k] ?? ''} inputMode="numeric" autoComplete="off" onChange={e => set(k, e.target.value)} {...aria}/>
  </>;
  return <>
    <label htmlFor={`${id}-metric`}>{SCALING_FIELDS.metric}</label>
    <select id={`${id}-metric`} className={styles.select} value={values.metric ?? ''} onChange={e => set('metric', e.target.value)}>
      {!values.metric && <option value="">請選擇</option>}
      {SCALING_METRICS.map(m => <option key={m} value={m}>{METRIC_TEXT[m]}</option>)}
    </select>
    {field('target', '目標（每台幾個待處理的請求，或使用率幾 %）')}{field('min')}{field('max')}{field('downAfter')}
  </>;
}
