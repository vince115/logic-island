'use client';

import { useMemo, useState } from 'react';
import { shownNumber } from '@/lib/ml/chart';
import { columnOf, type MlDataset } from '@/lib/ml/data';
import { transferRows, type TransferExplorer, type TransferView } from '@/lib/ml/learn';
import { forward, saysOf } from '@/lib/ml/net';
import { mostRight, resultOf, transfer, WAYS, type LearningWay, type Way } from '@/lib/ml/transfer';
import { Choose, ExplorerFrame, Legend, Seed } from './ml-parts';
import { Cut, Table } from './net-parts';
import { Losses, shownLoss } from './training-losses';
import { RunButtons, useRuns } from './training-run';
import styles from './ml-explorer.module.css';

/*
 * ENG-DL7 (docs/curriculum/DL6A_TRANSFER_WINDOWS_ENGINE.md §2.1): a network learns an old task in the reader's browser,
 * and what it has learned is used in four ways on a few rows of a new one. No result is stored: src/lib/ml/transfer.ts.
 */
const VIEW_LABEL: Record<TransferView, string> = { ways: '比較四種做法', table: '舊任務的資料表' };
export const WAY_LABEL: Record<Way, string> = { asis: '直接沿用', scratch: '從零開始', frozen: '凍結骨幹', tune: '全部微調' };
const LEARNING: LearningWay[] = ['scratch', 'frozen', 'tune'], COARSE = 24;
interface Picks { task: number; size: number; tuneRate: number; seed: number }
const atFirst = (x: TransferExplorer): Picks => ({ task: 0, size: x.sizes[0], tuneRate: x.tuneRates[0], seed: x.spec.seed });

export function TransferExplorerView({ explorer: x, dataset: d }: { explorer: TransferExplorer; dataset: MlDataset }) {
  const [view, setView] = useState<TransferView>(x.views[0]), [picks, setPicks] = useState(() => atFirst(x)), [way, setWay] = useState<Way>('tune'), set = (some: Partial<Picks>) => setPicks(old => ({ ...old, ...some }));
  const options = (list: readonly number[], shown: (v: number) => string) => list.map(v => ({ id: String(v), label: shown(v) }));
  return <ExplorerFrame kind="transfer" {...x} dataset={d} labels={VIEW_LABEL} view={view} setView={setView} restore={() => { setPicks(atFirst(x)); setWay('tune'); }}>
    <div className={styles.controls}>
      {x.tasks.length > 1 && <Choose label="新任務" value={String(picks.task)} options={x.tasks.map((t, i) => ({ id: String(i), label: t.label }))} set={v => set({ task: Number(v) })}/>}
      {x.sizes.length > 1 && <Choose label="新任務有幾列可以學" value={String(picks.size)} options={options(x.sizes, v => `${v} 列`)} set={v => set({ size: Number(v) })}/>}
      {x.tuneRates.length > 1 && <Choose label="微調的學習率" value={String(picks.tuneRate)} options={options(x.tuneRates, String)} set={v => set({ tuneRate: Number(v) })}/>}
      <Seed label="亂數種子" seed={picks.seed} set={seed => set({ seed })}/></div>
    <Ways key={JSON.stringify(picks)} x={x} d={d} picks={picks} way={way} setWay={setWay}/>
  </ExplorerFrame>;
}

function Ways({ x, d, picks, way, setWay }: { x: TransferExplorer; d: MlDataset; picks: Picks; way: Way; setWay: (w: Way) => void }) {
  const { data } = x.tasks[picks.task], { spec } = x, rows = useMemo(() => transferRows(x, d, data, x.held, picks.size), [x, d, data, picks.size]), names = x.columns.map(c => columnOf(d, c).label);
  const run = useRuns(() => [transfer(names, { ...spec, tuneRate: picks.tuneRate, seed: picks.seed }, rows)]), [t] = run.list, results = WAYS.map(w => resultOf(t, w, rows)), n = rows.held.length, old = rows.source.length;
  const { before } = spec, done = t.backbone.losses.length - 1, curves = t.ways && LEARNING.map(w => t.ways![w]), chosen = results[WAYS.indexOf(way)], best = Math.max(...results.flatMap(r => r ? [r.heldRight] : [])), guess = mostRight(rows);
  // The rows learned from, then the validation rows as outlines.
  const points = useMemo(() => [...rows.learned, ...rows.held].map(r => ({ x: [r.x[0], r.x[1]] as [number, number], label: r.t[0] as 0 | 1 })), [rows]), hollow = useMemo(() => new Set(rows.held.map((_, i) => i + rows.learned.length)), [rows]);
  return <>
    <RunButtons {...run} some={done > 0}/>
    <p className={styles.note} role="status" aria-live={run.going ? 'off' : 'polite'}>{!t.ways ? <>先用 {old} 列舊任務的資料訓練骨幹：第 <strong>{done}</strong> 輪，共 {before.epochs} 輪。</> : !t.done ? <>骨幹練好了。現在用 {picks.size} 列新任務的資料，依序訓練三種做法。</>
      : <>{n} 列沒看過的新資料裡，對最多的是{WAYS.filter((_, i) => results[i]?.heldRight === best).map(w => `「${WAY_LABEL[w]}」`).join('、')}，<strong>{best}</strong> 列。不看輸入、一律猜比較多的那一類，也會對 <strong>{guess}</strong> 列。</>}</p>
    <Table name="四種做法的結果" caption={`新任務學 ${picks.size} 列，用另外 ${n} 列來看；舊任務有 ${old} 列`} head={['做法', '會學的參數', '骨幹移動了多遠', `新的 ${n} 列對了`, `舊的 ${old} 列對了`]}
      rows={[['一律猜多數', '—', '—', String(guess), '—'], ...WAYS.map((w, i) => { const r = results[i], ready = r && (w !== 'asis' || t.backbone.done), off = w !== 'asis' && t.ways?.[w].diverged; return [WAY_LABEL[w], ready ? String(r.learns) : '—', ready && r.moved !== undefined ? shownNumber(r.moved, 2) : '—', ready ? `${r.heldRight}${off ? '（發散了）' : ''}` : '還沒練', ready ? String(r.oldRight) : '—']; })]}/>
    {curves && <><Losses lines={curves.map(c => c.held)} epochs={spec.epochs} label={`新任務的驗證損失：${LEARNING.map((w, i) => `${WAY_LABEL[w]}從 ${shownLoss(curves[i].held[0])} 變成 ${shownLoss(curves[i].held[curves[i].held.length - 1])}`).join('，')}`}/>
      <Legend label="驗證損失的圖例" items={LEARNING.map((w, kind) => ({ name: WAY_LABEL[w], kind, line: true }))}/></>}
    <div className={styles.controls}><Choose label="看哪一種做法的答案" value={way} options={WAYS.map(w => ({ id: w, label: WAY_LABEL[w] }))} set={w => setWay(w as Way)}/></div>
    {chosen ? <Cut columns={x.columns} d={data} target={x.target} points={points} cells={run.going ? COARSE : undefined} says={at => saysOf(forward(chosen.net, at).output)} hollow={{ rows: hollow, name: '驗證資料' }} label={`「${WAY_LABEL[way]}」把平面切開的樣子；${n} 列驗證資料裡對了 ${chosen.heldRight} 列`}/>
      : <p className={styles.note}>骨幹練好之後，這裡會畫出「{WAY_LABEL[way]}」的答案。</p>}
  </>;
}
