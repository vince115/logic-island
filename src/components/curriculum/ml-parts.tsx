'use client';

import { useId, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { isSeed, MAX_SEED } from '@/lib/llm/prng';
import { place, shownNumber, type Axis } from '@/lib/ml/chart';
import { rowsOf, shownCell, type MlColumn, type MlDataset } from '@/lib/ml/data';
import type { Part } from '@/lib/ml/prep';
import { HydrationGate } from './hydration-gate';
import { Rich } from './rich';
import base from './curriculum.module.css';
import styles from './ml-explorer.module.css';

/* What the explorers (ME0 data, ME1 regression, ME2 classification) share: charts, controls and the table of rows. */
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

/** A name in the middle of a sentence: one in Latin letters stands between spaces, one in Chinese does not. */
export const within = (name: string) => /^[\x21-\x7e]/.test(name) ? ` ${name} ` : name;
export function Seed({ seed, set, label = '切分的亂數種子' }: { seed: number; set: (seed: number) => void; label?: string }) {
  const id = useId(), [text, setText] = useState(String(seed)), good = (t: string) => /^\d+$/.test(t.trim()) && isSeed(Number(t));
  return <div className={styles.control}><label htmlFor={id}>{label}</label>
    <input id={id} inputMode="numeric" value={text} aria-invalid={!good(text) || undefined} aria-describedby={good(text) ? undefined : `${id}-note`} onChange={e => { const t = e.target.value; setText(t); if (good(t)) set(Number(t)); }}/>
    {!good(text) && <span id={`${id}-note`} className={styles.warn}>種子要是 0 到 {MAX_SEED} 的整數；目前仍使用 {seed}。</span>}</div>;
}
export function Range({ label, shown, min, max, step = 1, value, set }: { label: string; shown: string; min: number; max: number; step?: number; value: number; set: (v: number) => void }) {
  const id = useId();
  return <div className={styles.control}><span><label htmlFor={id}>{label}</label>：<output htmlFor={id}>{shown}</output></span>
    <input id={id} type="range" min={min} max={max} step={step} value={value} aria-valuetext={shown} onChange={e => set(Number(e.target.value))}/></div>;
}

export const MARKERS = [
  (x: number, y: number) => <circle cx={x} cy={y} r={4.5}/>,
  (x: number, y: number) => <rect x={x - 4} y={y - 4} width={8} height={8}/>,
  (x: number, y: number) => <polygon points={`${x},${y - 5.5} ${x + 5},${y + 4} ${x - 5},${y + 4}`}/>,
  // ENG-ML7a: the silhouette view's clusters 4–6 (bars, so only their legend shows these).
  (x: number, y: number) => <polygon points={`${x},${y - 5.5} ${x + 5.5},${y} ${x},${y + 5.5} ${x - 5.5},${y}`}/>,
  (x: number, y: number) => <polygon points={`${x},${y + 5.5} ${x + 5},${y - 4} ${x - 5},${y - 4}`}/>,
  (x: number, y: number) => <path d={`M${x - 1.8} ${y - 5}h3.6v3.2h3.2v3.6h-3.2v3.2h-3.6v-3.2h-3.2v-3.6h3.2z`}/>,
];

export const percent = (p: number) => `${shownNumber(p * 100)}%`;
/** Shares offered, with the lesson's own one among them. */
export const shares = (list: number[], own: number) => [...new Set([...list, own])].sort((a, b) => a - b).map(s => ({ id: String(s), label: s ? percent(s) : '不切出' }));

const FIRST_ROWS = 10;
/** `fresh`: the ids of columns a feature set made, marked 新. */
export function TableView({ dataset, fresh = [] }: { dataset: MlDataset; fresh?: string[] }) {
  const [all, setAll] = useState(false), rows = rowsOf(dataset), shown = all ? rows : rows.slice(0, FIRST_ROWS);
  return <>
    <div className={styles.tableWrap} data-tall={all || undefined} tabIndex={0} role="region" aria-label={`${dataset.title}的資料表`}><table className={styles.table}>
      <caption>{all || rows.length <= FIRST_ROWS ? `全部 ${rows.length} 列` : `前 ${shown.length} 列，共 ${rows.length} 列`}</caption>
      <thead><tr><th scope="col">列</th>{dataset.columns.map(c => <th key={c.id} scope="col" data-fresh={fresh.includes(c.id) || undefined}>{named(c)}{fresh.includes(c.id) && <span className={styles.fresh}>新</span>}</th>)}</tr></thead>
      <tbody>{shown.map((row, i) => <tr key={i}><th scope="row">{i + 1}</th>{row.map((v, j) => <td key={j} data-missing={v === null || undefined} data-number={dataset.columns[j].type === 'number' || undefined}>{shownCell(dataset.columns[j], v)}</td>)}</tr>)}</tbody>
    </table></div>
    {rows.length > FIRST_ROWS && <div className={base.vizControls}><button type="button" onClick={() => setAll(!all)}>{all ? `只看前 ${FIRST_ROWS} 列` : `顯示全部 ${rows.length} 列`}</button></div>}
  </>;
}

/** Until React has attached, a press or a setting would be lost, so an explorer's controls wait; its charts and tables are already there to read. */
export const EXPLORER_LOADING = '圖與表格現在就能看；按鈕、滑桿與選單還在載入，載入完成才能操作。';
/** Every explorer's view buttons and open view (this frame's, and the data explorer's own): the controls off until hydrated. `bare`: there is nothing to operate, so nothing waits. */
export const ExplorerGate = ({ bare, children }: { bare?: boolean; children: React.ReactNode }) => bare ? children : <HydrationGate note={EXPLORER_LOADING}>{children}</HydrationGate>;
/** One view that has no controls of its own: a summary, or a table short enough to show whole. */
export const isBare = (dataset: MlDataset, views: readonly string[]) => views.length === 1 && (views[0] === 'summary' || views[0] === 'table' && rowsOf(dataset).length <= FIRST_ROWS);

/** An explorer around its open view: what it is, the data's note (ENG-DL1: if it has any data), the views, and a way back to the lesson's settings. */
export function ExplorerFrame<V extends string>({ kind, title, description, dataset, fresh, views, labels, view, setView, restore, children }:
  { kind: string; title: string; description: string; dataset?: MlDataset; fresh?: string[]; views: V[]; labels: Record<V, string>; view: V; setView: (v: V) => void; restore: () => void; children: React.ReactNode }) {
  const [restored, setRestored] = useState(0);
  return <div className={base.example} data-ml-explorer={kind}>
    <h3>{title}</h3>
    <p className={base.muted}><Rich text={description}/></p>
    {dataset && <p className={styles.illustrative}><strong>{dataset.title}</strong>：<Rich text={dataset.note}/>共 {rowsOf(dataset).length} 列、{dataset.columns.length} 欄。{ILLUSTRATIVE}</p>}
    <ExplorerGate>
      {views.length > 1 && <div className={styles.views} role="group" aria-label="檢視方式">
        {views.map(v => <button key={v} type="button" aria-pressed={v === view} onClick={() => setView(v)}>{labels[v]}</button>)}
      </div>}
      {view === 'table' && dataset ? <TableView dataset={dataset} fresh={fresh}/> : <div key={restored}>
        {children}
        <div className={base.vizControls}><button type="button" onClick={() => { restore(); setRestored(n => n + 1); }}><RotateCcw size={14} aria-hidden/>恢復預設設定</button></div>
      </div>}
    </ExplorerGate>
  </div>;
}

// ---- charts of an explorer -----------------------------------------------------------------------------------------
export const PART_LABEL: Record<Part, string> = { train: '訓練集', validation: '驗證集', test: '測試集' };
/** Colour, marker and dash of a part, everywhere. */
export const KIND: Record<Part, number> = { train: 0, test: 1, validation: 2 };
export const low = (xs: readonly number[]) => xs.reduce((a, b) => Math.min(a, b), Infinity), high = (xs: readonly number[]) => xs.reduce((a, b) => Math.max(a, b), -Infinity);
export type Place = (v: number) => number;
/** Axes, ticks and names; what is drawn inside is clipped to the plot (with room for a marker on its edge). */
export function Plot({ x, y, xName, yName, label, children }: { x: Axis; y: Axis; xName: string; yName: string; label: string; children: (px: Place, py: Place) => React.ReactNode }) {
  const H = 240, L = 50, R = W - 12, T = 22, B = H - 40, pad = 6, px: Place = v => place(x, v, L, R), py: Place = v => place(y, v, B, T);
  return <svg className={styles.chart} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}>
    {x.ticks.map(t => <g key={t.value}><line x1={px(t.value)} x2={px(t.value)} y1={T} y2={B} className={styles.grid}/><text x={px(t.value)} y={B + 16} textAnchor={anchorAt(px(t.value), t.label)} className={styles.tick}>{t.label}</text></g>)}
    {y.ticks.map(t => <g key={t.value}><line x1={L} x2={R} y1={py(t.value)} y2={py(t.value)} className={styles.grid}/><text x={L - 5} y={py(t.value) + 4} textAnchor="end" className={styles.tick}>{t.label}</text></g>)}
    <svg x={L - pad} y={T - pad} width={R - L + 2 * pad} height={B - T + 2 * pad} viewBox={`${L - pad} ${T - pad} ${R - L + 2 * pad} ${B - T + 2 * pad}`}>{children(px, py)}</svg>
    <text x={(L + R) / 2} y={H - 6} textAnchor="middle" className={styles.name}>{xName}</text><text x={4} y={13} className={styles.name}>{yName}</text>
  </svg>;
}
/** Far outside the plot is as good as any further, and keeps the markup short. */
export const near = (v: number) => Math.max(-2000, Math.min(2000, v));
export const polyline = (points: { x: number; y: number }[], px: Place, py: Place) => points.map(p => `${px(p.x)},${near(py(p.y))}`).join(' ');
export function Legend({ label, items }: { label: string; items: { name: string; kind: number; line?: boolean }[] }) {
  return <ul className={styles.legend} aria-label={label}>{items.map(i => <li key={i.name}><svg viewBox="0 0 26 14" width={26} height={14} aria-hidden>
    {i.line && <line x1={0} x2={26} y1={7} y2={7} className={styles.series} data-series={i.kind}/>}<g className={styles.point} data-series={i.kind}>{MARKERS[i.kind](13, 7)}</g></svg>{i.name}</li>)}</ul>;
}
