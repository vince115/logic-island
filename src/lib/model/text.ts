import { groupMap, nodeMap } from './graph';
import { kindLabel, profileOf, quote, spaced } from './profiles';
import type { ModelDiagram, ModelNode } from './types';

/*
 * MD1: a diagram's text version (§5.5), from the same model the SVG is drawn from: one line per group (what it holds),
 * per element (where it is) and per relationship (one sentence of the notation's profile). It is the accessible version
 * of the drawing and the authority when lines cross. `violations` (element id → the rules it breaks) adds 「（違反：…）」.
 */

export function describeModel(d: ModelDiagram, violations: ReadonlyMap<string, readonly string[]> = new Map()): string[] {
  const p = profileOf(d), nodes = nodeMap(d), groups = groupMap(d);
  const mark = (id: string) => violations.get(id)?.length ? `（違反：${violations.get(id)!.join('；')}）` : '';
  const who = (n: ModelNode | undefined, id: string) => n ? `${kindLabel(p, n.kind)}${quote(n.name)}` : quote(id);
  const lines: string[] = [];
  for (const g of d.groups ?? []) {
    const inside = d.nodes.filter(n => n.in === g.id);
    lines.push(`${kindLabel(p, g.kind)}${quote(g.name)}：${inside.length ? `裡面有${inside.map(n => who(n, n.id)).join('、')}` : '裡面還沒有元素'}。${mark(g.id)}`);
  }
  const outside = [...new Set([...groups.values()].map(g => kindLabel(p, g.kind)))].join('、');
  for (const n of d.nodes) {
    const where = n.in && groups.has(n.in) ? `在${kindLabel(p, groups.get(n.in)!.kind)}${quote(groups.get(n.in)!.name)}內` : outside ? `在${outside}外` : '';
    lines.push(`${who(n, n.id)}${where ? `（${where}）` : ''}。${mark(n.id)}`);
  }
  for (const e of d.edges) {
    const info = p.edges[e.kind], a = nodes.get(e.from), b = nodes.get(e.to);
    if (!info) { lines.push(`${kindLabel(p, e.kind)}：${who(a, e.from)} → ${who(b, e.to)}。${mark(e.id)}`); continue; }
    // An association reads from the actor's side; its kinds come first (參與者「讀者」與使用案例「借書」關聯).
    const [x, y] = !info.directed && a?.kind !== 'actor' && b?.kind === 'actor' ? [b, a] : [a, b];
    const [xid, yid] = x === a ? [e.from, e.to] : [e.to, e.from];
    const name = (n: ModelNode | undefined, id: string) => info.kinded ? who(n, id) : quote(n?.name ?? id);
    lines.push(`${info.sentence(name(x, xid), name(y, yid), e.label?.trim() || undefined)}${mark(e.id)}`);
  }
  return lines.map(spaced);
}
