'use client';

import { useId, useMemo, useState } from 'react';
import { clockText, doraMetrics, durationText, failureStart, MINUTES_PER_DAY } from '@/lib/devops/history';
import type { HistoryExplorer } from '@/lib/devops/types';
import { Rich } from './rich';
import { LoadingGate } from './hydration-gate';
import base from './curriculum.module.css';
import styles from './devops-explorer.module.css';

/*
 * CICD-0 devops-explorer (docs/curriculum/CICD0_DEVOPS_CAPABILITY.md §8), D1: the deployment history with its DORA
 * metrics, computed in the browser from the lesson's data by src/lib/devops; there is no randomness, so the server render
 * and the browser agree. The chart is an SVG with a title and a table holding the same numbers.
 */

const ILLUSTRATIVE = '示意資料：由課程撰寫的教學模型，用來說明原理，不是任何真實團隊、服務或產品的數據。';

const HW = 600, HH = 120, HP = 16;

export function DeploymentHistoryView({ explorer }: { explorer: HistoryExplorer }) {
  const id = useId();
  const h = explorer.history;
  const m = useMemo(() => doraMetrics(h), [h]);
  const [selected, setSelected] = useState(0);
  const d = h.deployments[selected];
  const span = h.days * MINUTES_PER_DAY;
  const x = (minute: number) => HP + minute / span * (HW - 2 * HP);
  const every = Math.max(1, Math.ceil(h.days / 14));
  const leadOf = (c: number) => d.deployedAt - c;
  const mid = m.leadTimes.length % 2 ? [m.leadTimes.length >> 1] : [(m.leadTimes.length >> 1) - 1, m.leadTimes.length >> 1];
  return <LoadingGate><div className={base.example} data-devops-explorer="history">
    <h3>{explorer.title}</h3>
    <p className={base.muted}><Rich text={explorer.description}/></p>
    <p className={styles.illustrative}>{ILLUSTRATIVE}</p>
    <p className={styles.facts}>服務「{h.service}」在 {h.days} 天內的部署紀錄（時間從第 1 天 00:00 起算，單位是分鐘）。</p>
    <dl className={styles.metrics} aria-label="DORA 指標">
      <div><dt>部署頻率</dt><dd>每週 {(m.perWeekTenths / 10).toFixed(1)} 次<small>{m.deployments} 次 × 7 ÷ {h.days} 天；有部署的日子 {m.deployDays} 天</small></dd></div>
      <div><dt>變更前置時間（中位數）</dt><dd>{m.leadTimeMedian === undefined ? '—' : durationText(m.leadTimeMedian)}<small>{m.leadTimes.length} 個變更，從提交到上線</small></dd></div>
      <div><dt>變更失敗率</dt><dd>{m.changeFailPercent}%<small>{m.failed} 次造成故障 ÷ {m.deployments} 次部署</small></dd></div>
      <div><dt>失敗部署復原時間（中位數）</dt><dd>{m.recoveryMedian === undefined ? '—' : durationText(m.recoveryMedian)}<small>{m.failed ? `偵測時間中位數 ${durationText(m.detectMedian!)}` : '沒有失敗的部署'}</small></dd></div>
    </dl>
    <p className={styles.chartTitle}>部署時間軸</p>
    <svg className={styles.chart} viewBox={`0 0 ${HW} ${HH}`} role="img" aria-labelledby={`${id}-chart-title`}>
      <title id={`${id}-chart-title`}>{`部署時間軸：${h.days} 天內 ${m.deployments} 次部署，其中 ${m.failed} 次造成故障；選取的是 ${d.id}。逐筆資料見下方表格`}</title>
      {Array.from({ length: h.days + 1 }, (_, day) => <g key={day}>
        <line x1={x(day * MINUTES_PER_DAY)} x2={x(day * MINUTES_PER_DAY)} y1={20} y2={HH - 22} className={styles.grid}/>
        {day < h.days && day % every === 0 && <text x={x(day * MINUTES_PER_DAY) + 2} y={HH - 8} className={styles.tick}>{day + 1}</text>}
      </g>)}
      {d.commitAt.map((c, i) => <line key={i} x1={x(c)} y1={36} x2={x(d.deployedAt)} y2={58} className={styles.commit}/>)}
      {d.commitAt.map((c, i) => <circle key={`c${i}`} cx={x(c)} cy={36} r={3} className={styles.to}/>)}
      {h.deployments.map((dep, i) => <g key={dep.id} data-failed={dep.failure ? '' : undefined} data-selected={i === selected ? '' : undefined}>
        {dep.failure && <rect x={x(failureStart(dep))} y={72} width={Math.max(2, x(dep.failure.restoredAt) - x(failureStart(dep)))} height={8} className={styles.failure}/>}
        {dep.failure ? <rect x={x(dep.deployedAt) - 5} y={53} width={10} height={10} className={styles.deploy}/> : <circle cx={x(dep.deployedAt)} cy={58} r={5} className={styles.deploy}/>}
      </g>)}
    </svg>
    <ul className={styles.legend}>
      <li><span className={`${styles.swatch} ${styles.to}`}/>部署（圓點）與選取部署的變更（線的起點是提交時間）</li>
      <li><span className={`${styles.swatch} ${styles.dropped}`}/>造成故障的部署（方塊）與故障持續的時間（橫條）</li>
      <li>橫軸：第幾天</li>
    </ul>
    <div className={styles.controls}>
      <label htmlFor={`${id}-sel`}>選擇一次部署</label>
      <select id={`${id}-sel`} className={styles.select} value={selected} onChange={e => setSelected(Number(e.target.value))}>
        {h.deployments.map((dep, i) => <option key={dep.id} value={i}>{dep.id}（{clockText(dep.deployedAt)}{dep.failure ? '，造成故障' : ''}）</option>)}
      </select>
    </div>
    <div className={styles.note} aria-live="polite">
      <p>部署 {d.id} 在{clockText(d.deployedAt)}上線，包含 {d.commitAt.length} 個變更，前置時間 {d.commitAt.map(c => durationText(leadOf(c))).join('、')}。</p>
      <p>{d.failure ? `造成故障：${clockText(failureStart(d))}開始，${durationText(d.failure.detectedAt - failureStart(d))}後偵測到，${durationText(d.failure.restoredAt - failureStart(d))}後恢復服務。` : '沒有造成故障。'}</p>
    </div>
    {m.leadTimes.length > 0 && <p className={styles.sorted}>前置時間由小到大（分鐘）：{m.leadTimes.map((t, i) => <span key={i}>{i ? '、' : ''}{mid.includes(i) ? <mark>{t}</mark> : t}</span>)}；
      {mid.length === 1 ? `共 ${m.leadTimes.length} 個，正中間的是中位數 ${m.leadTimeMedian}。` : `共 ${m.leadTimes.length} 個（偶數），中位數是中間兩個的平均，四捨五入到整數分鐘：${m.leadTimeMedian}。`}</p>}
    <div className={styles.tableWrap}><table className={styles.table}>
      <caption>部署紀錄（時間軸的文字版）</caption>
      <thead><tr><th scope="col">部署</th><th scope="col">上線時間</th><th scope="col">變更數</th><th scope="col">各變更的前置時間（分鐘）</th><th scope="col">結果</th><th scope="col">偵測（分鐘）</th><th scope="col">復原（分鐘）</th></tr></thead>
      <tbody>{h.deployments.map((dep, i) => <tr key={dep.id} data-current={i === selected ? '' : undefined}>
        <th scope="row">{dep.id}</th><td>{clockText(dep.deployedAt)}</td><td>{dep.commitAt.length}</td><td>{dep.commitAt.map(c => dep.deployedAt - c).join('、')}</td>
        <td data-bad={dep.failure ? '' : undefined}>{dep.failure ? '造成故障' : '正常'}</td>
        <td>{dep.failure ? dep.failure.detectedAt - failureStart(dep) : '—'}</td><td>{dep.failure ? dep.failure.restoredAt - failureStart(dep) : '—'}</td>
      </tr>)}</tbody>
    </table></div>
  </div></LoadingGate>;
}
