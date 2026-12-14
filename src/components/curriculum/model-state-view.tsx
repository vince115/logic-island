import { kindLabel, type NotationProfile } from '@/lib/model/profiles';
import { stateTable } from '@/lib/model/state';
import type { ModelDiagram } from '@/lib/model/types';
import { columnWidth } from './column-width';
import base from './curriculum.module.css';
import styles from './db-activities.module.css';

/*
 * MD5: a state machine's state table (a row per state, a column per event), part of its text version, and the legends of
 * the two notations of behaviour. No state, like the drawings; the drawings themselves are model-flow-view.tsx's.
 */

type Transition = ReturnType<typeof stateTable>['rows'][number]['cells'][number]['transitions'][number];
const transitionText = ({ edge, to }: Transition) => `${edge.guard ? `[${edge.guard}] ` : ''}→ ${to}${edge.action ? ` / ${edge.action}` : ''}`;
/** The table the engine makes of a state machine (nothing until it has a state and an event). */
export function StateTableView({ diagram, title }: { diagram: ModelDiagram; title: string }) {
  const { events, rows } = stateTable(diagram);
  if (!events.length || !rows.length) return null;
  return <div className={base.tableWrap} role="region" aria-label={`${title}的狀態表（可左右捲動）`} tabIndex={0}><table className={base.table}>
    <caption>狀態表：列是狀態，欄是收到的事件（「—」是沒有轉移在等它）</caption>
    <thead><tr><th scope="col" style={columnWidth(['狀態', ...rows.map(r => r.state.name)])}>狀態</th>{events.map((e, i) => <th key={e} scope="col" style={columnWidth([e, ...rows.flatMap(r => r.cells[i].transitions.map(transitionText))])}>{e}</th>)}</tr></thead>
    <tbody>{rows.map(({ state, cells }) => <tr key={state.id}><th scope="row">{state.name}</th>{cells.map((c, i) => <td key={events[i]}>
      {c.transitions.map(t => <div key={t.edge.id}>{transitionText(t)}</div>)}
      {c.ignored ? '忽略' : c.transitions.length ? '' : '—'}
    </td>)}</tr>)}</tbody>
  </table></div>;
}

export function ActivityLegend({ p }: { p: NotationProfile }) {
  return <ul className={styles.erLegend} aria-label={`${p.name}符號說明`}>
    <li><span aria-hidden>●</span>{kindLabel(p, 'initial')}（實心圓）；<span aria-hidden>◉</span>{kindLabel(p, 'final')}（圓圈裡有實心圓）</li>
    <li><span aria-hidden>▢</span>{kindLabel(p, 'action')}（圓角方框）</li>
    <li><span aria-hidden>◇</span>{kindLabel(p, 'decision')}（一進多出的菱形）；{kindLabel(p, 'merge')}（多進一出的菱形）</li>
    <li><span aria-hidden>▮</span>{kindLabel(p, 'fork')}（一進多出的粗線）；{kindLabel(p, 'join')}（多進一出的粗線）</li>
    <li><span aria-hidden>▭</span>{kindLabel(p, 'partition')}（橫條，名稱在左側）</li>
    <li><span aria-hidden>→</span>實線、開口箭頭：{kindLabel(p, 'flow')}（方括號裡是守衛）</li>
  </ul>;
}

export function StateLegend({ p }: { p: NotationProfile }) {
  return <ul className={styles.erLegend} aria-label={`${p.name}符號說明`}>
    <li><span aria-hidden>●</span>{kindLabel(p, 'initial')}（實心圓）；<span aria-hidden>◉</span>{kindLabel(p, 'final')}（圓圈裡有實心圓）</li>
    <li><span aria-hidden>▢</span>{kindLabel(p, 'state')}（圓角方框）</li>
    <li><span aria-hidden>→</span>實線、開口箭頭：{kindLabel(p, 'transition')}，線旁寫「事件 [守衛] / 動作」</li>
    <li><span aria-hidden>↺</span>回到同一個方框的線：收到事件後仍在原來的狀態</li>
  </ul>;
}
