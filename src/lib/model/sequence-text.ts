import { kindLabel, profileOf, quote, spaced } from './profiles';
import { lifelineText, sequenceRows } from './sequence';
import type { ModelDiagram } from './types';

/*
 * MD4: a sequence diagram's text version (§5.5): the lifelines from left to right, then one numbered line per message
 * and one for the start, each further part and the end of a fragment. It is the accessible version of the drawing, and
 * what narrow screens show instead of it. `depth`: how many fragments a line is in (its indentation).
 */
export interface SequenceLine { depth: number; text: string }

export function sequenceLines(d: ModelDiagram, violations: ReadonlyMap<string, readonly string[]> = new Map()): SequenceLine[] {
  const p = profileOf(d), name = (id: string) => quote(d.nodes.find(n => n.id === id)?.name ?? id);
  const mark = (id: string) => violations.get(id)?.length ? `（違反：${violations.get(id)!.join('；')}）` : '';
  const line = (depth: number, text: string): SequenceLine => ({ depth, text: spaced(text) });
  const out: SequenceLine[] = [];
  if (d.nodes.length) out.push(line(0, `由左到右：${d.nodes.map(n => `${kindLabel(p, n.kind)}${quote(lifelineText(n))}${mark(n.id)}`).join('、')}。`));
  for (const row of sequenceRows(d)) {
    if (row.row === 'message') {
      const e = d.edges[row.message], label = e.label?.trim();
      out.push(line(row.depth, `${row.message + 1}. ${name(e.from)} → ${name(e.to)}${label ? `：${label}` : ''}（${kindLabel(p, e.kind)}）${mark(e.id)}`));
    } else if (row.row === 'start') out.push(line(row.depth, `${row.fragment.kind} 片段開始 [${row.fragment.operands[0].guard}]：${mark(row.fragment.id)}`));
    else if (row.row === 'part') out.push(line(row.depth, `${row.fragment.kind} 片段的下一個操作數 [${row.fragment.operands[row.part].guard}]：`));
    else out.push(line(row.depth, `${row.fragment.kind} 片段結束。`));
  }
  return out;
}
