'use client';

import { useState } from 'react';
import { axisFor, logAxisFor, shownSmall } from '@/lib/ml/chart';
import { inputSlopes, unrolled, type GateName } from '@/lib/ml/recurrent';
import { fadeInputs, gatesOf, type RecurrentExplorer, type RecurrentView } from '@/lib/ml/sequential';
import { log10 } from '@/lib/ml/strict';
import { Choose, ExplorerFrame, high, Legend, low, MARKERS, Plot, polyline } from './ml-parts';
import { factor, num, Table } from './net-parts';
import styles from './ml-explorer.module.css';

/*
 * ENG-DL6 (docs/curriculum/DL5B_SEQUENCE_ATTENTION_ENGINE.md §2.1): a cell that remembers one number, step by step, and
 * how much its last state still depends on each input. src/lib/ml/recurrent.ts works out every number from the weights.
 */
const VIEW_LABEL: Record<RecurrentView, string> = { steps: '一步一步算', fade: '還記得多少' };
const GATE_LABEL: Record<GateName, string> = { forget: '遺忘門', input: '輸入門', output: '輸出門', update: '更新門', reset: '重設門' };
const options = (labels: readonly string[]) => labels.map((label, i) => ({ id: String(i), label }));

export function RecurrentExplorerView({ explorer: x }: { explorer: RecurrentExplorer }) {
  const [view, setView] = useState<RecurrentView>(x.views[0]);
  return <ExplorerFrame kind="recurrent" {...x} dataset={undefined} labels={VIEW_LABEL} view={view} setView={setView} restore={() => {}}>
    {view === 'steps' ? <StepsView x={x}/> : <FadeView x={x} fade={x.fade!}/>}
  </ExplorerFrame>;
}

function StepsView({ x }: { x: RecurrentExplorer }) {
  const [at, setAt] = useState(0), [sequence, setSequence] = useState(0), [step, setStep] = useState(0);
  const { label, cell } = x.cells[at], { inputs } = x.sequences[sequence], runs = unrolled(cell, inputs), n = Math.min(step, inputs.length - 1), run = runs[n], gates = gatesOf(cell), gate = (name: GateName) => num(run.gates[name]!);
  const candidate = num(run.candidate), before = num(run.before.h);
  return <>
    <div className={styles.controls}>
      {x.cells.length > 1 && <Choose label="哪一種單元" value={String(at)} options={options(x.cells.map(c => c.label))} set={v => setAt(Number(v))}/>}
      {x.sequences.length > 1 && <Choose label="輸入的序列" value={String(sequence)} options={options(x.sequences.map(s => s.label))} set={v => setSequence(Number(v))}/>}
      <Choose label="看哪一步" value={String(n)} options={options(inputs.map((_, i) => `第 ${i + 1} 步`))} set={v => setStep(Number(v))}/></div>
    <Table name="每一步" caption={`${label}：每一步的狀態（● 是選的那一步，開始之前都是 0）`} head={['步', '輸入', ...gates.map(g => GATE_LABEL[g]), ...cell.kind === 'rnn' ? [] : ['候選值'], ...cell.kind === 'lstm' ? ['記憶'] : [], '狀態']}
      rows={runs.map((r, i) => [`第 ${i + 1} 步${i === n ? ' ●' : ''}`, num(r.input), ...gates.map(g => num(r.gates[g]!)), ...cell.kind === 'rnn' ? [] : [num(r.candidate)], ...cell.kind === 'lstm' ? [num(r.c)] : [], num(r.h)])}/>
    <p className={styles.note} role="status" aria-live="polite">第 {n + 1} 步：{cell.kind === 'rnn' ? <>tanh({factor(cell.state.x)} × {factor(run.input)} + {factor(cell.state.h)} × {factor(run.before.h)} + {factor(cell.state.b)}) = <strong>{num(run.h)}</strong>。前一步的狀態是 {before}。</>
      : cell.kind === 'lstm' ? <>記憶 = 遺忘門 {gate('forget')} × 舊的記憶 {factor(run.before.c)} + 輸入門 {gate('input')} × 候選值 {factor(run.candidate)} = <strong>{num(run.c)}</strong>。狀態 = 輸出門 {gate('output')} × tanh({num(run.c)}) = <strong>{num(run.h)}</strong>。</>
      : <>狀態 = 更新門 {gate('update')} × 舊的狀態 {factor(run.before.h)} + (1 − {gate('update')}) × 候選值 {factor(run.candidate)} = <strong>{num(run.h)}</strong>。{n > 0 && `重設門 ${gate('reset')} 決定算候選值 ${candidate} 時看多少舊的狀態。`}</>}</p>
  </>;
}

function FadeView({ x, fade }: { x: RecurrentExplorer; fade: NonNullable<RecurrentExplorer['fade']> }) {
  const [length, setLength] = useState(fade.lengths[0]), inputs = fadeInputs(fade, length), sizes = x.cells.map(c => inputSlopes(c.cell, inputs).map(Math.abs));
  const every = sizes.flat(), xs = axisFor(1, length), ys = logAxisFor(low(every), high(every)), lines = sizes.map(s => s.map((v, i) => ({ x: i + 1, y: log10(v) })));
  return <>
    <div className={styles.controls}><Choose label="序列多長" value={String(length)} options={fade.lengths.map(n => ({ id: String(n), label: `${n} 步` }))} set={v => setLength(Number(v))}/></div>
    <Plot x={xs} y={ys} xName="第幾步的輸入" yName="對最後狀態的影響" label={`序列 ${length} 步時，每一步的輸入對最後狀態的影響，縱軸每一格差很多倍；數字見下方表格`}>{(px, py) => lines.map((points, k) => <g key={k}><polyline points={polyline(points, px, py)} className={styles.series} data-series={k}/>
      <g className={styles.point} data-series={k}>{points.map(p => <g key={p.x}>{MARKERS[k](px(p.x), py(p.y))}</g>)}</g></g>)}</Plot>
    {x.cells.length > 1 && <Legend label="線的圖例" items={x.cells.map((c, kind) => ({ name: c.label, kind, line: true }))}/>}
    <Table name="每一步的影響" caption="輸入改變一點點時，最後的狀態跟著改變幾倍（只看大小）" head={['步', ...x.cells.map(c => c.label)]} rows={inputs.map((_, t) => [`第 ${t + 1} 步`, ...sizes.map(s => shownSmall(s[t]))])}/>
    <p className={styles.note} role="status" aria-live="polite">{length} 步之後，第 1 步的輸入還剩多少影響：{x.cells.map((c, k) => <span key={c.label}>{k > 0 && '，'}{c.label} 是 <strong>{shownSmall(sizes[k][0])}</strong></span>)}。單元只記一個數字，權重是作者設定的，不是訓練出來的。</p>
  </>;
}
