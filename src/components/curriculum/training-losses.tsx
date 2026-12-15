import { axisFor, logAxisFor, shownSmall } from '@/lib/ml/chart';
import { thinned } from '@/lib/ml/learn';
import { log10 } from '@/lib/ml/strict';
import { high, low, MARKERS, Plot, polyline } from './ml-parts';
import styles from './ml-explorer.module.css';

/* ENG-DL2, ENG-DL7, ENG-DL8, ENG-DL9: the loss curves of the training, transfer, checkpoint and clinic explorers. */
/** The loss at or below which the axis stops: smaller ones only stretch it. */
const FLOOR = 1e-4;
export const shownLoss = (v: number) => Number.isFinite(v) ? shownSmall(v) : '太大了';
/** Loss against passes, on a scale of powers of ten; one line strong, or each with a colour of its own. Another size with `yName`, as far up as `most`. */
export function Losses({ lines, epochs, label, yName = '平均損失（對數刻度）', most = 100 }: { lines: number[][]; epochs: number; label: string; yName?: string; most?: number }) {
  const seen = lines.flat().filter(Number.isFinite), floor = Math.max(FLOOR, low(seen)), y = logAxisFor(floor, Math.max(1, Math.min(most, high(seen))));
  return <Plot x={axisFor(0, epochs)} y={y} xName="看過幾輪資料" yName={yName} label={label}>{(px, py) => lines.map((losses, i) => {
    // Some 300 points a line: more cannot be told apart on a phone.
    const points = thinned(losses, 300).map(p => ({ x: p.x, y: Number.isFinite(p.y) ? log10(Math.max(p.y, floor)) : y.hi + 1 })), end = points[points.length - 1];
    return <g key={i}><polyline points={polyline(points, px, py)} className={styles.series} data-series={i}/><g className={styles.point} data-series={i}>{MARKERS[i](px(end.x), Math.max(-20, py(end.y)))}</g></g>;
  })}</Plot>;
}
