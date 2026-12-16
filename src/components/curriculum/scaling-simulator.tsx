'use client';

import { useId, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { MAX_QUEUE, simulateScaling, type ScalingResult, type ScalingRow } from '@/lib/devops/scaling';
import { readQueue, readRule, ruleText, scalingAnswer, scalingFor } from '@/lib/devops/scaling-check';
import type { ScalingExplorer } from '@/lib/devops/types';
import { LoadingGate } from './hydration-gate';
import { Rich } from './rich';
import { RuleFields } from './scaling-form';
import { StackedChart } from './stacked-chart';
import { Stepper } from './visualizations';
import base from './curriculum.module.css';
import styles from './devops-explorer.module.css';

/*
 * OPS08, devops-explorer stage D8 (docs/curriculum/OPS5_ENGINES.md §6): load, a queue and automatic scaling, simulated
 * again whenever a setting changes. Like the rollout simulator, each chart is an SVG with a title and a table that holds
 * the same numbers, and the minute stepper answers the arrow keys.
 */
const n0 = (x: number) => x.toLocaleString('en-US');
// The first three are what a phone shows before the table is scrolled.
const COLUMNS: [string, (t: ScalingResult['totals']) => string][] = [['拒絕', t => n0(t.rejected)], ['最久等', t => `${t.longestWait} 分鐘`], ['執行個體分鐘', t => n0(t.instanceMinutes)], ['尖峰台數', t => String(t.peakInstances)], ['最長佇列', t => n0(t.maxQueue)]];

function minuteText(r: ScalingRow, before: number): string {
  return `第 ${r.minute} 分鐘：就緒 ${r.ready} 台${r.starting ? `、啟動中 ${r.starting} 台` : ''}。收到 ${n0(r.arrivals)} 個新請求${before ? `，加上佇列裡的 ${n0(before)} 個，共 ${n0(r.pending)} 個要處理` : ''}；`
    + `處理了 ${n0(r.served)} 個，${n0(r.queue)} 個留在佇列，拒絕 ${n0(r.rejected)} 個。${r.utilization === undefined ? '沒有就緒的機器，所以沒有使用率' : `使用率 ${Math.round(r.utilization)}%`}。規則算出要 ${r.wanted} 台。`;
}

export function ScalingSimulatorView({ explorer }: { explorer: ScalingExplorer }) {
  const id = useId(), s0 = explorer.scenario, own = { ...scalingAnswer(s0), startSeconds: String(s0.startSeconds) };
  const [values, setValues] = useState<Record<string, string>>(own), [unlimited, setUnlimited] = useState(false), [minute, setMinute] = useState(0);
  const set = (k: string, v: string) => setValues(old => ({ ...old, [k]: v }));
  const { rule, messages } = readRule(values), queue = unlimited ? { queueMax: MAX_QUEUE, messages: [] } : readQueue(values.queueMax);
  const seconds = /^\d{1,4}$/.test(values.startSeconds.normalize('NFKC').trim()) ? Number(values.startSeconds.normalize('NFKC')) : NaN;
  const startIssue = seconds <= 3600 ? [] : ['啟動時間要填 0 到 3,600 的整數（秒）。'], issues = [...messages, ...queue.messages, ...startIssue];
  const wrong = (bad: boolean) => ({ 'aria-invalid': bad || undefined, 'aria-describedby': bad ? `${id}-issues` : undefined });
  // A few thousand whole-number operations: simulated on every render, as the rollout is.
  const run = (r: typeof rule) => r && !issues.length ? simulateScaling(scalingFor(s0, { rule: r, queueMax: queue.queueMax, startSeconds: seconds })) : undefined;
  const result = run(rule), row = result?.rows[minute], t = result?.totals;
  return <LoadingGate><div className={base.example} data-devops-explorer="scaling">
    <h3>{explorer.title}</h3>
    <p className={base.muted}><Rich text={explorer.description}/></p>
    <p className={styles.illustrative}>模擬值：流量、處理量與啟動時間是課程設定的，結果由固定的規則逐分鐘算出，不是任何服務的量測，也不是 Kubernetes 或雲端廠商的擴展器。被拒絕的請求不會再來：模擬沒有包含重試。</p>
    <p className={styles.facts}>一共 {s0.minutes} 分鐘，一開始有 {s0.initial} 台；每台每分鐘最多處理 {n0(s0.capacityRpm)} 個請求。使用率是處理的請求除以就緒的機器最多能處理的請求，相當於 GPU 有多忙，不是 CPU 的使用率。</p>
    <div className={styles.controls}>
      <RuleFields id={id} values={values} set={set} invalid={messages.length > 0} describedBy={`${id}-issues`}/>
      <label htmlFor={`${id}-queue`}>佇列上限（個，0 代表沒有佇列）</label>
      <input id={`${id}-queue`} className={styles.input} value={values.queueMax} disabled={unlimited} inputMode="numeric" autoComplete="off" onChange={e => set('queueMax', e.target.value)} {...wrong(queue.messages.length > 0)}/>
      <label className={`${styles.check} ${styles.wide}`}><input type="checkbox" checked={unlimited} onChange={e => setUnlimited(e.target.checked)}/>沒有上限</label>
      <label htmlFor={`${id}-start`}>啟動要幾秒</label>
      <input id={`${id}-start`} className={styles.input} value={values.startSeconds} inputMode="numeric" autoComplete="off" onChange={e => set('startSeconds', e.target.value)} {...wrong(startIssue.length > 0)}/>
    </div>
    <div className={base.vizControls}><button type="button" onClick={() => { setValues(own); setUnlimited(false); setMinute(0); }}><RotateCcw size={14} aria-hidden/>恢復課程的設定</button></div>
    {issues.length > 0 && <ul id={`${id}-issues`} className={styles.issues} role="alert">{issues.map(m => <li key={m}>{m}</li>)}</ul>}
    {result && row && t && <>
      <div aria-live="polite">
        <p className={styles.facts}><strong>{ruleText(rule!)}</strong>：{n0(t.arrivals)} 個請求處理了 {n0(t.served)} 個{t.waiting ? `，結束時還有 ${n0(t.waiting)} 個在排隊` : ''}。</p>
        <dl className={styles.metrics} aria-label="整段時間的總計">
          <div><dt>拒絕的請求</dt><dd>{n0(t.rejected)} 個<small>佇列滿了才拒絕</small></dd></div>
          <div><dt>最久等</dt><dd>{t.longestWait} 分鐘<small>只算有被處理的請求</small></dd></div>
          <div><dt>同時執行的尖峰</dt><dd>{t.peakInstances} 台<small>佇列最長 {n0(t.maxQueue)} 個</small></dd></div>
          <div><dt>執行個體分鐘</dt><dd>{n0(t.instanceMinutes)}<small>每分鐘執行中的台數加總，啟動中的也算，一樣要付費</small></dd></div>
        </dl>
      </div>
      {explorer.versus && <div className={styles.tableWrap}><table className={styles.table}>
        <caption>同樣的流量、佇列上限與啟動時間，換一種規則</caption>
        <thead><tr><th scope="col">規則</th>{COLUMNS.map(([h]) => <th key={h} scope="col">{h}</th>)}</tr></thead>
        <tbody>{[{ label: '你的設定', totals: t }, ...explorer.versus.map(v => ({ label: v.label, totals: run(v.rule)!.totals }))].map(x => <tr key={x.label}><th scope="row">{x.label}</th>{COLUMNS.map(([h, of]) => <td key={h}>{of(x.totals)}</td>)}</tr>)}</tbody>
      </table></div>}
      <p className={styles.chartTitle}>機器</p>
      <StackedChart title={`每分鐘執行中的機器（就緒與啟動中），最多 ${t.peakInstances} 台。數字見下方表格`} rows={result.rows} minute={minute} unit="台" max={t.peakInstances}
        segments={r => [{ value: r.ready, className: styles.to }, { value: r.starting, className: `${styles.to} ${styles.starting}` }]}/>
      <p className={styles.chartTitle}>請求</p>
      <StackedChart title={`每分鐘要處理的請求：處理、留在佇列與拒絕；共拒絕 ${n0(t.rejected)} 個。數字見下方表格`} rows={result.rows} minute={minute} unit="個請求" max={Math.max(...result.rows.map(r => r.pending))}
        segments={r => [{ value: r.served, className: styles.to }, { value: r.queue, className: styles.from }, { value: r.rejected, className: styles.dropped }]}/>
      <ul className={styles.legend}>
        <li><span className={`${styles.swatch} ${styles.to}`}/>就緒的機器、處理的請求</li>
        <li><span className={`${styles.swatch} ${styles.starting}`}/>啟動中（還不能處理請求）</li>
        <li><span className={`${styles.swatch} ${styles.from}`}/>留在佇列</li>
        <li><span className={`${styles.swatch} ${styles.dropped}`}/>拒絕</li>
      </ul>
      <Stepper at={minute} count={s0.minutes} set={setMinute} unit="分鐘" label={(m, count) => `第 ${m} 分鐘（共 ${count} 分鐘）`}/>
      <div className={styles.note} aria-live="polite"><p>{minuteText(row, result.rows[minute - 1]?.queue ?? 0)}</p></div>
      <details className={base.details}><summary>逐分鐘的表格（兩張圖的文字版）</summary>
        <div className={styles.tableWrap}><table className={styles.table}>
          <caption>每分鐘的機器、請求與佇列</caption>
          <thead><tr>{['分鐘', '就緒', '啟動中', '新請求', '處理', '佇列', '拒絕', '使用率', '要幾台'].map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>
          <tbody>{result.rows.map(r => <tr key={r.minute} data-current={r.minute === minute ? '' : undefined}><th scope="row">{r.minute}</th><td>{r.ready}</td><td>{r.starting}</td><td>{n0(r.arrivals)}</td><td>{n0(r.served)}</td><td>{n0(r.queue)}</td>
            <td data-bad={r.rejected ? '' : undefined}>{n0(r.rejected)}</td><td>{r.utilization === undefined ? '—' : `${Math.round(r.utilization)}%`}</td><td>{r.wanted}</td></tr>)}</tbody>
        </table></div>
      </details>
    </>}
  </div></LoadingGate>;
}
