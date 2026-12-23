'use client';

import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Check, Plus, RotateCcw, Trash2, Undo2, X } from 'lucide-react';
import { checkList, checkModel, fixedContext, type ModelCheck } from '@/lib/model/check';
import { kindLabel, normName, PROFILES, quote, spaced } from '@/lib/model/profiles';
import { lifelineText } from '@/lib/model/sequence';
import { keepMessages } from '@/lib/model/sequence-edit';
import { placeUnder, removePage } from '@/lib/model/sitemap-edit';
import type { ModelDiagram, ModelExercise, ModelGroup } from '@/lib/model/types';
import { HydrationGate } from './hydration-gate';
import { ModelDiagramView, ModelLegend } from './model-diagram';
import { KindSelect, kindsOf, MemberForm, MemberList, nextId, offeredKinds } from './model-editor-class';
import { GroupMove } from './model-editor-component';
import { RelationParts } from './model-editor-edges';
import { SequenceParts } from './model-editor-sequence';
import { leftBehind, NewPageAbove, newPageAbove, PageAbove } from './model-editor-sitemap';
import { IgnoredEvents } from './model-editor-state';
import { SequencePlayer } from './model-sequence-player';
import { StatePlayer } from './model-state-player';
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
 * MD5: the relationships are model-editor-edges.tsx; model-editor-state.tsx has a transition's guard and action and the
 * events a state ignores. MD6: an architecture's kinds are only those the exercise's terms may be, and its layers move
 * up and down (model-editor-component.tsx). MD7 (model-editor-sitemap.tsx): a site map's pages each choose the page
 * above them, in place of the relationships.
 */

/** The exercise's diagrams are plain data: a copy, so editing never touches the lesson's own. */
const copy = (d: ModelDiagram): ModelDiagram => JSON.parse(JSON.stringify(d));

/** What model-lazy.tsx loads: an exercise's editor, or an example that plays: (MD4) a sequence diagram's scenarios, (MD5) a state machine's events. */
export function ModelEditor(props: { exercise: ModelExercise } | { play: ModelDiagram; title: string }) {
  if (!('play' in props)) return <Editor exercise={props.exercise}/>;
  return props.play.notation === 'state' ? <StatePlayer diagram={props.play} title={props.title}/> : <SequencePlayer diagram={props.play} title={props.title}/>;
}

/**
 * Moves the focus after a change. Pressed on a touch screen, it goes to the row (or the form) of a select, not to the
 * select: iOS opens a select's menu as soon as the page focuses it during a press (P1-62), so the menu came up by itself.
 * The row says which one it is (its legend), and Tab goes on from it; it takes the focus only while it has it, so it is
 * no stop of its own. A select that has the focus already keeps it, and so does the keyboard's way: straight to the select.
 */
function focusChanged(to: HTMLElement, touched: boolean) {
  const row = touched && to instanceof HTMLSelectElement && to !== document.activeElement ? to.closest('fieldset') : null;
  if (!row) { to.focus(); return; }
  row.tabIndex = -1;
  row.addEventListener('blur', () => row.removeAttribute('tabindex'), { once: true });
  row.focus({ preventScroll: true });
  // iOS scrolls to a select it focuses, not to a row: a new row may be a screen away from the form.
  const { top, bottom } = to.getBoundingClientRect();
  to.scrollIntoView({ block: top < 0 || bottom > window.innerHeight ? 'center' : 'nearest' });
}

function Editor({ exercise }: { exercise: ModelExercise }) {
  const id = useId();
  const p = PROFILES[exercise.solution.notation];
  const [diagram, setDiagram] = useState<ModelDiagram>(() => copy(exercise.starter));
  const [previous, setPrevious] = useState<ModelDiagram>();
  const [result, setResult] = useState<ModelCheck>();
  const [said, setSaid] = useState('');
  const elementKinds = offeredKinds(p, exercise);
  const [addKind, setAddKind] = useState(elementKinds[0]);
  const [addTerm, setAddTerm] = useState('');
  const [addWhere, setAddWhere] = useState<string>();
  // Focus after a change goes to the control marked with that key (data-focus may hold several keys): `row:` is an
  // element's first control (its kind, or its place), `in:` its place, so that moving it keeps the focus there.
  const root = useRef<HTMLDivElement>(null), focusTarget = useRef<string | undefined>(undefined);
  /** Whether the last press in the editor was a finger's (a mouse's too where there is a touch screen): the keyboard's click counts no presses. */
  const touched = useRef(false);
  useEffect(() => {
    const key = focusTarget.current;
    if (!key) return;
    focusTarget.current = undefined;
    const to = [...root.current?.querySelectorAll<HTMLElement>('[data-focus]') ?? []].find(el => el.dataset.focus!.split(' ').includes(key));
    if (to) focusChanged(to, touched.current);
  });

  const groups = diagram.groups ?? [], context = useMemo(() => fixedContext(exercise), [exercise]);
  const change = (next: ModelDiagram, message: string, focus?: string) => {
    setPrevious(diagram); setDiagram(next); setResult(undefined); setSaid(spaced(message)); focusTarget.current = focus;
  };

  // ---- adding an element: a kind, then a term offered as that kind and not drawn yet -------------------------------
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
  const outsideText = (kind: string) => `不在任何${[...new Set((within(kind) ? [within(kind)!] : Object.keys(p.groups).filter(k => elementKinds.includes(k))).map(k => kindLabel(p, k)))].join('或')}裡`;
  const places = p.placeOnAdd ? holders(addKind) : [];
  const above = newPageAbove(diagram, addWhere);
  const place = addWhere === '' ? undefined : places.find(g => g.id === addWhere) ?? (Object.hasOwn(p.groups, addKind) || p.insideByDefault.includes(addKind) ? places[0] : undefined);
  function addElement() {
    if (!term) return;
    const kind = kindLabel(p, addKind);
    if (Object.hasOwn(p.groups, addKind)) {
      const g: ModelGroup = { id: nextId('g', groups), kind: addKind, name: term.name, ...place ? { in: place.id } : {} };
      change({ ...diagram, groups: [...groups, g] }, `已新增${kind}${quote(term.name)}${place ? `（${groupText(place)}）` : ''}。`, `row:${g.id}`);
    } else if (diagram.notation === 'sitemap') {
      const n = { id: nextId('n', diagram.nodes), kind: addKind, name: term.name };
      change(placeUnder({ ...diagram, nodes: [...diagram.nodes, n] }, n.id, above), `已新增${kind}${quote(term.name)}，${above ? `上一層是${quote(diagram.nodes.find(x => x.id === above)!.name)}` : '還沒有上一層'}。`, `row:${n.id}`);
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
    } else if (diagram.notation === 'sitemap') {
      change(removePage(diagram, rowId), `已刪除${kindLabel(p, row.kind)}${quote(row.name)}${leftBehind(diagram, rowId)}。`, focus);
    } else {
      const lost = diagram.edges.filter(e => e.from === rowId || e.to === rowId).length;
      change(keepMessages({ ...diagram, nodes: diagram.nodes.filter(n => n.id !== rowId), ...diagram.ignores ? { ignores: diagram.ignores.filter(x => x.node !== rowId) } : {} }, e => e.from !== rowId && e.to !== rowId),
        `已刪除${kindLabel(p, row.kind)}${quote(row.name)}${lost ? `與它的 ${lost} ${p.relationUnit ?? '條'}${p.relation ?? '關係'}` : ''}。`, focus);
    }
  }
  function moveGroup(groupId: string, holderId: string) {
    const g = groups.find(x => x.id === groupId)!, h = groups.find(x => x.id === holderId);
    change({ ...diagram, groups: groups.map(x => x.id !== groupId ? x : h ? { ...x, in: h.id } : { id: x.id, kind: x.kind, name: x.name }) },
      `${quote(g.name)}現在${h ? groupText(h) : outsideText(g.kind)}。`, `in:${groupId}`);
  }
  function move(nodeId: string, groupId: string) {
    const n = diagram.nodes.find(x => x.id === nodeId)!, g = groups.find(x => x.id === groupId);
    change({ ...diagram, nodes: diagram.nodes.map(x => x.id !== nodeId ? x : g ? { ...x, in: g.id } : { id: x.id, kind: x.kind, name: x.name }) },
      `${quote(n.name)}現在${g ? `在${quote(g.name)}內` : `在${groups.map(x => quote(x.name)).join('、')}外`}。`, `in:${nodeId}`);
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
  return <div ref={root} className={`${activities.builder} ${styles.editor}`} onClickCapture={e => { touched.current = e.detail > 0 && navigator.maxTouchPoints > 0; }}>
    <HydrationGate><div className={styles.editor}>
    <details className={base.details}>
      <summary>檢查的項目（{list.length}）</summary>
      <ul className={activities.results} aria-label="檢查的項目">{list.map(x => <li key={x.id}>{x.label}</li>)}</ul>
      {notes.length > 0 && <>
        <p className={base.muted}>標明「本課的規則」的，是本站為了教學與自動檢查而加上的限制，{spaced(`比${p.standard}本身的規定嚴格`)}，不是所有場合都必須遵守：</p>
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
        <NewPageAbove diagram={diagram} value={above} onChange={setAddWhere}/>
        <button type="button" className={styles.button} onClick={addElement} disabled={!term}><Plus size={16} aria-hidden/>新增元素</button>
      </fieldset>
      <MemberForm exercise={exercise} diagram={diagram} change={change}/>
      <ul className={styles.rows} aria-label="圖上的元素">{rows.map(r => {
        const node = r.group ? undefined : diagram.nodes.find(n => n.id === r.id)!;
        const where = `${id}-${r.id}-in`, bad = violations.has(r.id);
        const group = r.group ? groups.find(g => g.id === r.id) : undefined, pools = group && within(group.kind) ? holders(group.kind) : [];
        // An element's places: its notation's holders (and wherever it already is).
        const nodePlaces = node ? groups.filter(g => holders(node.kind).includes(g) || g.id === node.in) : [];
        const placed = diagram.notation === 'sitemap' || nodePlaces.length > 0 || pools.length > 0 || (!!node && kindsOf(exercise, diagram, node).length > 0);
        return <li key={r.id}><fieldset className={activities.term} data-ok={result ? !bad : undefined}>
          <legend>{kindLabel(p, r.kind)}：{node ? lifelineText(node) : r.name}</legend>
          {node && <MemberList exercise={exercise} diagram={diagram} node={node} change={change}/>}
          {node && <IgnoredEvents exercise={exercise} diagram={diagram} node={node} change={change}/>}
          <div className={styles.rowControls}>
            {node && <KindSelect exercise={exercise} diagram={diagram} node={node} change={change}/>}
            {node && nodePlaces.length > 0 && <label className={styles.field} htmlFor={where}><span>位置</span>
              <select id={where} data-focus={`in:${r.id} row:${r.id}`} aria-label={`${quote(r.name)}的位置`} value={node.in ?? ''} onChange={ev => move(r.id, ev.target.value)}>
                {nodePlaces.map(g => <option key={g.id} value={g.id}>{groupText(g)}</option>)}
                <option value="">在{groups.map(g => kindLabel(p, g.kind)).filter((k, i, all) => all.indexOf(k) === i).join('、')}外</option>
              </select></label>}
            {group && pools.length > 0 && <label className={styles.field} htmlFor={where}><span>所屬的{kindLabel(p, within(group.kind)!)}</span>
              <select id={where} data-focus={`in:${r.id} row:${r.id}`} aria-label={`${quote(r.name)}所屬的${kindLabel(p, within(group.kind)!)}`} value={group.in ?? ''} onChange={ev => moveGroup(r.id, ev.target.value)}>
                {pools.map(g => <option key={g.id} value={g.id}>{groupText(g)}</option>)}
                <option value="">{outsideText(group.kind)}</option>
              </select></label>}
            {node && <PageAbove diagram={diagram} node={node} change={change}/>}
            {group && <GroupMove diagram={diagram} group={group} change={change}/>}
            <button type="button" className={styles.button} data-focus={placed ? undefined : `row:${r.id}`} aria-label={`刪除元素：${r.name}`} onClick={() => removeElement(r.id)}>
              <Trash2 size={16} aria-hidden/>刪除</button>
          </div>
          {bad && <p className={activities.feedback}>違反：{violations.get(r.id)!.join('；')}</p>}
        </fieldset></li>;
      })}</ul>
    </section>

    {p.layout === 'sequence' ? <SequenceParts exercise={exercise} diagram={diagram} change={change} violations={violations} checked={!!result} id={id}/> : diagram.notation !== 'sitemap' && <RelationParts exercise={exercise} diagram={diagram} change={change} violations={violations} checked={!!result} id={id}/>}

    <p className="visually-hidden" aria-live="polite">{said}</p>
    {preview}
    <ModelLegend notation={diagram.notation}/>
    {p.layout === 'sequence' && diagram.edges.length > 0 && <SequencePlayer diagram={diagram} title="你的循序圖"/>}
    {diagram.notation === 'state' && <StatePlayer diagram={diagram} title="你的狀態圖"/>}
    <div className={base.vizControls}>
      <button type="button" className={base.primaryButton} data-focus="check" onClick={() => setResult(checkModel(exercise, diagram))}><Check size={14} aria-hidden/>檢查</button>
      <button type="button" disabled={!previous} onClick={() => { if (!previous) return; setDiagram(previous); setPrevious(undefined); setResult(undefined); setSaid('已復原上一步。'); focusTarget.current = 'check'; }}>
        <Undo2 size={14} aria-hidden/>復原上一步</button>
      <button type="button" onClick={() => change(copy(exercise.starter), '已重設為起始圖；按「復原上一步」可以回到重設之前。')}><RotateCcw size={14} aria-hidden/>重設</button>
    </div>
    </div></HydrationGate>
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
