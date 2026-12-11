'use client';

import { useState } from 'react';
import { ArrowLeftRight, Plus, Trash2 } from 'lucide-react';
import { kindLabel, mayJoin, mayStart, PROFILES, quote } from '@/lib/model/profiles';
import type { ModelDiagram, ModelEdge, ModelExercise } from '@/lib/model/types';
import { EndSelects, endsOf, endsText, nextId, offeredKinds, type Change, type Ends } from './model-editor-class';
import { DoesSelects, doesOf, NOTHING, type Does } from './model-editor-state';
import activities from './db-activities.module.css';
import styles from './model-editor.module.css';

/*
 * MD1–MD3's relationships in the structured editor (model-editor.tsx; a sequence diagram has model-editor-sequence.tsx
 * instead), moved here unchanged in MD5: adding one by choosing only legal kinds and ends, then a row for each with its
 * label, its multiplicities (MD3), its direction and a delete button. MD5 adds a transition's guard and action. MD6: only
 * the kinds of relationship that may join two of the exercise's kinds of element, where the notation says so.
 */
export function RelationParts({ exercise, diagram, change, violations, checked, id }: { exercise: ModelExercise; diagram: ModelDiagram; change: Change; violations: ReadonlyMap<string, readonly string[]>; checked: boolean; id: string }) {
  const p = PROFILES[diagram.notation];
  const kinds = offeredKinds(p, exercise), relKinds = Object.keys(p.edges).filter(k => !p.kindsFromTerms || kinds.some(a => kinds.some(b => mayJoin(p.edges[k], a, b))));
  const [relKind, setRelKind] = useState(relKinds[0]);
  const [relFrom, setRelFrom] = useState('');
  const [relTo, setRelTo] = useState('');
  const [relLabel, setRelLabel] = useState('');
  const [relEnds, setRelEnds] = useState<Ends>({ from: '', to: '' });
  const [relDoes, setRelDoes] = useState<Does>(NOTHING);
  const nodeName = (nodeId: string) => diagram.nodes.find(n => n.id === nodeId)?.name ?? nodeId;

  // Adding a relationship: a kind, then two ends the profile allows for it.
  const info = p.edges[relKind];
  const fromOptions = diagram.nodes.filter(n => mayStart(info, n.kind));
  const from = fromOptions.find(n => n.id === relFrom) ?? fromOptions[0];
  const toOptions = from ? diagram.nodes.filter(n => (info.self || n.id !== from.id) && mayJoin(info, from.kind, n.kind)) : [];
  const to = toOptions.find(n => n.id === relTo) ?? toOptions.find(n => n.id !== from.id) ?? toOptions[0];
  const labelled = (x: typeof info | undefined) => !!x?.labelName && (!x.labelOptional || !!exercise.labels?.length);
  const roles = info.roles ?? (info.directed ? ['從', '到'] : ['一端', '另一端']);
  const arrow = (e: Pick<ModelEdge, 'kind'>) => p.edges[e.kind]?.directed === false ? '—' : '→';
  const edgeText = (e: ModelEdge) => `${quote(nodeName(e.from))} ${arrow(e)} ${quote(nodeName(e.to))}`;
  const transitions = diagram.notation === 'state';
  /** What is written on a relationship: its label, and (MD5) a transition's guard and action. */
  const written = (e: ModelEdge) => { const text = [e.label && `${p.edges[e.kind]?.labelName}：${e.label}`, e.guard && `守衛：${e.guard}`, e.action && `動作：${e.action}`].filter(Boolean).join('；'); return text ? `（${text}）` : ''; };
  function addEdge() {
    if (!from || !to) return;
    const label = info.labelName && relLabel ? { label: relLabel } : {};
    const e: ModelEdge = { id: nextId('e', diagram.edges), kind: relKind, from: from.id, to: to.id, ...label, ...info.multiplicity ? endsOf(relEnds) : {}, ...transitions ? doesOf(relDoes) : {} };
    change({ ...diagram, edges: [...diagram.edges, e] }, `已新增${info.label}：${edgeText(e)}${endsText(e.ends)}${written(e)}。`, `row:${e.id}`);
    setRelEnds({ from: '', to: '' }); setRelDoes(NOTHING);
  }
  function removeEdge(edgeId: string) {
    const at = diagram.edges.findIndex(e => e.id === edgeId), e = diagram.edges[at], after = diagram.edges[at + 1] ?? diagram.edges[at - 1];
    change({ ...diagram, edges: diagram.edges.filter(x => x.id !== edgeId) }, `已刪除${kindLabel(p, e.kind)}：${edgeText(e)}。`, after ? `row:${after.id}` : 'rel-kind');
  }
  function reverse(edgeId: string) {
    const e = diagram.edges.find(x => x.id === edgeId)!, flipped: ModelEdge = { ...e, from: e.to, to: e.from, ...e.ends ? endsOf({ from: e.ends.to ?? '', to: e.ends.from ?? '' }) : {} };
    change({ ...diagram, edges: diagram.edges.map(x => x.id === edgeId ? flipped : x) }, `已反轉方向：${edgeText(flipped)}。`, `rev:${edgeId}`);
  }
  function relabel(edgeId: string, label: string) {
    const e = diagram.edges.find(x => x.id === edgeId)!;
    const next: ModelEdge = { id: e.id, kind: e.kind, from: e.from, to: e.to, ...label ? { label } : {}, ...e.ends ? { ends: e.ends } : {}, ...doesOf(e) };
    change({ ...diagram, edges: diagram.edges.map(x => x.id === edgeId ? next : x) },
      label ? `${edgeText(e)}的${p.edges[e.kind].labelName}：${label}。` : `${edgeText(e)}不寫${p.edges[e.kind].labelName}。`, `label:${edgeId}`);
  }
  function remark(edgeId: string, ends: Ends, side: 'from' | 'to') {
    const e = diagram.edges.find(x => x.id === edgeId)!, next: ModelEdge = { id: e.id, kind: e.kind, from: e.from, to: e.to, ...e.label ? { label: e.label } : {}, ...endsOf(ends) };
    change({ ...diagram, edges: diagram.edges.map(x => x.id === edgeId ? next : x) }, `${edgeText(e)}：${quote(nodeName(e[side]))}那一端${ends[side] ? `的多重性是 ${ends[side]}` : '不寫多重性'}。`, `ends:${edgeId}:${side}`);
  }
  function redo(edgeId: string, does: Does, part: keyof Does) {
    const e = diagram.edges.find(x => x.id === edgeId)!, what = part === 'guard' ? '守衛' : '動作';
    const next: ModelEdge = { id: e.id, kind: e.kind, from: e.from, to: e.to, ...e.label ? { label: e.label } : {}, ...doesOf(does) };
    change({ ...diagram, edges: diagram.edges.map(x => x.id === edgeId ? next : x) }, `${edgeText(e)}${does[part] ? `的${what}：${does[part]}` : `不寫${what}`}。`, `${part}:${edgeId}`);
  }

  return <section className={styles.part} aria-labelledby={`${id}-edges`}>
    <h4 id={`${id}-edges`}>關係（{diagram.edges.length}）</h4>
    <fieldset className={styles.add}>
      <legend>新增關係</legend>
      <label className={styles.field}><span>種類</span>
        <select data-focus="rel-kind" aria-label="新增關係的種類" value={relKind} onChange={ev => { setRelKind(ev.target.value); setRelFrom(''); setRelTo(''); setRelLabel(''); setRelEnds({ from: '', to: '' }); setRelDoes(NOTHING); }}>
          {relKinds.map(k => <option key={k} value={k}>{p.edges[k].label}（{p.edges[k].option ?? p.edges[k].endsText}）</option>)}
        </select></label>
      <label className={styles.field}><span>{roles[0]}</span>
        <select aria-label={`新增關係：${roles[0]}`} value={from?.id ?? ''} onChange={ev => { setRelFrom(ev.target.value); setRelTo(''); }} disabled={!fromOptions.length}>
          {fromOptions.length ? fromOptions.map(n => <option key={n.id} value={n.id}>{kindLabel(p, n.kind)}：{n.name}</option>) : <option value="">（先新增可以連接的元素）</option>}
        </select></label>
      <label className={styles.field}><span>{roles[1]}</span>
        <select aria-label={`新增關係：${roles[1]}`} value={to?.id ?? ''} onChange={ev => setRelTo(ev.target.value)} disabled={!toOptions.length}>
          {toOptions.length ? toOptions.map(n => <option key={n.id} value={n.id}>{kindLabel(p, n.kind)}：{n.name}</option>) : <option value="">（沒有可以連接的另一端）</option>}
        </select></label>
      {info.multiplicity && <EndSelects exercise={exercise} prefix="新增關係" from={from?.name ?? ''} to={to?.name ?? ''} value={relEnds} onChange={setRelEnds}/>}
      {labelled(info) && <label className={styles.field}><span>{info.labelName}</span>
        <select aria-label={`新增關係：${info.labelName}`} value={relLabel} onChange={ev => setRelLabel(ev.target.value)}>
          <option value="">（不寫{info.labelName}）</option>
          {(exercise.labels ?? []).map(l => <option key={l} value={l}>{l}</option>)}
        </select></label>}
      {transitions && <DoesSelects exercise={exercise} prefix="新增關係" value={relDoes} onChange={setRelDoes}/>}
      <button type="button" className={styles.button} onClick={addEdge} disabled={!from || !to}><Plus size={16} aria-hidden/>新增關係</button>
    </fieldset>
    <ul className={styles.rows} aria-label="圖上的關係">{diagram.edges.map(e => {
      const x = p.edges[e.kind], same = diagram.edges.filter(y => y.from === e.from && y.to === e.to), twins = same.filter(y => y.kind === e.kind), bad = violations.has(e.id), labelId = `${id}-${e.id}-label`;
      // The controls of one of several relationships between the same ends say which one: its kind (MD6: a part reads and writes the
      // same database), and which of that kind (a state may have several transitions to another).
      const text = `${edgeText(e)}${same.length > twins.length ? `（${kindLabel(p, e.kind)}）` : ''}${twins.length > 1 ? `（第 ${twins.indexOf(e) + 1} 條）` : ''}`;
      // Reversing is offered only where the reversed ends are legal too (all of the use-case kinds).
      const kindOf = (nodeId: string) => diagram.nodes.find(n => n.id === nodeId)?.kind;
      const named = labelled(x), first = named || !!x?.multiplicity;
      const reversible = !!x?.directed && e.from !== e.to && mayJoin(x, kindOf(e.to) ?? '', kindOf(e.from) ?? '');
      return <li key={e.id}><fieldset className={activities.term} data-ok={checked ? !bad : undefined}>
        <legend>{kindLabel(p, e.kind)}：{edgeText(e)}{endsText(e.ends)}{written(e)}</legend>
        <div className={styles.rowControls}>
          {x?.multiplicity && <EndSelects exercise={exercise} prefix={text} from={nodeName(e.from)} to={nodeName(e.to)} value={{ from: e.ends?.from ?? '', to: e.ends?.to ?? '' }}
            onChange={(v, side) => remark(e.id, v, side)} focus={`ends:${e.id}`}/>}
          {named && <label className={styles.field} htmlFor={labelId}><span>{x.labelName}</span>
            <select id={labelId} data-focus={x.multiplicity ? `label:${e.id}` : `label:${e.id} row:${e.id}`} aria-label={`${text}的${x.labelName}`} value={e.label ?? ''} onChange={ev => relabel(e.id, ev.target.value)}>
              <option value="">（不寫{x.labelName}）</option>
              {(exercise.labels ?? []).map(l => <option key={l} value={l}>{l}</option>)}
            </select></label>}
          {transitions && <DoesSelects exercise={exercise} prefix={text} value={e} onChange={(v, part) => redo(e.id, v, part)} focus={e.id}/>}
          {reversible && <button type="button" className={styles.button} data-focus={first ? `rev:${e.id}` : `rev:${e.id} row:${e.id}`} aria-label={`反轉方向：${text}`} onClick={() => reverse(e.id)}>
            <ArrowLeftRight size={16} aria-hidden/>反轉方向</button>}
          <button type="button" className={styles.button} data-focus={reversible || first ? undefined : `row:${e.id}`} aria-label={`刪除關係：${text}`} onClick={() => removeEdge(e.id)}>
            <Trash2 size={16} aria-hidden/>刪除</button>
        </div>
        {bad && <p className={activities.feedback}>違反：{violations.get(e.id)!.join('；')}</p>}
      </fieldset></li>;
    })}</ul>
  </section>;
}
