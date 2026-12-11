'use client';

import { useId, useState } from 'react';
import { shownNumber } from '@/lib/ml/chart';
import { rowsOf, shownCell, type MlColumn, type MlDataset } from '@/lib/ml/data';
import base from './curriculum.module.css';
import styles from './ml-explorer.module.css';

/* What the data explorer (ME0) and the regression explorer (ME1) share: charts' sizes, controls and the table of rows. */
export const ILLUSTRATIVE = '示意資料：由課程編寫或以固定種子產生，不是真實的人或店家。';
export const W = 320;
/** A tick label is centred on its tick, unless that would push it over the chart's edge. */
export const anchorAt = (x: number, label: string) => x + label.length * 3.6 > W ? 'end' : x < label.length * 3.6 ? 'start' : 'middle';
export const unitOf = (c: MlColumn) => c.type === 'number' && c.unit ? `（${c.unit}）` : '';
export const named = (c: MlColumn) => c.label + unitOf(c);

export function Choose({ label, value, options, set }: { label: string; value: string; options: { id: string; label: string }[]; set: (id: string) => void }) {
  const id = useId();
  return <div className={styles.control}><label htmlFor={id}>{label}</label>
    <select id={id} value={value} onChange={e => set(e.target.value)}>{options.map(o => <option key={o.id} value={o.id}>{o.label}</option>)}</select></div>;
}
export const asOptions = (columns: readonly MlColumn[]) => columns.map(c => ({ id: c.id, label: named(c) }));


export const MARKERS = [
  (x: number, y: number) => <circle cx={x} cy={y} r={4.5}/>,
  (x: number, y: number) => <rect x={x - 4} y={y - 4} width={8} height={8}/>,
  (x: number, y: number) => <polygon points={`${x},${y - 5.5} ${x + 5},${y + 4} ${x - 5},${y + 4}`}/>,
];

export const percent = (p: number) => `${shownNumber(p * 100)}%`;
/** Shares offered, with the lesson's own one among them. */
export const shares = (list: number[], own: number) => [...new Set([...list, own])].sort((a, b) => a - b).map(s => ({ id: String(s), label: s ? percent(s) : '不切出' }));

const FIRST_ROWS = 10;
export function TableView({ dataset }: { dataset: MlDataset }) {
  const [all, setAll] = useState(false), rows = rowsOf(dataset), shown = all ? rows : rows.slice(0, FIRST_ROWS);
  return <>
    <div className={styles.tableWrap} data-tall={all || undefined} tabIndex={0} role="region" aria-label={`${dataset.title}的資料表`}><table className={styles.table}>
      <caption>{all || rows.length <= FIRST_ROWS ? `全部 ${rows.length} 列` : `前 ${shown.length} 列，共 ${rows.length} 列`}</caption>
      <thead><tr><th scope="col">列</th>{dataset.columns.map(c => <th key={c.id} scope="col">{named(c)}</th>)}</tr></thead>
      <tbody>{shown.map((row, i) => <tr key={i}><th scope="row">{i + 1}</th>{row.map((v, j) => <td key={j} data-missing={v === null || undefined} data-number={dataset.columns[j].type === 'number' || undefined}>{shownCell(dataset.columns[j], v)}</td>)}</tr>)}</tbody>
    </table></div>
    {rows.length > FIRST_ROWS && <div className={base.vizControls}><button type="button" onClick={() => setAll(!all)}>{all ? `只看前 ${FIRST_ROWS} 列` : `顯示全部 ${rows.length} 列`}</button></div>}
  </>;
}
