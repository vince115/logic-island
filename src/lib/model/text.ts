import { c4Heading } from './c4';
import { membersText } from './class';
import { dfdLevel, dfdNumbers, dfdWho } from './dfd';
import { groupMap, nodeMap } from './graph';
import { kindLabel, profileOf, quote, spaced } from './profiles';
import { sequenceLines } from './sequence-text';
import { siteMapLines } from './sitemap';
import type { ModelContext, ModelDiagram, ModelEdge, ModelNode } from './types';

/*
 * MD1: a diagram's text version (§5.5), from the same model the SVG is drawn from: one line per group (what it holds),
 * per element (where it is) and per relationship (one sentence of the notation's profile). It is the accessible version
 * of the drawing and the authority when lines cross. `violations` (element id → the rules it breaks) adds 「（違反：…）」.
 * MD2: a DFD starts with its level (環境圖, or the process it decomposes) and numbers its processes and stores; a lane
 * says which pool it is in; an exclusive gateway's branch without a condition is read as its default flow. `ctx`: the
 * other diagrams a DFD's level and numbers come from. MD3: a class says its members, and an association how many of
 * each end correspond to one of the other. MD4: a sequence diagram's is sequence-text.ts's. MD5: a state machine also
 * says which events each state ignores; its state table is drawn beside this text (model-state-view.tsx). MD6: a C4
 * diagram starts with which of the two views it is, and a layer says where it stands. MD7: a site map's pages are listed
 * level by level (sitemap.ts).
 */

/** MD2: an exclusive split's branch without a condition (its default flow). */
export function isDefaultFlow(d: ModelDiagram, e: ModelEdge): boolean {
  const flow = profileOf(d).flow, from = d.nodes.find(n => n.id === e.from);
  if (!flow?.defaultBranch || e.kind !== flow.edge || e.label?.trim() || !from || !flow.xor.includes(from.kind)) return false;
  return d.edges.filter(x => x.kind === e.kind && x.from === e.from && x.to !== x.from).length >= 2;
}

/** MD2: a DFD's first line: its level. */
function dfdHeading(d: ModelDiagram, ctx: ModelContext): string[] {
  if (d.notation !== 'dfd') return [];
  if (d.view === 'context') return ['這張是環境圖（第 0 層）：整個系統畫成一個處理，只畫它與外部實體之間的資料流。'];
  const up = d.refines && ctx[d.refines.diagram];
  if (!up || !up.nodes.some(n => n.id === d.refines!.node)) return [];
  return [`這張是${dfdWho(up, profileOf(up), ctx)(d.refines!.node)}的分解圖（第 ${dfdLevel(d, ctx)} 層）。`];
}

export function describeModel(d: ModelDiagram, violations: ReadonlyMap<string, readonly string[]> = new Map(), ctx: ModelContext = {}): string[] {
  if (d.notation === 'sequence') return sequenceLines(d, violations).map(x => x.text);
  const p = profileOf(d), nodes = nodeMap(d), groups = groupMap(d), numbers = dfdNumbers(d, ctx);
  const mark = (id: string) => violations.get(id)?.length ? `（違反：${violations.get(id)!.join('；')}）` : '';
  if (d.notation === 'sitemap') return siteMapLines(d, mark).map(spaced);
  const who = (n: ModelNode | undefined, id: string) => n ? `${kindLabel(p, n.kind)}${numbers.has(n.id) ? ` ${numbers.get(n.id)}` : ''}${quote(n.name)}` : quote(id);
  const lines: string[] = [...dfdHeading(d, ctx), ...c4Heading(d, ctx)];
  for (const g of d.groups ?? []) {
    const inside = [...(d.groups ?? []).filter(x => x.in === g.id).map(x => `${kindLabel(p, x.kind)}${quote(x.name)}`), ...d.nodes.filter(n => n.in === g.id).map(n => who(n, n.id))];
    const pool = g.in && groups.get(g.in), level = p.groups[g.kind]?.ordered ? `（由上到下第 ${d.groups!.filter(x => x.kind === g.kind).indexOf(g) + 1} 層）` : '';
    lines.push(`${kindLabel(p, g.kind)}${quote(g.name)}${level}${pool ? `（在${kindLabel(p, pool.kind)}${quote(pool.name)}內）` : ''}：${inside.length ? `裡面有${inside.join('、')}` : '裡面還沒有元素'}。${mark(g.id)}`);
  }
  const outside = [...new Set([...groups.values()].map(g => kindLabel(p, g.kind)))].join('、');
  for (const n of d.nodes) {
    const where = n.in && groups.has(n.in) ? `在${kindLabel(p, groups.get(n.in)!.kind)}${quote(groups.get(n.in)!.name)}內` : outside ? `在${outside}外` : '';
    const members = membersText(n.members);
    lines.push(`${who(n, n.id)}${where ? `（${where}）` : ''}${members ? `：${members}` : ''}。${mark(n.id)}`);
  }
  for (const e of d.edges) {
    const info = p.edges[e.kind], a = nodes.get(e.from), b = nodes.get(e.to);
    if (!info) { lines.push(`${kindLabel(p, e.kind)}：${who(a, e.from)} → ${who(b, e.to)}。${mark(e.id)}`); continue; }
    // An association reads from the actor's side; its kinds come first (參與者「讀者」與使用案例「借書」關聯).
    const [x, y] = !info.directed && a?.kind !== 'actor' && b?.kind === 'actor' ? [b, a] : [a, b];
    const [xid, yid] = x === a ? [e.from, e.to] : [e.to, e.from];
    const name = (n: ModelNode | undefined, id: string) => info.kinded ? who(n, id) : quote(n?.name ?? id);
    const extra = { kinds: [x?.kind, y?.kind] as const, defaultFlow: isDefaultFlow(d, e), ends: e.ends, guard: e.guard?.trim() || undefined, action: e.action?.trim() || undefined };
    lines.push(`${info.sentence(name(x, xid), name(y, yid), e.label?.trim() || undefined, extra)}${mark(e.id)}`);
  }
  for (const n of d.nodes) { const events = (d.ignores ?? []).filter(i => i.node === n.id).map(i => quote(i.event)); if (events.length) lines.push(`${who(n, n.id)}忽略${events.join('、')}。`); }
  return lines.map(spaced);
}
