'use client';

import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { shownNumber } from '@/lib/ml/chart';
import { counted, END, make, reading, RUNS, sequenceSummary, START, tagsOf, type MelodyExplorer, type MelodyView, type Way } from '@/lib/ml/sequence';
import { percent, Choose, ExplorerFrame, Seed } from './ml-parts';
import { Table } from './net-parts';
import { ToyNote } from './picture-parts';
import base from './curriculum.module.css';
import styles from './ml-explorer.module.css';

/* ENG-GEN6 (GE10, docs/curriculum/GEN2_GENERATIVE_ENGINES.md §9): a melody made one note at a time from counts. Nothing is trained; a sound plays only when the button is pressed, and the notes are always written out. */
const LABEL: Record<MelodyView, string> = { make: '做出一段', counts: '比較上下文' };
interface Chosen { order: number; temperature: number; tag: string | null; opening: number | null; seed: number }
interface Props { x: MelodyExplorer; chosen: Chosen }
const shown = (token: string) => token === END ? '（結束）' : token === START ? '（開頭）' : token;
const wayOf = (c: Chosen, order = c.order): Way => ({ order, temperature: c.temperature, ...c.tag === null ? {} : { tag: c.tag }, ...c.opening === null ? {} : { opening: c.opening } });
export function MelodyExplorerView({ explorer: x }: { explorer: MelodyExplorer }) {
  const first: Chosen = { order: x.orders[0], temperature: x.temperatures[0], tag: null, opening: null, seed: x.seed };
  const [view, setView] = useState<MelodyView>(x.views[0]), [chosen, setChosen] = useState(first), set = (p: Partial<Chosen>) => setChosen(c => ({ ...c, ...p }));
  // An opening belongs to a tune of the chosen condition, so a new condition lets go of one that is not.
  const openings = x.openings.filter(i => chosen.tag === null || x.tunes[i].tag === chosen.tag);
  return <ExplorerFrame kind="melody" {...x} labels={LABEL} view={view} setView={setView} restore={() => setChosen(first)}>
    <ToyNote/>
    <div className={styles.controls}>
      {view === 'make' && x.orders.length > 1 && <Choose label="看前面幾個音" value={String(chosen.order)} options={x.orders.map(o => ({ id: String(o), label: o ? `${o} 個` : '不看（只看各音出現幾次）' }))} set={v => set({ order: Number(v) })}/>}
      {x.temperatures.length > 1 && <Choose label="溫度" value={String(chosen.temperature)} options={x.temperatures.map(t => ({ id: String(t), label: String(t) }))} set={v => set({ temperature: Number(v) })}/>}
      {x.tagged && <Choose label="條件" value={chosen.tag ?? 'none'} options={[{ id: 'none', label: '不指定' }, ...tagsOf(x.tunes).map(t => ({ id: t, label: `只學「${t}」的範例` }))]} set={v => { const tag = v === 'none' ? null : v; set({ tag, opening: chosen.opening !== null && tag !== null && x.tunes[chosen.opening].tag !== tag ? null : chosen.opening }); }}/>}
      {x.openings.length > 0 && <Choose label="開頭" value={chosen.opening === null ? 'none' : String(chosen.opening)} options={[{ id: 'none', label: '也由模型決定' }, ...openings.map(i => ({ id: String(i), label: `給定「${x.tunes[i].label}」的前 ${x.opening} 個音` }))]} set={v => set({ opening: v === 'none' ? null : Number(v) })}/>}
      <Seed label="亂數種子" seed={chosen.seed} set={seed => set({ seed })}/>
    </div>
    {view === 'make' ? <Make x={x} chosen={chosen}/> : <Counts x={x} chosen={chosen}/>}
  </ExplorerFrame>;
}
function Make({ x, chosen }: Props) {
  const { order, temperature, tag, opening, seed } = chosen;
  const { made, read } = useMemo(() => {
    const made = make(counted(x.tunes, order, tag ?? undefined), order, temperature, x.longest, seed, opening === null ? [] : x.tunes[opening].notes.slice(0, x.opening));
    return { made, read: reading(x.tunes, made) };
  }, [x, order, temperature, tag, opening, seed]);
  const given = opening === null ? 0 : x.opening;
  return <>
    <p className={styles.note} role="status" aria-live="polite">做出 <strong>{made.notes.length}</strong> 個音：{made.notes.join(' ')}。{!made.ended ? <>到 {x.longest} 個音還沒選到「結束」，<strong>停不下來</strong>。</> : read.copy >= 0 ? <>整段和範例「<strong>{x.tunes[read.copy].label}</strong>」一模一樣。</> : <>這是<strong>新的一段</strong>，最長有 {read.longest} 個音連續和某段範例相同。</>}</p>
    <Play key={made.notes.join(' ')} notes={made.notes}/>
    <Table name="每一步怎麼選" head={['第幾個音', '前面看到', '候選與機率', '選了']} rows={made.steps.map((s, k) => [String(given + k + 1), s.context.length ? s.context.map(shown).join(' ') : '（不看）', s.chances.map(c => `${shown(c.token)} ${percent(c.chance)}`).join('、'), shown(s.token)])}/>
    {given > 0 && <p className={base.muted}>前 {given} 個音是給定的開頭，不用選。</p>}
    <Table name="範例" head={['範例', '條件', '音']} rows={x.tunes.map(t => [t.label, t.tag, t.notes.join(' ')])}/>
  </>;
}
/** One cell of a table of counts. Each is a component, so that the page stays answerable between two of them; a row's cells share one calculation. */
const Cell = ({ of }: { of: () => string }) => <>{of()}</>;
function Counts({ x, chosen }: Props) {
  const now = useMemo(() => chosen, [chosen]), late = useDeferredValue<typeof now | null>(now, null);
  const rows = useMemo(() => x.orders.map(order => { const once = memo(() => sequenceSummary(x, wayOf(now, order), now.seed)); return { label: order ? `看前 ${order} 個音` : '不看', cells: [() => `${once().copies}／${RUNS}`, () => `${once().fresh}／${RUNS}`, () => `${once().unfinished}／${RUNS}`, () => `${once().fits}／${RUNS}`, () => shownNumber(once().longest)] }; }), [x, now]);
  return <>
    <p className={base.muted}>每一種上下文長度各做 {RUNS} 段，最多 {x.longest} 個音。「長度合乎範例」是有選到結束，而且音的數目和某段範例相同。</p>
    <Table name="上下文長度的比較" head={['上下文', '照抄某段範例', '新的一段', '停不下來', '長度合乎範例', '最長連續相同幾個音']} rows={rows.map(r => [r.label, ...r.cells.map((of, i) => late === now ? <Cell key={i} of={of}/> : '…')])}/>
  </>;
}
/** Works something out the first time it is asked for. */
function memo<T>(make: () => T) { let known: { value: T } | undefined; return () => (known ??= { value: make() }).value; }

// ---- sound ----------------------------------------------------------------------------------------------------------
/** Middle C's octave; other tokens are silent. */
const PITCH: Readonly<Record<string, number>> = { Do: 261.63, Re: 293.66, Mi: 329.63, Fa: 349.23, Sol: 392, La: 440, Si: 493.88 };
const BEAT = 0.35;
type Audio = typeof AudioContext;
/** Made in the browser when pressed: a short triangle wave for each note. Nothing is loaded and nothing plays by itself. */
function Play({ notes }: { notes: readonly string[] }) {
  const context = useRef<AudioContext | null>(null), timer = useRef<ReturnType<typeof setTimeout> | null>(null), [state, setState] = useState<'idle' | 'playing' | 'none'>('idle');
  const stop = () => { if (timer.current) clearTimeout(timer.current); timer.current = null; void context.current?.close(); context.current = null; setState(s => s === 'none' ? s : 'idle'); };
  // Another melody is another player (its key), so this stops the sound then, and on leaving the page.
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); void context.current?.close(); context.current = null; }, []);
  const play = () => {
    const w = window as unknown as { AudioContext?: Audio; webkitAudioContext?: Audio }, Made = w.AudioContext ?? w.webkitAudioContext;
    if (!Made) { setState('none'); return; }
    stop();
    const c = new Made(); context.current = c;
    let t = c.currentTime + 0.05;
    for (const n of notes) {
      const f = PITCH[n];
      if (f) {
        const o = c.createOscillator(), g = c.createGain();
        o.type = 'triangle'; o.frequency.value = f;
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.2, t + 0.02); g.gain.linearRampToValueAtTime(0, t + BEAT - 0.03);
        o.connect(g).connect(c.destination); o.start(t); o.stop(t + BEAT);
      }
      t += BEAT;
    }
    setState('playing'); timer.current = setTimeout(stop, (t - c.currentTime) * 1000 + 100);
  };
  return <div className={base.vizControls}>
    <button type="button" onClick={state === 'playing' ? stop : play}>{state === 'playing' ? '停止' : '播放這段'}</button>
    <p className={base.muted}>{state === 'none' ? '這個瀏覽器不能產生聲音；音名都寫在上面與下表。' : '按了才會出聲：瀏覽器用簡單的波形即時產生，每個音 0.35 秒，不是錄好的音檔。'}</p>
  </div>;
}
