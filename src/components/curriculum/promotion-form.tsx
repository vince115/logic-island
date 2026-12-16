import type { Pipeline } from '@/lib/devops/pipeline';
import { MODE_TEXT, PROMOTION_FIELDS } from '@/lib/devops/pipeline-check';
import styles from './devops-explorer.module.css';

/* OPS09, D7: the fields of a promotion rule, for every exercise that sets one; they hold the learner's text, read by pipeline-check.ts. */
export function PromotionFields({ id, pipeline, values, set }: { id: string; pipeline: Pipeline; values: Record<string, string>; set: (key: string, value: string) => void }) {
  const other = pipeline.metrics.find(m => values.metric && m.id !== values.metric);
  const choice = (k: 'metric' | 'mode', options: [string, string][]) => <>
    <label htmlFor={`${id}-${k}`}>{PROMOTION_FIELDS[k]}</label>
    <select id={`${id}-${k}`} className={styles.select} value={values[k] ?? ''} onChange={e => set(k, e.target.value)}>{!values[k] && <option value="">請選擇</option>}{options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>
  </>;
  const field = (k: 'by' | 'floor', text: string) => <><label htmlFor={`${id}-${k}`}>{text}</label><input id={`${id}-${k}`} className={styles.input} value={values[k] ?? ''} inputMode="decimal" autoComplete="off" onChange={e => set(k, e.target.value)}/></>;
  return <>{choice('metric', pipeline.metrics.map(m => [m.id, m.label]))}{field('by', PROMOTION_FIELDS.by)}{field('floor', `${PROMOTION_FIELDS.floor}（${other ? `${other.label}，` : ''}%）`)}{choice('mode', Object.entries(MODE_TEXT))}</>;
}
