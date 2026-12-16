'use client';

import { useMemo, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { average, beam, MAX_WIDTH, probability, ranked, repeat, type Sentence } from '@/lib/llm/decoder';
import { STOP_WORDS, type BeamExplorer, type DecoderExplorer, type RepeatExplorer } from '@/lib/llm/lesson';
import { LoadingGate } from './hydration-gate';
import { fixed, ILLUSTRATIVE, percent, shown } from './llm-words';
import { Rich } from './rich';
import { Stepper } from './visualizations';
import base from './curriculum.module.css';
import styles from './llm-explorer.module.css';

/*
 * ENG-LLM-B (docs/curriculum/LLM0_LANGUAGE_MODEL_CAPABILITY.md §15.4 B): beam search step by step, and the repetition
 * penalty with stop sequences. The engine is src/lib/llm/decoder.ts; sentences are lists with their numbers in words, so
 * nothing is said by a drawing or a colour alone.
 */
const signed = (v: number, digits = 2) => fixed(v, digits).replace('-', '−');
/** A sentence as it reads: the prompt, what was written, and a word for the end token. */
const reads = (prompt: readonly string[], s: Sentence) => `${shown([...prompt, ...s.done ? s.tokens.slice(0, -1) : s.tokens].join(''))}${s.done ? '（結束）' : '…'}`;

export function DecoderExplorerView({ explorer }: { explorer: DecoderExplorer }) {
  return <LoadingGate><div className={base.example} data-llm-explorer={explorer.view}>
    <h3>{explorer.title}</h3>
    <p className={base.muted}><Rich text={explorer.description}/></p>
    <p className={styles.illustrative}>{ILLUSTRATIVE}</p>
    {explorer.view === 'beam' ? <BeamView explorer={explorer}/> : <RepeatView explorer={explorer}/>}
  </div></LoadingGate>;
}

function Choice<T extends string | number>({ name, all, value, set }: { name: string; all: readonly { value: T; label: string }[]; value: T; set: (v: T) => void }) {
  return <><p className={styles.field} aria-hidden>{name}</p><div className={styles.presets} role="group" aria-label={name}>
    {all.map(o => <button key={o.value} type="button" aria-pressed={o.value === value} onClick={() => set(o.value)}>{o.label}</button>)}
  </div></>;
}

function BeamView({ explorer }: { explorer: BeamExplorer }) {
  const { model, prompt, most } = explorer;
  const [width, setWidth] = useState(explorer.width), [at, setAt] = useState(0), [by, setBy] = useState<'total' | 'average'>('total');
  const all = useMemo(() => Array.from({ length: MAX_WIDTH }, (_, i) => beam(model, prompt, i + 1, most)), [model, prompt, most]);
  const result = all[width - 1], step = at > 0 ? result.steps[at - 1] : undefined, before = at > 1 ? result.steps[at - 2].all.filter(s => s.kept) : undefined, last = at === result.steps.length;
  const choose = (w: number) => { setWidth(w); setAt(0); };
  return <>
    <Choice name="beam 寬度（每一步留下幾句）" all={all.map((_, i) => ({ value: i + 1, label: i ? `${i + 1} 句` : '1 句（greedy）' }))} value={width} set={choose}/>
    <div className={base.vizControls}><button type="button" onClick={() => { choose(explorer.width); setBy('total'); }}><RotateCcw size={14} aria-hidden/>恢復預設設定</button></div>
    <h4 className={styles.subhead}>一步一步搜尋</h4>
    <Stepper at={at} count={result.steps.length + 1} set={setAt} unit="搜尋" label={(n, count) => n === 0 ? `尚未開始（共 ${count - 1} 步）` : `搜尋 ${n}／${count - 1}`}/>
    <div className={styles.note} aria-live="polite">{step
      ? <p>第 {at} 步：比較 {step.all.length} 句，留下分數最高的 {step.all.filter(s => s.kept).length} 句。到這裡共問了模型 {step.asked} 次。{last ? '留下的句子都結束了，搜尋完成。' : ''}</p>
      : <p>{prompt.length ? `從提示「${shown(prompt.join(''))}」開始。` : '還沒有寫任何字。'}每一步把留下的每一句接上所有候選 token，再只留下分數最高的 {width} 句。</p>}</div>
    {step && <ol className={`${styles.bars} ${styles.aligned}`} aria-label={`第 ${at} 步的句子（依分數排序）`}>
      {step.all.map(s => <li key={s.tokens.join('|')} data-kept={s.kept}>
        <span className={styles.barToken}>{reads(prompt, s)}</span>
        <span className={styles.barTrack} aria-hidden><span className={styles.barFill} style={{ width: `${probability(s) * 100}%` }}/></span>
        <span className={styles.barText}>{s.kept ? '留下' : '刪掉'} · 機率 {fixed(probability(s), 4)}<small>分數 {signed(s.score)}{before ? ` · 接在上一步的第 ${s.from + 1} 句` : ''}</small></span>
      </li>)}
    </ol>}
    {last && <>
      <Choice name="最後怎麼排名" all={[{ value: 'total', label: '分數總和' }, { value: 'average', label: '每個 token 的平均分數' }]} value={by} set={setBy}/>
      <ol className={styles.ranking} aria-label="最後的排名">{ranked(result.kept, by).map(s => <li key={s.tokens.join('|')}><strong>{reads(prompt, s)}</strong>：總和 {signed(s.score)}，{s.tokens.length} 個 token，平均 {signed(average(s))}</li>)}</ol>
    </>}
    <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="四種寬度的結果">
      <table className={styles.table}><caption>四種寬度的結果（依分數總和）</caption>
        <thead><tr><th scope="col">寬度</th><th scope="col">第一名</th><th scope="col">整句機率</th><th scope="col">問模型幾次</th></tr></thead>
        <tbody>{all.map((r, i) => <tr key={i} data-near={i + 1 === width || undefined}><th scope="row">{i + 1}</th><td>{reads(prompt, r.kept[0])}</td><td>{fixed(probability(r.kept[0]), 4)}</td><td>{r.asked}</td></tr>)}</tbody>
      </table>
    </div>
    <p className={base.muted}>分數是每個 token 的機率取自然對數後相加，所以越接近 0，整句機率越高。結束 token 也算一個 token。</p>
  </>;
}

const NO_STOP = '';
function RepeatView({ explorer }: { explorer: RepeatExplorer }) {
  const { model, prompt, most } = explorer;
  const [penalty, setPenalty] = useState(explorer.penalty), [stop, setStop] = useState(explorer.stop ?? NO_STOP), [at, setAt] = useState(0);
  const result = useMemo(() => repeat(model, prompt, { penalty, stops: stop ? [stop] : [], most }), [model, prompt, penalty, stop, most]);
  const choosing = explorer.penalties.length > 1, step = at > 0 ? result.steps[at - 1] : undefined, last = at === result.steps.length, written = result.steps.slice(0, at).map(s => s.rows[s.chosen].token);
  const order = step ? step.rows.map((_, i) => i).sort((a, b) => step.rows[b].after - step.rows[a].after || a - b) : [];
  return <>
    {explorer.penalties.length > 1 && <Choice name="重複懲罰" all={explorer.penalties.map(v => ({ value: v, label: v === 1 ? '1（不懲罰）' : String(v) }))} value={penalty} set={v => { setPenalty(v); setAt(0); }}/>}
    {explorer.stops.length > 0 && <Choice name="停止序列" all={[{ value: NO_STOP, label: '不使用' }, ...explorer.stops.map(s => ({ value: s, label: `「${shown(s)}」` }))]} value={stop} set={v => { setStop(v); setAt(0); }}/>}
    <div className={base.vizControls}><button type="button" onClick={() => { setPenalty(explorer.penalty); setStop(explorer.stop ?? NO_STOP); setAt(0); }}><RotateCcw size={14} aria-hidden/>恢復預設設定</button></div>
    <h4 className={styles.subhead}>逐步生成（每一步都選機率最高的）</h4>
    <ol className={styles.tokens} aria-label={`目前的 token（提示 ${prompt.length} 個，已生成 ${at} 個）`}>
      {[...prompt, ...written].map((t, i) => <li key={i} className={styles.token} data-tone={i % 6} data-prompt={i < prompt.length || undefined} data-new={at > 0 && i === prompt.length + at - 1 || undefined}>
        <span className={styles.tokenText}>{shown(t)}</span><span className={styles.tokenId}>{i < prompt.length ? '提示' : `第 ${i - prompt.length + 1} 個`}</span></li>)}
    </ol>
    <Stepper at={at} count={result.steps.length + 1} set={setAt} unit="生成" label={(n, count) => n === 0 ? `尚未生成（共 ${count - 1} 步）` : `生成 ${n}／${count - 1}`}/>
    <div className={styles.note} aria-live="polite">{step
      ? <><p>第 {at} 步選了「{shown(step.rows[step.chosen].token)}」，機率 {percent(step.rows[step.chosen].share)}。</p>
        {last && <p>停止的原因：{STOP_WORDS[result.stop]}{result.by ? `「${shown(result.by)}」` : ''}。輸出的文字：「{shown(result.text)}」</p>}</>
      : <p>從提示「{shown(prompt.join(''))}」開始，最多生成 {most} 個 token。{choosing && '提示裡的 token 也算出現過。'}</p>}</div>
    {step && <ol className={`${styles.bars} ${styles.aligned}`} aria-label={`第 ${at} 步的候選 token（${choosing ? '依懲罰後的 logit' : '依 logit'}排序）`}>
      {order.map(i => step.rows[i]).map((r, i) => <li key={r.token} data-kept={i === 0}>
        <span className={styles.barToken}>{shown(r.token)}</span>
        <span className={styles.barTrack} aria-hidden><span className={styles.barFill} style={{ width: `${r.share * 100}%` }}/>{choosing && <span className={styles.barBase} style={{ left: `${r.plain * 100}%` }}/>}</span>
        <span className={styles.barText}>{percent(r.share)}{i === 0 ? ' · 選中' : ''}<small>{!choosing ? `logit ${signed(r.before)}` : r.seen ? `出現過：logit ${signed(r.before)} → ${signed(r.after)}` : `沒出現過：logit ${signed(r.before)}`}</small></span>
      </li>)}
    </ol>}
    {choosing && <p className={base.muted}>長條是加上懲罰後的機率，細線是沒有懲罰時的機率。出現過的 token：logit 大於 0 就除以懲罰值，小於 0 就乘以懲罰值。</p>}
  </>;
}
