'use client';

import { useMemo, useState } from 'react';
import { StepForward } from 'lucide-react';
import { shownNumber } from '@/lib/ml/chart';
import type { NormExplorer, NormView } from '@/lib/ml/learn';
import { afterBatches, byKept, normalized, spreadOf, type NormWay } from '@/lib/ml/norm';
import { Choose, ExplorerFrame, Range } from './ml-parts';
import { num, Table } from './net-parts';
import base from './curriculum.module.css';
import styles from './ml-explorer.module.css';

/*
 * ENG-DL4 (docs/curriculum/DL4A_TRAINING_LOOP_OPTIMIZERS.md §2.3): batch and layer normalization of a small table, and
 * what batch normalization keeps from batch to batch. Every number is worked out here by src/lib/ml/norm.ts.
 */
const VIEW_LABEL: Record<NormView, string> = { by: '沿著欄或沿著列', kept: '累積的平均' };
const WAY_LABEL: Record<NormWay, string> = { columns: '沿著欄（batch norm）', rows: '沿著列（layer norm）' };
/** Beside a value that differs from what the lesson's own table gives: a sign, not only a colour. */
const CHANGED = ' ●';

export function NormalizeExplorerView({ explorer: x }: { explorer: NormExplorer }) {
  const [view, setView] = useState<NormView>(x.views[0]);
  return <ExplorerFrame kind="normalize" {...x} dataset={undefined} labels={VIEW_LABEL} view={view} setView={setView} restore={() => {}}>
    {view === 'by' ? <ByView x={x}/> : <KeptView x={x} later={x.later!}/>}
  </ExplorerFrame>;
}

// ---- along the columns, or along the rows ---------------------------------------------------------------------------
function ByView({ x }: { x: NormExplorer }) {
  const own = useMemo(() => x.rows.map(r => r.values), [x]), [values, setValues] = useState(own), [way, setWay] = useState<NormWay>('columns'), [row, setRow] = useState(0), [column, setColumn] = useState(0), [scale, setScale] = useState(1), [shift, setShift] = useState(0);
  const now = useMemo(() => normalized(values, way, scale, shift), [values, way, scale, shift]), before = useMemo(() => normalized(own, way, scale, shift), [own, way, scale, shift]);
  const put = (v: number) => setValues(old => old.map((r, i) => i === row ? r.map((o, j) => j === column ? v : o) : r));
  // By the number shown: ε alone moves a value in the sixth decimal, which no reader sees.
  const moved = now.out.map((r, i) => r.map((v, j) => num(v) !== num(before.out[i][j]))), count = moved.flat().filter(Boolean).length, edited = values.some((r, i) => r.some((v, j) => v !== own[i][j]));
  const cells = (table: readonly (readonly number[])[], marks: (i: number, j: number) => boolean) => table.map((r, i) => [x.rows[i].label, ...r.map((v, j) => `${num(v)}${marks(i, j) ? CHANGED : ''}`)]);
  return <>
    <div className={styles.controls}>
      <Choose label="方向" value={way} options={(['columns', 'rows'] as const).map(id => ({ id, label: WAY_LABEL[id] }))} set={v => setWay(v as NormWay)}/>
      <Choose label="改哪一列" value={String(row)} options={x.rows.map((r, i) => ({ id: String(i), label: r.label }))} set={v => setRow(Number(v))}/>
      <Choose label="改哪一欄" value={String(column)} options={x.features.map((f, j) => ({ id: String(j), label: f }))} set={v => setColumn(Number(v))}/>
      <Range label="改成" shown={num(values[row][column])} {...x.range} value={values[row][column]} set={put}/>
      <Range label="縮放 γ" shown={num(scale)} min={0.5} max={3} step={0.5} value={scale} set={setScale}/><Range label="平移 β" shown={num(shift)} min={-2} max={2} step={0.5} value={shift} set={setShift}/></div>
    <Table name="原本的數字" head={['資料', ...x.features]} rows={cells(values, (i, j) => values[i][j] !== own[i][j])}/>
    <Table name={way === 'columns' ? '每一欄的平均與標準差' : '每一列的平均與標準差'} head={[way === 'columns' ? '欄' : '列', '平均', '變異數（除以 n）', '標準差']} rows={now.spreads.map((s, k) => [way === 'columns' ? x.features[k] : x.rows[k].label, num(s.mean), num(s.variance), num(Math.sqrt(s.variance))])}/>
    <Table name="標準化之後" head={['資料', ...x.features]} rows={cells(now.out, (i, j) => moved[i][j])}/>
    <p className={styles.note} role="status" aria-live="polite">{way === 'columns' ? '每一欄各自減掉自己的平均，再除以自己的標準差：同一欄的資料互相影響。' : '每一列各自減掉自己的平均，再除以自己的標準差：一筆資料只看自己。'}
      {edited ? <>和原本的表相比，標準化之後有 <strong>{count}</strong> 格不同（標 ●）。</> : '改一個數字，看標準化之後有哪幾格跟著變。'}</p>
  </>;
}

// ---- what is kept for later ----------------------------------------------------------------------------------------
function KeptView({ x, later }: { x: NormExplorer; later: NonNullable<NormExplorer['later']> }) {
  const [seen, setSeen] = useState(0), kept = useMemo(() => afterBatches(later.batches, seen), [later, seen]), last = seen ? later.batches[(seen - 1) % later.batches.length] : undefined, out = byKept(later.row, kept);
  return <>
    <div className={base.vizControls}>{[1, 10].map(n => <button key={n} type="button" disabled={seen >= later.times} onClick={() => setSeen(s => Math.min(later.times, s + n))}><StepForward size={14} aria-hidden/>再看 {n} 批</button>)}
      <button type="button" disabled={!seen} onClick={() => setSeen(0)}>從頭開始</button></div>
    <Table name="累積的平均與變異數" caption={`看過 ${seen} 批之後；每一批都把累積值的 0.9 倍，加上這一批的 0.1 倍`} head={['特徵', '這一批的平均', '累積的平均', '這一批的變異數（除以 n − 1）', '累積的變異數']}
      rows={x.features.map((f, j) => { const now = last && spreadOf(last.map(r => r[j]), 'n-1'); return [f, now ? num(now.mean) : '—', num(kept[j].mean), now ? num(now.variance) : '—', num(kept[j].variance)]; })}/>
    <Table name="推論時的一筆資料" head={['怎麼算', ...x.features]} rows={[['原本', ...later.row.map(num)], ['用累積值標準化', ...out.map(num)]]}/>
    <p className={styles.note} role="status" aria-live="polite">看過 <strong>{seen}</strong> 批。{seen ? '推論時只有一筆資料，也能用累積的平均與變異數標準化，答案不受同一批裡其他資料影響。' : '還沒看過資料：累積的平均是 0，變異數是 1，標準化等於什麼都沒做。'}{x.features[0]}從 {num(later.row[0])} 變成 <strong>{shownNumber(out[0], 2)}</strong>。</p>
  </>;
}
