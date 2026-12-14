'use client';

import { useDeferredValue, useMemo, useState } from 'react';
import { attend, callsOf, controlledEnds, firstSettings, grid, numbersOf, sizeOf, tally, TRIES, workOf, type AttentionExplorer, type AttentionView, type ControlExplorer, type ControlView, type Part, type Settings, type StagesExplorer, type StagesView } from '@/lib/ml/assemble';
import { axisFor, shownNumber, type Axis } from '@/lib/ml/chart';
import { Choose, ExplorerFrame, high, MARKERS, percent, Plot, Seed } from './ml-parts';
import { Table } from './net-parts';
import { Lamps, ToyNote } from './picture-parts';
import base from './curriculum.module.css';
import styles from './ml-explorer.module.css';

/* ENG-GEN4 (GE6–GE8, docs/curriculum/GEN2_GENERATIVE_ENGINES.md §7): the stages of a system, attention between words and parts of a picture, and several conditions at once. Nothing is trained and nothing plays by itself. */
const whole = (v: number) => String(v).replace(/\B(?=(\d{3})+(?!\d))/g, ','), num = (v: number) => shownNumber(v, 1), inOrder = (list: readonly number[]) => [...list].sort((a, b) => a - b);

// ---- GE6: stages ----------------------------------------------------------------------------------------------------
const STAGES_LABEL: Record<StagesView, string> = { flow: '一站一站看', cost: '換設定差多少' };
const shape = (out: readonly Part[], settings: Settings) => out.map(p => `${p.name} ${whole(sizeOf(p.size, settings))}`).join(' × ');
export function StagesExplorerView({ explorer: x }: { explorer: StagesExplorer }) {
  const first = firstSettings(x.settings), [view, setView] = useState<StagesView>(x.views[0]), [settings, setSettings] = useState(first);
  return <ExplorerFrame kind="stages" {...x} labels={STAGES_LABEL} view={view} setView={setView} restore={() => setSettings(first)}>
    <p className={styles.illustrative}>數字是依課文的設定乘出來的，不是量到的時間；真正的模型大小各有不同。</p>
    <div className={styles.controls}>{x.settings.map(s => <Choose key={s.id} label={s.label} value={String(settings[s.id])} options={inOrder(s.options).map(o => ({ id: String(o), label: `${whole(o)} ${s.unit}`.trim() }))} set={v => setSettings(all => ({ ...all, [s.id]: Number(v) }))}/>)}</div>
    {view === 'flow' ? <Flow x={x} settings={settings}/> : <Cost x={x} settings={settings}/>}
  </ExplorerFrame>;
}
function Flow({ x, settings }: { x: StagesExplorer; settings: Settings }) {
  const heavy = x.stages[x.heavy], numbers = numbersOf(heavy.out, settings), other = x.versus && numbersOf(x.versus.out, settings);
  return <>
    <Table name="每一站交出什麼" head={['站', '做什麼', '交出', '幾個數字', '執行幾次']} rows={x.stages.map((s, i) => [`${i + 1}. ${s.label}`, s.does, shape(s.out, settings), whole(numbersOf(s.out, settings)), whole(callsOf(s, settings))])}/>
    <p className={styles.note} role="status" aria-live="polite">「{heavy.label}」執行 <strong>{whole(callsOf(heavy, settings))}</strong> 次，每次處理 <strong>{whole(numbers)}</strong> 個數字。{x.versus && other !== undefined && <>{x.versus.label}，每次要處理 {whole(other)} 個，是 <strong>{num(other / numbers)}</strong> 倍。</>}</p>
  </>;
}
function Cost({ x, settings }: { x: StagesExplorer; settings: Settings }) {
  const heavy = x.stages[x.heavy], now = workOf(heavy, settings);
  return <>
    <p className={base.muted}>一次只換一個設定，其他的維持上面選的。數的是「{heavy.label}」一共處理幾個數字：每次的數量 × 執行次數。</p>
    <Table name="換一個設定的影響" head={['設定', '換成', '一共處理', '是目前的幾倍']} rows={x.settings.flatMap(s => inOrder(s.options).map(o => { const work = workOf(heavy, { ...settings, [s.id]: o }); return [s.label, `${whole(o)} ${s.unit}`.trim() + (o === settings[s.id] ? '（目前）' : ''), whole(work), `${num(work / now)} 倍`]; }))}/>
    <p className={styles.note} role="status" aria-live="polite">目前一共處理 <strong>{whole(now)}</strong> 個數字。</p>
  </>;
}

// ---- GE7: attention -------------------------------------------------------------------------------------------------
const ATTENTION_LABEL: Record<AttentionView, string> = { words: '一個詞看哪裡', patches: '一塊看哪些詞' };
/** Every place with the largest share: equal ones are told as equal. */
const tops = (list: readonly number[]) => { const top = high(list); return list.flatMap((v, i) => top - v < 1e-9 ? [i] : []); };
export function AttentionExplorerView({ explorer: x }: { explorer: AttentionExplorer }) {
  const first = { word: 0, patch: 0, without: -1 }, side = Math.round(Math.sqrt(x.patches.length));
  const [view, setView] = useState<AttentionView>(x.views[0]), [picks, setPicks] = useState(first), words = x.words.filter((_, i) => i !== picks.without);
  const rows = useMemo(() => { const keys = x.words.filter((_, i) => i !== picks.without).map(w => w.key); return x.patches.map(p => attend(p.query, keys)); }, [x, picks.without]);
  const set = (p: Partial<typeof first>) => setPicks(now => ({ ...now, ...p })), word = words.includes(x.words[picks.word]) ? x.words[picks.word] : words[0], at = words.indexOf(word), place = (i: number) => `第 ${Math.floor(i / side) + 1} 列第 ${i % side + 1} 塊`;
  const mine = rows.map(r => r[at]), most = tops(mine), shares = rows[picks.patch], top = tops(shares);
  return <ExplorerFrame kind="attention" {...x} labels={ATTENTION_LABEL} view={view} setView={setView} restore={() => setPicks(first)}>
    <p className={styles.illustrative}>示意資料：每個詞與每一塊的向量由課程撰寫，用來說明算法，不是真正模型的權重。</p>
    <div className={styles.controls}>
      {view === 'words' ? <Choose label="看哪個詞" value={String(x.words.indexOf(word))} options={words.map(w => ({ id: String(x.words.indexOf(w)), label: w.label }))} set={v => set({ word: Number(v) })}/>
        : <Choose label="看哪一塊" value={String(picks.patch)} options={x.patches.map((p, i) => ({ id: String(i), label: `${place(i)}：${p.label}` }))} set={v => set({ patch: Number(v) })}/>}
      {x.words.length > 2 && <Choose label="從提示詞拿掉" value={String(picks.without)} options={[{ id: '-1', label: '不拿掉' }, ...x.words.map((w, i) => ({ id: String(i), label: w.label }))]} set={v => set({ without: Number(v) })}/>}
    </div>
    <p className={base.muted}>提示詞：{words.map(w => w.label).join('、')}</p>
    {view === 'words' ? <>
      <div className={styles.lampRow}><Lamps pixels={mine} label={`每一塊分給「${word.label}」多少注意力；數字見下方表格`}/></div>
      <p className={styles.note} role="status" aria-live="polite">愈亮，分給「<strong>{word.label}</strong>」的注意力愈多。{most.length === mine.length ? '每一塊都一樣多' : <>最多的是{most.map(i => `${place(i)}（${x.patches[i].label}）`).join('、')}</>}，<strong>{percent(mine[most[0]])}</strong>。</p>
      <Table name={`每一塊分給「${word.label}」多少`} head={['哪一塊', '畫面的內容', '注意力']} rows={x.patches.map((p, i) => [place(i), p.label, percent(mine[i])])}/>
    </> : <>
      <p className={styles.note} role="status" aria-live="polite">{place(picks.patch)}（{x.patches[picks.patch].label}）{top.length === words.length ? '沒有特別注意哪個詞，平均分給每一個' : <>最注意{top.map(i => `「${words[i].label}」`).join('與')}</>}，<strong>{percent(shares[top[0]])}</strong>。每一塊分給所有詞的注意力加起來是 100%。</p>
      <Table name="這一塊分給每個詞多少" head={['詞', '注意力']} rows={words.map((w, i) => [w.label, percent(shares[i])])}/>
    </>}
  </ExplorerFrame>;
}

// ---- GE8: several conditions ----------------------------------------------------------------------------------------
const CONTROL_LABEL: Record<ControlView, string> = { ends: '走到哪裡', weights: '比較權重' };
const AXIS: Axis = axisFor(-3, 3), inside = (v: readonly number[]) => v.every(c => Math.abs(c) <= 3);
interface Held { weights: number[]; seed: number; which: number }
export function ControlExplorerView({ explorer: x }: { explorer: ControlExplorer }) {
  const first: Held = { weights: x.start, seed: x.seed, which: 0 }, [view, setView] = useState<ControlView>(x.views[0]), [held, setHeld] = useState(first), [a, b] = x.traits;
  return <ExplorerFrame kind="control" {...x} labels={CONTROL_LABEL} view={view} setView={setView} restore={() => setHeld(first)}>
    <ToyNote/>
    <div className={styles.controls}>
      {x.conditions.map((c, i) => <Choose key={c.label} label={`${c.label}的權重`} value={String(held.weights[i])} options={inOrder(x.weights).map(w => ({ id: String(w), label: w ? String(w) : '0（沒有作用）' }))} set={v => setHeld(h => ({ ...h, weights: h.weights.map((w, k) => k === i ? Number(v) : w) }))}/>)}
      {view === 'weights' && x.conditions.length > 1 && <Choose label="比較哪一個條件" value={String(held.which)} options={x.conditions.map((c, i) => ({ id: String(i), label: c.label }))} set={v => setHeld(h => ({ ...h, which: Number(v) }))}/>}
      <Seed label="亂數種子" seed={held.seed} set={seed => setHeld(h => ({ ...h, seed }))}/>
    </div>
    <p className={base.muted}>{x.conditions.map(c => `${c.label}要的是${x.traits[c.trait].name}「${x.traits[c.trait].values[c.value]}」`).join('；')}。橫向是{a.name}（由左到右：{a.values.join('、')}），縱向是{b.name}（由下到上：{b.values.join('、')}）。</p>
    {view === 'ends' ? <Ends x={x} held={held}/> : <Weights x={x} held={held}/>}
  </ExplorerFrame>;
}
const most = (counts: readonly number[]) => counts.indexOf(high(counts));
function Ends({ x, held: { weights, seed } }: { x: ControlExplorer; held: Held }) {
  const all = useMemo(() => grid(x), [x]), { ends, counts } = useMemo(() => { const ends = controlledEnds(x, weights, seed); return { ends, counts: tally(x.traits, ends) }; }, [x, weights, seed]), rows = x.traits.flatMap((t, d) => t.values.map((v, k) => [`${t.name}：${v}`, `${counts[d][k]}／${TRIES}`]));
  return <>
    <Plot x={AXIS} y={AXIS} xName={x.traits[0].name} yName={x.traits[1].name} label={`${TRIES} 份雜訊的終點；統計見下方表格`}>{(px, py) => <>
      {all.examples.map((e, i) => <g key={i} className={styles.point} data-series={all.values[i][0]}>{MARKERS[all.values[i][0]](px(e.values[0]), py(e.values[1]))}</g>)}
      {ends.filter(inside).map((e, i) => <path key={i} d={`M${px(e[0]) - 4} ${py(e[1]) - 4}l8 8m0 -8l-8 8`} className={styles.spot}/>)}</>}</Plot>
    <p className={base.muted}>彩色的點是範例，叉是 {TRIES} 份不同的純雜訊走 {x.steps} 步之後的終點。</p>
    <p className={styles.note} role="status" aria-live="polite">最多的是{x.traits.map((t, d) => `${t.name}「${t.values[most(counts[d])]}」${counts[d][most(counts[d])]}／${TRIES}`).join('，')}。</p>
    <Table name="終點最接近哪一種" head={['特徵', '幾次']} rows={rows}/>
  </>;
}
/** One weight's counts, worked out between two answers to the reader. */
function Counts({ x, weights, seed, trait }: { x: ControlExplorer; weights: number[]; seed: number; trait: number }) {
  return <>{useMemo(() => tally(x.traits, controlledEnds(x, weights, seed))[trait].map((n, k) => `${x.traits[trait].values[k]} ${n}`).join('、'), [x, weights, seed, trait])}</>;
}
function Weights({ x, held }: { x: ControlExplorer; held: Held }) {
  const late = useDeferredValue<Held | null>(held, null), lists = useMemo(() => inOrder(x.weights).map(w => held.weights.map((v, i) => i === held.which ? w : v)), [x, held]);
  return <>
    <p className={base.muted}>只換「{x.conditions[held.which].label}」的權重，其他條件維持上面選的。每一格數 {TRIES} 份雜訊的終點。</p>
    <Table name="權重的影響" head={['權重', ...x.traits.map(t => t.name)]} rows={lists.map(weights => [String(weights[held.which]), ...x.traits.map((t, d) => late === held ? <Counts key={t.name} x={x} weights={weights} seed={held.seed} trait={d}/> : '…')])}/>
  </>;
}
