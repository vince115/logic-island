import type { Point } from '@/lib/diagram/geometry';
import { ACTOR_FIGURE, GROUP_HEAD, layoutModel, type ModelEdgeLayout, type ShapeLayout } from '@/lib/model/layout';
import { kindLabel, PROFILES } from '@/lib/model/profiles';
import { describeModel } from '@/lib/model/text';
import type { ModelContext, ModelDiagram } from '@/lib/model/types';
import styles from './db-activities.module.css';
import { ClassDiagramSvg, ClassLegend } from './model-class-view';
import { ComponentLegend } from './model-component-view';
import { FlowDiagramSvg } from './model-flow-view';
import { SequenceDiagramSvg, SequenceLegend, SequenceText } from './model-sequence-view';
import { ActivityLegend, StateLegend, StateTableView } from './model-state-view';
import { BAD, INK, PAPER, SHAPE } from './model-style';

/*
 * MD1: a model diagram drawn as SVG from its typed graph (§5.5), with the same model written out as text below it (the
 * text version is the accessible one, and the authority when lines cross). No state: rendered on the server for lesson
 * examples, and live inside the editor (model-editor.tsx). It reuses the ER diagram's classes (db-activities.module.css,
 * already on every lesson page) and draws its new shapes with inline styles, so pages without models load no new CSS.
 * Use-case notation: a stick figure is an actor, an ellipse a use case, a rectangle the system boundary; a plain line is
 * an association, a dashed arrow «include» or «extend», a hollow triangle a generalization (meaning never rests on colour
 * alone: lines differ in dash and end, and every relationship is named in the text). Elements that break a rule get a
 * dashed outline and 「（違反：…）」 in the text version.
 * MD2: notations with the layered layout (BPMN, DFD) are drawn by model-flow-view.tsx; `context` gives a DFD its level
 * and numbers (the diagram it refines). MD3: class diagrams are drawn by model-class-view.tsx. MD4: sequence diagrams by
 * model-sequence-view.tsx; on narrow screens only their text version, the numbered messages, is shown. MD5: activity and
 * state diagrams are layered too; a state machine's text version ends with its state table (model-state-view.tsx). MD6:
 * so are architecture diagrams (model-component-view.tsx has their shapes). MD7: and site maps.
 */

const DASHED = new Set(['include', 'extend']);

function Actor({ s }: { s: ShapeLayout }) {
  const cx = s.x + s.width / 2, y = s.y;
  return <path style={INK} d={`M${cx - 11},${y + 20} H${cx + 11} M${cx},${y + 15} V${y + 28} L${cx - 9},${y + ACTOR_FIGURE} M${cx},${y + 28} L${cx + 9},${y + ACTOR_FIGURE}`}/>;
}

/** The end of a line at `at`, `out` pointing away from the shape: an open arrow (include, extend) or a hollow triangle (generalization). */
function End({ kind, at, out }: { kind: string; at: Point; out: Point }) {
  const n = { x: -out.y, y: out.x };
  const p = (d: number, s: number) => `${at.x + out.x * d + n.x * s},${at.y + out.y * d + n.y * s}`;
  if (kind === 'generalization') return <path style={PAPER} d={`M${p(0, 0)} L${p(14, 8)} L${p(14, -8)} Z`}/>;
  if (DASHED.has(kind)) return <path style={INK} d={`M${p(11, 6)} L${p(0, 0)} L${p(11, -6)}`}/>;
  return null;
}

function EdgeView({ e, bad }: { e: ModelEdgeLayout; bad: boolean }) {
  const kind = e.edge.kind;
  const line = e.loop ? `M${e.loop.map(q => `${q.x},${q.y}`).join(' L')}` : `M${e.a.x},${e.a.y} L${e.b.x},${e.b.y}`;
  const stereotype = DASHED.has(kind) ? `«${kind}»` : '';
  const anchor = e.loop ? 'start' : 'middle';
  return <g>
    <path d={line} style={{ ...INK, ...DASHED.has(kind) ? { strokeDasharray: '6 4' } : {} }}/>
    {bad && <path d={line} style={BAD}/>}
    <End kind={kind} at={e.b} out={e.bOut}/>
    {stereotype && <text x={e.label.x} y={e.label.y - (e.edge.label ? 8 : 0)} textAnchor={anchor} dominantBaseline="middle" className={styles.erLabel}>{stereotype}</text>}
    {stereotype && e.edge.label && <text x={e.label.x} y={e.label.y + 9} textAnchor={anchor} dominantBaseline="middle" className={styles.erLabel}>條件：{e.edge.label}</text>}
  </g>;
}

export function ModelDiagramView({ diagram, title, at, violations, context }: {
  diagram: ModelDiagram; title: string; at?: Readonly<Record<string, readonly [number, number]>>;
  /** Element, group or relationship id → the rules it breaks (shown as 「（違反：…）」). */
  violations?: ReadonlyMap<string, readonly string[]>;
  /** MD2: the diagrams a DFD refines (by id), for its level and numbers. */
  context?: ModelContext;
}) {
  const p = PROFILES[diagram.notation];
  if (!diagram.nodes.length && !diagram.groups?.length) return <p className={styles.erEmpty}>圖上還沒有元素：從詞庫選一個詞與它的種類，再按「新增元素」。</p>;
  const bad = (id: string) => !!violations?.get(id)?.length, label = `${title}（${p.name}，文字版在圖下方）`, sequence = p.layout === 'sequence';
  return <figure className={styles.erFigure}>
    <div className={sequence ? `${styles.erScroll} model-sequence-drawing` : styles.erScroll} role="region" aria-label={`${title}（可左右捲動）`} tabIndex={0}>
      {p.layout === 'layered' ? <FlowDiagramSvg diagram={diagram} label={label} bad={bad} context={context}/>
        : p.layout === 'class' ? <ClassDiagramSvg diagram={diagram} at={at} label={label} bad={bad}/>
        : sequence ? <SequenceDiagramSvg diagram={diagram} label={label} bad={bad}/> : <UseCaseSvg diagram={diagram} at={at} label={label} bad={bad}/>}
    </div>
    <figcaption className={styles.erText}>
      <strong>{title}（文字版）</strong>
      {sequence ? <SequenceText diagram={diagram} violations={violations}/>
        : <ul>{describeModel(diagram, violations, context).map((line, i) => <li key={i}>{line}</li>)}</ul>}
      {diagram.notation === 'state' && <StateTableView diagram={diagram} title={title}/>}
    </figcaption>
  </figure>;
}

function UseCaseSvg({ diagram, at, label, bad }: { diagram: ModelDiagram; at?: Readonly<Record<string, readonly [number, number]>>; label: string; bad: (id: string) => boolean }) {
  const layout = layoutModel(diagram, at);
  return <svg viewBox={`0 0 ${layout.width} ${layout.height}`} width={layout.width} height={layout.height} role="img" aria-label={label} className={styles.erSvg}>
    {layout.groups.map(g => <g key={g.id}>
      <rect x={g.x} y={g.y} width={g.width} height={g.height} rx={4} style={INK}/>
      {bad(g.id) && <rect x={g.x - 4} y={g.y - 4} width={g.width + 8} height={g.height + 8} rx={6} style={BAD}/>}
      <text x={g.x + 10} y={g.y + GROUP_HEAD / 2 + 1} dominantBaseline="middle" className={styles.erName}>{g.group.name}</text>
    </g>)}
    {layout.edges.map(e => <EdgeView key={e.edge.id} e={e} bad={bad(e.edge.id)}/>)}
    {diagram.nodes.map(n => {
      const s = layout.nodes.get(n.id)!;
      return <g key={n.id}>
        {s.shape === 'actor' ? <Actor s={s}/> : <ellipse cx={s.x + s.width / 2} cy={s.y + s.height / 2} rx={s.width / 2} ry={s.height / 2} style={SHAPE}/>}
        {s.shape === 'actor' && <circle cx={s.x + s.width / 2} cy={s.y + 8} r={7} style={PAPER}/>}
        {bad(n.id) && <rect x={s.x - 4} y={s.y - 4} width={s.width + 8} height={s.height + 8} rx={6} style={BAD}/>}
        <text x={s.x + s.width / 2} y={s.shape === 'actor' ? s.y + ACTOR_FIGURE + 13 : s.y + s.height / 2 + 1} textAnchor="middle" dominantBaseline="middle" className={styles.erName}>{n.name}</text>
      </g>;
    })}
  </svg>;
}

/** The notation's symbols, once per diagram list. */
export function ModelLegend({ notation }: { notation: ModelDiagram['notation'] }) {
  const p = PROFILES[notation];
  if (notation === 'class') return <ClassLegend p={p}/>;
  if (notation === 'sequence') return <SequenceLegend p={p}/>;
  if (notation === 'activity') return <ActivityLegend p={p}/>;
  if (notation === 'state') return <StateLegend p={p}/>;
  if (notation === 'component') return <ComponentLegend p={p}/>;
  if (notation === 'sitemap') return <ul className={styles.erLegend} aria-label={`${p.name}符號說明`}>
    <li><span aria-hidden>▢</span>{kindLabel(p, 'page')}（圓角方框，裡面是標籤），同一層排成一欄</li>
    <li><span aria-hidden>→</span>箭頭：由上層頁面指向下層頁面</li>
  </ul>;
  if (notation === 'bpmn') return <ul className={styles.erLegend} aria-label={`${p.name}符號說明`}>
    <li><span aria-hidden>○</span>{kindLabel(p, 'start')}（細線圓）；{kindLabel(p, 'end')}（粗線圓）</li>
    <li><span aria-hidden>▢</span>{kindLabel(p, 'task')}（圓角方框）</li>
    <li><span aria-hidden>◇</span>{kindLabel(p, 'xor')}（菱形內 ×）；{kindLabel(p, 'and')}（菱形內 +）</li>
    <li><span aria-hidden>▭</span>{kindLabel(p, 'pool')}（外框，名稱在上方）；{kindLabel(p, 'lane')}（橫條，名稱在左側）</li>
    <li><span aria-hidden>→</span>實線實心箭頭：{kindLabel(p, 'sequence')}（起點有斜線的是預設流）</li>
    <li><span aria-hidden>⇢</span>虛線、起點小圓、空心箭頭：{kindLabel(p, 'message')}（不同池之間）</li>
  </ul>;
  if (notation === 'dfd') return <ul className={styles.erLegend} aria-label={`${p.name}符號說明`}>
    <li><span aria-hidden>▢</span>{kindLabel(p, 'process')}（圓角方框，上方是編號）</li>
    <li><span aria-hidden>⊏</span>{kindLabel(p, 'store')}（右側開口的方框，左側是 D 編號）</li>
    <li><span aria-hidden>▭</span>{kindLabel(p, 'external')}（粗框方框）</li>
    <li><span aria-hidden>→</span>實線箭頭：{kindLabel(p, 'flow')}（線旁寫資料名稱）</li>
  </ul>;
  return <ul className={styles.erLegend} aria-label={`${p.name}符號說明`}>
    <li><span aria-hidden>人形</span>{kindLabel(p, 'actor')}（系統外部的人或系統）</li>
    <li><span aria-hidden>◯</span>{kindLabel(p, 'use-case')}（橢圓）</li>
    <li><span aria-hidden>▭</span>{kindLabel(p, 'boundary')}（方框，名稱在左上）</li>
    <li><span aria-hidden>—</span>實線：關聯</li>
    <li><span aria-hidden>⇢</span>虛線箭頭：«include»、«extend»（箭頭指向被包含或被擴充的使用案例）</li>
    <li><span aria-hidden>▷</span>空心三角形：一般化（指向較一般的那一方）</li>
  </ul>;
}
