import type { Point } from '@/lib/diagram/geometry';
import { HEAD, layoutClass, memberLine, ROW, STEREOTYPE, type ClassBoxLayout, type ClassEdgeLayout, type ClassText } from '@/lib/model/class-layout';
import { kindLabel, type NotationProfile } from '@/lib/model/profiles';
import type { ModelDiagram, ModelNode } from '@/lib/model/types';
import styles from './db-activities.module.css';
import { BAD, INK, PAPER, SHAPE } from './model-style';

/*
 * MD3: a class diagram drawn from its grid layout (class-layout.ts). No state, like the other drawings. A box holds the
 * class's name (interfaces and enumerations carry their UML keyword, abstract classes {abstract}), then its attributes
 * and operations (or an enumeration's values) when the diagram shows members. Lines end as UML draws them: an open
 * arrow (one-way association, dependency), a hollow triangle (generalization, realization), a hollow diamond
 * (aggregation) or a solid one (composition) at the whole; dependency and realization are dashed. Meaning never rests on
 * colour, and every relationship is named in the text version.
 */

const DASHED = new Set(['realization', 'dependency']);

/** The symbol at an end of a line: `out` points away from the box along the line. */
function Symbol({ shape, at, out }: { shape: 'arrow' | 'triangle' | 'hollow' | 'solid'; at: Point; out: Point }) {
  const n = { x: -out.y, y: out.x }, p = (d: number, s: number) => `${at.x + out.x * d + n.x * s},${at.y + out.y * d + n.y * s}`;
  if (shape === 'arrow') return <path style={INK} d={`M${p(11, 6)} L${p(0, 0)} L${p(11, -6)}`}/>;
  if (shape === 'triangle') return <path style={PAPER} d={`M${p(0, 0)} L${p(15, 8)} L${p(15, -8)} Z`}/>;
  return <path style={shape === 'solid' ? { ...INK, fill: 'var(--text)' } : PAPER} d={`M${p(0, 0)} L${p(10, 6)} L${p(20, 0)} L${p(10, -6)} Z`}/>;
}

const Text = ({ t }: { t: ClassText }) => <text x={t.x} y={t.y} textAnchor={t.anchor} dominantBaseline="middle" className={styles.erLabel}>{t.text}</text>;

function EdgeLine({ e, bad }: { e: ClassEdgeLayout; bad: boolean }) {
  const kind = e.edge.kind, line = `M${e.points.map(q => `${q.x},${q.y}`).join(' L')}`;
  return <g>
    <path d={line} style={{ ...INK, ...DASHED.has(kind) ? { strokeDasharray: '6 4' } : {} }}/>
    {bad && <path d={line} style={BAD}/>}
    {(kind === 'aggregation' || kind === 'composition') && <Symbol shape={kind === 'composition' ? 'solid' : 'hollow'} at={e.points[0]} out={e.aOut}/>}
    {(kind === 'navigable' || kind === 'dependency') && <Symbol shape="arrow" at={e.points.at(-1)!} out={e.bOut}/>}
    {(kind === 'generalization' || kind === 'realization') && <Symbol shape="triangle" at={e.points.at(-1)!} out={e.bOut}/>}
  </g>;
}

function Box({ n, b }: { n: ModelNode; b: ClassBoxLayout }) {
  const cx = b.x + b.width / 2, keyword = b.stereotype, used = HEAD + (keyword ? STEREOTYPE : 0), top = b.y + (b.head - used) / 2;
  // UML writes a keyword (interface, enumeration) above the name and the property {abstract} below it.
  const above = keyword?.startsWith('«') ?? false;
  return <g>
    <rect x={b.x} y={b.y} width={b.width} height={b.height} style={SHAPE}/>
    {keyword && <text x={cx} y={above ? top + 14 : top + HEAD + 4} textAnchor="middle" dominantBaseline="middle" className={styles.erAttr}>{keyword}</text>}
    <text x={cx} y={top + HEAD / 2 + (above ? STEREOTYPE : 0)} textAnchor="middle" dominantBaseline="middle" className={styles.erName}>{n.name}</text>
    {b.sections.map((s, i) => <g key={i}>
      <path style={INK} d={`M${b.x},${s.y} H${b.x + b.width}`}/>
      {s.members.map((m, j) => <text key={j} x={b.x + 10} y={s.y + 6 + ROW * (j + 0.5)} dominantBaseline="middle" className={styles.erAttr}>{memberLine(m)}</text>)}
    </g>)}
  </g>;
}

export function ClassDiagramSvg({ diagram, at, label, bad }: { diagram: ModelDiagram; at?: Readonly<Record<string, readonly [number, number]>>; label: string; bad: (id: string) => boolean }) {
  const layout = layoutClass(diagram, at);
  return <svg viewBox={`0 0 ${layout.width} ${layout.height}`} width={layout.width} height={layout.height} role="img" aria-label={label} className={styles.erSvg}>
    {layout.edges.map(e => <EdgeLine key={e.edge.id} e={e} bad={bad(e.edge.id)}/>)}
    {diagram.nodes.map(n => {
      const b = layout.boxes.get(n.id)!;
      return <g key={n.id}>
        <Box n={n} b={b}/>
        {bad(n.id) && <rect x={b.x - 4} y={b.y - 4} width={b.width + 8} height={b.height + 8} rx={4} style={BAD}/>}
      </g>;
    })}
    {layout.edges.map(e => <g key={e.edge.id}>{e.ends.map((t, i) => <Text key={i} t={t}/>)}{e.label && <Text t={e.label}/>}</g>)}
  </svg>;
}

/** The notation's symbols. */
export function ClassLegend({ p }: { p: NotationProfile }) {
  return <ul className={styles.erLegend} aria-label={`${p.name}符號說明`}>
    <li><span aria-hidden>▭</span>{kindLabel(p, 'class')}（方框：名稱、屬性、操作）；{kindLabel(p, 'abstract')}加註 {'{abstract}'}；{kindLabel(p, 'interface')} «interface»；{kindLabel(p, 'enumeration')} «enumeration»</li>
    <li><span aria-hidden>+</span>可見性：+ 公開、- 私有、# 保護、~ 套件</li>
    <li><span aria-hidden>—</span>實線：{kindLabel(p, 'association')}（有箭頭的是{kindLabel(p, 'navigable')}）；兩端的數字是多重性</li>
    <li><span aria-hidden>◇</span>空心菱形在整體那一端：{kindLabel(p, 'aggregation')}；實心菱形：{kindLabel(p, 'composition')}</li>
    <li><span aria-hidden>▷</span>空心三角形指向父類別或介面：實線是{kindLabel(p, 'generalization')}，虛線是{kindLabel(p, 'realization')}</li>
    <li><span aria-hidden>⇢</span>虛線箭頭：{kindLabel(p, 'dependency')}</li>
  </ul>;
}
