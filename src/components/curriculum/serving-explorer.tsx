'use client';

import { useMemo, useState } from 'react';
import { axisFor, shownNumber } from '@/lib/ml/chart';
import { outcome, type ServingExplorer, type ServingView } from '@/lib/ml/deploy';
import { arrivals, capacity } from '@/lib/ml/serving';
import { anchorAt, Choose, ExplorerFrame, Range, Seed, W } from './ml-parts';
import { Table } from './net-parts';
import base from './curriculum.module.css';
import styles from './ml-explorer.module.css';

/*
 * ENG-DL10 (docs/curriculum/DL6C_INTERPRET_SERVING_ENGINE.md §2.2): requests arrive one by one, and one worker answers them
 * in batches. The costs are numbers the lesson sets, and the page says so. src/lib/ml/serving.ts works out every time.
 */
const VIEW_LABEL: Record<ServingView, string> = { queue: '排隊與分批' };
const ROWS = 12, CHOSEN = ' ●', LATE = '來不及，排隊會一直變長';
interface Picks { cost: number; every: number; most: number; wait: number; seed: number; from: number }
const atFirst = (x: ServingExplorer): Picks => ({ cost: 0, every: x.everies[0], most: x.mosts[0], wait: x.waits[0], seed: x.seed, from: 0 });
/** What the lesson calls one request: 張 unless it says otherwise. */
const unitOf = (x: ServingExplorer) => x.unit ?? '張';
const ms = (v: number) => String(Math.round(v * 10) / 10);

export function ServingExplorerView({ explorer: x }: { explorer: ServingExplorer }) {
  const [view, setView] = useState<ServingView>(x.views[0]), [picks, setPicks] = useState(() => atFirst(x)), set = (some: Partial<Picks>) => setPicks(old => ({ ...old, ...some })), { every, most, wait, from } = picks, cost = x.costs[picks.cost], u = unitOf(x);
  const at = useMemo(() => arrivals(every, x.count, picks.seed), [every, x.count, picks.seed]), sizes = useMemo(() => [...x.mosts].sort((a, b) => a - b), [x]);
  const each = useMemo(() => sizes.map(size => { const rules = { fixed: cost.fixed, each: cost.each, most: size, wait }; return { size, most: capacity(rules), ...outcome(at, every, rules) }; }), [sizes, cost, wait, at, every]);
  const now = each[sizes.indexOf(most)], { measures: m, served } = now, numbers = (list: readonly number[], unit: string) => list.map(v => ({ id: String(v), label: `${shownNumber(v)} ${unit}` }));
  return <ExplorerFrame kind="serving" {...x} dataset={undefined} labels={VIEW_LABEL} view={view} setView={setView} restore={() => setPicks(atFirst(x))}>
    <p className={styles.illustrative}>時間都是課程設定的數字，不是在真的機器上量到的。每{x.unit ?? '張圖'}各自獨立到來，間隔用指數分布抽；同一個種子，來的時間永遠相同。</p>
    <div className={styles.controls}>
      {x.costs.length > 1 && <Choose label="算一批要多久" value={String(picks.cost)} options={x.costs.map((c, i) => ({ id: String(i), label: `${c.label}：${shownNumber(c.fixed)} + ${shownNumber(c.each)} × ${u}數（ms）` }))} set={v => set({ cost: Number(v) })}/>}
      {x.everies.length > 1 && <Choose label={`平均多久來一${u}`} value={String(every)} options={numbers(x.everies, 'ms')} set={v => set({ every: Number(v) })}/>}
      {x.mosts.length > 1 && <Choose label={`一批最多幾${u}`} value={String(most)} options={numbers(x.mosts, u)} set={v => set({ most: Number(v) })}/>}
      {x.waits.length > 1 && <Choose label={`第一${u}最多等多久`} value={String(wait)} options={x.waits.map(v => ({ id: String(v), label: v ? `${shownNumber(v)} ms` : '不等' }))} set={v => set({ wait: Number(v) })}/>}
      <Seed label="亂數種子" seed={picks.seed} set={seed => set({ seed })}/></div>
    <div className={styles.note} role="status" aria-live="polite">
      {now.late && <p><strong>{LATE}。</strong>平均每秒來 {ms(1000 / every)} {u}，每批都裝滿也只做得完 {ms(now.most)} {u}。下面的 p50、p95 只屬於這 {x.count} {u}，來得更多就會更大。</p>}
      <p>{x.count} {u}裡，一半在 <strong>{ms(m.p50)}</strong> ms 內得到答案（p50），95% 在 <strong>{ms(m.p95)}</strong> ms 內（p95）。每秒做完 <strong>{ms(m.second)}</strong> {u}，平均一批 <strong>{ms(m.size)}</strong> {u}。</p></div>
    <Times at={at} served={served} from={from} u={u}/>
    <ul className={styles.legend} aria-label="時間軸的圖例"><li><Key/>等待</li><li><Key work/>和同一批一起計算</li></ul>
    <div className={styles.controls}><Range label={`從第幾${u}看起`} shown={`第 ${from + 1} ${u}`} min={0} max={x.count - ROWS} value={from} set={v => set({ from: v })}/></div>
    <Table name="各種批次大小的比較" caption={`平均每 ${shownNumber(every)} ms 來一${u}，${wait ? `第一${u}最多等 ${shownNumber(wait)} ms` : '有空就做，不等'}（● 是現在選的）`} head={['一批最多', '每秒最多做完', 'p50（ms）', 'p95（ms）', `平均一批幾${u}`, '來得及嗎']} rows={each.map(e => [`${e.size} ${u}${e.size === most ? CHOSEN : ''}`, ms(e.most), ms(e.measures.p50), ms(e.measures.p95), ms(e.measures.size), e.late ? '來不及' : '來得及'])}/>
    <details className={base.details}><summary>時間軸的數字</summary><Table name={`時間軸上每一${u}的時間`} head={[`第幾${u}`, '到達（ms）', '開始算（ms）', '算完（ms）', '總共等了（ms）', `那一批幾${u}`]} rows={rowsOf(at, served, from).map(r => [`第 ${r.i + 1} ${u}`, ms(r.at), ms(r.start), ms(r.end), ms(r.late), `${r.size}`])}/></details>
  </ExplorerFrame>;
}
type Served = ReturnType<typeof outcome>['served'];
const rowsOf = (at: readonly number[], { batches, late }: Served, from: number) => Array.from({ length: ROWS }, (_, k) => { const i = from + k, b = batches.find(b => i < b.first + b.size)!; return { i, at: at[i], start: b.start, end: b.end, late: late[i], size: b.size }; });
const Key = ({ work }: { work?: boolean }) => <svg viewBox="0 0 26 14" width={26} height={14} aria-hidden>{work ? <rect x={1} y={2} width={24} height={10} style={{ fill: 'var(--ml-1)' }}/> : <line x1={1} x2={25} y1={7} y2={7} style={{ stroke: 'var(--ml-2)' }} strokeWidth={3}/>}</svg>;

/** A line for every request: thin while it waits, thick while its batch is worked out. */
function Times({ at, served, from, u }: { at: readonly number[]; served: Served; from: number; u: string }) {
  const rows = rowsOf(at, served, from), L = 44, T = 22, STEP = 17, B = T + ROWS * STEP, H = B + 36, axis = axisFor(rows[0].at, Math.max(...rows.map(r => r.end))), px = (v: number) => L + (v - axis.lo) / (axis.hi - axis.lo) * (W - 12 - L);
  return <svg className={styles.chart} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`第 ${from + 1} 到第 ${from + ROWS} ${u}的時間軸：最短的一${u}花了 ${ms(Math.min(...rows.map(r => r.late)))} ms，最長的花了 ${ms(Math.max(...rows.map(r => r.late)))} ms`}>
    {axis.ticks.map(t => <g key={t.value}><line x1={px(t.value)} x2={px(t.value)} y1={T} y2={B} className={styles.grid}/><text x={px(t.value)} y={B + 14} textAnchor={anchorAt(px(t.value), t.label)} className={styles.tick}>{t.label}</text></g>)}
    {rows.map((r, k) => { const y = T + (k + 0.5) * STEP; return <g key={r.i}><text x={L - 6} y={y + 4} textAnchor="end" className={styles.tick}>{r.i + 1}</text>
      <line x1={px(r.at)} x2={px(r.start)} y1={y} y2={y} style={{ stroke: 'var(--ml-2)' }} strokeWidth={3}/><circle cx={px(r.at)} cy={y} r={3} style={{ fill: 'var(--ml-2)' }}/><rect x={px(r.start)} y={y - 5} width={Math.max(1, px(r.end) - px(r.start))} height={10} style={{ fill: 'var(--ml-1)' }}/></g>; })}
    <text x={(L + W - 12) / 2} y={H - 5} textAnchor="middle" className={styles.name}>時間（ms）</text><text x={4} y={13} className={styles.name}>第幾{u}</text>
  </svg>;
}
