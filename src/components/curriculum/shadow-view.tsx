'use client';

import { useId } from 'react';
import type { RolloutResult, RolloutScenario } from '@/lib/devops/rollout';
import { readShadow, type ShadowFieldValues } from '@/lib/devops/shadow-form';
import styles from './devops-explorer.module.css';

/*
 * OPS-ENGINES devops-explorer stage D2a, the screen (docs/curriculum/OPS5_ENGINES.md §4): the settings of a rollout's shadow
 * phase, and what the copies showed. Two parts for the rollout simulator, which keeps the fields' values and simulates;
 * it holds them only where the lesson's scenario has a shadow. The minutes of the shadow are a table of their own: the
 * simulator's per-minute table is wide already, and its columns would be empty outside the shadow.
 */
const n0 = (x: number) => x.toLocaleString('en-US');

export function ShadowFields({ fields, set, newer }: { fields: ShadowFieldValues; set: (f: ShadowFieldValues) => void; /** The new version's label. */ newer: string }) {
  const id = useId(), { issues } = readShadow(fields);
  const input = (k: 'percent' | 'minutes', label: string) => {
    const wrong = issues.some(i => i.field === k) || undefined;
    return <><label htmlFor={`${id}-${k}`}>{label}</label>
      <input id={`${id}-${k}`} className={styles.input} value={fields[k]} disabled={!fields.on} inputMode="numeric" autoComplete="off"
        aria-invalid={wrong} aria-describedby={wrong && `${id}-issues`} onChange={e => set({ ...fields, [k]: e.target.value })}/></>;
  };
  return <>
    <div className={styles.controls}>
      <label className={`${styles.check} ${styles.wide}`}><input type="checkbox" checked={fields.on} onChange={e => set({ ...fields, on: e.target.checked })}/>影子階段：正式部署之前，先複製一部分請求給 {newer}，它的回答不會送給使用者</label>
      {input('percent', '複製多少請求（%）')}{input('minutes', '觀察幾分鐘')}
    </div>
    {issues.length > 0 && <ul id={`${id}-issues`} className={styles.issues} role="alert">{issues.map(i => <li key={i.field}>{i.text}</li>)}</ul>}
  </>;
}

export function ShadowReport({ scenario: s, result }: { scenario: RolloutScenario; result: RolloutResult }) {
  if (!s.shadow) return null;
  const x = result.shadow, removed = x?.stoppedAt ?? (x && x.to + 1);
  const verdict = x && (!s.gate ? `沒有閘門，所以只有觀察：第 ${x.to + 1} 分鐘照樣開始正式部署。`
    : x.verdict === 'pass' ? `閘門通過：第 ${x.to + 1} 分鐘開始正式部署，影子階段的執行個體留下來繼續用。`
    : `${x.verdict === 'fail' ? '閘門未通過' : '請求太少，不足以判定，視同未通過'}：第 ${removed} 分鐘移除 ${s.to.label}，部署沒有開始。`);
  const copied = result.rows.filter(r => r.shadow);
  return <>
    <div className={styles.note} aria-live="polite" data-shadow={x?.verdict ?? 'running'}>{x ? <>
      <p>影子階段：第 {x.from}–{x.to} 分鐘複製了 {n0(x.requests)} 個請求給 {s.to.label}，其中 {n0(x.errors)} 個錯誤（{x.permille}‰），p95 {n0(x.p95Ms)} ms。{verdict}</p>
      <p>這段時間使用者收到的都是 {s.from.label} 的回答，{s.to.label} 的錯誤不會被看到。{x.dropped > 0 && `另有 ${n0(x.dropped)} 個複製的請求超過 ${s.to.label} 的承接量而遺失，使用者不受影響。`}</p>
    </> : <p>模擬的時間內，影子階段還沒有結束。</p>}</div>
    {copied.length > 0 && <div className={styles.tableWrap}><table className={styles.table}>
      <caption>影子階段每分鐘複製的請求</caption>
      <thead><tr>{['分鐘', `${s.to.label} 回答的複製請求`, '影子錯誤', '遺失的複製請求'].map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>
      <tbody>{copied.map(r => <tr key={r.minute}><th scope="row">{r.minute}</th><td>{n0(r.shadow!.requests)}</td><td>{n0(r.shadow!.errors)}</td><td>{n0(r.shadow!.dropped)}</td></tr>)}</tbody>
    </table></div>}
  </>;
}
