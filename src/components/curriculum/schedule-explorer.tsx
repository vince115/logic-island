'use client';

import { useId, useState } from 'react';
import { analyzeSchedule, pathText } from '@/lib/case/schedule';
import type { ScheduleTask } from '@/lib/case/types';
import { Gantt } from './gantt';
import { LoadingGate } from './hydration-gate';
import { columnWidth } from './column-width';
import styles from './curriculum.module.css';

/*
 * CA6: the explorer of a worked schedule (SA0 §6.7, §28), loaded lazily (case-lazy.tsx): change a task's days and
 * see the total, the critical path and every task's float. One labelled number field a task; an aria-live line says the
 * total, how it differs from the plan and the critical path. A field that is not a whole number of 1–90 days keeps the
 * plan's days and says so. The table beside the chart is the chart's text version. Exercises never depend on it.
 */
const MAX = 90;
const RIGHT: React.CSSProperties = { textAlign: 'right' };
const FIELD: React.CSSProperties = { fontSize: 16, minHeight: 44, width: '4.5rem', textAlign: 'right' };
const read = (text: string) => /^\d{1,2}$/.test(text.trim()) && Number(text) >= 1 && Number(text) <= MAX ? Number(text) : undefined;

export function ScheduleExplorer({ tasks, title }: { tasks: ScheduleTask[]; title: string }) {
  const id = useId(), [typed, setTyped] = useState<Record<string, string>>({});
  const text = (t: ScheduleTask) => typed[t.id] ?? String(t.days);
  const plan = analyzeSchedule(tasks), run = analyzeSchedule(tasks.map(t => ({ ...t, days: read(text(t)) ?? t.days })));
  const wrong = tasks.filter(t => read(text(t)) === undefined), more = run.total - plan.total;
  const line = `總工期 ${run.total} 天（${more > 0 ? `比原計畫多 ${more} 天` : more < 0 ? `比原計畫少 ${-more} 天` : '和原計畫一樣'}）；要徑：${run.critical.map(pathText).join('；')}。`
    + wrong.map(t => `「${t.id}」的天數要是 1 到 ${MAX} 的整數，先用原計畫的 ${t.days} 天計算。`).join('');
  return <LoadingGate><section className={styles.example} aria-labelledby={`${id}-h`}>
    <h4 id={`${id}-h`}>時程探索器：{title}</h4>
    <p className={styles.muted}>改變任何一個工作的天數，看總工期、要徑與浮時怎麼變。先猜一猜：哪些工作多花一天，專案就晚一天？</p>
    <p aria-live="polite">{line}</p>
    <div className={styles.tableWrap} role="region" aria-label={`${title}：可以改天數的時程表（可左右捲動）`} tabIndex={0}>
      <table className={styles.table}>
        <caption>改變天數之後的時程（★ 是要徑上的工作）</caption>
        <thead><tr><th scope="col" style={columnWidth(run.tasks.map(t => `★ ${t.id} ${t.name}`))}>工作</th>{['天數', '最早開始', '最早完成', '總浮時'].map(h => <th key={h} scope="col" style={columnWidth([h])}>{h}</th>)}</tr></thead>
        <tbody>{run.tasks.map((t, i) => <tr key={t.id}><th scope="row">{t.float ? '' : '★ '}{t.id} {t.name}</th>
          <td><input type="number" inputMode="numeric" min={1} max={MAX} step={1} style={FIELD} aria-label={`${t.id} ${t.name}的天數`} aria-invalid={wrong.includes(tasks[i]) || undefined}
            value={text(tasks[i])} onChange={e => { const { value } = e.target; setTyped(old => ({ ...old, [t.id]: value })); }}/></td>
          <td style={RIGHT}>{t.es}</td><td style={RIGHT}>{t.ef}</td><td style={RIGHT}>{t.float}</td></tr>)}</tbody>
      </table>
    </div>
    <div className={styles.vizControls}><button type="button" className={styles.secondaryButton} onClick={() => setTyped({})}>恢復原計畫</button></div>
    <div className={styles.tableWrap} role="region" aria-label={`${title}：改變天數之後的甘特圖（可左右捲動）`} tabIndex={0}>
      <Gantt run={run} title={`${title}：改變天數之後`} id={`gantt-${id.replace(/[^A-Za-z0-9_-]/g, '')}`}/>
    </div>
  </section></LoadingGate>;
}
