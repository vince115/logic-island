import { ALERT_OPS } from '@/lib/devops/alerts';
import { DRIFT_RULE_FIELDS as F, sourcesOf } from '@/lib/devops/drift-check';
import type { DriftScenario } from '@/lib/devops/drift';
import styles from './devops-explorer.module.css';

/* OPS14, D9: a rule on a distance or on the score, shared by the explorer and the alert-rule exercise; the fields hold the learner's text, read by drift-check.ts. */
const OP_TEXT: Record<string, string> = { '>': '> 大於', '>=': '>= 大於或等於', '<': '< 小於', '<=': '<= 小於或等於' };
export function DriftRuleFields({ id, scenario, values, set, invalid, describedBy }: { id: string; scenario: DriftScenario; values: Record<string, string>; set: (key: string, value: string) => void; invalid?: boolean; describedBy?: string }) {
  const aria = { 'aria-invalid': invalid || undefined, 'aria-describedby': invalid ? describedBy : undefined };
  const choice = (k: 'series' | 'op', options: [string, string][]) => <><label htmlFor={`${id}-${k}`}>{F[k]}</label>
    <select id={`${id}-${k}`} className={styles.select} value={values[k] ?? ''} onChange={e => set(k, e.target.value)} {...aria}><option value="">（請選擇）</option>{options.map(([v, text]) => <option key={v} value={v}>{text}</option>)}</select></>;
  const typed = (k: 'threshold' | 'for', label: string) => <><label htmlFor={`${id}-${k}`}>{label}</label>
    <input id={`${id}-${k}`} className={styles.input} value={values[k] ?? ''} inputMode={k === 'for' ? 'numeric' : 'decimal'} spellCheck={false} autoComplete="off" onChange={e => set(k, e.target.value)} {...aria}/></>;
  return <div className={styles.controls}>
    {choice('series', sourcesOf(scenario).map(s => [s.id, s.label]))}{choice('op', ALERT_OPS.map(o => [o, OP_TEXT[o]]))}
    {typed('threshold', `${F.threshold}（${scenario.labels ? 'PSI 例如 0.05，正確率例如 70' : '例如 0.05'}）`)}{typed('for', `${F.for}（0 是立刻）`)}
  </div>;
}
