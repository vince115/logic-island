'use client';

import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { ArrowLeftRight, Check, Plus, RotateCcw, Trash2, Undo2, X } from 'lucide-react';
import { checkList, checkModel, fixedContext, type ModelCheck } from '@/lib/model/check';
import { kindLabel, normName, PROFILES, quote, spaced } from '@/lib/model/profiles';
import { lifelineText } from '@/lib/model/sequence';
import { keepMessages } from '@/lib/model/sequence-edit';
import type { ModelDiagram, ModelEdge, ModelExercise, ModelGroup } from '@/lib/model/types';
import { ModelDiagramView, ModelLegend } from './model-diagram';
import { EndSelects, endsOf, endsText, KindSelect, kindsOf, MemberForm, MemberList, nextId, type Ends } from './model-editor-class';
import { SequenceParts } from './model-editor-sequence';
import { SequencePlayer } from './model-sequence-player';
import base from './curriculum.module.css';
import activities from './db-activities.module.css';
import styles from './model-editor.module.css';

/*
 * MD1: the structured diagram editor (§5.4, the product owner's decision §14.1a, 2: no canvas, no dragging, layout by
 * the engine), loaded lazily through model-lazy.tsx. The learner adds elements from the exercise's term bank and joins
 * them, choosing only legal kinds and ends. Every control is a native select or button with a name, so it works from
 * the keyboard alone and at phone width; after adding, focus goes to the new row, after deleting to the next one. The
 * diagram and its text version follow every change. 「檢查」 runs the validator's own check (src/lib/model/check.ts): the
 * summary is announced (role="status") and every rule and requirement is listed as passed or not, a rule stricter than
 * the notation with 「本課的規則」. One level of undo; 「重設」 goes back to the start. Nothing is saved or sent.
 * MD2: where a new element goes (a lane, a pool, outside) is chosen when adding it; the preview reads the fixed diagrams;
 * `view` and `refines` are never edited. MD3 (model-editor-class.tsx): members, multiplicities, and an element's kind.
 * MD4 (model-editor-sequence.tsx): messages in order and the fragments around them take the place of relationships.
 */

/** The exercise's diagrams are plain data: a copy, so editing never touches the lesson's own. */
const copy = (d: ModelDiagram): ModelDiagram => JSON.parse(JSON.stringify(d));

/** What model-lazy.tsx loads: an exercise's editor, or (MD4) a sequence diagram example's scenarios. */
export function ModelEditor(props: { exercise: ModelExercise } | { play: ModelDiagram; title: string }) {
  return 'play' in props ? <SequencePlayer diagram={props.play} title={props.title}/> : <Editor exercise={props.exercise}/>;
}

function Editor({ exercise }: { exercise: ModelExercise }) {
  const id = useId();
  const p = PROFILES[exercise.solution.notation];
  const [diagram, setDiagram] = useState<ModelDiagram>(() => copy(exercise.starter));
  const [previous, setPrevious] = useState<ModelDiagram>();
  const [result, setResult] = useState<ModelCheck>();
  const [said, setSaid] = useState('');
  const [addKind, setAddKind] = useState(Object.keys(p.nodes)[0]);
  const [addTerm, setAddTerm] = useState('');
  const [addWhere, setAddWhere] = useState<string>();
  const [relKind, setRelKind] = useState(Object.keys(p.edges)[0]);
  const [relFrom, setRelFrom] = useState('');
  const [relTo, setRelTo] = useState('');
  const [relLabel, setRelLabel] = useState('');
  const [relEnds, setRelEnds] = useState<Ends>({ from: '', to: '' });
  // Focus after a change goes to the control marked with that key (data-focus may hold several keys).
  const root = useRef<HTMLDivElement>(null), focusTarget = useRef<string | undefined>(undefined);
  useEffect(() => {
    const key = focusTarget.current;
    if (!key) return;
    focusTarget.current = undefined;
    [...root.current?.querySelectorAll<HTMLElement>('[data-focus]') ?? []].find(el => el.dataset.focus!.split(' ').includes(key))?.focus();
  });

  const groups = diagram.groups ?? [], context = useMemo(() => fixedContext(exercise), [exercise]);
  const nodeName = (nodeId: string) => diagram.nodes.find(n => n.id === nodeId)?.name ?? nodeId;
  const change = (next: ModelDiagram, message: string, focus?: string) => {
    setPrevious(diagram); setDiagram(next); setResult(undefined); setSaid(spaced(message)); focusTarget.current = focus;
  };

  // ---- adding an element: a kind, then a term offered as that kind and not drawn yet -------------------------------
  const elementKinds = [...Object.keys(p.nodes), ...Object.keys(p.groups)];
  const full = (kind: string) => Object.hasOwn(p.groups, kind) && groups.filter(g => g.kind === kind).length >= p.groups[kind].max;
  const drawn = new Set([...diagram.nodes, ...groups].map(x => normName(x.name)));
  const offered = full(addKind) ? [] : exercise.terms.filter(t => t.kinds.includes(addKind) && !drawn.has(normName(t.name)));
  const term = offered.find(t => t.name === addTerm) ?? offered[0];
  // MD2: where a new element can go. A lane goes in a pool; another element in a lane, or in a pool that has no lanes.
  const within = (kind: string) => p.groups[kind]?.within;
  const holders = (kind: string): ModelGroup[] => Object.hasOwn(p.groups, kind)
    ? groups.filter(g => g.kind === within(kind))
    : groups.filter(g => !Object.values(p.groups).some(x => x.within === g.kind) || !groups.some(l => l.in === g.id));
  const groupText = (g: ModelGroup) => `在${kindLabel(p, g.kind)}${quote(g.name)}內`;
  const outsideText = (kind: string) => `不在任何${[...new Set((within(kind) ? [within(kind)!] : Object.keys(p.groups)).map(k => kindLabel(p, k)))].join('或')}裡`;
  const places = p.placeOnAdd ? holders(addKind) : [];
  const place = addWhere === '' ? undefined : places.find(g => g.id === addWhere) ?? places[0];
  function addElement() {
    if (!term) return;
    const kind = kindLabel(p, addKind);
    if (Object.hasOwn(p.groups, addKind)) {
      const g: ModelGroup = { id: nextId('g', groups), kind: addKind, name: term.name, ...place ? { in: place.id } : {} };
      change({ ...diagram, groups: [...groups, g] }, `已新增${kind}${quote(term.name)}${place ? `（${groupText(place)}）` : ''}。`, `row:${g.id}`);
    } else {
      const holder = p.placeOnAdd ? place : p.insideByDefault.includes(addKind) ? groups[0] : undefined;
      const n = { id: nextId('n', diagram.nodes), kind: addKind, name: term.name, ...holder ? { in: holder.id } : {}, ...addKind === 'lifeline' && term.type ? { type: term.type } : {} };
      change({ ...diagram, nodes: [...diagram.nodes, n] }, `已新增${kind}${quote(term.name)}${holder ? `（在${quote(holder.name)}內）` : ''}。`, `row:${n.id}`);
    }
    setAddTerm('');
  }

  // ---- the element rows: groups first, then elements in the order they were added ---------------------------------
  const rows = [...groups.map(g => ({ id: g.id, kind: g.kind, name: g.name, group: true })), ...diagram.nodes.map(n => ({ ...n, group: false }))];
  function removeElement(rowId: string) {
    const at = rows.findIndex(r => r.id === rowId), row = rows[at], after = rows[at + 1] ?? rows[at - 1];
    const focus = after ? `row:${after.id}` : 'add-kind';
    if (row.group) {
      change({ ...diagram, groups: groups.filter(g => g.id !== rowId).map(g => g.in === rowId ? { id: g.id, kind: g.kind, name: g.name } : g), nodes: diagram.nodes.map(n => n.in === rowId ? { id: n.id, kind: n.kind, name: n.name } : n) },
        `已刪除${kindLabel(p, row.kind)}${quote(row.name)}，原本在裡面的元素移到外面。`, focus);
    } else {
      const lost = diagram.edges.filter(e => e.from === rowId || e.to === rowId).length;
      change(keepMessages({ ...diagram, nodes: diagram.nodes.filter(n => n.id !== rowId) }, e => e.from !== rowId && e.to !== rowId),
        `已刪除${kindLabel(p, row.kind)}${quote(row.name)}${lost ? `與它的 ${lost} ${p.relationUnit ?? '條'}${p.relation ?? '關係'}` : ''}。`, focus);
    }
  }
  function moveGroup(groupId: string, holderId: string) {
    const g = groups.find(x => x.id === groupId)!, h = groups.find(x => x.id === holderId);
    change({ ...diagram, groups: groups.map(x => x.id !== groupId ? x : h ? { ...x, in: h.id } : { id: x.id, kind: x.kind, name: x.name }) },
      `${quote(g.name)}現在${h ? groupText(h) : outsideText(g.kind)}。`, `row:${groupId}`);
  }
  function move(nodeId: string, groupId: string) {
    const n = diagram.nodes.find(x => x.id === nodeId)!, g = groups.find(x => x.id === groupId);
    change({ ...diagram, nodes: diagram.nodes.map(x => x.id !== nodeId ? x : g ? { ...x, in: g.id } : { id: x.id, kind: x.kind, name: x.name }) },
      `${quote(n.name)}現在${g ? `在${quote(g.name)}內` : `在${groups.map(x => quote(x.name)).join('、')}外`}。`, `row:${nodeId}`);
  }

  // ---- adding a relationship: a kind, then two ends the profile allows for it -------------------------------------
  const info = p.edges[relKind];
  const fromOptions = diagram.nodes.filter(n => info.ends.some(([f]) => f === n.kind));
  const from = fromOptions.find(n => n.id === relFrom) ?? fromOptions[0];
  const toOptions = from ? diagram.nodes.filter(n => (info.self || n.id !== from.id) && info.ends.some(([f, t]) => f === from.kind && t === n.kind)) : [];
  const to = toOptions.find(n => n.id === relTo) ?? toOptions.find(n => n.id !== from.id) ?? toOptions[0];
  const labelled = (x: typeof info | undefined) => !!x?.labelName && (!x.labelOptional || !!exercise.labels?.length);
  const roles = info.roles ?? (info.directed ? ['從', '到'] : ['一端', '另一端']);
  const arrow = (e: Pick<ModelEdge, 'kind'>) => p.edges[e.kind]?.directed === false ? '—' : '→';
  const edgeText = (e: ModelEdge) => `${quote(nodeName(e.from))} ${arrow(e)} ${quote(nodeName(e.to))}`;
  function addEdge() {
    if (!from || !to) return;
    const label = info.labelName && relLabel ? { label: relLabel } : {};
    const e: ModelEdge = { id: nextId('e', diagram.edges), kind: relKind, from: from.id, to: to.id, ...label, ...info.multiplicity ? endsOf(relEnds) : {} };
    change({ ...diagram, edges: [...diagram.edges, e] }, `已新增${info.label}：${edgeText(e)}${endsText(e.ends)}${e.label ? `（${info.labelName}：${e.label}）` : ''}。`, `row:${e.id}`);
    setRelEnds({ from: '', to: '' });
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
    const next: ModelEdge = { id: e.id, kind: e.kind, from: e.from, to: e.to, ...label ? { label } : {}, ...e.ends ? { ends: e.ends } : {} };
    change({ ...diagram, edges: diagram.edges.map(x => x.id === edgeId ? next : x) },
      label ? `${edgeText(e)}的${p.edges[e.kind].labelName}：${label}。` : `${edgeText(e)}不寫${p.edges[e.kind].labelName}。`, `label:${edgeId}`);
  }
  function remark(edgeId: string, ends: Ends, side: 'from' | 'to') {
    const e = diagram.edges.find(x => x.id === edgeId)!, next: ModelEdge = { id: e.id, kind: e.kind, from: e.from, to: e.to, ...e.label ? { label: e.label } : {}, ...endsOf(ends) };
    change({ ...diagram, edges: diagram.edges.map(x => x.id === edgeId ? next : x) }, `${edgeText(e)}：${quote(nodeName(e[side]))}那一端${ends[side] ? `的多重性是 ${ends[side]}` : '不寫多重性'}。`, `ends:${edgeId}:${side}`);
  }

  const results = result?.results ?? [];
  const failed = results.filter(r => !r.ok);
  const violations = useMemo(() => {
    const marks = new Map<string, string[]>();
    for (const r of result?.results ?? []) if (!r.ok) for (const f of r.failures) for (const el of f.elements ?? []) marks.set(el, [...marks.get(el) ?? [], r.label]);
    return marks;
  }, [result]);
  // The drawing and its text version change only with the diagram or a check, not while the add forms are being filled in.
  const preview = useMemo(() => <ModelDiagramView diagram={diagram} title={`你的${/^[A-Za-z]/.test(p.name) ? ' ' : ''}${p.name}`} violations={violations} context={context}/>, [diagram, p.name, violations, context]);
  const list = checkList(exercise), notes = list.filter(x => x.note);
  return <div ref={root} className={`${activities.builder} ${styles.editor}`}>
    <details className={base.details}>
      <summary>檢查的項目（{list.length}）</summary>
      <ul className={activities.results} aria-label="檢查的項目">{list.map(x => <li key={x.id}>{x.label}</li>)}</ul>
      {notes.length > 0 && <>
        <p className={base.muted}>標明「本課的規則」的，是本站為了教學與自動檢查而加上的限制，比 {p.standard} 本身的規定嚴格，不是所有場合都必須遵守：</p>
        <ul className={activities.results}>{notes.map(x => <li key={x.id}>{x.label}：{x.note}</li>)}</ul>
      </>}
    </details>

    <section className={styles.part} aria-labelledby={`${id}-elements`}>
      <h4 id={`${id}-elements`}>元素（{rows.length}）</h4>
      <fieldset className={styles.add}>
        <legend>新增元素</legend>
        <label className={styles.field}><span>種類</span>
          <select data-focus="add-kind" aria-label="新增元素的種類" value={addKind} onChange={ev => { setAddKind(ev.target.value); setAddTerm(''); setAddWhere(undefined); }}>
            {elementKinds.map(k => <option key={k} value={k} disabled={full(k)}>{kindLabel(p, k)}{full(k) ? p.groups[k].max === 1 ? '（已畫出）' : '（已達上限）' : ''}</option>)}
          </select></label>
        <label className={styles.field}><span>詞庫中的詞</span>
          <select aria-label="新增元素：詞庫中的詞" value={term?.name ?? ''} onChange={ev => setAddTerm(ev.target.value)} disabled={!offered.length}>
            {offered.length ? offered.map(t => <option key={t.name} value={t.name}>{addKind === 'lifeline' && t.type ? `${t.name}:${t.type}` : t.name}</option>) : <option value="">（沒有可以畫成這個種類的詞）</option>}
          </select></label>
        {places.length > 0 && <label className={styles.field}><span>位置</span>
          <select aria-label="新增元素的位置" value={place?.id ?? ''} onChange={ev => setAddWhere(ev.target.value)}>
            {places.map(g => <option key={g.id} value={g.id}>{groupText(g)}</option>)}
            <option value="">{outsideText(addKind)}</option>
          </select></label>}
        <button type="button" className={styles.button} onClick={addElement} disabled={!term}><Plus size={16} aria-hidden/>新增元素</button>
      </fieldset>
      <MemberForm exercise={exercise} diagram={diagram} change={change}/>
      <ul className={styles.rows} aria-label="圖上的元素">{rows.map(r => {
        const node = r.group ? undefined : diagram.nodes.find(n => n.id === r.id)!;
        const where = `${id}-${r.id}-in`, bad = violations.has(r.id);
        const group = r.group ? groups.find(g => g.id === r.id) : undefined, pools = group && within(group.kind) ? holders(group.kind) : [];
        // An element's places: its notation's holders (and wherever it already is).
        const nodePlaces = node ? groups.filter(g => holders(node.kind).includes(g) || g.id === node.in) : [];
        const placed = nodePlaces.length > 0 || pools.length > 0 || (!!node && kindsOf(exercise, diagram, node).length > 0);
        return <li key={r.id}><fieldset className={activities.term} data-ok={result ? !bad : undefined}>
          <legend>{kindLabel(p, r.kind)}：{node ? lifelineText(node) : r.name}</legend>
          {node && <MemberList exercise={exercise} diagram={diagram} node={node} change={change}/>}
          <div className={styles.rowControls}>
            {node && <KindSelect exercise={exercise} diagram={diagram} node={node} change={change}/>}
            {node && nodePlaces.length > 0 && <label className={styles.field} htmlFor={where}><span>位置</span>
              <select id={where} data-focus={`row:${r.id}`} aria-label={`${quote(r.name)}的位置`} value={node.in ?? ''} onChange={ev => move(r.id, ev.target.value)}>
                {nodePlaces.map(g => <option key={g.id} value={g.id}>{groupText(g)}</option>)}
                <option value="">在{groups.map(g => kindLabel(p, g.kind)).filter((k, i, all) => all.indexOf(k) === i).join('、')}外</option>
              </select></label>}
            {group && pools.length > 0 && <label className={styles.field} htmlFor={where}><span>所屬的{kindLabel(p, within(group.kind)!)}</span>
              <select id={where} data-focus={`row:${r.id}`} aria-label={`${quote(r.name)}所屬的${kindLabel(p, within(group.kind)!)}`} value={group.in ?? ''} onChange={ev => moveGroup(r.id, ev.target.value)}>
                {pools.map(g => <option key={g.id} value={g.id}>{groupText(g)}</option>)}
                <option value="">{outsideText(group.kind)}</option>
              </select></label>}
            <button type="button" className={styles.button} data-focus={placed ? undefined : `row:${r.id}`} aria-label={`刪除元素：${r.name}`} onClick={() => removeElement(r.id)}>
              <Trash2 size={16} aria-hidden/>刪除</button>
          </div>
          {bad && <p className={activities.feedback}>違反：{violations.get(r.id)!.join('；')}</p>}
        </fieldset></li>;
      })}</ul>
    </section>

    {p.layout === 'sequence' ? <SequenceParts exercise={exercise} diagram={diagram} change={change} violations={violations} checked={!!result} id={id}/> : <section className={styles.part} aria-labelledby={`${id}-edges`}>
      <h4 id={`${id}-edges`}>關係（{diagram.edges.length}）</h4>
      <fieldset className={styles.add}>
        <legend>新增關係</legend>
        <label className={styles.field}><span>種類</span>
          <select data-focus="rel-kind" aria-label="新增關係的種類" value={relKind} onChange={ev => { setRelKind(ev.target.value); setRelFrom(''); setRelTo(''); setRelLabel(''); setRelEnds({ from: '', to: '' }); }}>
            {Object.entries(p.edges).map(([k, x]) => <option key={k} value={k}>{x.label}（{x.option ?? x.endsText}）</option>)}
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
        <button type="button" className={styles.button} onClick={addEdge} disabled={!from || !to}><Plus size={16} aria-hidden/>新增關係</button>
      </fieldset>
      <ul className={styles.rows} aria-label="圖上的關係">{diagram.edges.map(e => {
        const x = p.edges[e.kind], text = edgeText(e), bad = violations.has(e.id), labelId = `${id}-${e.id}-label`;
        // Reversing is offered only where the reversed ends are legal too (all of the use-case kinds).
        const kindOf = (nodeId: string) => diagram.nodes.find(n => n.id === nodeId)?.kind;
        const named = labelled(x), first = named || !!x?.multiplicity;
        const reversible = !!x?.directed && e.from !== e.to && x.ends.some(([f, t]) => f === kindOf(e.to) && t === kindOf(e.from));
        return <li key={e.id}><fieldset className={activities.term} data-ok={result ? !bad : undefined}>
          <legend>{kindLabel(p, e.kind)}：{text}{endsText(e.ends)}{e.label ? `（${x?.labelName}：${e.label}）` : ''}</legend>
          <div className={styles.rowControls}>
            {x?.multiplicity && <EndSelects exercise={exercise} prefix={text} from={nodeName(e.from)} to={nodeName(e.to)} value={{ from: e.ends?.from ?? '', to: e.ends?.to ?? '' }}
              onChange={(v, side) => remark(e.id, v, side)} focus={`ends:${e.id}`}/>}
            {named && <label className={styles.field} htmlFor={labelId}><span>{x.labelName}</span>
              <select id={labelId} data-focus={x.multiplicity ? `label:${e.id}` : `label:${e.id} row:${e.id}`} aria-label={`${text}的${x.labelName}`} value={e.label ?? ''} onChange={ev => relabel(e.id, ev.target.value)}>
                <option value="">（不寫{x.labelName}）</option>
                {(exercise.labels ?? []).map(l => <option key={l} value={l}>{l}</option>)}
              </select></label>}
            {reversible && <button type="button" className={styles.button} data-focus={first ? `rev:${e.id}` : `rev:${e.id} row:${e.id}`} aria-label={`反轉方向：${text}`} onClick={() => reverse(e.id)}>
              <ArrowLeftRight size={16} aria-hidden/>反轉方向</button>}
            <button type="button" className={styles.button} data-focus={reversible || first ? undefined : `row:${e.id}`} aria-label={`刪除關係：${text}`} onClick={() => removeEdge(e.id)}>
              <Trash2 size={16} aria-hidden/>刪除</button>
          </div>
          {bad && <p className={activities.feedback}>違反：{violations.get(e.id)!.join('；')}</p>}
        </fieldset></li>;
      })}</ul>
    </section>}

    <p className="visually-hidden" aria-live="polite">{said}</p>
    {preview}
    <ModelLegend notation={diagram.notation}/>
    {p.layout === 'sequence' && diagram.edges.length > 0 && <SequencePlayer diagram={diagram} title="你的循序圖"/>}
    <div className={base.vizControls}>
      <button type="button" className={base.primaryButton} data-focus="check" onClick={() => setResult(checkModel(exercise, diagram))}><Check size={14} aria-hidden/>檢查</button>
      <button type="button" disabled={!previous} onClick={() => { if (!previous) return; setDiagram(previous); setPrevious(undefined); setResult(undefined); setSaid('已復原上一步。'); focusTarget.current = 'check'; }}>
        <Undo2 size={14} aria-hidden/>復原上一步</button>
      <button type="button" onClick={() => change(copy(exercise.starter), '已重設為起始圖；按「復原上一步」可以回到重設之前。')}><RotateCcw size={14} aria-hidden/>重設</button>
    </div>
    <div role="status">
      {result && <p className={activities.verdict} data-ok={result.ok}>{result.ok
        ? <><Check size={16} aria-hidden/>全部通過：每一條規則與需求都符合。</>
        : <><X size={16} aria-hidden/>還有 {failed.length} 項不符合，第一項是「{failed[0].label}」。</>}</p>}
    </div>
    {result && <ul className={styles.results} aria-label="檢查結果">{results.map(r => <li key={r.id} data-ok={r.ok}>
      <strong>{r.ok ? '通過' : '未通過'}</strong>：{r.label}
      {r.failures.map((f, i) => <p key={i} className={activities.feedback}>{f.message}</p>)}
      {!r.ok && r.note && <p className={base.muted}>{r.note}</p>}
    </li>)}</ul>}
  </div>;
}
