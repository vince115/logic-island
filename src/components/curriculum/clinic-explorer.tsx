'use client';

import { useMemo, useState } from 'react';
import { examined, FIXES, JUMP, treated, visit, type Fix, type Visit } from '@/lib/ml/clinic';
import { columnOf, type MlDataset } from '@/lib/ml/data';
import { keptRows, type ClinicExplorer, type ClinicView } from '@/lib/ml/learn';
import { shownSmall } from '@/lib/ml/chart';
import { Choose, ExplorerFrame, Legend, Seed } from './ml-parts';
import { Table } from './net-parts';
import { Losses, shownLoss } from './training-losses';
import styles from './ml-explorer.module.css';

/*
 * ENG-DL9 (docs/curriculum/DL6B_PIPELINE_CLINIC_ENGINE.md §2.2): trainings with one thing wrong, for the reader to find out
 * which. The page never says what it is: neither in text, nor in a name, nor by the order of anything. Every curve is
 * worked out here by src/lib/ml/clinic.ts.
 */
const VIEW_LABEL: Record<ClinicView, string> = { curves: '看訓練紀錄', batch: '只練幾列', fix: '改一個地方', table: '資料表' };
interface Picks { patient: number; fix: Fix; seed: number }
const atFirst = (x: ClinicExplorer): Picks => ({ patient: 0, fix: FIXES[0], seed: x.spec.seed });

/** Numbers that were never scaled start with a loss in the hundreds or thousands; the charts reach as far. */
const FAR = 1e6;
export function ClinicExplorerView({ explorer: x, dataset: d }: { explorer: ClinicExplorer; dataset: MlDataset }) {
  const [view, setView] = useState<ClinicView>(x.views[0]), [picks, setPicks] = useState(() => atFirst(x)), set = (some: Partial<Picks>) => setPicks(old => ({ ...old, ...some }));
  const rows = useMemo(() => keptRows(x, d, x.held), [x, d]), names = useMemo(() => x.columns.map(c => columnOf(d, c).label), [x, d]), spec = useMemo(() => ({ ...x.spec, seed: picks.seed }), [x, picks.seed]), { name, ill } = x.patients[picks.patient];
  const fixes: Record<Fix, string> = { clear: '每一步先清掉梯度', rate: `學習率改成 ${x.spec.rate}`, scale: '輸入先縮放', draw: '重新抽初始權重', labels: '重新核對標籤', rows: `用 ${rows.learned.length} 列訓練` };
  const was = useMemo(() => visit(names, rows, spec, ill), [names, rows, spec, ill]), now = useMemo(() => view === 'fix' ? visit(names, rows, spec, treated(ill, picks.fix)) : undefined, [view, names, rows, spec, ill, picks.fix]);
  const few = useMemo(() => view === 'batch' ? examined(names, rows, spec, ill, x.test.rows, x.test.passes) : undefined, [view, names, rows, spec, ill, x.test]);
  const { epochs } = spec, neurons = spec.hidden.reduce((a, b) => a + b, 0), end = (v: Visit) => v.losses[epochs];
  const signs = (v: Visit) => [shownLoss(end(v)), shownLoss(v.held[epochs]), String(v.jumps), shownSmall(v.lengths[0]), shownSmall(v.lengths[epochs - 1]), `${v.still}／${neurons}`], SIGNS = ['訓練損失', '驗證損失', `上升超過 ${JUMP} 的次數`, '梯度長度：第 1 輪', `梯度長度：第 ${epochs} 輪`, '停住的神經元'];
  return <ExplorerFrame kind="clinic" {...x} dataset={d} labels={VIEW_LABEL} view={view} setView={setView} restore={() => setPicks(atFirst(x))}>
    <div className={styles.controls}><Choose label="看哪一個訓練" value={String(picks.patient)} options={x.patients.map((p, i) => ({ id: String(i), label: p.name }))} set={v => set({ patient: Number(v) })}/>
      {view === 'fix' && <Choose label="改哪一個地方" value={picks.fix} options={FIXES.map(f => ({ id: f, label: fixes[f] }))} set={v => set({ fix: v as Fix })}/>}<Seed label="亂數種子" seed={picks.seed} set={seed => set({ seed })}/></div>
    {view === 'curves' ? <>
      <p className={styles.note} role="status" aria-live="polite">「{name}」練了 {epochs} 輪：訓練損失從 {shownLoss(was.losses[0])} 變成 <strong>{shownLoss(end(was))}</strong>，驗證損失是 <strong>{shownLoss(was.held[epochs])}</strong>。</p>
      <Losses lines={[was.losses, was.held]} epochs={epochs} most={FAR} label={`「${name}」的損失：訓練從 ${shownLoss(was.losses[0])} 變成 ${shownLoss(end(was))}，驗證從 ${shownLoss(was.held[0])} 變成 ${shownLoss(was.held[epochs])}`}/>
      <Legend label="損失的圖例" items={[{ name: '訓練資料', kind: 0, line: true }, { name: '驗證資料', kind: 1, line: true }]}/>
      <Losses lines={[[was.lengths[0], ...was.lengths]]} epochs={epochs} yName="梯度長度（對數刻度）" most={FAR} label={`「${name}」每一輪平均的梯度長度：第 1 輪 ${shownSmall(was.lengths[0])}，第 ${epochs} 輪 ${shownSmall(was.lengths[epochs - 1])}`}/>
      <Table name="這個訓練的紀錄" caption="停住的神經元：對訓練用的每一列都給同樣答案。換一份資料，可能又會動。" head={['量什麼', '結果']} rows={signs(was).map((s, i) => [SIGNS[i], s])}/>
    </> : view === 'batch' ? few && <>
      <p className={styles.note} role="status" aria-live="polite">「{name}」的模型和訓練程式，只拿前 {x.test.rows} 列反覆練 {x.test.passes} 輪：這幾列的損失從 {shownLoss(few[0])} 變成 <strong>{shownLoss(few[x.test.passes])}</strong>。</p>
      <Losses lines={[few]} epochs={x.test.passes} most={FAR} label={`「${name}」只練 ${x.test.rows} 列的損失：從 ${shownLoss(few[0])} 變成 ${shownLoss(few[x.test.passes])}`}/>
    </> : now && <>
      <p className={styles.note} role="status" aria-live="polite">「{name}」{fixes[picks.fix]}之後：訓練損失 {shownLoss(end(was))} → <strong>{shownLoss(end(now))}</strong>，驗證損失 {shownLoss(was.held[epochs])} → <strong>{shownLoss(now.held[epochs])}</strong>。{same(was, now) && '每個數字都和原來一樣：問題不在這裡。'}</p>
      <Losses lines={[was.losses, now.losses]} epochs={epochs} most={FAR} label={`「${name}」的訓練損失：原來最後是 ${shownLoss(end(was))}，改了之後是 ${shownLoss(end(now))}`}/>
      <Legend label="訓練損失的圖例" items={[{ name: '原來', kind: 0, line: true }, { name: '改了之後', kind: 1, line: true }]}/>
      <Table name="改之前和改之後" head={['量什麼', '原來', '改了之後']} rows={signs(was).map((s, i) => [SIGNS[i], s, signs(now)[i]])}/>
    </>}
  </ExplorerFrame>;
}
const same = (a: Visit, b: Visit) => a.losses.every((v, i) => v === b.losses[i]);
