import { layoutFlow, type FlowEdgeLayout, type FlowLayout } from './flow-layout';
import { profileOf } from './profiles';
import type { ModelDiagram } from './types';

/*
 * MD6: where an architecture diagram's elements go (§5.5): the layered layout (flow-layout.ts), from the elements that
 * start to the ones they use, layers as bands from top to bottom. Two things are its own, both done before and undone
 * after, so the layered layout knows nothing of them: the relationships the profile says are `turned` (a subscription)
 * are laid out from their target, so a queue stands between whoever publishes to it and whoever subscribes; and with
 * layers or a boundary, the people have a band of their own above them.
 */

const PEOPLE = '\u0000people';

export function layoutComponent(d: ModelDiagram): FlowLayout {
  const turned = profileOf(d).turned ?? [], turns = (e: { kind: string; from: string; to: string }) => turned.includes(e.kind) && e.from !== e.to;
  const people = !!d.groups?.length && d.nodes.some(n => n.kind === 'person' && !n.in);
  const drawn: ModelDiagram = { ...d, edges: d.edges.map(e => turns(e) ? { ...e, from: e.to, to: e.from } : e),
    ...people ? { groups: [{ id: PEOPLE, kind: 'people', name: '' }, ...d.groups!], nodes: d.nodes.map(n => n.kind === 'person' && !n.in ? { ...n, in: PEOPLE } : n) } : {} };
  const layout = layoutFlow(drawn), own = new Map(d.edges.map(e => [e.id, e]));
  return { ...layout,
    bands: layout.bands.map(b => b.id === PEOPLE ? { id: b.id, x: b.x, y: b.y, width: b.width, height: b.height } : b),
    edges: layout.edges.map((x): FlowEdgeLayout => {
      const edge = own.get(x.edge.id)!;
      return turns(edge) ? { ...x, edge, points: [...x.points].reverse(), back: !x.back, out: { x: -x.out.x, y: x.out.y } } : { ...x, edge };
    }) };
}
