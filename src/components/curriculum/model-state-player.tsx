'use client';

import { useState } from 'react';
import { RotateCcw, Undo2 } from 'lucide-react';
import { kindLabel, profileOf, quote } from '@/lib/model/profiles';
import { eventsOf, guardsUsed, playMachine, startState, stepText } from '@/lib/model/state';
import { MODEL_LIMITS, type ModelDiagram, type ModelEvent } from '@/lib/model/types';
import { LoadingGate } from './hydration-gate';
import base from './curriculum.module.css';
import styles from './model-editor.module.css';

/*
 * MD5: a state machine run by the reader (§5.6.3): which guards hold, then one event at a time. Each event is
 * announced (aria-live) with what it did and the state the machine is in; the events sent so far are listed, the last
 * one can be taken back. The events are replayed on every change, so in the editor the list always tells what the
 * learner's diagram does now. Loaded with the editor (model-lazy.tsx); an example shows it when it says `play`.
 */
export function StatePlayer({ diagram, title }: { diagram: ModelDiagram; title: string }) {
  const [sent, setSent] = useState<readonly ModelEvent[]>([]), [holds, setHolds] = useState<readonly string[]>([]);
  const p = profileOf(diagram), events = eventsOf(diagram), guards = guardsUsed(diagram), { steps, at } = playMachine(diagram, sent), full = sent.length >= MODEL_LIMITS.play;
  return <LoadingGate><div className={styles.part} role="group" aria-label={`${title}：逐一送出事件`}>
    <h4>逐一送出事件</h4>
    {!startState(diagram) || !at || !events.length ? <p className={base.muted}>{at ? '圖上的轉移還沒有寫事件，沒有事件可以送出。' : '圖上還沒有起始點指出一開始在哪個狀態，還不能送出事件。'}</p> : <>
      {guards.length > 0 && <fieldset className={styles.add}>
        <legend>現在成立的守衛</legend>
        {guards.map(g => <label key={g} style={{ display: 'inline-flex', alignItems: 'center', gap: 8, minHeight: 44 }}>
          <input type="checkbox" style={{ width: 20, height: 20 }} checked={holds.includes(g)} onChange={ev => setHolds(ev.target.checked ? [...holds, g] : holds.filter(x => x !== g))}/>[{g}]</label>)}
      </fieldset>}
      <p aria-live="polite">{steps.length ? `第 ${steps.length} 個事件：${stepText(steps.at(-1)!)}` : '還沒有送出事件。'}現在在{kindLabel(p, at.kind)}<strong>{quote(at.name)}</strong>。</p>
      <div className={base.vizControls} role="group" aria-label="送出一個事件">
        {events.map(event => <button key={event} type="button" disabled={full} onClick={() => setSent([...sent, { event, ...holds.length ? { holds } : {} }])}>{event}</button>)}
      </div>
      <div className={base.vizControls}>
        <button type="button" onClick={() => setSent(sent.slice(0, -1))}><Undo2 size={14} aria-hidden/>收回上一個事件</button>
        <button type="button" onClick={() => setSent([])}><RotateCcw size={14} aria-hidden/>重新開始</button>
      </div>
      {steps.length > 0 && <ol aria-label="送出的事件" style={{ listStyle: 'decimal', margin: 0, paddingLeft: 24 }}>{steps.map((s, i) => <li key={i}>{stepText(s)}</li>)}</ol>}
      {full && <p className={base.muted}>最多送出 {MODEL_LIMITS.play} 個事件；按「重新開始」可以再試一次。</p>}
      <p className={base.muted}>「被拒絕」是本站的說法：UML 本身會直接略過目前狀態沒有在等的事件，不算錯誤。</p>
    </>}
  </div></LoadingGate>;
}
