'use client';

import { quote } from '@/lib/model/profiles';
import { eventsOf, isIgnored } from '@/lib/model/state';
import type { ModelDiagram, ModelExercise, ModelNode } from '@/lib/model/types';
import type { Change } from './model-editor-class';
import styles from './model-editor.module.css';

/*
 * MD5: the editor's part for state machines, loaded with model-editor.tsx: a transition's guard and action, from the
 * exercise's lists (shown only when it has them), and the events a state ignores, as checkboxes in the state's row
 * (shown only when the exercise asks every state to say what it does with every event, `state.unhandled`).
 */

/** What a transition has besides its event. */
export interface Does { guard?: string; action?: string }
/** No guard and no action. */
export const NOTHING: Does = {};
/** A transition's guard and action, only those written. */
export const doesOf = (d: Does): Does => ({ ...d.guard ? { guard: d.guard } : {}, ...d.action ? { action: d.action } : {} });

/** A transition's guard and action as two selects; `prefix` is what they belong to, `focus` the relationship's id in its row. */
export function DoesSelects({ exercise, prefix, value, onChange, focus }: { exercise: ModelExercise; prefix: string; value: Does; onChange: (v: Does, part: keyof Does) => void; focus?: string }) {
  const select = (part: keyof Does, name: string, offered: readonly string[] | undefined) => !offered?.length ? null : <label className={styles.field}><span>{name}</span>
    <select data-focus={focus ? `${part}:${focus}` : undefined} aria-label={`${prefix}${focus ? '的' : '：'}${name}`} value={value[part] ?? ''} onChange={ev => onChange({ ...doesOf(value), [part]: ev.target.value }, part)}>
      <option value="">（不寫{name}）</option>
      {offered.map(x => <option key={x} value={x}>{x}</option>)}
    </select></label>;
  return <>{select('guard', '守衛', exercise.guards)}{select('action', '動作', exercise.actions)}</>;
}

/** Whether the exercise asks for the events a state ignores. */
const asksIgnored = (e: ModelExercise) => !!e.rules?.includes('state.unhandled') || e.checks.some(c => c.check === 'rule' && c.rule === 'state.unhandled');

/** The events a state ignores on purpose: one checkbox per event the machine knows. */
export function IgnoredEvents({ exercise, diagram, node, change }: { exercise: ModelExercise; diagram: ModelDiagram; node: ModelNode; change: Change }) {
  if (diagram.notation !== 'state' || node.kind !== 'state' || !asksIgnored(exercise)) return null;
  const events = eventsOf(diagram);
  if (!events.length) return null;
  function set(event: string, ignored: boolean) {
    const rest = (diagram.ignores ?? []).filter(x => x.node !== node.id || x.event !== event);
    const ignores = ignored ? [...rest, { node: node.id, event }] : rest;
    const next: ModelDiagram = { ...diagram, ignores };
    if (!ignores.length) delete next.ignores;
    change(next, `${quote(node.name)}${ignored ? '現在忽略' : '不再忽略'}${quote(event)}。`);
  }
  return <div role="group" aria-label={`${quote(node.name)}忽略的事件`} style={{ marginBottom: 8 }}>
    <span>忽略的事件</span>
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0 16px' }}>{events.map(event => <label key={event} style={{ display: 'inline-flex', alignItems: 'center', gap: 8, minHeight: 44 }}>
      <input type="checkbox" style={{ width: 20, height: 20 }} checked={isIgnored(diagram, node.id, event)} onChange={ev => set(event, ev.target.checked)}/>{event}</label>)}</div>
  </div>;
}
