import type { ModelDiagram, ModelEdge, ModelFragment } from './types';

/*
 * MD4: changing the messages of a sequence diagram (the editor's 新增, 上移／下移 and 刪除) and what each change means for
 * the fragments around them. Adding puts a message at a place: one put before a message inside a part is in that part
 * (before a fragment's very first message, it is before the fragment).
 * Moving swaps a message with its neighbour while every fragment stays where it is, so a message moved past a
 * fragment's edge goes in or out of it. Deleting shortens the parts that lose a message; a part that loses its last one
 * goes, and so does a fragment without parts. Pure functions.
 */

/** The diagram with these messages instead, its fragments kept or dropped as `fragments` says. */
function withMessages(d: ModelDiagram, edges: ModelEdge[], fragments: ModelFragment[]): ModelDiagram {
  const next: ModelDiagram = { ...d, edges };
  if (fragments.length) next.fragments = fragments; else delete next.fragments;
  return next;
}

/** A new message, before the message `before` (at the end when absent). */
export function addMessage(d: ModelDiagram, e: ModelEdge, before?: string): ModelDiagram {
  const at = d.edges.findIndex(x => x.id === before), edges = [...d.edges];
  edges.splice(at < 0 ? edges.length : at, 0, e);
  if (at < 0 || !d.fragments) return { ...d, edges };
  // Before the first message of a later part, it joins that part: the parts of a fragment follow each other without a gap.
  return { ...d, edges, fragments: d.fragments.map(f => ({ ...f, operands: f.operands.map((o, k) => k > 0 && o.first === before ? { ...o, first: e.id } : o) })) };
}

/** The diagram without the messages `keep` refuses; its fragments shrink with them. */
export function keepMessages(d: ModelDiagram, keep: (e: ModelEdge) => boolean): ModelDiagram {
  const edges = d.edges.filter(keep), left = new Set(edges.map(e => e.id)), at = new Map(d.edges.map((e, i) => [e.id, i]));
  const fragments = (d.fragments ?? []).flatMap(f => {
    const operands = f.operands.flatMap(o => {
      const a = at.get(o.first), b = at.get(o.last);
      // A part that names no run of messages (its first after its last) is left for the learner to put right.
      if (a === undefined || b === undefined || a > b) return left.has(o.first) && left.has(o.last) ? [o] : [];
      const run = d.edges.slice(a, b + 1).filter(e => left.has(e.id));
      return run.length ? [{ ...o, first: run[0].id, last: run.at(-1)!.id }] : [];
    });
    return operands.length ? [{ ...f, operands }] : [];
  });
  return withMessages(d, edges, fragments);
}

/** The diagram with a message one place earlier (-1) or later (1); fragments stay on the same places. */
export function moveMessage(d: ModelDiagram, id: string, by: -1 | 1): ModelDiagram {
  const at = d.edges.findIndex(e => e.id === id), to = at + by;
  if (at < 0 || to < 0 || to >= d.edges.length) return d;
  const edges = [...d.edges];
  [edges[at], edges[to]] = [edges[to], edges[at]];
  const place = new Map(d.edges.map((e, i) => [e.id, i])), now = (x: string) => edges[place.get(x) ?? -1]?.id ?? x;
  return withMessages(d, edges, (d.fragments ?? []).map(f => ({ ...f, operands: f.operands.map(o => ({ ...o, first: now(o.first), last: now(o.last) })) })));
}
