'use client';

import { useDeferredValue, useMemo, useState } from 'react';
import { shownNumber } from '@/lib/ml/chart';
import { clipSummary, framesOf, madeClip, reading, RUNS, type VideoExplorer, type VideoView } from '@/lib/ml/video';
import { Choose, ExplorerFrame, Seed } from './ml-parts';
import { Table } from './net-parts';
import { LampRow, ToyNote } from './picture-parts';
import base from './curriculum.module.css';
import styles from './ml-explorer.module.css';

/* ENG-GEN5 (docs/curriculum/GEN2_GENERATIVE_ENGINES.md §8): a clip made frame by frame or all at once. Nothing is trained and nothing plays by itself. */
const LABEL: Record<VideoView, string> = { frames: '做出一段', counts: '比較做法' };
const bright = (v: readonly number[]) => v.map(p => (p + 1) / 2), lit = (art: string) => [...art.replaceAll('/', '')].map(c => Number(c) / 9);
interface Chosen { way: number; first: number | null; seed: number }
interface Props { x: VideoExplorer; chosen: Chosen }
export function VideoExplorerView({ explorer: x }: { explorer: VideoExplorer }) {
  const first: Chosen = { way: 0, first: null, seed: x.seed }, frames = framesOf(x.clips);
  const [view, setView] = useState<VideoView>(x.views[0]), [chosen, setChosen] = useState(first), set = (p: Partial<Chosen>) => setChosen(c => ({ ...c, ...p }));
  return <ExplorerFrame kind="video" {...x} labels={LABEL} view={view} setView={setView} restore={() => setChosen(first)}>
    <ToyNote/>
    <div className={styles.controls}>
      {view === 'frames' && <Choose label="怎麼做" value={String(chosen.way)} options={x.ways.map((w, i) => ({ id: String(i), label: w.label }))} set={v => set({ way: Number(v) })}/>}
      {x.firsts.length > 0 && <Choose label="第一格" value={chosen.first === null ? 'none' : String(chosen.first)} options={[{ id: 'none', label: '也由模型生成' }, ...x.firsts.map(i => ({ id: String(i), label: `給定：${placeOf(frames[i])}` }))]} set={v => set({ first: v === 'none' ? null : Number(v) })}/>}
      <Seed label="亂數種子" seed={chosen.seed} set={seed => set({ seed })}/>
    </div>
    {view === 'frames' ? <Frames x={x} chosen={chosen}/> : <Counts x={x} chosen={chosen}/>}
  </ExplorerFrame>;
}
/** Where a frame's brightest lamp is, as words: row and column from 1. */
function placeOf(art: string) {
  const rows = art.split('/'), side = rows.length, at = lit(art).indexOf(Math.max(...lit(art)));
  return side ? `第 ${Math.floor(at / side) + 1} 列第 ${at % side + 1} 格亮` : '';
}
function Frames({ x, chosen: { way, first, seed } }: Props) {
  const all = framesOf(x.clips), given = first === null ? undefined : all[first], look = x.ways[way].look;
  const { made, read } = useMemo(() => { const made = madeClip(x, look, seed, given); return { made, read: reading(x.clips, made) }; }, [x, look, seed, given]);
  const jumps = read.moves.filter(m => !m).length;
  return <>
    <LampRow name="做出來的影格" items={made.map((f, k) => ({ pixels: bright(f), label: `第 ${k + 1} 格`, below: <>第 {k + 1} 格{k === 0 && given !== undefined ? '（給定）' : ''}{k > 0 && !read.moves[k - 1] ? '：跳格' : ''}</> }))}/>
    <p className={base.muted}>每一格看前面幾格：{look === 0 ? '不看，每一格各自生成' : look === made.length - 1 ? '整段一起生成' : `前 ${look} 格`}。從一格到下一格，若有某段範例也這樣走，就算合理的移動，否則算跳格。</p>
    <p className={styles.note} role="status" aria-live="polite">{read.whole >= 0 ? <>整段和範例「<strong>{x.clips[read.whole].label}</strong>」完全一樣。</> : jumps ? <>有 <strong>{jumps}</strong> 次跳格，不像任何一段範例。</> : <>每一步都是合理的移動，整段卻<strong>不是任何一段範例</strong>：中途換了方向。</>}</p>
    <Table name="範例" head={['範例', '每一格']} rows={x.clips.map(c => [c.label, c.frames.map(f => placeOf(f).replace('亮', '')).join(' → ')])}/>
  </>;
}
/** One cell of a table of counts. Each is a component, so that the page stays answerable between two of them; a row's two share one calculation. */
const Cell = ({ of }: { of: () => string }) => <>{of()}</>;
function Counts({ x, chosen: { first, seed } }: Props) {
  const given = first === null ? undefined : framesOf(x.clips)[first], now = useMemo(() => ({ given, seed }), [given, seed]), late = useDeferredValue<typeof now | null>(now, null);
  const cells = useMemo(() => x.ways.map(w => { const once = memo(() => clipSummary(x, w.look, now.seed, now.given)); return { label: w.label, whole: () => `${once().whole}／${RUNS}`, jumps: () => shownNumber(once().jumps) }; }), [x, now]);
  return <>
    <p className={base.muted}>每一種做法各做 {RUNS} 段，每段 {x.clips[0].frames.length} 格{given === undefined ? '' : '，第一格都是給定的'}。</p>
    <Table name="做法的比較" head={['做法', '整段和某段範例一樣', '平均跳格幾次']} rows={cells.map(c => [c.label, ...([['whole', c.whole], ['jumps', c.jumps]] as const).map(([key, of]) => late === now ? <Cell key={key} of={of}/> : '…')])}/>
  </>;
}
/** Works something out the first time it is asked for. */
function memo<T>(make: () => T) { let known: { value: T } | undefined; return () => (known ??= { value: make() }).value; }
