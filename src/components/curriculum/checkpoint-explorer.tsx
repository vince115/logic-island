'use client';

import { useMemo, useState } from 'react';
import { accumulated, comparedWith, PARTS, rateAt, resumed, SHARES, type Kept, type Share } from '@/lib/ml/checkpoint';
import { columnOf, type MlDataset } from '@/lib/ml/data';
import { keptRows, shapeOfRows, type CheckpointExplorer, type CheckpointView } from '@/lib/ml/learn';
import { shownNumber, shownSmall } from '@/lib/ml/chart';
import { drawNet, meanGradient, type Example } from '@/lib/ml/train';
import { Choose, ExplorerFrame, Legend, percent, Seed } from './ml-parts';
import { Table } from './net-parts';
import { Losses, shownLoss } from './training-losses';
import styles from './ml-explorer.module.css';

/*
 * ENG-DL8 (docs/curriculum/DL6B_PIPELINE_CLINIC_ENGINE.md §2.1): a training stopped at the end of a pass and gone on with
 * from what was saved, beside the same one never stopped; and a batch's gradient worked out in parts. Both trainings take
 * a few milliseconds, so they are done at once: src/lib/ml/checkpoint.ts.
 */
const VIEW_LABEL: Record<CheckpointView, string> = { resume: '中斷再接著練', accumulate: '一批分成幾份', table: '資料表' };
export const PART_LABEL: Record<typeof PARTS[number], string> = { optim: '最佳化器的狀態（動量）', sched: '排程走到第幾輪', rng: '亂數的狀態' };
export const SHARE_LABEL: Record<Share, string> = { none: '只加起來', parts: '加起來，除以份數', rows: '每份依列數加權' };
interface Picks { cut: number; kept: Kept; seed: number; batch: number; size: number }
const atFirst = (x: CheckpointExplorer): Picks => ({ cut: x.cuts[0], kept: { optim: false, sched: false, rng: false }, seed: x.spec.seed, batch: x.parts?.batches[0] ?? 0, size: x.parts?.sizes[0] ?? 0 });
const options = (list: readonly number[], shown: (v: number) => string) => list.map(v => ({ id: String(v), label: shown(v) }));

export function CheckpointExplorerView({ explorer: x, dataset: d }: { explorer: CheckpointExplorer; dataset: MlDataset }) {
  const [view, setView] = useState<CheckpointView>(x.views[0]), [picks, setPicks] = useState(() => atFirst(x)), set = (some: Partial<Picks>) => setPicks(old => ({ ...old, ...some }));
  const rows = useMemo(() => keptRows(x, d, x.held), [x, d]), seed = <Seed label="亂數種子" seed={picks.seed} set={seed => set({ seed })}/>, props = { x, d, rows, picks };
  return <ExplorerFrame kind="checkpoint" {...x} dataset={d} labels={VIEW_LABEL} view={view} setView={setView} restore={() => setPicks(atFirst(x))}>
    {view === 'resume' ? <>
      <div className={styles.controls}>{x.cuts.length > 1 && <Choose label="練完第幾輪時中斷" value={String(picks.cut)} options={options(x.cuts, v => `第 ${v} 輪`)} set={v => set({ cut: Number(v) })}/>}{seed}</div>
      <fieldset className={styles.group}><legend>檢查點裡除了權重，還存了什麼</legend><div className={styles.controls}>{PARTS.map(p => <label key={p} className={styles.check}><input type="checkbox" checked={picks.kept[p]} onChange={e => set({ kept: { ...picks.kept, [p]: e.target.checked } })}/>{PART_LABEL[p]}</label>)}</div></fieldset>
      <Resume {...props}/>
    </> : <>
      <div className={styles.controls}><Choose label="一批有幾列" value={String(picks.batch)} options={options(x.parts!.batches, v => `${v} 列`)} set={v => set({ batch: Number(v) })}/><Choose label="一次最多算幾列" value={String(picks.size)} options={options(x.parts!.sizes, v => `${v} 列`)} set={v => set({ size: Number(v) })}/>{seed}</div>
      <Accumulate {...props}/>
    </>}
  </ExplorerFrame>;
}
interface ViewProps { x: CheckpointExplorer; d: MlDataset; rows: { learned: Example[]; held: Example[] }; picks: Picks }
const startOf = (x: CheckpointExplorer, d: MlDataset, seed: number) => drawNet(shapeOfRows(x.columns.map(c => columnOf(d, c).label), x.hidden, x.activation), 'xavier', seed);

function Resume({ x, d, rows, picks: { cut, kept: { optim, sched, rng }, seed } }: ViewProps) {
  const { epochs } = x.spec, r = useMemo(() => resumed(startOf(x, d, seed), rows, { ...x.spec, seed }, cut, { optim, sched, rng }), [x, d, rows, cut, optim, sched, rng, seed]);
  // The passes around the stop, then every fifth; the rate of a pass is the one its steps were taken at.
  const passes = [...new Set([cut, cut + 1, cut + 2, cut + 3, ...Array.from({ length: epochs }, (_, i) => i + 1).filter(p => p > cut && p % 5 === 0), epochs])].filter(p => p <= epochs).sort((a, b) => a - b);
  const again = (p: number) => rateAt(x.spec, p <= cut || sched ? p - 1 : p - 1 - cut);
  return <>
    <p className={styles.note} role="status" aria-live="polite">{r.first ? <>從第 <strong>{r.first}</strong> 輪起，接著練的結果和沒中斷的不同。練完 {epochs} 輪，權重最多差 <strong>{shownSmall(r.gap)}</strong>。</> : <>每一輪都和沒中斷的<strong>完全相同</strong>，最後的權重一個位元也不差。</>}{epochs} 輪之後的驗證損失：沒中斷 {shownLoss(r.whole[epochs])}，接著練 {shownLoss(r.again[epochs])}。</p>
    <Losses lines={[r.whole, r.again]} epochs={epochs} label={`驗證損失：沒中斷的從 ${shownLoss(r.whole[0])} 變成 ${shownLoss(r.whole[epochs])}；第 ${cut} 輪中斷後接著練的變成 ${shownLoss(r.again[epochs])}`}/>
    <Legend label="驗證損失的圖例" items={[{ name: '沒中斷', kind: 0, line: true }, { name: `第 ${cut} 輪中斷，再接著練`, kind: 1, line: true }]}/>
    <Table name="每一輪的學習率與驗證損失" head={['輪', '學習率：沒中斷', '學習率：接著練', '驗證損失：沒中斷', '驗證損失：接著練', '相同嗎']} rows={passes.map(p => [p === cut ? `${p}（中斷）` : String(p), String(rateAt(x.spec, p - 1)), String(again(p)), shownLoss(r.whole[p]), shownLoss(r.again[p]), r.whole[p] === r.again[p] ? '相同' : '不同'])}/>
  </>;
}

function Accumulate({ x, d, rows, picks: { batch: wanted, size, seed } }: ViewProps) {
  const { parts, ways } = useMemo(() => { const net = startOf(x, d, seed), batch = rows.learned.slice(0, wanted), whole = meanGradient(net, batch, 'entropy'); return { parts: Array.from({ length: Math.ceil(batch.length / size) }, (_, i) => Math.min(size, batch.length - i * size)), ways: SHARES.map(s => ({ share: s, ...comparedWith(whole, accumulated(net, batch, size, s)) })) }; }, [x, d, rows, wanted, size, seed]);
  // Adding up in another order errs by some 1e-16: that is no difference of the method.
  const same = (off: number) => off < 1e-9, right = ways.filter(w => same(w.off));
  return <>
    <p className={styles.note} role="status" aria-live="polite">{wanted} 列分成 <strong>{parts.length}</strong> 份：{parts.map(p => `${p} 列`).join('、')}。更新 1 次。和一次算完整批相同的做法：{right.map(w => `「${SHARE_LABEL[w.share]}」`).join('、')}。</p>
    <Table name="三種累積的做法" caption="和一次算完整批的梯度相比" head={['做法', '長度是幾倍', '差了多少']} rows={ways.map(w => [SHARE_LABEL[w.share], `${shownNumber(w.times, 3)} 倍`, same(w.off) ? '相同' : percent(w.off)])}/>
  </>;
}
