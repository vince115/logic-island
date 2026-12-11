'use client';

import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { memberText, MEMBER_LABELS, sameMember, VISIBILITIES, VISIBILITY_NAMES } from '@/lib/model/class';
import { DEFAULT_MULTIPLICITIES } from '@/lib/model/multiplicity';
import { kindLabel, normName, PROFILES, quote, type NotationProfile } from '@/lib/model/profiles';
import type { ModelDiagram, ModelEdge, ModelExercise, ModelMember, ModelNode, ModelVisibility } from '@/lib/model/types';
import styles from './model-editor.module.css';

/*
 * MD3: the editor's part for class diagrams, loaded with model-editor.tsx: members from the exercise's member bank
 * (「新增成員」: a class, a member it may hold, and its visibility where the exercise asks for one), a class's member
 * list, the multiplicities of a relationship's two ends, and the kind of an element whose term offers several. Every
 * control is a native select or button with a name, like the rest of the editor.
 */

/** The editor's way of changing the diagram: the next diagram, what is said, and which control gets the focus. */
export type Change = (next: ModelDiagram, message: string, focus?: string) => void;
/** The next free id with that prefix. */
export const nextId = (prefix: string, taken: readonly { id: string }[]) => {
  let i = taken.length + 1;
  while (taken.some(x => x.id === `${prefix}${i}`)) i++;
  return `${prefix}${i}`;
};

const holds = (d: ModelDiagram, n: ModelNode) => PROFILES[d.notation].members?.[n.kind] ?? [];
const withNode = (d: ModelDiagram, n: ModelNode): ModelDiagram => ({ ...d, nodes: d.nodes.map(x => x.id === n.id ? n : x) });
const withMembers = (n: ModelNode, members: ModelMember[]): ModelNode => { const next: ModelNode = { ...n, members }; if (!members.length) delete next.members; return next; };
const what = (m: ModelMember) => `${MEMBER_LABELS[m.kind]}${quote(memberText(m))}`;
/** Whether a correct diagram says who may use a member: only then does the editor ask for visibilities. */
const asksVisibility = (e: ModelExercise) => [e.solution, ...e.alternatives ?? []].some(d => d.nodes.some(n => n.members?.some(m => m.visibility)));

function VisibilitySelect({ value, label, onChange, focus }: { value: ModelVisibility | ''; label: string; onChange: (v: ModelVisibility | '') => void; focus?: string }) {
  return <select data-focus={focus} aria-label={label} value={value} onChange={ev => onChange(ev.target.value as ModelVisibility | '')}>
    <option value="">（不寫可見性）</option>
    {VISIBILITIES.map(v => <option key={v} value={v}>{v} {VISIBILITY_NAMES[v]}</option>)}
  </select>;
}

/** 「新增成員」: a class of the diagram and a member of the bank that it may hold and does not have yet. */
export function MemberForm({ exercise, diagram, change }: { exercise: ModelExercise; diagram: ModelDiagram; change: Change }) {
  const p = PROFILES[diagram.notation];
  const [owner, setOwner] = useState(''), [picked, setPicked] = useState(''), [visibility, setVisibility] = useState<ModelVisibility | ''>('');
  const bank = exercise.members ?? [];
  if (!p.members || !bank.length) return null;
  const owners = diagram.nodes.filter(n => holds(diagram, n).length), node = owners.find(n => n.id === owner) ?? owners[0];
  const offered = node ? bank.filter(m => holds(diagram, node).includes(m.kind) && !node.members?.some(x => sameMember(x, m))) : [];
  const key = (m: ModelMember) => `${m.kind}:${memberText(m)}`, member = offered.find(m => key(m) === picked) ?? offered[0];
  const asks = asksVisibility(exercise) && member?.kind !== 'literal';
  function add() {
    if (!node || !member) return;
    const m: ModelMember = { ...member, ...asks && visibility ? { visibility } : {} };
    // With the last member it may hold, the bank is empty (disabled): the focus goes to the choice of class instead.
    change(withNode(diagram, withMembers(node, [...node.members ?? [], m])), `已在${quote(node.name)}新增${what(m)}。`, offered.length > 1 ? 'add-member' : 'add-owner');
    setPicked('');
  }
  return <fieldset className={styles.add}>
    <legend>新增成員</legend>
    <label className={styles.field}><span>加進</span>
      <select data-focus="add-owner" aria-label="新增成員：加進哪一個" value={node?.id ?? ''} onChange={ev => { setOwner(ev.target.value); setPicked(''); }} disabled={!owners.length}>
        {owners.length ? owners.map(n => <option key={n.id} value={n.id}>{kindLabel(p, n.kind)}：{n.name}</option>) : <option value="">（先新增類別）</option>}
      </select></label>
    <label className={styles.field}><span>成員庫中的成員</span>
      <select data-focus="add-member" aria-label="新增成員：成員庫中的成員" value={member ? key(member) : ''} onChange={ev => setPicked(ev.target.value)} disabled={!offered.length}>
        {offered.length ? offered.map(m => <option key={key(m)} value={key(m)}>{MEMBER_LABELS[m.kind]}：{memberText(m)}{m.abstract ? '（抽象）' : ''}</option>) : <option value="">（沒有可以加進去的成員）</option>}
      </select></label>
    {asks && <label className={styles.field}><span>可見性</span><VisibilitySelect label="新增成員的可見性" value={visibility} onChange={setVisibility}/></label>}
    <button type="button" className={styles.button} onClick={add} disabled={!node || !member}><Plus size={16} aria-hidden/>新增成員</button>
  </fieldset>;
}

/** A class's members in its row: each with its visibility (where the exercise asks for one) and a delete button. */
export function MemberList({ exercise, diagram, node, change }: { exercise: ModelExercise; diagram: ModelDiagram; node: ModelNode; change: Change }) {
  const members = node.members ?? [], asks = asksVisibility(exercise);
  if (!members.length) return null;
  const at = (i: number) => `member:${node.id}:${i}`;
  function remove(i: number) {
    const rest = members.filter((_, j) => j !== i);
    change(withNode(diagram, withMembers(node, rest)), `已從${quote(node.name)}刪除${what(members[i])}。`, rest.length ? at(Math.min(i, rest.length - 1)) : `row:${node.id}`);
  }
  function see(i: number, v: ModelVisibility | '') {
    const next: ModelMember = { ...members[i] };
    if (v) next.visibility = v; else delete next.visibility;
    change(withNode(diagram, withMembers(node, members.map((m, j) => j === i ? next : m))), `${quote(node.name)}的${what(next)}${v ? `現在是${VISIBILITY_NAMES[v]}` : '不寫可見性'}。`, at(i));
  }
  return <ul className={styles.members} aria-label={`${quote(node.name)}的成員`}>{members.map((m, i) => <li key={`${m.kind}:${memberText(m)}`}>
    <span className={styles.member}>{MEMBER_LABELS[m.kind]}：{memberText(m)}{m.abstract ? '（抽象）' : ''}</span>
    <span className={styles.memberControls}>
      {asks && m.kind !== 'literal' && <span className={styles.field}><VisibilitySelect focus={at(i)} label={`${quote(node.name)}的${what(m)}的可見性`} value={m.visibility ?? ''} onChange={v => see(i, v)}/></span>}
      <button type="button" className={styles.button} data-focus={asks && m.kind !== 'literal' ? undefined : at(i)} aria-label={`刪除成員：${quote(node.name)}的${memberText(m)}`} onClick={() => remove(i)}><Trash2 size={16} aria-hidden/>刪除</button>
    </span>
  </li>)}</ul>;
}

/** The kinds of element and group an exercise asks for (MD6: only those its terms are offered as, where the notation says so). */
export const offeredKinds = (p: NotationProfile, exercise: ModelExercise) => [...Object.keys(p.nodes), ...Object.keys(p.groups)].filter(k => !p.kindsFromTerms || exercise.terms.some(t => t.kinds.includes(k)));

/** The kinds an element may be changed to: those its term is offered as that can hold the members it has (none when there is only one). */
export function kindsOf(exercise: ModelExercise, diagram: ModelDiagram, node: ModelNode): string[] {
  const p = PROFILES[diagram.notation];
  if (!p.members && !p.kindsFromTerms) return [];
  const kinds = (exercise.terms.find(t => normName(t.name) === normName(node.name))?.kinds ?? [])
    .filter(k => k === node.kind || (Object.hasOwn(p.nodes, k) && (node.members ?? []).every(m => p.members?.[k]?.includes(m.kind))));
  return kinds.length > 1 ? kinds : [];
}

/** An element's kind, where it may be changed (a class, or an abstract class): changing it keeps its members and relationships. */
export function KindSelect({ exercise, diagram, node, change }: { exercise: ModelExercise; diagram: ModelDiagram; node: ModelNode; change: Change }) {
  const p = PROFILES[diagram.notation], kinds = kindsOf(exercise, diagram, node);
  if (!kinds.length) return null;
  return <label className={styles.field}><span>種類</span>
    <select data-focus={`kind:${node.id} row:${node.id}`} aria-label={`${quote(node.name)}的種類`} value={node.kind}
      onChange={ev => change(withNode(diagram, { ...node, kind: ev.target.value }), `${quote(node.name)}現在是${kindLabel(p, ev.target.value)}。`, `kind:${node.id}`)}>
      {kinds.map(k => <option key={k} value={k}>{kindLabel(p, k)}</option>)}
    </select></label>;
}
export type Ends = { from: string; to: string };
/** An edge's `ends` from the two selects (nothing at all when neither is written). */
export const endsOf = (e: Ends): Pick<ModelEdge, 'ends'> => e.from || e.to ? { ends: { ...e.from ? { from: e.from } : {}, ...e.to ? { to: e.to } : {} } } : {};
/** 「（1 對 0..*）」 after a relationship's two ends. */
export const endsText = (ends: ModelEdge['ends']) => ends?.from || ends?.to ? `（${ends.from ?? '不寫'} 對 ${ends.to ?? '不寫'}）` : '';

/** The multiplicity at each end of a relationship, as two selects named after the element there. */
export function EndSelects({ exercise, from, to, value, onChange, prefix, focus }: {
  exercise: ModelExercise; from: string; to: string; value: Ends; onChange: (v: Ends, side: 'from' | 'to') => void;
  /** What the controls belong to (「新增關係」, or the relationship's own text); `focus` marks the two selects. */
  prefix: string; focus?: string;
}) {
  const offered = exercise.multiplicities ?? DEFAULT_MULTIPLICITIES, self = from === to;
  const side = (key: 'from' | 'to', name: string, nth: string) => <label className={styles.field}><span>{name ? `${quote(name)}端` : nth}{self && name ? `（${nth}）` : ''}的多重性</span>
    <select data-focus={focus ? `${focus}:${key}${key === 'from' ? ` ${focus.replace('ends:', 'row:')}` : ''}` : undefined} aria-label={`${prefix}：${name ? quote(name) : ''}${self || !name ? nth : '那一端'}的多重性`} value={value[key]} onChange={ev => onChange({ ...value, [key]: ev.target.value }, key)}>
      <option value="">（不寫）</option>
      {offered.map(t => <option key={t} value={t}>{t}</option>)}
    </select></label>;
  return <>{side('from', from, '一端')}{side('to', to, '另一端')}</>;
}
