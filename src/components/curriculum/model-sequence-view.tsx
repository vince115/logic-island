import type { NotationProfile } from '@/lib/model/profiles';
import { kindLabel } from '@/lib/model/profiles';
import { FIGURE, layoutSequence, TAG_H, TAG_W, type SequenceFrame, type SequenceHead, type SequenceMessage } from '@/lib/model/sequence-layout';
import { sequenceLines } from '@/lib/model/sequence-text';
import type { ModelDiagram } from '@/lib/model/types';
import styles from './db-activities.module.css';
import { BAD, INK, PAPER, SHAPE } from './model-style';

/*
 * MD4: a sequence diagram drawn from its time layout (sequence-layout.ts). No state, like the other drawings. An actor
 * is a stick figure and a lifeline a box, each with a dashed line down; a call is a solid line with a filled head, an
 * asynchronous message a solid line with an open one, a reply and a creation dashed lines with open ones (a creation
 * says «create» and points at the head of what it creates); bars show which calls are being carried out; a fragment is
 * a box with its kind in the corner and its guards in brackets. Every message is numbered as in the text version.
 * On narrow screens the drawing gives way to the text version: numbered lines, indented inside fragments (§5.5).
 */

/** Hides the drawing on narrow screens. Rendered only with a sequence diagram, so no other page loads it. */
const SequenceNarrowStyle = () => <style href="model-sequence-narrow" precedence="medium">{'@media (max-width: 640px) { .model-sequence-drawing { display: none; } }'}</style>;

function Head({ h, bottom }: { h: SequenceHead; bottom: number }) {
  const actor = h.node.kind === 'actor', y = h.top;
  return <g>
    <path style={{ ...INK, strokeDasharray: '4 5' }} d={`M${h.x},${y + h.height} V${bottom}`}/>
    {actor ? <>
      <path style={INK} d={`M${h.x - 11},${y + 20} H${h.x + 11} M${h.x},${y + 15} V${y + 28} L${h.x - 9},${y + FIGURE - 4} M${h.x},${y + 28} L${h.x + 9},${y + FIGURE - 4}`}/>
      <circle cx={h.x} cy={y + 8} r={7} style={PAPER}/>
      <text x={h.x} y={y + FIGURE + 8} textAnchor="middle" dominantBaseline="middle" className={styles.erName}>{h.text}</text>
    </> : <>
      <rect x={h.left} y={y} width={h.width} height={h.height} style={SHAPE}/>
      <text x={h.x} y={y + h.height / 2 + 1} textAnchor="middle" dominantBaseline="middle" className={styles.erName}>{h.text}</text>
    </>}
  </g>;
}

function Message({ m, bad }: { m: SequenceMessage; bad: boolean }) {
  const dashed = m.edge.kind === 'reply' || m.edge.kind === 'create', endY = m.y + m.drop;
  const line = m.loop === undefined ? `M${m.x1},${m.y} H${m.x2}` : `M${m.x1},${m.y} H${m.loop} V${endY} H${m.x2}`;
  // The head points along the last stretch of the line.
  const way = (m.loop === undefined ? m.x2 - m.x1 : m.x2 - m.loop) >= 0 ? 1 : -1;
  const head = `M${m.x2 - way * 10},${endY - 5} L${m.x2},${endY} L${m.x2 - way * 10},${endY + 5}`;
  return <g>
    <path d={line} style={{ ...INK, ...dashed ? { strokeDasharray: '6 4' } : {} }}/>
    <path d={m.edge.kind === 'sync' ? `${head} Z` : head} style={m.edge.kind === 'sync' ? { ...INK, fill: 'var(--text)' } : INK}/>
    {bad && <path d={line} style={BAD}/>}
  </g>;
}

function Frame({ f, bad }: { f: SequenceFrame; bad: boolean }) {
  const right = f.left + f.width, tag = `M${f.left},${f.top} H${f.left + TAG_W} V${f.top + TAG_H - 7} L${f.left + TAG_W - 8},${f.top + TAG_H} H${f.left} Z`;
  return <g>
    <rect x={f.left} y={f.top} width={f.width} height={f.height} style={INK}/>
    {f.guards.map((g, i) => g.line === undefined ? null : <path key={i} style={{ ...INK, strokeDasharray: '6 4' }} d={`M${f.left},${g.line} H${right}`}/>)}
    <path d={tag} style={PAPER}/>
    {bad && <rect x={f.left - 3} y={f.top - 3} width={f.width + 6} height={f.height + 6} style={BAD}/>}
    <text x={f.left + TAG_W / 2 - 3} y={f.top + TAG_H / 2 + 1} textAnchor="middle" dominantBaseline="middle" className={styles.erName}>{f.fragment.kind}</text>
  </g>;
}

export function SequenceDiagramSvg({ diagram, label, bad }: { diagram: ModelDiagram; label: string; bad: (id: string) => boolean }) {
  const layout = layoutSequence(diagram);
  return <><SequenceNarrowStyle/><svg viewBox={`0 0 ${layout.width} ${layout.height}`} width={layout.width} height={layout.height} role="img" aria-label={label} className={styles.erSvg}>
    {layout.heads.map(h => <Head key={h.node.id} h={h} bottom={layout.bottom}/>)}
    {layout.frames.map(f => <Frame key={f.fragment.id} f={f} bad={bad(f.fragment.id)}/>)}
    {layout.bars.map((b, i) => <rect key={i} x={b.left} y={b.top} width={b.width} height={b.height} style={PAPER}/>)}
    {layout.messages.map(m => <Message key={m.edge.id} m={m} bad={bad(m.edge.id)}/>)}
    {layout.heads.filter(h => bad(h.node.id)).map(h => <rect key={h.node.id} x={h.left - 4} y={h.top - 4} width={h.width + 8} height={h.height + 8} rx={4} style={BAD}/>)}
    {layout.frames.map(f => <g key={f.fragment.id}>{f.guards.map((g, i) => <text key={i} x={g.x} y={g.y + 1} dominantBaseline="middle" className={styles.erLabel}>{g.text}</text>)}</g>)}
    {layout.messages.map(m => <text key={m.edge.id} x={m.label.x} y={m.label.y} textAnchor={m.label.anchor} dominantBaseline="middle" className={styles.erLabel}>{m.text}</text>)}
  </svg></>;
}

/** The text version: one line per message, indented by the fragments around it. */
export function SequenceText({ diagram, violations }: { diagram: ModelDiagram; violations?: ReadonlyMap<string, readonly string[]> }) {
  return <ul role="list" style={{ listStyle: 'none', paddingLeft: 0 }}>{sequenceLines(diagram, violations).map((l, i) => <li key={i} style={l.depth ? { paddingInlineStart: `${l.depth * 18}px` } : undefined}>{l.text}</li>)}</ul>;
}

/** The notation's symbols. */
export function SequenceLegend({ p }: { p: NotationProfile }) {
  return <ul className={styles.erLegend} aria-label={`${p.name}符號說明`}>
    <li><span aria-hidden>▭</span>{kindLabel(p, 'lifeline')}（方框內是「名稱:類別」，往下的虛線是時間）；人形是{kindLabel(p, 'actor')}</li>
    <li><span aria-hidden>▶</span>實線、實心箭頭：{kindLabel(p, 'sync')}（送出後等對方回覆）</li>
    <li><span aria-hidden>→</span>實線、開口箭頭：{kindLabel(p, 'async')}（送出後不等）</li>
    <li><span aria-hidden>⇠</span>虛線、開口箭頭：{kindLabel(p, 'reply')}；標 «create» 的是{kindLabel(p, 'create')}</li>
    <li><span aria-hidden>▯</span>生命線上的細長方框：正在執行的呼叫</li>
    <li><span aria-hidden>▣</span>外框是片段：alt（依情況擇一）、opt（條件成立才做）、loop（重複），方括號裡是守衛</li>
  </ul>;
}
