'use client';

import { useDeferredValue, useMemo, useState } from 'react';
import { mulberry32 } from '@/lib/llm/prng';
import { axisFor, shownNumber, type Axis } from '@/lib/ml/chart';
import { guess, levelsOf, noised, type Source } from '@/lib/ml/diffusion';
import { edited, editSummary, endsSummary, guidedEnds, kindAt, madeOf, RUNS, sourceOf, turned, type EditExplorer, type EditView, type GuideExplorer, type GuideView } from '@/lib/ml/generate';
import { normal } from '@/lib/ml/strict';
import { Choose, ExplorerFrame, Legend, MARKERS, Plot, Range, Seed } from './ml-parts';
import { Table } from './net-parts';
import { LampRow, ToyNote } from './picture-parts';
import base from './curriculum.module.css';
import styles from './ml-explorer.module.css';

/* ENG-GEN4 (docs/curriculum/GEN2_GENERATIVE_ENGINES.md §7): steering a diffusion to a kind, and editing a picture. Nothing is trained and nothing plays by itself. */
const num = (v: number) => shownNumber(v, 1), two = (v: number) => shownNumber(v, 0), inOrder = (list: readonly number[]) => [...list].sort((a, b) => a - b);
const place = (v: readonly number[]) => `（${v.map(two).join('，')}）`;
const AXIS: Axis = axisFor(-3, 3), CLOSE: Axis = axisFor(-2, 2), inside = (v: readonly number[], reach = 3) => v.every(c => Math.abs(c) <= reach);

// ---- asked for a kind ---------------------------------------------------------------------------------------------
const GUIDE_LABEL: Record<GuideView, string> = { mix: '兩個猜測怎麼混', ends: '走到哪裡', scales: '比較強度' };
interface Asked { kind: number; against: number | undefined; scale: number; level: number; seed: number }
interface GuideProps { x: GuideExplorer; source: Source; asked: Asked }
export function GuideExplorerView({ explorer: x }: { explorer: GuideExplorer }) {
  const first: Asked = { kind: 0, against: undefined, scale: x.scales[0], level: Math.round(x.levels * 0.6), seed: x.seed }, { kinds } = x.source;
  const [view, setView] = useState<GuideView>(x.views[0]), [asked, setAsked] = useState(first), source = useMemo(() => sourceOf(x), [x]);
  const set = (p: Partial<Asked>) => setAsked(a => ({ ...a, ...p })), props = { x, source, asked };
  return <ExplorerFrame kind="guide" {...x} labels={GUIDE_LABEL} view={view} setView={setView} restore={() => setAsked(first)}>
    <ToyNote/>
    <div className={styles.controls}>
      <Choose label="想要哪一群" value={String(asked.kind)} options={kinds.map((label, k) => ({ id: String(k), label }))} set={v => { const kind = Number(v); set({ kind, ...asked.against === kind ? { against: undefined } : {} }); }}/>
      {x.avoid.length > 0 && <Choose label="負面提示" value={asked.against === undefined ? 'none' : String(asked.against)} options={[{ id: 'none', label: '沒有' }, ...x.avoid.filter(k => k !== asked.kind).map(k => ({ id: String(k), label: `避開${kinds[k]}` }))]} set={v => set({ against: v === 'none' ? undefined : Number(v) })}/>}
      {view !== 'scales' && <Choose label="引導強度" value={String(asked.scale)} options={inOrder(x.scales).map(s => ({ id: String(s), label: String(s) }))} set={v => set({ scale: Number(v) })}/>}
      {view === 'mix' && <Range label="第幾級雜訊" shown={`${asked.level}`} min={1} max={x.levels} value={asked.level} set={level => set({ level })}/>}
      <Seed label="亂數種子" seed={asked.seed} set={seed => set({ seed })}/>
    </div>
    {view === 'mix' ? <Mix {...props}/> : view === 'ends' ? <Ends {...props}/> : <Scales {...props}/>}
  </ExplorerFrame>;
}
const Examples = ({ x, px, py }: { x: GuideExplorer; px: (v: number) => number; py: (v: number) => number }) => <>{x.source.points.map((p, i) => <g key={i} className={styles.point} data-series={p.kind}>{MARKERS[p.kind](px(p.at[0]), py(p.at[1]))}</g>)}</>;
const Kinds = ({ x }: { x: GuideExplorer }) => <Legend label="範例的圖例" items={x.source.kinds.map((name, kind) => ({ name, kind }))}/>;
const fromName = (x: GuideExplorer, against?: number) => against === undefined ? '不看條件' : `看負面提示（${x.source.kinds[against]}）`;
/** One place halfway: the two guesses, and the one that is used. */
function Mix({ x, source, asked: { kind, against, scale, level: at, seed } }: GuideProps) {
  const level = levelsOf({ name: x.schedule, levels: x.levels })[at], next = mulberry32(seed), now = noised([0, 0], level, [normal(next), normal(next)]);
  const from = guess(source, now, level, against).clean, to = guess(source, now, level, kind).clean, used = from.map((v, i) => v + scale * (to[i] - v));
  const marks: [string, number[]][] = [['A', from], ['B', to], ['用', used]], apart = (v: number[], k: number) => marks.slice(0, k).every(([, o]) => Math.abs(o[0] - v[0]) + Math.abs(o[1] - v[1]) > 0.05);
  return <>
    <Plot x={CLOSE} y={CLOSE} xName="第 1 個數字" yName="第 2 個數字" label="目前的位置、兩個猜測與實際使用的猜測；位置見下方表格">{(px, py) => <>
      <Examples x={x} px={px} py={py}/>
      {inside(used, 2) && <line x1={px(from[0])} y1={py(from[1])} x2={px(used[0])} y2={py(used[1])} className={styles.spot} strokeDasharray="4 4"/>}
      {inside(now, 2) && <circle cx={px(now[0])} cy={py(now[1])} r={8} className={styles.spot}/>}
      {marks.map(([name, v], k) => inside(v, 2) && <g key={name}><path d={`M${px(v[0]) - 6} ${py(v[1]) - 6}l12 12m0 -12l-12 12`} className={styles.spot}/>{apart(v, k) && <text x={px(v[0])} y={py(v[1]) + (k === 1 ? 20 : -10)} textAnchor="middle" className={styles.name}>{name}</text>}</g>)}</>}</Plot>
    <Kinds x={x}/>
    <p className={base.muted}>圓圈是目前的位置，三個叉在同一條直線上：A、B，和實際使用的猜測（標「用」）。兩個叉重疊時只標前一個。</p>
    <Table name="猜測的乾淨位置" head={['猜測', '位置']} rows={[[`A：${fromName(x, against)}`, place(from)], [`B：看條件（${x.source.kinds[kind]}）`, place(to)], [`實際使用：A ＋ ${scale} ×（B − A）`, place(used)]]}/>
    <p className={styles.note} role="status" aria-live="polite">強度 {scale}：{scale === 0 ? '只用 A，條件沒有作用。' : scale === 1 ? '正好是 B。' : scale < 1 ? '落在 A 和 B 之間。' : '從 A 出發，越過 B 再往前。'}實際使用的猜測在 <strong>{place(used)}</strong>{inside(used, 2) ? '' : '，已經超出圖的範圍'}。</p>
  </>;
}
function Ends({ x, source, asked: { kind, against, scale, seed } }: GuideProps) {
  const ends = useMemo(() => guidedEnds(x, { kind, against, scale }, seed), [x, kind, against, scale, seed]), s = endsSummary(source, ends, kind), out = ends.filter(e => !inside(e)).length;
  return <>
    <Plot x={AXIS} y={AXIS} xName="第 1 個數字" yName="第 2 個數字" label={`${RUNS} 份雜訊的終點；統計見下方文字`}>{(px, py) => <>
      <Examples x={x} px={px} py={py}/>
      {ends.filter(e => inside(e)).map((e, i) => <path key={i} d={`M${px(e[0]) - 4} ${py(e[1]) - 4}l8 8m0 -8l-8 8`} className={styles.spot}/>)}</>}</Plot>
    <Kinds x={x}/>
    <p className={base.muted}>叉是 {RUNS} 份不同的純雜訊走 {x.steps} 步之後的終點。</p>
    <p className={styles.note} role="status" aria-live="polite">走到{x.source.kinds[kind]}的有 <strong>{s.right}／{RUNS}</strong>，分散程度 <strong>{num(s.spread)}</strong>，離最近的範例平均 <strong>{num(s.miss)}</strong>。{out > 0 && <>有 {out} 個終點超出圖的範圍。</>}</p>
  </>;
}
/** One cell of a table of counts. Each is a component, so that the page stays answerable between two of them; a row's three share one calculation. */
const Cell = ({ of }: { of: () => string }) => <>{of()}</>;
function Scales({ x, source, asked }: GuideProps) {
  const now = useMemo(() => ({ kind: asked.kind, against: asked.against, seed: asked.seed }), [asked.kind, asked.against, asked.seed]), late = useDeferredValue<typeof now | null>(now, null);
  const cells = useMemo(() => inOrder(x.scales).map(scale => { const once = memo(() => endsSummary(source, guidedEnds(x, { kind: now.kind, against: now.against, scale }, now.seed), now.kind)); return { scale, right: () => `${once().right}／${RUNS}`, spread: () => num(once().spread), miss: () => num(once().miss) }; }), [x, source, now]);
  return <>
    <p className={base.muted}>每一列從 {RUNS} 份不同的純雜訊開始，走 {x.steps} 步。分散程度是兩個方向的標準差相加：愈小，結果愈像同一個。</p>
    <Table name="引導強度的影響" head={['強度', `走到${x.source.kinds[asked.kind]}`, '分散程度', '離最近的範例']} rows={cells.map(c => [String(c.scale), ...([['right', c.right], ['spread', c.spread], ['miss', c.miss]] as const).map(([key, of]) => late === now ? <Cell key={key} of={of}/> : '…')])}/>
  </>;
}
/** Works something out the first time it is asked for. */
function memo<T>(make: () => T) { let known: { value: T } | undefined; return () => (known ??= { value: make() }).value; }

// ---- changing a picture -------------------------------------------------------------------------------------------
const EDIT_LABEL: Record<EditView, string> = { strength: '加噪強度', mask: '遮罩修補' };
interface Chosen { picture: number; level: number; mask: number; seed: number }
interface EditProps { x: EditExplorer; source: Source; chosen: Chosen }
const bright = (v: readonly number[]) => v.map(p => (p + 1) / 2);
export function EditExplorerView({ explorer: x }: { explorer: EditExplorer }) {
  const first: Chosen = { picture: 0, level: x.strengths[0], mask: 0, seed: x.seed }, { pictures } = x.source;
  const [view, setView] = useState<EditView>(x.views[0]), [chosen, setChosen] = useState(first), source = useMemo(() => sourceOf(x), [x]), set = (p: Partial<Chosen>) => setChosen(c => ({ ...c, ...p }));
  return <ExplorerFrame kind="edit" {...x} labels={EDIT_LABEL} view={view} setView={setView} restore={() => setChosen(first)}>
    <ToyNote/>
    <div className={styles.controls}>
      <Choose label="原圖" value={String(chosen.picture)} options={pictures.map((p, i) => ({ id: String(i), label: p.label }))} set={v => set({ picture: Number(v) })}/>
      {view === 'strength' ? <Choose label="從第幾級開始" value={String(chosen.level)} options={inOrder(x.strengths).map(l => ({ id: String(l), label: `第 ${l} 級` }))} set={v => set({ level: Number(v) })}/>
        : <Choose label="重新生成哪裡" value={String(chosen.mask)} options={x.masks.map((m, i) => ({ id: String(i), label: m.label }))} set={v => set({ mask: Number(v) })}/>}
      <Seed label="亂數種子" seed={chosen.seed} set={seed => set({ seed })}/>
    </div>
    {view === 'strength' ? <Strength x={x} source={source} chosen={chosen}/> : <Masked x={x} source={source} chosen={chosen}/>}
  </ExplorerFrame>;
}
function Strength({ x, source, chosen: { picture, level, seed } }: EditProps) {
  const { pictures } = x.source, before = source.examples[picture].values, { start, end } = useMemo(() => { const stops = edited(x, picture, { level }, seed, source); return { start: stops[0].values, end: stops[stops.length - 1].values }; }, [x, source, picture, level, seed]);
  const rows = useMemo(() => inOrder(x.strengths).map(l => { const s = editSummary(x, picture, { level: l }, seed); return [`第 ${l} 級`, `${s.counts[picture]}／${RUNS}`, two(s.turned)]; }), [x, picture, seed]);
  return <>
    <LampRow name="編輯前後" items={[{ pixels: bright(before), label: '原圖', below: '原圖' }, { pixels: bright(start), label: '加了雜訊的起點', below: '加了雜訊' }, { pixels: bright(end), label: '結果', below: '結果' }]}/>
    <p className={styles.note} role="status" aria-live="polite">從第 <strong>{level}</strong> 級開始，走 {x.steps} 步。結果最像「<strong>{pictures[kindAt(source, end)].label}</strong>」，和原圖相比有 <strong>{turned(end, before)}</strong> 盞燈明暗相反。</p>
    <Table name={`${RUNS} 個種子的結果`} head={['從哪裡開始', '還是原圖', '平均幾盞燈明暗相反']} rows={rows}/>
  </>;
}
function Masked({ x, source, chosen: { picture, mask, seed } }: EditProps) {
  const { pictures } = x.source, before = source.examples[picture].values, { made, end, counts } = useMemo(() => { const made = madeOf(x.masks[mask]), stops = edited(x, picture, { made }, seed, source); return { made, end: stops[stops.length - 1].values, counts: editSummary(x, picture, { made }, seed).counts }; }, [x, source, picture, mask, seed]), like = kindAt(source, end);
  return <>
    <LampRow name="修補前後" items={[{ pixels: bright(before), label: '原圖', below: '原圖' }, { pixels: bright(before).map((v, i) => made[i] ? 0.5 : v), label: '給它看的部分', below: '半亮的要重新生成' }, { pixels: bright(end), label: '結果', below: '結果' }]}/>
    <p className={styles.note} role="status" aria-live="polite">保留 {made.filter(m => !m).length} 盞燈，重新生成 {made.filter(m => m).length} 盞。結果最像「<strong>{pictures[like].label}</strong>」{like === picture ? '，和原圖一致。' : '，和保留的部分接不起來。'}</p>
    <Table name={`${RUNS} 個種子補成哪一張`} head={['最像哪一張', '幾次']} rows={pictures.map((p, i) => [p.label, `${counts[i]}／${RUNS}`])}/>
  </>;
}
