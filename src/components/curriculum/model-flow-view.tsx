import type { Point } from '@/lib/diagram/geometry';
import { layoutComponent } from '@/lib/model/component-layout';
import { dfdNumbers } from '@/lib/model/dfd';
import { layoutFlow, POOL_HEAD, type FlowEdgeLayout, type FlowNodeLayout } from '@/lib/model/flow-layout';
import { kindLabel, profileOf } from '@/lib/model/profiles';
import { layoutSiteMap } from '@/lib/model/sitemap-layout';
import { lineText } from '@/lib/model/state';
import { isDefaultFlow } from '@/lib/model/text';
import type { ModelContext, ModelDiagram, ModelNode } from '@/lib/model/types';
import styles from './db-activities.module.css';
import { ComponentShape } from './model-component-view';
import { BAD, INK, PAPER, SHAPE } from './model-style';

/*
 * MD2: BPMN and DFD drawn left to right from the layered layout (flow-layout.ts). No state, like the use-case drawing.
 * BPMN: a thin circle is a start event, a thick one an end event, a rounded box a task, a diamond with × an exclusive
 * gateway and with + a parallel one; a pool is a frame with its name on top, a lane a band with its name on the left.
 * A solid line with a filled arrow is a sequence flow (a slash at its start marks the default flow), a dashed line from
 * a small circle to an open arrow a message flow. DFD: a box with a number band is a process, an open box with D1 a data
 * store, a plain box an external entity, and every data flow is a solid arrow named by its data. Meaning never rests on
 * colour: lines differ in dash and end, and every element and flow is named in the text version.
 * MD5, UML activity diagrams and state machines: a filled circle is an initial node, one inside a ring a final node, a
 * plain diamond a decision or a merge, a thick bar a fork or a join, and a partition a band like a lane. Their lines have
 * open arrows, with a flow's guard in brackets and a transition's 「事件 [守衛] / 動作」.
 * MD6, architecture diagrams: the shapes are model-component-view.tsx's; publishing and subscribing are dashed lines, a
 * pipe a thick one, and a layer a band like a lane (a dashed one is the system's boundary). MD7: a site map's pages are
 * rounded boxes, with a tree's own places (sitemap-layout.ts).
 */

const TEXT_BELOW = 13;
const DASHED = ['message', 'publish', 'subscribe'];

function Arrow({ at, out, open }: { at: Point; out: Point; open?: boolean }) {
  const n = { x: -out.y, y: out.x }, p = (d: number, s: number) => `${at.x + out.x * d + n.x * s},${at.y + out.y * d + n.y * s}`;
  return open ? <path style={INK} d={`M${p(10, 5)} L${p(0, 0)} L${p(10, -5)}`}/> : <path style={{ ...INK, fill: 'var(--text)' }} d={`M${p(0, 0)} L${p(10, 5)} L${p(10, -5)} Z`}/>;
}

function EdgeView({ e, bad, slash, text, open }: { e: FlowEdgeLayout; bad: boolean; slash: boolean; text: string; open: boolean }) {
  const message = e.edge.kind === 'message', pts = e.points, line = `M${pts.map(q => `${q.x},${q.y}`).join(' L')}`;
  const [a, b] = pts, len = Math.hypot(b.x - a.x, b.y - a.y) || 1, dir = { x: (b.x - a.x) / len, y: (b.y - a.y) / len };
  const s = { x: a.x + dir.x * 10, y: a.y + dir.y * 10 };
  return <g>
    <path d={line} style={{ ...INK, ...DASHED.includes(e.edge.kind) ? { strokeDasharray: '6 4' } : {}, ...e.edge.kind === 'pipe' ? { strokeWidth: 3.4 } : {} }}/>
    {bad && <path d={line} style={BAD}/>}
    {message && <circle cx={a.x + dir.x * 4} cy={a.y + dir.y * 4} r={4} style={PAPER}/>}
    {slash && <path style={INK} d={`M${s.x - 4 - dir.y * 5},${s.y + 4 + dir.x * 5} L${s.x + 4 + dir.y * 5},${s.y - 4 - dir.x * 5}`}/>}
    <Arrow at={pts.at(-1)!} out={e.out} open={message || open}/>
    {text && <text x={e.label.x} y={e.label.y} textAnchor={e.anchor} dominantBaseline="auto" className={styles.erLabel}>{text}</text>}
  </g>;
}

function NodeView({ n, s, number, kind }: { n: ModelNode; s: FlowNodeLayout; number?: string; kind: string }) {
  const cx = s.sx + s.sw / 2, cy = s.sy + s.sh / 2;
  const below = <text x={s.x + s.width / 2} y={s.sy + s.sh + TEXT_BELOW} textAnchor="middle" dominantBaseline="middle" className={styles.erName}>{n.name}</text>;
  const inside = (y = cy) => <text x={cx} y={y} textAnchor="middle" dominantBaseline="middle" className={styles.erName}>{n.name}</text>;
  switch (s.shape) {
    case 'start': case 'end':
      return <g><circle cx={cx} cy={cy} r={s.sw / 2} style={{ ...PAPER, strokeWidth: s.shape === 'end' ? 3.4 : 1.4 }}/>{below}</g>;
    case 'xor': case 'and': {
      const r = s.sw / 2, k = 7;
      const mark = s.shape === 'xor' ? `M${cx - k},${cy - k} L${cx + k},${cy + k} M${cx + k},${cy - k} L${cx - k},${cy + k}` : `M${cx - k - 2},${cy} H${cx + k + 2} M${cx},${cy - k - 2} V${cy + k + 2}`;
      return <g><path style={SHAPE} d={`M${cx},${cy - r} L${cx + r},${cy} L${cx},${cy + r} L${cx - r},${cy} Z`}/><path style={{ ...INK, strokeWidth: 2.4 }} d={mark}/>{below}</g>;
    }
    case 'initial':
      return <g><circle cx={cx} cy={cy} r={s.sw / 2} style={{ fill: 'var(--text)' }}/>{below}</g>;
    case 'final':
      return <g><circle cx={cx} cy={cy} r={s.sw / 2} style={PAPER}/><circle cx={cx} cy={cy} r={s.sw / 2 - 5} style={{ fill: 'var(--text)' }}/>{below}</g>;
    case 'diamond': {
      const r = s.sw / 2;
      return <g><path style={SHAPE} d={`M${cx},${cy - r} L${cx + r},${cy} L${cx},${cy + r} L${cx - r},${cy} Z`}/>{below}</g>;
    }
    case 'bar':
      return <g><rect x={s.sx} y={s.sy} width={s.sw} height={s.sh} style={{ fill: 'var(--text)' }}/>{below}</g>;
    case 'process':
      return <g>
        <rect x={s.sx} y={s.sy} width={s.sw} height={s.sh} rx={8} style={SHAPE}/>
        <path style={INK} d={`M${s.sx},${s.sy + 20} H${s.sx + s.sw}`}/>
        <text x={cx} y={s.sy + 11} textAnchor="middle" dominantBaseline="middle" className={styles.erLabel}>{number ?? ''}</text>
        {inside(s.sy + 20 + (s.sh - 20) / 2)}
      </g>;
    case 'store':
      return <g>
        <path style={SHAPE} d={`M${s.sx + s.sw},${s.sy} H${s.sx} V${s.sy + s.sh} H${s.sx + s.sw}`}/>
        <path style={INK} d={`M${s.sx + 34},${s.sy} V${s.sy + s.sh}`}/>
        <text x={s.sx + 17} y={cy + 1} textAnchor="middle" dominantBaseline="middle" className={styles.erLabel}>{number ?? ''}</text>
        <text x={s.sx + 34 + (s.sw - 34) / 2} y={cy + 1} textAnchor="middle" dominantBaseline="middle" className={styles.erName}>{n.name}</text>
      </g>;
    case 'external':
      return <g><rect x={s.sx} y={s.sy} width={s.sw} height={s.sh} style={{ ...SHAPE, strokeWidth: 2 }}/>{inside(cy + 1)}</g>;
    case 'part': case 'cylinder': case 'queue': case 'person':
      return <ComponentShape n={n} s={s} kind={kind}/>;
    default:
      return <g><rect x={s.sx} y={s.sy} width={s.sw} height={s.sh} rx={10} style={SHAPE}/>{inside(cy + 1)}</g>;
  }
}

/** The SVG of a BPMN, DFD, activity, state or architecture diagram, or a site map; `context` holds the diagrams a DFD's numbers come from. */
export function FlowDiagramSvg({ diagram, label, bad, context }: { diagram: ModelDiagram; label: string; bad: (id: string) => boolean; context?: ModelContext }) {
  const component = diagram.notation === 'component', p = profileOf(diagram);
  const layout = component ? layoutComponent(diagram) : diagram.notation === 'sitemap' ? layoutSiteMap(diagram) : layoutFlow(diagram);
  const numbers = dfdNumbers(diagram, context ?? {}), uml = component || diagram.notation === 'activity' || diagram.notation === 'state';
  return <svg viewBox={`0 0 ${layout.width} ${layout.height}`} width={layout.width} height={layout.height} role="img" aria-label={label} className={styles.erSvg}>
    {layout.pools.filter(q => q.lanes).map(q => <g key={q.id}>
      <rect x={q.x} y={q.y} width={q.width} height={q.height} rx={4} style={{ ...INK, strokeWidth: 2 }}/>
      {bad(q.id) && <rect x={q.x - 4} y={q.y - 4} width={q.width + 8} height={q.height + 8} rx={6} style={BAD}/>}
      <text x={q.x + 10} y={q.y + POOL_HEAD / 2 + 1} dominantBaseline="middle" className={styles.erName}>{q.group.name}</text>
    </g>)}
    {layout.bands.filter(b => b.group).map(b => <g key={b.id}>
      <rect x={b.x} y={b.y} width={b.width} height={b.height} style={{ ...INK, strokeWidth: b.group!.kind === 'pool' ? 2 : 1, ...b.group!.kind === 'boundary' ? { strokeDasharray: '8 4' } : {} }}/>
      <path style={{ ...INK, strokeWidth: 1 }} d={`M${b.x + layout.labelWidth},${b.y} V${b.y + b.height}`}/>
      {bad(b.id) && <rect x={b.x - 3} y={b.y - 3} width={b.width + 6} height={b.height + 6} style={BAD}/>}
      <text x={b.x + 10} y={b.y + b.height / 2} dominantBaseline="middle" className={styles.erName}>{b.group!.name}</text>
    </g>)}
    {layout.edges.map(e => <EdgeView key={e.edge.id} e={e} bad={bad(e.edge.id)} slash={isDefaultFlow(diagram, e.edge)} text={lineText(diagram, e.edge)} open={uml}/>)}
    {diagram.nodes.map(n => {
      const s = layout.nodes.get(n.id)!;
      return <g key={n.id}>
        <NodeView n={n} s={s} number={numbers.get(n.id)} kind={kindLabel(p, n.kind)}/>
        {bad(n.id) && <rect x={s.x - 4} y={s.y - 4} width={s.width + 8} height={s.height + 8} rx={6} style={BAD}/>}
      </g>;
    })}
  </svg>;
}
