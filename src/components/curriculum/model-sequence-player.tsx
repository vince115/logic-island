'use client';

import { useState } from 'react';
import { kindLabel, profileOf, quote } from '@/lib/model/profiles';
import { control, expand, guardsOf } from '@/lib/model/sequence';
import type { ModelDiagram } from '@/lib/model/types';
import { Stepper } from './visualizations';
import { LoadingGate } from './hydration-gate';
import base from './curriculum.module.css';
import styles from './model-editor.module.css';

/*
 * MD4: the messages a scenario really sends (§5.6.3), chosen by the reader: which guards hold and how often a loop
 * repeats, then one message at a time with the shared stepper. Each step is announced (aria-live) with who has control
 * after it. Loaded with the editor (model-lazy.tsx); an example shows it when it says `play`, the editor for the
 * learner's own diagram.
 */
export function SequencePlayer({ diagram, title }: { diagram: ModelDiagram; title: string }) {
  const { choices, loops } = guardsOf(diagram), p = profileOf(diagram);
  const [off, setOff] = useState<readonly string[]>([]), [times, setTimes] = useState<Readonly<Record<string, number>>>({}), [at, setAt] = useState(0);
  const name = (id: string) => quote(diagram.nodes.find(n => n.id === id)?.name ?? id);
  const sent = expand(diagram, { holds: choices.filter(g => !off.includes(g)), times }), now = Math.min(at, sent.length - 1);
  const { holders } = control(diagram, sent.map(message => ({ message })));
  const text = (i: number) => { const e = diagram.edges[sent[i]]; return `${name(e.from)} → ${name(e.to)}${e.label ? `：${e.label}` : ''}（${kindLabel(p, e.kind)}）`; };
  return <LoadingGate><div className={styles.part} role="group" aria-label={`${title}：依情境展開`}>
    <h4>依情境展開</h4>
    {choices.length + loops.length > 0 && <fieldset className={styles.add}>
      <legend>情境</legend>
      {choices.map(g => <label key={g} style={{ display: 'inline-flex', alignItems: 'center', gap: 8, minHeight: 44 }}>
        <input type="checkbox" style={{ width: 20, height: 20 }} checked={!off.includes(g)} onChange={ev => { setOff(ev.target.checked ? off.filter(x => x !== g) : [...off, g]); setAt(0); }}/>[{g}] 成立</label>)}
      {loops.map(g => <label key={g} className={styles.field}><span>[{g}] 重複</span>
        <select value={times[g] ?? 1} onChange={ev => { setTimes({ ...times, [g]: Number(ev.target.value) }); setAt(0); }}>{[0, 1, 2, 3].map(n => <option key={n} value={n}>{n} 次</option>)}</select></label>)}
    </fieldset>}
    {!sent.length ? <p className={base.muted}>這個情境沒有送出任何訊息。</p> : <>
      <Stepper at={now} count={sent.length} set={setAt} unit="訊息"/>
      <p aria-live="polite">第 {now + 1} 則：{text(now)}{sent[now] === now ? '' : `，圖上的第 ${sent[now] + 1} 則`}。這時控制權在{name(holders[now])}。</p>
      <ol role="list" aria-label="這個情境送出的訊息" style={{ listStyle: 'none', padding: 0 }}>{sent.map((_, i) => <li key={i} aria-current={i === now ? 'step' : undefined} style={i === now ? { fontWeight: 700 } : undefined}>{i + 1}. {text(i)}</li>)}</ol>
    </>}
  </div></LoadingGate>;
}
