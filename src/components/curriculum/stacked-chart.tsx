import { useId } from 'react';
import styles from './devops-explorer.module.css';

/* The devops-explorer's bars, minute by minute: the rollout simulator's (D2), and the scaling simulator's (D8) since OPS08. */
const n0 = (x: number) => x.toLocaleString('en-US');

const CW = 600, CH = 120, PL = 34, PR = 8, PT = 8, PB = 18;
type Segment = { value: number; className: string };
/** One stacked bar per minute; the selected minute is shaded. */
export function StackedChart<R extends { minute: number }>({ title, rows, max, segments, minute, target, unit }: {
  title: string; rows: R[]; max: number; segments: (r: R) => Segment[]; minute: number; target?: number; unit: string;
}) {
  const id = useId();
  const w = (CW - PL - PR) / rows.length, top = Math.max(1, max);
  const y = (v: number) => CH - PB - v / top * (CH - PT - PB);
  const every = Math.max(1, Math.ceil(rows.length / 12));
  return <svg className={styles.chart} viewBox={`0 0 ${CW} ${CH}`} role="img" aria-labelledby={`${id}-t`}>
    <title id={`${id}-t`}>{title}</title>
    <rect x={PL + minute * w} y={PT} width={w} height={CH - PT - PB} className={styles.cursor}/>
    <line x1={PL} x2={CW - PR} y1={y(0)} y2={y(0)} className={styles.grid}/>
    <text x={PL - 4} y={y(0) + 3} textAnchor="end" className={styles.tick}>0</text>
    <text x={PL - 4} y={y(top) + 8} textAnchor="end" className={styles.tick}>{n0(top)}</text>
    {target !== undefined && target !== top && <><line x1={PL} x2={CW - PR} y1={y(target)} y2={y(target)} className={styles.target}/>
      <text x={PL - 4} y={y(target) + 3} textAnchor="end" className={styles.tick}>{n0(target)}</text></>}
    {rows.map(r => {
      let at = 0;
      return <g key={r.minute}>{segments(r).filter(s => s.value > 0).map((s, i) => {
        const y0 = y(at + s.value), hgt = y(at) - y0;
        at += s.value;
        return <rect key={i} x={PL + r.minute * w + 0.5} y={y0} width={Math.max(0.5, w - 1)} height={hgt} className={s.className}/>;
      })}</g>;
    })}
    {rows.filter(r => r.minute % every === 0).map(r => <text key={r.minute} x={PL + r.minute * w + w / 2} y={CH - 5} textAnchor="middle" className={styles.tick}>{r.minute}</text>)}
    <desc>{`縱軸單位：${unit}；橫軸：第幾分鐘`}</desc>
  </svg>;
}
