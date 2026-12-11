import type { ScheduleRun } from '@/lib/case/schedule';
import styles from './case-chart.module.css';

/*
 * CA6: a schedule's Gantt chart (SA0 §28), one row a task in the order the lesson lists them, without state: the
 * worked example draws it on the server (case-schedule.tsx) and the explorer redraws it (schedule-explorer.tsx). A task
 * on a critical path is a solid bar with ★ before its code; another is hatched, followed by a dashed line as long as its
 * total float. Never told apart by colour alone. The table beside it is its text version.
 */
const ROW = 28, TOP = 30, GAP = 8, WIDE = 12.5, NARROW = 7.5, PLOT = 520;
const STEPS = [1, 2, 5, 10, 20, 50, 100, 200, 500];
const textWidth = (s: string) => [...s].reduce((w, c) => w + (c.charCodeAt(0) < 0x2000 ? NARROW : WIDE), 0);

export function Gantt({ run, title, id }: { run: ScheduleRun; title: string; /** Distinct on the page, letters, digits, - and _ only. */ id: string }) {
  const labels = run.tasks.map(t => `${t.float ? '' : '★ '}${t.id} ${t.name}`);
  const left = Math.ceil(Math.max(...labels.map(textWidth))) + 2 * GAP, day = Math.min(36, PLOT / run.total);
  const step = STEPS.find(s => s * day >= 26) ?? 1000, right = left + run.total * day;
  const width = Math.ceil(right + 56), bottom = TOP + run.tasks.length * ROW, height = bottom + 12;
  const x = (d: number) => left + d * day;
  return <svg className={styles.chart} viewBox={`0 0 ${width} ${height}`} width={width} height={height} role="img" aria-label={`${title}的甘特圖（文字版是旁邊的表格）`}
    style={{ maxWidth: `${width}px`, minWidth: `${Math.min(width, Math.max(320, Math.round(width * 0.75)))}px` }}>
    <defs><pattern id={`${id}-slack`} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
      <rect width="6" height="6" className={styles.patternBack}/><line x1="0" y1="0" x2="0" y2="6" className={styles.patternInk}/></pattern></defs>
    {Array.from({ length: Math.floor(run.total / step) + 1 }, (_, i) => i * step).map(d => <g key={d}>
      <line x1={x(d)} x2={x(d)} y1={TOP - 4} y2={bottom} className={styles.grid}/>
      <text x={x(d)} y={TOP - 10} textAnchor="middle" className={styles.tick}>{d}</text>
    </g>)}
    <text x={right + 16} y={TOP - 10} className={styles.tick}>（天）</text>
    <line x1={left} x2={left} y1={TOP - 4} y2={bottom} className={styles.axis}/>
    <line x1={left} x2={right} y1={bottom} y2={bottom} className={styles.axis}/>
    {run.tasks.map((t, i) => {
      const y = TOP + i * ROW + 5, middle = y + 9;
      return <g key={t.id}>
        <text x={left - GAP} y={middle + 4} textAnchor="end" className={styles.label}>{labels[i]}</text>
        <rect x={x(t.es)} y={y} width={t.days * day} height={18} className={styles.bar} style={t.float ? { fill: `url(#${id}-slack)` } : undefined}/>
        {t.float > 0 && <><line x1={x(t.ef)} x2={x(t.lf)} y1={middle} y2={middle} className={styles.axis} strokeDasharray="4 3"/>
          <line x1={x(t.lf)} x2={x(t.lf)} y1={middle - 5} y2={middle + 5} className={styles.axis}/></>}
        <text x={x(t.lf) + 6} y={middle + 4} className={styles.value}>{t.days} 天</text>
      </g>;
    })}
  </svg>;
}
/** What the chart's marks mean, said under it. */
export const GANTT_KEY = '實心的長條與 ★ 是要徑上的工作；斜線的長條是有浮時的工作，後面的虛線是它可以延後的天數。';
