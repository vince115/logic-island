'use client';

import { useMemo, useState } from 'react';
import { clearOf, examOf, placesOf, teaching, without, type HeatmapExplorer, type HeatmapView } from '@/lib/ml/inspect';
import { heatOf, look, rightOf, sumOver, type Heat, type Marking, type PictureNet } from '@/lib/ml/picture-net';
import { Choose, ExplorerFrame, Seed } from './ml-parts';
import { Table } from './net-parts';
import { RunButtons, useRuns } from './training-run';
import base from './curriculum.module.css';
import styles from './ml-explorer.module.css';

/*
 * ENG-DL10 (docs/curriculum/DL6C_INTERPRET_SERVING_ENGINE.md §2.1): small networks learn from pictures in the reader's
 * browser, and maps say where a score comes from. Beside every map stands what really happens when the stamp or the mark
 * is emptied: a map is a hint, the change is the test. Nothing learned is stored: src/lib/ml/picture-net.ts.
 */
export const HEATMAP_LABEL: Record<HeatmapView, string> = { maps: '看分數從哪裡來', check: '換考卷再考一次' };
export const HEAT_LABEL: Record<Heat, string> = { slope: '顯著圖', cam: 'Grad-CAM', signed: 'Grad-CAM（留下負的）', path: '積分梯度', cover: '蓋住一塊' };
const SAYS: Record<Heat, string> = {
  slope: '每一格的數字稍微變動時，分數跟著變多快。只看大小，不分方向。', cam: '特徵圖乘上它的權重再相加，小於 0 的改成 0。只看得到推向「＋」的地方。', signed: '特徵圖乘上它的權重再相加，正負都留著。',
  path: '從全部是 0 的圖慢慢變成這張圖，把一路上的梯度平均，再乘上每一格的數字。', cover: '把這一格和周圍一圈清成 0，分數少了多少。',
};
interface Picks { net: number; exam: number; picture: number; heat: Heat }
const FIRST: Omit<Picks, 'heat'> = { net: 0, exam: 0, picture: 0 };
/** Two places: a table of 64 cells has no room for more. */
const num = (v: number) => String(Math.round(v * 100) / 100 || 0);
const stampOf = (plus: boolean) => plus ? '＋' : '×';

export function HeatmapExplorerView({ explorer: x }: { explorer: HeatmapExplorer }) {
  const first = (): Picks => ({ ...FIRST, heat: x.heats?.[0] ?? 'slope' });
  const [view, setView] = useState<HeatmapView>(x.views[0]), [seed, setSeed] = useState(x.learn.seed), [picks, setPicks] = useState(first);
  return <ExplorerFrame kind="heatmap" {...x} dataset={undefined} labels={HEATMAP_LABEL} view={view} setView={setView} restore={() => { setSeed(x.learn.seed); setPicks(first()); }}>
    <Trained key={seed} x={{ ...x, learn: { ...x.learn, seed } }} view={view} seed={seed} setSeed={setSeed} picks={picks} set={some => setPicks(old => ({ ...old, ...some }))}/>
  </ExplorerFrame>;
}

interface Props { x: HeatmapExplorer; view: HeatmapView; seed: number; setSeed: (s: number) => void; picks: Picks; set: (some: Partial<Picks>) => void }
function Trained({ x, view, seed, setSeed, picks, set }: Props) {
  const run = useRuns(() => x.nets.map(n => teaching(x, n.marking))), passes = run.list.reduce((s, l) => s + l.passes, 0), all = x.learn.passes * x.nets.length;
  return <>
    <RunButtons {...run} some={passes > 0}/>
    <p className={styles.note} role="status" aria-live={run.going ? 'off' : 'polite'}>{run.done ? <>{x.nets.length} 個網路都練好了，各用 {x.pictures.count} 張圖練了 {x.learn.passes} 輪。</> : passes ? <>練到全部的 <strong>{Math.floor(passes / all * 100)}%</strong>。</> : <>網路還沒訓練，權重是隨機抽的。按「開始訓練」，{x.nets.length} 個網路會依序訓練。</>}</p>
    {view === 'maps' ? <Maps x={x} net={run.list[picks.net].net} ready={run.list[picks.net].done} passes={run.list[picks.net].passes} picks={picks} set={set}/> : <Check x={x} nets={run.list.map(l => ({ net: l.net, passes: l.passes }))} going={run.going}/>}
    <div className={styles.controls}><Seed label="起始權重的亂數種子" seed={seed} set={setSeed}/></div>
  </>;
}

// ---- one picture ---------------------------------------------------------------------------------------------------
function Maps({ x, net, ready, passes, picks, set }: { x: HeatmapExplorer; net: PictureNet; ready: boolean; passes: number; picks: Picks; set: Props['set'] }) {
  const { side } = x.pictures, pictures = useMemo(() => clearOf(x, x.exams[picks.exam].marking, x.shown!), [x, picks.exam]), p = pictures[picks.picture], places = placesOf(x, p), { heat } = picks;
  const { score } = look(net, p.cells), map = heatOf(net, p.cells, heat), says = score > 0, total = map.reduce((a, b) => a + b, 0), empty = look(net, p.cells.map(() => 0)).score;
  const adds = heat === 'slope' ? '敏感度加起來' : heat === 'cover' ? '蓋住後最多少幾分' : '熱圖加起來', of = (at: number[]) => num(heat === 'cover' ? Math.max(...at.map(i => map[i])) : sumOver(map, at));
  const picture = `第 ${picks.picture + 1} 張圖，圖章是「${stampOf(p.plus)}」，右上角${p.marked ? '有' : '沒有'}亮點`;
  return <>
    <div className={styles.controls}>
      {x.nets.length > 1 && <Choose label="看哪一個網路" value={String(picks.net)} options={x.nets.map((n, i) => ({ id: String(i), label: n.label }))} set={v => set({ net: Number(v) })}/>}
      {x.exams.length > 1 && <Choose label="亮點放在哪裡" value={String(picks.exam)} options={x.exams.map((e, i) => ({ id: String(i), label: e.label }))} set={v => set({ exam: Number(v) })}/>}
      <Choose label="看哪一張圖" value={String(picks.picture)} options={pictures.map((q, i) => ({ id: String(i), label: `第 ${i + 1} 張（${stampOf(q.plus)}）` }))} set={v => set({ picture: Number(v) })}/>
      {x.heats!.length > 1 && <Choose label="用哪一種熱圖" value={heat} options={x.heats!.map(h => ({ id: h, label: HEAT_LABEL[h] }))} set={v => set({ heat: v as Heat })}/>}</div>
    <p className={styles.note} role="status" aria-live={passes && !ready ? 'off' : 'polite'}>{picture}。{x.nets[picks.net].label}的網路{ready ? '' : passes ? `（練到第 ${passes} 輪）` : '（還沒訓練）'}給 <strong>{num(score)}</strong> 分，{says ? '大於 0' : '沒有大於 0'}，回答「{stampOf(says)}」，{says === p.plus ? '答對' : '答錯'}。</p>
    <div className={styles.panes}>
      <Board side={side} values={p.cells} ink places={places} name="圖" label={picture}/>
      <Board side={side} values={map} places={places} name={HEAT_LABEL[heat]} label={`${HEAT_LABEL[heat]}：圖章那一塊 ${of(places.stamp)}，亮點那一塊 ${of(places.mark)}，其他地方 ${of(places.rest)}`}/></div>
    <p className={base.muted}>實線框是圖章，虛線框是亮點會在的角落。熱圖的顏色越深，數字離 0 越遠；{heat === 'slope' ? '這種熱圖沒有負的。' : '藍色推向「＋」，橘色有一條橫線，推向「×」。'}{SAYS[heat]}</p>
    <Table name="分數從哪裡來" caption="熱圖說的，和真的清掉之後的差別" head={['地方', adds, '清成 0，分數少了']} rows={[['圖章那一塊', of(places.stamp), num(without(x, net, p, 'stamp'))], ['亮點那一塊', of(places.mark), num(without(x, net, p, 'mark'))], ['其他地方', of(places.rest), '—'], ...heat === 'cover' ? [] : [['合計', num(total), '—']]]}/>
    {heat === 'signed' && <p className={base.muted}>合計 {num(total)}，加上偏差 {num(net.offset)}，就是分數 {num(score)}（四捨五入前）。</p>}
    {heat === 'path' && <p className={base.muted}>合計 {num(total)}，加上全部是 0 的圖的分數 {num(empty)}，大約就是分數 {num(score)}。</p>}
    <details className={base.details}><summary>每一格的數字</summary><Grid name="圖的每一格" side={side} values={p.cells}/><Grid name="熱圖的每一格" side={side} values={map}/></details>
  </>;
}
const Grid = ({ name, side, values }: { name: string; side: number; values: readonly number[] }) => <Table name={name} head={['列＼欄', ...Array.from({ length: side }, (_, i) => `${i + 1}`)]} rows={Array.from({ length: side }, (_, r) => [`${r + 1}`, ...values.slice(r * side, (r + 1) * side).map(num)])}/>;

const CELL = 36, TOP = 22;
/** Cells by depth; one below 0 has a bar across it, so that the two sides are not told by colour alone. */
function Board({ side, values, ink = false, places, name, label }: { side: number; values: readonly number[]; ink?: boolean; places: ReturnType<typeof placesOf>; name: string; label: string }) {
  const most = ink ? 1 : Math.max(...values.map(Math.abs)), deep = (v: number) => most > 0 ? Math.round(Math.min(1, Math.abs(v) / most) * 100) / 100 : 0, wide = side * CELL;
  const frame = (at: number[]) => { const rows = at.map(i => Math.floor(i / side)), columns = at.map(i => i % side), [r, c] = [Math.min(...rows), Math.min(...columns)]; return { x: 4 + c * CELL, y: TOP + r * CELL, width: (Math.max(...columns) - c + 1) * CELL, height: (Math.max(...rows) - r + 1) * CELL }; };
  return <svg className={styles.chart} viewBox={`0 0 ${wide + 8} ${wide + TOP + 4}`} role="img" aria-label={label}>
    <text x={4} y={15} className={styles.name}>{name}</text>
    {values.map((v, i) => { const x = 4 + i % side * CELL, y = TOP + Math.floor(i / side) * CELL, d = ink && v < 0 ? 0 : deep(v); return <g key={i}><rect x={x} y={y} width={CELL} height={CELL} className={styles.grid} style={{ fill: ink ? 'var(--text)' : v < 0 ? 'var(--ml-2)' : 'var(--ml-1)' }} fillOpacity={d}/>{!ink && v < 0 && d > 0 && <line x1={x + 11} x2={x + CELL - 11} y1={y + CELL / 2} y2={y + CELL / 2} stroke="var(--text)" strokeWidth={1.5}/>}</g>; })}
    <rect {...frame(places.stamp)} fill="none" stroke="var(--ml-3)" strokeWidth={2.5}/><rect {...frame(places.mark)} fill="none" stroke="var(--ml-3)" strokeWidth={2.5} strokeDasharray="5 4"/>
  </svg>;
}

// ---- every exam ----------------------------------------------------------------------------------------------------
function Check({ x, nets, going }: { x: HeatmapExplorer; nets: { net: PictureNet; passes: number }[]; going: boolean }) {
  const exams = useMemo(() => x.exams.map(e => examOf(x, e.marking as Marking)), [x]), n = x.exam.count, through = nets.map(l => l.passes).join();
  // Nine exams take a while on a slow phone: not while the networks still learn. They learn in place, so how far they are tells when to count anew.
  const right = useMemo(() => going ? undefined : { through, list: nets.map(l => exams.map(e => rightOf(l.net, e))) }, [going, through, exams]); // eslint-disable-line react-hooks/exhaustive-deps
  return <>
    <Table name="每個網路在每份考卷對了幾張" caption={`每份考卷都是 ${n} 張沒練過的圖，圖章相同，只有亮點放的地方不同`} head={['網路', ...x.exams.map(e => e.label)]} rows={x.nets.map((l, i) => [nets[i].passes ? l.label : `${l.label}（還沒訓練）`, ...x.exams.map((_, j) => right ? `${right.list[i][j]}／${n}` : '訓練中')])}/>
    <p className={base.muted}>亂猜大約對一半，也就是 {n / 2} 張。</p>
  </>;
}
