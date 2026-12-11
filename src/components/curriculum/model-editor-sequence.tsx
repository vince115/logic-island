'use client';

import { useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { kindLabel, normName, PROFILES, quote } from '@/lib/model/profiles';
import { ruleFailures } from '@/lib/model/rules';
import { ELSE, isElse, lifelineText } from '@/lib/model/sequence';
import { addMessage, keepMessages, moveMessage } from '@/lib/model/sequence-edit';
import { fragmentText } from '@/lib/model/sequence-rules';
import type { ModelDiagram, ModelEdge, ModelExercise, ModelFragment, ModelOperand } from '@/lib/model/types';
import { nextId, type Change } from './model-editor-class';
import activities from './db-activities.module.css';
import styles from './model-editor.module.css';

/*
 * MD4: the editor's part for sequence diagrams, loaded with model-editor.tsx, in the place of its relationships: the
 * messages in order (「新增訊息」 at the end or before another one; 「上移／下移」 moves one, said as 「「借書()」現在是第 3
 * 則訊息」), and the fragments around them (each part's guard, first and last message). A fragment whose structure is
 * wrong says so in its own row at once. Every control is a native select or button with a name, like the rest of the
 * editor.
 */

interface Props { exercise: ModelExercise; diagram: ModelDiagram; change: Change; violations: ReadonlyMap<string, readonly string[]>; checked: boolean; id: string }
type SelectOption = readonly [value: string, text: string];

function Select({ label, name, value, options, onChange, focus, empty }: { label: string; name: string; value: string; options: readonly SelectOption[]; onChange: (v: string) => void; focus?: string; /** What an empty list says. */ empty?: string }) {
  return <label className={styles.field}><span>{label}</span>
    <select data-focus={focus} aria-label={name} value={value} onChange={ev => onChange(ev.target.value)} disabled={!options.length}>
      {options.length ? options.map(([v, t]) => <option key={v} value={v}>{t}</option>) : <option value="">{empty}</option>}
    </select></label>;
}

/** The exercise's list, and whatever the diagram already writes there. */
const withOwn = (list: readonly string[] | undefined, own?: string): string[] => [...list ?? [], ...own && !list?.some(x => normName(x) === normName(own)) ? [own] : []];
const needsText = (kind: string) => kind === 'sync' || kind === 'async';

export function SequenceParts(props: Props) {
  const hasFragments = !!props.exercise.guards?.length || !!props.diagram.fragments?.length;
  return <><Messages {...props}/>{hasFragments && <Fragments {...props}/>}</>;
}

/** A message in a list: 第 3 則：借書(). */
const messageOption = (e: ModelEdge, i: number): SelectOption => [e.id, `第 ${i + 1} 則：${e.label?.trim() || kindLabel(PROFILES.sequence, e.kind)}`];

function Messages({ exercise, diagram, change, violations, checked, id }: Props) {
  const p = PROFILES[diagram.notation], kinds = Object.keys(p.edges), labels = exercise.labels ?? [];
  const [kind, setKind] = useState(kinds[0]), [pickedFrom, setFrom] = useState(''), [pickedTo, setTo] = useState(''), [pickedLabel, setLabel] = useState(''), [before, setBefore] = useState('');
  const info = p.edges[kind], at = new Map(diagram.nodes.map(n => [n.id, n]));
  const name = (nodeId: string) => quote(at.get(nodeId)?.name ?? nodeId);
  const option = (n: ModelDiagram['nodes'][number]): SelectOption => [n.id, `${kindLabel(p, n.kind)}：${lifelineText(n)}`];
  const froms = diagram.nodes.filter(n => info.ends.some(([f]) => f === n.kind)), from = froms.find(n => n.id === pickedFrom) ?? froms[0];
  const tos = from ? diagram.nodes.filter(n => (info.self || n.id !== from.id) && info.ends.some(([f, t]) => f === from.kind && t === n.kind)) : [];
  const to = tos.find(n => n.id === pickedTo) ?? tos.find(n => n.id !== from?.id) ?? tos[0];
  const texts: SelectOption[] = [...needsText(kind) ? [] : [['', '（不寫訊息）'] as const], ...labels.map(l => [l, l] as const)];
  const label = texts.some(([v]) => v === pickedLabel) ? pickedLabel : texts[0]?.[0] ?? '';
  const sentence = (e: ModelEdge) => `${kindLabel(p, e.kind)}：${name(e.from)} → ${name(e.to)}${e.label ? `：${e.label}` : ''}`;
  const called = (e: ModelEdge) => e.label ? quote(e.label) : kindLabel(p, e.kind);
  const place = diagram.edges.some(e => e.id === before) ? before : '';

  function add() {
    if (!from || !to || (needsText(kind) && !label)) return;
    const e: ModelEdge = { id: nextId('e', diagram.edges), kind, from: from.id, to: to.id, ...label ? { label } : {} }, next = addMessage(diagram, e, place || undefined);
    change(next, `已新增第 ${next.edges.indexOf(e) + 1} 則訊息，${sentence(e)}。`, `row:${e.id}`);
  }
  function move(e: ModelEdge, by: -1 | 1) {
    const next = moveMessage(diagram, e.id, by), now = next.edges.findIndex(x => x.id === e.id);
    // At either end the button just used is disabled, so the focus goes to the other one.
    const focus = now === 0 ? 'down' : now === next.edges.length - 1 ? 'up' : by < 0 ? 'up' : 'down';
    change(next, `${called(e)}現在是第 ${now + 1} 則訊息。`, `${focus}:${e.id}`);
  }
  function remove(e: ModelEdge) {
    const i = diagram.edges.indexOf(e), after = diagram.edges[i + 1] ?? diagram.edges[i - 1], next = keepMessages(diagram, x => x.id !== e.id);
    const lost = (diagram.fragments?.length ?? 0) - (next.fragments?.length ?? 0);
    change(next, `已刪除第 ${i + 1} 則訊息，${sentence(e)}${lost ? '；只包住它的片段也一起刪除' : ''}。`, after ? `row:${after.id}` : 'rel-kind');
  }
  function relabel(e: ModelEdge, text: string) {
    const changed: ModelEdge = { id: e.id, kind: e.kind, from: e.from, to: e.to, ...text ? { label: text } : {} };
    change({ ...diagram, edges: diagram.edges.map(x => x.id === e.id ? changed : x) }, `第 ${diagram.edges.indexOf(e) + 1} 則訊息${text ? `改成${quote(text)}` : '不寫訊息'}。`, `label:${e.id}`);
  }

  return <section className={styles.part} aria-labelledby={`${id}-messages`}>
    <h4 id={`${id}-messages`}>訊息（{diagram.edges.length}）</h4>
    <fieldset className={styles.add}>
      <legend>新增訊息</legend>
      <Select label="種類" name="新增訊息的種類" focus="rel-kind" value={kind} options={kinds.map(k => [k, `${p.edges[k].label}（${p.edges[k].option}）`])} onChange={v => { setKind(v); setFrom(''); setTo(''); setLabel(''); }}/>
      <Select label={info.roles![0]} name={`新增訊息：${info.roles![0]}`} value={from?.id ?? ''} options={froms.map(option)} empty="（先新增可以連接的元素）" onChange={v => { setFrom(v); setTo(''); }}/>
      <Select label={info.roles![1]} name={`新增訊息：${info.roles![1]}`} value={to?.id ?? ''} options={tos.map(option)} empty="（沒有可以連接的另一端）" onChange={setTo}/>
      <Select label="訊息" name="新增訊息：訊息" value={label} options={texts} empty="（沒有可以用的訊息）" onChange={setLabel}/>
      <Select label="順序" name="新增訊息的順序" value={place} options={[['', '排在最後'], ...diagram.edges.map((e, i): SelectOption => [e.id, `${messageOption(e, i)[1]} 之前`])]} onChange={setBefore}/>
      <button type="button" className={styles.button} onClick={add} disabled={!from || !to || (needsText(kind) && !label)}><Plus size={16} aria-hidden/>新增訊息</button>
    </fieldset>
    <ol className={styles.rows} style={{ gridTemplateColumns: 'minmax(0, 1fr)' }} aria-label="圖上的訊息，依時間排列">{diagram.edges.map((e, i) => {
      const bad = violations.has(e.id), count = diagram.edges.length;
      return <li key={e.id}><fieldset className={activities.term} data-ok={checked ? !bad : undefined}>
        <legend>第 {i + 1} 則　{sentence(e)}</legend>
        <div className={styles.rowControls}>
          <Select label="訊息" name={`第 ${i + 1} 則的訊息`} focus={`label:${e.id} row:${e.id}`} value={e.label ?? ''} onChange={v => relabel(e, v)}
            options={[...needsText(e.kind) ? [] : [['', '（不寫訊息）'] as const], ...withOwn(labels, e.label).map(l => [l, l] as const)]}/>
          <button type="button" className={styles.button} data-focus={`up:${e.id}`} aria-label={`上移：第 ${i + 1} 則 ${called(e)}`} disabled={i === 0} onClick={() => move(e, -1)}><ArrowUp size={16} aria-hidden/>上移</button>
          <button type="button" className={styles.button} data-focus={`down:${e.id}`} aria-label={`下移：第 ${i + 1} 則 ${called(e)}`} disabled={i === count - 1} onClick={() => move(e, 1)}><ArrowDown size={16} aria-hidden/>下移</button>
          <button type="button" className={styles.button} aria-label={`刪除訊息：第 ${i + 1} 則 ${called(e)}`} onClick={() => remove(e)}><Trash2 size={16} aria-hidden/>刪除</button>
        </div>
        {bad && <p className={activities.feedback}>違反：{violations.get(e.id)!.join('；')}</p>}
      </fieldset></li>;
    })}</ol>
  </section>;
}

const KIND_TEXT: Readonly<Record<string, string>> = { alt: 'alt（依情況擇一）', opt: 'opt（條件成立才做）', loop: 'loop（重複）' };
const STRUCTURE = ['seq.operands', 'seq.nesting'];

function Fragments({ exercise, diagram, change, violations, checked, id }: Props) {
  const p = PROFILES[diagram.notation], fragments = diagram.fragments ?? [], messages = diagram.edges.map(messageOption), ids = diagram.edges.map(e => e.id);
  const [kind, setKind] = useState('alt'), [pickedGuard, setGuard] = useState(''), [pickedFirst, setFirst] = useState(''), [pickedLast, setLast] = useState('');
  const guardOptions = (k: string, own?: string): SelectOption[] => [...withOwn(exercise.guards, own && !isElse(own) ? own : undefined), ...k === 'alt' || (own && isElse(own)) ? [ELSE] : []].map(g => [g, `[${g}]`] as const);
  const guards = guardOptions(kind), guard = guards.some(([v]) => v === pickedGuard) ? pickedGuard : guards[0]?.[0] ?? '';
  const first = ids.includes(pickedFirst) ? pickedFirst : ids[0] ?? '', last = ids.includes(pickedLast) && ids.indexOf(pickedLast) >= ids.indexOf(first) ? pickedLast : first;
  const wrong = ruleFailures(diagram, STRUCTURE);
  const withFragments = (list: ModelFragment[]): ModelDiagram => { const next: ModelDiagram = { ...diagram, fragments: list }; if (!list.length) delete next.fragments; return next; };
  const text = (list: ModelFragment[], f: ModelFragment) => fragmentText(withFragments(list), f);

  function add() {
    if (!guard || !first) return;
    const f: ModelFragment = { id: nextId('f', fragments), kind, operands: [{ guard, first, last }] }, list = [...fragments, f];
    change(withFragments(list), `已新增 ${text(list, f)}，守衛 [${guard}]。`, `row:${f.id}`);
  }
  function update(f: ModelFragment, operands: ModelOperand[], what: string, focus: string) {
    const next = { ...f, operands }, list = fragments.map(x => x.id === f.id ? next : x);
    change(withFragments(list), `${text(list, next)}${what}。`, focus);
  }
  function edit(f: ModelFragment, k: number, over: Partial<ModelOperand>, key: 'guard' | 'first' | 'last') {
    const what = key === 'guard' ? `的第 ${k + 1} 個操作數，守衛改成 [${over.guard}]` : `的第 ${k + 1} 個操作數，${key === 'first' ? '第一則' : '最後一則'}改成第 ${ids.indexOf(over[key]!) + 1} 則`;
    update(f, f.operands.map((o, i) => i === k ? { ...o, ...over } : o), what, `${key}:${f.id}:${k}`);
  }
  function addPart(f: ModelFragment) {
    const next = ids[ids.indexOf(f.operands.at(-1)!.last) + 1] ?? ids.at(-1)!, free = guardOptions(f.kind).map(([v]) => v).find(g => !f.operands.some(o => normName(o.guard) === normName(g))) ?? ELSE;
    update(f, [...f.operands, { guard: free, first: next, last: next }], `新增了第 ${f.operands.length + 1} 個操作數，守衛 [${free}]`, `guard:${f.id}:${f.operands.length}`);
  }
  function remove(f: ModelFragment) {
    const i = fragments.indexOf(f), after = fragments[i + 1] ?? fragments[i - 1];
    change(withFragments(fragments.filter(x => x.id !== f.id)), `已刪除 ${fragmentText(diagram, f)}，裡面的訊息還在。`, after ? `row:${after.id}` : 'add-fragment');
  }

  return <section className={styles.part} aria-labelledby={`${id}-fragments`}>
    <h4 id={`${id}-fragments`}>片段（{fragments.length}）</h4>
    <fieldset className={styles.add}>
      <legend>新增片段</legend>
      <Select label="種類" name="新增片段的種類" focus="add-fragment" value={kind} options={Object.keys(p.fragments!).map(k => [k, KIND_TEXT[k]])} onChange={v => { setKind(v); setGuard(''); }}/>
      <Select label="守衛" name="新增片段：守衛" value={guard} options={guards} empty="（沒有可以用的守衛）" onChange={setGuard}/>
      <Select label="第一則" name="新增片段：第一則訊息" value={first} options={messages} empty="（先新增訊息）" onChange={v => { setFirst(v); setLast(''); }}/>
      <Select label="最後一則" name="新增片段：最後一則訊息" value={last} options={messages.slice(Math.max(ids.indexOf(first), 0))} empty="（先新增訊息）" onChange={setLast}/>
      <button type="button" className={styles.button} onClick={add} disabled={!guard || !first}><Plus size={16} aria-hidden/>新增片段</button>
    </fieldset>
    <ul className={styles.rows} style={{ gridTemplateColumns: 'minmax(0, 1fr)' }} aria-label="圖上的片段">{fragments.map((f, i) => {
      const bad = violations.has(f.id), what = `第 ${i + 1} 個片段`, now = wrong.filter(x => x.elements?.includes(f.id));
      return <li key={f.id}><fieldset className={activities.term} data-ok={checked ? !bad : undefined}>
        <legend>{fragmentText(diagram, f)}</legend>
        {f.operands.map((o, k) => { const part = f.operands.length > 1 || f.kind === 'alt' ? `${what}的第 ${k + 1} 個操作數` : what; return <div key={k} className={styles.rowControls} role="group" aria-label={part}>
          <Select label={f.kind === 'alt' ? `操作數 ${k + 1} 的守衛` : '守衛'} name={`${part}的守衛`} focus={k ? `guard:${f.id}:${k}` : `guard:${f.id}:${k} row:${f.id}`} value={o.guard} options={guardOptions(f.kind, o.guard)} onChange={v => edit(f, k, { guard: v }, 'guard')}/>
          <Select label="第一則" name={`${part}的第一則訊息`} focus={`first:${f.id}:${k}`} value={o.first} options={messages} onChange={v => edit(f, k, { first: v }, 'first')}/>
          <Select label="最後一則" name={`${part}的最後一則訊息`} focus={`last:${f.id}:${k}`} value={o.last} options={messages} onChange={v => edit(f, k, { last: v }, 'last')}/>
          {f.operands.length > 1 && <button type="button" className={styles.button} aria-label={`刪除${part}`} onClick={() => update(f, f.operands.filter((_, j) => j !== k), `刪除了第 ${k + 1} 個操作數`, `row:${f.id}`)}><Trash2 size={16} aria-hidden/>刪除操作數</button>}
        </div>; })}
        <div className={styles.rowControls}>
          {f.kind === 'alt' && f.operands.length < 4 && <button type="button" className={styles.button} aria-label={`新增操作數：${what}`} onClick={() => addPart(f)}><Plus size={16} aria-hidden/>新增操作數</button>}
          <button type="button" className={styles.button} aria-label={`刪除片段：${what}`} onClick={() => remove(f)}><Trash2 size={16} aria-hidden/>刪除片段</button>
        </div>
        {now.map((x, j) => <p key={j} className={activities.feedback}>{x.message}</p>)}
        {bad && <p className={activities.feedback}>違反：{violations.get(f.id)!.join('；')}</p>}
      </fieldset></li>;
    })}</ul>
  </section>;
}
