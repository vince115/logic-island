import type { FlowNodeLayout } from '@/lib/model/flow-layout';
import { impactLines } from '@/lib/model/impact';
import { kindLabel, type NotationProfile } from '@/lib/model/profiles';
import type { ModelDiagram, ModelNode } from '@/lib/model/types';
import base from './curriculum.module.css';
import styles from './db-activities.module.css';
import { INK, SHAPE } from './model-style';

/*
 * MD6: an architecture diagram's shapes and legend (its lines and bands are model-flow-view.tsx's), and what a change of
 * an element affects (impact.ts). No state, like the other drawings. A part of the system is a box, a database a
 * cylinder, a queue a box with a bar at each side, a person a box with a round head on top; every one has its kind in
 * brackets under its name, as C4 draws them, so nothing rests on shape or colour alone.
 */

const HEAD = 10, RIM = 6;

export function ComponentShape({ n, s, kind }: { n: ModelNode; s: FlowNodeLayout; kind: string }) {
  const { sx: x, sy: y, sw: w, sh: h } = s, cx = x + w / 2, top = s.shape === 'person' ? y + 2 * HEAD - 4 : s.shape === 'cylinder' ? y + RIM : y, mid = (top + y + h) / 2;
  const text = <>
    <text x={cx} y={mid - 8} textAnchor="middle" dominantBaseline="middle" className={styles.erName}>{n.name}</text>
    <text x={cx} y={mid + 11} textAnchor="middle" dominantBaseline="middle" className={styles.erLabel}>[{kind}]</text>
  </>;
  if (s.shape === 'cylinder') return <g>
    <path style={SHAPE} d={`M${x},${y + RIM} A${w / 2},${RIM} 0 0 1 ${x + w},${y + RIM} V${y + h - RIM} A${w / 2},${RIM} 0 0 1 ${x},${y + h - RIM} Z`}/>
    <path style={INK} d={`M${x},${y + RIM} A${w / 2},${RIM} 0 0 0 ${x + w},${y + RIM}`}/>
    {text}
  </g>;
  if (s.shape === 'person') return <g>
    <circle cx={cx} cy={y + HEAD} r={HEAD} style={SHAPE}/>
    <rect x={x} y={top} width={w} height={y + h - top} rx={12} style={SHAPE}/>
    {text}
  </g>;
  return <g>
    <rect x={x} y={y} width={w} height={h} rx={4} style={{ ...SHAPE, ...n.kind === 'system' ? { strokeWidth: 2.6 } : {} }}/>
    {s.shape === 'queue' && <path style={INK} d={`M${x + 8},${y} V${y + h} M${x + w - 8},${y} V${y + h}`}/>}
    {text}
  </g>;
}

export function ComponentLegend({ p }: { p: NotationProfile }) {
  const k = (kind: string) => kindLabel(p, kind);
  return <ul className={styles.erLegend} aria-label={`${p.name}符號說明`}>
    <li><span aria-hidden>▭</span>方框：系統的一個部分或外部系統，名稱下面的方括號寫它的種類</li>
    <li><span aria-hidden>⛁</span>圓柱：{k('database')}；兩側有直線的方框：{k('queue')}；上方有圓頭的方框：{k('person')}</li>
    <li><span aria-hidden>▭</span>實線橫條，名稱在左側：{k('layer')}（由上到下）；虛線橫條：{k('boundary')}</li>
    <li><span aria-hidden>→</span>實線箭頭：{k('use')}或{k('call')}；{k('read')}與{k('write')}會寫在線旁</li>
    <li><span aria-hidden>⇢</span>虛線箭頭：{k('publish')}與{k('subscribe')}（都指向{k('queue')}）</li>
    <li><span aria-hidden>➡</span>粗線箭頭：{k('pipe')}（由上一個過濾器指向下一個）</li>
  </ul>;
}

/** An example's elements followed through the diagram. */
export function ImpactList({ diagram, names }: { diagram: ModelDiagram; names: readonly string[] }) {
  return <div role="note">
    <p>改動的影響（網站依圖上的關係推出來；「依賴」是可能受影響，真的要不要改還要看改了什麼）：</p>
    <ul className={base.list}>{impactLines(diagram, names).map(line => <li key={line}>{line}</li>)}</ul>
  </div>;
}
